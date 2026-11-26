/**
 * 'طريقة غروسمان': Table 6.1 (p.113) as selectable cards, a calculator DI -> Dc and Dc -> DI for the chosen H
 * with the Figure 6.6 value (and its reading uncertainty) beside the conduction-model value, Figure 6.6 redrawn
 * with the current point, the book's worked example, and explanation cards paraphrased from p.111-113.
 * Every number comes from src/lib/grossmann.ts.
 */
import { Expr } from '../components/common/Expr';
import { useMemo, type ReactNode } from 'react';
import { InchesResult } from '../components/common/Bounded';
import { LengthField } from '../components/common/LengthField';
import { Segmented } from '../components/common/Segmented';
import { EtchedSections } from '../components/grossmann/EtchedSections';
import { Fig66Chart } from '../components/grossmann/Fig66Chart';
import { Icon } from '../components/Icon';
import { ProvenanceList } from '../components/ProvenanceBadge';
import { bookFacts, type BookFact } from '../data/book/bookFacts';
import { table6_1 } from '../data/book/table6_1';
import { t } from '../i18n/ar';
import { formatPlusMinus, formatQuantity, isolate } from '../i18n/format';
import { quenchChoice, quenchChoices } from '../lib/fiveSteps';
import { dcFromDI, diFromDc, FIG66_UNCERTAINTY, grossmannCurve } from '../lib/grossmann';
import { useGrossmannStore, type GrossmannDirection } from '../state/grossmannStore';

const fact = (id: string): BookFact => bookFacts.find((f) => f.id === id)!;
const example = fact('example-fig6_6');
const exampleValue = (what: string) => example.values.find((v) => v.what === what)!.value;
const EXAMPLE = { Dc: exampleValue('Dc'), H: exampleValue('H'), DI: exampleValue('DI') };
const exampleKey = table6_1.rows.find((r) => r.H === EXAMPLE.H)!.printedH;

