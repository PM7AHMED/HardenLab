/**
 * The Jominy scene's timeline: everything drawn at a time τ (seconds) is a pure function of τ, so playing,
 * jumping to a phase and prefers-reduced-motion (which jumps between key states) all use the same code.
 * Durations are schematic; the cooling front itself comes from src/lib/scene.ts (Figure 6.10 order).
 * Units are inches (scene units).
 */
import { FRONT_TAIL, frontAt, JOMINY_FIXTURE, type FrontSchedule } from '../../lib/scene';

export const PHASES = ['setup', 'place', 'quench', 'grind', 'indent', 'done'] as const;
export type Phase = (typeof PHASES)[number];

/** seconds per indentation step along the flat */
export const STEP = 0.42;
export const DUR = { setup: 2.4, place: 1.8, quench: 10, grind: 5.2 } as const;
/** the quench: the jet reaches the bar, then the front climbs over the rest of the phase */
export const JET_ON = 0.3;

/** where the hardness tester stands (the bar lies along +X from BENCH_X - L/2) */
export const BENCH_X = 9;
export const LIFT_Y = 7;

export interface Timeline {
  starts: Record<Phase, number>;
  total: number;
  steps: number;
}

export function timeline(steps: number): Timeline {
  const n = Math.max(1, steps);
  const d: Record<Phase, number> = { ...DUR, indent: n * STEP, done: 0.6 };
  const starts = {} as Record<Phase, number>;
  let acc = 0;
  for (const p of PHASES) {
    starts[p] = acc;
    acc += d[p];
  }
  return { starts, total: acc, steps };
}

export function phaseAt(tl: Timeline, time: number): Phase {
  let cur: Phase = 'setup';
  for (const p of PHASES) if (time >= tl.starts[p] - 1e-9) cur = p;
  return cur;
}

/** the state each phase shows when motion is reduced (and the scene jumps there) */
export function keyTime(tl: Timeline, p: Phase): number {
  const s = tl.starts;
  switch (p) {
    case 'setup':
      return s.setup + 1.6; // free jet at full height
    case 'place':
      return s.quench - 0.01; // hot bar in the fixture, jet still off
    case 'quench':
      return s.quench + JET_ON + (DUR.quench - JET_ON) * 0.42; // front part way up the bar
    case 'grind':
      return s.indent - 0.01; // both flats ground
    case 'indent':
    case 'done':
      return tl.total; // every reading taken
  }
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const k = clamp01(x);
  return k * k * (3 - 2 * k);
};
const seg = (local: number, a: number, b: number) => ease((local - a) / (b - a));

export interface Pose {
  phase: Phase;
  /** the bar is hidden while it is still in the furnace */
  barVisible: boolean;
  barPos: [number, number, number];
  /** rotation about world Z: 0 standing, -π/2 lying along +X */
  barTilt: number;
  /** rotation about the bar axis (the 180° roll between the two flats) */
  barRoll: number;
  /** morph influences: flat facing local +X (measured), flat facing local -X (rests on the anvil) */
  flatMeasured: number;
  flatRest: number;
  /** schematic quench time of src/lib/scene.ts (null before the quench) */
  quenchT: number | null;
  /** front position (1/16 in) during the quench, null otherwise */
  frontJ: number | null;
  /** jet: free column height above the orifice (in) and its opacity; splash opacity on the bar end */
  jetHeight: number;
  jetOpacity: number;
  splash: number;
  /** dimension lines and their labels (set-up phases only) */
  dims: number;
  /** the free-jet dimension (set-up phase) */
  freeJetDim: number;
  /** grinding wheel: x along the bar (in, from its quenched end) and how far it is lowered (0..1) */
  wheelX: number;
  wheelDown: number;
  /** tester head: position along the bar (in) and lift of the indenter tip above the flat (in) */
  headX: number;
  headLift: number;
  /** readings taken so far */
  revealed: number;
  /** true once the camera should look at the hardness tester */
  bench: boolean;
}

