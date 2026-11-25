import { describe, expect, it } from 'vitest';
import { halfMartensiteHardness, jominyCoolingRates, jominyQuenchTime } from './lecture04';

describe('lecture 04 (secondary source)', () => {
  it('p.7: 50% martensite hardness, labelled as selected ASTM A255 values', () => {
    expect(halfMartensiteHardness.source).toMatchObject({ document: 'lecture04', printedPage: 7, pdfPage: 8 });
    expect(halfMartensiteHardness.labelInLecture).toBe('Selected ASTM A255 Values');
    expect(halfMartensiteHardness.rows.map((r) => [r.carbon, r.hrc])).toEqual([
      [0.2, 32],
      [0.3, 37],
      [0.4, 43],
      [0.5, 47],
      [0.6, 51],
    ]);
    expect(halfMartensiteHardness.provenance).toBe('lecture');
  });

  it('p.4: cooling rate table is kept for comparison only', () => {
    expect(jominyCoolingRates.comparisonOnly).toBe(true);
    expect(jominyCoolingRates.rows).toHaveLength(15);
    expect(jominyCoolingRates.rows[0]).toEqual({ sixteenths: 1, rateCPerS: 315 });
    expect(jominyCoolingRates.rows.at(-1)).toEqual({ sixteenths: 32, rateCPerS: 2.2 });
    const rates = jominyCoolingRates.rows.map((r) => r.rateCPerS);
    for (let k = 1; k < rates.length; k++) expect(rates[k]).toBeLessThan(rates[k - 1]!);
  });

  it('p.3 vs book p.114: both quench times are recorded', () => {
    expect(jominyQuenchTime.lecture.minutes).toBe(10);
    expect(jominyQuenchTime.lecture.source.printedPage).toBe(3);
    expect(jominyQuenchTime.book.minutes).toBe(20);
    expect(jominyQuenchTime.book.source.printedPage).toBe(114);
  });
});
