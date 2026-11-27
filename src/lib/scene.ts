/**
 * What the desktop 3D scenes (src/scenes) draw, computed here without three.js so it can be tested:
 *  - the Jominy fixture of Figure 6.7(a) to scale (book p.114, inches);
 *  - a schematic timeline for the cooling front, ordered by the cooling-rate scale of Figure 6.10 (p.116);
 *  - the hardness readings the indenter shows (the student's readings, or a book curve every 1/16 in);
 *  - the cut face of a quenched round bar, exactly as barHardness() and barSection.ts give it.
 * No new science: values come from the data files and the engine. The timing is schematic and labelled so.
 */
import { bookFacts, type BookFact } from '../data/book/bookFacts';
import { fig6_10a, fig6_10aCoolingRateScale } from '../data/book/fig6_10a';
import type { Provenance } from '../data/types';
import type { BarPosition, BarProfile, JominyCurve } from './bar';
import { radialSamples, sectionRing, type RadialSample, type SectionRing } from './barSection';
import { curveHardnessAt, drawnRangeIn, type FigureCurveInches } from './figureCurve';
import { FORMULAS } from './formulas';
import { lookupY } from './interp';
import type { ProvenanceItem } from './result';
import { inchesToSixteenths, sixteenthsToInches } from './units';

/* ------------------------------------------------------------------ */
/* the fixture of Figure 6.7(a), p.114                                */
/* ------------------------------------------------------------------ */

const setup = bookFacts.find((f) => f.id === 'jominy-setup')!;
const procedure = bookFacts.find((f) => f.id === 'jominy-procedure')!;
const valueOf = (f: BookFact, what: string): number => {
  const v = f.values.find((x) => x.what === what);
  if (!v) throw new Error(`book fact ${f.id} has no value '${what}'`);
  return v.value;
};

/** Dimensions in inches (the book's unit); every one is printed in the book's text (book-text). */
export const JOMINY_FIXTURE = {
  barDiameterIn: valueOf(setup, 'bar diameter'),
  barLengthIn: valueOf(setup, 'bar length'),
  orificeDiameterIn: valueOf(setup, 'orifice diameter'),
  /** from the orifice to the lower (quenched) end of the bar */
  orificeGapIn: valueOf(setup, 'orifice to bar end'),
  /** height the jet reaches with no bar in place */
  freeJetIn: valueOf(setup, 'free jet height'),
  flatDepthIn: valueOf(procedure, 'depth of the two ground flats'),
  flatAngleDeg: valueOf(procedure, 'angle between the two ground flats'),
  readingStepIn: valueOf(procedure, 'hardness reading interval'),
} as const;

export const fixtureProvenance: ProvenanceItem[] = [
  { badge: setup.provenance, source: setup.source },
  { badge: procedure.provenance, source: procedure.source },
];

/**
 * Steel stops glowing a visible dull red below about 525 °C. Neither source gives this value: it is a
 * teaching value for the drawing only (badge 'illustrative'), never presented as data.
 */
export const GLOW_LIMIT_C = 525;
export const GLOW_LIMIT_BADGE: Provenance = 'illustrative';

/* ------------------------------------------------------------------ */
/* schematic cooling front, ordered by the Figure 6.10 top scale      */
/* ------------------------------------------------------------------ */

export interface FrontMark {
  /** Jominy position (1/16 in) of a label of the cooling-rate scale */
  J: number;
  rateCPerS: number;
  /** schematic time the front reaches J; 1 at the last label */
  t: number;
}

export interface FrontSchedule {
  marks: FrontMark[];
  /** the front reaches the last label at t = 1; the bar above it is beyond the scale */
  lastJ: number;
  provenance: ProvenanceItem[];
}

/** time to cross one segment where the rate falls log-linearly from ra to rb over dJ (speed = rate) */
const segmentTime = (dJ: number, ra: number, rb: number) => {
  const q = ra / rb;
  return Math.abs(q - 1) < 1e-12 ? dJ / ra : ((dJ / ra) * (q - 1)) / Math.log(q);
};