function MediumCards({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  const s = t.grossmann;
  return (
    <section aria-labelledby="t61-title" className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 id="t61-title" className="font-semibold">
          {s.table}
        </h2>
        <ProvenanceList items={[{ badge: 'book-table', source: table6_1.source }]} />
        <span className="text-xs text-muted">{s.tableHint}</span>
      </div>
      <div role="radiogroup" aria-labelledby="t61-title" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {quenchChoices().map((c) => {
          const on = c.key === value;
          const ideal = c.row.H === Infinity;
          return (
            <button
              key={c.key}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={!c.inFigure || undefined}
              data-h={c.key}
              onClick={() => c.inFigure && onChange(c.key)}
              className={`flex min-w-0 flex-col items-start gap-0.5 rounded-xl border p-2.5 text-start transition-[border-color,background-color,box-shadow] duration-300 ${
                on ? 'border-action bg-action-soft shadow-card' : 'border-hairline bg-surface hover:border-action/60'
              } ${c.inFigure ? '' : 'cursor-not-allowed opacity-55 hover:border-hairline'} ${ideal ? 'border-dashed' : ''}`}
            >
              <Expr className="text-lg leading-6 font-semibold">{isolate(`H = ${c.row.printedH}`)}</Expr>
              <span className="text-[13px] leading-5 font-medium">{ideal ? s.ideal : c.row.mediumAr}</span>
              <span className="text-xs leading-5 text-muted">{c.row.stateAr ?? s.noState}</span>
              {!c.inFigure && <span className="text-[11px] text-warn">{s.outOfFigure}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ResultCard({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl border border-hairline bg-paper/60 p-3">
      <div className="text-xs text-muted">
        {title}
        {hint && <span> · {hint}</span>}
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function FactBlock({ id }: { id: string }) {
  const f = fact(id);
  return (
    <p className="text-[14px] leading-7">
      {f.textAr} <ProvenanceList items={[{ badge: f.provenance, source: f.source }]} />
    </p>
  );
}

function ExplainCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="min-w-0 space-y-2.5 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </article>
  );
}

export function Grossmann() {
  const s = t.grossmann;
  const { quenchKey, direction, valueIn, unit, setQuench, setDirection, setValue, setUnit, load } = useGrossmannStore();
  const choice = quenchChoice(quenchKey) ?? quenchChoice('1.00')!;
  const H = choice.row.H;

  const r = useMemo(() => (direction === 'DItoDc' ? dcFromDI(valueIn, H) : diFromDc(valueIn, H)), [direction, valueIn, H]);
  const curve = useMemo(() => grossmannCurve(H), [H]);
  const point = r.value == null ? null : direction === 'DItoDc' ? { DI: valueIn, Dc: r.value } : { DI: r.value, Dc: valueIn };
  const outSymbol = direction === 'DItoDc' ? 'Dc' : 'DI';
  const uncertainty = H === Infinity ? null : direction === 'DItoDc' ? FIG66_UNCERTAINTY.Dc : FIG66_UNCERTAINTY.DI;
  const isExample = direction === 'DctoDI' && Math.abs(valueIn - EXAMPLE.Dc) < 1e-9 && H === EXAMPLE.H;
  const cc = r.crossCheck;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
          <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
            <Icon name="grossmann" className="size-6" />
          </span>
          {t.pages.grossmann.title}
        </h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-muted">{s.lead}</p>
      </header>

      <MediumCards value={choice.key} onChange={setQuench} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] xl:items-start">
        <section aria-labelledby="calc-title" className="min-w-0 space-y-4 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
          <h2 id="calc-title" className="font-semibold">
            {s.calculator}
          </h2>
          <div className="flex flex-wrap gap-3">
            <Segmented
              label={s.direction}
              value={direction}
              onChange={(d: GrossmannDirection) => setDirection(d)}
              options={[
                { value: 'DItoDc', label: s.diToDc },
                { value: 'DctoDI', label: s.dcToDi },
              ]}
            />
            <Segmented
              label={t.bar.unit}
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'in', label: t.length.in },
                { value: 'mm', label: t.length.mm },
              ]}
            />
          </div>
          <LengthField label={direction === 'DItoDc' ? s.inputDI : s.inputDc} valueIn={valueIn} unit={unit} onCommit={setValue} invalidLabel={t.jominy.header.invalid} />
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <Expr className="font-semibold">{isolate(`H = ${choice.row.printedH}`)}</Expr>
            <span>
              {choice.row.H === Infinity ? s.ideal : choice.row.mediumAr}
              {choice.row.stateAr ? `، ${choice.row.stateAr}` : ''}
            </span>
            <ProvenanceList items={choice.provenance} />
          </p>

          <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <ResultCard title={s.chart}>
              <div className="flex items-baseline gap-x-2">
                <span className="num text-sm text-muted">{isolate(outSymbol)}</span>
                <strong className="text-lg leading-7" data-chart-value={r.value ?? ''}>
                  <InchesResult
                    r={r}
                    stacked
                    after={r.value != null && uncertainty != null ? <span className="num text-xs font-normal whitespace-nowrap text-muted">{formatPlusMinus(uncertainty, 'in', { digits: 2 })}</span> : undefined}
                  />
                </strong>
              </div>
              <ProvenanceList items={r.provenance} className="mt-1" />
            </ResultCard>
            <ResultCard title={s.model} hint={s.modelHint}>
              <div className="flex items-baseline gap-x-2">
                <span className="num text-sm text-muted">{isolate(outSymbol)}</span>
                <strong className="text-lg leading-7" data-model-value={cc.model ?? ''}>
                  <InchesResult r={{ value: cc.model, unit: 'in', provenance: [], warnings: [] }} stacked />
                </strong>
              </div>
              {cc.difference != null && (
                <div className="mt-1 text-xs text-muted">
                  {s.difference} <span className="num whitespace-nowrap">{formatQuantity(cc.difference, 'in', { digits: 3, sign: true })}</span>
                </div>
              )}
              <ProvenanceList items={[cc.provenance]} className="mt-1" />
            </ResultCard>
          </div>
          <p className="text-xs leading-5 text-muted">{s.whyDiffer}</p>
          {r.warnings.length > 0 && (
            <ul className="space-y-0.5 text-xs leading-5">
              {r.warnings.map((w, i) => (
                <li key={i} className={w.level === 'warning' ? 'text-warn' : 'text-muted'}>
                  {w.messageAr}
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-2 border-t border-hairline pt-3">
            <button
              type="button"
              data-example
              aria-pressed={isExample}
              onClick={() => load({ quenchKey: exampleKey, direction: 'DctoDI', valueIn: EXAMPLE.Dc })}
              className="rounded-xl border border-action px-3.5 py-2 text-sm font-semibold text-action transition-colors duration-300 hover:bg-action-soft aria-pressed:bg-action aria-pressed:text-action-ink"
            >
              {s.example}
            </button>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5 text-muted">
              <span>{s.exampleHint}</span>
              {isExample && (
                <span className="text-ink">
                  {s.examplePrinted}: <span className="num font-semibold">{formatQuantity(EXAMPLE.DI, 'in', { digits: 1 })}</span>
                </span>
              )}
              <ProvenanceList items={[{ badge: example.provenance, source: example.source }]} />
            </p>
          </div>
        </section>

        <section aria-labelledby="fig66-title" className="min-w-0 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
          <h2 id="fig66-title" className="mb-2 font-semibold">
            {s.figure}
          </h2>
          <Fig66Chart H={H} curve={curve} curvesUsed={r.curvesUsed} point={point} showExample={isExample} />
        </section>
      </div>

      <section aria-labelledby="explain-title" className="space-y-3">
        <h2 id="explain-title" className="text-lg font-bold">
          {s.explain}
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <ExplainCard title={s.cards.bars}>
            <FactBlock id="grossmann-bars-experiment" />
            <EtchedSections />
          </ExplainCard>
          <ExplainCard title={s.cards.critical}>
            <FactBlock id="critical-diameter-definition" />
            <FactBlock id="half-martensite-zone" />
          </ExplainCard>
          <ExplainCard title={s.cards.ideal}>
            <FactBlock id="ideal-quench-definition" />
            <FactBlock id="severity-H-definition" />
          </ExplainCard>
          <ExplainCard title={s.cards.why}>
            <p className="text-[14px] leading-7 font-medium">{s.whyBody}</p>
            <FactBlock id="ideal-quench-DI-equals-Dc" />
            <FactBlock id="vapour-blanket" />
          </ExplainCard>
        </div>
      </section>
    </div>
  );
}
