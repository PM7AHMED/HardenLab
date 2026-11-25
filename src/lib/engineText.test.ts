// Every Arabic string the engine can produce follows the Arabic text rules of CLAUDE.md.
import { describe, expect, it } from 'vitest';
import { checkArabicText } from './arabicText';
import { barHardness } from './bar';
import { factor, idealDiameter, baseDI } from './composition';
import { dcFromDI, diFromDc } from './grossmann';
import { analyse, coolingRateAt, hardness50M, jominyChain } from './jominy';
import { selectSteels } from './select';

function collectArabic(value: unknown, out: Set<string>, seen = new Set<unknown>()): void {
  if (typeof value === 'string') {
    if (/[؀-ۿ]/.test(value)) out.add(value);
    return;
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  for (const v of Array.isArray(value) ? value : Object.values(value)) collectArabic(v, out, seen);
}

const falling = { carbon: 0.4, points: Array.from({ length: 32 }, (_, i) => [i + 1, 20 + 40 * Math.exp(-(i + 1) / 8)] as const) };
const outputs: unknown[] = [
  baseDI(0.95, 8), baseDI(0.5, 6), baseDI(0.2, 4), baseDI(0.5, 9), baseDI(0.03, 8), baseDI(NaN, 8),
  ...(['Mn', 'Si', 'Ni', 'Cr', 'Mo', 'S', 'P', 'B', 'Co', 'V'] as const).flatMap((e) => [factor(e, 0), factor(e, 0.55), factor(e, 1.2), factor(e, 5), factor(e, -1)]),
  idealDiameter({ C: 0.5, Mn: 0.55, Cr: 1.2, Ni: 2, V: 0.1 }, 6),
  dcFromDI(1, Infinity), dcFromDI(2, 0.35), dcFromDI(8, 0.35), dcFromDI(2, 0.01), diFromDc(-1, 1),
  hardness50M(0.1), hardness50M(0.4), hardness50M(0.7),
  analyse([{ position: 1, hrc: 75 }, { position: 2, hrc: 30 }, { position: 2, hrc: 35 }], 0.4),
  analyse([{ position: 1, hrc: 60 }, { position: 2, hrc: 59 }], 0.4),
  analyse([{ position: 1, hrc: 30 }, { position: 3, hrc: 29 }], 0.4),
  coolingRateAt(30), coolingRateAt(60),
  jominyChain([{ position: 1, hrc: 60 }, { position: 2, hrc: 59 }], 0.4, 1),
  barHardness(falling, 0.47, 'water'), barHardness(falling, 3.9, 'oil'), barHardness(falling, 9, 'water'),
  barHardness({ carbon: 0.4, points: [[5, 40], [6, 38]] }, 2, 'water'),
  selectSteels(2, 0.35), selectSteels(-1, 1),
];
const strings = new Set<string>();
collectArabic(outputs, strings);

describe('Arabic text produced by the engine', () => {
  it('collects the messages', () => {
    expect(strings.size).toBeGreaterThan(40);
  });
  it.each([...strings].map((s) => [s]))('%s', (text) => {
    expect(checkArabicText(text)).toEqual([]);
  });
});
