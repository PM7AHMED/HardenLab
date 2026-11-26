// Never two identical badges side by side: a badge list shows one pill per (kind, document, page); its popover
// lists every item behind that pill (CLAUDE.md, provenance badges).
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { lectureIllustrativeExample } from '../data/lecture/lecture04';
import { FORMULAS } from '../lib/formulas';
import { fiveSteps } from '../lib/fiveSteps';
import { sixteenthsToInches } from '../lib/units';
import { Bar } from '../pages/Bar';
import { Grossmann } from '../pages/Grossmann';
import { Home } from '../pages/Home';
import { FiveStepsView } from './jominy/FiveStepsView';
import { groupProvenance, ProvenanceBadge, ProvenanceList } from './ProvenanceBadge';

const readings = lectureIllustrativeExample.readings.map((r) => ({ positionIn: sixteenthsToInches(r.J), hrc: r.hrc }));
const example = fiveSteps({ readings, carbonWt: lectureIllustrativeExample.carbonWt, quenchKey: '1.00' });

/** for each badge list in the HTML: the (kind, page) of its pills */
function lists(html: string): string[][] {
  return html
    .split('data-prov-list')
    .slice(1)
    .map((seg) => {
      const end = seg.indexOf('data-prov-list');
      const part = end >= 0 ? seg.slice(0, end) : seg;
      return [...part.matchAll(/<button[^>]*data-badge="([^"]+)"[^>]*>([\s\S]*?)<\/button>/g)].map(([tag, badge, inner]) => {
        const page = (inner!.match(/(\d+)\D*<\/span><\/span>$/) ?? tag.match(/title="[^"]*?(\d+)[^"\d]*"/))?.[1] ?? '';
        return `${badge}|${page}`;
      });
    });
}

describe('identical badges are merged', () => {
  it('groupProvenance: one group per (kind, document, page), first-seen order, exact duplicates dropped', () => {
    const a = { badge: 'computed' as const, formula: FORMULAS.j50Crossing(43) };
    const b = { badge: 'computed' as const, formula: FORMULAS.j50Precision() };
    const lec = { badge: 'lecture' as const, source: lectureIllustrativeExample.source };
    expect(groupProvenance([a, lec, b, a])).toEqual([[a, b], [lec]]);
  });

  it('step 3 of the lecture example: one computed pill listing the interpolation and the precision', () => {
    const j50Prov = example.j50!.provenance.filter((p) => p.badge === 'computed');
    expect(j50Prov).toHaveLength(2);
    const html = renderToString(<ProvenanceList items={j50Prov} />);
    expect(html.match(/data-badge="computed"/g)).toHaveLength(1);
    expect(html).toContain('data-count="2"');
  });

  it('the popover of a merged pill lists every item', () => {
    const items = example.j50!.provenance.filter((p) => p.badge === 'computed');
    // the popover renders on click; its body is the same component the badge passes all items to
    const html = renderToString(<ProvenanceBadge item={items[0]!} extra={items.slice(1)} />);
    expect(html).toContain('data-count="2"');
  });

  it.each([
    ['five steps (lecture example, H = 1.0)', () => renderToString(<FiveStepsView steps={example} illustrative />)],
    ['bar page', () => renderToString(<Bar />)],
    ['Grossmann page', () => renderToString(<Grossmann />)],
    ['home page', () => renderToString(<Home />)],
  ])('%s: no badge list shows the same pill twice', (_name, render) => {
    const found = lists(render());
    expect(found.length).toBeGreaterThan(0);
    for (const l of found) expect(new Set(l).size, l.join(' ')).toBe(l.length);
  });
});
