// Sources page (server render): every audit entry, every table and figure, and every method formula is shown.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { audit } from '../data/audit';
import { allFigures } from '../data/book';
import { METHOD_FORMULAS } from '../lib/method';
import { Sources } from './Sources';

const html = renderToString(<Sources />);

describe('sources page', () => {
  it('shows every audit entry once', () => {
    for (const e of audit) expect((html.match(new RegExp(`data-audit-id="${e.id}"`, 'g')) ?? []).length, e.id).toBe(1);
  });
  it('lists every table and digitized figure', () => {
    for (const id of ['table6_1', 'table6_2', 'table6_3', ...allFigures.map((f) => f.id)]) expect(html).toContain(`data-item="${id}"`);
  });
  it('shows the formulas and the book/lecture differences', () => {
    for (const f of METHOD_FORMULAS) expect(html).toContain(`data-formula="${f.id}"`);
    for (const d of ['quench-time', 'cooling-rate', 'boron']) expect(html).toContain(`data-diff="${d}"`);
  });
});
