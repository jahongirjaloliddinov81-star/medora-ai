"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { BodyScene, type BodySceneProps } from "./body-scene";

export interface AnatomyCanvasHandle {
  setView: (view: "front" | "back") => void;
  zoom: (factor: number) => void;
  reset: () => void;
}

const TARGET = new THREE.Vector3(0, 0.92, 0);
const DIST = 2.35;

/** Lives inside the Canvas so it can own the camera animation and the orbit controls. */
const CameraController = forwardRef<AnatomyCanvasHandle>(function CameraController(_, ref) {
  const controls = useRef<OrbitControlsImpl>(null);
  const desired = useRef<THREE.Vector3 | null>(null);

  useFrame(({ camera }) => {
    const d = desired.current;
    if (!d) return;
    camera.position.lerp(d, 0.12);
    if (camera.position.distanceTo(d) < 0.002) desired.current = null;
  });

  useImperativeHandle(ref, () => ({
    setView: (view) => {
      desired.current = new THREE.Vector3(0, TARGET.y + 0.08, view === "front" ? DIST : -DIST);
      controls.current?.target.copy(TARGET);
    },
    zoom: (factor) => {
      const c = controls.current;
      if (!c) return;
      const offset = new THREE.Vector3().subVectors(c.object.position, c.target);
      const len = THREE.MathUtils.clamp(offset.length() * factor, 0.9, 3.6);
      desired.current = new THREE.Vector3().copy(c.target).add(offset.setLength(len));
    },
    reset: () => {
      desired.current = new THREE.Vector3(0, TARGET.y + 0.08, DIST);
      controls.current?.target.copy(TARGET);
    },
  }));

  return (
    <OrbitControls
      ref={controls}
      target={TARGET}
      enablePan={false}
      minDistance={0.9}
      maxDistance={3.6}
      rotateSpeed={0.7}
      zoomSpeed={0.7}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI - 0.35}
      enableDamping
      dampingFactor={0.09}
    />
  );
});

export const AnatomyCanvas = forwardRef<AnatomyCanvasHandle, BodySceneProps & { className?: string }>(function AnatomyCanvas({ className, ...scene }, ref) {
  return (
    <Canvas
      className={className}
      dpr={[1, 1.75]}
      camera={{ position: [0, TARGET.y + 0.08, DIST], fov: 38, near: 0.05, far: 20 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onPointerMissed={() => (document.body.style.cursor = "")}
    >
      <CameraController ref={ref} />
      <BodyScene {...scene} />
    </Canvas>
  );
});

export default AnatomyCanvas;
