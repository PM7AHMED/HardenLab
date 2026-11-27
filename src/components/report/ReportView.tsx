/**
 * The lab report of one Jominy experiment, print-ready on A4 in the light theme (also saved as PDF from
 * the browser's print dialog). Pure: everything comes from props, so it renders on the server in tests.
 * Sections: title, student, date; aim; material; procedure (paraphrased from the book, p.114, with the
 * lecture's different time on the fixture); readings; chart; results with every source; the student's
 * discussion (never written by the app); limitations.
 */
import type { ReactNode } from 'react';
import { bookFacts } from '../../data/book/bookFacts';
import { fig6_10a } from '../../data/book/fig6_10a';
import { fig6_6 } from '../../data/book/fig6_6';
import { fig6_8 } from '../../data/book/fig6_8';
import { fig6_9a } from '../../data/book/fig6_9a';
import { fig6_9b } from '../../data/book/fig6_9b';
import { halfMartensiteHardness, jominyQuenchTime, lectureIllustrativeExample } from '../../data/lecture/lecture04';
import type { DigitizedFigure, SourceRef } from '../../data/types';
import { t } from '../../i18n/ar';
import { formatDate, formatNumber, formatPlusMinus, formatQuantity, isolate, NO_VALUE, sourceDocumentAr, sourceItemAr, sourcePagesAr } from '../../i18n/format';
import { formulaAr } from '../../i18n/formula';
import { bandProvenance } from '../../lib/band';
import { coolingRateScaleProvenance, LECTURE_STEPS_SOURCE, readingStepProvenance, type FiveSteps } from '../../lib/fiveSteps';
import { figureProvenance } from '../../lib/figureCurve';
import type { ProvenanceItem } from '../../lib/result';
import { inchesToMm } from '../../lib/units';
import type { Experiment } from '../../state/experimentsStore';
import { FiveStepsView } from '../jominy/FiveStepsView';
import { JominyChart } from '../jominy/JominyChart';
import { ProvenanceList } from '../ProvenanceBadge';

const fact = (id: string) => bookFacts.find((f) => f.id === id)!;
const setup = fact('jominy-setup');
const procedure = fact('jominy-procedure');
const rc54 = fact('rc54-half-martensite-0.8C');

export const REPORT_CHART_WIDTH = 680;

