import * as THREE from "three";
import { CARD_W, CARD_H, createDeckCards } from "./models";
import {
  createInkMacroCanvas,
  createLinenNormalCanvas,
  createPaperFiberCanvas,
  drawTrackedFit,
  getFontStacks,
  toCanvasTexture,
} from "./textures";

export type SpecDetailModel = {
  group: THREE.Group;
  update: (time: number, active: number) => void;
  dispose: () => void;
};

function makeTextPlaneTexture(text: string, sub?: string, w = 512, h = 256) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0A0A0A";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#4A4A46";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = "#F5F5F3";
  drawTrackedFit(ctx, text, w / 2, h * 0.56, 2, w - 60, 92, 500, "mono");
  if (sub) {
    ctx.font = `400 26px ${getFontStacks().mono}`;
    ctx.textAlign = "center";
    ctx.fillText(sub, w / 2, h * 0.82);
  }
  return toCanvasTexture(c, 8);
}

/**
 * 01 — Vegetable-based ink: glossy soy-ink film on paper fiber, halftone dot relief and a print-layer cutaway.
 */
export function createInkDetailModel(anisotropy = 8): SpecDetailModel {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const inkTex = toCanvasTexture(createInkMacroCanvas(), anisotropy);
  const linenNormal = new THREE.CanvasTexture(createLinenNormalCanvas(256));
  linenNormal.wrapS = THREE.RepeatWrapping;
  linenNormal.wrapT = THREE.RepeatWrapping;
  linenNormal.repeat.set(6, 8);
  disposables.push(inkTex, linenNormal);

  const cardGeo = new THREE.PlaneGeometry(4.5, 6.28, 48, 64);
  const pos = cardGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, -0.055 * x * x);
  }
  cardGeo.computeVertexNormals();

  const printMat = new THREE.MeshPhysicalMaterial({
    map: inkTex,
    roughness: 0.3,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    normalMap: linenNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
  });
  const slabMat = new THREE.MeshStandardMaterial({ color: "#E8E8E4", roughness: 0.75 });
  disposables.push(printMat, slabMat);

  // Curved backing follows exact same curvature, offset 0.06 behind print surface -> never pokes through
  const backingGeo = cardGeo.clone();
  const backingMat = new THREE.MeshStandardMaterial({ color: "#E8E8E4", roughness: 0.78, side: THREE.BackSide });
  disposables.push(backingGeo, backingMat);
  const backing = new THREE.Mesh(backingGeo, backingMat);
  backing.position.z = -0.06;
  backing.castShadow = true;
  backing.receiveShadow = true;

  const printMesh = new THREE.Mesh(cardGeo, printMat);
  printMesh.receiveShadow = true;
  group.add(backing, printMesh);

  // Raised glossy halftone ink dots along a diagonal band (3D relief of soy ink film)
  const dotGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const dotMat = new THREE.MeshPhysicalMaterial({
    color: "#0A0A0A",
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  disposables.push(dotGeo, dotMat);
  const dotCount = 14 * 22;
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, dotCount);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  let idx = 0;
  for (let r = 0; r < 22; r++) {
    for (let c = 0; c < 14; c++) {
      const u = c / 13; // across gradient
      const x = -1.85 + c * 0.13 + (r % 2) * 0.065;
      const y = -2.35 + r * 0.14 + x * 0.25;
      const radius = 0.008 + Math.pow(1 - u, 1.4) * 0.042;
      const bendZ = -0.055 * x * x;
      p.set(x, y, bendZ - 0.0005);
      // Dome faces +Z: rotate sphere hemisphere (+Y up) by +90deg around X -> +Z
      q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      s.set(radius, radius * 0.32, radius);
      m4.compose(p, q, s);
      dots.setMatrixAt(idx++, m4);
    }
  }
  dots.instanceMatrix.needsUpdate = true;
  group.add(dots);

  // Cutaway stack showing paper substrate + ink film layers on right side
  const plyGroup = new THREE.Group();
  plyGroup.position.set(1.75, -1.55, 0.45);
  plyGroup.rotation.set(0.35, -0.55, 0.12);

  const paperLayerMat = new THREE.MeshStandardMaterial({ color: "#F5F5F3", roughness: 0.75 });
  const inkLayerMat = new THREE.MeshPhysicalMaterial({
    color: "#0A0A0A",
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });
  disposables.push(paperLayerMat, inkLayerMat);

  const plies = [
    { h: 0.26, mat: paperLayerMat, y: -0.28 },
    { h: 0.26, mat: paperLayerMat, y: -0.01 },
    { h: 0.055, mat: inkLayerMat, y: 0.15 },
  ];
  for (const pl of plies) {
    const g = new THREE.BoxGeometry(1.55, pl.h, 1.55);
    const mesh = new THREE.Mesh(g, pl.mat);
    mesh.position.y = pl.y;
    mesh.castShadow = true;
    disposables.push(g);
    plyGroup.add(mesh);
  }
  group.add(plyGroup);

  group.rotation.set(-0.32, 0.36, 0.06);

  return {
    group,
    update(time, active) {
      const floatT = time * 0.5;
      plyGroup.position.y = -1.55 + Math.sin(floatT) * 0.04;
      // Subtle glint sweep across ink clearcoat
      group.rotation.y = 0.36 + Math.sin(time * 0.35) * 0.1 * (0.4 + 0.6 * active);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function linenHeight(u: number, v: number, cells: number) {
  const px = u * cells;
  const py = v * cells;
  const fx = px - Math.floor(px) - 0.5;
  const fy = py - Math.floor(py) - 0.5;
  const pillow = Math.exp(-(fx * fx + fy * fy) * 11);
  const weave = Math.sin(u * Math.PI * 2 * cells * 4) * 0.045 + Math.sin(v * Math.PI * 2 * cells * 4) * 0.045;
  return pillow + weave;
}

/**
 * 02 — Linen air-cushion: macro embossed pillow dimples under raking light + embossed cross-section profile strip.
 */
export function createLinenDetailModel(): SpecDetailModel {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const size = 5.8;
  const cells = 9;
  const geo = new THREE.PlaneGeometry(size, size, 216, 216);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) + size / 2) / size;
    const v = (pos.getY(i) + size / 2) / size;
    pos.setZ(i, linenHeight(u, v, cells) * 0.36);
  }
  geo.computeVertexNormals();

  const normalTex = new THREE.CanvasTexture(createLinenNormalCanvas(256));
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(4, 4);
  const paperTex = toCanvasTexture(createPaperFiberCanvas("#F5F5F3", 12), 8, true);
  paperTex.repeat.set(6, 6);
  disposables.push(normalTex, paperTex);

  const surfaceMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.48,
    metalness: 0.0,
    normalMap: normalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });
  disposables.push(surfaceMat, geo);

  const surface = new THREE.Mesh(geo, surfaceMat);
  surface.castShadow = true;
  surface.receiveShadow = true;
  group.add(surface);

  // Cross-section profile ribbon along front edge showing pillow valleys trapping air pockets
  const ribbonShape = new THREE.Shape();
  const steps = 180;
  ribbonShape.moveTo(-size / 2, -0.42);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = -size / 2 + u * size;
    const y = linenHeight(u, 0.5, cells) * 0.36;
    ribbonShape.lineTo(x, y);
  }
  ribbonShape.lineTo(size / 2, -0.42);
  ribbonShape.closePath();

  const ribbonGeo = new THREE.ExtrudeGeometry(ribbonShape, { depth: 0.14, bevelEnabled: false });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: "#DCDCD6", roughness: 0.6 });
  disposables.push(ribbonGeo, ribbonMat);
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.position.set(0, 0, size / 2 + 0.02);
  ribbon.castShadow = true;
  group.add(ribbon);

  // Air-pocket indicator rings hovering in 3 valleys (subtle technical wireframe torus)
  const ringMat = new THREE.MeshBasicMaterial({ color: "#171717", transparent: true, opacity: 0.55 });
  const ringGeo = new THREE.TorusGeometry(0.22, 0.008, 8, 48);
  disposables.push(ringMat, ringGeo);
  const rings: THREE.Mesh[] = [];
  for (const cx of [-1.28, 0, 1.28]) {
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 0.14, 1.9);
    group.add(ring);
    rings.push(ring);
  }

  group.rotation.set(-0.86, 0.0, -0.22);
  group.position.y = 0.2;

  return {
    group,
    update(time) {
      group.rotation.z = -0.22 + Math.sin(time * 0.28) * 0.12;
      rings.forEach((r, i) => {
        const pulse = 1 + Math.sin(time * 1.6 + i * 1.3) * 0.12;
        r.scale.setScalar(pulse);
      });
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * 03 — Crushed bee stock: exploded 3-ply lamination cross-section measured by a precision digital caliper.
 */
export function createStockDetailModel(anisotropy = 8): SpecDetailModel {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const paperTex = toCanvasTexture(createPaperFiberCanvas("#F5F5F3", 55), anisotropy, true);
  paperTex.repeat.set(4, 2);
  disposables.push(paperTex);

  const facePaperMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.55 });
  const coreMat = new THREE.MeshStandardMaterial({ color: "#A6ADB5", roughness: 0.62 }); // opaque core layer
  const edgeBarMat = new THREE.MeshStandardMaterial({ color: "#EBEBE6", roughness: 0.5 });
  disposables.push(facePaperMat, coreMat, edgeBarMat);

  // Reference stack of 5 cards below the exploded 3-ply card
  for (let i = 0; i < 5; i++) {
    const g = new THREE.BoxGeometry(3.6, 0.22, 2.2);
    const m = new THREE.Mesh(g, [edgeBarMat, edgeBarMat, facePaperMat, facePaperMat, edgeBarMat, edgeBarMat]);
    m.position.set(-0.5, -1.55 + i * 0.24, -0.3);
    m.castShadow = true;
    m.receiveShadow = true;
    disposables.push(g);
    group.add(m);
  }

  // Exploded 3-ply lamination of a single crushed card (height exaggerated ~20x for macro legibility)
  const plySpecs = [
    { name: "bottom-ply", h: 0.24, mat: facePaperMat, baseY: -0.62 },
    { name: "core-ply", h: 0.13, mat: coreMat, baseY: -0.22 },
    { name: "top-ply", h: 0.24, mat: facePaperMat, baseY: 0.22 },
  ];
  const plies: THREE.Mesh[] = [];
  for (const spec of plySpecs) {
    const g = new THREE.BoxGeometry(3.6, spec.h, 2.2);
    const mesh = new THREE.Mesh(g, spec.mat);
    mesh.position.set(-0.5, spec.baseY, -0.3);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    disposables.push(g);
    group.add(mesh);
    plies.push(mesh);
  }

  // Technical leader pins / dashed guide lines on right side
  const guideMat = new THREE.LineBasicMaterial({ color: "#6E6E68" });
  disposables.push(guideMat);
  const guidePts: number[] = [];
  for (const y of [-1.33, -1.08, -0.82]) {
    guidePts.push(1.35, y, -0.3, 2.5, y, -0.3);
  }
  const guideGeo = new THREE.BufferGeometry();
  guideGeo.setAttribute("position", new THREE.Float32BufferAttribute(guidePts, 3));
  disposables.push(guideGeo);
  group.add(new THREE.LineSegments(guideGeo, guideMat));

  // Precision digital caliper (brushed steel) measuring reference thickness
  const steelMat = new THREE.MeshStandardMaterial({ color: "#D4D4D0", metalness: 0.82, roughness: 0.26 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: "#3A3A38", metalness: 0.6, roughness: 0.35 });
  disposables.push(steelMat, darkMetal);

  const caliper = new THREE.Group();
  caliper.position.set(0.2, 1.35, 0.2);
  caliper.rotation.set(0.18, -0.15, 0);

  const beamGeo = new THREE.BoxGeometry(4.8, 0.34, 0.09);
  const beam = new THREE.Mesh(beamGeo, steelMat);
  disposables.push(beamGeo);
  caliper.add(beam);

  // Millimeter tick marks along beam
  const tickMat = new THREE.MeshBasicMaterial({ color: "#171717" });
  const tickGeo = new THREE.BoxGeometry(0.012, 0.12, 0.01);
  disposables.push(tickMat, tickGeo);
  for (let t = 0; t < 40; t++) {
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.position.set(-2.2 + t * 0.11, 0.11, 0.05);
    if (t % 5 !== 0) tick.scale.y = 0.55;
    caliper.add(tick);
  }

  // Fixed jaw and sliding jaw separated by 0.28 mm gap representation (exaggerated gap 0.28)
  const fixedJawGeo = new THREE.BoxGeometry(0.18, 1.1, 0.12);
  const fixedJaw = new THREE.Mesh(fixedJawGeo, steelMat);
  fixedJaw.position.set(-1.55, -0.42, 0);
  disposables.push(fixedJawGeo);
  caliper.add(fixedJaw);

  const slider = new THREE.Group();
  slider.position.set(-0.93, 0, 0);
  const sliderBodyGeo = new THREE.BoxGeometry(0.78, 0.62, 0.22);
  const sliderBody = new THREE.Mesh(sliderBodyGeo, steelMat);
  const sliderJawGeo = new THREE.BoxGeometry(0.14, 1.1, 0.12);
  const sliderJaw = new THREE.Mesh(sliderJawGeo, steelMat);
  sliderJaw.position.set(-0.32, -0.42, 0);
  disposables.push(sliderBodyGeo, sliderJawGeo);
  slider.add(sliderBody, sliderJaw);

  const displayTex = makeTextPlaneTexture("0.28 MM", "CRUSHED BEE STOCK");
  disposables.push(displayTex);
  const displayMat = new THREE.MeshBasicMaterial({ map: displayTex });
  const displayGeo = new THREE.PlaneGeometry(0.62, 0.31);
  disposables.push(displayMat, displayGeo);
  const display = new THREE.Mesh(displayGeo, displayMat);
  display.position.set(0.05, 0.02, 0.115);
  slider.add(display);
  caliper.add(slider);

  // Tiny measured specimen bar between jaws (gap = 0.28 units representing 0.28mm scale)
  const specimenGeo = new THREE.BoxGeometry(0.28, 0.42, 0.1);
  const specimen = new THREE.Mesh(specimenGeo, coreMat);
  specimen.position.set(-1.32, -0.42, 0);
  disposables.push(specimenGeo);
  caliper.add(specimen);

  group.add(caliper);
  group.rotation.set(-0.42, 0.48, 0.08);

  return {
    group,
    update(time, active) {
      const breathe = 0.5 + 0.5 * Math.sin(time * 0.9);
      plies[0].position.y = -0.62 - 0.12 * breathe;
      plies[1].position.y = -0.22;
      plies[2].position.y = 0.22 + 0.16 * breathe;
      slider.position.x = -0.93 + (1 - active) * 0.04 + Math.sin(time * 0.8) * 0.005;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * 04 — Diamond-blade cut: razor-clean card edges under raking glint + 26/26 faro interleaving macro + blade disc.
 */
export function createCutDetailModel(): SpecDetailModel {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Faro weave: two 26-card halves angled toward each other and interleaved strictly along Z.
  // Pure rotation about Z + strict Z step (> 0.0063 slab) guarantees zero card-card intersections.
  const leftHalf = createDeckCards({ count: 26, startIndex: 0, shadow: true });
  const rightHalf = createDeckCards({ count: 26, startIndex: 26, shadow: true });
  const weaveGroup = new THREE.Group();
  weaveGroup.position.set(-0.25, -0.75, 0.25);
  weaveGroup.rotation.set(0.42, -0.35, 0.08);
  group.add(weaveGroup);

  const glintMat = new THREE.MeshBasicMaterial({ color: "#FFFFFF" });
  const glintGeo = new THREE.BoxGeometry(CARD_W - 0.16, 0.012, 0.008);
  disposables.push(glintMat, glintGeo);
  const glintGroup = new THREE.Group();
  weaveGroup.add(glintGroup);

  const glintLocal = new THREE.Matrix4().makeTranslation(0, CARD_H / 2 - 0.01, 0);
  const buildHalf = (deck: ReturnType<typeof createDeckCards>, side: number) => {
    const mat4 = new THREE.Matrix4();
    const glintM = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const scl = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < 26; i++) {
      const k = i * 2 + (side < 0 ? 0 : 1);
      // Left cards lean slightly right, right cards lean slightly left -> classic faro V-interleave silhouette
      const rotZ = side * (0.19 - (i / 25) * 0.06);
      const x = side * 0.28 * (1 - i / 30);
      const y = -0.2;
      const z = (k - 25.5) * 0.016; // 0.016 >> 0.0063 slab -> generous air gap between every interleaved card
      pos.set(x, y, z);
      eul.set(0, 0, rotZ);
      quat.setFromEuler(eul);
      mat4.compose(pos, quat, scl);
      deck.bodyMesh.setMatrixAt(i, mat4);
      const fm = mat4.clone().multiply(deck.frontOffset);
      deck.frontMesh.setMatrixAt(i, fm);
      const bm = mat4.clone().multiply(deck.backOffset);
      deck.backMesh.setMatrixAt(i, bm);

      // Edge glint sits exactly on top edge of this card
      glintM.multiplyMatrices(mat4, glintLocal);
      const glintMesh = new THREE.Mesh(glintGeo, glintMat);
      glintMesh.matrix.copy(glintM);
      glintMesh.matrixAutoUpdate = false;
      glintMesh.matrixWorldNeedsUpdate = true;
      glintGroup.add(glintMesh);
    }
    deck.commit();
    weaveGroup.add(deck.group);
    disposables.push({ dispose: () => deck.dispose() });
  };
  buildHalf(leftHalf, -1);
  buildHalf(rightHalf, 1);

  // Diamond-coated cutting disc blade behind the weave
  const bladeMat = new THREE.MeshStandardMaterial({
    color: "#C8CACD",
    metalness: 0.92,
    roughness: 0.22,
  });
  const bladeGeo = new THREE.CylinderGeometry(2.15, 2.15, 0.055, 96, 1);
  disposables.push(bladeMat, bladeGeo);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.rotation.x = Math.PI / 2;
  blade.rotation.y = 0.35;
  blade.position.set(2.15, 1.5, -1.55);

  // Hub on blade
  const hubGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.09, 48);
  const hubMat = new THREE.MeshStandardMaterial({ color: "#171717", metalness: 0.7, roughness: 0.3 });
  disposables.push(hubGeo, hubMat);
  const hub = new THREE.Mesh(hubGeo, hubMat);
  hub.rotation.copy(blade.rotation);
  hub.position.copy(blade.position);

  // Diamond rim dots around blade edge
  const toothGeo = new THREE.BoxGeometry(0.11, 0.07, 0.09);
  disposables.push(toothGeo);
  const teeth = new THREE.InstancedMesh(toothGeo, bladeMat, 72);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const unitScale = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 2.16;
    p.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    q.setFromEuler(new THREE.Euler(0, 0, a));
    m4.compose(p, q, unitScale);
    teeth.setMatrixAt(i, m4);
  }
  teeth.instanceMatrix.needsUpdate = true;
  // Wrap blade + hub + teeth in a tilted disc group
  const discGroup = new THREE.Group();
  blade.position.set(0, 0, 0);
  blade.rotation.set(Math.PI / 2, 0, 0);
  hub.position.set(0, 0, 0);
  hub.rotation.set(Math.PI / 2, 0, 0);
  discGroup.add(blade, hub, teeth);
  discGroup.position.set(2.0, 1.35, -1.45);
  discGroup.rotation.set(0.42, -0.5, 0.2);
  group.add(discGroup);

  return {
    group,
    update(time) {
      discGroup.rotation.z = time * 0.45;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}


