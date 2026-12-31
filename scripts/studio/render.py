#!/usr/bin/env python3
"""Offline studio renderer for AROUND Edition 01.

Renders product, bundle, archive, spec and poster stills plus loopable MP4 videos using
the exact production Three.js models & procedural textures in headless Chromium.

Usage:
  python3 scripts/studio/render.py --stills
  python3 scripts/studio/render.py --videos --workers 4
"""

import argparse
import base64
import concurrent.futures
import http.server
import os
import pathlib
import socketserver
import subprocess
import threading
import time

from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
ESM_DIR = pathlib.Path("/tmp/opencode/studio_esm")
FRAMES_DIR = pathlib.Path("/tmp/opencode/studio_frames")
CHROME = "/home/voltekover/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"

GL_ARGS = [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-gpu-vsync",
    "--disable-dev-shm-usage",
]

STILL_TARGETS = {
    "edition-01-front": "images/products/edition-01-front.png",
    "edition-01-angle": "images/products/edition-01-angle.png",
    "edition-01-back": "images/products/edition-01-back.png",
    "edition-01-open": "images/products/edition-01-open.png",
    "edition-01-fan": "images/products/edition-01-fan.png",
    "edition-01-motion-poster": "images/products/edition-01-motion-poster.jpg",
    "hero-poster": "images/hero-poster.jpg",
    "unbox-poster-seal": "images/unbox-poster-seal.jpg",
    "unbox-poster-draw": "images/unbox-poster-draw.jpg",
    "unbox-poster-fan": "images/unbox-poster-fan.jpg",
    "half-brick-main": "images/products/half-brick-main.png",
    "half-brick-angle": "images/products/half-brick-angle.png",
    "half-brick-open": "images/products/half-brick-open.png",
    "half-brick-detail": "images/products/half-brick-detail.png",
    "full-brick-main": "images/products/full-brick-main.png",
    "full-brick-angle": "images/products/full-brick-angle.png",
    "full-brick-open": "images/products/full-brick-open.png",
    "full-brick-detail": "images/products/full-brick-detail.png",
    "proto-00": "images/archive/proto-00.png",
    "monograph-v1": "images/archive/monograph-v1.png",
    "monochrome-study": "images/archive/monochrome-study.png",
    "edition-02": "images/archive/edition-02.png",
    "spec-ink": "images/specs/spec-ink.jpg",
    "spec-linen": "images/specs/spec-linen.jpg",
    "spec-stock": "images/specs/spec-stock.jpg",
    "spec-cut": "images/specs/spec-cut.jpg",
}

MOVE_KINDS = [
    "thumb-fan",
    "pressure-fan",
    "charlier-cut",
    "sybil-cut",
    "card-isolation",
    "orbit-isolation",
]

VIDEO_TARGETS = {
    "edition-01-fan": ("videos/edition-01-fan.mp4", 1280, 720, 24, 6),
}
for kind in MOVE_KINDS:
    VIDEO_TARGETS[kind] = (f"videos/moves/{kind}.mp4", 960, 540, 24, 6)


