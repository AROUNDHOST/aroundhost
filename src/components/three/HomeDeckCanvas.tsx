"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { createCardTexture, createTuckFlapTexture, createTuckTexture } from "@/lib/proceduralTextures";
import { deckJourney, lerp, smoothstep } from "@/lib/deckJourneyState";

const CARD_COUNT = 52;
const FAN_HALF_ANGLE = (128 * Math.PI) / 360; // 64° each side = 128° total arc
const CARD_W = 1.32;
const CARD_H = 1.86;
const CARD_T = 0.0068;
const CARD_RADIUS = 0.075;

const BOX_W = 1.44;
const BOX_H = 2.02;
const BOX_D = 0.42;
const WALL = 0.015;

function roundedRectShape(width: number, height: number, radius: number) {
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

function makeFaceGeometry() {
  const geometry = new THREE.ShapeGeometry(roundedRectShape(CARD_W, CARD_H, CARD_RADIUS), 8);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + CARD_W / 2) / CARD_W, (position.getY(i) + CARD_H / 2) / CARD_H);
  }
  uv.needsUpdate = true;
  return geometry;
}

function makeBodyGeometry() {
  const geometry = new THREE.ExtrudeGeometry(roundedRectShape(CARD_W, CARD_H, CARD_RADIUS), {
    depth: CARD_T,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geometry.translate(0, 0, -CARD_T / 2);
  return geometry;
}

/**
 * Builds a BoxGeometry with adjacent faces sharing the same material merged into
 * single groups, cutting per-wall draw calls from 6 down to 1–4.
 */
function buildWallGeometry(size: [number, number, number], faceMats: THREE.Material[]) {
  const geometry = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const runs: { start: number; count: number; mat: THREE.Material }[] = [];
  for (const group of geometry.groups) {
    const mat = faceMats[group.materialIndex ?? 0];
    const last = runs[runs.length - 1];
    if (last && last.mat === mat) last.count += group.count;
    else runs.push({ start: group.start, count: group.count, mat });
  }
  geometry.clearGroups();
  const uniqueMats: THREE.Material[] = [];
  for (const run of runs) {
    let index = uniqueMats.indexOf(run.mat);
    if (index === -1) {
      index = uniqueMats.length;
      uniqueMats.push(run.mat);
    }
    geometry.addGroup(run.start, run.count, index);
  }
  return { geometry, material: uniqueMats };
}

function createScratch() {
  return {
    frontOffset: new THREE.Matrix4().makeTranslation(0, 0, CARD_T / 2 + 0.0008),
    backOffset: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -(CARD_T / 2 + 0.0008)),
    cardMatrix: new THREE.Matrix4(),
    tmpMatrix: new THREE.Matrix4(),
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    euler: new THREE.Euler(),
    unitScale: new THREE.Vector3(1, 1, 1),
    pulls: new Float32Array(CARD_COUNT),
    initialized: false,
    x: 0,
    y: 0,
    scale: 1,
    rx: 0.26,
    ry: -0.46,
    rz: -0.09,
    bounds: new THREE.Box3(
      new THREE.Vector3(Infinity, Infinity, Infinity),
      new THREE.Vector3(-Infinity, -Infinity, -Infinity),
    ),
    corner: new THREE.Vector3(),
    scissorMin: new THREE.Vector2(),
    scissorMax: new THREE.Vector2(),
  };
}

type QualityTier = "high" | "lite";

function isSoftwareRenderer(gl: THREE.WebGLRenderer) {
  try {
    const ctx = gl.getContext();
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const name = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    return /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

function JourneyRig({ tier }: { tier: QualityTier }) {
  const rigRef = useRef<THREE.Group>(null);
  const rotGroupRef = useRef<THREE.Group>(null);
  const boxGroupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
  const preRef = useRef<THREE.InstancedMesh>(null);
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const frontRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);

  const faceGeometry = useMemo(() => makeFaceGeometry(), []);
  const bodyGeometry = useMemo(() => makeBodyGeometry(), []);

  const textures = useMemo(() => {
    const front = new THREE.CanvasTexture(createCardTexture(false));
    const back = new THREE.CanvasTexture(createCardTexture(true));
    back.wrapS = THREE.RepeatWrapping;
    back.repeat.x = -1;
    const tuck = new THREE.CanvasTexture(createTuckTexture());
    const flap = new THREE.CanvasTexture(createTuckFlapTexture());

    for (const t of [front, back, tuck, flap]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    }
    return { front, back, tuck, flap };
  }, []);

  const sceneAssets = useMemo(() => {
    const poly = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    const bodyMat = tier === "high"
      ? new THREE.MeshStandardMaterial({ color: "#f5f5f3", roughness: 0.5, metalness: 0.02, depthFunc: THREE.LessEqualDepth, ...poly })
      : new THREE.MeshLambertMaterial({ color: "#f5f5f3", depthFunc: THREE.LessEqualDepth, ...poly });
    const depthPreMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
      depthFunc: THREE.LessEqualDepth,
      ...poly,
    });
    const frontMat = tier === "high"
      ? new THREE.MeshStandardMaterial({ map: textures.front, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.9, depthFunc: THREE.LessEqualDepth })
      : new THREE.MeshLambertMaterial({ map: textures.front, depthFunc: THREE.LessEqualDepth });
    const backMat = tier === "high"
      ? new THREE.MeshStandardMaterial({ map: textures.back, roughness: 0.3, metalness: 0.05, envMapIntensity: 0.9, depthFunc: THREE.LessEqualDepth })
      : new THREE.MeshLambertMaterial({ map: textures.back, depthFunc: THREE.LessEqualDepth });

    const tuckEdge = tier === "high"
      ? new THREE.MeshStandardMaterial({ color: "#e8e8e6", roughness: 0.45, metalness: 0.02 })
      : new THREE.MeshLambertMaterial({ color: "#e8e8e6" });
    const tuckInner = tier === "high"
      ? new THREE.MeshStandardMaterial({ color: "#d0d0ce", roughness: 0.68 })
      : new THREE.MeshLambertMaterial({ color: "#d0d0ce" });
    const tuckFront = tier === "high"
      ? new THREE.MeshStandardMaterial({ map: textures.tuck, roughness: 0.34, metalness: 0.04, envMapIntensity: 0.9 })
      : new THREE.MeshLambertMaterial({ map: textures.tuck });
    const flapTop = tier === "high"
      ? new THREE.MeshStandardMaterial({ map: textures.flap, roughness: 0.34, metalness: 0.04, envMapIntensity: 0.9 })
      : new THREE.MeshLambertMaterial({ map: textures.flap });

    // BoxGeometry material order: +x, -x, +y, -y, +z, -z
    const frontWall = buildWallGeometry([BOX_W, BOX_H, WALL], [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckFront, tuckInner]);
    const backWall = buildWallGeometry([BOX_W, BOX_H, WALL], [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckInner, tuckFront]);
    const sideWall = buildWallGeometry([WALL, BOX_H, BOX_D], [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckInner]);
    const bottomWall = buildWallGeometry([BOX_W, WALL, BOX_D], [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckInner]);
    const flap = buildWallGeometry([BOX_W, 0.014, BOX_D], [tuckEdge, tuckEdge, flapTop, tuckInner, tuckEdge, tuckEdge]);

    const allMaterials = [bodyMat, depthPreMat, frontMat, backMat, tuckEdge, tuckInner, tuckFront, flapTop];
    const wallGeometries = [frontWall.geometry, backWall.geometry, sideWall.geometry, bottomWall.geometry, flap.geometry];

    return {
      bodyMat, depthPreMat, frontMat, backMat,
      frontWall, backWall, sideWall, bottomWall, flap,
      allMaterials, wallGeometries,
    };
  }, [textures, tier]);

  useEffect(() => {
    return () => {
      faceGeometry.dispose();
      bodyGeometry.dispose();
      sceneAssets.wallGeometries.forEach((g) => g.dispose());
      Object.values(textures).forEach((t) => t.dispose());
      sceneAssets.allMaterials.forEach((m) => m.dispose());
    };
  }, [faceGeometry, bodyGeometry, textures, sceneAssets]);

  const scratch = useRef(createScratch());

  useFrame((state, delta) => {
    const rig = rigRef.current;
    const rotGroup = rotGroupRef.current;
    const pre = preRef.current;
    const body = bodyRef.current;
    const front = frontRef.current;
    const back = backRef.current;
    if (!rig || !rotGroup || !pre || !body || !front || !back) return;

    // Share one instanceMatrix buffer between depth pre-pass and beauty passes
    if (pre.instanceMatrix !== body.instanceMatrix) {
      pre.instanceMatrix = body.instanceMatrix;
    }

    const r = scratch.current;
    const dt = Math.min(delta, 0.05);
    const u = deckJourney;
    const snap = !r.initialized || u.reducedMotion;
    r.initialized = true;

    const tHU = u.tHeroToUnbox;
    const unboxP = u.unboxP;
    const anatomy = u.anatomyBlend;

    // While sealed inside the opaque tuck box, the 52 cards are invisible anyway
    const cardsVisible = unboxP > 0.05 || u.uToA > 0.001 || u.anatomyBlend > 0.001;
    pre.visible = cardsVisible && tier === "high";
    body.visible = cardsVisible;
    front.visible = cardsVisible;
    back.visible = cardsVisible;

    // Unbox phases: 0-15% face front, 15-30% flap, 30-50% rise,
    // 50-85% open a continuous 128° fan, 85-100% hold the fan
    const faceFront = smoothstep(0.0, 0.15, unboxP);
    const flapOpen = smoothstep(0.15, 0.30, unboxP);
    const rise = smoothstep(0.30, 0.50, unboxP);
    const fanBase = smoothstep(0.50, 0.85, unboxP);
    const fanClose = 1 - smoothstep(0.0, 0.45, u.uToA);
    const fanAmt = fanBase * fanClose;
    const boxDrop = smoothstep(0.50, 0.72, unboxP);

    if (boxGroupRef.current) {
      boxGroupRef.current.position.y = -0.06 - rise * 0.95 - boxDrop * 6.0;
      boxGroupRef.current.visible = boxDrop < 0.98;
    }
    if (flapRef.current) {
      flapRef.current.rotation.x = -flapOpen * Math.PI * 0.88;
    }

    const sepOpen = smoothstep(0.0, 0.65, u.anatomyP);
    const gapZ = 0.18 + sepOpen * 1.25;

    for (let i = 0; i < CARD_COUNT; i++) {
      const uNorm = (i / (CARD_COUNT - 1)) * 2 - 1;
      const zStack = (i - (CARD_COUNT - 1) / 2) * (CARD_T + 0.0028 * rise);
      const yStack = -0.06 + rise * 1.45;

      // Fan pivots around a point below the deck; cards lean outward (-angle rotation)
      const angle = uNorm * FAN_HALF_ANGLE;
      const fanX = Math.sin(angle) * 1.2;
      const fanY = -1.12 + Math.cos(angle) * 1.2;
      const fanZ = zStack * 0.35 - (1 - Math.cos(angle)) * 1.6;

      let px = lerp(0, fanX, fanAmt);
      let py = lerp(yStack, fanY, fanAmt);
      let pz = lerp(zStack, fanZ, fanAmt);
      let rx = lerp(0, -0.06, fanAmt);
      let ry = lerp(0, uNorm * 0.32, fanAmt);
      let rz = lerp(0, -angle, fanAmt);

      // Anatomy strata: 0 = ink (front/top), 1 = linen, 2 = crushed stock, 3 = cut (back/bottom)
      const stratum = Math.floor(i / 13);
      const within = i % 13;
      const pullTarget = stratum === u.anatomyActive ? 1 : 0;
      r.pulls[i] = snap ? pullTarget : THREE.MathUtils.damp(r.pulls[i], pullTarget, 8, dt);
      const pull = r.pulls[i];

      const layerIndex = 3 - stratum; // stratum 0 (ink) sits closest to camera (+Z)
      const zExp = layerIndex * gapZ + (within - 6) * CARD_T * 1.3 + pull * 0.32;
      const xExp = pull * 0.36;
      const yExp = (layerIndex - 1.5) * 0.12 * sepOpen - 0.06;
      const rzExp = pull * -0.12;

      px = lerp(px, xExp, anatomy);
      py = lerp(py, yExp, anatomy);
      pz = lerp(pz, zExp, anatomy);
      rx = lerp(rx, 0, anatomy);
      ry = lerp(ry, 0, anatomy);
      rz = lerp(rz, rzExp, anatomy);

      r.pos.set(px, py, pz);
      r.euler.set(rx, ry, rz);
      r.quat.setFromEuler(r.euler);
      r.cardMatrix.compose(r.pos, r.quat, r.unitScale);

      body.setMatrixAt(i, r.cardMatrix);
      front.setMatrixAt(i, r.tmpMatrix.multiplyMatrices(r.cardMatrix, r.frontOffset));
      back.setMatrixAt(i, r.tmpMatrix.multiplyMatrices(r.cardMatrix, r.backOffset));

      // Conservative radius covering a 1.32 x 1.86 card at any orientation (half-diagonal 1.14)
      if (cardsVisible) {
        const pad = 1.15;
        if (i === 0) {
          r.bounds.min.set(px - pad, py - pad, pz - pad);
          r.bounds.max.set(px + pad, py + pad, pz + pad);
        } else {
          r.bounds.min.x = Math.min(r.bounds.min.x, px - pad);
          r.bounds.min.y = Math.min(r.bounds.min.y, py - pad);
          r.bounds.min.z = Math.min(r.bounds.min.z, pz - pad);
          r.bounds.max.x = Math.max(r.bounds.max.x, px + pad);
          r.bounds.max.y = Math.max(r.bounds.max.y, py + pad);
          r.bounds.max.z = Math.max(r.bounds.max.z, pz + pad);
        }
      }
    }

    // Include the tuck box (and open flap) in local bounds when still visible
    if (boxGroupRef.current && boxGroupRef.current.visible) {
      if (!cardsVisible) {
        r.bounds.min.set(Infinity, Infinity, Infinity);
        r.bounds.max.set(-Infinity, -Infinity, -Infinity);
      }
      const by = boxGroupRef.current.position.y;
      r.bounds.min.x = Math.min(r.bounds.min.x, -BOX_W / 2 - 0.06);
      r.bounds.max.x = Math.max(r.bounds.max.x, BOX_W / 2 + 0.06);
      r.bounds.min.y = Math.min(r.bounds.min.y, by - BOX_H / 2 - 0.06);
      r.bounds.max.y = Math.max(r.bounds.max.y, by + BOX_H / 2 + BOX_D * 0.95);
      r.bounds.min.z = Math.min(r.bounds.min.z, -BOX_D / 2 - 0.06);
      r.bounds.max.z = Math.max(r.bounds.max.z, BOX_D / 2 + 0.06);
    }

    body.instanceMatrix.needsUpdate = true;
    front.instanceMatrix.needsUpdate = true;
    back.instanceMatrix.needsUpdate = true;

    const time = u.reducedMotion ? 0 : state.clock.elapsedTime;
    const idleRx = Math.sin(time * 0.8) * 0.03;
    const idleRy = Math.sin(time * 0.62) * 0.05;
    const dragWeight = (1 - faceFront) * (1 - anatomy);

    const heroRx = 0.26;
    const heroRy = -0.46;
    const heroRz = -0.09;
    const unboxRx = lerp(0.22, -0.1, fanBase);
    const unboxRy = lerp(lerp(-0.32, -0.02, faceFront), -0.04, fanBase);

    const targetRx = lerp(lerp(heroRx, unboxRx, tHU) + (u.dragRotX + idleRx) * dragWeight, -1.05, anatomy);
    const targetRy = lerp(lerp(heroRy, unboxRy, tHU) + (u.dragRotY + idleRy) * dragWeight, -0.36, anatomy);
    const targetRz = lerp(lerp(heroRz, 0, tHU), 0.05, anatomy);

    const floatY = Math.sin(time * 1.35) * 0.04 * (1 - anatomy) * (1 - fanAmt * 0.4);

    r.x = snap ? u.targetX : THREE.MathUtils.damp(r.x, u.targetX, 7.5, dt);
    r.y = snap ? u.targetY : THREE.MathUtils.damp(r.y, u.targetY, 7.5, dt);
    r.scale = snap ? u.targetScale : THREE.MathUtils.damp(r.scale, u.targetScale, 7.5, dt);
    r.rx = snap ? targetRx : THREE.MathUtils.damp(r.rx, targetRx, 6.5, dt);
    r.ry = snap ? targetRy : THREE.MathUtils.damp(r.ry, targetRy, 6.5, dt);
    r.rz = snap ? targetRz : THREE.MathUtils.damp(r.rz, targetRz, 6.5, dt);

    rig.position.set(r.x, r.y + floatY, 0);
    rig.scale.setScalar(r.scale);
    rotGroup.rotation.set(r.rx, r.ry, r.rz);
  });

  return (
    <>
      <group ref={rigRef}>
        <group ref={rotGroupRef}>
          {/* Hollow tuck box with hinged lid */}
          <group ref={boxGroupRef}>
            <mesh geometry={sceneAssets.frontWall.geometry} material={sceneAssets.frontWall.material} position={[0, 0, BOX_D / 2 - WALL / 2]} renderOrder={-30} />
            <mesh geometry={sceneAssets.backWall.geometry} material={sceneAssets.backWall.material} position={[0, 0, -BOX_D / 2 + WALL / 2]} renderOrder={-30} />
            <mesh geometry={sceneAssets.sideWall.geometry} material={sceneAssets.sideWall.material} position={[-BOX_W / 2 + WALL / 2, 0, 0]} renderOrder={-30} />
            <mesh geometry={sceneAssets.sideWall.geometry} material={sceneAssets.sideWall.material} position={[BOX_W / 2 - WALL / 2, 0, 0]} renderOrder={-30} />
            <mesh geometry={sceneAssets.bottomWall.geometry} material={sceneAssets.bottomWall.material} position={[0, -BOX_H / 2 + WALL / 2, 0]} renderOrder={-30} />
            <group ref={flapRef} position={[0, BOX_H / 2, -BOX_D / 2]}>
              <mesh geometry={sceneAssets.flap.geometry} material={sceneAssets.flap.material} position={[0, 0.007, BOX_D / 2]} renderOrder={-30} />
            </group>
          </group>

          {/* One deck of 52 rounded cards: depth pre-pass + 3 instanced beauty draws */}
          <instancedMesh ref={preRef} args={[bodyGeometry, sceneAssets.depthPreMat, CARD_COUNT]} frustumCulled={false} renderOrder={-20} />
          <instancedMesh ref={frontRef} args={[faceGeometry, sceneAssets.frontMat, CARD_COUNT]} frustumCulled={false} renderOrder={-10} />
          <instancedMesh ref={backRef} args={[faceGeometry, sceneAssets.backMat, CARD_COUNT]} frustumCulled={false} renderOrder={-9} />
          <instancedMesh ref={bodyRef} args={[bodyGeometry, sceneAssets.bodyMat, CARD_COUNT]} frustumCulled={false} renderOrder={-8} />
        </group>
      </group>
      <ScissorRenderer rotGroupRef={rotGroupRef} scratchRef={scratch} />
    </>
  );
}

