/**
 * Maps a point on the real anatomy model to a MEDORA symptom region.
 *
 * The skin of the Open Anatomy 3D model is a single mesh, so regions are derived from
 * anatomical landmarks measured on the model itself at load time (bone bounding boxes
 * and the joint centres from the catalog). Nothing here is hard-coded to one body:
 * the same rules work for the male and female models.
 */

export type Vec3 = [number, number, number];
export interface Box {
  min: Vec3;
  max: Vec3;
}

export const LANDMARK_BONES = [
  "skull",
  "mandible",
  "spine_cervical",
  "spine_thoracic",
  "spine_lumbar",
  "sternum",
  "ribs_l",
  "ribs_r",
  "pelvis",
  "clavicle_l",
  "clavicle_r",
  "hand_l",
  "hand_r",
  "foot_l",
  "foot_r",
] as const;

export const LANDMARK_JOINTS = ["shoulder_l", "shoulder_r", "elbow_l", "elbow_r", "wrist_l", "wrist_r", "hip_l", "hip_r", "knee_l", "knee_r", "ankle_l", "ankle_r"] as const;

export interface Landmarks {
  boxes: Record<(typeof LANDMARK_BONES)[number], Box>;
  joints: Record<(typeof LANDMARK_JOINTS)[number], Vec3>;
  /** +1 when the person's left side is +x. */
  leftSign: 1 | -1;
  /** +1 when the person faces +z. */
  frontSign: 1 | -1;
}

