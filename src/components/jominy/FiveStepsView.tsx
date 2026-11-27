/**
 * The result of a Jominy experiment as the five numbered steps of lecture 04 p.7, each with its value
 * and sources. Between steps 3 and 5 the book route is shown: J50 -> DI (Figure 6.8) -> Dc (Figure 6.6),
 * with the conduction model beside the chart value, and Dc for H = 1.0 and H = 0.35 for comparison.
 * Deep and shallow hardening are explained in words; J50 is never forced to a number.
 * Pure presentation: every value comes from fiveSteps() in src/lib.
 */
import { Expr } from '../common/Expr';
import type { ReactNode } from 'react';
import { t } from '../../i18n/ar';
import { digits, formatInchMm, formatNumber, formatQuantity, isolate, NO_VALUE } from '../../i18n/format';
import { lectureIllustrativeExample } from '../../data/lecture/lecture04';
import { LECTURE_STEPS_SOURCE, quenchChoices, type FiveSteps } from '../../lib/fiveSteps';
import type { EngineWarning, ProvenanceItem, Result } from '../../lib/result';
import { inchesToMm, sixteenthsToInches } from '../../lib/units';
import { ProvenanceList } from '../ProvenanceBadge';

const HIDDEN_CODES = new Set(['DEEP_HARDENING', 'SHALLOW_HARDENING', 'FEW_READINGS', 'HRC_OUT_OF_RANGE', 'DUPLICATE_POSITION', 'READING_RISE']);

function Notes({ warnings }: { warnings: readonly EngineWarning[] }) {
  const list = warnings.filter((w) => !HIDDEN_CODES.has(w.code));
  if (!list.length) return null;
  return (
    <ul className="mt-1.5 space-y-0.5 text-xs leading-5">
      {list.map((w, i) => (
        <li key={i} className={w.level === 'warning' ? 'text-warn' : 'text-muted'}>
          {w.messageAr}
        </li>
      ))}
    </ul>
  );
}

function Step({ n, title, body, children, tone = 'step' }: { n: number | null; title: string; body: string; children: ReactNode; tone?: 'step' | 'route' }) {
  return (
    <li className={`relative rounded-xl border px-3 py-2.5 ${tone === 'route' ? 'border-dashed border-indigo/40 bg-indigo/5' : 'border-hairline bg-surface'}`} data-step={n ?? 'route'}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden={n == null}
          className={`num grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-semibold ${tone === 'route' ? 'border border-indigo/50 text-indigo' : 'bg-ink text-surface'}`}
        >
          {n == null ? '↓' : formatNumber(n, { digits: 0 })}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="leading-6 font-semibold">{title}</h3>
          <p className="text-xs leading-5 text-muted">{body}</p>
          <div className="mt-1.5">{children}</div>
        </div>
      </div>
    </li>
  );
}

function Value({ children, prov }: { children: ReactNode; prov: readonly ProvenanceItem[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="text-lg leading-7 font-semibold">{children}</span>
      <ProvenanceList items={prov} />
    </div>
  );
}

const Pending = ({ text }: { text: string }) => <p className="text-sm text-muted">{text}</p>;

/**
 * A length in inches with its mm value: two units that never break inside, but may break between them
 * ("1.41 in" | "(35.8 mm)").
 */
function InchMm({ inch }: { inch: number }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <Expr>{isolate(`${digits(inch, { digits: 2 })} in`)}</Expr>
      <Expr className="text-[0.9em] font-normal text-muted">{isolate(`(${digits(inchesToMm(inch), { digits: 1 })} mm)`)}</Expr>
    </span>
  );
}

/** A length result in inches: the value (and, on its own line, the range the J50 precision gives), or its bound in words. */
function Inches({ r }: { r: Result }) {
  if (r.value != null)
    return (
      <span className="inline-flex min-w-0 flex-col">
        <InchMm inch={r.value} />
        {r.range && (
          // the J50 precision carried through the charts: low - high, in inch and mm
          <span data-range className="flex flex-wrap items-baseline gap-x-1.5 text-sm font-normal text-muted">
            <span>{t.jominy.steps.range}</span>
            <Expr>{isolate(`${digits(r.range[0], { digits: 2 })}–${digits(r.range[1], { digits: 2 })} in`)}</Expr>
            <Expr>{isolate(`(${digits(inchesToMm(r.range[0]), { digits: 1 })}–${digits(inchesToMm(r.range[1]), { digits: 1 })} mm)`)}</Expr>
          </span>
        )}
      </span>
    );
  if (r.bound?.lower !== undefined)
    return (
      <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
        {t.jominy.steps.larger} <InchMm inch={r.bound.lower} />
      </span>
    );
  if (r.bound?.upper !== undefined)
    return (
      <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
        {t.jominy.steps.smaller} <InchMm inch={r.bound.upper} />
      </span>
    );
  return <span className="text-muted">{t.jominy.steps.noValue}</span>;
}

