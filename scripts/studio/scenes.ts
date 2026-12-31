import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  CARD_H,
  BOX_D,
  BOX_H,
  BOX_W,
  applyUnboxPoseToDeck,
  computeUnboxPose,
  createDeckCards,
  createTuckBox,
  createTuckTextures,
  lerp,
  smoothstep,
  type DeckMaterialsSet,
  type TuckBoxRig,
} from "../../src/lib/three/models";
import {
  PALETTE,
  drawBrandSymbol,
  drawHalftoneCracks,
  drawTracked,
  drawTrackedFit,
  getFontStacks,
  toCanvasTexture,
} from "../../src/lib/three/textures";
import {
  createCutDetailModel,
  createInkDetailModel,
  createLinenDetailModel,
  createStockDetailModel,
} from "../../src/lib/three/specModels";
import {
  PACKET_PITCH,
  charlierPackets,
  fanSpreadCards,
  isolationPose,
  orbitIsolationPose,
  sybilPackets,
  window01,
} from "../../src/lib/three/movesChoreo";

const PAPER = PALETTE.paper;
const CARBON = PALETTE.carbon;

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function makeRadialShadowTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, "rgba(10,10,10,0.42)");
  g.addColorStop(0.4, "rgba(10,10,10,0.22)");
  g.addColorStop(0.75, "rgba(10,10,10,0.06)");
  g.addColorStop(1, "rgba(10,10,10,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addContactShadow(scene: THREE.Scene, x: number, y: number, z: number, sx: number, sz: number, opacity = 0.75, tex?: THREE.Texture) {
  const t = tex ?? makeRadialShadowTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: t,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 2;
  scene.add(m);
  return m;
}

type StudioEnv = {
  renderer: THREE.WebGLRenderer;
  pmrem: THREE.PMREMGenerator;
  envRT: THREE.WebGLRenderTarget;
  shadowTex: THREE.Texture;
  maxAniso: number;
};

let envSingleton: StudioEnv | null = null;

export function getStudioEnv(): StudioEnv {
  if (envSingleton) return envSingleton;
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 1280;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  room.dispose();

  envSingleton = {
    renderer,
    pmrem,
    envRT,
    shadowTex: makeRadialShadowTexture(),
    maxAniso: Math.min(16, renderer.capabilities.getMaxAnisotropy()),
  };
  return envSingleton;
}

type StageOptions = {
  width: number;
  height: number;
  bg?: string;
  fov?: number;
  camPos: [number, number, number];
  target?: [number, number, number];
  groundY?: number | null;
  shadowSize?: number;
  darkGround?: boolean;
  exposure?: number;
};

