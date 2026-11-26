/**
 * One entry of the book audit (src/data/audit.ts): the printed value, the expected value, the figure reading
 * when there is one, the reason and the page. Printed values are shown exactly as printed, never corrected.
 */
import { audit, type AuditEntry } from '../data/audit';
import { allFigures } from '../data/book';
import { figureProvenance } from '../lib/figureCurve';
import type { ProvenanceItem } from '../lib/result';
import { t } from '../i18n/ar';
import { digits, isolate, sourceItemAr, sourcePagesAr } from '../i18n/format';
import { ProvenanceList } from './ProvenanceBadge';

export const auditEntry = (id: string): AuditEntry | undefined => audit.find((a) => a.id === id);

/** a printed or expected value: its Arabic display when the data gives one, else the value itself (isolated) */
function shown(v: number | string | null, arText: string | undefined): string | null {
  if (arText) return arText;
  if (v == null) return null;
  return isolate(typeof v === 'number' ? digits(v, { digits: 4 }) : v);
}

/** the badge of the audited item; a figure's badge carries that figure's reading uncertainty */
function sourceBadge(e: AuditEntry): ProvenanceItem {
  if (e.source.kind === 'figure') {
    const fig = allFigures.find((f) => f.source.id === e.source.id);
    return fig ? figureProvenance(fig) : { badge: 'book-figure', source: e.source };
  }
  return { badge: e.source.kind === 'table' ? 'book-table' : 'book-text', source: e.source };
}

export function AuditNote({ entry, compact = false }: { entry: AuditEntry; compact?: boolean }) {
  const s = t.sources;
  const printed = shown(entry.printed, entry.printedAr);
  const expected = shown(entry.expected, entry.expectedAr);
  return (
    <article
      data-audit-id={entry.id}
      className={`min-w-0 rounded-xl border bg-surface text-[13px] leading-6 ${entry.severity === 'major' ? 'border-warn/40' : 'border-hairline'} ${compact ? 'p-2.5' : 'p-3.5'}`}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="font-semibold">{s.category[entry.category]}</span>
        <span className={`rounded-full px-2 py-0.5 ${entry.severity === 'major' ? 'bg-warn/10 text-warn' : 'bg-paper text-muted'}`}>{s.severity[entry.severity]}</span>
        <span className="text-muted">{s.status[entry.status]}</span>
        {entry.source.kind !== 'text' && (
          <>
            <span className="text-muted">·</span>
            <span className="text-muted">{sourceItemAr(entry.source.id)}</span>
          </>
        )}
        <ProvenanceList items={[sourceBadge(entry)]} />
      </div>
      <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
        <dt className="text-muted">{s.auditPrinted}</dt>
        <dd className={`min-w-0 break-words ${entry.printedAr ? '' : 'num'}`} data-audit-printed>
          {printed}
        </dd>
        <dt className="text-muted">{s.auditExpected}</dt>
        <dd className={`min-w-0 break-words ${entry.expectedAr || expected == null ? '' : 'num'}`}>{expected ?? <span className="text-muted">{s.noExpected}</span>}</dd>
        {entry.measured && (
          <>
            <dt className="text-muted">{s.auditMeasured}</dt>
            <dd className="num min-w-0">{isolate(`${digits(entry.measured.value, { digits: 3 })} ± ${digits(entry.measured.uncertainty, { digits: 3 })}`)}</dd>
          </>
        )}
        <dt className="text-muted">{s.auditPage}</dt>
        <dd className="min-w-0">{sourcePagesAr(entry.source)}</dd>
      </dl>
      <p className="mt-2 text-[13px] leading-6">
        <span className="text-muted">{s.auditReason}: </span>
        {entry.reasonAr}
      </p>
    </article>
  );
}