const center = (b: Box): Vec3 => [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const inBox = (p: Vec3, b: Box, pad: number) => p.every((v, i) => v >= b.min[i]! - pad && v <= b.max[i]! + pad);

export function deriveOrientation(joints: Landmarks["joints"], sternum: Box, spine: Box): Pick<Landmarks, "leftSign" | "frontSign"> {
  return {
    leftSign: joints.knee_l[0] >= 0 ? 1 : -1,
    frontSign: center(sternum)[2] >= center(spine)[2] ? 1 : -1,
  };
}

/** Returns a region id from `config/body-regions.ts`, or null if the point is outside the body. */
export function classifyPoint(p: Vec3, L: Landmarks): string | null {
  const [x, y, z] = p;
  const B = L.boxes;
  const sternumC = center(B.sternum);
  const spineC = center(B.spine_thoracic);
  const midX = sternumC[0];
  const dx = x - midX;
  const side = (v: number) => (v * L.leftSign >= 0 ? "left" : "right");
  const s = side(dx);
  const front = (z - (sternumC[2] + spineC[2]) / 2) * L.frontSign; // > 0 is the front of the body

  // 1. Small joints and extremities first (they overlap neighbouring segments).
  const joint = (name: "elbow" | "wrist" | "knee" | "ankle", r: number) => {
    for (const k of [`${name}_l`, `${name}_r`] as const) if (dist(p, L.joints[k]) < r) return `${k.endsWith("_l") ? "left" : "right"}-${name}`;
    return null;
  };
  const hit = joint("wrist", 0.038) ?? joint("elbow", 0.05) ?? joint("ankle", 0.048) ?? joint("knee", 0.068);
  if (hit) return hit;
  if (inBox(p, B.hand_l, 0.018)) return "left-hand";
  if (inBox(p, B.hand_r, 0.018)) return "right-hand";
  if (inBox(p, B.foot_l, 0.02) && y < L.joints.ankle_l[1] + 0.02) return "left-foot";
  if (inBox(p, B.foot_r, 0.02) && y < L.joints.ankle_r[1] + 0.02) return "right-foot";

  // 2. Head.
  const chinY = B.mandible.min[1];
  if (y > chinY) return classifyHead(p, L);

  // 3. Shoulders.
  for (const k of ["shoulder_l", "shoulder_r"] as const) {
    if (dist(p, L.joints[k]) < 0.095 && y > L.joints[k][1] - 0.06) return `${k === "shoulder_l" ? "left" : "right"}-shoulder`;
  }

  // 4. Neck: between the clavicles and the chin.
  const clavTop = Math.max(B.clavicle_l.max[1], B.clavicle_r.max[1]);
  const neckC = center(B.spine_cervical);
  if (y > clavTop - 0.005 && Math.abs(dx) < 0.085) {
    const nx = (x - neckC[0]) * L.leftSign;
    const nz = (z - neckC[2]) * L.frontSign;
    if (Math.abs(nx) > Math.abs(nz) * 1.1) return nx > 0 ? "left-neck" : "right-neck";
    return nz >= 0 ? "front-neck" : "back-neck";
  }

  // 5. Arms: lateral to the rib cage above the hips.
  const torsoHalf = Math.max(Math.abs(B.ribs_l.max[0] - midX), Math.abs(B.ribs_l.min[0] - midX), Math.abs(B.ribs_r.max[0] - midX), Math.abs(B.ribs_r.min[0] - midX));
  const elbowY = L.joints[s === "left" ? "elbow_l" : "elbow_r"][1];
  const crotchY = B.pelvis.min[1];
  if (Math.abs(dx) > torsoHalf + 0.012 && y > crotchY + 0.05 && y < clavTop + 0.02) return `${s}-${y > elbowY ? "upper-arm" : "forearm"}`;

  // 6. Legs below the pelvis.
  if (y < crotchY + 0.015) {
    const kneeY = L.joints[s === "left" ? "knee_l" : "knee_r"][1];
    return `${s}-${y > kneeY ? "thigh" : "calf"}`;
  }

  // 7. Hips: lateral pelvis.
  const pelvisHalf = (B.pelvis.max[0] - B.pelvis.min[0]) / 2;
  if (y < B.pelvis.max[1] && Math.abs(dx) > pelvisHalf * 0.68) return `${s}-hip`;

  // 8. Trunk.
  const xiphoidY = B.sternum.min[1];
  const crestY = B.pelvis.max[1];
  if (front < 0) {
    if (y > xiphoidY) return "upper-back";
    if (y > B.spine_lumbar.max[1]) return "middle-back";
    return "lower-back";
  }
  if (y > xiphoidY) return Math.abs(dx) < 0.034 ? "center-chest" : `${s}-chest`;
  if (y > crestY - 0.01) {
    if (Math.abs(dx) > 0.075) return `${s}-abdomen`;
    return y > (xiphoidY + crestY) / 2 ? "upper-abdomen" : "lower-abdomen";
  }
  return Math.abs(dx) > 0.085 ? `${s}-hip` : "lower-abdomen";
}

function classifyHead(p: Vec3, L: Landmarks): string {
  const [x, y, z] = p;
  const skull = L.boxes.skull;
  const chinY = L.boxes.mandible.min[1];
  const H = skull.max[1] - chinY;
  const r = (y - chinY) / H; // 0 chin → 1 top of head
  const c = center(skull);
  const halfW = (skull.max[0] - skull.min[0]) / 2;
  const halfD = (skull.max[2] - skull.min[2]) / 2;
  const adx = Math.abs(x - c[0]) / halfW;
  const fr = ((z - c[2]) * L.frontSign) / halfD; // -1 back … +1 front

  if (fr < -0.2 && r > 0.25) return "back-of-head";
  if (adx > 0.8 && r > 0.32 && r < 0.62 && fr < 0.5) return "ears";
  if (r < 0.18) return "jaw";
  if (r > 0.7) return fr > -0.1 ? "forehead" : "back-of-head";
  if (adx > 0.55 && r >= 0.52) return (x - c[0]) * L.leftSign > 0 ? "left-temple" : "right-temple";
  if (r >= 0.5) return "eyes";
  if (r >= 0.33) return adx < 0.3 ? "nose" : "jaw";
  return adx < 0.38 ? "mouth" : "jaw";
}

/**
 * Default symptom region for each catalog structure (used for the muscle, skeleton
 * and organ layers). `null` means: classify by the clicked point instead.
 */
export function structureRegion(key: string): string | null {
  const side = key.endsWith("_l") ? "left" : key.endsWith("_r") ? "right" : null;
  const base = key.replace(/_(l|r)$/, "");
  const sided = (r: string) => (side ? `${side}-${r}` : null);
  const ORGANS: Record<string, string> = {
    brain: "brain",
    cerebellum: "brain",
    brainstem: "brain",
    pituitary: "brain",
    heart: "heart",
    coronary_arteries: "heart",
    lung: "lungs",
    bronchi: "lungs",
    pulmonary_vessels: "lungs",
    liver: "liver",
    gallbladder: "liver",
    stomach: "stomach",
    esophagus: "stomach",
    pancreas: "stomach",
    spleen: "stomach",
    kidney: "kidneys",
    adrenal: "kidneys",
    ureter: "kidneys",
    small_intestine: "intestines",
    colon: "intestines",
    appendix: "intestines",
    bladder: "lower-abdomen",
    uterus: "lower-abdomen",
    ovary: "lower-abdomen",
    fallopian_tubes: "lower-abdomen",
    vagina: "lower-abdomen",
    prostate: "lower-abdomen",
    reproductive: "lower-abdomen",
    eye: "eyes",
    tongue: "mouth",
    teeth: "mouth",
    salivary_glands: "jaw",
    pharynx: "front-neck",
    larynx: "front-neck",
    trachea: "front-neck",
    thymus: "center-chest",
    breast: sided("chest") ?? "center-chest",
    skull: "forehead",
    mandible: "jaw",
    spine_cervical: "back-neck",
    spine_thoracic: "middle-back",
    spine_lumbar: "lower-back",
    sternum: "center-chest",
    pelvis: "lower-abdomen",
    spinal_cord: "middle-back",
  };
  if (base in ORGANS) return ORGANS[base]!;
  const LIMB: Record<string, string> = {
    clavicle: "shoulder",
    scapula: "shoulder",
    deltoid: "shoulder",
    rotator_cuff: "shoulder",
    shoulder_muscles: "shoulder",
    humerus: "upper-arm",
    upper_arm_muscles: "upper-arm",
    forearm: "forearm",
    forearm_muscles: "forearm",
    hand: "hand",
    hand_muscles: "hand",
    femur: "thigh",
    quadriceps: "thigh",
    hamstrings: "thigh",
    adductors: "thigh",
    patella: "knee",
    lower_leg: "calf",
    calf: "calf",
    shin_muscles: "calf",
    foot: "foot",
    foot_muscles: "foot",
    gluteal: "hip",
    iliopsoas: "hip",
    ribs: "chest",
    chest_muscles: "chest",
    intercostals: "chest",
    neck_muscles: "neck",
    carotid: "neck",
  };
  if (base in LIMB && side) return sided(LIMB[base]!);
  // Spanning structures (trunk muscles, vessels, skin): classify by the clicked point.
  return null;
}
