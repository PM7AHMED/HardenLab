// Every UI string follows the Arabic text rules of CLAUDE.md.
import { describe, expect, it } from 'vitest';
import { checkArabicText } from '../lib/arabicText';
import { provenanceAr, t } from './ar';

function collect(value: unknown, path: string, out: [string, string][]): void {
  if (typeof value === 'string') out.push([path, value]);
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) collect(v, `${path}.${k}`, out);
}

const strings: [string, string][] = [];
collect(t, 't', strings);
collect(provenanceAr, 'provenanceAr', strings);

describe('UI strings', () => {
  it('finds the strings', () => expect(strings.length).toBeGreaterThan(50));
  it.each(strings)('%s', (_p, s) => expect(checkArabicText(s)).toEqual([]));
});
// formula wordings: src/i18n/formula.test.ts