type ScissorInfo = { x: number; y: number; w: number; h: number };

/**
 * Takes over R3F rendering (priority 1) and rasterizes only the screen-space
 * rectangle enclosing the deck/box instead of the full viewport. The camera
 * viewport and projection stay untouched, so DOM anchor alignment is exact.
 */
function ScissorRenderer({
  rotGroupRef,
  scratchRef,
}: {
  rotGroupRef: React.RefObject<THREE.Group | null>;
  scratchRef: React.RefObject<ReturnType<typeof createScratch>>;
}) {
  useFrame(({ gl, scene, camera, size }) => {
    const rotGroup = rotGroupRef.current;
    if (!rotGroup) return;

    const glCanvas = gl.domElement as HTMLCanvasElement & { __scissor?: ScissorInfo };
    scene.updateMatrixWorld();

    const scratch = scratchRef.current;
    const { min, max } = scratch.bounds;
    const smin = scratch.scissorMin.set(Infinity, Infinity);
    const smax = scratch.scissorMax.set(-Infinity, -Infinity);

    for (let c = 0; c < 8; c++) {
      scratch.corner.set(
        c & 1 ? max.x : min.x,
        c & 2 ? max.y : min.y,
        c & 4 ? max.z : min.z,
      );
      scratch.corner.applyMatrix4(rotGroup.matrixWorld).project(camera);
      const cx = (scratch.corner.x * 0.5 + 0.5) * size.width;
      const cy = (scratch.corner.y * 0.5 + 0.5) * size.height;
      if (cx < smin.x) smin.x = cx;
      if (cy < smin.y) smin.y = cy;
      if (cx > smax.x) smax.x = cx;
      if (cy > smax.y) smax.y = cy;
    }

    const pad = 36;
    const left = Math.max(0, Math.floor(smin.x - pad));
    const bottom = Math.max(0, Math.floor(smin.y - pad));
    const right = Math.min(size.width, Math.ceil(smax.x + pad));
    const top = Math.min(size.height, Math.ceil(smax.y + pad));
    const w = right - left;
    const h = top - bottom;

    // Clear full transparent buffer cheaply, then rasterize only inside scissor rect
    gl.setScissorTest(false);
    gl.clear(true, true, false);

    if (w > 2 && h > 2) {
      gl.setScissor(left, bottom, w, h);
      gl.setScissorTest(true);
      gl.render(scene, camera);
      gl.setScissorTest(false);
    }

    glCanvas.__scissor = { x: left, y: bottom, w, h };
  }, 1);

  return null;
}

