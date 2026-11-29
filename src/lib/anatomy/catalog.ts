import catalog from "@/config/anatomy-catalog.json";

/**
 * Structure catalog of the Open Anatomy 3D models (CC BY 4.0, see ANATOMY_ASSETS.md).
 * Mesh node names in the GLB files equal the catalog keys.
 */

export type AnatomySystem = "skin" | "skeleton" | "muscles" | "organs" | "vessels" | "nerves" | "joints";
export type AnatomySex = "male" | "female";

export interface AnatomyStructure {
  key: string;
  label: string;
  system: AnatomySystem;
  category: string;
  color: string;
  anchor?: [number, number, number];
  anchorFemale?: [number, number, number];
  sex?: AnatomySex;
}

export const ANATOMY_STRUCTURES = catalog as AnatomyStructure[];
export const ANATOMY_BY_KEY: Record<string, AnatomyStructure> = Object.fromEntries(ANATOMY_STRUCTURES.map((s) => [s.key, s]));

export const MODEL_URLS: Record<AnatomySex, string> = {
  male: "/models/anatomy/anatomy-male.glb",
  female: "/models/anatomy/anatomy-female.glb",
};

export const ANATOMY_ATTRIBUTION =
  "Anatomy: BodyParts3D © The Database Center for Life Science (CC BY 4.0); female organs: Human Reference Atlas 3D Reference Organs, HuBMAP (CC BY 4.0); female body: MakeHuman (CC0). Modified by open-anatomy-3d, CC BY 4.0.";
export const ANATOMY_ATTRIBUTION_URL = "https://github.com/MervinR07/open-anatomy-3d";

/** Base name for display when a structure key is missing from the catalog. */
export function structureLabel(key: string): string {
  return ANATOMY_BY_KEY[key]?.label ?? key.replace(/_/g, " ");
}

export function jointAnchor(key: string, sex: AnatomySex): [number, number, number] | undefined {
  const s = ANATOMY_BY_KEY[key];
  return sex === "female" ? (s?.anchorFemale ?? s?.anchor) : s?.anchor;
}

/** The anatomical views the model actually contains. */
export const ANATOMY_LAYERS = ["skin", "muscles", "skeleton", "organs"] as const;
export type AnatomyLayer = (typeof ANATOMY_LAYERS)[number];

/** Systems rendered (and pickable) in each view. */
export const LAYER_SYSTEMS: Record<AnatomyLayer, AnatomySystem[]> = {
  skin: ["skin"],
  muscles: ["muscles", "skeleton"],
  skeleton: ["skeleton"],
  organs: ["organs", "vessels", "nerves"],
};
