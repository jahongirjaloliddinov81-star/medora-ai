/**
 * Original, stylised body built from simple primitives (no third-party model).
 * Shared by the 3D scene and the 2D SVG fallback so both stay perfectly aligned
 * with the region hit areas in `config/body-regions.ts`.
 * Units: metres, y up, figure faces +z, person's LEFT = +x.
 */

export type Vec3 = [number, number, number];

export interface Segment {
  kind: "segment";
  a: Vec3;
  b: Vec3;
  rTop: number;
  rBottom: number;
}

export interface Blob {
  kind: "blob";
  c: Vec3;
  r: Vec3;
}

export type BodyPart = Segment | Blob;

/** Torso lathe profile: [radius, y]. Cross-section is scaled in z by TORSO_DEPTH. */
export const TORSO_PROFILE: [number, number][] = [
  [0.0, 0.83],
  [0.135, 0.835],
  [0.162, 0.88],
  [0.166, 0.93],
  [0.15, 0.99],
  [0.136, 1.05],
  [0.142, 1.13],
  [0.16, 1.23],
  [0.172, 1.32],
  [0.172, 1.38],
  [0.158, 1.42],
  [0.1, 1.45],
  [0.05, 1.47],
  [0.0, 1.475],
];
export const TORSO_DEPTH = 0.62;

const mirror = (parts: BodyPart[]): BodyPart[] =>
  parts.flatMap((p): BodyPart[] =>
    p.kind === "segment"
      ? [p, { ...p, a: [-p.a[0], p.a[1], p.a[2]] as Vec3, b: [-p.b[0], p.b[1], p.b[2]] as Vec3 }]
      : [p, { ...p, c: [-p.c[0], p.c[1], p.c[2]] as Vec3 }],
  );

export const HEAD: Blob = { kind: "blob", c: [0, 1.632, 0.004], r: [0.094, 0.114, 0.104] };
export const NECK: Segment = { kind: "segment", a: [0, 1.555, 0], b: [0, 1.44, 0], rTop: 0.043, rBottom: 0.05 };

export const LIMBS: BodyPart[] = mirror([
  { kind: "blob", c: [0.188, 1.398, 0], r: [0.058, 0.05, 0.06] }, // shoulder
  { kind: "segment", a: [0.212, 1.385, 0], b: [0.268, 1.1, 0], rTop: 0.043, rBottom: 0.035 }, // upper arm
  { kind: "blob", c: [0.272, 1.09, 0], r: [0.035, 0.035, 0.035] }, // elbow
  { kind: "segment", a: [0.275, 1.085, 0], b: [0.308, 0.86, 0], rTop: 0.034, rBottom: 0.026 }, // forearm
  { kind: "blob", c: [0.309, 0.855, 0], r: [0.027, 0.026, 0.027] }, // wrist
  { kind: "blob", c: [0.317, 0.775, 0.004], r: [0.03, 0.062, 0.018] }, // hand
  { kind: "segment", a: [0.098, 0.87, 0], b: [0.094, 0.5, 0], rTop: 0.074, rBottom: 0.05 }, // thigh
  { kind: "blob", c: [0.094, 0.49, 0.006], r: [0.05, 0.045, 0.052] }, // knee
  { kind: "segment", a: [0.093, 0.48, 0], b: [0.088, 0.1, 0], rTop: 0.05, rBottom: 0.031 }, // calf
  { kind: "blob", c: [0.088, 0.098, 0], r: [0.032, 0.032, 0.034] }, // ankle
  { kind: "blob", c: [0.088, 0.036, 0.04], r: [0.04, 0.03, 0.088] }, // foot
]);

export const BODY_PARTS: BodyPart[] = [HEAD, NECK, ...LIMBS];

/** Simplified nervous-system paths for the hero visual (decorative). */
export const NERVE_PATHS: Vec3[][] = [
  [
    [0, 1.66, 0],
    [0, 1.56, -0.02],
    [0, 1.42, -0.05],
    [0, 1.2, -0.06],
    [0, 0.98, -0.05],
    [0, 0.86, -0.03],
  ],
  ...[1, -1].flatMap((s) => [
    [
      [0, 1.42, -0.05],
      [0.12 * s, 1.4, -0.02],
      [0.22 * s, 1.36, 0],
      [0.27 * s, 1.1, 0],
      [0.31 * s, 0.86, 0],
      [0.32 * s, 0.74, 0.01],
    ] as Vec3[],
    [
      [0, 0.88, -0.03],
      [0.08 * s, 0.84, -0.01],
      [0.096 * s, 0.6, 0],
      [0.093 * s, 0.48, 0.01],
      [0.09 * s, 0.25, 0],
      [0.088 * s, 0.06, 0.03],
    ] as Vec3[],
    [
      [0, 1.3, -0.06],
      [0.09 * s, 1.27, -0.04],
      [0.15 * s, 1.22, 0.02],
    ] as Vec3[],
    [
      [0, 1.12, -0.06],
      [0.09 * s, 1.1, -0.03],
      [0.13 * s, 1.04, 0.03],
    ] as Vec3[],
  ]),
];
