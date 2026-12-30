"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createCardTexture, createLinenNormalTexture, createTuckFlapTexture, createTuckTexture } from "@/lib/proceduralTextures";
import { deckJourney, lerp, smoothstep } from "@/lib/deckJourneyState";

const CARD_COUNT = 52;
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
  };
}

function JourneyRig() {
  const rigRef = useRef<THREE.Group>(null);
  const rotGroupRef = useRef<THREE.Group>(null);
  const boxGroupRef = useRef<THREE.Group>(null);
  const flapRef = useRef<THREE.Group>(null);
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
    const linen = new THREE.CanvasTexture(createLinenNormalTexture(256));
    linen.wrapS = THREE.RepeatWrapping;
    linen.wrapT = THREE.RepeatWrapping;
    linen.repeat.set(2, 3);

    for (const t of [front, back, tuck, flap]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
    }
    return { front, back, tuck, flap, linen };
  }, []);

  const materials = useMemo(() => {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: "#efece4",
      roughness: 0.5,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const faceProps = {
      roughness: 0.3,
      metalness: 0.05,
      envMapIntensity: 0.9,
    };
    const frontMat = new THREE.MeshStandardMaterial({ ...faceProps, map: textures.front });
    const backMat = new THREE.MeshStandardMaterial({ ...faceProps, map: textures.back });

    const tuckEdge = new THREE.MeshStandardMaterial({ color: "#eae8e1", roughness: 0.45, metalness: 0.02 });
    const tuckInner = new THREE.MeshStandardMaterial({ color: "#d8d6ce", roughness: 0.68 });
    const tuckFront = new THREE.MeshStandardMaterial({ map: textures.tuck, roughness: 0.34, metalness: 0.04, envMapIntensity: 0.9 });
    const flapTop = new THREE.MeshStandardMaterial({ map: textures.flap, roughness: 0.34, metalness: 0.04, envMapIntensity: 0.9 });

    // BoxGeometry material order: +x, -x, +y, -y, +z, -z
    const frontWall = [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckFront, tuckInner];
    const plainWall = [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckInner];
    const backWall = [tuckEdge, tuckEdge, tuckEdge, tuckEdge, tuckInner, tuckFront];
    const flapMat = [tuckEdge, tuckEdge, flapTop, tuckInner, tuckEdge, tuckEdge];

    const allMaterials = [
      bodyMat, frontMat, backMat,
      tuckEdge, tuckInner, tuckFront, flapTop,
    ];

    return { bodyMat, frontMat, backMat, frontWall, plainWall, backWall, flapMat, allMaterials };
  }, [textures]);

  useEffect(() => {
    return () => {
      faceGeometry.dispose();
      bodyGeometry.dispose();
      Object.values(textures).forEach((t) => t.dispose());
      materials.allMaterials.forEach((m) => m.dispose());
    };
  }, [faceGeometry, bodyGeometry, textures, materials]);

  const scratch = useRef(createScratch());

  useFrame((state, delta) => {
    const rig = rigRef.current;
    const rotGroup = rotGroupRef.current;
    const body = bodyRef.current;
    const front = frontRef.current;
    const back = backRef.current;
    if (!rig || !rotGroup || !body || !front || !back) return;

    const r = scratch.current;
    const dt = Math.min(delta, 0.05);
    const u = deckJourney;
    const snap = !r.initialized || u.reducedMotion;
    r.initialized = true;

    const tHU = u.tHeroToUnbox;
    const unboxP = u.unboxP;
    const anatomy = u.anatomyBlend;

    // Unbox sub-stages: flap opens -> deck rises out -> 52-card fan -> box drops away
    const flapOpen = smoothstep(0.06, 0.34, unboxP);
    const rise = smoothstep(0.26, 0.58, unboxP);
    const fanBase = smoothstep(0.56, 0.92, unboxP);
    const fanClose = 1 - smoothstep(0.0, 0.45, u.uToA);
    const fanAmt = fanBase * fanClose;
    const boxDrop = smoothstep(0.62, 0.96, unboxP);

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
      const angle = uNorm * 1.12;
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
    }

    body.instanceMatrix.needsUpdate = true;
    front.instanceMatrix.needsUpdate = true;
    back.instanceMatrix.needsUpdate = true;

    const time = u.reducedMotion ? 0 : state.clock.elapsedTime;
    const idleRx = Math.sin(time * 0.8) * 0.03;
    const idleRy = Math.sin(time * 0.62) * 0.05;
    const dragWeight = (1 - smoothstep(0.05, 0.45, unboxP)) * (1 - anatomy);

    const heroRx = 0.26;
    const heroRy = -0.46;
    const heroRz = -0.09;
    const unboxRx = lerp(0.24, -0.1, fanBase);
    const unboxRy = lerp(-0.32, -0.04, fanBase);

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
    <group ref={rigRef}>
      <group ref={rotGroupRef}>
        {/* Hollow tuck box with hinged lid */}
        <group ref={boxGroupRef}>
          <mesh position={[0, 0, BOX_D / 2 - WALL / 2]} material={materials.frontWall}>
            <boxGeometry args={[BOX_W, BOX_H, WALL]} />
          </mesh>
          <mesh position={[0, 0, -BOX_D / 2 + WALL / 2]} material={materials.backWall}>
            <boxGeometry args={[BOX_W, BOX_H, WALL]} />
          </mesh>
          <mesh position={[-BOX_W / 2 + WALL / 2, 0, 0]} material={materials.plainWall}>
            <boxGeometry args={[WALL, BOX_H, BOX_D]} />
          </mesh>
          <mesh position={[BOX_W / 2 - WALL / 2, 0, 0]} material={materials.plainWall}>
            <boxGeometry args={[WALL, BOX_H, BOX_D]} />
          </mesh>
          <mesh position={[0, -BOX_H / 2 + WALL / 2, 0]} material={materials.plainWall}>
            <boxGeometry args={[BOX_W, WALL, BOX_D]} />
          </mesh>
          <group ref={flapRef} position={[0, BOX_H / 2, -BOX_D / 2]}>
            <mesh position={[0, 0.007, BOX_D / 2]} material={materials.flapMat}>
              <boxGeometry args={[BOX_W, 0.014, BOX_D]} />
            </mesh>
          </group>
        </group>

        {/* One deck of 52 rounded cards in 3 instanced draw calls */}
        <instancedMesh ref={bodyRef} args={[bodyGeometry, materials.bodyMat, CARD_COUNT]} frustumCulled={false} />
        <instancedMesh ref={frontRef} args={[faceGeometry, materials.frontMat, CARD_COUNT]} frustumCulled={false} />
        <instancedMesh ref={backRef} args={[faceGeometry, materials.backMat, CARD_COUNT]} frustumCulled={false} />
      </group>
    </group>
  );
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
  return (
    <Canvas
      frameloop="always"
      camera={{ position: [0, 0, 10], fov: 35, near: 0.5, far: 60 }}
      dpr={[1, 1.25]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      className="!pointer-events-none"
    >
      <ambientLight intensity={0.95} />
      <directionalLight position={[4, 6, 8]} intensity={2.1} />
      <Environment resolution={64} frames={1}>
        <Lightformer intensity={2.2} color="#ffffff" position={[0, 5, 4]} scale={[10, 3, 1]} />
        <Lightformer intensity={1.4} color="#00e5ff" position={[-5, 0, 3]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
        <Lightformer intensity={1.5} color="#ff3b00" position={[5, -2, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[6, 2, 1]} />
      </Environment>
      <JourneyRig />
      <Bridge />
    </Canvas>
  );
}
