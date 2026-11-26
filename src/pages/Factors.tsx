/**
 * 'العوامل': the three factors of book Section 6.4 (p.118-121).
 *  - grain size and carbon: Figure 6.11 redrawn with the Table 6.3 cells, a grain-size slider (ASTM 4-8) and a
 *    carbon slider moving the point; the book's reasons and warnings (p.119)
 *  - alloying elements: Figure 6.12 redrawn with the Table 6.3 cells, one slider per element
 *  - lecture 04 statements (p.10-11) where the book gives no number; a value beyond the book's range is named,
 *    never computed
 * Every number comes from src/lib/composition.ts.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { AuditNote, auditEntry } from '../components/AuditNote';
import { Expr } from '../components/common/Expr';
import { Fig611Chart } from '../components/factors/Fig611Chart';
import { ELEMENT_COLOR, Fig612Chart } from '../components/factors/Fig612Chart';
import { Icon } from '../components/Icon';
import { ProvenanceList } from '../components/ProvenanceBadge';
import { bookFacts } from '../data/book/bookFacts';
import { TABLE6_3_ELEMENTS, type Element } from '../data/book/table6_3';
import { lectureAlloyingNotes } from '../data/lecture/lecture04';
import { t } from '../i18n/ar';
import { digits, formatNumber, formatPercent, formatQuantity, isolate } from '../i18n/format';
import { baseDI, baseDICurve, bookRange, factor, type FactorResult } from '../lib/composition';
import type { EngineWarning } from '../lib/result';
import { useFactorsStore } from '../state/factorsStore';

const s = t.factors;
const c = t.composition;
const fact = (id: string) => bookFacts.find((f) => f.id === id)!;
const factBadge = (id: string) => [{ badge: fact(id).provenance, source: fact(id).source }];
const GRAIN_MIN = 4;
const GRAIN_MAX = 8;
const C_MIN = 0.05;
const C_MAX = 1;
/** slider end: half a percent past the book's last value (so the student can see where the book stops), within the figure's axis */
const sliderMax = (el: Element) => Math.min(3.6, Math.ceil((bookRange(el).end + 0.5) * 20) / 20);

