/**
 * Single source of truth for selectable body regions.
 * Used by the 3D explorer (ellipsoid hit areas), the SVG fallback (projected x/y)
 * and the accessible list. Coordinates: metres, y up, model faces +z,
 * the person's LEFT side is +x.
 */

export type RegionGroup = "head" | "neck" | "chest" | "abdomen" | "back" | "arms" | "legs" | "internal";
export type RegionView = "front" | "back" | "both";
export type RegionLayer = "external" | "internal";

export interface Ellipsoid {
  c: [number, number, number];
  r: [number, number, number];
}

export interface BodyRegion {
  id: string;
  group: RegionGroup;
  view: RegionView;
  layer: RegionLayer;
  shapes: Ellipsoid[];
}

const e = (c: [number, number, number], r: [number, number, number]): Ellipsoid => ({ c, r });

/** Creates the left (+x) and right (−x) variants of a region. */
function pair(base: string, group: RegionGroup, view: RegionView, shape: Ellipsoid): BodyRegion[] {
  const [x, y, z] = shape.c;
  return [
    { id: `left-${base}`, group, view, layer: "external", shapes: [e([Math.abs(x), y, z], shape.r)] },
    { id: `right-${base}`, group, view, layer: "external", shapes: [e([-Math.abs(x), y, z], shape.r)] },
  ];
}

