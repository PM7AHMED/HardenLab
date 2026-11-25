import { describe, expect, it } from 'vitest';
import { dcFromDI } from './grossmann';
import { selectSteels } from './select';

describe('steel selection from Table 6.2', () => {
  it('lists families whose Dc >= diameter, sorted by relative cost, with their carbon basis', () => {
    const r = selectSteels(2.0, 0.35);
    const list = r.value!;
    expect(list.length).toBeGreaterThan(0);
    for (let i = 1; i < list.length; i++) expect(list[i]!.relativeCost).toBeGreaterThanOrEqual(list[i - 1]!.relativeCost);
    for (const o of list) {
      expect(o.verdict).toBe('meets');
      expect(o.dc.value ?? o.dc.bound!.lower!).toBeGreaterThanOrEqual(2.0);
    }
    expect(list.map((o) => o.aisi)).not.toContain('10XX');
    expect(r.evaluated.find((o) => o.aisi === '43XX')!.carbonBasis).toBe(0.4);
    expect(r.evaluated.find((o) => o.aisi === '92XX')!.carbonBasis).toBe(0.55);
  });

  it('agrees with dcFromDI for every family', () => {
    const r = selectSteels(1.0, 1.0);
    for (const o of r.evaluated) {
      const dc = dcFromDI(o.averageDI, 1.0);
      if (dc.value != null) expect(o.verdict).toBe(dc.value >= 1.0 ? 'meets' : 'fails');
    }
  });

  it('ideal quench: Dc = DI, so the cheapest family with DI >= diameter comes first', () => {
    const r = selectSteels(3.5, Infinity);
    expect(r.value!.map((o) => o.aisi)).toEqual(['41XX', '61XX', '86XX', '87XX', '43XX']);
  });

  it('refuses an invalid H', () => {
    expect(selectSteels(2, 0.01).value).toBeNull();
  });
});
