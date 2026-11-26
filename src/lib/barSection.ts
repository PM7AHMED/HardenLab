/**
 * What the bar page draws from a barHardness() result: the radial hardness samples of the cross-section,
 * the 50% martensite ring and the verdict (through-hardened or not, hardened depth from the surface).
 * Pure functions of the engine result; no new science beyond the rule stated in FORMULAS.barVerdict.
 */
import { FORMULAS } from './formulas';
import type { BarProfile } from './bar';
import type { ProvenanceItem } from './result';
import { inchesToMm } from './units';

export interface RadialSample {
  rFraction: number;
  /** null where the figure or the Jominy data do not cover this radius */
  hrc: number | null;
  /** true at the four radii read from Fig 6.10; false between them (interpolated) */
  chart: boolean;
}

/** Hardness from the centre (0) to the surface (1), at the profile's radii (0, 1/40, ..., 1). */
export function radialSamples(profile: BarProfile): RadialSample[] {
  const byR = new Map<number, RadialSample>();
  for (const s of profile.profile) if (s.xIn >= 0) byR.set(s.rFraction, { rFraction: s.rFraction, hrc: s.hrc, chart: s.kind === 'chart' });
  return [...byR.values()].sort((a, b) => a.rFraction - b.rFraction);
}

export interface SectionRing {
  /** radius of the dashed 50% martensite circle; null when there is no ring to draw */
  rFraction: number | null;
  rIn: number | null;
  rMm: number | null;
}

/** The 50% martensite ring of the cross-section, exactly the crossing radius barHardness() found. */
export function sectionRing(profile: BarProfile): SectionRing {
  const r = profile.ring;
  if (r.rFraction == null || r.rIn == null || r.rFraction <= 0) return { rFraction: null, rIn: null, rMm: null };
  return { rFraction: r.rFraction, rIn: r.rIn, rMm: inchesToMm(r.rIn) };
}

export interface BarVerdict {
  /** centre at or above the 50% martensite hardness; null when the centre is not covered */
  through: boolean | null;
  /** hardened depth from the surface (in): the radius when through-hardened, 0 when the surface is below */
  depthIn: number | null;
  depthMm: number | null;
  /** false when the surface itself is not covered by the figure or the data, so the depth assumes it is hardened */
  surfaceCovered: boolean;
  provenance: ProvenanceItem[];
}

export function barVerdict(profile: BarProfile): BarVerdict {
  const R = profile.diameterIn / 2;
  const centre = profile.points.find((p) => p.position === 'centre')!;
  const surface = profile.points.find((p) => p.position === 'surface')!;
  const through = centre.atOrAbove50M;
  const ring = profile.ring;
  let depthIn: number | null = null;
  if (through === true) depthIn = R;
  else if (ring.status === 'not-hardened') depthIn = 0;
  else if (ring.rIn != null) depthIn = R - ring.rIn;
  return {
    through,
    depthIn,
    depthMm: depthIn == null ? null : inchesToMm(depthIn),
    surfaceCovered: surface.hardness != null,
    provenance: [{ badge: 'computed', formula: FORMULAS.barVerdict() }, ...profile.hardness50M.provenance],
  };
}
