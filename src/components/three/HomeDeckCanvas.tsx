"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  CARD_COUNT,
  CARD_H,
  CARD_W,
  FAN_ARC_DEG,
  applyUnboxPoseToDeck,
  clamp01,
  computeCardLocalTransform,
  computeUnboxPose,
  createDeckCards,
  createTuckBox,
  lerp,
  smoothstep,
  type DeckMaterialsSet,
  type TuckBoxRig,
} from "@/lib/three/models";
import { ensureArtFonts } from "@/lib/three/textures";
import type { DeckJourneyShared } from "@/components/home/deckJourneyContext";

const CAMERA_FOV = 33;
const CAM_Z = 9;

export type HomeDeckCanvasProps = {
  shared: { current: DeckJourneyShared };
  onReady: () => void;
};

function disposeGroupMeshes(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
    }
  });
}

function setupHomeStage(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
): { dispose: () => void } {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.04;
  gl.setClearColor(0x000000, 0);

  const pmrem = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  const rt = pmrem.fromScene(room, 0.04);
  room.dispose();

  scene.environment = rt.texture;
  scene.environmentIntensity = 0.62;

  const cam = camera as THREE.PerspectiveCamera;
  cam.fov = CAMERA_FOV;
  cam.near = 0.1;
  cam.far = 120;
  cam.position.set(0, 0, CAM_Z);
  cam.up.set(0, 1, 0);
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();

  return {
    dispose() {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    },
  };
}