function Section({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`min-w-0 rounded-2xl border border-hairline bg-surface p-4 shadow-card ${className}`}>{children}</div>;
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  shown,
  ends,
  id,
}: {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  shown: ReactNode;
  ends?: [ReactNode, ReactNode];
  id: string;
}) {
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <label htmlFor={id} className="text-xs font-semibold text-muted">
          {label}
        </label>
        <span className="font-semibold">{shown}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="block w-full accent-[var(--action)]"
      />
      {ends && (
        <div className="flex justify-between text-[11px] text-muted">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
    </div>
  );
}

function Notes({ list }: { list: readonly EngineWarning[] }) {
  if (list.length === 0) return null;
  return (
    <ul className="space-y-0.5 text-xs leading-5">
      {list.map((w, i) => (
        <li key={i} className={w.level === 'warning' ? 'text-warn' : 'text-muted'} data-code={w.code}>
          {(w.code === 'OUT_OF_BOOK_RANGE' || w.code === 'HIGH_CARBON') && <strong className="font-semibold">{t.codes[w.code]}: </strong>}
          {w.messageAr}
        </li>
      ))}
    </ul>
  );
}

function ElementRow({ el, wt, r, onChange }: { el: Element; wt: number; r: FactorResult; onChange: (v: number) => void }) {
  const [open, setOpen] = useState(false);
  const notes = r.warnings.filter((w) => w.code !== 'AUDITED_VALUE');
  return (
    <li className="py-3" data-element-row={el} data-factor={r.value ?? ''}>
      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-4 gap-y-2 sm:grid-cols-[7.5rem_minmax(0,1fr)_minmax(0,13rem)]">
        <div className="flex items-baseline gap-2">
          <span className="size-2.5 shrink-0 self-center rounded-full" style={{ background: ELEMENT_COLOR[el] }} aria-hidden="true" />
          <span className="num font-semibold">{isolate(el)}</span>
          <span className="text-sm text-muted">{c.elementName[el]}</span>
        </div>
        <Slider
          id={`slider-${el}`}
          label={s.content}
          value={wt}
          min={0}
          max={sliderMax(el)}
          step={0.05}
          onChange={onChange}
          shown={<span className="num">{formatPercent(wt, '', { digits: 2, trim: false })}</span>}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xs text-muted">{s.factor}</span>
            {r.value != null ? (
              <strong className="num">{formatNumber(r.value, { digits: 3, trim: false })}</strong>
            ) : (
              <strong className="text-sm text-warn">{c.outOfRange}</strong>
            )}
            <ProvenanceList items={r.provenance} />
            {r.auditIds.length > 0 && (
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="rounded-full border border-warn/50 bg-warn/10 px-2 py-0.5 text-[11px] font-semibold text-warn transition-colors duration-300 hover:bg-warn/20"
              >
                {c.audited}
              </button>
            )}
          </div>
        </div>
      </div>
      {notes.length > 0 && (
        <div className="mt-1.5">
          <Notes list={notes} />
        </div>
      )}
      {open && (
        <div className="anim-fade mt-2 space-y-2">
          {r.auditIds.map((id) => {
            const e = auditEntry(id);
            return e ? <AuditNote key={id} entry={e} compact /> : null;
          })}
        </div>
      )}
    </li>
  );
}

function LectureNote({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="min-w-0 space-y-2 rounded-xl border border-sand/60 bg-sand/10 p-3 text-[13px] leading-6">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </article>
  );
}

export function Factors() {
  const st = useFactorsStore();
  const base = useMemo(() => baseDI(st.C, st.grainSize), [st.C, st.grainSize]);
  const curve = useMemo(() => baseDICurve(st.grainSize), [st.grainSize]);
  const curveSources = useMemo(() => baseDI(0.525, st.grainSize).provenance.filter((p) => p.badge !== 'computed'), [st.grainSize]);
  const factors = useMemo(() => Object.fromEntries(TABLE6_3_ELEMENTS.map((el) => [el, factor(el, st.wt[el])])) as Record<Element, FactorResult>, [st.wt]);
  const current = Object.fromEntries(TABLE6_3_ELEMENTS.map((el) => [el, { wt: st.wt[el], value: factors[el].value }])) as Record<Element, { wt: number; value: number | null }>;

  const mn = lectureAlloyingNotes.manganeseRoute;
  const mnFrom = factor('Mn', mn.fromWt);
  const mnTo = factor('Mn', mn.toWt);
  const grainFact = fact('grain-size-effect');

  return (
    <div className="space-y-7">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
          <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
            <Icon name="factors" className="size-6" />
          </span>
          {t.pages.factors.title}
        </h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-muted">{s.lead}</p>
      </header>

      <Section title={s.grainCarbonTitle} id="grain-carbon">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:items-start">
          <Panel>
            <h3 className="mb-2 font-semibold">{s.fig611}</h3>
            <Fig611Chart grainSize={st.grainSize} curve={curve} point={base.value != null ? { C: st.C, DI: base.value } : null} curveProvenance={curveSources} />
          </Panel>
          <div className="min-w-0 space-y-4">
            <Panel className="space-y-4">
              <Slider
                id="slider-grain"
                label={s.grainSlider}
                value={st.grainSize}
                min={GRAIN_MIN}
                max={GRAIN_MAX}
                step={0.5}
                onChange={st.setGrainSize}
                shown={<span className="num">{isolate(`ASTM ${digits(st.grainSize, { digits: 1 })}`)}</span>}
                ends={[
                  <>
                    {s.coarse} <span className="num">{isolate(String(GRAIN_MIN))}</span>
                  </>,
                  <>
                    {s.fine} <span className="num">{isolate(String(GRAIN_MAX))}</span>
                  </>,
                ]}
              />
              <Slider
                id="slider-carbon"
                label={s.carbonSlider}
                value={st.C}
                min={C_MIN}
                max={C_MAX}
                step={0.01}
                onChange={st.setC}
                shown={<span className="num">{formatPercent(st.C, 'C', { digits: 2, trim: false })}</span>}
              />
              <div className="rounded-xl border border-hairline bg-paper/60 p-3" data-base={base.value ?? ''}>
                <div className="text-xs text-muted">{s.baseDI}</div>
                <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                  {base.value != null ? (
                    <strong className="num text-lg">{formatQuantity(base.value, 'in', { digits: 4, trim: false })}</strong>
                  ) : (
                    <strong className="text-warn">{c.noValue}</strong>
                  )}
                  <ProvenanceList items={base.provenance} />
                </div>
                <div className="mt-1">
                  <Notes list={base.warnings} />
                </div>
              </div>
            </Panel>
            <Panel className="space-y-3">
              <h3 className="font-semibold">{s.grainTitle}</h3>
              <ol className="flex flex-wrap items-center gap-1.5 text-[13px]" data-grain-chain>
                {s.chain.map((step, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    {i > 0 && (
                      <span className="text-muted" aria-hidden="true">
                        ←
                      </span>
                    )}
                    <span className={`rounded-lg px-2 py-1 ${i === s.chain.length - 1 ? 'bg-action-soft font-semibold text-action' : 'bg-paper'}`}>{step}</span>
                  </li>
                ))}
              </ol>
              <p className="text-[13px] leading-6">
                <span className="font-semibold text-warn">{s.grainWarning}: </span>
                {grainFact.textAr} <ProvenanceList items={factBadge('grain-size-effect')} />
              </p>
            </Panel>
          </div>
        </div>
        <Panel className="space-y-2">
          <h3 className="font-semibold">{s.carbonTitle}</h3>
          <p className="text-[13px] leading-6">
            {fact('eutectoid-base-0.28').textAr} <ProvenanceList items={factBadge('eutectoid-base-0.28')} />
          </p>
          <p className="text-[13px] leading-6">
            {fact('hardenability-falls-above-0.8C').textAr} <ProvenanceList items={factBadge('hardenability-falls-above-0.8C')} />
          </p>
        </Panel>
      </Section>

      <Section title={s.alloyTitle} id="alloys">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:items-start">
          <Panel>
            <h3 className="mb-2 font-semibold">{s.fig612}</h3>
            <Fig612Chart current={current} />
          </Panel>
          <Panel>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">{s.currentPoints}</h3>
              <button type="button" onClick={st.resetWt} className="rounded-lg border border-hairline px-2.5 py-1 text-xs transition-colors duration-300 hover:border-action/60">
                {s.reset}
              </button>
            </div>
            <ul className="divide-y divide-hairline">
              {TABLE6_3_ELEMENTS.map((el) => (
                <ElementRow key={el} el={el} wt={st.wt[el]} r={factors[el]} onChange={(v) => st.setWt(el, v)} />
              ))}
            </ul>
          </Panel>
        </div>

        <Panel className="space-y-3">
          <h3 className="font-semibold">{s.lectureTitle}</h3>
          <div className="grid gap-3 lg:grid-cols-2">
            <LectureNote title={s.mnRoute}>
              <p>
                {mn.textAr} <ProvenanceList items={[{ badge: mn.provenance, source: mn.source }]} />
              </p>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5" data-mn-route>
                <dt>
                  {s.mnAt} <span className="num">{formatPercent(mn.fromWt, 'Mn', { digits: 2, trim: false })}</span>
                </dt>
                <dd className="flex flex-wrap items-center gap-x-2">
                  <Expr className="font-semibold">{mnFrom.value != null ? isolate(`F = ${digits(mnFrom.value, { digits: 3, trim: false })}`) : c.noValue}</Expr>
                  <ProvenanceList items={mnFrom.provenance} />
                </dd>
                <dt>
                  {s.mnAt} <span className="num">{formatPercent(mn.toWt, 'Mn', { digits: 2, trim: false })}</span>
                </dt>
                <dd className="min-w-0" data-mn-to={mnTo.value ?? 'beyond'}>
                  {mnTo.value != null ? (
                    <Expr className="font-semibold">{isolate(`F = ${digits(mnTo.value, { digits: 3, trim: false })}`)}</Expr>
                  ) : (
                    <>
                      <strong className="text-warn">{s.beyond}</strong>
                      <Notes list={mnTo.warnings} />
                    </>
                  )}
                </dd>
              </dl>
              <button
                type="button"
                onClick={() => st.setWt('Mn', mn.toWt)}
                className="rounded-lg border border-action px-2.5 py-1 text-xs font-semibold text-action transition-colors duration-300 hover:bg-action-soft"
              >
                {s.mnShow}
              </button>
            </LectureNote>
            <LectureNote title={s.crMo}>
              <p>
                {lectureAlloyingNotes.chromiumMolybdenum.textAr}{' '}
                <ProvenanceList items={[{ badge: 'lecture', source: lectureAlloyingNotes.chromiumMolybdenum.source }]} />
              </p>
            </LectureNote>
            <LectureNote title={s.boron}>
              <p>
                <span className="font-semibold">{t.sources.book}: </span>
                {fact('boron-effect').textAr} <ProvenanceList items={factBadge('boron-effect')} />
              </p>
              <p>
                <span className="font-semibold">{t.sources.lecture}: </span>
                {lectureAlloyingNotes.boronLevel.textAr} <ProvenanceList items={[{ badge: 'lecture', source: lectureAlloyingNotes.boronLevel.source }]} />
              </p>
            </LectureNote>
            <LectureNote title={s.cobalt}>
              <p>
                <span className="font-semibold">{t.sources.book}: </span>
                {fact('cobalt-lowers-hardenability').textAr} <ProvenanceList items={factBadge('cobalt-lowers-hardenability')} />
              </p>
              <p>
                <span className="font-semibold">{t.sources.lecture}: </span>
                {lectureAlloyingNotes.cobalt.textAr} <ProvenanceList items={[{ badge: 'lecture', source: lectureAlloyingNotes.cobalt.source }]} />
              </p>
            </LectureNote>
          </div>
        </Panel>
      </Section>
    </div>
  );
}
