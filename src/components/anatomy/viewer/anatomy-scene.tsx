"use client";

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { LAYER_SYSTEMS, MODEL_URLS, type AnatomyLayer, type AnatomySex } from "@/lib/anatomy/catalog";
import { classifyPoint, structureRegion } from "@/lib/anatomy/region-classifier";
import { paintSkin, prepareAnatomy, vertexRegion, type PreparedAnatomy } from "./prepare";

export type CameraView = "front" | "back" | "left" | "right";

export interface AnatomyPick {
  regionId: string | null;
  structure: string | null;
  point: [number, number, number];
}

export interface AnatomySceneHandle {
  setView: (v: CameraView) => void;
  zoom: (factor: number) => void;
  reset: () => void;
  focusStructure: (key: string) => void;
}

export interface AnatomySceneProps {
  sex: AnatomySex;
  layer: AnatomyLayer;
  /** 0–1 opacity of the skin shown over deeper layers. */
  skinGhost: number;
  showVessels: boolean;
  showNerves: boolean;
  selectedRegions: string[];
  selectedStructures: string[];
  hidden: string[];
  isolated: string[] | null;
  lite: boolean;
  onHover: (pick: AnatomyPick | null, clientX: number, clientY: number) => void;
  onPick: (pick: AnatomyPick) => void;
  onReady?: (a: PreparedAnatomy) => void;
}

const SELECT_COLOR = new THREE.Color("#3fd0e0");
const HOVER_COLOR = new THREE.Color("#ffffff");
const BLACK = new THREE.Color("#000000");

const prepared = new WeakMap<THREE.Object3D, PreparedAnatomy>();

function usePrepared(sex: AnatomySex): PreparedAnatomy {
  const gltf = useGLTF(MODEL_URLS[sex], false, true);
  return useMemo(() => {
    const cached = prepared.get(gltf.scene);
    if (cached) return cached;
    const p = prepareAnatomy(gltf.scene, sex);
    prepared.set(gltf.scene, p);
    return p;
  }, [gltf.scene, sex]);
}

function isShown(o: THREE.Object3D | null): boolean {
  for (let n = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}

export const AnatomyScene = forwardRef<AnatomySceneHandle, AnatomySceneProps>(function AnatomyScene(props, ref) {
  const { sex, layer, skinGhost, showVessels, showNerves, selectedRegions, selectedStructures, hidden, isolated, lite, onHover, onPick, onReady } = props;
  const a = usePrepared(sex);
  const controls = useRef<OrbitControlsImpl>(null);
  const anim = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const hoverRef = useRef<string | null>(null);
  const { camera, gl } = useThree();
  const center = useMemo(() => new THREE.Vector3(0, a.height * 0.53, 0), [a]);
  const dist = a.height * 2.2;

  useEffect(() => onReady?.(a), [a, onReady]);

  // ── Camera ──────────────────────────────────────────────────────────
  const viewPosition = (v: CameraView) => {
    const d = dist;
    const y = center.y + 0.05;
    switch (v) {
      case "front":
        return new THREE.Vector3(0, y, d * a.frontSign);
      case "back":
        return new THREE.Vector3(0, y, -d * a.frontSign);
      case "left":
        return new THREE.Vector3(d * a.leftSign, y, 0);
      case "right":
        return new THREE.Vector3(-d * a.leftSign, y, 0);
    }
  };

  useEffect(() => {
    camera.position.copy(viewPosition("front"));
    controls.current?.target.copy(center);
    controls.current?.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a]);

  useImperativeHandle(ref, () => ({
    setView: (v) => (anim.current = { pos: viewPosition(v), target: center.clone() }),
    reset: () => (anim.current = { pos: viewPosition("front"), target: center.clone() }),
    zoom: (factor) => {
      const c = controls.current;
      if (!c) return;
      const offset = new THREE.Vector3().subVectors(camera.position, c.target);
      const len = THREE.MathUtils.clamp(offset.length() * factor, 0.35, dist * 1.6);
      anim.current = { pos: c.target.clone().add(offset.setLength(len)), target: c.target.clone() };
    },
    focusStructure: (key) => {
      const m = key === "skin" ? a.skin : a.structures.get(key);
      if (!m) return;
      const box = new THREE.Box3().setFromObject(m);
      const c = box.getCenter(new THREE.Vector3());
      const size = Math.max(0.18, box.getSize(new THREE.Vector3()).length());
      const dir = new THREE.Vector3().subVectors(camera.position, controls.current?.target ?? center).normalize();
      anim.current = { pos: c.clone().add(dir.multiplyScalar(size * 1.9)), target: c };
    },
  }));

  useFrame(() => {
    const t = anim.current;
    const c = controls.current;
    if (!t || !c) return;
    camera.position.lerp(t.pos, 0.14);
    c.target.lerp(t.target, 0.14);
    c.update();
    if (camera.position.distanceTo(t.pos) < 0.002 && c.target.distanceTo(t.target) < 0.002) anim.current = null;
  });

  // ── Visibility per view and highlighting (imperative three.js updates) ──
  useEffect(() => applyVisibility(a, { layer, skinGhost, showVessels, showNerves, hidden, isolated }), [a, layer, skinGhost, showVessels, showNerves, hidden, isolated]);
  const paint = (hover: string | null) => paintAnatomy(a, { selectedRegions, selectedStructures, layer, hover });
  useEffect(() => {
    paintAnatomy(a, { selectedRegions, selectedStructures, layer, hover: hoverRef.current });
  }, [a, selectedRegions, selectedStructures, layer]);

  // ── Picking ─────────────────────────────────────────────────────────
  const resolve = (e: ThreeEvent<PointerEvent | MouseEvent>): AnatomyPick | null => {
    const hit = e.intersections.find((i) => isShown(i.object) && !(i.object === a.skin && layer !== "skin"));
    if (!hit) return null;
    const p: [number, number, number] = [hit.point.x, hit.point.y, hit.point.z];
    if (hit.object === a.skin) {
      const idx = hit.face ? hit.face.a : 0;
      return { regionId: vertexRegion(a, idx), structure: null, point: p };
    }
    const key = hit.object.userData.key as string;
    return { regionId: structureRegion(key) ?? classifyPoint(p, a.landmarks), structure: key, point: p };
  };

  const hoverKey = (pick: AnatomyPick | null) => (pick ? (pick.structure ?? pick.regionId) : null);

  return (
    <>
      <ambientLight intensity={0.32} />
      <directionalLight position={[1.6, 3.2, 2.6]} intensity={1.6} color="#fff6ee" />
      <directionalLight position={[-2.4, 1.6, -1.8]} intensity={0.7} color="#9fe6ff" />
      <directionalLight position={[1.2, 2.4, -3]} intensity={0.9} color="#fff1e6" />
      {!lite && (
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 3, 2.5]} scale={[3, 2, 1]} />
          <Lightformer form="rect" intensity={0.9} color="#9fd8ff" position={[-3, 1.5, 0]} rotation-y={Math.PI / 2} scale={[2, 3, 1]} />
          <Lightformer form="rect" intensity={0.7} color="#ffe2cf" position={[3, 1.2, 0.5]} rotation-y={-Math.PI / 2} scale={[2, 3, 1]} />
          <Lightformer form="ring" intensity={0.6} color="#53D8E8" position={[0, 1.5, -3]} scale={2} />
        </Environment>
      )}
      <primitive
        object={a.root}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const pick = resolve(e);
          const k = hoverKey(pick);
          if (k !== hoverRef.current) {
            hoverRef.current = k;
            paint(k);
          }
          setCursor(gl.domElement, pick?.regionId ? "pointer" : "grab");
          onHover(pick, e.nativeEvent.clientX, e.nativeEvent.clientY);
        }}
        onPointerOut={() => {
          hoverRef.current = null;
          paint(null);
          setCursor(gl.domElement, "grab");
          onHover(null, 0, 0);
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          if (e.delta > 4) return; // a drag, not a click
          const pick = resolve(e);
          if (pick?.regionId) onPick(pick);
        }}
      />
      {!lite && <ContactShadows position={[0, 0.001, 0]} opacity={0.5} scale={1.6} blur={2.4} far={0.8} resolution={512} frames={1} color="#000000" />}
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan
        screenSpacePanning
        enableDamping
        dampingFactor={0.1}
        rotateSpeed={0.75}
        zoomSpeed={0.8}
        minDistance={0.35}
        maxDistance={dist * 1.6}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI - 0.12}
        onStart={() => (anim.current = null)}
      />
    </>
  );
});

