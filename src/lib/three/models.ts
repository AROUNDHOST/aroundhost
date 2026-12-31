import * as THREE from "three";
import {
  CARD_H,
  CARD_R,
  CARD_T,
  CARD_W,
  createCardBackCanvas,
  createFaceAtlasCanvas,
  createLidInnerCanvas,
  createLidTopCanvas,
  createLinenNormalCanvas,
  createPaperFiberCanvas,
  createSealHalfCanvas,
  createTuckBackCanvas,
  createTuckFrontCanvas,
  createTuckSideCanvas,
  toCanvasTexture,
  toDataTextureFromNormal,
} from "./textures";

export { CARD_W, CARD_H, CARD_T } from "./textures";

export const CARD_COUNT = 52;
export const FAN_ARC_DEG = 128;
export const FAN_HALF_RAD = (FAN_ARC_DEG * Math.PI) / 360; // 64°

export const BOX_W = 1.4;
export const BOX_H = 1.96;
export const BOX_D = 0.42;
export const WALL = 0.018;

export function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function roundedRectShape(width: number, height: number, radius: number) {
  const x = -width / 2;
  const y = -height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function normalizeShapeUVs(geometry: THREE.BufferGeometry, w: number, h: number) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
}

export function createCardGeometries(count = CARD_COUNT, startIndex = 0) {
  const n = Math.max(1, Math.min(CARD_COUNT, count));
  const shape = roundedRectShape(CARD_W, CARD_H, CARD_R);
  const faceGeo = new THREE.ShapeGeometry(shape, 10);
  normalizeShapeUVs(faceGeo, CARD_W, CARD_H);

  const backGeo = faceGeo.clone();
  backGeo.rotateY(Math.PI);

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: CARD_T,
    bevelEnabled: false,
    curveSegments: 10,
  });
  bodyGeo.translate(0, 0, -CARD_T / 2);

  // Add aUvTransform InstancedBufferAttribute for distinct face cells (8x7 atlas)
  const uvTransforms = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const cardIdx = (startIndex + i) % CARD_COUNT;
    const col = cardIdx % 8;
    const row = Math.floor(cardIdx / 8);
    uvTransforms[i * 4] = col / 8;
    uvTransforms[i * 4 + 1] = 1 - (row + 1) / 7;
    uvTransforms[i * 4 + 2] = 1 / 8;
    uvTransforms[i * 4 + 3] = 1 / 7;
  }
  faceGeo.setAttribute("aUvTransform", new THREE.InstancedBufferAttribute(uvTransforms, 4));

  return { faceGeo, backGeo, bodyGeo };
}

export type DeckMaterialsSet = {
  group: THREE.Group;
  bodyMesh: THREE.InstancedMesh;
  frontMesh: THREE.InstancedMesh;
  backMesh: THREE.InstancedMesh;
  frontOffset: THREE.Matrix4;
  backOffset: THREE.Matrix4;
  setCardLocal: (index: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, scale?: number) => void;
  commit: () => void;
  dispose: () => void;
};

