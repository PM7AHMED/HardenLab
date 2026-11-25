import { describe, expect, it } from 'vitest';
import { isBlockPaste, nextPositionIn, normaliseDigits, parseNumber, parsePastedReadings } from './readingsInput';
import { MM_PER_SIXTEENTH } from './units';

describe('number entry', () => {
  it('accepts Arabic-Indic and Persian digits, the Arabic decimal separator and a comma', () => {
    expect(parseNumber('٥٤')).toBe(54);
    expect(parseNumber('٥٤٫٥')).toBe(54.5);
    expect(parseNumber('۴۳,۲')).toBe(43.2);
    expect(parseNumber(' 61.5 ')).toBe(61.5);
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('5/16')).toBeNull();
    expect(normaliseDigits('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });
});

describe('reading positions', () => {
  it('next position: one step after the farthest reading, 1/16 in or 1/32 in', () => {
    expect(nextPositionIn([], false)).toBe(1 / 16);
    expect(nextPositionIn([], true)).toBe(1 / 32);
    expect(nextPositionIn([{ positionIn: 3 / 16 }, { positionIn: 1 / 16 }], false)).toBe(4 / 16);
    expect(nextPositionIn([{ positionIn: 3 / 32 }], true)).toBe(4 / 32);
  });
});

describe('paste from a spreadsheet', () => {
  it('one column: HRC only, positions continue from the next position', () => {
    const r = parsePastedReadings('HRC\n59\n٥٤\n50\n', 'sixteenths', 1 / 16, false);
    expect(r.readings).toEqual([
      { positionIn: 1 / 16, hrc: 59 },
      { positionIn: 2 / 16, hrc: 54 },
      { positionIn: 3 / 16, hrc: 50 },
    ]);
    expect(r.skipped).toBe(1);
  });
  it('two columns separated by tabs: position then HRC, in J or mm', () => {
    const j = parsePastedReadings('J\tHRC\n1\t59\n2\t54\r\n4\t46', 'sixteenths', 1 / 16, false);
    expect(j.readings.map((x) => x.positionIn * 16)).toEqual([1, 2, 4]);
    expect(j.readings.map((x) => x.hrc)).toEqual([59, 54, 46]);
    const mm = parsePastedReadings(`${MM_PER_SIXTEENTH}\t59\n${2 * MM_PER_SIXTEENTH}\t54`, 'mm', 0, false);
    expect(mm.readings[1]!.positionIn * 16).toBeCloseTo(2, 12);
  });
  it('detects a block paste', () => {
    expect(isBlockPaste('59')).toBe(false);
    expect(isBlockPaste('59\n54')).toBe(true);
    expect(isBlockPaste('1\t59')).toBe(true);
  });
});
