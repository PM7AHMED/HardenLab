// The values the 3D scenes draw (src/lib/scene.ts): the fixture to scale, the schematic cooling front,
// the indenter's readings (equal to the experiment data) and the cut face (ring radius = barHardness()).
import { describe, expect, it } from 'vitest';
import { bookFacts } from '../data/book/bookFacts';
import { fig6_10aCoolingRateScale } from '../data/book/fig6_10a';
import { fig6_9a } from '../data/book/fig6_9a';
import { lectureExampleInput } from '../state/lectureExample';
import { barDiameterRange, barHardness, jominyCurveFromInches, type Medium } from './bar';
import { curveHardnessAt, figureCurveInches } from './figureCurve';
import {
  coolingFrontSchedule,
  frontAt,
  glowAt,
  hardnessAlongBar,
  JOMINY_FIXTURE,
  lerpSection,
  readingsFromBookCurve,
  readingsFromExperiment,
  sectionScene,
} from './scene';

describe('Jominy fixture of Figure 6.7(a)', () => {
  it('takes every dimension from the book text (p.114)', () => {
    expect(JOMINY_FIXTURE).toEqual({
      barDiameterIn: 1,
      barLengthIn: 4,
      orificeDiameterIn: 0.5,
      orificeGapIn: 0.5,
      freeJetIn: 2.5,
      flatDepthIn: 0.02,
      flatAngleDeg: 180,
      readingStepIn: 1 / 16,
    });
    for (const id of ['jominy-setup', 'jominy-procedure']) expect(bookFacts.find((f) => f.id === id)!.source.printedPage).toBe(114);
  });
});

describe('schematic cooling front', () => {
  const s = coolingFrontSchedule();
  it('one mark per label of the Figure 6.10 top scale, time 1 at the last', () => {
    expect(s.marks.map((m) => m.J)).toEqual([...fig6_10aCoolingRateScale].map((m) => m.J).sort((a, b) => a - b));
    expect(s.marks[s.marks.length - 1]!.t).toBe(1);
    for (let i = 1; i < s.marks.length; i++) expect(s.marks[i]!.t).toBeGreaterThan(s.marks[i - 1]!.t);
  });
  it('the front slows down in the order of the cooling-rate scale', () => {
    const pts = [{ J: 0, t: 0 }, ...s.marks];
    const speeds = pts.slice(1).map((m, i) => (m.J - pts[i]!.J) / (m.t - pts[i]!.t));
    for (let i = 1; i < speeds.length; i++) expect(speeds[i]!).toBeLessThan(speeds[i - 1]!);
  });
  it('front position: monotone, 0 at the start, the last label at t = 1', () => {
    expect(frontAt(s, 0)).toBe(0);
    expect(frontAt(s, 1)).toBe(s.lastJ);
    let prev = -1;
    for (let t = 0; t <= 1.0001; t += 0.01) {
      const J = frontAt(s, t);
      expect(J).toBeGreaterThanOrEqual(prev);
      prev = J;
    }
    for (const m of s.marks) expect(frontAt(s, m.t)).toBeCloseTo(m.J, 9);
  });
  it('the bar glows above the front only, and not at all after the quench', () => {
    expect(glowAt(s, 10, 0)).toBe(1);
    expect(glowAt(s, 2, 1)).toBe(0);
    expect(glowAt(s, 60, 1)).toBe(1); // above the scale: no rate given, still glowing at t = 1
    expect(glowAt(s, 60, 2)).toBe(0);
    const m = s.marks[3]!;
    expect(glowAt(s, m.J - 0.5, m.t)).toBe(0);
    expect(glowAt(s, m.J + 2, m.t)).toBe(1);
  });
  it('carries the computed formula and the figure badge', () => {
    expect(s.provenance.map((p) => p.badge)).toEqual(['computed', 'book-figure']);
  });
});

describe('readings the indenter shows', () => {
  const input = lectureExampleInput();
  it('student readings: exactly the experiment data, in order from the quenched end', () => {
    const shuffled = [...input.readings!].reverse();
    const r = readingsFromExperiment(shuffled);
    expect(r.readings.map(({ positionIn, hrc }) => ({ positionIn, hrc }))).toEqual(input.readings);
    expect(r.readings.map((x) => x.J)).toEqual(input.readings!.map((x) => x.positionIn * 16));
    expect(r.provenance).toEqual([{ badge: 'input' }]);
    expect(readingsFromExperiment(shuffled, 'illustrative').provenance).toEqual([{ badge: 'illustrative' }]);
  });
  it('readings beyond the 4 in bar are counted, not drawn', () => {
    const r = readingsFromExperiment([
      { positionIn: 1, hrc: 40 },
      { positionIn: 5, hrc: 20 },
    ]);
    expect(r.readings).toHaveLength(1);
    expect(r.offBar).toBe(1);
  });
  it('book curve: every 1/16 in over the drawn range, values read from the curve', () => {
    for (const c of fig6_9a.curves) {
      const curve = figureCurveInches(fig6_9a, c.key);
      const r = readingsFromBookCurve(curve);
      expect(r.kind).toBe('book');
      expect(r.readings.length).toBeGreaterThanOrEqual(12);
      for (let i = 1; i < r.readings.length; i++) expect(r.readings[i]!.J - r.readings[i - 1]!.J).toBe(1);
      for (const x of r.readings) expect(x.hrc).toBe(curveHardnessAt(curve, x.positionIn).value);
      expect(r.provenance[0]!.badge).toBe('book-figure');
    }
  });
  it('bar colour: the reading at each reading, linear between, none outside', () => {
    const r = readingsFromExperiment(input.readings!).readings;
    for (const x of r) expect(hardnessAlongBar(r, x.positionIn)).toBeCloseTo(x.hrc, 9);
    const [a, b] = [r[0]!, r[1]!];
    expect(hardnessAlongBar(r, (a.positionIn + b.positionIn) / 2)).toBeCloseTo((a.hrc + b.hrc) / 2, 9);
    expect(hardnessAlongBar(r, 0)).toBeNull();
    expect(hardnessAlongBar(r, r[r.length - 1]!.positionIn + 0.1)).toBeNull();
  });
});

