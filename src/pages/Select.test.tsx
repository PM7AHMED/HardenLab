// Steel selection page (server render): the listed families are sorted by relative cost and all harden the part.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useSelectStore } from '../state/selectStore';
import { Select } from './Select';

const render = () => {
  Object.assign(useSelectStore.getInitialState(), useSelectStore.getState());
  return renderToString(<Select />);
};

/** [family, cost, verdict] of the ranked list, in page order */
const ranked = (html: string) => {
  const start = html.indexOf('data-selection');
  const end = html.indexOf('data-others');
  const list = html.slice(start, end > 0 ? end : undefined);
  return [...list.matchAll(/data-family="([^"]+)" data-cost="([^"]+)" data-verdict="([^"]+)"/g)].map((m) => [m[1]!, Number(m[2]), m[3]!] as const);
};

describe('steel selection page', () => {
  it.each([
    [2.0, '0.35'],
    [1.0, '1.00'],
    [3.5, '∞'],
    [1.5, '0.50'],
  ])('diameter %s in, H = %s: sorted by relative cost, all meeting', (d, h) => {
    useSelectStore.setState({ diameterIn: d, quenchKey: h });
    const rows = ranked(render());
    expect(rows.length).toBeGreaterThan(0);
    for (let i = 1; i < rows.length; i++) expect(rows[i]![1]).toBeGreaterThanOrEqual(rows[i - 1]![1]);
    for (const r of rows) expect(r[2]).toBe('meets');
  });
  it('a diameter no family reaches: the empty message', () => {
    useSelectStore.setState({ diameterIn: 20, quenchKey: '0.20' });
    expect(render()).toContain('data-selection-empty');
  });
});