export function createDeckCards(opts?: {
  anisotropy?: number;
  atlasCanvas?: HTMLCanvasElement;
  backCanvas?: HTMLCanvasElement;
  withLinen?: boolean;
  shadow?: boolean;
  count?: number;
  startIndex?: number;
}): DeckMaterialsSet {
  const aniso = opts?.anisotropy ?? 8;
  const count = Math.max(1, Math.min(CARD_COUNT, opts?.count ?? CARD_COUNT));
  const atlasTex = toCanvasTexture(opts?.atlasCanvas ?? createFaceAtlasCanvas(), aniso);
  const backTex = toCanvasTexture(opts?.backCanvas ?? createCardBackCanvas(), aniso);
  const normalTex = toDataTextureFromNormal(createLinenNormalCanvas(256), 4);
  normalTex.repeat.set(2.2, 3.1);

  const { faceGeo, backGeo, bodyGeo } = createCardGeometries(count, opts?.startIndex ?? 0);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#F2F1EC",
    roughness: 0.62,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const frontMat = new THREE.MeshStandardMaterial({
    map: atlasTex,
    roughness: 0.36,
    metalness: 0.02,
    normalMap: opts?.withLinen === false ? null : normalTex,
    normalScale: new THREE.Vector2(0.16, 0.16),
  });
  frontMat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec4 aUvTransform;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = uv * aUvTransform.zw + aUvTransform.xy;
#endif`,
      );
  };
  frontMat.customProgramCacheKey = () => "around-atlas-front-v1";

  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.36,
    metalness: 0.02,
    normalMap: opts?.withLinen === false ? null : normalTex,
    normalScale: new THREE.Vector2(0.16, 0.16),
  });

  const group = new THREE.Group();
  const bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const frontMesh = new THREE.InstancedMesh(faceGeo, frontMat, count);
  const backMesh = new THREE.InstancedMesh(backGeo, backMat, count);

  for (const m of [bodyMesh, frontMesh, backMesh]) {
    m.frustumCulled = false;
    m.castShadow = opts?.shadow ?? false;
    m.receiveShadow = opts?.shadow ?? false;
    group.add(m);
  }

  const frontOffset = new THREE.Matrix4().makeTranslation(0, 0, CARD_T / 2 + 0.00025);
  const backOffset = new THREE.Matrix4().makeTranslation(0, 0, -CARD_T / 2 - 0.00025);

  const cardMat4 = new THREE.Matrix4();
  const tmpMat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scl = new THREE.Vector3(1, 1, 1);

  return {
    group,
    bodyMesh,
    frontMesh,
    backMesh,
    frontOffset,
    backOffset,
    setCardLocal(index, x, y, z, rx, ry, rz, scale = 1) {
      pos.set(x, y, z);
      euler.set(rx, ry, rz);
      quat.setFromEuler(euler);
      scl.set(scale, scale, scale);
      cardMat4.compose(pos, quat, scl);
      bodyMesh.setMatrixAt(index, cardMat4);
      tmpMat4.multiplyMatrices(cardMat4, frontOffset);
      frontMesh.setMatrixAt(index, tmpMat4);
      tmpMat4.multiplyMatrices(cardMat4, backOffset);
      backMesh.setMatrixAt(index, tmpMat4);
    },
    commit() {
      bodyMesh.instanceMatrix.needsUpdate = true;
      frontMesh.instanceMatrix.needsUpdate = true;
      backMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      faceGeo.dispose();
      backGeo.dispose();
      bodyGeo.dispose();
      atlasTex.dispose();
      backTex.dispose();
      normalTex.dispose();
      bodyMat.dispose();
      frontMat.dispose();
      backMat.dispose();
    },
  };
}

export type TuckBoxRig = {
  group: THREE.Group;
  lidGroup: THREE.Group;
  tongueMesh: THREE.Mesh;
  dustLeft: THREE.Group;
  dustRight: THREE.Group;
  sealMesh: THREE.Mesh;
  setOpen: (open01: number) => void;
  dispose: () => void;
};

function makePanel(
  w: number,
  h: number,
  d: number,
  mats: THREE.Material | THREE.Material[],
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  return new THREE.Mesh(geo, mats);
}

let cachedTuckTexBase: ReturnType<typeof buildTuckTextures> | null = null;

function buildTuckTextures(anisotropy: number) {
  const fiber = createPaperFiberCanvas("#FFFFFF", 91);
  const bump = new THREE.CanvasTexture(fiber);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 3);

  const front = toCanvasTexture(createTuckFrontCanvas(), anisotropy);
  const back = toCanvasTexture(createTuckBackCanvas(), anisotropy);
  const spine = toCanvasTexture(createTuckSideCanvas("spine"), anisotropy);
  const plain = toCanvasTexture(createTuckSideCanvas("plain"), anisotropy);
  const lidTop = toCanvasTexture(createLidTopCanvas(), anisotropy);
  const lidInner = toCanvasTexture(createLidInnerCanvas(), anisotropy);

  return { front, back, spine, plain, lidTop, lidInner, bump };
}

export function createTuckTextures(anisotropy = 8) {
  if (!cachedTuckTexBase) cachedTuckTexBase = buildTuckTextures(anisotropy);
  return { ...cachedTuckTexBase };
}