function Section({ title, children, n }: { title: string; children: ReactNode; n: number }) {
  return (
    <section className="report-section mt-6 first:mt-0">
      <h2 className="mb-2 flex items-baseline gap-2 border-b border-hairline pb-1 text-base font-bold">
        <span className="num text-sm text-muted">{formatNumber(n, { digits: 0 })}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** every source and formula behind the displayed values, without repeats */
export function collectSources(items: readonly ProvenanceItem[]): { sources: SourceRef[]; formulas: string[] } {
  const seen = new Map<string, SourceRef>();
  const formulas = new Set<string>();
  for (const p of items) {
    if (p.source) seen.set(`${p.source.document}|${p.source.id}|${p.source.printedPage}`, p.source);
    if (p.formula) formulas.add(p.formula);
  }
  const sources = [...seen.values()].sort((a, b) => (a.document === b.document ? a.printedPage - b.printedPage : a.document === 'book' ? -1 : 1));
  return { sources, formulas: [...formulas] };
}

function stepsProvenance(steps: FiveSteps, overlays: boolean): ProvenanceItem[] {
  const out: ProvenanceItem[] = [{ badge: 'lecture', source: LECTURE_STEPS_SOURCE }, { badge: setup.provenance, source: setup.source }, ...readingStepProvenance];
  out.push({ badge: 'lecture', source: jominyQuenchTime.lecture.source });
  if (steps.readings.length) out.push(...coolingRateScaleProvenance, ...(steps.readings[0]?.rate.provenance ?? []));
  if (steps.h50) out.push(...steps.h50.provenance);
  if (steps.j50) out.push(...steps.j50.provenance);
  if (steps.di) out.push(...steps.di.provenance);
  if (steps.quench) out.push(...steps.quench.provenance);
  if (steps.dc) out.push(...steps.dc.provenance, steps.dc.crossCheck.provenance);
  for (const m of steps.comparison) out.push(...m.dc.provenance);
  if (overlays) out.push(figureProvenance(fig6_9a), ...bandProvenance);
  return out;
}

function FigureUncertainty({ fig }: { fig: DigitizedFigure }) {
  const u = fig.uncertainty;
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className="font-semibold">{sourceItemAr(fig.source.id)}</span>
      <span className="num">{formatPlusMinus(u.x, fig.x.unit, { digits: 2 })}</span>
      <span>{t.report.horizontal}،</span>
      <span className="num">{formatPlusMinus(u.y, fig.y.unit, { digits: 2 })}</span>
      <span>{t.report.vertical}</span>
      {u.xAbove20 !== undefined && (
        <span>
          ؛ {t.report.above20} <span className="num">{formatPlusMinus(u.xAbove20, fig.x.unit, { digits: 1 })}</span>
        </span>
      )}
      <ProvenanceList items={[figureProvenance(fig)]} />
    </li>
  );
}

export interface ReportViewProps {
  experiment: Experiment | null;
  steps: FiveSteps;
  showBookCurves?: boolean;
  showBand?: boolean;
  /** editing on screen; without it the report is read-only (print, tests) */
  onChange?: (patch: Partial<Pick<Experiment, 'student' | 'testDate' | 'discussion'>>) => void;
}

const line = 'min-w-0 flex-1 border-0 border-b border-dashed border-hairline bg-transparent px-1 py-0.5 text-ink outline-none focus:border-action';

export function ReportView({ experiment: e, steps, showBookCurves = false, showBand = false, onChange }: ReportViewProps) {
  const overlays = showBookCurves || showBand;
  const { sources, formulas } = collectSources(stepsProvenance(steps, overlays));
  const figures = [fig6_8, fig6_6, fig6_10a, ...(showBookCurves ? [fig6_9a] : []), ...(showBand ? [fig6_9b] : [])];
  let n = 0;

  return (
    <article className="report-sheet theme-light mx-auto w-full max-w-[210mm] rounded-2xl border border-hairline bg-surface p-6 text-[14px] leading-7 text-ink shadow-card sm:p-10">
      {/* title */}
      <header className="border-b-2 border-ink pb-3">
        <h1 className="text-2xl font-bold">{t.report.title}</h1>
        {e?.name && <p className="text-muted">{e.name}</p>}
        {e?.illustrative && (
          <p data-illustrative-report className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <ProvenanceList items={[{ badge: 'illustrative', source: lectureIllustrativeExample.source, noteAr: lectureIllustrativeExample.descriptionAr }]} />
            {t.jominy.example.banner}
          </p>
        )}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <label className="flex items-baseline gap-2">
            <span className="shrink-0 text-muted">{t.report.student}:</span>
            {onChange && e ? (
              <input className={line} defaultValue={e.student} onBlur={(ev) => ev.target.value !== e.student && onChange({ student: ev.target.value })} />
            ) : (
              <span className="min-w-0 flex-1 border-b border-dashed border-hairline">{e?.student || ' '}</span>
            )}
          </label>
          <label className="flex items-baseline gap-2">
            <span className="shrink-0 text-muted">{t.report.date}:</span>
            {onChange && e ? (
              <>
                <input
                  type="date"
                  dir="ltr"
                  className={`${line} num print:hidden`}
                  value={e.testDate}
                  onChange={(ev) => onChange({ testDate: ev.target.value })}
                />
                <span className="hidden print:inline">{e.testDate ? formatDate(e.testDate) : NO_VALUE}</span>
              </>
            ) : (
              <span className="min-w-0 flex-1 border-b border-dashed border-hairline">{e?.testDate ? formatDate(e.testDate) : NO_VALUE}</span>
            )}
          </label>
        </div>
      </header>

      {!e && <p className="mt-4 rounded-lg border border-dashed border-hairline p-3 text-muted print:hidden">{t.report.none}</p>}

      <div className="mt-5">
        <Section n={++n} title={t.report.aimTitle}>
          <p>{t.report.aim}</p>
        </Section>

        <Section n={++n} title={t.report.materialTitle}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-muted">{t.jominy.header.steel}</dt>
            <dd>{e?.steel ? isolate(e.steel) : NO_VALUE}</dd>
            <dt className="text-muted">{t.jominy.header.carbon}</dt>
            <dd className="flex items-center gap-2">
              <span className="num">{formatQuantity(e?.carbonWt ?? null, 'wt%', { digits: 3 })}</span>
              {e?.carbonWt != null && <ProvenanceList items={[{ badge: 'input' }]} />}
            </dd>
            <dt className="text-muted">{t.jominy.header.grain}</dt>
            <dd>{e?.grainSize != null ? <span className="num">{formatNumber(e.grainSize, { digits: 1 })}</span> : t.report.notGiven}</dd>
            <dt className="text-muted">{t.jominy.header.scale}</dt>
            <dd>{t.jominy.header.scaleValue}</dd>
          </dl>
        </Section>

        <Section n={++n} title={t.report.procedureTitle}>
          <p className="text-xs text-muted">{t.report.procedureLead}</p>
          <ol className="mt-1 list-inside list-decimal space-y-1">
            <li>
              {setup.textAr} <ProvenanceList items={[{ badge: setup.provenance, source: setup.source }]} />
            </li>
            <li>
              {procedure.textAr} <ProvenanceList items={[{ badge: procedure.provenance, source: procedure.source }]} />
            </li>
          </ol>
          <div className="mt-2 rounded-lg border border-sand/60 bg-sand/10 p-2.5 text-[13px]">
            <span className="font-semibold">{t.report.quenchTimeTitle}: </span>
            {jominyQuenchTime.descriptionAr}{' '}
            <ProvenanceList
              items={[
                { badge: 'lecture', source: jominyQuenchTime.lecture.source },
                { badge: jominyQuenchTime.book.provenance, source: jominyQuenchTime.book.source },
              ]}
            />
          </div>
        </Section>

        <Section n={++n} title={t.report.readingsTitle}>
          {steps.readings.length === 0 ? (
            <p className="text-muted">{t.report.noReadings}</p>
          ) : (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-ink/40 text-start text-xs text-muted">
                  <th className="py-1 text-start font-medium">{t.jominy.readings.index}</th>
                  <th className="py-1 text-start font-medium">{t.report.col.J}</th>
                  <th className="py-1 text-start font-medium">{t.report.col.mm}</th>
                  <th className="py-1 text-start font-medium">{t.report.col.hrc}</th>
                  <th className="py-1 text-start font-medium">
                    {t.report.col.rate} <ProvenanceList items={coolingRateScaleProvenance} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {steps.readings.map((r, i) => (
                  <tr key={i} className="report-row border-b border-hairline">
                    <td className="num py-0.5">{formatNumber(i + 1, { digits: 0 })}</td>
                    <td className="num py-0.5">{formatNumber(r.J, { digits: 2 })}</td>
                    <td className="num py-0.5">{formatNumber(inchesToMm(r.positionIn), { digits: 2 })}</td>
                    <td className="num py-0.5">{formatNumber(r.hrc, { digits: 1 })}</td>
                    <td className="num py-0.5">{r.rate.value != null ? formatNumber(r.rate.value, { digits: r.rate.value < 10 ? 1 : 0 }) : NO_VALUE}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section n={++n} title={t.report.chartTitle}>
          <div className="report-chart overflow-hidden">
            <JominyChart steps={steps} showBookCurves={showBookCurves} showBand={showBand} width={REPORT_CHART_WIDTH} height={320} />
          </div>
        </Section>

        <Section n={++n} title={t.report.resultsTitle}>
          <FiveStepsView steps={steps} />
          <h3 className="mt-4 text-sm font-semibold">{t.report.sourcesTitle}</h3>
          <ul className="mt-1 list-inside list-disc text-[13px]">
            {sources.map((s) => (
              <li key={`${s.document}-${s.id}-${s.printedPage}`}>
                {sourceDocumentAr(s)}، {sourceItemAr(s.id)}، {sourcePagesAr(s)}
              </li>
            ))}
          </ul>
          {formulas.length > 0 && (
            <>
              <h3 className="mt-3 text-sm font-semibold">{t.report.formulasTitle}</h3>
              <ul className="mt-1 space-y-1 text-[13px]">
                {formulas.map((f) => (
                  <li key={f}>
                    {formulaAr(f) ?? NO_VALUE}
                    <code dir="ltr" className="num mt-0.5 block rounded bg-paper px-2 py-0.5 text-[11.5px] break-words text-muted">
                      {f}
                    </code>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>

        <Section n={++n} title={t.report.discussionTitle}>
          <p className="text-xs text-muted print:hidden">{t.report.discussionHint}</p>
          {onChange && e ? (
            <textarea
              defaultValue={e.discussion}
              placeholder={t.report.discussionPlaceholder}
              onBlur={(ev) => ev.target.value !== e.discussion && onChange({ discussion: ev.target.value })}
              rows={8}
              className="mt-1 w-full rounded-lg border border-hairline bg-surface p-2.5 leading-7 outline-none focus:border-action print:hidden"
            />
          ) : null}
          <div data-discussion className={`min-h-[8rem] whitespace-pre-wrap ${onChange && e ? 'hidden print:block' : ''}`}>
            {e?.discussion ? e.discussion : <div className="report-lines h-32" aria-hidden="true" />}
          </div>
        </Section>

        <Section n={++n} title={t.report.limitsTitle}>
          <ul className="list-inside list-disc space-y-2">
            <li>
              {t.report.limitDigitized}
              <ul className="ms-5 mt-1 space-y-0.5 text-[13px]">
                {figures.map((f) => (
                  <FigureUncertainty key={f.id} fig={f} />
                ))}
              </ul>
            </li>
            <li>
              {t.report.limitH50}
              <ul className="ms-5 mt-1 space-y-0.5 text-[13px]">
                <li>
                  {rc54.textAr} <ProvenanceList items={[{ badge: rc54.provenance, source: rc54.source }]} />
                </li>
                <li>
                  {halfMartensiteHardness.descriptionAr} <ProvenanceList items={[{ badge: 'lecture', source: halfMartensiteHardness.source }]} />
                </li>
              </ul>
            </li>
            <li>
              {t.report.limitConditions}
              <ul className="ms-5 mt-1 space-y-0.5 text-[13px]">
                {[fig6_8, fig6_6, fig6_10a, ...(showBookCurves ? [fig6_9a] : [])].map((f) => (
                  <li key={f.id}>
                    <span className="font-semibold">{sourceItemAr(f.source.id)}:</span> {f.descriptionAr}{' '}
                    <ProvenanceList items={[{ badge: 'book-figure', source: f.source }]} />
                  </li>
                ))}
              </ul>
            </li>
          </ul>
        </Section>
      </div>

      <footer className="mt-8 border-t border-hairline pt-2 text-xs text-muted">{t.report.footer}</footer>
    </article>
  );
}