INDEX_HTML = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800;900&family=IBM+Plex+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap" rel="stylesheet" />
<style>
  :root {
    --font-archivo: 'Archivo';
    --font-newsreader: 'Newsreader';
    --font-plex-mono: 'IBM Plex Mono';
  }
  html, body { margin: 0; background: #0A0A0A; }
</style>
<script type="importmap">
{
  "imports": {
    "three": "/node_modules/three/build/three.module.js",
    "three/addons/": "/node_modules/three/examples/jsm/"
  }
}
</script>
</head>
<body>
<script type="module">
  import * as scenes from "./scenes.js";
  import { ensureArtFonts } from "./textures.js";
  await ensureArtFonts();
  window.__studio = scenes;
  window.__studioReady = true;
</script>
</body>
</html>
"""


class StudioHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        clean = path.split("?", 1)[0].split("#", 1)[0]
        if clean.startswith("/node_modules/"):
            return str(ROOT / clean.lstrip("/"))
        return str(ESM_DIR / clean.lstrip("/"))

    def log_message(self, *_args):
        pass


class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def save_data_url(data_url: str, dest: pathlib.Path):
    dest.parent.mkdir(parents=True, exist_ok=True)
    b64 = data_url.split(",", 1)[1]
    dest.write_bytes(base64.b64decode(b64))


def open_ready_page(browser, base_url: str):
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    errors: list[str] = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.goto(base_url, wait_until="domcontentloaded")
    page.wait_for_function("window.__studioReady === true", timeout=90000)
    if errors:
        raise RuntimeError(f"Studio page errors: {errors}")
    return page


def render_stills(base_url: str):
    t0 = time.time()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, args=GL_ARGS, headless=True)
        page = open_ready_page(browser, base_url)
        print("Studio page ready (fonts + WebGL context initialized).")

        # Halftone cracks hero background (pure 2D canvas)
        halftone = page.evaluate("window.__studio.renderHalftoneCracksDataUrl(1600, 1600)")
        save_data_url(halftone, ROOT / "public/images/halftone-cracks.png")
        print("Saved halftone-cracks.png")

        for still_id, rel in STILL_TARGETS.items():
            ts = time.time()
            data_url = page.evaluate("(id) => window.__studio.renderStillDataUrl(id)", still_id)
            dest = ROOT / "public" / rel
            save_data_url(data_url, dest)

            with Image.open(dest) as im:
                rgb = im.convert("RGB")
                stat = ImageStat.Stat(rgb)
                std = sum(stat.stddev) / 3
                size_kb = dest.stat().st_size / 1024
                print(f"  {rel}: {im.size[0]}x{im.size[1]} std={std:.1f} size={size_kb:.0f}KB ({time.time() - ts:.2f}s)")
                if std < 3.0:
                    raise RuntimeError(f"Still {rel} appears blank (std={std:.2f})")
        browser.close()
    print(f"All {len(STILL_TARGETS)} stills rendered in {time.time() - t0:.1f}s.")


def render_video_worker(base_url: str, kind: str, indices: list[int], width: int, height: int, fps: int, duration: float):
    out_dir = FRAMES_DIR / kind
    out_dir.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=CHROME, args=GL_ARGS, headless=True)
        page = open_ready_page(browser, base_url)
        total = fps * duration
        page.evaluate(
            "([k, w, h]) => window.__studio.prepareVideo(k, w, h)",
            [kind, width, height],
        )
        for idx in indices:
            u = idx / total  # t ∈ [0, 1) so loop never duplicates frame 0
            data_url = page.evaluate(
                "([k, u, w, h]) => window.__studio.renderVideoFrameAt(k, u, w, h)",
                [kind, u, width, height],
            )
            save_data_url(data_url, out_dir / f"frame_{idx:04d}.jpg")
        # Poster frame at peak action for moves
        if kind != "edition-01-fan":
            poster_u = 0.43
            data_url = page.evaluate(
                "([k, u, w, h]) => window.__studio.renderVideoFrameAt(k, u, w, h)",
                [kind, poster_u, width, height],
            )
            save_data_url(data_url, ROOT / "public" / f"images/moves/{kind}.jpg")
        browser.close()


def encode_video(kind: str, spec):
    rel, width, height, fps, duration = spec
    src_pattern = str(FRAMES_DIR / kind / "frame_%04d.jpg")
    dest = ROOT / "public" / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    total = fps * duration
    missing = [i for i in range(total) if not (FRAMES_DIR / kind / f"frame_{i:04d}.jpg").exists()]
    if missing:
        raise RuntimeError(f"Missing {len(missing)} frames for {kind}: first {missing[:5]}")
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-framerate", str(fps),
        "-i", src_pattern,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "19",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(dest),
    ]
    subprocess.run(cmd, check=True)
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height,codec_name,duration,nb_frames", "-of", "csv=p=0", str(dest)],
        check=True, capture_output=True, text=True,
    ).stdout.strip()
    print(f"  Encoded {rel}: {probe} ({dest.stat().st_size / 1024:.0f} KB)")
    # Verify with PIL that first, mid and last frames are not blank
    for idx in (0, total // 2, total - 1):
        with Image.open(FRAMES_DIR / kind / f"frame_{idx:04d}.jpg") as im:
            std = sum(ImageStat.Stat(im.convert("RGB")).stddev) / 3
            assert std > 3.0, f"{kind} frame {idx} blank (std={std:.2f})"


def render_videos(base_url: str, kinds: list[str], workers: int):
    t0 = time.time()
    for kind in kinds:
        spec = VIDEO_TARGETS[kind]
        _, width, height, fps, duration = spec
        total = fps * duration
        buckets: list[list[int]] = [[] for _ in range(workers)]
        # Interleave so each worker gets a balanced mix of cheap and heavy frames
        for i in range(total):
            buckets[i % workers].append(i)

        # Warm one browser sequentially so font fetch + PMREM + shader compile happen once per worker cleanly
        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
            futures = [
                pool.submit(render_video_worker, base_url, kind, bucket, width, height, fps, duration)
                for bucket in buckets if bucket
            ]
            for fut in concurrent.futures.as_completed(futures):
                fut.result()
        encode_video(kind, spec)
        print(f"Finished {kind} ({duration}s @ {fps}fps) in {time.time() - t0:.1f}s cumulative.")
    print(f"All requested videos rendered in {time.time() - t0:.1f}s.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stills", action="store_true")
    parser.add_argument("--videos", action="store_true")
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--only", nargs="*", default=None, help="Limit video kinds")
    args = parser.parse_args()
    if not args.stills and not args.videos:
        args.stills = True
        args.videos = True

    ESM_DIR.mkdir(parents=True, exist_ok=True)
    subprocess.run(["node", "scripts/studio/transpile.mjs", str(ESM_DIR)], cwd=ROOT, check=True)
    (ESM_DIR / "index.html").write_text(INDEX_HTML)

    server = ThreadedHTTPServer(("127.0.0.1", 0), StudioHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{port}/index.html"

    try:
        if args.stills:
            render_stills(base_url)
        if args.videos:
            kinds = args.only if args.only else list(VIDEO_TARGETS.keys())
            render_videos(base_url, kinds, args.workers)
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
