/**
 * Where everything of the bar-section scene stands (inches), with no three.js so it can be unit-tested:
 * the V-block stand scaled with the bar so the bar always rests in its notch, the slice lying in front, the
 * 1 in ruler at true size, the label spokes around the cut face, and a camera fitted to the bounding sphere of
 * all of it (with a near plane that never reaches the content).
 */
import type { BarPosition } from '../../lib/bar';

export type Vec3 = [number, number, number];

export const FOV_DEG = 32;

/* ---------------- one bar on its stand ---------------- */

/** V-block profile in units of the bar radius: 90° notch, the bar touches both faces */
export const VBLOCK = { halfWidth: 1.3, height: 1.3, notchDepth: 0.75 } as const;
/** axis height above the floor in units of R: notch apex + R·√2 (a circle in a 90° V) */
export const AXIS_Y_PER_R = VBLOCK.height - VBLOCK.notchDepth + Math.SQRT2;

export interface CaseGeom {
  R: number;
  /** bar length (schematic) */
  L: number;
  axisY: number;
  /** z of the two V-blocks and their depth along the bar */
  blockZ: [number, number];
  blockDepth: number;
  /** slice: thickness and resting position (relative to the bar's x), cut face up */
  sliceTh: number;
  sliceRest: Vec3;
  /** leaders end this far outside the face radius; labels start there */
  leader: number;
}

export function caseGeom(R: number): CaseGeom {
  const L = Math.max(1.5, 2.2 * R);
  const sliceTh = 0.12 * R + 0.06;
  return {
    R,
    L,
    axisY: AXIS_Y_PER_R * R,
    blockZ: [-0.25 * L, -0.75 * L],
    blockDepth: 0.35 * R + 0.15,
    sliceTh,
    sliceRest: [1.6 * R + 0.55, sliceTh / 2, 1.2 * R + 0.55],
    leader: 0.3 * R + 0.22,
  };
}

/* ---------------- label spokes around the cut face ---------------- */

export type SpokeId = BarPosition | 'ring';

/** each label has its own direction, so the labels sit around the face and never on it */
export const SPOKE_DEG: Record<SpokeId, number> = { ring: 45, r12: 135, r34: 210, centre: 270, surface: 330 };

export type Placement = 'above' | 'below' | 'start' | 'end';

export function placementOf(deg: number): Placement {
  const a = (deg * Math.PI) / 180;
  if (Math.cos(a) > 0.5) return 'end';
  if (Math.cos(a) < -0.5) return 'start';
  return Math.sin(a) > 0 ? 'above' : 'below';
}

/** a point of the face plane at radius r (in) along a spoke, relative to the bar's x and the axis height */
export const onFace = (g: CaseGeom, r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [r * Math.cos(a), g.axisY + r * Math.sin(a)];
};

/* ---------------- the whole scene ---------------- */

export interface SceneLayout {
  cases: { x: number; g: CaseGeom }[];
  /** left end of the 1 in ruler (true size) */
  ruler: Vec3;
}

/** Bars side by side when compared (the first on the start side, as the panels below), ruler in front on the left. */
export function sceneLayout(radii: readonly number[]): SceneLayout {
  const gs = radii.map(caseGeom);
  const Rm = Math.max(...radii, 0.14);
  // room between two bars: both faces with their leaders, the slice of the left bar and the labels
  const spacing = gs.length > 1 ? 4.8 * Rm + 5 : 0;
  const xs = gs.map((_, i) => (gs.length > 1 ? (i === 0 ? spacing / 2 : -spacing / 2) : 0));
  const left = gs.length ? Math.min(...gs.map((g, i) => xs[i]! - g.R - g.leader)) : 0;
  // the ruler lies in front, left of every bar and its labels, so it is never under a label of the left bar
  return { cases: gs.map((g, i) => ({ x: xs[i]!, g })), ruler: [left - 1.25, 0.03, Rm + 1.1] };
}

