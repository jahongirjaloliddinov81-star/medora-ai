import { describe, expect, it } from "vitest";
import { classifyPoint, deriveOrientation, structureRegion, type Box, type Landmarks } from "./region-classifier";
import { isKnownRegion } from "@/config/body-regions";

const box = (min: [number, number, number], max: [number, number, number]): Box => ({ min, max });

// Approximate landmarks of an adult model facing +z, left = +x, feet at y = 0 (metres).
const joints: Landmarks["joints"] = {
  shoulder_l: [0.167, 1.396, -0.02],
  shoulder_r: [-0.165, 1.394, -0.02],
  elbow_l: [0.21, 1.124, -0.03],
  elbow_r: [-0.21, 1.124, -0.03],
  wrist_l: [0.252, 0.891, 0.014],
  wrist_r: [-0.253, 0.891, 0.014],
  hip_l: [0.097, 0.894, -0.024],
  hip_r: [-0.095, 0.894, -0.024],
  knee_l: [0.077, 0.45, -0.025],
  knee_r: [-0.074, 0.45, -0.025],
  ankle_l: [0.088, 0.066, -0.037],
  ankle_r: [-0.087, 0.066, -0.037],
};
const sternum = box([-0.02, 1.2, 0.06], [0.02, 1.4, 0.09]);
const spine = box([-0.02, 1.1, -0.08], [0.02, 1.45, -0.04]);
const L: Landmarks = {
  boxes: {
    skull: box([-0.075, 1.53, -0.11], [0.075, 1.72, 0.09]),
    mandible: box([-0.05, 1.49, -0.02], [0.05, 1.56, 0.09]),
    spine_cervical: box([-0.02, 1.45, -0.06], [0.02, 1.55, -0.02]),
    spine_thoracic: spine,
    spine_lumbar: box([-0.025, 0.95, -0.07], [0.025, 1.1, -0.03]),
    sternum,
    ribs_l: box([0.0, 1.05, -0.09], [0.15, 1.42, 0.09]),
    ribs_r: box([-0.15, 1.05, -0.09], [0.0, 1.42, 0.09]),
    pelvis: box([-0.14, 0.82, -0.08], [0.14, 1.0, 0.08]),
    clavicle_l: box([0.0, 1.4, -0.02], [0.16, 1.44, 0.06]),
    clavicle_r: box([-0.16, 1.4, -0.02], [0.0, 1.44, 0.06]),
    hand_l: box([0.23, 0.7, -0.03], [0.29, 0.88, 0.05]),
    hand_r: box([-0.29, 0.7, -0.03], [-0.23, 0.88, 0.05]),
    foot_l: box([0.05, 0.0, -0.08], [0.13, 0.07, 0.15]),
    foot_r: box([-0.13, 0.0, -0.08], [-0.05, 0.07, 0.15]),
  },
  joints,
  ...deriveOrientation(joints, sternum, spine),
};

describe("anatomy region classifier", () => {
  it("derives orientation from the model", () => {
    expect(L.leftSign).toBe(1);
    expect(L.frontSign).toBe(1);
  });

  it.each([
    [[0.06, 1.3, 0.1], "left-chest"],
    [[-0.06, 1.3, 0.1], "right-chest"],
    [[0.0, 1.3, 0.1], "center-chest"],
    [[0.0, 1.14, 0.09], "upper-abdomen"],
    [[0.0, 1.03, 0.09], "lower-abdomen"],
    [[0.11, 1.08, 0.07], "left-abdomen"],
    [[0.0, 1.3, -0.11], "upper-back"],
    [[0.0, 1.13, -0.1], "middle-back"],
    [[0.0, 1.0, -0.1], "lower-back"],
    [[0.0, 1.47, 0.04], "front-neck"],
    [[0.0, 1.47, -0.06], "back-neck"],
    [[0.2, 1.42, 0.0], "left-shoulder"],
    [[0.2, 1.26, -0.02], "left-upper-arm"],
    [[-0.23, 1.0, 0.0], "right-forearm"],
    [[0.21, 1.12, -0.03], "left-elbow"],
    [[0.252, 0.89, 0.014], "left-wrist"],
    [[0.26, 0.78, 0.02], "left-hand"],
    [[0.09, 0.65, 0.06], "left-thigh"],
    [[-0.08, 0.45, 0.03], "right-knee"],
    [[-0.08, 0.25, 0.02], "right-calf"],
    [[0.09, 0.03, 0.1], "left-foot"],
    [[0.0, 1.68, 0.09], "forehead"],
    [[0.0, 1.62, -0.12], "back-of-head"],
    [[0.0, 1.5, 0.09], "jaw"],
  ] as const)("%j → %s", (p, region) => {
    expect(classifyPoint(p as unknown as [number, number, number], L)).toBe(region);
  });

  it("only returns region ids that exist in the region registry", () => {
    const samples: [number, number, number][] = [];
    for (let y = 0.02; y < 1.72; y += 0.04) for (let x = -0.28; x <= 0.28; x += 0.04) for (const z of [-0.1, 0.1]) samples.push([x, y, z]);
    for (const p of samples) {
      const r = classifyPoint(p, L);
      if (r) expect(isKnownRegion(r), `${r} at ${p}`).toBe(true);
    }
  });

  it("maps catalog structures to known regions", () => {
    for (const key of ["heart", "lung_l", "femur_r", "quadriceps_l", "deltoid_r", "kidney_l", "brain", "uterus", "breast_l", "neck_muscles_l"]) {
      const r = structureRegion(key);
      expect(r && isKnownRegion(r), key).toBe(true);
    }
    expect(structureRegion("abdominal_muscles")).toBeNull();
    expect(structureRegion("skin")).toBeNull();
  });
});
