// Every Arabic string the engine can produce follows the Arabic text rules of CLAUDE.md.
import { describe, expect, it } from 'vitest';
import { checkArabicText } from './arabicText';
import { engineOutputs } from './engineOutputs.fixture';

function collectArabic(value: unknown, out: Set<string>, seen = new Set<unknown>()): void {
  if (typeof value === 'string') {
    if (/[؀-ۿ]/.test(value)) out.add(value);
    return;
  }
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  for (const v of Array.isArray(value) ? value : Object.values(value)) collectArabic(v, out, seen);
}

const outputs = engineOutputs();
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