function QualityMonitor({ tier, onDowngrade }: { tier: QualityTier; onDowngrade: () => void }) {
  const monitorRef = useRef({ frames: 0, slow: 0 });

  useFrame((state, delta) => {
    if (tier !== "high" || state.frameloop !== "always" || document.hidden) return;
    const m = monitorRef.current;
    m.frames += 1;
    if (m.frames < 90) return; // Ignore initial shader compilation spikes
    if (delta > 0.06) m.slow += 1;
    else m.slow = Math.max(0, m.slow - 1);
    if (m.slow >= 25) {
      m.slow = 0;
      onDowngrade();
    }
  });

  return null;
}

function Bridge() {
  const invalidate = useThree((state) => state.invalidate);
  const setFrameloop = useThree((state) => state.setFrameloop);
  useEffect(() => {
    deckJourney.invalidate = invalidate;
    deckJourney.setFrameloop = setFrameloop;
    deckJourney.onBridgeReady?.();
    invalidate();
    return () => {
      if (deckJourney.invalidate === invalidate) deckJourney.invalidate = null;
      if (deckJourney.setFrameloop === setFrameloop) deckJourney.setFrameloop = null;
    };
  }, [invalidate, setFrameloop]);
  return null;
}

export default function HomeDeckCanvas() {
  const [tier, setTier] = useState<QualityTier>("high");

  return (
    <Canvas
      frameloop="always"
      camera={{ position: [0, 0, 10], fov: 35, near: 0.5, far: 60 }}
      dpr={tier === "high" ? [1, 1.25] : 1}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      className="!pointer-events-none"
      onCreated={(state) => {
        if (isSoftwareRenderer(state.gl)) setTier("lite");
      }}
    >
      <ambientLight intensity={tier === "high" ? 0.95 : 1.45} />
      <directionalLight position={[4, 6, 8]} intensity={tier === "high" ? 2.1 : 2.3} />
      {tier === "lite" && <directionalLight position={[-5, -2, 5]} intensity={0.55} />}
      {tier === "high" && (
        <Environment resolution={64} frames={1}>
          <Lightformer intensity={2.2} color="#f5f5f3" position={[0, 5, 4]} scale={[10, 3, 1]} />
          <Lightformer intensity={1.4} color="#a6a6a6" position={[-5, 0, 3]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
          <Lightformer intensity={1.5} color="#484848" position={[5, -2, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 2, 1]} />
        </Environment>
      )}
      <JourneyRig tier={tier} />
      <QualityMonitor tier={tier} onDowngrade={() => setTier("lite")} />
      <Bridge />
    </Canvas>
  );
}
