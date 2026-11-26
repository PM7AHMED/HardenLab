/**
 * 'المصادر والطريقة': every table and figure the app uses (page, status, reading uncertainty), the full book audit
 * (src/data/audit.ts), the differences between the book and lecture 04, the formulas (LTR blocks from the formula
 * catalogue, with their Arabic wording), the limitations in plain Arabic, and the badge legend.
 */
import type { ReactNode } from 'react';
import { AuditNote } from '../components/AuditNote';
import { Icon } from '../components/Icon';
import { ProvenanceBadge, ProvenanceList } from '../components/ProvenanceBadge';
import { audit } from '../data/audit';
import { allFigures, table6_1, table6_2, table6_3 } from '../data/book';
import { bookFacts } from '../data/book/bookFacts';
import { halfMartensiteHardness, jominyCoolingRates, lectureAlloyingNotes } from '../data/lecture/lecture04';
import type { DigitizedFigure, Provenance, SourceRef } from '../data/types';
import { provenanceAr, t } from '../i18n/ar';
import { formulaAr } from '../i18n/formula';
import { digits, formatNumber, formatPercent, formatPlusMinus, isolate, sourceDocumentAr, sourceItemAr, sourcePagesAr } from '../i18n/format';
import { figureProvenance } from '../lib/figureCurve';
import { coolingRateComparison, METHOD_FORMULAS, quenchTimes } from '../lib/method';
import type { ProvenanceItem } from '../lib/result';
import { sixteenthsToInches, inchesToMm } from '../lib/units';

const s = t.sources;
const ORDER: Provenance[] = ['book-table', 'book-text', 'book-figure', 'lecture', 'computed', 'input', 'illustrative'];

interface SourceItem {
  key: string;
  source: SourceRef;
  titleAr: string;
  status: 'printed' | 'digitized' | 'lecture';
  badge: ProvenanceItem;
  figure?: DigitizedFigure;
}

const ITEMS: SourceItem[] = [
  ...[table6_1, table6_2, table6_3].map((tb) => ({ key: tb.id, source: tb.source, titleAr: tb.titleAr, status: 'printed' as const, badge: { badge: 'book-table' as const, source: tb.source } })),
  ...allFigures.map((f) => ({ key: f.id, source: f.source, titleAr: f.titleAr, status: 'digitized' as const, badge: figureProvenance(f), figure: f as DigitizedFigure })),
  ...[halfMartensiteHardness, jominyCoolingRates].map((l) => ({ key: l.id, source: l.source, titleAr: l.titleAr, status: 'lecture' as const, badge: { badge: 'lecture' as const, source: l.source } })),
];

const unitOf = (u: string) => (u === '-' ? '' : u);

function Uncertainty({ item }: { item: SourceItem }) {
  const f = item.figure;
  if (!f) return <span className="text-muted">{s.exact}</span>;
  return (
    <span className="flex flex-col gap-0.5">
      <span>
        <span className="num whitespace-nowrap">{formatPlusMinus(f.uncertainty.x, unitOf(f.x.unit), { digits: 3 })}</span> <span className="text-muted">{s.horizontal}</span>
      </span>
      <span>
        <span className="num whitespace-nowrap">{formatPlusMinus(f.uncertainty.y, unitOf(f.y.unit), { digits: 3 })}</span> <span className="text-muted">{s.vertical}</span>
      </span>
      {f.uncertainty.xAbove20 !== undefined && (
        <span>
          <span className="num whitespace-nowrap">{formatPlusMinus(f.uncertainty.xAbove20, unitOf(f.x.unit), { digits: 1 })}</span> <span className="text-muted">{s.above20}</span>
        </span>
      )}
    </span>
  );
}

const STATUS_LABEL = { printed: s.statusPrinted, digitized: s.statusDigitized, lecture: s.statusLecture } as const;

function Section({ id, title, lead, children, aside }: { id: string; title: string; lead?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={id} className="text-lg font-bold">
          {title}
        </h2>
        {aside}
      </div>
      {lead && <p className="text-sm leading-6 text-muted">{lead}</p>}
      {children}
    </section>
  );
}

const fact = (id: string) => bookFacts.find((f) => f.id === id)!;