interface VisibilityOptions {
  layer: AnatomyLayer;
  skinGhost: number;
  showVessels: boolean;
  showNerves: boolean;
  hidden: string[];
  isolated: string[] | null;
}

function applyVisibility(a: PreparedAnatomy, o: VisibilityOptions) {
  const systems = new Set<string>(LAYER_SYSTEMS[o.layer]);
  if (o.layer === "organs") {
    if (!o.showVessels) systems.delete("vessels");
    if (!o.showNerves) systems.delete("nerves");
  }
  for (const [name, obj] of Object.entries(a.systems)) obj.visible = systems.has(name) || (name === "skin" && o.skinGhost > 0.01);
  const skinMat = a.skin.material as THREE.MeshPhysicalMaterial;
  const ghost = o.layer !== "skin";
  skinMat.transparent = ghost;
  skinMat.opacity = ghost ? o.skinGhost : 1;
  skinMat.depthWrite = !ghost;
  skinMat.needsUpdate = true;
  a.skin.renderOrder = ghost ? 10 : 0;
  const iso = o.isolated ? new Set(o.isolated) : null;
  for (const [key, mesh] of a.structures) mesh.visible = !(o.hidden.includes(key) || (iso !== null && !iso.has(key)));
}

function paintAnatomy(a: PreparedAnatomy, o: { selectedRegions: string[]; selectedStructures: string[]; layer: AnatomyLayer; hover: string | null }) {
  const sel = new Set(o.selectedRegions);
  const selStruct = new Set(o.selectedStructures);
  // Regions picked via specific structures highlight only those; others highlight every structure in the region.
  const explicit = new Set(o.selectedStructures.map(structureRegion).filter((r): r is string => r !== null));
  paintSkin(a, sel, o.layer === "skin" ? o.hover : null);
  for (const [key, mesh] of a.structures) {
    const mat = mesh.material as THREE.MeshPhysicalMaterial;
    const region = structureRegion(key);
    const selected = selStruct.has(key) || (region !== null && sel.has(region) && !explicit.has(region));
    const hovered = o.hover === key;
    const base = (mesh.userData.baseColor as THREE.Color | undefined) ?? (mesh.userData.baseColor = mat.color.clone());
    mat.color.copy(base);
    if (selected) mat.color.lerp(SELECT_COLOR, 0.62);
    mat.emissive.copy(selected ? SELECT_COLOR : hovered ? HOVER_COLOR : BLACK);
    mat.emissiveIntensity = selected ? 0.22 : hovered ? 0.14 : 0;
  }
}

function setCursor(el: HTMLElement, cursor: string) {
  el.style.cursor = cursor;
}

export function preloadAnatomy(sex: AnatomySex) {
  useGLTF.preload(MODEL_URLS[sex], false, true);
}
