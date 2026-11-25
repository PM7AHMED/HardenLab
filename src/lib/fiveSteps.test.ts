import { describe, expect, it } from 'vitest';
import { diFromJominy } from './jominy';
import { dcFromDI } from './grossmann';
import { coolingRateTicks, fiveSteps, quenchChoice, quenchChoices } from './fiveSteps';
import { sixteenthsToInches } from './units';

const R = (pairs: [number, number][]) => pairs.map(([J, hrc]) => ({ positionIn: sixteenthsToInches(J), hrc }));
/** the phase 2 hand example: 46 -> 40 HRC crosses 43 HRC (0.40% C) halfway between J = 4 and J = 6 */
const example =R([[1, 59], [2, 54], [3, 50], [4, 46], [6, 40], [8, 35]]);

describe('five steps of lecture 04 p.7', () => {
  it('runs the chain on the phase 2 example: J50 = 5.0, then DI (Fig 6.8) and Dc (Fig 6.6)', () => {
    const s = fiveSteps({ readings: example, carbonWt: 0.4, quenchKey: '0.35' });
    expect(s.status).toBe('ok');
    expect(s.readings.map((r) => r.J)).toEqual([1, 2, 3, 4, 6, 8]);
    expect(s.h50!.value).toBe(43);
    expect(s.j50!.value).toBe(5.0);
    expect(s.di!.value).toBeCloseTo(diFromJominy(5).value!, 12);
    expect(s.quench!.row.H).toBe(0.35);
    expect(s.quench!.provenance[0]!.source!.id).toBe('Table 6.1');
    expect(s.dc!.value).toBeCloseTo(dcFromDI(s.di!.value!, 0.35).value!, 12);
    expect(s.dc!.crossCheck.model).not.toBeNull();
    expect(s.comparison.map((m) => m.H)).toEqual([1, 0.35]);
    expect(s.comparison[0]!.dc.value!).toBeGreaterThan(s.comparison[1]!.dc.value!);
  });

  it('each step carries its sources', () => {
    const s = fiveSteps({ readings: example, carbonWt: 0.4, quenchKey: '1.00' });
    expect(s.h50!.provenance.map((p) => p.badge)).toEqual(['lecture']);
    expect(s.j50!.provenance[0]!.badge).toBe('computed');
    expect(s.di!.provenance[0]!.source!.id).toBe('Figure 6.8');
    expect(s.dc!.provenance.some((p) => p.source?.id === 'Figure 6.6')).toBe(true);
    expect(s.readings[1]!.rate.provenance.some((p) => p.source?.id === 'Figure 6.10(a)')).toBe(true);
  });

  it('waits for the readings, the carbon content and H', () => {
    expect(fiveSteps({ readings: [], carbonWt: 0.4, quenchKey: null }).status).toBe('no-readings');
    const noC = fiveSteps({ readings: example, carbonWt: null, quenchKey: null });
    expect(noC.status).toBe('no-carbon');
    expect(noC.j50).toBeNull();
    expect(fiveSteps({ readings: example, carbonWt: 0.95, quenchKey: null }).status).toBe('carbon-out-of-range');
    const noH = fiveSteps({ readings: example, carbonWt: 0.4, quenchKey: null });
    expect(noH.dc).toBeNull();
    expect(noH.j50!.value).toBe(5);
  });

  it('deep and shallow hardening keep J50 as a bound, never a number', () => {
    const deep = fiveSteps({ readings: R([[1, 60], [2, 59], [3, 58], [4, 57], [6, 56], [8, 55]]), carbonWt: 0.4, quenchKey: '0.35' });
    expect(deep.status).toBe('deep');
    expect(deep.j50!.value).toBeNull();
    expect(deep.j50!.bound).toEqual({ lower: 8 });
    expect(deep.di!.value).toBeNull();
    expect(deep.di!.bound!.lower).toBeGreaterThan(0);
    const shallow = fiveSteps({ readings: R([[1, 40], [2, 35], [3, 30], [4, 28], [6, 26], [8, 25]]), carbonWt: 0.4, quenchKey: '0.35' });
    expect(shallow.status).toBe('shallow');
    expect(shallow.j50!.value).toBeNull();
    expect(shallow.j50!.bound).toEqual({ upper: 1 });
  });

  it('puts validation warnings beside the reading they concern and removes nothing', () => {
    const s = fiveSteps({ readings: R([[1, 59], [2, 54], [3, 57], [4, 75], [6, 40]]), carbonWt: 0.4, quenchKey: null });
    expect(s.readings).toHaveLength(5);
    expect(s.readings[2]!.warnings.map((w) => w.code)).toEqual(['READING_RISE']);
    expect(s.readings[3]!.warnings.map((w) => w.code).sort()).toEqual(['HRC_OUT_OF_RANGE', 'READING_RISE']);
    expect(s.readings[0]!.warnings).toEqual([]);
    expect(s.generalWarnings.map((w) => w.code).sort()).toEqual(['FEW_READINGS', 'UNEVEN_SPACING']);
  });

  it('Table 6.1 choices: air quenches lie outside Fig 6.6, the ideal quench uses DI = Dc', () => {
    const c = quenchChoices();
    expect(c.map((x) => x.key)).toEqual(['0.02', '0.04', '0.20', '0.35', '0.50', '0.70', '1.00', '1.50', '2.00', '5.00', '∞']);
    expect(c.filter((x) => !x.inFigure).map((x) => x.key)).toEqual(['0.02', '0.04']);
    const ideal = fiveSteps({ readings: example, carbonWt: 0.4, quenchKey: '∞' });
    expect(ideal.dc!.value).toBe(ideal.di!.value);
    expect(quenchChoice('nope')).toBeNull();
  });

  it('top-axis marks of Fig 6.10 inside the drawn domain', () => {
    expect(coolingRateTicks(16).map((m) => m.rateCPerS)).toEqual([270, 170, 70, 30, 15, 9, 6]);
  });
});
