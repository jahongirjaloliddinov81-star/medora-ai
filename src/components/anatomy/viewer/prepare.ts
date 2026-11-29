import * as THREE from "three";
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from "three-mesh-bvh";
import { ANATOMY_BY_KEY, jointAnchor, type AnatomySex, type AnatomySystem } from "@/lib/anatomy/catalog";
import { LANDMARK_BONES, LANDMARK_JOINTS, classifyPoint, deriveOrientation, type Box, type Landmarks } from "@/lib/anatomy/region-classifier";

// Accelerated ray casting (BVH) — required for smooth hovering over ~1M triangles.
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

export const SYSTEMS: AnatomySystem[] = ["skin", "skeleton", "muscles", "organs", "vessels", "nerves"];

export interface PreparedAnatomy {
  root: THREE.Object3D;
  skin: THREE.Mesh;
  systems: Record<string, THREE.Object3D>;
  /** Structure key → mesh (skin excluded). */
  structures: Map<string, THREE.Mesh>;
  landmarks: Landmarks;
  /** Region id for every skin vertex. */
  skinRegions: string[];
  regionOfVertex: Uint16Array;
  /** Per-vertex highlight channel (x = hover, y = selected). */
  highlight: THREE.BufferAttribute;
  frontSign: 1 | -1;
  leftSign: 1 | -1;
  height: number;
}

// ── Materials ─────────────────────────────────────────────────────────────
function skinMaterial(): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#c48f74"),
    roughness: 0.62,
    metalness: 0,
    sheen: 0.55,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color("#ffcfb8"),
    clearcoat: 0.04,
    clearcoatRoughness: 0.6,
    transparent: false,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uSel = { value: new THREE.Color("#53D8E8") };
    shader.uniforms.uHover = { value: new THREE.Color("#ffffff") };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aHL;\nvarying vec2 vHL;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvHL = aHL;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSel;\nuniform vec3 uHover;\nvarying vec2 vHL;")
      .replace(
        "#include <dithering_fragment>",
        "gl_FragColor.rgb = mix(gl_FragColor.rgb, uSel * 0.85, vHL.y * 0.5) + uSel * vHL.y * 0.1;\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uHover, vHL.x * (1.0 - vHL.y) * 0.18);\n#include <dithering_fragment>",
      );
  };
  m.customProgramCacheKey = () => "medora-skin";
  return m;
}

function structureMaterial(system: AnatomySystem, key: string): THREE.MeshPhysicalMaterial {
  const catalogColor = ANATOMY_BY_KEY[key]?.color;
  const base = {
    skeleton: { color: "#e3d6bf", roughness: 0.7, clearcoat: 0.05, sheen: 0 },
    muscles: { color: "#a2423a", roughness: 0.52, clearcoat: 0.15, sheen: 0.35 },
    organs: { color: catalogColor ?? "#c46a5e", roughness: 0.42, clearcoat: 0.35, sheen: 0.2 },
    vessels: { color: catalogColor ?? "#b8352c", roughness: 0.38, clearcoat: 0.3, sheen: 0 },
    nerves: { color: "#e8c766", roughness: 0.5, clearcoat: 0.1, sheen: 0 },
    skin: { color: "#c48f74", roughness: 0.6, clearcoat: 0, sheen: 0 },
    joints: { color: "#ffffff", roughness: 0.5, clearcoat: 0, sheen: 0 },
  }[system];
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(base.color),
    roughness: base.roughness,
    metalness: 0,
    clearcoat: base.clearcoat,
    clearcoatRoughness: 0.45,
    sheen: base.sheen,
    sheenColor: new THREE.Color("#ffb3a8"),
    emissive: new THREE.Color("#000000"),
  });
}