export const BODY_REGIONS: BodyRegion[] = [
  // HEAD
  { id: "forehead", group: "head", view: "front", layer: "external", shapes: [e([0, 1.695, 0.088], [0.07, 0.032, 0.035])] },
  ...pair("temple", "head", "both", e([0.094, 1.652, 0.035], [0.024, 0.032, 0.04])),
  { id: "eyes", group: "head", view: "front", layer: "external", shapes: [e([0, 1.638, 0.098], [0.062, 0.018, 0.022])] },
  { id: "ears", group: "head", view: "both", layer: "external", shapes: [e([0.112, 1.622, 0], [0.018, 0.034, 0.028]), e([-0.112, 1.622, 0], [0.018, 0.034, 0.028])] },
  { id: "nose", group: "head", view: "front", layer: "external", shapes: [e([0, 1.605, 0.112], [0.018, 0.028, 0.02])] },
  { id: "mouth", group: "head", view: "front", layer: "external", shapes: [e([0, 1.568, 0.098], [0.034, 0.014, 0.02])] },
  { id: "jaw", group: "head", view: "both", layer: "external", shapes: [e([0, 1.538, 0.06], [0.075, 0.024, 0.05])] },
  { id: "back-of-head", group: "head", view: "back", layer: "external", shapes: [e([0, 1.64, -0.095], [0.075, 0.06, 0.03])] },

  // NECK
  { id: "front-neck", group: "neck", view: "front", layer: "external", shapes: [e([0, 1.48, 0.042], [0.036, 0.038, 0.018])] },
  { id: "left-neck", group: "neck", view: "both", layer: "external", shapes: [e([0.046, 1.48, 0], [0.018, 0.038, 0.032])] },
  { id: "right-neck", group: "neck", view: "both", layer: "external", shapes: [e([-0.046, 1.48, 0], [0.018, 0.038, 0.032])] },
  { id: "back-neck", group: "neck", view: "back", layer: "external", shapes: [e([0, 1.48, -0.042], [0.036, 0.038, 0.018])] },

  // CHEST
  { id: "left-chest", group: "chest", view: "front", layer: "external", shapes: [e([0.098, 1.3, 0.1], [0.062, 0.075, 0.03])] },
  { id: "center-chest", group: "chest", view: "front", layer: "external", shapes: [e([0, 1.29, 0.112], [0.03, 0.085, 0.025])] },
  { id: "right-chest", group: "chest", view: "front", layer: "external", shapes: [e([-0.098, 1.3, 0.1], [0.062, 0.075, 0.03])] },

  // ABDOMEN
  { id: "upper-abdomen", group: "abdomen", view: "front", layer: "external", shapes: [e([0, 1.1, 0.1], [0.058, 0.045, 0.03])] },
  { id: "lower-abdomen", group: "abdomen", view: "front", layer: "external", shapes: [e([0, 0.965, 0.098], [0.058, 0.045, 0.03])] },
  { id: "left-abdomen", group: "abdomen", view: "front", layer: "external", shapes: [e([0.105, 1.03, 0.092], [0.045, 0.085, 0.03])] },
  { id: "right-abdomen", group: "abdomen", view: "front", layer: "external", shapes: [e([-0.105, 1.03, 0.092], [0.045, 0.085, 0.03])] },

  // BACK
  { id: "upper-back", group: "back", view: "back", layer: "external", shapes: [e([0, 1.31, -0.1], [0.13, 0.075, 0.03])] },
  { id: "middle-back", group: "back", view: "back", layer: "external", shapes: [e([0, 1.155, -0.096], [0.12, 0.06, 0.03])] },
  { id: "lower-back", group: "back", view: "back", layer: "external", shapes: [e([0, 1.0, -0.092], [0.12, 0.065, 0.03])] },
  ...pair("shoulder", "back", "both", e([0.2, 1.405, 0], [0.058, 0.048, 0.068])),

  // ARMS
  ...pair("upper-arm", "arms", "both", e([0.248, 1.25, 0], [0.046, 0.105, 0.046])),
  ...pair("elbow", "arms", "both", e([0.274, 1.09, 0], [0.042, 0.034, 0.042])),
  ...pair("forearm", "arms", "both", e([0.294, 0.965, 0], [0.039, 0.088, 0.039])),
  ...pair("wrist", "arms", "both", e([0.309, 0.85, 0], [0.033, 0.022, 0.033])),
  ...pair("hand", "arms", "both", e([0.318, 0.765, 0], [0.036, 0.062, 0.026])),

  // LEGS
  ...pair("hip", "legs", "both", e([0.122, 0.9, 0], [0.068, 0.05, 0.09])),
  ...pair("thigh", "legs", "both", e([0.1, 0.7, 0], [0.072, 0.15, 0.078])),
  ...pair("knee", "legs", "both", e([0.094, 0.49, 0], [0.056, 0.042, 0.058])),
  ...pair("calf", "legs", "both", e([0.09, 0.3, 0], [0.052, 0.14, 0.057])),
  ...pair("ankle", "legs", "both", e([0.088, 0.105, 0], [0.04, 0.026, 0.042])),
  ...pair("foot", "legs", "both", e([0.088, 0.035, 0.04], [0.046, 0.026, 0.085])),

  // INTERNAL (educational, simplified)
  { id: "brain", group: "internal", view: "both", layer: "internal", shapes: [e([0, 1.665, 0], [0.084, 0.066, 0.082])] },
  { id: "lungs", group: "internal", view: "both", layer: "internal", shapes: [e([0.078, 1.3, 0], [0.058, 0.1, 0.062]), e([-0.078, 1.3, 0], [0.058, 0.1, 0.062])] },
  { id: "heart", group: "internal", view: "both", layer: "internal", shapes: [e([0.025, 1.27, 0.035], [0.042, 0.052, 0.04])] },
  { id: "liver", group: "internal", view: "both", layer: "internal", shapes: [e([-0.065, 1.135, 0.02], [0.082, 0.045, 0.052])] },
  { id: "stomach", group: "internal", view: "both", layer: "internal", shapes: [e([0.058, 1.11, 0.03], [0.058, 0.04, 0.04])] },
  { id: "kidneys", group: "internal", view: "both", layer: "internal", shapes: [e([0.07, 1.04, -0.05], [0.025, 0.04, 0.025]), e([-0.07, 1.04, -0.05], [0.025, 0.04, 0.025])] },
  { id: "intestines", group: "internal", view: "both", layer: "internal", shapes: [e([0, 0.97, 0.03], [0.1, 0.062, 0.052])] },
];

export const REGION_GROUPS: RegionGroup[] = ["head", "neck", "chest", "abdomen", "back", "arms", "legs", "internal"];

const REGION_INDEX = new Map(BODY_REGIONS.map((r) => [r.id, r]));

export function getRegion(id: string): BodyRegion | undefined {
  return REGION_INDEX.get(id);
}

export function isKnownRegion(id: string): boolean {
  return REGION_INDEX.has(id);
}
