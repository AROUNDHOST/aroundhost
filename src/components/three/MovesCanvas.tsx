"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createCardTexture } from "@/lib/proceduralTextures";

const CARD_COUNT = 12;

function AnimatedCards({ moveIndex, playing, resetKey }: { moveIndex: number; playing: boolean; resetKey: number }) {
  const cards = useRef<(THREE.Group | null)[]>([]);
  const elapsed = useRef(0);
  const texture = useMemo(() => {
    const map = new THREE.CanvasTexture(createCardTexture(false));
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, []);

  useEffect(() => {
    elapsed.current = 0;
  }, [moveIndex, resetKey]);

  useFrame((_, delta) => {
    if (playing) elapsed.current += delta;
    const time = elapsed.current;

    cards.current.forEach((card, index) => {
      if (!card) return;
      const offset = index - (CARD_COUNT - 1) / 2;

      if (moveIndex === 0) {
        const open = (1 - Math.cos((time / 3) * Math.PI * 2)) / 2;
        card.position.set(offset * 0.105 * open, Math.abs(offset) * 0.035 * open, index * 0.009);
        card.rotation.set(0, 0, offset * 0.09 * open);
      } else if (moveIndex === 1) {
        const packet = Math.floor(index / 4);
        const withinPacket = index % 4;
        const angle = time * 1.4 + (packet * Math.PI * 2) / 3;
        card.position.set(
          Math.cos(angle) * 0.48,
          Math.sin(angle) * 0.42,
          packet * 0.12 + withinPacket * 0.018,
        );
        card.rotation.set(0.12 * Math.sin(angle), 0.16 * Math.cos(angle), angle * 0.35);
      } else if (moveIndex === 2) {
        const progress = (time * 0.62 + index / CARD_COUNT) % 1;
        card.position.set(-1.55 + progress * 3.1, Math.sin(progress * Math.PI) * 1.2, Math.sin(progress * Math.PI) * 0.45);
        card.rotation.set(0.08, progress * Math.PI, progress * 0.12);
      } else {
        const isolated = index === 7;
        if (isolated) {
          const angle = (time / 3) * Math.PI * 2;
          card.position.set(0.22 + Math.sin(angle) * 0.28, 0.1 + Math.cos(angle * 0.5) * 0.12, 0.32 + Math.sin(angle) * 0.12);
          card.rotation.set(0.18, angle, -0.08);
        } else {
          card.position.set(-0.2, -0.08, (index - 5.5) * 0.018);
          card.rotation.set(0, 0, 0);
        }
      }
    });
  });

  return (
    <group>
      {Array.from({ length: CARD_COUNT }, (_, index) => (
        <group key={index} ref={(node) => { cards.current[index] = node; }}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.78, 1.12, 0.025]} />
            <meshStandardMaterial map={texture} roughness={0.46} metalness={0.04} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function MovesCanvas({ moveIndex, playing, resetKey }: { moveIndex: number; playing: boolean; resetKey: number }) {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 40 }} dpr={[1, 1.5]} gl={{ antialias: true }}>
      <color attach="background" args={["#111111"]} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[3, 5, 6]} intensity={3.5} />
      <pointLight position={[-3, 1, 2]} intensity={18} color="#ff3b00" />
      <pointLight position={[3, -2, -2]} intensity={12} color="#00e5ff" />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -1.8]}>
        <torusGeometry args={[2.15, 0.006, 8, 120]} />
        <meshBasicMaterial color="#f4f3ef" transparent opacity={0.16} />
      </mesh>
      <AnimatedCards moveIndex={moveIndex} playing={playing} resetKey={resetKey} />
      <OrbitControls enablePan={false} enableZoom={false} minDistance={6} maxDistance={6} />
    </Canvas>
  );
}