/** Corner points of everything drawn (bars, stands, slices, leaders, ruler). */
export function contentPoints(layout: SceneLayout): Vec3[] {
  const pts: Vec3[] = [];
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) pts.push([x, y, z]);
  };
  for (const { x, g } of layout.cases) {
    const outer = g.R + g.leader;
    box(x - outer, x + outer, g.axisY - outer, g.axisY + outer, -g.L, 0.02); // bar, face and leaders
    box(x - VBLOCK.halfWidth * g.R, x + VBLOCK.halfWidth * g.R, 0, VBLOCK.height * g.R, g.blockZ[1] - g.blockDepth / 2, g.blockZ[0] + g.blockDepth / 2);
    const [sx, , sz] = g.sliceRest;
    box(x + sx - g.R, x + sx + g.R, 0, g.sliceTh, sz - g.R, sz + g.R);
  }
  const [rx, ry, rz] = layout.ruler;
  box(rx, rx + 1, 0, ry + 0.15, rz - 0.1, rz + 0.1);
  return pts;
}

export function boundingSphere(pts: readonly Vec3[]): { c: Vec3; r: number } {
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k]!)));
  const hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k]!)));
  const c = [0, 1, 2].map((k) => (lo[k]! + hi[k]!) / 2) as Vec3;
  const r = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])));
  return { c, r };
}

/** the direction the camera looks from (front, right, above) */
export const VIEW_DIR: Vec3 = (() => {
  const v: Vec3 = [0.4, 0.36, 0.84];
  const n = Math.hypot(...v);
  return v.map((x) => x / n) as Vec3;
})();

export interface CameraFit {
  position: Vec3;
  target: Vec3;
  distance: number;
  near: number;
  far: number;
}

/**
 * A camera looking at the centre of the content's bounding sphere from VIEW_DIR: the closest distance at which every
 * corner of the content is in view (with a margin), and never closer than the sphere itself, so orbiting at that
 * distance cannot bring the camera into the content. The near plane stays in front of the sphere.
 */
export function fitCamera(sphere: { c: Vec3; r: number }, aspect: number, pts?: readonly Vec3[], margin = 1.07): CameraFit {
  const v = ((FOV_DEG / 2) * Math.PI) / 180;
  const h = Math.atan(Math.tan(v) * aspect);
  let distance = (sphere.r * margin) / Math.sin(Math.min(v, h)); // the whole sphere in view
  if (pts && pts.length) {
    const at = (d: number) => ({ position: sphere.c.map((c, k) => c + VIEW_DIR[k]! * d) as Vec3, target: sphere.c, near: 1e-6 });
    let lo = sphere.r * 0.2;
    let hi = distance;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (allInView(pts, at(mid), aspect)) hi = mid;
      else lo = mid;
    }
    distance = Math.min(distance, hi * margin);
  }
  distance = Math.max(distance, sphere.r * 1.04 + 0.08);
  return {
    position: sphere.c.map((c, k) => c + VIEW_DIR[k]! * distance) as Vec3,
    target: sphere.c,
    distance,
    near: nearFor(distance, sphere.r),
    far: distance + sphere.r + 200,
  };
}

/** near plane for a camera at `distance` from the centre of a sphere of radius r: small, never inside it */
export const nearFor = (distance: number, r: number): number => Math.min(2, Math.max(0.02, (distance - r) * 0.5));

/**
 * Every point in front of the near plane and inside the field of view, for a camera at `position` looking at
 * `target` (up = +Y). Used by the tests; the scene runs the same check with three's frustum in development.
 */
export function allInView(pts: readonly Vec3[], fit: Pick<CameraFit, 'position' | 'target' | 'near'>, aspect: number): boolean {
  const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a: Vec3): Vec3 => {
    const n = Math.hypot(...a);
    return [a[0] / n, a[1] / n, a[2] / n];
  };
  const f = norm(sub(fit.target, fit.position));
  const right = norm(cross(f, [0, 1, 0]));
  const up = cross(right, f);
  const tv = Math.tan(((FOV_DEG / 2) * Math.PI) / 180);
  const th = tv * aspect;
  return pts.every((p) => {
    const d = sub(p, fit.position);
    const z = dot(d, f);
    return z > fit.near && Math.abs(dot(d, right)) <= th * z + 1e-9 && Math.abs(dot(d, up)) <= tv * z + 1e-9;
  });
}
