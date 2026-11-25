import { describe, expect, it } from 'vitest';
import { checkArabicText, LRI, PDI } from '../lib/arabicText';
import { allFigures, bookFacts, table6_1, table6_2, table6_3 } from '../data/book';
import { halfMartensiteHardness, jominyCoolingRates } from '../data/lecture/lecture04';
import {
  digits,
  formatDate,
  formatInchMm,
  formatJominy,
  formatNumber,
  formatPlusMinus,
  formatQuantity,
  NO_VALUE,
  sourceItemAr,
  sourcePagesAr,
} from './format';

const plain = (s: string) => s.replaceAll(LRI, '').replaceAll(PDI, '');

describe('format helper', () => {
  it('rounds for display and trims trailing zeros', () => {
    expect(digits(57.604)).toBe('57.6');
    expect(digits(57.6, { digits: 2, trim: false })).toBe('57.60');
    expect(digits(2)).toBe('2');
    expect(digits(0.125, { digits: 3 })).toBe('0.125');
  });
  it('never shows -0 and uses a true minus sign', () => {
    expect(digits(-0.0001)).toBe('0');
    expect(digits(-1.5)).toBe('−1.5');
    expect(digits(1.5, { sign: true })).toBe('+1.5');
  });
  it('shows absent values as a dash, infinity as a symbol', () => {
    expect(formatNumber(null)).toBe(NO_VALUE);
    expect(formatNumber(undefined)).toBe(NO_VALUE);
    expect(formatNumber(Number.NaN)).toBe(NO_VALUE);
    expect(formatQuantity(null, 'HRC')).toBe(NO_VALUE);
    expect(plain(formatNumber(Number.POSITIVE_INFINITY))).toBe('∞');
  });
  it('wraps every number in one LTR isolate', () => {
    const s = formatQuantity(57.6, 'HRC', { digits: 1 });
    expect(s).toBe(`${LRI}57.6 HRC${PDI}`);
    expect(formatNumber(12345.678)).toBe(`${LRI}12345.68${PDI}`); // no grouping
  });
  it('uses Western digits only', () => {
    for (const v of [0, 1.5, 123.456, -7]) expect(formatNumber(v)).not.toMatch(/[٠-٩۰-۹]/);
    expect(formatDate('2026-11-25T10:00:00Z')).not.toMatch(/[٠-٩۰-۹]/);
    expect(formatDate('2026-11-25T10:00:00Z')).toContain(`${LRI}2026${PDI}`);
    expect(formatDate('not a date')).toBe(NO_VALUE);
  });
  it('shows inch and mm together (1/16 in = 1.5875 mm)', () => {
    expect(plain(formatInchMm(1 / 16, 4, 4))).toBe('0.0625 in (1.5875 mm)');
    expect(plain(formatInchMm(1))).toBe('1 in (25.4 mm)');
    expect(plain(formatJominy(6 / 16))).toBe('J = 6');
    expect(formatInchMm(null)).toBe(NO_VALUE);
  });
  it('formats an uncertainty', () => {
    expect(plain(formatPlusMinus(-0.482, 'HRC', { digits: 2 }))).toBe('± 0.48 HRC');
  });
  it('passes the Arabic text rules when embedded in a sentence', () => {
    const sentence = `الصلادة ${formatQuantity(57.6, 'HRC')} عند ${formatInchMm(0.375)} من الطرف`;
    expect(checkArabicText(sentence)).toEqual([]);
  });
});

describe('source references', () => {
  const refs = [
    ...allFigures.map((f) => f.source),
    ...bookFacts.map((f) => f.source),
    table6_1.source,
    table6_2.source,
    table6_3.source,
    halfMartensiteHardness.source,
    jominyCoolingRates.source,
  ];
  it('turns English item names into Arabic words', () => {
    expect(plain(sourceItemAr('Figure 6.9(a)'))).toBe('الشكل 6.9(a)');
    expect(plain(sourceItemAr('Sections 6.4 and 6.4.3'))).toBe('القسم 6.4، 6.4.3');
    expect(plain(sourceItemAr('Introduction / Figure 6.2'))).toBe('مقدمة الفصل، الشكل 6.2');
  });
  it.each(refs.map((r) => [r.id, r] as const))('%s is clean Arabic text', (_id, r) => {
    expect(checkArabicText(sourceItemAr(r.id))).toEqual([]);
    expect(checkArabicText(sourcePagesAr(r))).toEqual([]);
  });
});
