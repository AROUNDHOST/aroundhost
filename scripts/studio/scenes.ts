import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OBB } from "three/addons/math/OBB.js";
import {
  CARD_W,
  CARD_H,
  CARD_T,
  BOX_D,
  BOX_H,
  BOX_W,
  applyUnboxPoseToDeck,
  computeUnboxPose,
  createDeckCards,
  createTuckBox,
  createTuckTextures,
  lerp,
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
const STUDIO_GREY = "#E3E3DF";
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
      bg: STUDIO_GREY,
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
      bg: STUDIO_GREY,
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
        bg: STUDIO_GREY,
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

    const isOpenStill = id === "edition-01-open";
    const stage = createStage({
      width: w,
      height: h,
      bg: isOpenStill ? STUDIO_GREY : PAPER,
      groundY: isOpenStill ? -0.98 : 0,
      camPos: [0.55, 1.85, 4.95],
      target: [0, 0.98, 0],
      fov: 30,
    });

    if (isOpenStill) {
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
      stage.camera.position.set(4.0, 5.8, 10.6);
      stage.camera.lookAt(1.1, 0.65, 0.25);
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
      stage.camera.position.set(1.0, 11.6, 11.8);
      stage.camera.lookAt(0.05, 0.05, 1.65);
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
        stage.camera.position.set(-8.2, 7.4, 12.8);
        stage.camera.lookAt(0.65, 0.65, 0.1);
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
      stage.camera.position.set(5.6, 6.2, 13.4);
      stage.camera.lookAt(0.65, 0.95, 0.1);
    } else if (id === "full-brick-angle") {
      stage.camera.position.set(-6.4, 6.6, 13.0);
      stage.camera.lookAt(-0.1, 0.95, 0);
    } else if (id === "full-brick-open") {
      stage.camera.position.set(4.0, 6.3, 11.8);
      stage.camera.lookAt(0, 1.05, -0.55);
    } else if (id === "full-brick-detail") {
      const a = createSealedTuck(aniso);
      placeStandingTuck(a, -3.35, 0.85, 0.42, 0);
      stage.scene.add(a.group);
      stage.camera.position.set(-5.6, 4.9, 10.6);
      stage.camera.lookAt(-0.25, 1.05, -0.35);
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
    stage.camera.position.set(0.75, 2.45, 6.8);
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

      boxHolder.position.set(bx, by, bz);
      boxHolder.rotation.set(0, bry, brz);
      tuck.setOpen(pose.flapOpen);
      applyUnboxPoseToDeck(pose, deck);
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
    },
  };
  rig.setStaticPose(p);
  return rig;
}

/* ------------------------------ Matte mannequin fingers (tip-driven placement) ------------------------------ */

type FingerRig = THREE.Group & { userData: { reach: number } };

function createFingerRig(radius: number, length: number, color = "#2A2A28"): FingerRig {
  const group = new THREE.Group() as FingerRig;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.04 });
  const geo = new THREE.CapsuleGeometry(radius, length, 12, 24);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const reach = length + radius;
  mesh.position.y = -reach / 2;
  group.add(mesh);
  group.userData = { reach };
  return group;
}

const FINGER_DOWN = new THREE.Vector3(0, -1, 0);