/** Converts quantized (normalized integer) positions to float32 so the BVH and raycasts are exact. */
function dequantize(geometry: THREE.BufferGeometry) {
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  if (pos.array instanceof Float32Array && !pos.normalized) return;
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    out[i * 3] = pos.getX(i);
    out[i * 3 + 1] = pos.getY(i);
    out[i * 3 + 2] = pos.getZ(i);
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(out, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

const toBox = (b: THREE.Box3): Box => ({ min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] });

export function prepareAnatomy(scene: THREE.Object3D, sex: AnatomySex): PreparedAnatomy {
  const root = scene;
  root.updateMatrixWorld(true);
  const systems: Record<string, THREE.Object3D> = {};
  for (const child of root.children) systems[child.name.replace(/_\d+$/, "")] = child;

  const structures = new Map<string, THREE.Mesh>();
  let skin: THREE.Mesh | null = null;

  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const system = (o.parent?.name.replace(/_\d+$/, "") ?? "organs") as AnatomySystem;
    dequantize(o.geometry);
    o.geometry.computeBoundsTree();
    o.userData.system = system;
    if (system === "skin") {
      skin = o;
      o.material = skinMaterial();
      o.userData.key = "skin";
    } else {
      const key = o.name.replace(/_\d+$/, "");
      o.userData.key = key;
      o.material = structureMaterial(system, key);
      structures.set(key, o);
    }
  });
  if (!skin) throw new Error("Anatomy model has no skin mesh");
  const skinMesh = skin as THREE.Mesh;

  // Landmarks measured on this model.
  const boxes = {} as Landmarks["boxes"];
  for (const k of LANDMARK_BONES) {
    const m = structures.get(k);
    if (!m) throw new Error(`Missing landmark structure: ${k}`);
    boxes[k] = toBox(new THREE.Box3().setFromObject(m));
  }
  const joints = {} as Landmarks["joints"];
  for (const k of LANDMARK_JOINTS) {
    const a = jointAnchor(k, sex);
    if (!a) throw new Error(`Missing joint anchor: ${k}`);
    joints[k] = a;
  }
  const orientation = deriveOrientation(joints, boxes.sternum, boxes.spine_thoracic);
  const landmarks: Landmarks = { boxes, joints, ...orientation };

  // Label every skin vertex with its region (drives highlighting and picking).
  const pos = skinMesh.geometry.getAttribute("position") as THREE.BufferAttribute;
  const regionIds: string[] = [];
  const regionIndex = new Map<string, number>();
  const regionOfVertex = new Uint16Array(pos.count);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(skinMesh.matrixWorld);
    const r = classifyPoint([v.x, v.y, v.z], landmarks) ?? "";
    let idx = regionIndex.get(r);
    if (idx === undefined) {
      idx = regionIds.length;
      regionIds.push(r);
      regionIndex.set(r, idx);
    }
    regionOfVertex[i] = idx;
  }
  const highlight = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  highlight.setUsage(THREE.DynamicDrawUsage);
  skinMesh.geometry.setAttribute("aHL", highlight);

  const bbox = new THREE.Box3().setFromObject(skinMesh);
  return {
    root,
    skin: skinMesh,
    systems,
    structures,
    landmarks,
    skinRegions: regionIds,
    regionOfVertex,
    highlight,
    frontSign: orientation.frontSign,
    leftSign: orientation.leftSign,
    height: bbox.max.y - bbox.min.y,
  };
}

/** Writes hover/selection flags into the skin's per-vertex highlight channel. */
export function paintSkin(a: PreparedAnatomy, selected: Set<string>, hover: string | null) {
  const arr = a.highlight.array as Float32Array;
  const sel = a.skinRegions.map((r) => (selected.has(r) ? 1 : 0));
  const hov = a.skinRegions.map((r) => (r === hover ? 1 : 0));
  for (let i = 0; i < a.regionOfVertex.length; i++) {
    const r = a.regionOfVertex[i]!;
    arr[i * 2] = hov[r]!;
    arr[i * 2 + 1] = sel[r]!;
  }
  a.highlight.needsUpdate = true;
}

export function vertexRegion(a: PreparedAnatomy, vertexIndex: number): string | null {
  const r = a.skinRegions[a.regionOfVertex[vertexIndex] ?? 0];
  return r || null;
}
