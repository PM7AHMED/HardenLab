import { formatComparison } from '../i18n/format';
import { describe, expect, it } from 'vitest';
import { compareTableToCurve, largestDisagreement } from './agreement';
import { ar, checkArabicText, LRI, PDI } from './arabicText';
import { interpolateTable, interpolateX, interpolateY, maxTrendViolation } from './interp';
import { formatInchMm, inchesToMm, inchesToSixteenths, MM_PER_SIXTEENTH, mmToInches, sixteenthsToInches } from './units';

describe('units', () => {
  it('1/16 in = 1.5875 mm; inches are the internal unit', () => {
    expect(MM_PER_SIXTEENTH).toBe(1.5875);
    expect(sixteenthsToInches(5)).toBe(0.3125);
    expect(inchesToSixteenths(5 / 32)).toBe(2.5);
    expect(inchesToMm(1)).toBe(25.4);
    expect(mmToInches(25.4)).toBe(1);
    expect(formatInchMm(0.3125)).toBe('0.313 in (7.9 mm)');
  });
});

describe('interpolation', () => {
  const pts = [[0, 0], [1, 2], [2, 3]] as const;
  it('interpolates y and x and reports range limits', () => {
    expect(interpolateY(pts, 0.5)).toBe(1);
    expect(interpolateY(pts, 3)).toBeNull();
    expect(interpolateX(pts, 2.5)).toBe(1.5);
  });
  it('measures trend violations', () => {
    expect(maxTrendViolation(pts, 'increasing')).toBe(0);
    expect(maxTrendViolation([[0, 1], [1, 0.9], [2, 2]], 'increasing')).toBeCloseTo(0.1);
  });
  it('table interpolation stops at empty cells', () => {
    expect(interpolateTable([0.4, 0.45], [0.1976, 0.209], 0.43)).toBeCloseTo(0.20444, 5);
    expect(interpolateTable([0.9, 0.95], [0.296, null], 0.92)).toBeNull();
  });
  it('compares table cells to a curve', () => {
    const rows = compareTableToCurve([0.5, 1, 5], [1, 2.2, 9], pts);
    expect(rows).toHaveLength(2);
    expect(largestDisagreement(rows)!.x).toBe(1);
  });
});

describe('Arabic text rules', () => {
  it('ar() wraps numbers and Latin tokens in LTR isolates', () => {
    expect(ar('قيمة H = 5 للمحلول')).toBe(`قيمة ${LRI}H = 5${PDI} للمحلول`);
    expect(ar('نحو 0.45%، ثم')).toBe(`نحو ${LRI}0.45%${PDI}، ثم`);
    expect(ar('(H = 5) فيكون')).toBe(`(${LRI}H = 5${PDI}) فيكون`);
    expect(checkArabicText(ar('عند 700 °C في الأعلى'))).toEqual([]);
  });
  it('flags each rule', () => {
    const rules = (s: string) => checkArabicText(s).map((i) => i.rule);
    expect(rules('قيمة 5')).toContain('unisolated-ltr');
    expect(rules('قيمة ٥')).toContain('arabic-indic-digit');
    expect(rules(ar('الحديد و Mn'))).toContain('waw-before-ltr');
    expect(rules(ar('الحديد وMn'))).toContain('waw-before-ltr');
    expect(rules(ar('القيمة 5.'))).toContain('full-stop-after-ltr');
    expect(rules(ar('القيمة 5 تقريبًا.'))).toEqual([]);
    expect(rules(`${LRI}5`)).toContain('unbalanced-isolate');
  });
  it('comparison and equation operators only inside one isolate', () => {
    const rules = (s: string) => checkArabicText(s).map((i) => i.rule);
    // the reported bug: two isolated quantities with the operator between them
    expect(rules(`المركز ${LRI}35.1 HRC${PDI} < ${LRI}45 HRC${PDI}`)).toContain('comparison-outside-isolate');
    for (const op of ['<', '>', '<=', '>=', '≤', '≥', '='])
      expect(rules(`القيمة ${LRI}a${PDI} ${op} ${LRI}b${PDI}`), op).toContain('comparison-outside-isolate');
    expect(rules(`المركز ${LRI}35.1 HRC < 45 HRC${PDI}`)).toEqual([]);
    // ar() keeps a whole comparison in one isolate
    for (const op of ['<', '>', '<=', '>=', '≤', '≥', '='])
      expect(ar(`صلادة المركز 35.1 HRC ${op} 45 HRC تقريبًا`), op).toBe(`صلادة المركز ${LRI}35.1 HRC ${op} 45 HRC${PDI} تقريبًا`);
  });
  it('formatComparison is one isolated run', () => {
    const c = formatComparison(35.08, '<', 45, 'HRC', { digits: 1 });
    expect(c).toBe(`${LRI}35.1 HRC < 45 HRC${PDI}`);
    expect(checkArabicText(`صلادة المركز ${c}`)).toEqual([]);
  });
});