/** Positions finger so its fingertip lands exactly at tipTarget, pointing along dir (knuckle -> tip). */
function placeFingerTip(finger: FingerRig, tipTarget: THREE.Vector3, dir: THREE.Vector3) {
  const d = dir.clone().normalize();
  finger.quaternion.setFromUnitVectors(FINGER_DOWN, d);
  finger.position.copy(tipTarget).addScaledVector(d, -finger.userData.reach);
  finger.updateMatrixWorld(true);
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

type CachedVideoRig = {
  kind: VideoKind;
  width: number;
  height: number;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  cardBodies: THREE.InstancedMesh[];
  dispose: () => void;
  renderFrame: (t: number) => void;
};

let activeVideoRig: CachedVideoRig | null = null;

export function prepareVideo(kind: VideoKind, width: number, height: number) {
  if (
    !activeVideoRig ||
    activeVideoRig.kind !== kind ||
    activeVideoRig.width !== width ||
    activeVideoRig.height !== height
  ) {
    if (activeVideoRig) activeVideoRig.dispose();
    activeVideoRig = createVideoRig(kind, width, height);
  }
  getStudioEnv().renderer.setSize(width, height, false);
  activeVideoRig.renderFrame(0);
}

export function renderVideoFrameAt(kind: VideoKind, t: number, width: number, height: number): string {
  if (
    !activeVideoRig ||
    activeVideoRig.kind !== kind ||
    activeVideoRig.width !== width ||
    activeVideoRig.height !== height
  ) {
    if (activeVideoRig) activeVideoRig.dispose();
    activeVideoRig = createVideoRig(kind, width, height);
  }
  const env = getStudioEnv();
  env.renderer.setSize(width, height, false);
  activeVideoRig.renderFrame(t);
  return env.renderer.domElement.toDataURL("image/jpeg", 0.94);
}

/** Checks card-vs-card OBB intersection on the actual live Three.js scene for video kind at t ∈ [0,1]. */
export function verifyVideoCardsOBB(kind: VideoKind, t: number, width = 960, height = 540) {
  if (!activeVideoRig || activeVideoRig.kind !== kind || activeVideoRig.width !== width || activeVideoRig.height !== height) {
    if (activeVideoRig) activeVideoRig.dispose();
    activeVideoRig = createVideoRig(kind, width, height);
  }
  activeVideoRig.renderFrame(t);
  activeVideoRig.scene.updateMatrixWorld(true);
  const half = new THREE.Vector3(CARD_W / 2, CARD_H / 2, CARD_T / 2);
  const boxes: OBB[] = [];
  const m = new THREE.Matrix4();
  const full = new THREE.Matrix4();
  for (const body of activeVideoRig.cardBodies) {
    for (let i = 0; i < body.count; i++) {
      body.getMatrixAt(i, m);
      full.multiplyMatrices(body.matrixWorld, m);
      boxes.push(new OBB(new THREE.Vector3(), half.clone()).applyMatrix4(full));
    }
  }
  let intersections = 0;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (boxes[i].intersectsOBB(boxes[j], 1e-9)) intersections++;
    }
  }
  return { kind, t, cardCount: boxes.length, intersections };
}

function layoutFlatPacket(deck: DeckMaterialsSet, count: number) {
  for (let i = 0; i < count; i++) {
    deck.setCardLocal(i, 0, 0, (i - (count - 1) / 2) * PACKET_PITCH, 0, 0, 0);
  }
  deck.commit();
}

