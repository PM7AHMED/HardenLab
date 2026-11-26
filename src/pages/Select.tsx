/**
 * 'اختيار الفولاذ': required diameter + quench medium -> the AISI families of Table 6.2 (p.115) whose average DI
 * gives a critical diameter (Figure 6.6) at least as large, sorted by relative cost, each with the carbon content
 * its DI refers to. Every number comes from src/lib/select.ts.
 */
import { useMemo } from 'react';
import { InchesResult } from '../components/common/Bounded';
import { LengthField } from '../components/common/LengthField';
import { MediumPicker } from '../components/common/MediumPicker';
import { Segmented } from '../components/common/Segmented';
import { Icon } from '../components/Icon';
import { ProvenanceList } from '../components/ProvenanceBadge';
import { table6_2 } from '../data/book/table6_2';
import { t } from '../i18n/ar';
import { formatInchMm, formatNumber, formatPercent, formatQuantity, isolate } from '../i18n/format';
import { quenchChoice } from '../lib/fiveSteps';
import { selectSteels, type SteelOption } from '../lib/select';
import { useSelectStore } from '../state/selectStore';

const s = t.select;
const tableProv = [{ badge: 'book-table' as const, source: table6_2.source }];

function FamilyRow({ o, rank }: { o: SteelOption; rank: number | null }) {
  return (
    <li
      className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 py-3 md:grid-cols-[2rem_6rem_minmax(0,1fr)_8.5rem_9rem_5.5rem]"
      data-family={o.aisi}
      data-cost={o.relativeCost}
      data-verdict={o.verdict}
    >
      <span className="num pt-0.5 text-muted">{rank != null ? formatNumber(rank, { digits: 0 }) : '—'}</span>
      <span className="num font-semibold">{isolate(`AISI ${o.aisi}`)}</span>
      <span className="col-span-3 col-start-2 text-[13px] leading-6 md:col-span-1 md:col-start-auto">{o.alloyContentAr}</span>
      <span className="col-start-2 md:col-start-auto">
        <span className="num font-semibold">{formatQuantity(o.averageDI, 'in', { digits: 1, trim: false })}</span>
        <span className="block text-xs text-muted">
          {s.basis} <span className="num">{formatPercent(o.carbonBasis, '', { digits: 2 })}</span>
        </span>
      </span>
      <span className="min-w-0">
        <InchesResult r={o.dc} stacked />
        <ProvenanceList items={o.dc.provenance} className="mt-0.5" />
      </span>
      <span className="col-start-2 md:col-start-auto">
        <span className="num font-semibold">{formatNumber(o.relativeCost, { digits: 1, trim: false })}</span>
        {rank == null && <span className={`block text-xs ${o.verdict === 'fails' ? 'text-muted' : 'text-warn'}`}>{s.verdict[o.verdict]}</span>}
      </span>
    </li>
  );
}

function Header() {
  return (
    <div className="hidden grid-cols-[2rem_6rem_minmax(0,1fr)_8.5rem_9rem_5.5rem] gap-x-3 border-b border-hairline pb-1.5 text-xs text-muted md:grid">
      <span>{s.rank}</span>
      <span>{s.family}</span>
      <span>{s.alloy}</span>
      <span>{s.di}</span>
      <span>{s.dc}</span>
      <span>
        {s.cost}
        <span className="block text-[11px]">{s.costHint}</span>
      </span>
    </div>
  );
}

export function Select() {
  const st = useSelectStore();
  const choice = quenchChoice(st.quenchKey) ?? quenchChoice('0.35')!;
  const r = useMemo(() => selectSteels(st.diameterIn, choice.row.H), [st.diameterIn, choice.row.H]);
  const meets = r.value ?? [];
  const others = r.evaluated.filter((o) => o.verdict !== 'meets');

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
          <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
            <Icon name="select" className="size-6" />
          </span>
          {t.pages.select.title}
        </h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-muted">{s.lead}</p>
      </header>

      <section aria-labelledby="sel-inputs" className="min-w-0 space-y-4 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
        <h2 id="sel-inputs" className="font-semibold">
          {s.inputs}
        </h2>
        <div className="flex flex-wrap items-end gap-4">
          <LengthField label={s.diameter} valueIn={st.diameterIn} unit={st.unit} onCommit={st.setDiameter} invalidLabel={t.jominy.header.invalid} />
          <Segmented
            label={t.bar.unit}
            value={st.unit}
            onChange={st.setUnit}
            options={[
              { value: 'in', label: t.length.in },
              { value: 'mm', label: t.length.mm },
            ]}
          />
        </div>
        <MediumPicker value={choice.key} onChange={st.setQuench} title={s.medium} />
      </section>

      <section aria-labelledby="sel-results" className="min-w-0 space-y-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h2 id="sel-results" className="font-semibold">
            {s.results}
          </h2>
          <span className="num text-sm text-muted">{formatInchMm(st.diameterIn, 3, 1)}</span>
          <ProvenanceList items={r.provenance} />
        </div>
        <p className="text-xs text-muted">{s.rule}</p>
        <Header />
        {meets.length > 0 ? (
          <ol className="divide-y divide-hairline" data-selection>
            {meets.map((o, i) => (
              <FamilyRow key={o.aisi} o={o} rank={i + 1} />
            ))}
          </ol>
        ) : (
          <p className="rounded-xl bg-paper p-3 text-sm text-muted" data-selection-empty>
            {s.none}
          </p>
        )}
        {r.warnings.length > 0 && (
          <ul className="space-y-0.5 text-xs leading-5">
            {r.warnings.map((w, i) => (
              <li key={i} className={w.level === 'warning' ? 'text-warn' : 'text-muted'}>
                {w.messageAr}
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-1 border-t border-hairline pt-2 text-xs leading-5 text-muted">
          <div className="flex flex-wrap items-center gap-x-2 font-semibold">
            {s.tableNotes} <ProvenanceList items={tableProv} />
          </div>
          {table6_2.notesAr.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      </section>

      {others.length > 0 && (
        <details className="group min-w-0 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
          <summary className="cursor-pointer font-semibold">
            {s.others} <span className="text-sm font-normal text-muted">({formatNumber(others.length, { digits: 0 })})</span>
          </summary>
          <div className="mt-3">
            <Header />
            <ul className="divide-y divide-hairline" data-others>
              {others.map((o) => (
                <FamilyRow key={o.aisi} o={o} rank={null} />
              ))}
            </ul>
          </div>
        </details>
      )}
    </div>
  );
}
