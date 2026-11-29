/**
 * Symptom regions used across MEDORA (assessment state, safety rules, i18n keys
 * `regions.<id>`). The 3D anatomy viewer maps clicks on the real anatomy model to
 * these ids via `lib/anatomy/region-classifier.ts`.
 */

export type RegionGroup = "head" | "neck" | "chest" | "abdomen" | "back" | "arms" | "legs" | "internal";
export type RegionView = "front" | "back" | "both";
export type RegionLayer = "external" | "internal";

export interface BodyRegion {
  id: string;
  group: RegionGroup;
  view: RegionView;
  layer: RegionLayer;
}

export const BODY_REGIONS: BodyRegion[] = [
  { id: "forehead", group: "head", view: "front", layer: "external" },
  { id: "eyes", group: "head", view: "front", layer: "external" },
  { id: "ears", group: "head", view: "both", layer: "external" },
  { id: "nose", group: "head", view: "front", layer: "external" },
  { id: "mouth", group: "head", view: "front", layer: "external" },
  { id: "jaw", group: "head", view: "both", layer: "external" },
  { id: "back-of-head", group: "head", view: "back", layer: "external" },
  { id: "left-temple", group: "head", view: "both", layer: "external" },
  { id: "right-temple", group: "head", view: "both", layer: "external" },
  { id: "front-neck", group: "neck", view: "front", layer: "external" },
  { id: "left-neck", group: "neck", view: "both", layer: "external" },
  { id: "right-neck", group: "neck", view: "both", layer: "external" },
  { id: "back-neck", group: "neck", view: "back", layer: "external" },
  { id: "left-chest", group: "chest", view: "front", layer: "external" },
  { id: "center-chest", group: "chest", view: "front", layer: "external" },
  { id: "right-chest", group: "chest", view: "front", layer: "external" },
  { id: "upper-abdomen", group: "abdomen", view: "front", layer: "external" },
  { id: "lower-abdomen", group: "abdomen", view: "front", layer: "external" },
  { id: "left-abdomen", group: "abdomen", view: "front", layer: "external" },
  { id: "right-abdomen", group: "abdomen", view: "front", layer: "external" },
  { id: "upper-back", group: "back", view: "back", layer: "external" },
  { id: "middle-back", group: "back", view: "back", layer: "external" },
  { id: "lower-back", group: "back", view: "back", layer: "external" },
  { id: "left-shoulder", group: "back", view: "both", layer: "external" },
  { id: "right-shoulder", group: "back", view: "both", layer: "external" },
  { id: "left-upper-arm", group: "arms", view: "both", layer: "external" },
  { id: "right-upper-arm", group: "arms", view: "both", layer: "external" },
  { id: "left-elbow", group: "arms", view: "both", layer: "external" },
  { id: "right-elbow", group: "arms", view: "both", layer: "external" },
  { id: "left-forearm", group: "arms", view: "both", layer: "external" },
  { id: "right-forearm", group: "arms", view: "both", layer: "external" },
  { id: "left-wrist", group: "arms", view: "both", layer: "external" },
  { id: "right-wrist", group: "arms", view: "both", layer: "external" },
  { id: "left-hand", group: "arms", view: "both", layer: "external" },
  { id: "right-hand", group: "arms", view: "both", layer: "external" },
  { id: "left-hip", group: "legs", view: "both", layer: "external" },
  { id: "right-hip", group: "legs", view: "both", layer: "external" },
  { id: "left-thigh", group: "legs", view: "both", layer: "external" },
  { id: "right-thigh", group: "legs", view: "both", layer: "external" },
  { id: "left-knee", group: "legs", view: "both", layer: "external" },
  { id: "right-knee", group: "legs", view: "both", layer: "external" },
  { id: "left-calf", group: "legs", view: "both", layer: "external" },
  { id: "right-calf", group: "legs", view: "both", layer: "external" },
  { id: "left-ankle", group: "legs", view: "both", layer: "external" },
  { id: "right-ankle", group: "legs", view: "both", layer: "external" },
  { id: "left-foot", group: "legs", view: "both", layer: "external" },
  { id: "right-foot", group: "legs", view: "both", layer: "external" },
  { id: "brain", group: "internal", view: "both", layer: "internal" },
  { id: "lungs", group: "internal", view: "both", layer: "internal" },
  { id: "heart", group: "internal", view: "both", layer: "internal" },
  { id: "liver", group: "internal", view: "both", layer: "internal" },
  { id: "stomach", group: "internal", view: "both", layer: "internal" },
  { id: "kidneys", group: "internal", view: "both", layer: "internal" },
  { id: "intestines", group: "internal", view: "both", layer: "internal" },
];

export const REGION_GROUPS: RegionGroup[] = ["head", "neck", "chest", "abdomen", "back", "arms", "legs", "internal"];

const REGION_INDEX = new Map(BODY_REGIONS.map((r) => [r.id, r]));

export function getRegion(id: string): BodyRegion | undefined {
  return REGION_INDEX.get(id);
}

export function isKnownRegion(id: string): boolean {
  return REGION_INDEX.has(id);
}