function createStage(opts: StageOptions) {
  const env = getStudioEnv();
  const { renderer } = env;
  renderer.setSize(opts.width, opts.height, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.bg ?? PAPER);
  scene.environment = env.envRT.texture;
  scene.environmentIntensity = opts.darkGround ? 0.5 : 0.62;

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 32, opts.width / opts.height, 0.1, 200);
  camera.position.set(...opts.camPos);
  camera.lookAt(...(opts.target ?? [0, 0, 0]));

  const ambient = new THREE.AmbientLight(0xffffff, opts.darkGround ? 0.55 : 0.45);
  scene.add(ambient);

  const key = new THREE.DirectionalLight(0xffffff, opts.darkGround ? 3.0 : 2.4);
  key.position.set(5, 10, 7);
  key.castShadow = true;
  const sh = opts.shadowSize ?? 2048;
  key.shadow.mapSize.set(sh, sh);
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 4;
  const camSize = 10;
  key.shadow.camera.left = -camSize;
  key.shadow.camera.right = camSize;
  key.shadow.camera.top = camSize;
  key.shadow.camera.bottom = -camSize;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 40;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
  rim.position.set(-7, 5, -5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xffffff, 0.65);
  fill.position.set(-5, 2, 8);
  scene.add(fill);

  if (opts.groundY !== null && opts.groundY !== undefined) {
    const gMat = new THREE.MeshStandardMaterial({
      color: opts.bg ?? PAPER,
      roughness: 0.96,
      metalness: 0,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), gMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = opts.groundY;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  renderer.toneMappingExposure = opts.exposure ?? 1.04;

  return {
    scene,
    camera,
    renderer,
    shadowTex: env.shadowTex,
    render() {
      renderer.render(scene, camera);
    },
    setSize(w: number, h: number) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
  };
}

function createSealedTuck(aniso: number, textures?: ReturnType<typeof createTuckTextures>) {
  const tuck = createTuckBox({ anisotropy: aniso, shadow: true, textures });
  tuck.setOpen(0);
  return tuck;
}

/** Places a closed tuck box standing upright with its bottom at y=0. */
function placeStandingTuck(tuck: TuckBoxRig, x: number, z: number, yaw = 0, baseY = 0) {
  tuck.group.position.set(x, baseY + BOX_H / 2, z);
  tuck.group.rotation.set(0, yaw, 0);
}

/** Places a tuck box lying flat (front cover facing up) at stack height baseY. */
function placeFlatTuck(tuck: TuckBoxRig, x: number, z: number, yaw = 0, baseY = 0) {
  const holder = new THREE.Group();
  tuck.group.position.set(0, 0, 0);
  tuck.group.rotation.set(0, 0, 0);
  // Rotate inner pivot so front (+Z) faces +Y and box bottom rests on y=0
  tuck.group.rotation.x = -Math.PI / 2;
  tuck.group.position.set(0, BOX_D / 2, 0);
  holder.add(tuck.group);
  holder.position.set(x, baseY, z);
  holder.rotation.y = yaw;
  return holder;
}

/* ------------------------------ Stickers & bundles ------------------------------ */

function createStickerTexture(kind: "ring" | "num" | "bar"): HTMLCanvasElement {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);
  if (kind === "ring" || kind === "num") {
    ctx.fillStyle = kind === "ring" ? PALETTE.carbon : PALETTE.paper;
    ctx.beginPath();
    ctx.arc(256, 256, 248, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = kind === "ring" ? PALETTE.paper : PALETTE.carbon;
    ctx.lineWidth = 4;
    ctx.stroke();
    if (kind === "ring") {
      drawBrandSymbol(ctx, 256, 256, 150, PALETTE.paper);
    } else {
      ctx.fillStyle = PALETTE.carbon;
      ctx.font = `800 210px ${getFontStacks().sans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("01", 256, 272);
    }
  } else {
    ctx.fillStyle = PALETTE.carbon;
    ctx.beginPath();
    ctx.roundRect(8, 116, 496, 280, 34);
    ctx.fill();
    ctx.fillStyle = PALETTE.paper;
    drawTrackedFit(ctx, "ENGINEERED", 256, 234, 5, 430, 56, 800, "sans");
    drawTrackedFit(ctx, "FOR MOTION.", 256, 312, 5, 430, 56, 800, "sans");
  }
  return c;
}

function createStickerPack(aniso: number) {
  const group = new THREE.Group();
  // Backing card
  const c = makeCanvas(1024, 1280);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, 1024, 1280);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(48, 48, 928, 1184);
  ctx.fillStyle = PALETTE.carbon;
  ctx.fillRect(48, 48, 928, 180);
  drawTracked(ctx, "AROUND", 512, 168, 22);
  ctx.font = `400 30px ${getFontStacks().mono}`;
  ctx.fillStyle = PALETTE.ink;
  drawTracked(ctx, "STICKER PACK // SERIES 01", 512, 1140, 3);

  const sheetTex = toCanvasTexture(c, aniso);
  const sheetMat = new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.55 });
  const sheetSide = new THREE.MeshStandardMaterial({ color: "#E5E5E1", roughness: 0.7 });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.028, 2.875), [sheetSide, sheetSide, sheetMat, sheetSide, sheetSide, sheetSide]);
  sheet.position.y = 0.014;
  sheet.castShadow = true;
  sheet.receiveShadow = true;
  group.add(sheet);

  // Stickers attached on sheet (slightly raised) + loose die-cut stickers beside
  const ringTex = toCanvasTexture(createStickerTexture("ring"), aniso);
  const numTex = toCanvasTexture(createStickerTexture("num"), aniso);
  const barTex = toCanvasTexture(createStickerTexture("bar"), aniso);

  const addSticker = (tex: THREE.Texture, size: number, w: number, h: number, x: number, y: number, z: number, rot: number, isRect = false) => {
    const holder = new THREE.Group();
    let mesh: THREE.Mesh;
    if (isRect) {
      // Use alpha plane slightly above thin white backing
      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.012, h),
        new THREE.MeshStandardMaterial({ color: "#F5F5F3", roughness: 0.5 }),
      );
      backing.position.y = 0.006;
      holder.add(backing);
      const mMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4 });
      mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.013;
    } else {
      const r = size / 2;
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(r, r, 0.014, 64),
        new THREE.MeshStandardMaterial({ color: "#F5F5F3", roughness: 0.5 }),
      );
      cyl.position.y = 0.007;
      holder.add(cyl);
      const topMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.38 });
      mesh = new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 64), topMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.0145;
    }
    mesh.receiveShadow = true;
    holder.add(mesh);
    holder.position.set(x, y, z);
    holder.rotation.y = rot;
    return holder;
  };

  group.add(addSticker(ringTex, 0.92, 0, 0, -0.46, 0.028, -0.62, 0.2));
  group.add(addSticker(numTex, 0.92, 0, 0, 0.5, 0.028, -0.58, -0.15));
  group.add(addSticker(barTex, 0, 1.86, 1.05, 0, 0.028, 0.52, 0.05, true));

  // Two loose die-cut round stickers beside the sheet (kept compact for clean bundle framing)
  group.add(addSticker(numTex, 0.72, 0, 0, 1.5, 0, 0.88, 0.4));
  group.add(addSticker(ringTex, 0.72, 0, 0, 1.5, 0.016, 0.06, -0.3));

  return group;
}

function createBrickLidTexture(aniso: number) {
  const c = makeCanvas(1800, 900);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#101010";
  ctx.fillRect(0, 0, 1800, 900);
  ctx.strokeStyle = "rgba(245,245,243,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(44, 44, 1800 - 88, 900 - 88);

  drawBrandSymbol(ctx, 900, 215, 62, PALETTE.paper);
  ctx.fillStyle = PALETTE.paper;
  drawTracked(ctx, "AROUND", 900, 385, 28);
  ctx.font = `400 28px ${getFontStacks().mono}`;
  drawTracked(ctx, "COLLECTOR BRICK BOX // 12 DECKS", 900, 485, 5);
  ctx.strokeStyle = "rgba(245,245,243,0.45)";
  ctx.beginPath();
  ctx.moveTo(520, 550);
  ctx.lineTo(1280, 550);
  ctx.stroke();
  ctx.font = `italic 400 40px ${getFontStacks().serif}`;
  ctx.fillStyle = "#D8D8D4";
  ctx.textAlign = "center";
  ctx.fillText("Kinetic Geometry — Edition 01", 900, 645);
  ctx.font = `400 24px ${getFontStacks().mono}`;
  drawTracked(ctx, "LIMITED TO 2500 DECKS", 900, 765, 5);
  return toCanvasTexture(c, aniso);
}

/**
 * Collector brick box sized to hold 12 Edition 01 tucks standing spine-out (12 × 0.42 + gaps).
 * Returns group with tray at origin; when closed, lid caps tray; when open, lid stands propped
 * on the studio floor directly behind the tray (touching floor, never floating).
 */
function createCollectorTrayAndLid(aniso: number, mode: "closed" | "open" = "closed") {
  const group = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.58, metalness: 0.04 });
  const innerMat = new THREE.MeshStandardMaterial({ color: "#1D1D1D", roughness: 0.85 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: "#161616", roughness: 0.5 });

  const trayW = 12 * 0.435 + 0.2; // 5.42
  const trayD = BOX_W + 0.18; // 1.58
  const wallH = 1.32;
  const t = 0.06;
  const lidH = 0.62;

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(trayW, t, trayD), [boardMat, boardMat, innerMat, boardMat, boardMat, boardMat]);
  bottom.position.y = t / 2;
  bottom.receiveShadow = true;
  bottom.castShadow = true;
  group.add(bottom);

  const wallSpecs: [number, number, number, number, number][] = [
    [t, wallH, trayD, -trayW / 2 + t / 2, 0],
    [t, wallH, trayD, trayW / 2 - t / 2, 0],
    [trayW - t * 2, wallH, t, 0, -trayD / 2 + t / 2],
    [trayW - t * 2, wallH, t, 0, trayD / 2 - t / 2],
  ];
  for (const [w, h, d, x, z] of wallSpecs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [edgeMat, edgeMat, edgeMat, edgeMat, edgeMat, edgeMat]);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  if (mode === "open") {
    const sharedTex = createTuckTextures(aniso);
    for (let i = 0; i < 12; i++) {
      const tuck = createTuckBox({ anisotropy: aniso, shadow: true, textures: sharedTex });
      tuck.setOpen(0);
      const x = (i - 5.5) * 0.435;
      placeStandingTuck(tuck, x, 0, Math.PI / 2, t); // spine (-X local) faces +Z camera
      group.add(tuck.group);
    }
  }

  // Rigid lid shell: top panel + 4 skirt walls, outer depth lidH
  const lid = new THREE.Group();
  const lidTex = createBrickLidTexture(aniso);
  const lidTopMat = new THREE.MeshStandardMaterial({ map: lidTex, roughness: 0.46, metalness: 0.05 });
  const lw = trayW + 0.16;
  const ld = trayD + 0.16;
  const lt = 0.05;
  const lidPanel = new THREE.Mesh(new THREE.BoxGeometry(lw, lt, ld), [boardMat, boardMat, lidTopMat, innerMat, boardMat, boardMat]);
  lidPanel.position.y = lidH - lt / 2;
  lidPanel.castShadow = true;
  lidPanel.receiveShadow = true;
  lid.add(lidPanel);
  const skirtSpecs: [number, number, number, number, number][] = [
    [lt, lidH - lt, ld, -lw / 2 + lt / 2, 0],
    [lt, lidH - lt, ld, lw / 2 - lt / 2, 0],
    [lw - lt * 2, lidH - lt, lt, 0, -ld / 2 + lt / 2],
    [lw - lt * 2, lidH - lt, lt, 0, ld / 2 - lt / 2],
  ];
  for (const [w, h, d, x, z] of skirtSpecs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boardMat);
    m.position.set(x, (h + lt) / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    lid.add(m);
  }

  if (mode === "closed") {
    lid.position.set(0, wallH - 0.04, 0); // sits over tray walls, top at y ≈ 1.9
    group.add(lid);
  } else {
    // Stand lid on its top face facing camera: rotate π about Z? Simpler: tilt back about its back-bottom edge
    // Wrap lid in pivot at its top edge so lid art faces +Z camera and bottom rests on floor y=0
    const pivot = new THREE.Group();
    // Rotate lid so its outer face (originally +Y normal) faces +Z toward camera: rx = +π/2 maps +Y -> +Z
    // In lid local space, +Y panel is at y = lidH - lt/2 and skirts extend down toward y=0.
    // After rx = +π/2: local +Y -> +Z, local +Z -> -Y. Outer panel ends up at z = +lidH.
    // Put pivot so lowest point touches floor: local z extent [-ld/2, +ld/2] maps to world y ∈ [-ld/2, +ld/2].
    pivot.position.set(0, 0.973, -trayD / 2 - 0.95);
    pivot.rotation.x = Math.PI / 2 - 0.2; // lean slightly back (top away from camera)
    const inner = new THREE.Group();
    inner.position.set(0, -(lidH - lt / 2), 0); // center outer face at pivot origin
    inner.add(lid);
    pivot.add(inner);
    group.add(pivot);
  }

  return group;
}

/* ------------------------------ Archive custom boxes ------------------------------ */

function createArchiveTextures(kind: "proto" | "monograph" | "mono" | "edition02", aniso: number) {
  const base = createTuckTextures(aniso);
  const c = makeCanvas(1024, 1434);
  const ctx = c.getContext("2d")!;
  const { sans, mono, serif } = getFontStacks();

  if (kind === "proto") {
    ctx.fillStyle = "#EAE4D8";
    ctx.fillRect(0, 0, 1024, 1434);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 5;
    ctx.strokeRect(70, 70, 884, 1294);
    drawTracked(ctx, "AROUND", 512, 250, 18);
    drawTrackedFit(ctx, "00", 512, 740, 10, 620, 420, 800, "sans");
    ctx.font = `400 34px ${mono}`;
    drawTracked(ctx, "PROTOTYPE — UNCOATED", 512, 920, 4);
    drawTracked(ctx, "100 COPIES // MILANO", 512, 980, 3);
    ctx.font = `italic 400 44px ${serif}`;
    ctx.textAlign = "center";
    ctx.fillText("Studio proof, never sold", 512, 1230);
  } else if (kind === "monograph") {
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, 1024, 1434);
    ctx.strokeStyle = PALETTE.carbon;
    ctx.lineWidth = 14;
    ctx.strokeRect(64, 64, 896, 1306);
    ctx.fillStyle = PALETTE.carbon;
    ctx.fillRect(64, 64, 896, 290);
    ctx.fillStyle = PALETTE.paper;
    drawTracked(ctx, "AROUND", 512, 255, 22);
    drawTrackedFit(ctx, "MONOGRAPH", 512, 610, 4, 780, 130, 800, "sans");
    drawTrackedFit(ctx, "VOLUME 1", 512, 750, 8, 780, 120, 800, "sans");
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(160, 830);
    ctx.lineTo(864, 830);
    ctx.stroke();
    drawTracked(ctx, "500 NUMBERED DECKS", 512, 920, 4);
    ctx.font = `italic 400 46px ${serif}`;
    ctx.textAlign = "center";
    ctx.fillText("First public edition", 512, 1220);
    drawTracked(ctx, "2024 // SOLD OUT", 512, 1300, 3);
  } else if (kind === "mono") {
    ctx.fillStyle = "#0F0F0F";
    ctx.fillRect(0, 0, 1024, 1434);
    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(0, 0, 1024, 220);
    ctx.fillStyle = PALETTE.carbon;
    drawTracked(ctx, "AROUND", 512, 150, 20);
    ctx.strokeStyle = PALETTE.paper;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(512, 650, 250, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(512, 650, 218, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.paper;
    drawTracked(ctx, "MONOCHROME", 512, 1060, 8);
    drawTracked(ctx, "STUDY — 2025", 512, 1140, 5);
    ctx.font = `400 30px ${mono}`;
    drawTracked(ctx, "CARBON DORSAL / 750 RUN", 512, 1290, 3);
    // Replace top lid texture too
    const lidC = makeCanvas(1024, 284);
    const lctx = lidC.getContext("2d")!;
    lctx.fillStyle = "#0F0F0F";
    lctx.fillRect(0, 0, 1024, 284);
    lctx.fillStyle = PALETTE.paper;
    drawTracked(lctx, "AROUND", 512, 178, 24);
    base.lidTop = toCanvasTexture(lidC, aniso);
  } else {
    ctx.fillStyle = PALETTE.concrete;
    ctx.fillRect(0, 0, 1024, 1434);
    drawHalftoneCracks(ctx, 1024, 1434, {
      seed: 2027,
      epicenters: 3,
      dotPitch: 12,
      haloRadius: 150,
      maxDotScale: 0.3,
      region: { x: 60, y: 300, w: 904, h: 960 },
    });
    ctx.fillStyle = PALETTE.carbon;
    ctx.fillRect(0, 0, 1024, 220);
    ctx.fillStyle = PALETTE.paper;
    drawTracked(ctx, "AROUND", 512, 150, 20);
    ctx.fillStyle = PALETTE.concrete;
    ctx.beginPath();
    ctx.arc(512, 690, 285, 0, Math.PI * 2);
    ctx.fill();
    drawTrackedFit(ctx, "02", 512, 805, 10, 480, 340, 800, "sans");
    ctx.fillStyle = PALETTE.ink;
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(512, 690, 280, 0, Math.PI * 2);
    ctx.stroke();
    drawTracked(ctx, "IN PROTOTYPING", 512, 1140, 6);
    drawTracked(ctx, "EDITION 02 // 2027", 512, 1220, 4);
    ctx.font = `italic 400 42px ${serif}`;
    ctx.textAlign = "center";
    ctx.fillText("Expected at the studio soon", 512, 1310);
  }

  base.front = toCanvasTexture(c, aniso);
  return base;
}

/* ------------------------------ Still compositions ------------------------------ */

export type StillSpec = { id: string; width: number; height: number };

export const STILLS: StillSpec[] = [
  { id: "edition-01-front", width: 1200, height: 1200 },
  { id: "edition-01-angle", width: 1200, height: 1200 },
  { id: "edition-01-back", width: 1200, height: 1200 },
  { id: "edition-01-open", width: 1200, height: 1200 },
  { id: "edition-01-fan", width: 1400, height: 1100 },
  { id: "hero-poster", width: 1400, height: 1400 },
  { id: "unbox-poster-seal", width: 1400, height: 1100 },
  { id: "unbox-poster-draw", width: 1400, height: 1100 },
  { id: "unbox-poster-fan", width: 1400, height: 1100 },
  { id: "edition-01-motion-poster", width: 1280, height: 720 },
  { id: "half-brick-main", width: 1200, height: 1200 },
  { id: "half-brick-angle", width: 1200, height: 1200 },
  { id: "half-brick-open", width: 1200, height: 1200 },
  { id: "half-brick-detail", width: 1200, height: 1200 },
  { id: "full-brick-main", width: 1200, height: 1200 },
  { id: "full-brick-angle", width: 1200, height: 1200 },
  { id: "full-brick-open", width: 1200, height: 1200 },
  { id: "full-brick-detail", width: 1200, height: 1200 },
  { id: "proto-00", width: 1000, height: 1000 },
  { id: "monograph-v1", width: 1000, height: 1000 },
  { id: "monochrome-study", width: 1000, height: 1000 },
  { id: "edition-02", width: 1000, height: 1000 },
  { id: "spec-ink", width: 1200, height: 1000 },
  { id: "spec-linen", width: 1200, height: 1000 },
  { id: "spec-stock", width: 1200, height: 1000 },
  { id: "spec-cut", width: 1200, height: 1000 },
];

export function renderStillDataUrl(id: string): string {
  const spec = STILLS.find((s) => s.id === id);
  const w = spec?.width ?? 1200;
  const h = spec?.height ?? 1200;
  const aniso = getStudioEnv().maxAniso;

  const darkSpec = id.startsWith("spec-");

  if (darkSpec) {
    const stage = createStage({
      width: w,
      height: h,
      bg: CARBON,
      darkGround: true,
      groundY: null,
      camPos: [0, 1.4, 10.5],
      target: [0, 0.1, 0],
      fov: 32,
      exposure: 1.15,
    });
    const rimTop = new THREE.DirectionalLight(0xffffff, 1.6);
    rimTop.position.set(-4, -5, 6);
    stage.scene.add(rimTop);

    const model =
      id === "spec-ink"
        ? createInkDetailModel(aniso)
        : id === "spec-linen"
          ? createLinenDetailModel()
          : id === "spec-stock"
            ? createStockDetailModel(aniso)
            : createCutDetailModel();
    stage.scene.add(model.group);
    model.update(0.6, 1);
    stage.scene.updateMatrixWorld(true);
    // Auto-frame bounding sphere
    const bbox = new THREE.Box3().setFromObject(model.group);
    const center = bbox.getCenter(new THREE.Vector3());
    const size = bbox.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y * (w / h), size.z * 0.6);
    const dist = (maxDim / (2 * Math.tan(((stage.camera.fov * Math.PI) / 180) / 2))) * 1.12;
    stage.camera.position.set(center.x + 0.6, center.y + 1.2, center.z + dist);
    stage.camera.lookAt(center);
    stage.render();
    return stage.renderer.domElement.toDataURL("image/jpeg", 0.94);
  }

  if (id === "hero-poster") {
    const stage = createStage({
      width: w,
      height: h,
      bg: CARBON,
      darkGround: true,
      groundY: null,
      camPos: [0, 0.2, 6.2],
      target: [0, 0, 0],
      fov: 32,
    });
    // Halftone crack backdrop plane behind the box
    const hc = makeCanvas(1600, 1600);
    const hctx = hc.getContext("2d")!;
    hctx.fillStyle = CARBON;
    hctx.fillRect(0, 0, 1600, 1600);
    drawHalftoneCracks(hctx, 1600, 1600, {
      seed: 117,
      epicenters: 6,
      dotPitch: 13,
      haloRadius: 190,
      maxDotScale: 0.46,
      lineColor: "rgba(245,245,243,0.5)",
      dotColor: "rgba(245,245,243,0.75)",
    });
    const htex = toCanvasTexture(hc, aniso);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 11),
      new THREE.MeshBasicMaterial({ map: htex }),
    );
    plane.position.z = -2.2;
    stage.scene.add(plane);

    const tuck = createSealedTuck(aniso);
    tuck.group.rotation.set(0.2, -0.5, -0.07);
    tuck.group.position.set(0, 0.05, 0);
    stage.scene.add(tuck.group);
    stage.render();
    return stage.renderer.domElement.toDataURL("image/jpeg", 0.94);
  }

  if (id === "unbox-poster-seal" || id === "unbox-poster-draw" || id === "unbox-poster-fan") {
    const p = id === "unbox-poster-seal" ? 0.24 : id === "unbox-poster-draw" ? 0.44 : 0.95;
    const stage = createStage({
      width: w,
      height: h,
      bg: PAPER,
      groundY: null,
      camPos: [1.5, 1.2, 6.2],
      target: [0, 0.1, 0],
      fov: 32,
    });
    const rig = buildUnboxRigStage(stage.scene, p, aniso);
    if (id === "unbox-poster-seal") {
      stage.camera.position.set(1.6, 1.6, 5.6);
      stage.camera.lookAt(0, 0.12, 0);
      addContactShadow(stage.scene, 0, -1.12, 0.2, 3.6, 2.4, 0.45, stage.shadowTex);
    } else if (id === "unbox-poster-draw") {
      rig.root.rotation.set(-0.04, 0.12, 0);
      stage.camera.position.set(1.9, 1.8, 8.0);
      stage.camera.lookAt(0, 0.78, 0);
    } else {
      rig.boxHolder.visible = false;
      rig.root.rotation.set(-0.06, -0.12, 0);
      stage.camera.position.set(0.3, 0.4, 6.3);
      stage.camera.lookAt(0, -0.06, 0);
    }
    stage.render();
    return stage.renderer.domElement.toDataURL("image/jpeg", 0.94);
  }

  if (id === "edition-01-motion-poster") {
    const stage = createStage({
      width: w,
      height: h,
      bg: PAPER,
      groundY: null,
      camPos: [0.4, 0.6, 5.6],
      target: [0, -0.06, 0],
      fov: 33,
    });
    const rig = buildUnboxRigStage(stage.scene, 1, aniso);
    rig.boxHolder.visible = false;
    rig.root.rotation.set(-0.06, -0.14, 0);
    stage.render();
    return stage.renderer.domElement.toDataURL("image/jpeg", 0.94);
  }

  // Standard product / archive stills on paper studio sweep
  if (id.startsWith("edition-01")) {
    if (id === "edition-01-fan") {
      const stage = createStage({
        width: w,
        height: h,
        bg: PAPER,
        groundY: -1.28,
        camPos: [-0.55, 2.0, 8.8],
        target: [-0.72, -0.12, 0],
        fov: 32,
      });
      const rig = buildUnboxRigStage(stage.scene, 1, aniso);
      rig.root.rotation.set(-0.05, -0.1, 0);
      // Open tuck box resting on the studio floor to the left of the fan (non-overlapping)
      rig.setStaticPose(1, { boxX: -2.68, boxY: -0.3, boxZ: -0.3, boxRotY: 0.36, boxRotZ: 0 });
      rig.root.rotation.set(-0.05, -0.1, 0);
      addContactShadow(stage.scene, -2.68, -1.275, -0.3, 3.2, 2.4, 0.65, stage.shadowTex);
      addContactShadow(stage.scene, 0.1, -1.275, 0.4, 4.4, 1.6, 0.4, stage.shadowTex);
      stage.render();
      return stage.renderer.domElement.toDataURL("image/png");
    }

    const stage = createStage({
      width: w,
      height: h,
      bg: PAPER,
      groundY: 0,
      camPos: [0.55, 1.85, 4.95],
      target: [0, 0.98, 0],
      fov: 30,
    });

    if (id === "edition-01-open") {
      const rig = buildUnboxRigStage(stage.scene, 0.42, aniso);
      rig.setStaticPose(0.42);
      rig.root.rotation.set(0, -0.32, 0);
      stage.camera.position.set(2.7, 2.2, 6.7);
      stage.camera.lookAt(0, 0.46, 0);
      addContactShadow(stage.scene, 0, -0.976, 0.1, 3.2, 2.2, 0.5, stage.shadowTex);
      stage.render();
      return stage.renderer.domElement.toDataURL("image/png");
    }

    const tuck = createSealedTuck(aniso);
    let yaw = 0.22;
    let camX = 0.55;
    if (id === "edition-01-front") {
      yaw = 0.2;
      camX = 0.5;
    }
    if (id === "edition-01-angle") {
      yaw = -0.62;
      camX = 0.6;
    }
    if (id === "edition-01-back") {
      yaw = Math.PI - 0.28;
      camX = 0.5;
    }
    placeStandingTuck(tuck, 0, 0, yaw, 0);
    stage.scene.add(tuck.group);
    addContactShadow(stage.scene, 0, 0.004, 0.15, 3.4, 1.8, 0.8, stage.shadowTex);
    stage.camera.position.set(camX, 1.85, 4.95);
    stage.camera.lookAt(0, 0.98, 0);
    stage.render();
    return stage.renderer.domElement.toDataURL("image/png");
  }

  if (id.startsWith("half-brick")) {
    const stage = createStage({
      width: w,
      height: h,
      bg: PAPER,
      groundY: 0,
      camPos: [5.8, 6.4, 11.6],
      target: [0.45, 0.7, 0.15],
      fov: 32,
    });
    const shared = createTuckTextures(aniso);
    const g = new THREE.Group();

    if (id === "half-brick-detail") {
      const a = createSealedTuck(aniso, shared);
      placeStandingTuck(a, -0.95, 0, 0.28, 0);
      const b = createSealedTuck(aniso, shared);
      placeStandingTuck(b, 0.65, -0.35, -0.12, 0);
      const stickers = createStickerPack(aniso);
      stickers.position.set(2.55, 0, 0.85);
      stickers.rotation.y = -0.28;
      g.add(a.group, b.group, stickers);
      stage.camera.position.set(3.2, 4.6, 8.2);
      stage.camera.lookAt(0.85, 0.65, 0.2);
    } else if (id === "half-brick-open") {
      // 6 decks lying flat in a clean 3×2 grid on the studio floor (zero overlaps) + sticker pack in front
      for (let i = 0; i < 6; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const t = createSealedTuck(aniso, shared);
        const holder = placeFlatTuck(t, (col - 1) * 1.68, row === 0 ? -1.24 : 1.18, (i - 2.5) * 0.035, 0);
        g.add(holder);
      }
      const stickers = createStickerPack(aniso);
      stickers.position.set(-0.3, 0, 3.85);
      stickers.rotation.y = -0.08;
      g.add(stickers);
      stage.camera.position.set(0.9, 10.2, 10.4);
      stage.camera.lookAt(0.05, 0.05, 1.35);
    } else {
      // Back row: 3 standing upright; Front: 2 lying flat stacked + 1 standing + sticker pack
      const xs = [-1.55, -0.05, 1.45];
      const yaws = [0.14, -0.03, -0.16];
      xs.forEach((x, i) => {
        const t = createSealedTuck(aniso, shared);
        placeStandingTuck(t, x, -1.05, yaws[i], 0);
        g.add(t.group);
      });
      const s1 = createSealedTuck(aniso, shared);
      g.add(placeFlatTuck(s1, -1.5, 1.05, 0.18, 0));
      const s2 = createSealedTuck(aniso, shared);
      g.add(placeFlatTuck(s2, -1.46, 1.02, -0.08, BOX_D + 0.004));
      const frontStanding = createSealedTuck(aniso, shared);
      placeStandingTuck(frontStanding, 0.3, 1.15, 0.24, 0);
      g.add(frontStanding.group);

      const stickers = createStickerPack(aniso);
      stickers.position.set(2.35, 0, 1.1);
      stickers.rotation.y = -0.24;
      stickers.scale.setScalar(0.86);
      g.add(stickers);

      if (id === "half-brick-angle") {
        stage.camera.position.set(-7.4, 6.8, 11.4);
        stage.camera.lookAt(0.4, 0.65, 0.1);
      }
    }
    stage.scene.add(g);
    addContactShadow(stage.scene, 0.4, 0.004, 0.2, 8.5, 6.5, 0.6, stage.shadowTex);
    stage.render();
    return stage.renderer.domElement.toDataURL("image/png");
  }

  if (id.startsWith("full-brick")) {
    const isOpen = id === "full-brick-open" || id === "full-brick-detail";
    const stage = createStage({
      width: w,
      height: h,
      bg: PAPER,
      groundY: 0,
      camPos: [4.8, 5.2, 10.4],
      target: [0, 1.1, -0.4],
      fov: 32,
    });
    const brick = createCollectorTrayAndLid(aniso, isOpen ? "open" : "closed");
    stage.scene.add(brick);

    if (id === "full-brick-main") {
      const a = createSealedTuck(aniso);
      placeStandingTuck(a, 3.6, 0.7, -0.3, 0);
      const b = createSealedTuck(aniso);
      placeStandingTuck(b, 2.95, 1.6, 0.25, 0);
      stage.scene.add(a.group, b.group);
      stage.camera.position.set(4.6, 5.0, 11.2);
      stage.camera.lookAt(0.75, 0.95, 0.1);
    } else if (id === "full-brick-angle") {
      stage.camera.position.set(-5.4, 5.6, 10.8);
      stage.camera.lookAt(0, 1.0, 0);
    } else if (id === "full-brick-open") {
      stage.camera.position.set(3.4, 5.4, 9.6);
      stage.camera.lookAt(0, 1.05, -0.55);
    } else if (id === "full-brick-detail") {
      const a = createSealedTuck(aniso);
      placeStandingTuck(a, -3.55, 0.85, 0.42, 0);
      stage.scene.add(a.group);
      stage.camera.position.set(-4.4, 3.7, 7.8);
      stage.camera.lookAt(-0.2, 1.05, -0.35);
    }
    addContactShadow(stage.scene, 0, 0.004, -0.5, 11, 8, 0.6, stage.shadowTex);
    stage.render();
    return stage.renderer.domElement.toDataURL("image/png");
  }

  // Archive items
  const kindMap: Record<string, "proto" | "monograph" | "mono" | "edition02"> = {
    "proto-00": "proto",
    "monograph-v1": "monograph",
    "monochrome-study": "mono",
    "edition-02": "edition02",
  };
  const kind = kindMap[id] ?? "proto";
  const stage = createStage({
    width: w,
    height: h,
    bg: PAPER,
    groundY: 0,
    camPos: [0.85, 2.15, 5.15],
    target: [0, 1.0, 0],
    fov: 30,
  });
  const tex = createArchiveTextures(kind, aniso);
  const tuck = createSealedTuck(aniso, tex);
  placeStandingTuck(tuck, 0, 0, kind === "mono" ? 0.18 : -0.24, 0);
  stage.scene.add(tuck.group);

  if (kind === "proto") {
    // Small cotton test card lying beside (fully inside frame)
    const deck = createDeckCards({ count: 1, anisotropy: aniso, withLinen: false, shadow: true });
    deck.setCardLocal(0, 0, 0.012, 0, -Math.PI / 2, 0, 0.35);
    deck.group.position.set(1.08, 0, 0.85);
    deck.commit();
    stage.scene.add(deck.group);
    stage.camera.position.set(0.6, 2.2, 5.9);
    stage.camera.lookAt(0.32, 0.92, 0.15);
  }
  addContactShadow(stage.scene, 0, 0.004, 0.1, 3.6, 1.8, 0.85, stage.shadowTex);
  stage.render();
  return stage.renderer.domElement.toDataURL("image/png");
}

/* ------------------------------ Shared unbox stage for stills & hero video ------------------------------ */

type UnboxStageRig = {
  root: THREE.Group;
  boxHolder: THREE.Group;
  tuck: TuckBoxRig;
  deck: DeckMaterialsSet;
  setStaticPose: (p: number, boxOverride?: { boxX: number; boxY: number; boxZ: number; boxRotY: number; boxRotZ: number }) => void;
};

function buildUnboxRigStage(scene: THREE.Scene, p: number, aniso: number): UnboxStageRig {
  const root = new THREE.Group();
  scene.add(root);

  const boxHolder = new THREE.Group();
  const tuck = createTuckBox({ anisotropy: aniso, shadow: true });
  boxHolder.add(tuck.group);
  root.add(boxHolder);

  const deck = createDeckCards({ anisotropy: aniso, shadow: true });
  root.add(deck.group);

  const rig: UnboxStageRig = {
    root,
    boxHolder,
    tuck,
    deck,
    setStaticPose(pVal, boxOverride) {
      const pose = computeUnboxPose(pVal);
      const bx = boxOverride ? boxOverride.boxX : pose.boxX;
      const by = boxOverride ? boxOverride.boxY : pose.boxY;
      const bz = boxOverride ? boxOverride.boxZ : pose.boxZ;
      const bry = boxOverride ? boxOverride.boxRotY : pose.boxRotY;
      const brz = boxOverride ? boxOverride.boxRotZ : pose.boxRotZ;

      // Frame offset: center between box (at bottom) and deck/fan (higher up)
      boxHolder.position.set(bx, by - 0.06, bz);
      boxHolder.rotation.set(0, bry, brz);
      tuck.setOpen(pose.flapOpen);
      applyUnboxPoseToDeck(pose, deck);
      // When fan is open, fan bounds midY ~ -0.06 and seated deck center is around cardsCenterY:
      // shift whole rig so subject sits centered around y=0.15
      const subjectMidY = lerp(pose.boxY * 0.4, 0.12, pose.fanAmt);
      root.position.set(0, -subjectMidY * 0.65, 0);
      root.rotation.set(-0.06, 0, 0);

    },
  };
  rig.setStaticPose(p);
  return rig;
}

/* ------------------------------ Mannequin studio hands for Moves ------------------------------ */

function createFinger(radius: number, length: number, color = "#2C2C2A") {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.05 });
  const geo = new THREE.CapsuleGeometry(radius, length, 12, 24);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // Put tip (top of capsule) near origin for easy positioning
  mesh.position.y = -(length / 2 + radius);
  group.add(mesh);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.96, 20, 16), mat);
  tip.position.y = -length - radius;
  group.add(tip);
  return group;
}

/* ------------------------------ Moves & product video frame generators ------------------------------ */

export type VideoKind =
  | "edition-01-fan"
  | "thumb-fan"
  | "pressure-fan"
  | "charlier-cut"
  | "sybil-cut"
  | "card-isolation"
  | "orbit-isolation";

export const VIDEO_SPECS: { kind: VideoKind; width: number; height: number; fps: number; duration: number }[] = [
  { kind: "edition-01-fan", width: 1280, height: 720, fps: 24, duration: 6 },
  { kind: "thumb-fan", width: 960, height: 540, fps: 24, duration: 6 },
  { kind: "pressure-fan", width: 960, height: 540, fps: 24, duration: 6 },
  { kind: "charlier-cut", width: 960, height: 540, fps: 24, duration: 6 },
  { kind: "sybil-cut", width: 960, height: 540, fps: 24, duration: 6 },
  { kind: "card-isolation", width: 960, height: 540, fps: 24, duration: 6 },
  { kind: "orbit-isolation", width: 960, height: 540, fps: 24, duration: 6 },
];

export function renderHalftoneCracksDataUrl(w = 1600, h = 1600): string {
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = CARBON;
  ctx.fillRect(0, 0, w, h);
  drawHalftoneCracks(ctx, w, h, {
    seed: 117,
    epicenters: 7,
    dotPitch: 12,
    haloRadius: 210,
    maxDotScale: 0.5,
    lineColor: "rgba(245,245,243,0.55)",
    dotColor: "rgba(245,245,243,0.78)",
  });
  return c.toDataURL("image/png");
}

/** Smooth 0->1->0 envelope with holds at 0 and 1; exact 0 at t=0 and t=1 for seamless loops. */
function envWindow(t: number, tOpen0: number, tOpen1: number, tClose0: number, tClose1: number) {
  return smoothstep(tOpen0, tOpen1, t) * (1 - smoothstep(tClose0, tClose1, t));
}

type CachedVideoRig = {
  kind: VideoKind;
  dispose: () => void;
  renderFrame: (t: number) => void;
};

let activeVideoRig: CachedVideoRig | null = null;

export function prepareVideo(kind: VideoKind, width: number, height: number) {
  if (!activeVideoRig || activeVideoRig.kind !== kind) {
    if (activeVideoRig) activeVideoRig.dispose();
    activeVideoRig = createVideoRig(kind, width, height);
  }
  getStudioEnv().renderer.setSize(width, height, false);
  activeVideoRig.renderFrame(0);
}

export function renderVideoFrameAt(kind: VideoKind, t: number, width: number, height: number): string {
  if (!activeVideoRig || activeVideoRig.kind !== kind) {
    if (activeVideoRig) activeVideoRig.dispose();
    activeVideoRig = createVideoRig(kind, width, height);
  }
  const env = getStudioEnv();
  env.renderer.setSize(width, height, false);
  activeVideoRig.renderFrame(t);
  return env.renderer.domElement.toDataURL("image/jpeg", 0.94);
}

function createVideoRig(kind: VideoKind, width: number, height: number): CachedVideoRig {
  const aniso = getStudioEnv().maxAniso;

  if (kind === "edition-01-fan") {
    const stage = createStage({
      width,
      height,
      bg: PAPER,
      groundY: -2.25,
      camPos: [0, 1.5, 11.6],
      target: [0, 0.1, 0],
      fov: 33,
    });
    const root = new THREE.Group();
    stage.scene.add(root);
    const boxHolder = new THREE.Group();
    const tuck = createTuckBox({ anisotropy: aniso, shadow: true });
    boxHolder.add(tuck.group);
    root.add(boxHolder);
    const deck = createDeckCards({ anisotropy: aniso, shadow: true });
    root.add(deck.group);
    const contact = addContactShadow(stage.scene, 0, -2.245, 0.3, 4.5, 2.4, 0.6, getStudioEnv().shadowTex);

    return {
      kind,
      dispose() {
        deck.dispose();
        tuck.dispose();
      },
      renderFrame(t) {
        // Loop choreography: closed hold -> flap open -> draw -> 128° fan hold -> reverse close -> sealed
        // Forward progress p goes 0 -> 1 -> 0 over t ∈ [0,1]
        const fwd = smoothstep(0.02, 0.36, t) * (1 - smoothstep(0.64, 0.98, t));
        const p = fwd;
        const pose = computeUnboxPose(p);
        root.rotation.y = (1 - pose.faceFront) * (-0.52 + Math.sin(t * Math.PI * 2) * 0.18);
        root.rotation.x = -0.05;

        boxHolder.position.set(pose.boxX, pose.boxY - 0.06, pose.boxZ);
        boxHolder.rotation.set(0, pose.boxRotY, pose.boxRotZ);
        tuck.setOpen(pose.flapOpen);
        applyUnboxPoseToDeck(pose, deck);

        // Vertical framing blends between box center (y≈-0.06) and fan center (y≈0.05)
        const subjectCenterY = lerp(pose.boxY - 0.02, -0.05, pose.fanAmt);
        root.position.y = -subjectCenterY * 0.85;

        contact.position.x = root.position.x;
        const s = lerp(1.0, 1.35, pose.fanAmt);
        contact.scale.set(s, 1, 1);
        stage.render();
      },
    };
  }

  // Moves share a clean paper studio with soft shadows and matte charcoal mannequin fingers
  const stage = createStage({
    width,
    height,
    bg: PAPER,
    groundY: -2.6,
    camPos: [0, 0.9, 10.2],
    target: [0, 0.1, 0],
    fov: 33,
  });

  if (kind === "thumb-fan" || kind === "pressure-fan") {
    const pivotHolder = new THREE.Group();
    stage.scene.add(pivotHolder);
    const deck = createDeckCards({ anisotropy: aniso, shadow: true });
    pivotHolder.add(deck.group);

    const thumbLeft = createFinger(0.26, 2.4);
    const thumbRight = createFinger(0.26, 2.4);
    const supportFinger1 = createFinger(0.21, 2.2, "#242422");
    const supportFinger2 = createFinger(0.21, 2.2, "#242422");
    stage.scene.add(thumbLeft, thumbRight, supportFinger1, supportFinger2);

    return {
      kind,
      dispose: () => deck.dispose(),
      renderFrame(t) {
        const fan = envWindow(t, 0.06, 0.42, 0.62, 0.96);
        const angleArc = fan * (128 * Math.PI) / 180;

        // Turn dorsal backs toward +Z camera (rotation.y ~ π) and tilt for a clean 3/4 studio view
        pivotHolder.rotation.set(-0.18, Math.PI - 0.3 + fan * 0.1, 0.22 - fan * 0.16);
        pivotHolder.position.set(0, 0.45, 0);
        pivotHolder.updateMatrixWorld(true);

        const pivotOffset = CARD_H * 0.42;
        const fanPivotY = -0.88;
        for (let i = 0; i < 52; i++) {
          const uNorm = (i / 51) * 2 - 1;
          const sweep = uNorm * angleArc * 0.5;
          const rotZ = -sweep;
          const fx = -pivotOffset * Math.sin(rotZ);
          const fy = fanPivotY + pivotOffset * Math.cos(rotZ);
          const sx = 0;
          const sy = -0.1; // stack center relative to pivotHolder
          const px = lerp(sx, fx, fan);
          const py = lerp(sy, fy, fan);
          const sz = (i - 25.5) * 0.0065;
          const fz = (i - 25.5) * 0.0086;
          deck.setCardLocal(i, px, py, lerp(sz, fz, fan), 0, 0, lerp(0, rotZ, fan));
        }
        deck.commit();

        // Left thumb anchors at bottom-left pivot in deck local -> convert to world
        const pivotWorld = new THREE.Vector3(0, fanPivotY + 0.05, 0.25).applyMatrix4(pivotHolder.matrixWorld);
        thumbLeft.position.copy(pivotWorld).add(new THREE.Vector3(-0.22, -0.1, 0.38));
        thumbLeft.rotation.set(0.65, 0.1, 0.45);

        // Right thumb sweeps across the upper-left rim along the fan arc
        const sweepAng = -angleArc * 0.5 + 0.3;
        const localTip = new THREE.Vector3(
          Math.sin(sweepAng) * 1.55 - 0.25,
          fanPivotY + Math.cos(sweepAng) * 1.55 + 0.15,
          0.35,
        );
        const tipWorld = localTip.applyMatrix4(pivotHolder.matrixWorld);
        thumbRight.position.copy(tipWorld).add(new THREE.Vector3(-0.28 - fan * 0.18, 0.42, 0.52));
        thumbRight.rotation.set(0.6, 0, 0.55 - fan * 0.35);

        supportFinger1.position.copy(pivotWorld).add(new THREE.Vector3(0.28, 0.38, -0.32));
        supportFinger1.rotation.set(-0.55, 0, -0.25);
        supportFinger2.position.copy(pivotWorld).add(new THREE.Vector3(0.58, 0.55, -0.36));
        supportFinger2.rotation.set(-0.55, 0, -0.35);

        if (kind === "pressure-fan") {
          // Second thumb presses opposite top corner rather than drawing across
          thumbLeft.position.copy(pivotWorld).add(new THREE.Vector3(-0.55 - fan * 0.12, -0.05, 0.42));
          thumbLeft.rotation.set(0.5, 0, 0.15);
          stage.camera.position.set(-2.6, 1.8, 9.8);
          stage.camera.lookAt(0, 0.2, 0);
        } else {
          stage.camera.position.set(0.6, 1.2, 10.4);
          stage.camera.lookAt(0, 0.25, 0);
        }
        stage.render();
      },
    };
  }

  if (kind === "charlier-cut") {
    const root = new THREE.Group();
    stage.scene.add(root);
    const lower = createDeckCards({ count: 26, startIndex: 0, anisotropy: aniso, shadow: true });
    const upper = createDeckCards({ count: 26, startIndex: 26, anisotropy: aniso, shadow: true });
    root.add(lower.group, upper.group);

    const thumb = createFinger(0.26, 2.4);
    const index = createFinger(0.22, 2.4);
    const ring = createFinger(0.21, 2.2, "#242422");
    stage.scene.add(thumb, index, ring);

    const layoutPacket = (d: DeckMaterialsSet) => {
      for (let i = 0; i < 26; i++) d.setCardLocal(i, 0, (i - 12.5) * 0.0066, 0, 0, 0, 0);
      // Re-stack along Y by rotating group? Instead build packet along Z then rotate group X by -90° so Z becomes Y!
      for (let i = 0; i < 26; i++) d.setCardLocal(i, 0, 0, (i - 12.5) * 0.0066, 0, 0, 0);
      d.commit();
      d.group.rotation.x = -Math.PI / 2; // thickness Z maps to +Y (vertical stack)
      d.group.updateMatrixWorld(true);
    };
    layoutPacket(lower);
    layoutPacket(upper);

    return {
      kind,
      dispose() {
        lower.dispose();
        upper.dispose();
      },
      renderFrame(t) {
        // Charlier choreography: top packet pushed out, orbits around thumb, lands below/above and returns
        const env = envWindow(t, 0.05, 0.45, 0.58, 0.95);
        const swing = env * Math.PI; // 0 -> π -> 0

        root.rotation.set(0.22, -0.3, 0.12);
        root.position.set(0, -0.15, 0);
        root.updateMatrixWorld(true);

        // Lower packet stays anchored to thumb base; upper packet pivots around thumb corner
        const pivotLocal = new THREE.Vector3(-0.56, 0, -0.22); // thumb side of packet
        const r = 0.62;
        // Rotate upper packet position around thumb pivot in XY plane by swing
        const startOffset = new THREE.Vector3(0, 0.19, 0); // half thickness above lower
        const rotated = startOffset.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), swing);
        // Add outward clearance arc so packets never pass through each other
        const clearance = Math.sin(env * Math.PI) * 0.55;
        upper.group.position.set(
          pivotLocal.x - (pivotLocal.x * Math.cos(swing) - pivotLocal.y * Math.sin(swing)) + rotated.x,
          pivotLocal.y - (pivotLocal.x * Math.sin(swing) + pivotLocal.y * Math.cos(swing)) + rotated.y + 0.19,
          clearance,
        );
        upper.group.rotation.set(-Math.PI / 2, 0, -swing * 0.95);
        lower.group.position.set(0, -0.19, 0);
        lower.group.rotation.set(-Math.PI / 2, 0, swing * 0.12);

        // Place hands relative to lower packet
        const baseM = root.matrixWorld;
        const tp = new THREE.Vector3(-0.85, -0.35, 0.15).applyMatrix4(baseM);
        thumb.position.copy(tp);
        thumb.rotation.set(0.25, 0, 0.95);

        const ip = new THREE.Vector3(0.72, 0.32 + env * 0.1, 0.25 + clearance).applyMatrix4(baseM);
        index.position.copy(ip);
        index.rotation.set(0.35, 0, -0.85);

        const rp = new THREE.Vector3(0.25, -0.5, -0.35).applyMatrix4(baseM);
        ring.position.copy(rp);
        ring.rotation.set(-0.5, 0, -0.4);

        stage.camera.position.set(1.2, 1.8, 9.6);
        stage.camera.lookAt(0, 0.05, 0);
        stage.render();
      },
    };
  }

  if (kind === "sybil-cut") {
    const root = new THREE.Group();
    stage.scene.add(root);
    const pA = createDeckCards({ count: 18, startIndex: 0, anisotropy: aniso, shadow: true });
    const pB = createDeckCards({ count: 17, startIndex: 18, anisotropy: aniso, shadow: true });
    const pC = createDeckCards({ count: 17, startIndex: 35, anisotropy: aniso, shadow: true });
    root.add(pA.group, pB.group, pC.group);

    const thumb = createFinger(0.25, 2.3);
    const index = createFinger(0.22, 2.3);
    stage.scene.add(thumb, index);

    return {
      kind,
      dispose() {
        pA.dispose();
        pB.dispose();
        pC.dispose();
      },
      renderFrame(t) {
        const orbit = envWindow(t, 0.06, 0.45, 0.56, 0.94);
        const angle = orbit * Math.PI * 2;
        const spread = Math.sin(orbit * Math.PI); // 0 at ends -> seamless stack, peaks mid-orbit

        root.rotation.set(0.26, -0.32, 0.06);
        root.position.set(0, 0.05, 0);

        const packets: { d: DeckMaterialsSet; offset: number; phase: number; stackY: number }[] = [
          { d: pA, offset: 0, phase: 0, stackY: -0.22 },
          { d: pB, offset: (Math.PI * 2) / 3, phase: 2.1, stackY: 0 },
          { d: pC, offset: (4 * Math.PI) / 3, phase: 4.2, stackY: 0.22 },
        ];

        for (const p of packets) {
          for (let i = 0; i < 18 && i < p.d.bodyMesh.count; i++) {
            p.d.setCardLocal(i, 0, 0, (i - (p.d.bodyMesh.count - 1) / 2) * 0.0066, 0, 0, 0);
          }
          p.d.commit();
          const a = angle + p.offset;
          const rad = 0.52 * spread;
          p.d.group.position.set(
            Math.cos(a) * rad,
            p.stackY * (1 - spread) + Math.sin(a * 2 + p.phase) * 0.32 * spread,
            Math.sin(a) * rad * 0.85 + p.stackY * spread * 1.4,
          );
          p.d.group.rotation.set(-Math.PI / 2, orbit * 0.6 * Math.sin(p.phase + 1), angle * 0.5 * spread + p.offset * 0.15 * spread);
        }

        const baseM = root.matrixWorld;
        thumb.position.copy(new THREE.Vector3(-0.9 - spread * 0.25, 0.05, 0.3).applyMatrix4(baseM));
        thumb.rotation.set(0.4, 0, 0.9);
        index.position.copy(new THREE.Vector3(0.85 + spread * 0.25, 0.2, 0.4).applyMatrix4(baseM));
        index.rotation.set(0.4, 0, -0.9);

        stage.camera.position.set(0.4, 2.1, 10.2);
        stage.camera.lookAt(0, 0.05, 0);
        stage.render();
      },
    };
  }

  if (kind === "card-isolation") {
    const root = new THREE.Group();
    stage.scene.add(root);
    // 51 static cards + 1 distinct isolated card (Ace of spades front index 0)
    const block = createDeckCards({ count: 51, startIndex: 1, anisotropy: aniso, shadow: true });
    const iso = createDeckCards({ count: 1, startIndex: 0, anisotropy: aniso, shadow: true });
    root.add(block.group, iso.group);

    for (let i = 0; i < 51; i++) {
      block.setCardLocal(i, 0, 0, (i - 25) * 0.0065, 0, 0, 0);
    }
    block.commit();

    const thumb = createFinger(0.25, 2.3);
    const index = createFinger(0.2, 2.2);
    stage.scene.add(thumb, index);

    return {
      kind,
      dispose() {
        block.dispose();
        iso.dispose();
      },
      renderFrame(t) {
        const lift = envWindow(t, 0.06, 0.32, 0.74, 0.96);
        const spin = smoothstep(0.28, 0.72, t) * (Math.PI * 2);

        root.rotation.set(0.14, -0.28, -0.12);
        root.position.set(0, -0.2, 0);
        root.updateMatrixWorld(true);

        // Lift card straight up along deck's local Y, spin 360° around its long axis, then return
        const localPos = new THREE.Vector3(0, lift * 2.35, 0);
        iso.group.position.copy(localPos);
        iso.group.rotation.set(0, spin, 0);
        iso.group.updateMatrixWorld(true);
        // Apply same orientation as deck block for the 51 static cards
        block.group.position.set(0, 0, 0);

        const m = root.matrixWorld;
        thumb.position.copy(new THREE.Vector3(-0.72, -0.4, 0.28).applyMatrix4(m));
        thumb.rotation.set(0.35, 0, 0.6);
        index.position.copy(new THREE.Vector3(0.62, 0.6 + lift * 2.15, 0.22).applyMatrix4(m));
        index.rotation.set(0.4, 0, -0.5);

        stage.camera.position.set(0.2, 1.5, 10.8);
        stage.camera.lookAt(0, 0.55, 0);
        stage.render();
      },
    };
  }

  // orbit-isolation
  const root = new THREE.Group();
  stage.scene.add(root);
  const block = createDeckCards({ count: 51, startIndex: 1, anisotropy: aniso, shadow: true });
  const iso = createDeckCards({ count: 1, startIndex: 0, anisotropy: aniso, shadow: true });
  root.add(block.group, iso.group);
  for (let i = 0; i < 51; i++) block.setCardLocal(i, 0, 0, (i - 25) * 0.0065, 0, 0, 0);
  block.commit();

  const thumb = createFinger(0.25, 2.3);
  stage.scene.add(thumb);

  return {
    kind,
    dispose() {
      block.dispose();
      iso.dispose();
    },
    renderFrame(t) {
      const fly = envWindow(t, 0.06, 0.24, 0.78, 0.96);
      const loopAngle = smoothstep(0.2, 0.8, t) * Math.PI * 2;

      root.rotation.set(0.3, -0.35, -0.22);
      root.position.set(-0.35, -0.55, 0);
      root.updateMatrixWorld(true);

      // Circular orbital path above deck, exact start=end when fly=0
      const r = fly * 1.75;
      const a = loopAngle + 0.4;
      iso.group.position.set(
        Math.cos(a) * r * 0.55,
        1.05 + fly * 0.65 + Math.sin(a) * r * 0.62,
        Math.sin(a) * r * 0.45 + fly * 0.35,
      );
      iso.group.rotation.set(
        fly * Math.sin(a) * 0.45,
        fly * Math.cos(a) * 0.65,
        fly * Math.sin(a + 0.8) * 0.5,
      );

      thumb.position.copy(new THREE.Vector3(-0.85, -0.45, 0.35).applyMatrix4(root.matrixWorld));
      thumb.rotation.set(0.3, 0, 0.75);

      stage.camera.position.set(0.2, 1.8, 10.8);
      stage.camera.lookAt(0, 0.35, 0);
      stage.render();
    },
  };
}