export function Sources() {
  const rates = coolingRateComparison();
  const boron = fact('boron-effect');
  const boronRange = boron.values.map((v) => v.value);
  const qt = quenchTimes;
  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
          <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
            <Icon name="sources" className="size-6" />
          </span>
          {t.pages.sources.title}
        </h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-muted">{s.pageLead}</p>
      </header>

      <Section id="src-items" title={s.itemsTitle} lead={s.itemsLead}>
        <div className="hidden grid-cols-[9rem_minmax(0,1fr)_11rem_8rem_12rem] gap-x-4 border-b border-hairline pb-1.5 text-xs text-muted lg:grid">
          <span>{s.colItem}</span>
          <span>{s.colTitle}</span>
          <span>{s.colPage}</span>
          <span>{s.colStatus}</span>
          <span>{s.colUncertainty}</span>
        </div>
        <ul className="divide-y divide-hairline" data-source-items>
          {ITEMS.map((it) => (
            <li key={it.key} data-item={it.key} className="grid grid-cols-1 gap-x-4 gap-y-1 py-2.5 text-[13px] leading-6 lg:grid-cols-[9rem_minmax(0,1fr)_11rem_8rem_12rem]">
              <span className="flex flex-wrap items-center gap-x-2 font-semibold">
                {it.source.document === 'book' ? sourceItemAr(it.source.id) : sourceDocumentAr(it.source)}
              </span>
              <span className="min-w-0">{it.titleAr}</span>
              <span className="min-w-0 text-muted">{sourcePagesAr(it.source)}</span>
              <span>
                <ProvenanceList items={[it.badge]} /> <span className="text-xs text-muted">{STATUS_LABEL[it.status]}</span>
              </span>
              <span className="min-w-0">
                <Uncertainty item={it} />
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="src-audit"
        title={s.auditTitle}
        lead={s.auditLead}
        aside={
          <span className="text-sm text-muted">
            {s.auditCount}: <span className="num">{formatNumber(audit.length, { digits: 0 })}</span>
          </span>
        }
      >
        <div className="grid gap-3 lg:grid-cols-2" data-audit-list>
          {audit.map((e) => (
            <AuditNote key={e.id} entry={e} />
          ))}
        </div>
      </Section>

      <Section id="src-diff" title={s.diffTitle} lead={s.diffLead}>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <div className="min-w-0 space-y-4">
            <article className="space-y-2 rounded-xl border border-hairline bg-paper/60 p-3 text-[13px] leading-6" data-diff="quench-time">
              <h3 className="font-semibold">{s.quenchTime}</h3>
              <p>{qt.descriptionAr}</p>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                <dt className="font-semibold">{s.book}</dt>
                <dd className="flex flex-wrap items-center gap-x-2">
                  {qt.book.approximate ? s.about : ''} <span className="num">{formatNumber(qt.book.minutes, { digits: 0 })}</span> {s.minutes}
                  <ProvenanceList items={[{ badge: qt.book.provenance, source: qt.book.source }]} />
                </dd>
                <dt className="font-semibold">{s.lecture}</dt>
                <dd className="flex flex-wrap items-center gap-x-2">
                  <span className="num">{formatNumber(qt.lecture.minutes, { digits: 0 })}</span> {s.minutes}
                  <ProvenanceList items={[{ badge: qt.lecture.provenance, source: qt.lecture.source }]} />
                </dd>
              </dl>
            </article>
            <article className="space-y-2 rounded-xl border border-hairline bg-paper/60 p-3 text-[13px] leading-6" data-diff="boron">
              <h3 className="font-semibold">{s.boronTitle}</h3>
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                <dt className="font-semibold">{s.book}</dt>
                <dd className="flex flex-wrap items-center gap-x-2">
                  <span className="num">{isolate(`${digits(boronRange[0]!, { digits: 3 })}–${digits(boronRange[1]!, { digits: 3 })}%`)}</span>
                  <ProvenanceList items={[{ badge: boron.provenance, source: boron.source }]} />
                </dd>
                <dt className="font-semibold">{s.lecture}</dt>
                <dd className="flex flex-wrap items-center gap-x-2">
                  <span className="num">{formatPercent(lectureAlloyingNotes.boronLevel.wt, '', { digits: 4 })}</span>
                  <ProvenanceList items={[{ badge: 'lecture', source: lectureAlloyingNotes.boronLevel.source }]} />
                </dd>
              </dl>
            </article>
          </div>
          <article className="min-w-0 space-y-2 rounded-xl border border-hairline bg-paper/60 p-3 text-[13px] leading-6" data-diff="cooling-rate">
            <h3 className="font-semibold">{s.rateTitle}</h3>
            <p className="text-xs text-muted">{s.rateLead}</p>
            <div className="grid grid-cols-[4.5rem_4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 border-b border-hairline pb-1 text-xs text-muted">
              <span>{s.colJ}</span>
              <span>{s.colMm}</span>
              <span className="flex flex-wrap items-center gap-1">
                {s.colBook} <ProvenanceList items={rates[0]!.book.provenance.filter((p) => p.badge === 'book-figure')} compact />
              </span>
              <span className="flex flex-wrap items-center gap-1">
                {s.colLecture} <ProvenanceList items={[{ badge: 'lecture', source: jominyCoolingRates.source }]} compact />
              </span>
            </div>
            <ul className="divide-y divide-hairline">
              {rates.map((row) => (
                <li key={row.J} className="grid grid-cols-[4.5rem_4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 py-1" data-rate-j={row.J}>
                  <span className="num">{formatNumber(row.J, { digits: 0 })}</span>
                  <span className="num text-muted">{formatNumber(inchesToMm(sixteenthsToInches(row.J)), { digits: 1 })}</span>
                  <span className="num">{row.book.value != null ? formatNumber(row.book.value, { digits: row.book.value < 10 ? 1 : 0 }) : <span className="font-sans text-muted">{s.outOfScale}</span>}</span>
                  <span className="num">{formatNumber(row.lecture, { digits: 1 })}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </Section>

      <Section id="src-formulas" title={s.formulasTitle} lead={s.formulasLead}>
        <div className="grid gap-3 lg:grid-cols-2">
          {METHOD_FORMULAS.map((f) => (
            <article key={f.id} className="min-w-0 space-y-2 rounded-xl border border-hairline bg-paper/60 p-3" data-formula={f.id}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="font-semibold">{s.formula[f.id]}</h3>
                <ProvenanceList items={f.provenance} />
              </div>
              <pre dir="ltr" className="num overflow-hidden rounded-lg border border-hairline bg-surface px-3 py-2 text-start text-[12.5px] leading-6 break-words whitespace-pre-wrap">
                {f.symbolic.split(' ; ').join('\n')}
              </pre>
              <p className="text-[13px] leading-6 text-muted">{formulaAr(f.symbolic)}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="src-limits" title={s.limitsTitle}>
        <ul className="list-disc space-y-1.5 ps-5 text-[14px] leading-7">
          {s.limits.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </Section>

      <Section id="src-legend" title={s.legend} lead={s.lead}>
        <ul className="divide-y divide-hairline">
          {ORDER.map((p) => (
            <li key={p} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
              <ProvenanceBadge item={{ badge: p }} />
              <span className="text-sm">{provenanceAr[p].meaning}</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