export function createTuckBox(opts?: {
  anisotropy?: number;
  shadow?: boolean;
  textures?: ReturnType<typeof createTuckTextures>;
}): TuckBoxRig {
  const aniso = opts?.anisotropy ?? 8;
  const tex = opts?.textures ?? createTuckTextures(aniso);
  const shadow = opts?.shadow ?? false;

  const std = (params: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.02, bumpMap: tex.bump, bumpScale: 0.0018, ...params });

  const innerMat = std({ color: "#E3E3DF", roughness: 0.68 });
  const edgeMat = std({ color: "#ECECE8", roughness: 0.55 });
  const frontMat = std({ map: tex.front, roughness: 0.34 });
  const backMat = std({ map: tex.back, roughness: 0.36 });
  const spineMat = std({ map: tex.spine, roughness: 0.36 });
  const plainMat = std({ map: tex.plain, roughness: 0.36 });
  const lidTopMat = std({ map: tex.lidTop, roughness: 0.34 });
  const lidInnerMat = std({ map: tex.lidInner, roughness: 0.6 });
  const bottomMat = std({ map: tex.plain, roughness: 0.4 });

  const group = new THREE.Group();
  const disposables: THREE.Material[] = [
    innerMat, edgeMat, frontMat, backMat, spineMat, plainMat, lidTopMat, lidInnerMat, bottomMat,
  ];

  // BoxGeometry material order: +x, -x, +y, -y, +z, -z
  const frontPanel = makePanel(BOX_W, BOX_H, WALL, [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, innerMat]);
  frontPanel.position.set(0, 0, BOX_D / 2 - WALL / 2);

  const backPanel = makePanel(BOX_W, BOX_H, WALL, [edgeMat, edgeMat, edgeMat, edgeMat, innerMat, backMat]);
  backPanel.position.set(0, 0, -BOX_D / 2 + WALL / 2);

  const leftPanel = makePanel(WALL, BOX_H, BOX_D - WALL * 2, [innerMat, spineMat, edgeMat, edgeMat, edgeMat, edgeMat]);
  leftPanel.position.set(-BOX_W / 2 + WALL / 2, 0, 0);

  const rightPanel = makePanel(WALL, BOX_H, BOX_D - WALL * 2, [plainMat, innerMat, edgeMat, edgeMat, edgeMat, edgeMat]);
  rightPanel.position.set(BOX_W / 2 - WALL / 2, 0, 0);

  const bottomPanel = makePanel(BOX_W, WALL, BOX_D - WALL * 2, [edgeMat, edgeMat, innerMat, bottomMat, edgeMat, edgeMat]);
  bottomPanel.position.set(0, -BOX_H / 2 + WALL / 2, 0);

  for (const m of [frontPanel, backPanel, leftPanel, rightPanel, bottomPanel]) {
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    group.add(m);
  }

  // Top lid hinged along back top edge
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, BOX_H / 2 - 0.004, -BOX_D / 2 + WALL / 2);

  const lidPanel = makePanel(BOX_W, 0.015, BOX_D - WALL, [edgeMat, edgeMat, lidTopMat, lidInnerMat, edgeMat, edgeMat]);
  lidPanel.position.set(0, 0.0075, (BOX_D - WALL) / 2);
  lidPanel.castShadow = shadow;
  lidPanel.receiveShadow = shadow;
  lidGroup.add(lidPanel);

  // Tuck tongue folds down inside front wall when closed
  const tongueGeo = new THREE.BoxGeometry(BOX_W - 0.12, 0.24, 0.01);
  const tongueMat = std({ color: "#ECECE8" });
  disposables.push(tongueMat);
  const tongueMesh = new THREE.Mesh(tongueGeo, tongueMat);
  const tonguePivot = new THREE.Group();
  tonguePivot.position.set(0, 0, BOX_D - WALL - 0.005);
  tongueMesh.position.set(0, -0.11, 0);
  tonguePivot.add(tongueMesh);
  lidGroup.add(tonguePivot);

  // Inner dust flaps on left & right
  const dustGeo = new THREE.BoxGeometry(BOX_D * 0.44, 0.009, BOX_D * 0.8);
  const dustLeft = new THREE.Group();
  dustLeft.position.set(-BOX_W / 2 + WALL, BOX_H / 2 - 0.025, 0.03);
  const dlMesh = new THREE.Mesh(dustGeo, innerMat);
  dlMesh.position.set((BOX_D * 0.44) / 2, 0, 0);
  dustLeft.add(dlMesh);

  const dustRight = new THREE.Group();
  dustRight.position.set(BOX_W / 2 - WALL, BOX_H / 2 - 0.025, 0.03);
  const drMesh = new THREE.Mesh(dustGeo, innerMat);
  drMesh.position.set(-(BOX_D * 0.44) / 2, 0, 0);
  dustRight.add(drMesh);

  group.add(dustLeft, dustRight, lidGroup);

  // Custom seal sticker bridging front face and lid lip
  const sealTex = toCanvasTexture(createSealHalfCanvas(), aniso);
  const sealMat = new THREE.MeshStandardMaterial({
    map: sealTex,
    transparent: true,
    roughness: 0.3,
    metalness: 0.05,
    depthWrite: false,
  });
  disposables.push(sealMat);
  const sealMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), sealMat);
  sealMesh.position.set(0, BOX_H / 2 - 0.04, BOX_D / 2 + 0.003);
  group.add(sealMesh);

  // Side seal tag running over the top seam
  const sealTop = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), sealMat);
  sealTop.rotation.x = -Math.PI / 2;
  sealTop.position.set(0, 0.016, (BOX_D - WALL) / 2 + 0.03);
  lidGroup.add(sealTop);

  return {
    group,
    lidGroup,
    tongueMesh,
    dustLeft,
    dustRight,
    sealMesh,
    setOpen(open01) {
      const o = clamp01(open01);
      // Lid swings back past 180° so it lies behind the box plane (z < -BOX_D/2) — never blocks rising cards
      lidGroup.rotation.x = -o * Math.PI * 0.975;
      tonguePivot.rotation.x = 0; // tongue slides straight out with the lid
      dustLeft.rotation.z = o * 2.2; // fold outward (up and over left wall), never into the deck
      dustRight.rotation.z = -o * 2.2; // fold outward (up and over right wall)
      sealMat.opacity = 1 - smoothstep(0.0, 0.18, o);
      sealMesh.visible = sealMat.opacity > 0.01;
      sealTop.visible = sealMat.opacity > 0.01;
      sealTop.position.z = (BOX_D - WALL) / 2 + 0.03 + o * 0.05;
    },
    dispose() {
      disposables.forEach((m) => m.dispose());
      sealTex.dispose();
    },
  };
}

