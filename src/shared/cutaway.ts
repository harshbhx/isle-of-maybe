// Cut-away (ADV-3.6): how far a tree, shrub or rock between the follow camera and the explorer
// shrinks toward the ground, 0 (full size) to 1 (fully cut). The 3D shader uses the same numbers.
// Units are tiles; `toCamera` is the unit vector on the ground from the explorer toward the camera.

/** Distances along the camera line (toward the camera is positive) and across it, in tiles. */
export const CUTAWAY = {
  /** Fades in from just behind the explorer to just in front of him. */
  alongIn: [-0.6, 0.4],
  /** Fades out between here and the point where the camera's line clears the treetops. */
  alongOut: [4.2, 6.2],
  /** Across the line: full cut inside the first number, none beyond the second. */
  across: [1.0, 2.3],
  /** The height factor a fully cut tree is scaled to (a bush, not a tree). */
  floor: 0.2,
} as const;

type Pt = { x: number; z: number };

/** GLSL's smoothstep, so this file and the shader agree. */
export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export const cutAway = (origin: Pt, focus: Pt, toCamera: Pt): number => {
  const dx = origin.x - focus.x;
  const dz = origin.z - focus.z;
  const along = dx * toCamera.x + dz * toCamera.z;
  const across = Math.abs(dx * toCamera.z - dz * toCamera.x);
  const inFront =
    smoothstep(CUTAWAY.alongIn[0], CUTAWAY.alongIn[1], along) *
    (1 - smoothstep(CUTAWAY.alongOut[0], CUTAWAY.alongOut[1], along));
  const inLine = 1 - smoothstep(CUTAWAY.across[0], CUTAWAY.across[1], across);
  return inFront * inLine;
};

/** The height factor for a cut amount: 1 at 0, `floor` at 1. */
export const cutScale = (amount: number): number =>
  1 + (CUTAWAY.floor - 1) * amount;
