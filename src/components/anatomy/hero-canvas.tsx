"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BodyScene } from "./body-scene";

function Rig({ children, lite }: { children: React.ReactNode; lite: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }) => {
    if (!group.current) return;
    const base = Math.sin(clock.elapsedTime * 0.25) * 0.55;
    const target = base + (lite ? 0 : pointer.x * 0.35);
    group.current.rotation.y += (target - group.current.rotation.y) * 0.05;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.008;
  });
  return <group ref={group}>{children}</group>;
}

function Particles({ count = 160 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    // Deterministic layout (golden-angle spiral), no randomness during render.
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963;
      const r = 0.35 + ((i * 37) % 100) / 180;
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] = ((i * 53) % 100) / 55;
      arr[i * 3 + 2] = Math.sin(a) * r * 0.6;
    }
    return arr;
  }, [count]);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.04;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#8A83FF" size={0.008} transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

export default function HeroCanvas({ lite = false }: { lite?: boolean }) {
  return (
    <Canvas dpr={lite ? 1 : [1, 1.75]} camera={{ position: [0, 0.06, 2.75], fov: 36 }} gl={{ antialias: !lite, alpha: true }} frameloop="always">
      <group position={[0, -0.88, 0]}>
        <Rig lite={lite}>
          <BodyScene interactive={false} showNerves showScan={!lite} pulseRegion="left-temple" />
          {!lite && <Particles />}
        </Rig>
      </group>
    </Canvas>
  );
}