/**
 * Pure deterministic pose solver for the 52-card deck + tuck box across unbox progress p ∈ [0,1].
 * Phases:
 *  a) 0.00–0.15 : rotate box to face front (seal intact)
 *  b) 0.15–0.30 : top flap opens
 *  c) 0.30–0.50 : deck rises completely clear of the box
 *  d) 0.50–0.85 : cards open into a continuous 128° fan with common pivot near bottom edge (box moves clear)
 *  e) 0.85–1.00 : fan holds completely still and clearly visible
 */
export type UnboxPose = {
  faceFront: number;
  flapOpen: number;
  rise: number;
  fanAmt: number;
  boxDrop: number;
  boxX: number;
  boxY: number;
  boxZ: number;
  boxRotY: number;
  boxRotZ: number;
  cardsYaw: number; // cards container Y rotation (π turns dorsal backs toward +Z camera)
  cardsCenterX: number;
  cardsCenterY: number;
  cardsCenterZ: number;
  cardRx: number;
  pivotOffset: number; // distance below card center where common pivot sits
  fanPitchZ: number; // per-step Z separation (always > CARD_T -> zero card-card intersection)
};

export const UNBOX_BASE = {
  boxSeatY: -0.06, // deck center Y inside seated box (box centered at y = 0)
  cardBaseY: -0.06,
  cardLift: 2.18, // total upward travel during 30-50%
  fanPivotY: -0.62, // world/local Y of common fan pivot in rig space at full fan
  fanPitchZ: 0.0084, // > effective slab 0.0063 + 0.0021 margin -> planes never intersect
};