describe('cut face of the bar scene', () => {
  const jominy = jominyCurveFromInches(figureCurveInches(fig6_9a, '4145').points, 0.45);
  it('the ring radius equals the one barHardness() found, for both media and many diameters', () => {
    let rings = 0;
    for (const m of ['water', 'oil'] as Medium[]) {
      const [lo, hi] = barDiameterRange(m);
      for (let i = 0; i <= 20; i++) {
        const D = lo + ((hi - lo) * i) / 20;
        for (const key of fig6_9a.curves.map((c) => c.key)) {
          const j = jominyCurveFromInches(figureCurveInches(fig6_9a, key).points, 0.45);
          const p = barHardness(j, D, m).value!;
          const s = sectionScene(p);
          expect(s.radiusIn).toBe(D / 2);
          if (p.ring.rIn != null && p.ring.rFraction! > 0) {
            rings++;
            expect(s.ring.rIn).toBe(p.ring.rIn);
            expect(s.ring.rFraction).toBe(p.ring.rFraction);
          } else expect(s.ring.rIn).toBeNull();
          expect(s.points.map((x) => x.hrc)).toEqual(p.points.map((x) => x.hardness));
        }
      }
    }
    expect(rings).toBeGreaterThan(10);
  });
  it('uncovered bands: past the last reading of the lecture example (J = 8), hatched from the centre', () => {
    const ex = lectureExampleInput();
    const curve = jominyCurveFromInches(ex.readings!.map((r) => [r.positionIn, r.hrc] as const), ex.carbonWt!);
    let seen = 0;
    for (const D of [0.5, 1, 2, 2.7, 3.3, 4]) {
      const p = barHardness(curve, D, 'oil').value!;
      const s = sectionScene(p, curve);
      expect(s.points.map((x) => x.J)).toEqual(p.points.map((x) => x.J));
      const centre = p.points.find((x) => x.position === 'centre')!;
      if (centre.hardness == null && centre.J != null && centre.J > 8) {
        seen++;
        const band = s.uncovered.find((b) => b.from === 0)!;
        expect(band).toMatchObject({ reason: 'after-data', J: 8 });
        // the band ends exactly where the coloured face starts
        const covered = s.radial.filter((x) => x.hrc != null).map((x) => x.rFraction);
        expect(band.to).toBe(covered.length ? Math.min(...covered) : 1);
      }
      for (const b of s.uncovered) {
        expect(b.from).toBeLessThan(b.to);
        for (const x of s.radial) if (x.rFraction > b.from + 1e-9 && x.rFraction < b.to - 1e-9) expect(x.hrc).toBeNull();
      }
    }
    expect(seen).toBeGreaterThan(0);
    // 4 in in oil: the surface at J = 13 and the inner positions beyond what Figure 6.10 draws (J > 18) are all
    // past the last reading, so the whole face is one band 'after J = 8'
    const p4 = barHardness(curve, 4, 'oil').value!;
    expect(sectionScene(p4, curve).uncovered).toEqual([{ from: 0, to: 1, reason: 'after-data', J: 8 }]);
  });
  it('no uncovered band where the curve covers every radius', () => {
    expect(sectionScene(barHardness(jominy, 1, 'oil').value!, jominy).uncovered).toEqual([]);
  });
  it('the morph starts at one section and ends exactly at the next', () => {
    const a = sectionScene(barHardness(jominy, 1, 'water').value!);
    const b = sectionScene(barHardness(jominy, 2.5, 'oil').value!);
    expect(lerpSection(a, b, 1)).toBe(b);
    const s0 = lerpSection(a, b, 0);
    expect(s0.radiusIn).toBe(a.radiusIn);
    expect(s0.ring.rFraction).toBe(a.ring.rFraction);
    expect(lerpSection(a, b, 0.5).diameterIn).toBeCloseTo(1.75, 9);
  });
});