function DeckRigScene({ shared, onReady }: HomeDeckCanvasProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const [models, setModels] = useState<{ tuck: TuckBoxRig; deck: DeckMaterialsSet } | null>(null);
  const aniso = useMemo(() => Math.min(16, gl.capabilities.getMaxAnisotropy()), [gl]);

  const rigRootRef = useRef<THREE.Group>(null);
  const centerOffsetRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const boxHolderRef = useRef<THREE.Group>(null);

  const anchorsRef = useRef<{ hero: HTMLElement | null; unbox: HTMLElement | null }>({
    hero: null,
    unbox: null,
  });
  const heroSpinRef = useRef({ angle: -0.52 });
  const pointerTarget = useRef({ x: 0, y: 0 });
  const pointerSmooth = useRef({ x: 0, y: 0 });
  const debugRef = useRef<Record<string, number | string>>({});

  // Environment, renderer settings and fixed camera (offline RoomEnvironment — zero network fetches)
  useEffect(() => {
    const stage = setupHomeStage(gl, scene, camera);
    return () => stage.dispose();
  }, [gl, scene, camera]);

  // Build texture-heavy models only after webfonts are ready so canvas art uses brand fonts
  useEffect(() => {
    let cancelled = false;
    let built: { tuck: TuckBoxRig; deck: DeckMaterialsSet } | null = null;

    ensureArtFonts().then(() => {
      if (cancelled) return;
      const tuck = createTuckBox({ anisotropy: aniso, shadow: false });
      const deck = createDeckCards({ anisotropy: aniso, shadow: false });
      built = { tuck, deck };
      setModels(built);
    });

    return () => {
      cancelled = true;
      if (built) {
        built.deck.dispose();
        built.tuck.dispose();
        disposeGroupMeshes(built.tuck.group);
        disposeGroupMeshes(built.deck.group);
      }
    };
  }, [aniso]);

  // Fire onReady once two frames have rendered with the models mounted (smooth poster crossfade)
  useEffect(() => {
    if (!models) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => onReady());
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [models, onReady]);

  // Track mouse for subtle hero parallax (applied only while in hero phase)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerTarget.current.y = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  useFrame((_state, delta) => {
    const rigRoot = rigRootRef.current;
    const centerOffset = centerOffsetRef.current;
    const spin = spinRef.current;
    const boxHolder = boxHolderRef.current;
    if (!models || !rigRoot || !centerOffset || !spin || !boxHolder) return;

    const dt = Math.min(0.05, Math.max(0.001, delta));
    const p = clamp01(shared.current.p);
    const pose = computeUnboxPose(p);

    if (!anchorsRef.current.hero || !anchorsRef.current.hero.isConnected) {
      anchorsRef.current.hero = document.querySelector<HTMLElement>('[data-deck-anchor="hero"]');
    }
    if (!anchorsRef.current.unbox || !anchorsRef.current.unbox.isConnected) {
      anchorsRef.current.unbox = document.querySelector<HTMLElement>('[data-deck-anchor="unbox"]');
    }

    const heroEl = anchorsRef.current.hero;
    const unboxEl = anchorsRef.current.unbox;
    const vw = Math.max(1, size.width);
    const vh = Math.max(1, size.height);
    const fovRad = (CAMERA_FOV * Math.PI) / 180;
    const worldH = 2 * CAM_Z * Math.tan(fovRad / 2);
    const worldPerPx = worldH / vh;

    const measureAnchor = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      const cxPx = r.left + r.width / 2;
      const cyPx = r.top + r.height / 2;
      return {
        x: (cxPx - vw / 2) * worldPerPx,
        y: -(cyPx - vh / 2) * worldPerPx,
        w: r.width * worldPerPx,
        h: r.height * worldPerPx,
      };
    };

    const heroFrame = heroEl ? measureAnchor(heroEl) : null;
    const unboxFrame = unboxEl ? measureAnchor(unboxEl) : null;

    const pinStart = shared.current.pinStart;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const t =
      unboxFrame && pinStart > 1
        ? smoothstep(0, 1, clamp01(scrollY / pinStart))
        : unboxFrame && (!heroFrame || scrollY > 10)
          ? 1
          : 0;

    let ax: number;
    let ay: number;
    let aw: number;
    let ah: number;
    if (heroFrame && unboxFrame) {
      ax = lerp(heroFrame.x, unboxFrame.x, t);
      ay = lerp(heroFrame.y, unboxFrame.y, t);
      aw = lerp(heroFrame.w, unboxFrame.w, t);
      ah = lerp(heroFrame.h, unboxFrame.h, t);
    } else if (unboxFrame) {
      ax = unboxFrame.x;
      ay = unboxFrame.y;
      aw = unboxFrame.w;
      ah = unboxFrame.h;
    } else if (heroFrame) {
      ax = heroFrame.x;
      ay = heroFrame.y;
      aw = heroFrame.w;
      ah = heroFrame.h;
    } else {
      return;
    }

    // Exact local XY bounds of all 52 cards (symmetric in X, unaffected by cardsYaw around Y)
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < CARD_COUNT; i++) {
      const c = computeCardLocalTransform(pose, i);
      const cos = Math.abs(Math.cos(c.rz));
      const sin = Math.abs(Math.sin(c.rz));
      const ex = (CARD_W / 2) * cos + (CARD_H / 2) * sin;
      const ey = (CARD_W / 2) * sin + (CARD_H / 2) * cos;
      if (c.x - ex < minX) minX = c.x - ex;
      if (c.x + ex > maxX) maxX = c.x + ex;
      if (c.y - ey < minY) minY = c.y - ey;
      if (c.y + ey > maxY) maxY = c.y + ey;
    }

    // Include tuck box in framing while near the deck; fade its footprint out as it drops clear
    const boxInf = 1 - smoothstep(0.05, 0.75, pose.boxDrop);
    if (boxInf > 0.001) {
      const cardCx = (minX + maxX) / 2;
      const cardCy = (minY + maxY) / 2;
      const bx = lerp(cardCx, pose.boxX, boxInf);
      const by = lerp(cardCy, pose.boxY, boxInf);
      const bex = 0.9 * boxInf;
      const bey = 1.12 * boxInf;
      minX = Math.min(minX, bx - bex);
      maxX = Math.max(maxX, bx + bex);
      minY = Math.min(minY, by - bey);
      maxY = Math.max(maxY, by + bey);
    }

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const bw = Math.max(0.5, maxX - minX);
    const bh = Math.max(0.5, maxY - minY);

    // Fit inside the anchor rect — guarantees portrait fan is never clipped
    const s = Math.min((aw * 0.86) / bw, (ah * 0.88) / bh);
    rigRoot.position.set(ax, ay, 0);
    rigRoot.scale.setScalar(s);
    centerOffset.position.set(-cx, -cy, 0);

    // Visibility: show only while hero or unbox anchor intersects (or nearly intersects) the viewport
    const heroVisible = heroEl
      ? (() => {
          const r = heroEl.getBoundingClientRect();
          return r.bottom > -40 && r.top < vh + 40;
        })()
      : false;
    const unboxVisible = unboxEl
      ? (() => {
          const r = unboxEl.getBoundingClientRect();
          return r.bottom > -40 && r.top < vh + 40;
        })()
      : false;
    rigRoot.visible = heroVisible || unboxVisible;
    boxHolder.visible = pose.boxDrop < 0.98;

    // Pose box & deck (single source of truth in models.ts)
    boxHolder.position.set(pose.boxX, pose.boxY, pose.boxZ);
    boxHolder.rotation.set(0, pose.boxRotY, pose.boxRotZ);
    models.tuck.setOpen(pose.flapOpen);
    applyUnboxPoseToDeck(pose, models.deck);

    // Smooth pointer damping
    const kPtr = Math.min(1, dt * 6);
    pointerSmooth.current.x += (pointerTarget.current.x - pointerSmooth.current.x) * kPtr;
    pointerSmooth.current.y += (pointerTarget.current.y - pointerSmooth.current.y) * kPtr;

    // Slow hero idle rotation — stops advancing as scroll takes over so wrap never jumps mid-blend
    heroSpinRef.current.angle += dt * 0.24 * (1 - clamp01(p / 0.05)) * (1 - t * 0.65);
    const heroYaw =
      THREE.MathUtils.euclideanModulo(heroSpinRef.current.angle + Math.PI, Math.PI * 2) - Math.PI;

    const heroWeight = (1 - pose.faceFront) * (1 - smoothstep(0.15, 0.95, t));
    const targetHeroYaw = heroYaw - 0.32 + pointerSmooth.current.x * 0.36;
    const unboxYaw = (1 - pose.faceFront) * -0.35 + pose.fanAmt * -0.08;
    spin.rotation.set(
      lerp(-0.04 - pose.rise * 0.02, 0.2 - pointerSmooth.current.y * 0.12, heroWeight),
      lerp(unboxYaw, targetHeroYaw, heroWeight),
      lerp(0, 0.05 + pointerSmooth.current.x * 0.03, heroWeight),
    );

    const deg = pose.fanAmt * FAN_ARC_DEG;
    const dbg = debugRef.current;
    dbg.progress = Number(p.toFixed(4));
    dbg.fanAngleDeg = Number(deg.toFixed(2));
    dbg.cardCount = CARD_COUNT;
    dbg.phase = p < 0.3 ? "seal" : p < 0.5 ? "draw" : "fan";
    dbg.anchorBlend = Number(t.toFixed(4));
    dbg.scale = Number(s.toFixed(4));
    (window as unknown as { __deckDebug: Record<string, number | string> }).__deckDebug = dbg;
  });

  return (
    <>
      <ambientLight intensity={0.48} />
      <directionalLight position={[5, 10, 7]} intensity={2.3} />
      <directionalLight position={[-7, 5, -5]} intensity={1.0} />
      <directionalLight position={[-5, 2, 8]} intensity={0.65} />

      <group ref={rigRootRef}>
        <group ref={spinRef}>
          <group ref={centerOffsetRef}>
            <group ref={boxHolderRef}>
              {models ? <primitive object={models.tuck.group} /> : null}
            </group>
            {models ? <primitive object={models.deck.group} /> : null}
          </group>
        </group>
      </group>
    </>
  );
}

export default function HomeDeckCanvas({ shared, onReady }: HomeDeckCanvasProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: CAMERA_FOV, position: [0, 0, CAM_Z], near: 0.1, far: 120 }}
      style={{ width: "100%", height: "100%", pointerEvents: "none" }}
    >
      <DeckRigScene shared={shared} onReady={onReady} />
    </Canvas>
  );
}