export interface FiveStepsViewProps {
  steps: FiveSteps;
  /** when given, step 4 is a select; otherwise it shows the chosen row (report) */
  onChooseH?: (key: string | null) => void;
  /** the 'هل تتقسّى قطعتي؟' button */
  onOpenBar?: () => void;
  /** the readings are the lecture's illustrative example (badge 'illustrative' instead of 'input') */
  illustrative?: boolean;
}

export function FiveStepsView({ steps, onChooseH, onOpenBar, illustrative = false }: FiveStepsViewProps) {
  const s = t.jominy.steps;
  const { status, readings, h50, j50, di, quench, dc, comparison } = steps;
  const ready = status === 'ok' || status === 'deep' || status === 'shallow';
  const first = readings[0];
  const last = readings[readings.length - 1];

  return (
    <section aria-labelledby="five-steps-title" className="space-y-3">
      <div>
        <h2 id="five-steps-title" className="text-lg font-bold">
          {s.title}
        </h2>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-muted">
          <span>{s.lead}</span>
          <ProvenanceList items={[{ badge: 'lecture', source: LECTURE_STEPS_SOURCE, noteAr: s.methodSource }]} />
        </p>
      </div>

      {/* from 1600 px: steps 1-3 and the book route on the start side, steps 4-5 beside them; DOM order stays 1 -> 5 */}
      <div data-steps-columns className="grid gap-2 min-[1600px]:grid-cols-2 min-[1600px]:items-start">
      <ol className="grid gap-2">
        {/* 1) Jominy curve */}
        <Step n={1} title={s.s1} body={s.s1Body}>
          {first && last ? (
            <Value prov={[illustrative ? { badge: 'illustrative', source: lectureIllustrativeExample.source } : { badge: 'input' }]}>
              <span className="text-base font-normal">
                {s.readingsCount} <span className="num font-semibold">{formatNumber(readings.length, { digits: 0 })}</span>، {s.from}{' '}
                <Expr>{isolate(`J = ${formatPlain(first.J)}`)}</Expr> {s.to} <Expr>{isolate(`J = ${formatPlain(last.J)}`)}</Expr>
              </span>
            </Value>
          ) : (
            <Pending text={s.needReadings} />
          )}
        </Step>

        {/* 2) 50% martensite hardness */}
        <Step n={2} title={s.s2} body={s.s2Body}>
          {h50 ? (
            <>
              {h50.value != null ? (
                <Value prov={h50.provenance}>
                  <span className="num">{formatQuantity(h50.value, 'HRC', { digits: 1 })}</span>
                </Value>
              ) : (
                <p className="text-sm text-muted">{NO_VALUE}</p>
              )}
              <Notes warnings={h50.warnings} />
            </>
          ) : (
            <Pending text={status === 'no-readings' ? s.needReadings : s.needCarbon} />
          )}
        </Step>

        {/* 3) J50 */}
        <Step n={3} title={s.s3} body={s.s3Body}>
          {!ready || !j50 ? (
            <Pending text={s.waiting} />
          ) : status === 'ok' && j50.value != null ? (
            <Value prov={j50.provenance.filter((p) => p.badge === 'computed')}>
              <Expr data-j50>{isolate(j50.precision ? `J50 = ${formatPlain(j50.value)} ± ${formatPlain(j50.precision.plusMinus)}` : `J50 = ${formatPlain(j50.value)}`)}</Expr>{' '}
              {j50.precision && (
                <span data-j50-between className="text-sm font-normal">
                  ({s.between} {isolate(formatPlain(j50.precision.between[0]))} {s.betweenAnd} {isolate(formatPlain(j50.precision.between[1]))})
                </span>
              )}{' '}
              <span className="num text-sm font-normal text-muted">{formatInchMm(sixteenthsToInches(j50.value), 3, 2)}</span>
            </Value>
          ) : (
            <div data-case={status} role="note" className="rounded-lg border border-sand/60 bg-sand/10 p-3 text-sm leading-6">
              <p className="font-semibold">{status === 'deep' ? s.deepTitle : s.shallowTitle}</p>
              <p>{status === 'deep' ? s.deepBody : s.shallowBody}</p>
              <p className="mt-1 text-muted">
                {status === 'deep' ? s.farther : s.closer}{' '}
                <Expr>{isolate(`J = ${formatPlain(status === 'deep' ? last!.J : first!.J)}`)}</Expr>
              </p>
            </div>
          )}
        </Step>

        {/* book route: J50 -> DI (Figure 6.8) */}
        <Step n={null} title={s.route} body={s.routeBody} tone="route">
          {ready && di ? (
            <>
              <Value prov={di.provenance}>
                <span className="num">{isolate('DI')}</span> <Inches r={di} />
              </Value>
              <Notes warnings={di.warnings} />
            </>
          ) : (
            <Pending text={s.waiting} />
          )}
        </Step>

      </ol>
      <ol start={4} className="grid gap-2">
        {/* 4) quench severity H */}
        <Step n={4} title={s.s4} body={s.s4Body}>
          {onChooseH ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={quench?.key ?? ''}
                onChange={(e) => onChooseH(e.target.value || null)}
                aria-label={s.chooseH}
                className="max-w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-sm outline-none transition-colors duration-300 focus:border-action"
              >
                <option value="">{s.chooseH}</option>
                {quenchChoices().map((c) => (
                  <option key={c.key} value={c.key} disabled={!c.inFigure}>
                    {`${isolate(`H = ${c.key}`)}، ${c.row.mediumAr}${c.row.stateAr ? `، ${c.row.stateAr}` : ''}${c.inFigure ? '' : ` (${s.outOfFigure})`}`}
                  </option>
                ))}
              </select>
              {quench && <ProvenanceList items={quench.provenance} />}
            </div>
          ) : quench ? (
            <Value prov={quench.provenance}>
              <Expr>{isolate(`H = ${quench.key}`)}</Expr>{' '}
              <span className="text-sm font-normal">
                {quench.row.mediumAr}
                {quench.row.stateAr ? `، ${quench.row.stateAr}` : ''}
              </span>
            </Value>
          ) : (
            <Pending text={s.needH} />
          )}
        </Step>

        {/* 5) Dc */}
        <Step n={5} title={s.s5} body={s.s5Body}>
          {!ready ? (
            <Pending text={s.waiting} />
          ) : !dc ? (
            <Pending text={s.needH} />
          ) : (
            <>
              <Value prov={dc.provenance}>
                <span className="num">{isolate('Dc')}</span> <Inches r={dc} />
              </Value>
              {dc.crossCheck.model != null && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
                  <span>{s.model}:</span>
                  <span className="num text-ink">{formatInchMm(dc.crossCheck.model, 2, 1)}</span>
                  {dc.crossCheck.difference != null && (
                    <span>
                      ({s.difference} <span className="num">{formatQuantity(dc.crossCheck.difference, 'in', { digits: 2, sign: true })}</span>)
                    </span>
                  )}
                  <ProvenanceList items={[dc.crossCheck.provenance]} />
                </div>
              )}
              <Notes warnings={dc.warnings} />
            </>
          )}
          {ready && comparison.length > 0 && (
            <div className="mt-3 border-t border-hairline pt-2.5">
              <div className="text-xs text-muted">{s.comparison}</div>
              {/* one box per row at full card width: value, range on its own line, badges on one line under them */}
              <ul className="mt-1 grid gap-1.5">
                {comparison.map((m) => (
                  <li key={m.H} data-comparison-box className="rounded-lg bg-paper px-2.5 py-1.5 text-sm">
                    <div className="text-xs text-muted">
                      <Expr>{isolate(`H = ${formatPlain(m.H, 2)}`)}</Expr> {m.mediumAr}
                    </div>
                    <div className="flex items-start gap-x-2 font-semibold">
                      <span className="num shrink-0">{isolate('Dc')}</span>
                      <Inches r={m.dc} />
                    </div>
                    <ProvenanceList items={m.dc.provenance} nowrap className="mt-1" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Step>
      </ol>
      </div>

      {onOpenBar && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenBar}
            disabled={readings.length < 2}
            className="rounded-xl bg-action px-5 py-2.5 font-semibold text-action-ink shadow-card transition-[filter,opacity] duration-300 hover:brightness-110 disabled:opacity-50"
          >
            {s.barButton}
          </button>
          <span className="text-xs text-muted">{s.barButtonHint}</span>
        </div>
      )}
    </section>
  );
}

/** digits only, for building a larger isolated run */
function formatPlain(v: number, d = 2): string {
  return digits(v, { digits: d });
}