/**
 * Schematic timeline of the cooling front: its speed is proportional to the cooling rate at 700 °C of the
 * Figure 6.10 top scale (log-linear between labels, as coolingRateAt() reads it; before the first label, that
 * label's rate), so the front slows down exactly in the order of the scale. Not a real time: t = 1 when the
 * front reaches the last label.
 */
export function coolingFrontSchedule(): FrontSchedule {
  const scale = [...fig6_10aCoolingRateScale].sort((a, b) => a.J - b.J);
  const raw: number[] = [];
  let acc = 0;
  scale.forEach((m, i) => {
    const prev = scale[i - 1];
    acc += prev ? segmentTime(m.J - prev.J, prev.rateCPerS, m.rateCPerS) : m.J / m.rateCPerS;
    raw.push(acc);
  });
  return {
    marks: scale.map((m, i) => ({ J: m.J, rateCPerS: m.rateCPerS, t: raw[i]! / acc })),
    lastJ: scale[scale.length - 1]!.J,
    provenance: [
      { badge: 'computed', formula: FORMULAS.sceneCoolingFront() },
      { badge: 'book-figure', source: fig6_10a.source, uncertainty: { x: fig6_10a.uncertainty.x, y: 0, xUnit: '1/16 in', yUnit: '°C/s' } },
    ],
  };
}

/** Position of the front (1/16 in) at schematic time t (0 at the start of the quench, 1 at the last label). */
export function frontAt(schedule: FrontSchedule, t: number): number {
  if (!(t > 0)) return 0;
  if (t >= 1) return schedule.lastJ;
  const m = schedule.marks;
  if (t <= m[0]!.t) return (t / m[0]!.t) * m[0]!.J; // constant speed before the first label
  for (let i = 1; i < m.length; i++) {
    const a = m[i - 1]!;
    const b = m[i]!;
    if (t > b.t) continue;
    // invert t - ta = k (dJ / ra) (q^s - 1) / ln q, with k = (tb - ta) / segmentTime(dJ, ra, rb)
    const dJ = b.J - a.J;
    const q = a.rateCPerS / b.rateCPerS;
    const share = (t - a.t) / (b.t - a.t); // 0..1 of the segment's time
    const s = Math.abs(q - 1) < 1e-12 ? share : Math.log(1 + share * (q - 1)) / Math.log(q);
    return a.J + s * dJ;
  }
  return schedule.lastJ;
}

/** Share of the quench timeline after t = 1 in which the bar above the last label stops glowing. */
export const FRONT_TAIL = 0.15;

/**
 * Glow of the bar at position J (1/16 in) at schematic time t, 0 (no glow) to 1 (dull red):
 * the bar glows above the front, with a soft edge of `edgeJ`. Above the last label of the scale the
 * bar fades out uniformly after t = 1 (the scale gives no rate there).
 */
export function glowAt(schedule: FrontSchedule, J: number, t: number, edgeJ = 1): number {
  if (J > schedule.lastJ) return t <= 1 ? 1 : Math.max(0, 1 - (t - 1) / FRONT_TAIL);
  const front = frontAt(schedule, t);
  if (t >= 1 + FRONT_TAIL) return 0;
  const s = (J - front) / edgeJ;
  return Math.min(1, Math.max(0, s));
}

/* ------------------------------------------------------------------ */
/* readings the indenter shows                                        */
/* ------------------------------------------------------------------ */

export interface SceneReading {
  /** distance from the quenched end, inches */
  positionIn: number;
  /** the same position in sixteenths of an inch */
  J: number;
  hrc: number;
}

export interface SceneReadings {
  kind: 'student' | 'book';
  readings: SceneReading[];
  /** readings beyond the bar's length (never drawn) */
  offBar: number;
  provenance: ProvenanceItem[];
}

