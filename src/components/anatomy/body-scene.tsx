"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { BODY_REGIONS, type BodyRegion } from "@/config/body-regions";
import { BODY_PARTS, NERVE_PATHS, TORSO_DEPTH, TORSO_PROFILE, type BodyPart } from "./body-geometry";

// ── Materials ───────────────────────────────────────────────────────────
const fresnelVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const fresnelFragment = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uRim;
  uniform float uOpacity;
  uniform float uPower;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), uPower);
    vec3 col = mix(uBase, uRim, f);
    gl_FragColor = vec4(col * (1.0 + f * 0.35), (0.3 + f * 0.9) * uOpacity);
  }
`;

function useFresnelMaterial(opacity: number, depthWrite: boolean) {
  return useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: fresnelVertex,
        fragmentShader: fresnelFragment,
        uniforms: {
          uBase: { value: new THREE.Color("#13233a") },
          uRim: { value: new THREE.Color("#53D8E8") },
          uOpacity: { value: opacity },
          uPower: { value: 2.1 },
        },
        transparent: true,
        depthWrite,
        side: THREE.FrontSide,
      }),
    [opacity, depthWrite],
  );
}

// ── Geometry helpers ───────────────────────────────────────────────────
const UP = new THREE.Vector3(0, 1, 0);

function PartMesh({ part, material, onBlock }: { part: BodyPart; material: THREE.Material; onBlock?: (e: ThreeEvent<PointerEvent | MouseEvent>) => void }) {
  if (part.kind === "blob") {
    return (
      <mesh position={part.c} scale={part.r} material={material} onClick={onBlock} onPointerOver={onBlock} renderOrder={0}>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>
    );
  }
  const a = new THREE.Vector3(...part.a);
  const b = new THREE.Vector3(...part.b);
  const dir = new THREE.Vector3().subVectors(a, b);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  return (
    <group position={mid} quaternion={quat}>
      <mesh material={material} onClick={onBlock} onPointerOver={onBlock} renderOrder={0}>
        <cylinderGeometry args={[part.rTop, part.rBottom, len, 28, 1, true]} />
      </mesh>
    </group>
  );
}

function Torso({ material, onBlock }: { material: THREE.Material; onBlock?: (e: ThreeEvent<PointerEvent | MouseEvent>) => void }) {
  const geom = useMemo(() => new THREE.LatheGeometry(TORSO_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 48), []);
  return <mesh geometry={geom} scale={[1, 1, TORSO_DEPTH]} material={material} onClick={onBlock} onPointerOver={onBlock} renderOrder={0} />;
}

// ── Regions ────────────────────────────────────────────────────────────
const ORGAN_COLORS: Record<string, string> = {
  brain: "#b8a6ff",
  lungs: "#6fd7e6",
  heart: "#ff6b7c",
  liver: "#d98a6a",
  stomach: "#ffbf69",
  kidneys: "#a983ff",
  intestines: "#f0a58a",
};

function RegionMesh({ region, selected, hovered, onHover, onToggle, label, internal }: {
  region: BodyRegion;
  selected: boolean;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onToggle: (id: string) => void;
  label: string;
  internal: boolean;
}) {
  const color = internal ? (ORGAN_COLORS[region.id] ?? "#53D8E8") : selected ? "#53D8E8" : "#8A83FF";
  const opacity = internal ? (selected ? 0.95 : hovered ? 0.8 : 0.55) : selected ? 0.62 : hovered ? 0.38 : 0.0001;
  return (
    <group>
      {region.shapes.map((s, i) => (
        <mesh
          key={i}
          position={s.c}
          scale={s.r.map((v) => v * 1.04) as [number, number, number]}
          renderOrder={2}
          onPointerOver={(e) => {
            e.stopPropagation();
            onHover(region.id);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            onHover(null);
            document.body.style.cursor = "";
          }}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(region.id);
          }}
        >
          <sphereGeometry args={[1, 24, 18]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
        </mesh>
      ))}
      {selected && !internal && (
        <mesh position={region.shapes[0]!.c} renderOrder={3}>
          <sphereGeometry args={[0.008, 12, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
      {hovered && (
        <Html position={[region.shapes[0]!.c[0], region.shapes[0]!.c[1] + Math.max(...region.shapes[0]!.r) + 0.035, region.shapes[0]!.c[2]]} center zIndexRange={[20, 0]}>
          <div className="pointer-events-none rounded-lg border border-line bg-surface-3/95 px-2.5 py-1 text-[12px] font-medium whitespace-nowrap text-text shadow-pop">{label}</div>
        </Html>
      )}
    </group>
  );
}

// ── Nerves (decorative) ────────────────────────────────────────────────
function Nerves({ intensity = 1 }: { intensity?: number }) {
  const lines = useMemo(
    () =>
      NERVE_PATHS.map((path) => {
        const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
        return new THREE.TubeGeometry(curve, 64, 0.0028, 6, false);
      }),
    [],
  );
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.opacity = (0.35 + Math.sin(clock.elapsedTime * 1.6) * 0.15) * intensity;
  });
  return (
    <group>
      {lines.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={1}>
          <meshBasicMaterial ref={i === 0 ? mat : undefined} color="#7fe6f1" transparent opacity={0.4 * intensity} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

// ── Scan ring (hero) ───────────────────────────────────────────────────
function ScanRing() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.elapsedTime * 0.22) % 1;
    ref.current.position.y = 0.05 + t * 1.68;
    (ref.current.material as THREE.MeshBasicMaterial).opacity = Math.sin(t * Math.PI) * 0.5;
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.24, 0.245, 96]} />
      <meshBasicMaterial color="#53D8E8" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

export interface BodySceneProps {
  layer?: "external" | "internal";
  selected?: string[];
  onToggle?: (id: string) => void;
  labelFor?: (id: string) => string;
  interactive?: boolean;
  showNerves?: boolean;
  showScan?: boolean;
  pulseRegion?: string;
}

export function BodyScene({ layer = "external", selected = [], onToggle, labelFor = (id) => id, interactive = true, showNerves, showScan, pulseRegion }: BodySceneProps) {
  const internal = layer === "internal";
  const bodyMat = useFresnelMaterial(internal ? 0.35 : 1, !internal);
  const [hovered, setHovered] = useState<string | null>(null);
  const block = interactive
    ? (e: ThreeEvent<PointerEvent | MouseEvent>) => {
        e.stopPropagation();
        if (e.type === "pointerover") setHovered(null);
      }
    : undefined;
  const regions = useMemo(() => BODY_REGIONS.filter((r) => r.layer === layer), [layer]);
  const pulse = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (pulse.current) {
      const s = 1 + (Math.sin(clock.elapsedTime * 3) + 1) * 0.12;
      pulse.current.scale.setScalar(s);
      (pulse.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + (Math.sin(clock.elapsedTime * 3) + 1) * 0.15;
    }
  });
  const pulseShape = pulseRegion ? BODY_REGIONS.find((r) => r.id === pulseRegion)?.shapes[0] : undefined;

  return (
    <group>
      <Torso material={bodyMat} onBlock={block} />
      {BODY_PARTS.map((p, i) => (
        <PartMesh key={i} part={p} material={bodyMat} onBlock={block} />
      ))}
      {showNerves && <Nerves intensity={internal ? 0.5 : 1} />}
      {showScan && <ScanRing />}
      {pulseShape && (
        <group position={pulseShape.c} scale={pulseShape.r}>
          <mesh ref={pulse} renderOrder={3}>
            <sphereGeometry args={[1.1, 24, 18]} />
            <meshBasicMaterial color="#53D8E8" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      )}
      {interactive &&
        onToggle &&
        regions.map((r) => (
          <RegionMesh key={r.id} region={r} internal={internal} selected={selected.includes(r.id)} hovered={hovered === r.id} onHover={setHovered} onToggle={onToggle} label={labelFor(r.id)} />
        ))}
      {/* Ground glow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <circleGeometry args={[0.42, 64]} />
        <meshBasicMaterial color="#53D8E8" transparent opacity={0.06} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.4, 0.405, 96]} />
        <meshBasicMaterial color="#53D8E8" transparent opacity={0.3} depthWrite={false} />
      </mesh>
    </group>
  );
}
