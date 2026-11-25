// Server rendering (SSR) of the result and the report: they render without data and with data, and the
// deep and shallow hardening cases render their explanations instead of a J50 number.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { t } from '../../i18n/ar';
import { fiveSteps } from '../../lib/fiveSteps';
import { sixteenthsToInches } from '../../lib/units';
import type { Experiment } from '../../state/experimentsStore';
import { FiveStepsView } from '../jominy/FiveStepsView';
import { ReportView } from './ReportView';

const R = (pairs: [number, number][]) => pairs.map(([J, hrc]) => ({ positionIn: sixteenthsToInches(J), hrc }));
const example = R([[1, 59], [2, 54], [3, 50], [4, 46], [6, 40], [8, 35]]);
const deep = R([[1, 60], [2, 59], [3, 58], [4, 57], [6, 56], [8, 55]]);
const shallow = R([[1, 40], [2, 35], [3, 30], [4, 28], [6, 26], [8, 25]]);

/** text content of the server HTML, without tags or bidi isolates */
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/[⁦⁩]/g, '')
    .replace(/\s+/g, ' ');
const plain = (s: string) => s.replace(/[⁦⁩]/g, '');

const experiment = (readings: Experiment['readings']): Experiment => ({
  kind: 'student',
  id: 'exp-1',
  name: 'Jominy 1',
  steel: 'AISI 4140',
  carbonWt: 0.4,
  grainSize: 7,
  scale: 'HRC',
  readings,
  notes: '',
  quenchKey: '0.35',
  student: 'طالب المختبر',
  testDate: '2026-11-20',
  discussion: '',
  createdAt: '2026-11-20T10:00:00.000Z',
});

describe('five-step result (SSR)', () => {
  it('shows J50 = 5 for the phase 2 example, with the book route and the comparison', () => {
    const html = renderToString(<FiveStepsView steps={fiveSteps({ readings: example, carbonWt: 0.4, quenchKey: '0.35' })} />);
    const s = text(html);
    expect(s).toContain('J50 = 5');
    expect(s).toContain(plain(t.jominy.steps.route));
    expect(s).toContain('H = 1');
    expect(s).toContain('H = 0.35');
    expect(html.match(/data-step="/g)).toHaveLength(6); // five numbered steps and the book route
    expect(s).not.toContain(plain(t.jominy.steps.deepTitle));
  });

  it('deep hardening: explained in words, no J50 number', () => {
    const s = text(renderToString(<FiveStepsView steps={fiveSteps({ readings: deep, carbonWt: 0.4, quenchKey: '0.35' })} />));
    expect(s).toContain(plain(t.jominy.steps.deepTitle));
    expect(s).toContain(plain(t.jominy.steps.deepBody).slice(0, 40));
    expect(s).toContain(`${t.jominy.steps.farther} J = 8`);
    expect(s).not.toMatch(/J50 = \d/);
  });

  it('shallow hardening: explained in words, no J50 number', () => {
    const s = text(renderToString(<FiveStepsView steps={fiveSteps({ readings: shallow, carbonWt: 0.4, quenchKey: '0.35' })} />));
    expect(s).toContain(plain(t.jominy.steps.shallowTitle));
    expect(s).toContain(plain(t.jominy.steps.shallowBody).slice(0, 40));
    expect(s).toContain(`${t.jominy.steps.closer} J = 1`);
    expect(s).not.toMatch(/J50 = \d/);
  });
});

describe('report (SSR)', () => {
  it('renders without data', () => {
    const html = renderToString(<ReportView experiment={null} steps={fiveSteps({ readings: [], carbonWt: null, quenchKey: null })} />);
    const s = text(html);
    expect(s).toContain(plain(t.report.title));
    expect(s).toContain(plain(t.report.none));
    expect(s).toContain(plain(t.report.noReadings));
    for (const title of [t.report.aimTitle, t.report.procedureTitle, t.report.discussionTitle, t.report.limitsTitle]) expect(s).toContain(plain(title));
    // the procedure note: lecture 10 min on the fixture, book about 20 min
    expect(s).toMatch(/10 دقائق/);
    expect(s).toMatch(/20 دقيقة/);
  });

  it('renders with data: readings, results, sources, an empty discussion the app never writes', () => {
    const e = experiment(example);
    const html = renderToString(<ReportView experiment={e} steps={fiveSteps(e)} />);
    const s = text(html);
    expect(s).toContain('طالب المختبر');
    expect(s).toContain('AISI 4140');
    expect(s).toContain('J50 = 5');
    expect(html.match(/class="report-row/g)).toHaveLength(6);
    // sources of the result: Table 6.1 (p.113), Fig 6.8 (p.114), Fig 6.6 (p.113), Fig 6.10 (p.116), lecture p.7
    for (const id of ['6.1', '6.8', '6.6', '6.10(a)']) expect(s).toContain(id);
    expect(s).toContain('PDF 129');
    // the discussion is left for the student: ruled lines, no text
    expect(html).toMatch(/data-discussion[^>]*><div class="report-lines/);
  });

  it('prints the discussion the student wrote, unchanged', () => {
    const e = { ...experiment(example), discussion: 'مناقشتي للنتائج' };
    expect(text(renderToString(<ReportView experiment={e} steps={fiveSteps(e)} />))).toContain('مناقشتي للنتائج');
  });
});
