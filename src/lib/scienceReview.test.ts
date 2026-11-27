// docs/science-review.md is generated from the data files; this test fails when the file is stale.
// Regenerate the document (PowerShell):  $env:WRITE_SCIENCE_REVIEW=1; npx vitest run src/lib/scienceReview.test.ts
import { describe, expect, it } from 'vitest';
import doc from '../../docs/science-review.md?raw';
import { ETCHED_CORE } from '../components/grossmann/EtchedSections';
import { audit } from '../data/audit';
import { bookFacts } from '../data/book';
import { DUR, JET_ON, STEP } from '../scenes/jominy/pose';
import { VBLOCK } from '../scenes/bar/layout';
import { FORMULAS } from './formulas';
import { scienceReviewMarkdown } from './scienceReview';

type Proc = { env: Record<string, string | undefined>; getBuiltinModule?: (m: string) => unknown };
const proc = (globalThis as { process?: Proc }).process;

describe('docs/science-review.md', () => {
  const md = scienceReviewMarkdown({ etchedCore: ETCHED_CORE, sceneDurations: DUR, sceneJetOn: JET_ON, sceneIndentStep: STEP, vblock: VBLOCK });

  it('lists every audit entry, every book fact and every formula of the catalogue', () => {
    for (const a of audit) expect(md).toContain(`| ${a.id} |`);
    for (const f of bookFacts) expect(md).toContain(`| ${f.id} |`);
    for (const id of Object.keys(FORMULAS)) expect(md).toContain(`| \`${id}\` |`);
  });

  it('is the current document (fails when the data changed and the file was not regenerated)', () => {
    if (proc?.env.WRITE_SCIENCE_REVIEW && proc.getBuiltinModule) {
      const fs = proc.getBuiltinModule('node:fs') as { writeFileSync(p: string, d: string): void };
      fs.writeFileSync('docs/science-review.md', md);
      return;
    }
    expect(doc.replace(/\r\n/g, '\n')).toBe(md);
  });
});
