// Every Arabic string in the data files follows the Arabic text rules of CLAUDE.md.
import { describe, expect, it } from 'vitest';
import { checkArabicText } from '../lib/arabicText';
import { audit } from './audit';
import * as book from './book';
import * as lecture from './lecture/lecture04';

function collectArabic(value: unknown, path: string, out: [string, string][]): void {
  if (typeof value === 'string') {
    if (/[؀-ۿ]/.test(value)) out.push([path, value]);
    return;
  }
  if (Array.isArray(value)) value.forEach((v, i) => collectArabic(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) collectArabic(v, `${path}.${k}`, out);
}

const strings: [string, string][] = [];
collectArabic(book, 'book', strings);
collectArabic(lecture, 'lecture', strings);
collectArabic(audit, 'audit', strings);

describe('Arabic text rules in data files', () => {
  it('finds the Arabic strings', () => {
    expect(strings.length).toBeGreaterThan(80);
  });
  it.each(strings)('%s', (_path, text) => {
    expect(checkArabicText(text)).toEqual([]);
  });
});
