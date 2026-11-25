// Report, do not fail: the agreement figures are written to docs/consistency.md.
// Regenerate the document (PowerShell):  $env:WRITE_CONSISTENCY=1; npx vitest run src/lib/consistency.test.ts
import { describe, expect, it } from 'vitest';
import doc from '../../docs/consistency.md?raw';
import { consistencyMarkdown, jominyVsGrossmann, roundTrip } from './consistency';

type Proc = { env: Record<string, string | undefined>; getBuiltinModule?: (m: string) => unknown };
const proc = (globalThis as { process?: Proc }).process;

describe('book consistency report (Fig 6.10a vs Fig 6.8 + Fig 6.6)', () => {
  const md = consistencyMarkdown();

  it('computes a row for every J from 4 to 16 (values are reported, not asserted)', () => {
    const rows = jominyVsGrossmann();
    expect(rows.map((r) => r.J)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
    for (const r of rows) {
      expect(r.centreDiameter).not.toBeNull();
      expect(r.DI).not.toBeNull();
    }
    expect(roundTrip(8)).toBeCloseTo(8, 9);
  });

  it('docs/consistency.md is the current report', () => {
    if (proc?.env.WRITE_CONSISTENCY && proc.getBuiltinModule) {
      const fs = proc.getBuiltinModule('node:fs') as { writeFileSync(p: string, d: string): void };
      fs.writeFileSync('docs/consistency.md', md);
      return;
    }
    expect(doc.replace(/\r\n/g, '\n')).toBe(md);
  });
});