export function poseAt(tl: Timeline, time: number, readingsIn: readonly number[], schedule: FrontSchedule): Pose {
  const L = JOMINY_FIXTURE.barLengthIn;
  const gap = JOMINY_FIXTURE.orificeGapIn;
  const s = tl.starts;
  const phase = phaseAt(tl, time);
  const p: Pose = {
    phase,
    barVisible: phase !== 'setup',
    barPos: [0, 0, 0],
    barTilt: 0,
    barRoll: 0,
    flatMeasured: 0,
    flatRest: 0,
    quenchT: null,
    frontJ: null,
    jetHeight: 0,
    jetOpacity: 0,
    splash: 0,
    dims: 0,
    freeJetDim: 0,
    wheelX: -0.8,
    wheelDown: 0,
    headX: -0.35,
    headLift: 0.45,
    revealed: 0,
    bench: false,
  };

  if (phase === 'setup') {
    const k = time - s.setup;
    p.jetHeight = JOMINY_FIXTURE.freeJetIn * seg(k, 0.1, 1.2);
    p.jetOpacity = 1 - seg(k, 2.0, 2.4);
    p.dims = 1;
    p.freeJetDim = seg(k, 0.9, 1.3) * (1 - seg(k, 2.0, 2.4));
    p.barPos = [0, LIFT_Y, 0];
    return p;
  }
  if (phase === 'place') {
    const k = time - s.place;
    p.barPos = [0, LIFT_Y * (1 - seg(k, 0, 1.2)), 0];
    p.dims = 1;
    p.quenchT = 0;
    return p;
  }
  if (phase === 'quench') {
    const k = time - s.quench;
    p.jetHeight = gap * seg(k, 0, JET_ON);
    p.jetOpacity = 1;
    p.splash = seg(k, JET_ON * 0.6, JET_ON + 0.3);
    p.dims = 1 - seg(k, 0, 0.6);
    p.quenchT = Math.max(0, k - JET_ON) / (DUR.quench - JET_ON) * (1 + FRONT_TAIL);
    p.frontJ = p.quenchT <= 1 ? frontAt(schedule, p.quenchT) : null;
    return p;
  }

  // after the quench: the bar is cold (no glow)
  p.quenchT = 1 + FRONT_TAIL;
  if (phase === 'grind') {
    const k = time - s.grind;
    p.jetHeight = gap;
    p.jetOpacity = 1 - seg(k, 0, 0.3);
    p.splash = p.jetOpacity;
    const lift = seg(k, 0.3, 1.0);
    const move = seg(k, 1.0, 2.2);
    const hx = BENCH_X - L / 2;
    p.barPos = [hx * move, LIFT_Y * 0.55 * lift * (1 - move) + Math.sin(Math.PI * move) * 1.2, 0];
    p.barTilt = -Math.PI / 2 * move;
    p.bench = k >= 1.0;
    // grind the upper flat (local -X faces up after the tilt), roll half a turn, grind the other
    p.flatRest = seg(k, 2.3, 3.0);
    p.barRoll = Math.PI * seg(k, 3.0, 3.8);
    p.flatMeasured = seg(k, 3.9, 4.6);
    const pass1 = clamp01((k - 2.3) / 0.7);
    const pass2 = clamp01((k - 3.9) / 0.7);
    if (k >= 2.1 && k < 3.15) {
      p.wheelX = -0.3 + (L + 0.6) * pass1;
      p.wheelDown = seg(k, 2.1, 2.3) * (1 - seg(k, 3.0, 3.15));
    } else if (k >= 3.7 && k < 4.9) {
      p.wheelX = -0.3 + (L + 0.6) * pass2;
      p.wheelDown = seg(k, 3.7, 3.9) * (1 - seg(k, 4.6, 4.8));
    }
    return p;
  }

  // indent and done: the bar lies on the anvil, both flats ground
  p.barPos = [BENCH_X - L / 2, 0, 0];
  p.barTilt = -Math.PI / 2;
  p.barRoll = Math.PI;
  p.flatMeasured = 1;
  p.flatRest = 1;
  p.bench = true;
  const k = phase === 'done' ? Infinity : time - s.indent;
  const n = readingsIn.length;
  if (n === 0) return p;
  const step = Math.min(n - 1, Math.floor(k / STEP));
  const local = k - step * STEP;
  const prevX = step === 0 ? -0.35 : readingsIn[step - 1]!;
  const x = readingsIn[step]!;
  if (!Number.isFinite(k)) {
    p.headX = readingsIn[n - 1]!;
    p.headLift = 0.45;
    p.revealed = n;
    return p;
  }
  p.headX = prevX + (x - prevX) * seg(local, 0, 0.15);
  p.headLift = 0.45 * (1 - seg(local, 0.15, 0.27)) + 0.45 * seg(local, 0.27, 0.42);
  p.revealed = step + (local >= 0.27 ? 1 : 0);
  if (k >= n * STEP) {
    p.headLift = 0.45;
    p.revealed = n;
  }
  return p;
}