function createVideoRig(kind: VideoKind, width: number, height: number): CachedVideoRig {
  const aniso = getStudioEnv().maxAniso;

  if (kind === "edition-01-fan") {
    const stage = createStage({
      width,
      height,
      bg: STUDIO_GREY,
      groundY: null,
      camPos: [0.6, 0.8, 5.2],
      target: [0, 0, 0],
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

    return {
      kind,
      width,
      height,
      scene: stage.scene,
      camera: stage.camera,
      cardBodies: [deck.bodyMesh],
      dispose() {
        deck.dispose();
        tuck.dispose();
      },
      renderFrame(t) {
        const u = ((t % 1) + 1) % 1;
        const p = window01(u, 0.02, 0.34, 0.66, 0.98);
        const pose = computeUnboxPose(p);
        root.rotation.set(-0.05, (1 - pose.faceFront) * -0.52, 0);

        boxHolder.position.set(pose.boxX, pose.boxY, pose.boxZ);
        boxHolder.rotation.set(0, pose.boxRotY, pose.boxRotZ);
        tuck.setOpen(pose.flapOpen);
        applyUnboxPoseToDeck(pose, deck);

        const drawMix = pose.rise * (1 - pose.fanAmt);
        const targetY = lerp(lerp(0, 0.85, drawMix), -0.06, pose.fanAmt);
        const dist = lerp(lerp(5.2, 7.8, drawMix), 5.6, pose.fanAmt);
        stage.camera.position.set(0.5, targetY + 0.8, dist);
        stage.camera.lookAt(0, targetY, 0);
        stage.render();
      },
    };
  }

  // Shared clean paper studio for the six moves (soft inter-card shadows, no hard horizon)
  const stage = createStage({
    width,
    height,
    bg: STUDIO_GREY,
    groundY: null,
    camPos: [0, 0.6, 9.2],
    target: [0, 0.1, 0],
    fov: 32,
  });

  if (kind === "thumb-fan" || kind === "pressure-fan") {
    const pivotHolder = new THREE.Group();
    stage.scene.add(pivotHolder);
    const deck = createDeckCards({ anisotropy: aniso, shadow: true });
    pivotHolder.add(deck.group);

    const thumbL = createFingerRig(0.25, 2.2);
    const thumbR = createFingerRig(0.25, 2.2);
    const indexBack = createFingerRig(0.21, 2.2, "#222220");
    const midBack = createFingerRig(0.2, 2.2, "#222220");
    stage.scene.add(thumbL, thumbR, indexBack, midBack);

    const isPressure = kind === "pressure-fan";
    const camOffset = isPressure ? new THREE.Vector3(-2.4, 1.5, 0) : new THREE.Vector3(0.8, 1.1, 0);

    return {
      kind,
      width,
      height,
      scene: stage.scene,
      camera: stage.camera,
      cardBodies: [deck.bodyMesh],
      dispose: () => deck.dispose(),
      renderFrame(t) {
        const u = ((t % 1) + 1) % 1;
        const fan = isPressure
          ? window01(u, 0.08, 0.4, 0.62, 0.94)
          : window01(u, 0.05, 0.35, 0.66, 0.95);
        const arcRad = (128 * Math.PI) / 180;
        fanSpreadCards(deck.setCardLocal, deck.commit, arcRad, fan, -0.88, CARD_H * 0.42);

        pivotHolder.rotation.set(-0.16, Math.PI - 0.26 + fan * 0.08, 0.14 - fan * 0.08);
        pivotHolder.position.set(0, 0.55, 0);
        pivotHolder.updateMatrixWorld(true);
        deck.group.updateMatrixWorld(true);

        const pivotW = new THREE.Vector3(0, -0.88, 0).applyMatrix4(pivotHolder.matrixWorld);
        const upW = new THREE.Vector3(0, 1, 0).applyQuaternion(pivotHolder.quaternion);
        const rightW = new THREE.Vector3(1, 0, 0).applyQuaternion(pivotHolder.quaternion);
        const frontW = new THREE.Vector3(0, 0, 1).applyQuaternion(pivotHolder.quaternion);

        // Anchoring thumb pad rests on front of pivot (offset outward along frontW so it never penetrates cards)
        placeFingerTip(
          thumbL,
          pivotW.clone().addScaledVector(frontW, 0.31).addScaledVector(upW, 0.12),
          frontW.clone().multiplyScalar(0.75).addScaledVector(rightW, isPressure ? 0.35 : 0.5).addScaledVector(upW, 0.3),
        );

        if (isPressure) {
          // Second thumb presses opposite bottom corner while both thumbs shear outward into the fan
          const cornerLocal = new THREE.Vector3(lerp(0.35, 1.35, fan), -0.2, 0.24).applyMatrix4(pivotHolder.matrixWorld);
          placeFingerTip(
            thumbR,
            cornerLocal,
            frontW.clone().multiplyScalar(0.75).addScaledVector(rightW, -0.55),
          );
        } else {
          // Thumb draws along the top rim of the spreading cards
          const cardIdx = Math.round(lerp(47, 5, fan));
          const m = new THREE.Matrix4();
          deck.bodyMesh.getMatrixAt(cardIdx, m);
          const cardCenter = new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(deck.group.matrixWorld);
          const tipPos = cardCenter
            .clone()
            .addScaledVector(upW, 0.42)
            .addScaledVector(rightW, -0.32)
            .addScaledVector(frontW, 0.34);
          placeFingerTip(
            thumbR,
            tipPos,
            frontW.clone().multiplyScalar(0.72).addScaledVector(rightW, -0.45).addScaledVector(upW, -0.2),
          );
        }

        // Support index & middle behind pivot
        placeFingerTip(
          indexBack,
          pivotW.clone().addScaledVector(frontW, -0.36).addScaledVector(rightW, 0.12).addScaledVector(upW, 0.45),
          frontW.clone().multiplyScalar(0.6).addScaledVector(rightW, 0.35),
        );
        placeFingerTip(
          midBack,
          pivotW.clone().addScaledVector(frontW, -0.38).addScaledVector(rightW, 0.42).addScaledVector(upW, 0.55),
          frontW.clone().multiplyScalar(0.6).addScaledVector(rightW, 0.4),
        );

        stage.camera.position.set(camOffset.x, camOffset.y, 9.4);
        stage.camera.lookAt(0, 0.25, 0);
        stage.render();
      },
    };
  }

  if (kind === "charlier-cut") {
    const root = new THREE.Group();
    root.rotation.set(0.55, -0.35, 0.08);
    stage.scene.add(root);
    const lower = createDeckCards({ count: 26, startIndex: 0, anisotropy: aniso, shadow: true });
    const upper = createDeckCards({ count: 26, startIndex: 26, anisotropy: aniso, shadow: true });
    layoutFlatPacket(lower, 26);
    layoutFlatPacket(upper, 26);
    root.add(lower.group, upper.group);

    const thumb = createFingerRig(0.25, 2.2);
    const index = createFingerRig(0.22, 2.2);
    const middle = createFingerRig(0.22, 2.2, "#222220");
    stage.scene.add(thumb, index, middle);

    return {
      kind,
      width,
      height,
      scene: stage.scene,
      camera: stage.camera,
      cardBodies: [lower.bodyMesh, upper.bodyMesh],
      dispose() {
        lower.dispose();
        upper.dispose();
      },
      renderFrame(t) {
        const u = ((t % 1) + 1) % 1;
        const poses = charlierPackets(u);
        [lower, upper].forEach((d, i) => {
          const p = poses[i];
          d.group.position.set(p.x, p.y, p.z);
          d.group.rotation.set(p.rx, p.ry, p.rz);
        });
        root.updateMatrixWorld(true);

        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(root.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(root.quaternion);
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(root.quaternion);

        const lowerW = lower.group.position.clone().applyMatrix4(root.matrixWorld);
        const upperW = upper.group.position.clone().applyMatrix4(root.matrixWorld);

        // Thumb & middle hold lower packet sides from outside card bounds
        placeFingerTip(
          thumb,
          lowerW.clone().addScaledVector(right, -0.88).addScaledVector(up, 0.04).addScaledVector(fwd, 0.3),
          right.clone().multiplyScalar(0.85).addScaledVector(up, -0.15),
        );
        placeFingerTip(
          middle,
          lowerW.clone().addScaledVector(right, 0.88).addScaledVector(up, 0.04).addScaledVector(fwd, -0.2),
          right.clone().multiplyScalar(-0.85).addScaledVector(up, -0.15),
        );
        // Index finger follows upper packet from above/outside and guides its swing
        placeFingerTip(
          index,
          upperW.clone().addScaledVector(right, -0.35).addScaledVector(up, 0.32).addScaledVector(fwd, 0.65),
          right.clone().multiplyScalar(0.2).addScaledVector(up, -0.35).addScaledVector(fwd, 0.85),
        );

        stage.camera.position.set(0.8, 1.4, 9.8);
        stage.camera.lookAt(-0.15, 0.35, 0);
        stage.render();
      },
    };
  }

  if (kind === "sybil-cut") {
    const root = new THREE.Group();
    root.rotation.set(0.48, -0.32, 0.06);
    stage.scene.add(root);
    const decks = [
      createDeckCards({ count: 18, startIndex: 0, anisotropy: aniso, shadow: true }),
      createDeckCards({ count: 17, startIndex: 18, anisotropy: aniso, shadow: true }),
      createDeckCards({ count: 17, startIndex: 35, anisotropy: aniso, shadow: true }),
    ];
    layoutFlatPacket(decks[0], 18);
    layoutFlatPacket(decks[1], 17);
    layoutFlatPacket(decks[2], 17);
    decks.forEach((d) => root.add(d.group));

    const thumb = createFingerRig(0.25, 2.2);
    const index = createFingerRig(0.23, 2.2);
    const pinkySide = createFingerRig(0.21, 2.1, "#222220");
    stage.scene.add(thumb, index, pinkySide);

    return {
      kind,
      width,
      height,
      scene: stage.scene,
      camera: stage.camera,
      cardBodies: decks.map((d) => d.bodyMesh),
      dispose() {
        decks.forEach((d) => d.dispose());
      },
      renderFrame(t) {
        const u = ((t % 1) + 1) % 1;
        const poses = sybilPackets(u);
        decks.forEach((d, i) => {
          const p = poses[i];
          d.group.position.set(p.x, p.y, p.z);
          d.group.rotation.set(p.rx, p.ry, p.rz);
        });
        root.updateMatrixWorld(true);

        const up = new THREE.Vector3(0, 1, 0).applyQuaternion(root.quaternion);
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(root.quaternion);
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(root.quaternion);

        // Hands orbit gently outside the three packets' bounding envelope (never cross card interiors)
        const lowerW = decks[0].group.position.clone().applyMatrix4(root.matrixWorld);
        placeFingerTip(
          thumb,
          lowerW.clone().addScaledVector(right, -1.05).addScaledVector(up, 0.02).addScaledVector(fwd, 0.3),
          right.clone().multiplyScalar(0.85).addScaledVector(up, 0.1),
        );
        const topW = decks[2].group.position.clone().applyMatrix4(root.matrixWorld);
        placeFingerTip(
          index,
          topW.clone().addScaledVector(right, 1.08).addScaledVector(up, 0.08).addScaledVector(fwd, 0.25),
          right.clone().multiplyScalar(-0.85).addScaledVector(up, -0.1),
        );
        placeFingerTip(
          pinkySide,
          lowerW.clone().addScaledVector(right, -0.4).addScaledVector(up, -0.32).addScaledVector(fwd, -0.9),
          up.clone().multiplyScalar(0.65).addScaledVector(fwd, 0.6),
        );

        stage.camera.position.set(0.4, 1.2, 11.2);
        stage.camera.lookAt(0, 0, 0);
        stage.render();
      },
    };
  }

  // Isolations: shared 51-card block + 1 distinct Ace of spades
  const isOrbit = kind === "orbit-isolation";
  const root = new THREE.Group();
  root.rotation.set(isOrbit ? -0.32 : -0.26, isOrbit ? -0.38 : -0.3, isOrbit ? -0.14 : -0.08);
  root.position.set(isOrbit ? 0.25 : 0, -0.55, 0);
  stage.scene.add(root);

  const block = createDeckCards({ count: 51, startIndex: 1, anisotropy: aniso, shadow: true });
  const iso = createDeckCards({ count: 1, startIndex: 0, anisotropy: aniso, shadow: true });
  for (let i = 0; i < 51; i++) {
    block.setCardLocal(i, 0, 0, (i - 25) * PACKET_PITCH, 0, 0, 0);
  }
  block.commit();
  root.add(block.group, iso.group);

  const thumb = createFingerRig(0.25, 2.2);
  const index = createFingerRig(0.21, 2.2);
  const guide = createFingerRig(0.21, 2.2, "#222220");
  stage.scene.add(thumb, index, guide);

  return {
    kind,
    width,
    height,
    scene: stage.scene,
    camera: stage.camera,
    cardBodies: [block.bodyMesh, iso.bodyMesh],
    dispose() {
      block.dispose();
      iso.dispose();
    },
    renderFrame(t) {
      const u = ((t % 1) + 1) % 1;
      const p = isOrbit ? orbitIsolationPose(u) : isolationPose(u);
      iso.group.position.set(p.isoX, p.isoY, p.isoZ);
      iso.group.rotation.set(p.isoRx, p.isoRy, p.isoRz);
      root.updateMatrixWorld(true);

      const rootQ = root.getWorldQuaternion(new THREE.Quaternion());
      const localUp = new THREE.Vector3(0, 1, 0).applyQuaternion(rootQ);
      const localRight = new THREE.Vector3(1, 0, 0).applyQuaternion(rootQ);
      const localFront = new THREE.Vector3(0, 0, 1).applyQuaternion(rootQ);

      // Dealer thumb & index hold bottom corners of the 51-card block (offset in front of front face)
      placeFingerTip(
        thumb,
        new THREE.Vector3(-0.68, -0.74, 0.36).applyMatrix4(root.matrixWorld),
        localFront.clone().multiplyScalar(0.65).addScaledVector(localRight, 0.4).addScaledVector(localUp, 0.25),
      );
      placeFingerTip(
        index,
        new THREE.Vector3(0.7, -0.72, 0.34).applyMatrix4(root.matrixWorld),
        localFront.clone().multiplyScalar(0.65).addScaledVector(localRight, -0.4).addScaledVector(localUp, 0.25),
      );

      // Guiding hand follows isolated card in front of its plane (offset along card normal so never crosses it)
      const isoQ = iso.group.getWorldQuaternion(new THREE.Quaternion());
      const isoNormal = new THREE.Vector3(0, 0, 1).applyQuaternion(isoQ);
      const isoW = iso.group.getWorldPosition(new THREE.Vector3());
      const liftFactor = clamp01Local((isoW.y - root.position.y) / 2.0);
      const guideTip = isoW
        .clone()
        .addScaledVector(localRight, 0.78)
        .addScaledVector(localUp, 0.38)
        .addScaledVector(localFront, 0.42 * liftFactor + 0.08)
        .addScaledVector(isoNormal, 0.08);
      placeFingerTip(
        guide,
        guideTip,
        localFront.clone().multiplyScalar(0.7).addScaledVector(localRight, -0.5).addScaledVector(localUp, -0.2),
      );

      const targetY = root.position.y + 0.35 + liftFactor * 1.05;
      stage.camera.position.set(isOrbit ? 0.9 : 0.45, targetY + 0.75, isOrbit ? 9.6 : 9.2);
      stage.camera.lookAt(0.1, targetY, 0);
      stage.render();
    },
  };
}

function clamp01Local(v: number) {
  return Math.min(1, Math.max(0, v));
}