/** The student's readings, unchanged, in order from the quenched end (only those on the 4 in bar). */
export function readingsFromExperiment(readings: readonly { positionIn: number; hrc: number }[], badge: 'input' | 'illustrative' = 'input'): SceneReadings {
  const sorted = [...readings].sort((a, b) => a.positionIn - b.positionIn);
  const on = sorted.filter((r) => r.positionIn >= 0 && r.positionIn <= JOMINY_FIXTURE.barLengthIn + 1e-9);
  return {
    kind: 'student',
    readings: on.map((r) => ({ positionIn: r.positionIn, J: inchesToSixteenths(r.positionIn), hrc: r.hrc })),
    offBar: sorted.length - on.length,
    provenance: [{ badge }],
  };
}

/** A book curve read every 1/16 in (the book's reading interval) over its drawn range. */
export function readingsFromBookCurve(curve: FigureCurveInches): SceneReadings {
  const step = JOMINY_FIXTURE.readingStepIn;
  const [lo, hi] = drawnRangeIn(curve);
  const out: SceneReading[] = [];
  let provenance: ProvenanceItem[] = [];
  for (let k = 1; k * step <= Math.min(hi, JOMINY_FIXTURE.barLengthIn) + 1e-9; k++) {
    const x = sixteenthsToInches(k);
    if (x < lo - 1e-9) continue;
    const r = curveHardnessAt(curve, x);
    if (r.value == null) continue;
    provenance = r.provenance;
    out.push({ positionIn: x, J: k, hrc: r.value });
  }
  return { kind: 'book', readings: out, offBar: 0, provenance };
}

/**
 * Hardness the bar is coloured with at x (inches): linear between neighbouring readings, null outside the
 * first and last reading (no colour is drawn where nothing was measured).
 */
export function hardnessAlongBar(readings: readonly SceneReading[], xIn: number): number | null {
  if (readings.length === 0) return null;
  if (readings.length === 1) return Math.abs(readings[0]!.positionIn - xIn) < 1e-9 ? readings[0]!.hrc : null;
  return lookupY(
    readings.map((r) => [r.positionIn, r.hrc] as const),
    xIn,
  ).value;
}

export const barColourProvenance: ProvenanceItem[] = [{ badge: 'computed', formula: FORMULAS.sceneBarColour() }];

/* ------------------------------------------------------------------ */
/* the cut face of a quenched bar                                     */
/* ------------------------------------------------------------------ */

export interface SectionPoint {
  position: BarPosition;
  rFraction: number;
  hrc: number | null;
  /** equivalent Jominy position (1/16 in) read from Figure 6.10; null where the figure does not draw it */
  J: number | null;
}

/**
 * A radial band of the cut face with no hardness (drawn hatched, as the SVG cross-section does): the equivalent
 * Jominy position lies past the last reading, before the first one, or outside what Figure 6.10 draws.
 */
export interface UncoveredBand {
  /** radial range, fractions of R (0 = centre, 1 = surface) */
  from: number;
  to: number;
  reason: 'after-data' | 'before-data' | 'figure';
  /** the reading the band lies beyond (1/16 in), for 'after-data' and 'before-data' */
  J?: number;
}

export interface SectionScene {
  diameterIn: number;
  /** scene units are inches: the bar's radius */
  radiusIn: number;
  /** hardness from the centre (0) to the surface (1) */
  radial: RadialSample[];
  /** the 50% martensite ring, exactly the radius barHardness() found */
  ring: SectionRing;
  points: SectionPoint[];
  /** radii with no hardness, centre side and surface side */
  uncovered: UncoveredBand[];
}

