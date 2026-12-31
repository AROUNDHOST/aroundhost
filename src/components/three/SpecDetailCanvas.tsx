"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  createCutDetailModel,
  createInkDetailModel,
  createLinenDetailModel,
  createStockDetailModel,
  type SpecDetailModel,
} from "@/lib/three/specModels";
import { ensureArtFonts } from "@/lib/three/textures";

const SPEC_FOV = 32;

function setupSpecEnvironment(gl: THREE.WebGLRenderer, scene: THREE.Scene): { dispose: () => void } {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.15;

  const pmrem = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  const rt = pmrem.fromScene(room, 0.04);
  room.dispose();

  scene.environment = rt.texture;
  scene.environmentIntensity = 0.5;

  return {
    dispose() {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    },
  };
}

function frameSpecCamera(
  camera: THREE.Camera,
  center: THREE.Vector3,
  s: THREE.Vector3,
  width: number,
  height: number,
) {
  const cam = camera as THREE.PerspectiveCamera;
  const aspect = Math.max(1, width) / Math.max(1, height);
  cam.fov = SPEC_FOV;
  cam.aspect = aspect;
  const maxDim = Math.max(s.x, s.y * aspect, s.z * 0.6);
  const dist = (maxDim / (2 * Math.tan(((SPEC_FOV * Math.PI) / 180) / 2))) * 1.14;
  cam.position.set(center.x + 0.6, center.y + 1.2, center.z + dist);
  cam.up.set(0, 1, 0);
  cam.lookAt(center);
  cam.updateProjectionMatrix();
}

type SpecStageProps = {
  active: number;
  onReady: () => void;
};

function SpecStage({ active, onReady }: SpecStageProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  const aniso = useMemo(() => Math.min(16, gl.capabilities.getMaxAnisotropy()), [gl]);
  const [built, setBuilt] = useState<{
    models: SpecDetailModel[];
    centers: THREE.Vector3[];
    sizes: THREE.Vector3[];
  } | null>(null);

  const activeRef = useRef(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const env = setupSpecEnvironment(gl, scene);
    return () => env.dispose();
  }, [gl, scene]);

  useEffect(() => {
    let cancelled = false;
    let created: SpecDetailModel[] | null = null;

    ensureArtFonts().then(() => {
      if (cancelled) return;
      const list: SpecDetailModel[] = [
        createInkDetailModel(aniso),
        createLinenDetailModel(),
        createStockDetailModel(aniso),
        createCutDetailModel(),
      ];
      const centers: THREE.Vector3[] = [];
      const sizes: THREE.Vector3[] = [];
      list.forEach((m) => {
        m.update(0.6, 1);
        m.group.updateMatrixWorld(true);
        const bbox = new THREE.Box3().setFromObject(m.group);
        centers.push(bbox.getCenter(new THREE.Vector3()));
        sizes.push(bbox.getSize(new THREE.Vector3()));
      });
      created = list;
      setBuilt({ models: list, centers, sizes });
    });

    return () => {
      cancelled = true;
      if (created) {
        created.forEach((m) => m.dispose());
      }
    };
  }, [aniso]);

  // Frame active model exactly like the studio macro stills (clean cut between specs)
  useLayoutEffect(() => {
    if (!built) return;

    built.models.forEach((m, i) => {
      m.group.visible = i === active;
    });

    const center = built.centers[active];
    const s = built.sizes[active];
    if (!center || !s) return;

    frameSpecCamera(camera, center, s, size.width, size.height);
  }, [built, active, size.width, size.height, camera]);

  useEffect(() => {
    if (!built) return;
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => onReady());
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [built, onReady]);

  useFrame((state) => {
    if (!built) return;
    const model = built.models[activeRef.current];
    if (model) model.update(state.clock.elapsedTime, 1);
  });

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 10, 7]} intensity={3.0} />
      <directionalLight position={[-7, 5, -5]} intensity={1.1} />
      <directionalLight position={[-5, 2, 8]} intensity={0.65} />
      <directionalLight position={[-4, -5, 6]} intensity={1.6} />

      {built
        ? built.models.map((m, i) => <primitive key={i} object={m.group} />)
        : null}
    </>
  );
}

export default function SpecDetailCanvas({ active, onReady }: SpecStageProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ fov: SPEC_FOV, near: 0.1, far: 120, position: [0, 1.4, 10.5] }}
      style={{ width: "100%", height: "100%" }}
    >
      <color attach="background" args={["#0A0A0A"]} />
      <SpecStage active={active} onReady={onReady} />
    </Canvas>
  );
}
