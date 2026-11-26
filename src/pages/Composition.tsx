/**
 * 'من التركيب': composition -> ideal critical diameter DI as a receipt (base DI x each factor = DI, book p.117-118
 * and Table 6.3 p.122), then Dc for a Table 6.1 medium (Figure 6.6) and the expected J50 (Figure 6.8 read
 * backwards). B, Co and V carry the book's words only; with one of them the partial product is shown with the
 * direction the book gives. Every number comes from src/lib/receipt.ts.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { AuditNote, auditEntry } from '../components/AuditNote';
import { InchesResult } from '../components/common/Bounded';
import { Expr } from '../components/common/Expr';
import { MediumPicker } from '../components/common/MediumPicker';
import { Icon } from '../components/Icon';
import { NumberField } from '../components/jominy/NumberField';
import { ProvenanceList } from '../components/ProvenanceBadge';
import { bookFacts } from '../data/book/bookFacts';
import { t } from '../i18n/ar';
import { digits, formatInchMm, formatJominy, formatNumber, formatPercent, formatQuantity, formatSymbolComparison, isolate } from '../i18n/format';
import { bookRange, type AlloyElement, type TableElement, type UnfactoredElement } from '../lib/composition';
import { quenchChoice } from '../lib/fiveSteps';
import { compositionReceipt, type ReceiptLine } from '../lib/receipt';
import type { EngineWarning, Result } from '../lib/result';
import { sixteenthsToInches } from '../lib/units';
import { COMPOSITION_EXAMPLES, matchExample, type ExampleId } from '../state/compositionExamples';
import { AMOUNT_ELEMENTS, PRESENCE_ELEMENTS, useCompositionStore, type AmountElement } from '../state/compositionStore';
import { useNavStore } from '../state/navStore';

const s = t.composition;
const TABLE_ELS: readonly TableElement[] = ['Mn', 'Si', 'Ni', 'Cr', 'Mo'];
const UNITY_ELS: readonly AmountElement[] = ['S', 'P'];
const fact = (id: string) => bookFacts.find((f) => f.id === id)!;
const unityFact = fact('S-P-factors-unity');
const WORDS_FACT: Record<UnfactoredElement, string> = { B: 'boron-effect', Co: 'cobalt-lowers-hardenability', V: 'vanadium-effect' };
const EXAMPLE_LABEL: Record<ExampleId, string> = { p118: s.exampleP118, aisi8640max: s.example8640max, aisi8640min: s.example8640min };

function Card({ title, id, children, className = '' }: { title: ReactNode; id: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`min-w-0 space-y-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card ${className}`}>
      <h2 id={id} className="font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function AmountField({ el, value, onCommit, hint }: { el: AmountElement; value: number | null; onCommit: (v: number | null) => void; hint?: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm" data-element={el}>
      <span className="flex flex-wrap items-baseline gap-x-1.5 text-xs font-semibold text-muted">
        <span className="num text-ink">{isolate(el)}</span>
        <span>{s.elementName[el]}</span>
      </span>
      <span className="flex items-center gap-1.5">
        <NumberField
          value={value}
          onCommit={onCommit}
          shownDigits={3}
          invalidLabel={s.invalid}
          validate={(v) => v >= 0}
          className="w-20"
          aria-label={`${s.elementName[el]} (${s.wt})`}
        />
        <span className="num text-xs text-muted">{s.wt}</span>
      </span>
      {hint && <span className="text-[11px] leading-4 text-muted">{hint}</span>}
    </label>
  );
}

function rangeHint(el: TableElement) {
  const r = bookRange(el);
  return (
    <>
      {s.rangeTable} {s.rangeTo} <span className="num whitespace-nowrap">{formatPercent(r.tableEnd, '', { digits: 2, trim: false })}</span>
      {r.figureEnd > r.tableEnd && (
        <>
          ، {s.rangeFigure} {s.rangeTo} <span className="num whitespace-nowrap">{formatPercent(r.figureEnd, '', { digits: 2, trim: false })}</span>
        </>
      )}
    </>
  );
}

function Warnings({ list, only }: { list: readonly EngineWarning[]; only?: (w: EngineWarning) => boolean }) {
  const shown = only ? list.filter(only) : list;
  if (shown.length === 0) return null;
  return (
    <ul className="space-y-0.5 text-xs leading-5">
      {shown.map((w, i) => (
        <li key={i} className={w.level === 'warning' ? 'text-warn' : 'text-muted'} data-code={w.code}>
          {(w.code === 'OUT_OF_BOOK_RANGE' || w.code === 'HIGH_CARBON') && <strong className="font-semibold">{t.codes[w.code]}: </strong>}
          {w.messageAr}
        </li>
      ))}
    </ul>
  );
}

function lineValue(line: ReceiptLine) {
  if (line.value == null) return <span className="text-muted">{line.noFactor ? s.noFactor : s.noValue}</span>;
  return <span className="num">{formatNumber(line.value, { digits: line.key === 'base' ? 4 : 3, trim: false })}</span>;
}

function lineLabel(line: ReceiptLine, grainSize: number) {
  if (line.key === 'base')
    return (
      <>
        <span className="font-medium">{s.baseLine}</span>
        <span className="num block text-xs text-muted">
          {isolate(`C ${digits(line.wt ?? 0, { digits: 2, trim: false })}%`)} · {isolate(`ASTM ${digits(grainSize, { digits: 1 })}`)}
        </span>
      </>
    );
  const el = line.key as AlloyElement;
  return (
    <>
      <span className="font-medium">
        {s.factorOf} {s.elementName[el]}
      </span>
      <span className="num block text-xs text-muted">{line.wt == null ? isolate(el) : isolate(`${el} ${digits(line.wt, { digits: 3 })}%`)}</span>
    </>
  );
}

function ReceiptRow({ line, grainSize }: { line: ReceiptLine; grainSize: number }) {
  const [open, setOpen] = useState(false);
  const audited = line.auditIds.length > 0;
  const notes = line.warnings.filter((w) => w.code !== 'AUDITED_VALUE');
  return (
    <li className="py-2.5" data-line={line.key} data-value={line.value ?? ''}>
      <div className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-start gap-x-2 sm:grid-cols-[1.25rem_minmax(0,1fr)_6.5rem_6.5rem_minmax(0,11rem)]">
        <span className="num pt-0.5 text-muted">{line.key === 'base' ? '' : isolate('×')}</span>
        <div className="min-w-0">{lineLabel(line, grainSize)}</div>
        <div className="text-end font-semibold sm:text-start">{lineValue(line)}</div>
        <div className="hidden text-sm text-muted sm:block">{line.running != null && <span className="num">{formatNumber(line.running, { digits: 4, trim: false })}</span>}</div>
        <div className="col-span-3 mt-1 flex flex-wrap items-center gap-1 sm:col-span-1 sm:mt-0">
          <ProvenanceList items={line.provenance} />
          {audited && (
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              data-audit-flag={line.auditIds.join(' ')}
              className="rounded-full border border-warn/50 bg-warn/10 px-2 py-0.5 text-[11px] font-semibold text-warn transition-colors duration-300 hover:bg-warn/20"
            >
              {s.audited}
            </button>
          )}
          {line.outOfRange && <span className="rounded-full bg-warn/10 px-2 py-0.5 text-[11px] font-semibold text-warn">{s.outOfRange}</span>}
        </div>
      </div>
      {notes.length > 0 && (
        <div className="mt-1 ps-7">
          <Warnings list={notes} />
        </div>
      )}
      {open && (
        <div className="anim-fade mt-2 space-y-2 ps-7">
          {line.auditIds.map((id) => {
            const e = auditEntry(id);
            return e ? <AuditNote key={id} entry={e} compact /> : null;
          })}
        </div>
      )}
    </li>
  );
}

function J50Value({ r }: { r: Result }) {
  const inch = (J: number) => sixteenthsToInches(J);
  const show = (J: number) => (
    <span className="inline-flex flex-col">
      <Expr>{formatJominy(inch(J), 1)}</Expr>
      <span className="num text-xs font-normal whitespace-nowrap text-muted">{formatInchMm(inch(J), 3, 1)}</span>
    </span>
  );
  if (r.value != null) return show(r.value);
  if (r.bound?.lower !== undefined)
    return (
      <span className="inline-flex items-start gap-1.5">
        {t.jominy.steps.farther} {show(r.bound.lower)}
      </span>
    );
  if (r.bound?.upper !== undefined)
    return (
      <span className="inline-flex items-start gap-1.5">
        {t.jominy.steps.closer} {show(r.bound.upper)}
      </span>
    );
  return <span className="text-muted">{s.noValue}</span>;
}

export function Composition() {
  const st = useCompositionStore();
  const go = useNavStore((x) => x.go);
  const choice = quenchChoice(st.quenchKey) ?? quenchChoice('0.35')!;
  const present = PRESENCE_ELEMENTS.filter((e) => st.present[e]);
  const presentKey = present.join(',');
  const receipt = useMemo(() => {
    const composition: Record<string, number> = { C: st.C };
    for (const el of AMOUNT_ELEMENTS) if (st.amounts[el] != null) composition[el] = st.amounts[el]!;
    return compositionReceipt({
      composition: composition as { C: number },
      grainSize: st.grainSize,
      present: presentKey ? (presentKey.split(',') as UnfactoredElement[]) : [],
      H: choice.row.H,
    });
  }, [st.C, st.grainSize, st.amounts, presentKey, choice.row.H]);
  const example = matchExample(st);
  const total = receipt.total;
  const partial = total.partial;
  const hasDI = total.value != null || (partial != null && partial.direction != null);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
          <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
            <Icon name="composition" className="size-6" />
          </span>
          {t.pages.composition.title}
        </h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-muted">{s.lead}</p>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:items-start">
        <Card title={s.inputs} id="comp-inputs">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-muted">{s.examples}</div>
            <div className="flex flex-wrap gap-2">
              {COMPOSITION_EXAMPLES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  data-example={e.id}
                  aria-pressed={example?.id === e.id}
                  onClick={() => st.load(e.inputs)}
                  className="rounded-xl border border-action px-3 py-1.5 text-sm font-semibold text-action transition-colors duration-300 hover:bg-action-soft aria-pressed:bg-action aria-pressed:text-action-ink"
                >
                  {EXAMPLE_LABEL[e.id]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-hairline pt-3">
            <label className="flex min-w-0 flex-col gap-1 text-sm">
              <span className="text-xs font-semibold text-muted">{s.carbon}</span>
              <span className="flex items-center gap-1.5">
                <NumberField value={st.C} onCommit={(v) => v != null && st.setC(v)} allowEmpty={false} shownDigits={3} invalidLabel={s.invalid} validate={(v) => v >= 0} className="w-20" aria-label={s.carbon} />
                <span className="num text-xs text-muted">{s.wt}</span>
              </span>
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-sm">
              <span className="text-xs font-semibold text-muted">{s.grain}</span>
              <NumberField value={st.grainSize} onCommit={(v) => v != null && st.setGrainSize(v)} allowEmpty={false} shownDigits={1} invalidLabel={s.invalid} validate={(v) => v > 0} className="w-20" aria-label={s.grain} />
              <span className="text-[11px] text-muted">{s.grainHint}</span>
            </label>
          </div>

          <fieldset className="space-y-2 border-t border-hairline pt-3">
            <legend className="text-xs font-semibold text-muted">{s.tableElements}</legend>
            <div className="grid grid-cols-2 gap-3">
              {TABLE_ELS.map((el) => (
                <AmountField key={el} el={el} value={st.amounts[el]} onCommit={(v) => st.setAmount(el, v)} hint={rangeHint(el)} />
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2 border-t border-hairline pt-3">
            <legend className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-muted">
              {s.unityElements} <ProvenanceList items={[{ badge: unityFact.provenance, source: unityFact.source }]} />
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {UNITY_ELS.map((el) => (
                <AmountField key={el} el={el} value={st.amounts[el]} onCommit={(v) => st.setAmount(el, v)} hint={s.unity} />
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-2 border-t border-hairline pt-3">
            <legend className="text-xs font-semibold text-muted">{s.wordsOnly}</legend>
            <p className="text-[11px] leading-4 text-muted">{s.wordsOnlyHint}</p>
            <div className="flex flex-wrap gap-2">
              {PRESENCE_ELEMENTS.map((el) => (
                <button
                  key={el}
                  type="button"
                  aria-pressed={st.present[el]}
                  data-presence={el}
                  onClick={() => st.togglePresent(el)}
                  className="flex items-center gap-1.5 rounded-xl border border-hairline px-3 py-1.5 text-sm transition-colors duration-300 hover:border-action/60 aria-pressed:border-action aria-pressed:bg-action-soft"
                >
                  <span className="num font-semibold">{isolate(el)}</span>
                  <span>{s.elementName[el]}</span>
                </button>
              ))}
            </div>
            {PRESENCE_ELEMENTS.filter((el) => st.present[el]).map((el) => {
              const f = fact(WORDS_FACT[el]);
              return (
                <p key={el} className="anim-fade rounded-lg bg-paper p-2.5 text-[13px] leading-6">
                  <span className="num font-semibold">{isolate(el)}</span>: {f.textAr} <ProvenanceList items={[{ badge: f.provenance, source: f.source }]} />
                </p>
              );
            })}
          </fieldset>
        </Card>

        <div className="min-w-0 space-y-5">
          <Card title={s.receipt} id="comp-receipt">
            <p className="-mt-1 text-xs text-muted">{s.receiptLead}</p>
            <div className="hidden grid-cols-[1.25rem_minmax(0,1fr)_6.5rem_6.5rem_minmax(0,11rem)] gap-x-2 border-b border-hairline pb-1.5 text-xs text-muted sm:grid">
              <span />
              <span>{s.colStep}</span>
              <span>{s.colValue}</span>
              <span>{s.colRunning}</span>
              <span>{t.provenance.source}</span>
            </div>
            <ol className="divide-y divide-hairline" data-receipt>
              {receipt.lines.map((line) => (
                <ReceiptRow key={line.key} line={line} grainSize={st.grainSize} />
              ))}
            </ol>

            <div className="rounded-xl border-2 border-action/50 bg-action-soft/40 p-3" data-total={total.value ?? ''}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="num text-muted">{isolate('=')}</span>
                <span className="font-semibold">{s.total}</span>
                <strong className="text-xl leading-8">
                  <InchesResult r={total} inchDigits={2} />
                </strong>
              </div>
              <ProvenanceList items={total.provenance.filter((p) => p.badge === 'computed').slice(0, 1)} className="mt-1" />
              {partial && (
                <div className="mt-2 space-y-1.5 border-t border-action/20 pt-2 text-[13px] leading-6" data-partial={partial.direction ?? 'none'}>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">{s.partialTitle}</span>
                    <span className="text-muted">
                      ({s.partialWithout} <span className="num">{isolate(partial.excluded.join(' + '))}</span>)
                    </span>
                    <Expr className="text-lg font-semibold">
                      {partial.direction === 'lower'
                        ? formatSymbolComparison('DI', '≥', partial.value, 'in', { digits: 2 })
                        : partial.direction === 'upper'
                          ? formatSymbolComparison('DI', '≤', partial.value, 'in', { digits: 2 })
                          : formatQuantity(partial.value, 'in', { digits: 2 })}
                    </Expr>
                    <ProvenanceList items={partial.provenance} />
                  </div>
                  <p className="text-muted">
                    {partial.direction === 'lower'
                      ? s.partialLower
                      : partial.direction === 'upper'
                        ? s.partialUpper
                        : partial.excluded.includes('V')
                          ? s.partialNone
                          : s.partialMixed}
                  </p>
                </div>
              )}
              <div className="mt-1.5">
                <Warnings list={total.warnings} only={(w) => w.code === 'INVALID_INPUT'} />
              </div>
            </div>

            {example && (
              <div className="anim-fade space-y-2 rounded-xl border border-hairline bg-paper/60 p-3" data-example-note={example.id}>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                  <span>
                    {s.exampleApp}: <strong className="num">{formatQuantity(total.value, 'in', { digits: 2 })}</strong>
                  </span>
                  <span>
                    {s.examplePrinted}: <strong className="num">{formatQuantity(example.printedDI, 'in', { digits: 2, trim: false })}</strong>
                  </span>
                  <ProvenanceList items={[{ badge: 'book-text', source: example.source }]} />
                </div>
                <div className="text-xs font-semibold text-muted">{s.exampleAudit}</div>
                <div className="grid gap-2 2xl:grid-cols-2">
                  {example.auditIds.map((id) => {
                    const e = auditEntry(id);
                    return e ? <AuditNote key={id} entry={e} compact /> : null;
                  })}
                </div>
              </div>
            )}
          </Card>

          <Card title={s.downstream} id="comp-downstream">
            <MediumPicker value={choice.key} onChange={st.setQuench} compact />
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="min-w-0 rounded-xl border border-hairline bg-paper/60 p-3" data-dc={receipt.dc.value ?? ''}>
                <div className="text-xs text-muted">
                  {s.dcTitle} · <Expr>{isolate(`H = ${choice.row.printedH}`)}</Expr>
                </div>
                <div className="mt-1 text-lg leading-7 font-semibold">
                  {hasDI ? <InchesResult r={receipt.dc} stacked /> : <span className="text-sm font-normal text-muted">{s.needDI}</span>}
                </div>
                <p className="mt-1 text-xs text-muted">{s.dcHint}</p>
                {hasDI && <ProvenanceList items={receipt.dc.provenance} className="mt-1" />}
                {hasDI && <Warnings list={receipt.dc.warnings} only={(w) => w.level === 'warning'} />}
              </div>
              <div className="min-w-0 rounded-xl border border-hairline bg-paper/60 p-3" data-j50={receipt.j50.value ?? ''}>
                <div className="text-xs text-muted">{s.j50Title}</div>
                <div className="mt-1 text-lg leading-7 font-semibold">{hasDI ? <J50Value r={receipt.j50} /> : <span className="text-sm font-normal text-muted">{s.needDI}</span>}</div>
                <p className="mt-1 text-xs text-muted">{s.j50Hint}</p>
                {hasDI && <ProvenanceList items={receipt.j50.provenance} className="mt-1" />}
                {hasDI && <Warnings list={receipt.j50.warnings} only={(w) => w.level === 'warning'} />}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <button
                type="button"
                onClick={() => go('bar')}
                data-open-bar
                className="inline-flex items-center gap-2 rounded-xl bg-action px-4 py-2 text-sm font-semibold text-action-ink transition-opacity duration-300 hover:opacity-90"
              >
                <Icon name="bar" className="size-4" />
                {s.openBar}
              </button>
              <span className="text-xs text-muted">{s.openBarHint}</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