export function computeUnboxPose(pRaw: number): UnboxPose {
  const p = clamp01(pRaw);
  const faceFront = smoothstep(0.0, 0.15, p);
  const flapOpen = smoothstep(0.15, 0.3, p);
  const rise = smoothstep(0.3, 0.5, p);
  const fanAmt = smoothstep(0.5, 0.85, p);
  // Box only starts moving down after the deck is fully above it (p >= 0.5), and drops much faster than fan opens
  const boxDrop = smoothstep(0.5, 0.65, p);

  const cardsCenterY = UNBOX_BASE.cardBaseY + rise * UNBOX_BASE.cardLift + (1 - fanAmt) * 0;
  // Fan cards sit on circle around (cardsCenterX, pivotY). Compute effective center of fan for blending:
  // At full fan, cardsCenterY is the common pivot's Y (we pass card positions relative to pivot directly).
  return {
    faceFront,
    flapOpen,
    rise,
    fanAmt,
    boxDrop,
    boxX: lerp(0, -1.55, boxDrop),
    boxY: lerp(0, -4.1, boxDrop),
    boxZ: lerp(0, -0.4, boxDrop),
    boxRotY: lerp(0, -0.28, boxDrop),
    boxRotZ: lerp(0, -0.22, boxDrop),
    cardsYaw: Math.PI * smoothstep(0.5, 0.74, p),
    cardsCenterX: 0,
    cardsCenterY,
    cardsCenterZ: 0,
    cardRx: lerp(0, -0.04, fanAmt),
    pivotOffset: CARD_H * 0.42, // 0.739 below card center -> pivot ~0.14 above bottom edge
    fanPitchZ: UNBOX_BASE.fanPitchZ,
  };
}

/**
 * Single source of truth for card i's local position/rotation in deck-group space.
 * Every card is rotated purely about Z (no X/Y tilt on individual cards), so all 52 card planes
 * stay parallel to XY and strict monotonic Z offsets strictly greater than effective slab thickness
 * (CARD_T + 0.0005 = 0.0063) mathematically guarantee zero card-card intersection at all times.
 */
export function computeCardLocalTransform(pose: UnboxPose, i: number) {
  const uNorm = (i / (CARD_COUNT - 1)) * 2 - 1; // -1 .. +1
  const sweepAngle = uNorm * FAN_HALF_RAD; // -64° .. +64°
  const fanRotZ = -sweepAngle; // φ = -sweep so index 0 sits on the left (-X)

  // Constant stack pitch (0.0065 > 0.0063 slab) keeps all 52 cards strictly inside box walls while seated.
  const stackZ = (i - (CARD_COUNT - 1) / 2) * 0.0065;

  const fanX = -pose.pivotOffset * Math.sin(fanRotZ);
  const fanY = UNBOX_BASE.fanPivotY + pose.pivotOffset * Math.cos(fanRotZ);
  const fanZ = (i - (CARD_COUNT - 1) / 2) * pose.fanPitchZ;

  const x = lerp(0, fanX, pose.fanAmt);
  const y = lerp(pose.cardsCenterY, fanY, pose.fanAmt);
  const z = lerp(stackZ, fanZ, pose.fanAmt);
  const rotZ = lerp(0, fanRotZ, pose.fanAmt);

  return { x, y, z, rx: 0, ry: 0, rz: rotZ };
}

export function applyUnboxPoseToDeck(pose: UnboxPose, deck: DeckMaterialsSet) {
  for (let i = 0; i < CARD_COUNT; i++) {
    const t = computeCardLocalTransform(pose, i);
    deck.setCardLocal(i, t.x, t.y, t.z, t.rx, t.ry, t.rz);
  }
  deck.commit();
  deck.group.rotation.y = pose.cardsYaw;
}

/**
 * Computes fan outer bounds (x, y) in rig-local coordinates for a given arc angle in degrees.
 */
export function computeFanBounds(arcDeg: number, pivotOffset = CARD_H * 0.42, pivotY = UNBOX_BASE.fanPivotY) {
  const half = (arcDeg * Math.PI) / 360;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const corners: [number, number][] = [
    [-CARD_W / 2, -CARD_H / 2],
    [CARD_W / 2, -CARD_H / 2],
    [CARD_W / 2, CARD_H / 2],
    [-CARD_W / 2, CARD_H / 2],
  ];
  for (let i = 0; i < CARD_COUNT; i++) {
    const sweep = -half + (i / (CARD_COUNT - 1)) * half * 2;
    const rotZ = -sweep;
    const cx = -pivotOffset * Math.sin(rotZ);
    const cy = pivotY + pivotOffset * Math.cos(rotZ);
    const c = Math.cos(rotZ);
    const s = Math.sin(rotZ);
    for (const [lx, ly] of corners) {
      const wx = cx + lx * c - ly * s;
      const wy = cy + lx * s + ly * c;
      minX = Math.min(minX, wx);
      maxX = Math.max(maxX, wx);
      minY = Math.min(minY, wy);
      maxY = Math.max(maxY, wy);
    }
  }
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}
