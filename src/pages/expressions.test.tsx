// Comparisons and equations on the bar and Grossmann pages are each one LTR isolate (CLAUDE.md, Arabic
// text rules): the server-rendered text has no '<', '>', '≤', '≥' or '=' outside an isolate.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BarPanel, PositionsTable } from '../components/bar/BarPanel';
import { fig6_9a } from '../data/book/fig6_9a';
import { checkArabicText, LRI, PDI } from '../lib/arabicText';
import { barHardness, jominyCurveFromInches, type Medium } from '../lib/bar';
import { figureCurveInches } from '../lib/figureCurve';
import { Bar } from './Bar';
import { Grossmann } from './Grossmann';

/** visible text of server HTML: tags removed, entities decoded (attributes are not text) */
const text = (html: string) =>
  html
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&');

const comparisonIssues = (html: string) => checkArabicText(text(html)).filter((i) => i.rule === 'comparison-outside-isolate');

const c1045 = figureCurveInches(fig6_9a, '1045');
const jominy = jominyCurveFromInches(c1045.points, 0.45);

describe('expressions are single isolates', () => {
  it.each([
    ['water', 1.2],
    ['water', 2.5],
    ['oil', 0.9],
    ['oil', 2.0],
  ] as [Medium, number][])('verdict and positions of AISI 1045, %s, D = %s in', (medium, D) => {
    const r = barHardness(jominy, D, medium);
    const figProv = r.provenance.find((p) => p.badge === 'book-figure')!;
    const html = renderToString(
      <>
        <BarPanel title="bar" result={r} scale={1} />
        <PositionsTable profile={r.value!} figProv={figProv} caption="bar" />
      </>,
    );
    expect(comparisonIssues(html)).toEqual([]);
    // the verdict comparison is one isolate on one line
    const cmp = html.match(/<span data-comparison="true" class="num whitespace-nowrap[^"]*">([^<]*)<\/span>/)!;
    expect(cmp[1]!.startsWith(LRI) && cmp[1]!.endsWith(PDI)).toBe(true);
    expect(text(cmp[1]!).slice(1, -1)).toMatch(/^[\d.]+ HRC (<|≥) [\d.]+ HRC$/);
  });

  it('whole pages: bar and Grossmann', () => {
    expect(comparisonIssues(renderToString(<Bar />))).toEqual([]);
    expect(comparisonIssues(renderToString(<Grossmann />))).toEqual([]);
  });
});
