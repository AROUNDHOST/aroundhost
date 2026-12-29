"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { createCardTexture, createTuckTexture } from "@/lib/proceduralTextures";

function DeckModel({ fan = true }: { fan?: boolean }) {
  const group = useRef<THREE.Group>(null);
  const cardTexture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const texture = new THREE.CanvasTexture(createCardTexture(true));
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);
  const boxTexture = useMemo(() => {
    if (typeof document === "undefined") return null;
    const texture = new THREE.CanvasTexture(createTuckTexture());
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, []);

  useFrame(({ pointer, clock }) => {
    if (!group.current) return;
    group.current.rotation.y += (pointer.x * 0.42 - group.current.rotation.y) * 0.045;
    group.current.rotation.x += (-pointer.y * 0.18 - group.current.rotation.x) * 0.045;
    group.current.position.y = Math.sin(clock.elapsedTime * 1.25) * 0.08;
  });

  return (
    <group ref={group} rotation={[0.08, -0.5, -0.08]}>
      {fan && (
        <group position={[0, 0, 0.15]}>
          {Array.from({ length: 9 }).map((_, i) => (
            <mesh
              key={i}
              position={[(i - 4) * 0.12, 0, i * 0.012]}
              rotation={[0, 0, (i - 4) * -0.075]}
            >
              <boxGeometry args={[1.82, 2.56, 0.018]} />
              <meshStandardMaterial map={cardTexture} roughness={0.32} metalness={0.12} />
            </mesh>
          ))}
        </group>
      )}
      <RoundedBox args={[2.12, 2.92, 0.62]} radius={0.05} smoothness={4} position={[0, 0, -0.55]} castShadow>
        <meshStandardMaterial map={boxTexture} roughness={0.38} metalness={0.08} />
      </RoundedBox>
    </group>
  );
}

export default function DeckCanvas({ fan = true }: { fan?: boolean }) {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 36 }} dpr={[1, 1.75]} gl={{ antialias: true }}>
      <ambientLight intensity={1.4} />
      <directionalLight position={[4, 6, 7]} intensity={3.2} />
      <spotLight position={[-5, 4, 5]} intensity={12} angle={0.32} penumbra={0.7} color="#00E5FF" />
      <DeckModel fan={fan} />
      <Environment preset="warehouse" />
    </Canvas>
  );
}