/** Bands of the face barHardness() gives no hardness for, and why (from the points' J and the Jominy data). */
export function uncoveredBands(profile: BarProfile, jominy?: JominyCurve): UncoveredBand[] {
  const radial = radialSamples(profile);
  const covered = radial.filter((s) => s.hrc != null).map((s) => s.rFraction);
  const js = jominy?.points.map((p) => p[0]) ?? [];
  const jMin = js.length ? Math.min(...js) : null;
  const jMax = js.length ? Math.max(...js) : null;
  /**
   * Why a band has no hardness, from every position inside it: all of them past the last reading (their J, or the
   * bound Figure 6.10 gives when it does not draw them), all before the first reading, or else outside the figure.
   */
  const reasonOf = (pts: BarProfile['points']): Pick<UncoveredBand, 'reason' | 'J'> => {
    const past = (p: BarProfile['points'][number]) => jMax != null && ((p.J != null && p.J > jMax) || (p.J == null && p.JBound?.lower != null && p.JBound.lower >= jMax));
    const before = (p: BarProfile['points'][number]) => jMin != null && ((p.J != null && p.J < jMin) || (p.J == null && p.JBound?.upper != null && p.JBound.upper <= jMin));
    if (pts.length && pts.every(past)) return { reason: 'after-data', J: jMax! };
    if (pts.length && pts.every(before)) return { reason: 'before-data', J: jMin! };
    return { reason: 'figure' };
  };
  const byR = [...profile.points].sort((a, b) => b.rFraction - a.rFraction); // surface first
  if (covered.length === 0) return [{ from: 0, to: 1, ...reasonOf(byR) }];
  const rLo = Math.min(...covered);
  const rHi = Math.max(...covered);
  const out: UncoveredBand[] = [];
  if (rLo > 1e-9) out.push({ from: 0, to: rLo, ...reasonOf(byR.filter((p) => p.rFraction < rLo - 1e-9)) });
  if (rHi < 1 - 1e-9) out.push({ from: rHi, to: 1, ...reasonOf(byR.filter((p) => p.rFraction > rHi + 1e-9)) });
  return out;
}

export function sectionScene(profile: BarProfile, jominy?: JominyCurve): SectionScene {
  return {
    diameterIn: profile.diameterIn,
    radiusIn: profile.diameterIn / 2,
    radial: radialSamples(profile),
    ring: sectionRing(profile),
    points: profile.points.map((p) => ({ position: p.position, rFraction: p.rFraction, hrc: p.hardness, J: p.J })),
    uncovered: uncoveredBands(profile, jominy),
  };
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpOrTo = (a: number | null, b: number | null, k: number) => (a != null && b != null ? lerp(a, b, k) : k < 1 ? a ?? b : b);

/**
 * A state between two sections for the 0.6 s morph (k = 0 gives `a`, k = 1 gives `b`). Radii and hardness
 * values move linearly; a radius covered on one side only keeps that value until the end. Presentation only:
 * the end states are the engine's values.
 */
export function lerpSection(a: SectionScene, b: SectionScene, k: number): SectionScene {
  const kk = Math.min(1, Math.max(0, k));
  if (kk >= 1) return b;
  const radial = b.radial.map((s) => {
    const sa = a.radial.find((x) => Math.abs(x.rFraction - s.rFraction) < 1e-9);
    return { ...s, hrc: lerpOrTo(sa ? sa.hrc : null, s.hrc, kk) };
  });
  const rf = lerpOrTo(a.ring.rFraction, b.ring.rFraction, kk);
  const diameterIn = lerp(a.diameterIn, b.diameterIn, kk);
  return {
    diameterIn,
    radiusIn: diameterIn / 2,
    radial,
    ring: { rFraction: rf, rIn: rf == null ? null : rf * (diameterIn / 2), rMm: b.ring.rMm },
    points: b.points.map((p) => ({ ...p, hrc: lerpOrTo(a.points.find((x) => x.position === p.position)?.hrc ?? null, p.hrc, kk) })),
    // the hatch shows where the new section has no hardness
    uncovered: b.uncovered,
  };
}
