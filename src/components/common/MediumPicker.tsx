/** Table 6.1 (p.113) as selectable cards: one card per quenching medium with its H; media outside Figure 6.6 are disabled. */
import { useId } from 'react';
import { table6_1 } from '../../data/book/table6_1';
import { t } from '../../i18n/ar';
import { isolate } from '../../i18n/format';
import { quenchChoices } from '../../lib/fiveSteps';
import { ProvenanceList } from '../ProvenanceBadge';
import { Expr } from './Expr';

export function MediumPicker({
  value,
  onChange,
  title = t.grossmann.table,
  compact = false,
}: {
  value: string;
  onChange: (k: string) => void;
  title?: string;
  /** narrower grid (inside a side card) */
  compact?: boolean;
}) {
  const s = t.grossmann;
  const id = useId();
  return (
    <section aria-labelledby={id} className="min-w-0 space-y-2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        <ProvenanceList items={[{ badge: 'book-table', source: table6_1.source }]} />
        <span className="text-xs text-muted">{s.tableHint}</span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className={`grid gap-2 ${compact ? 'grid-cols-2 sm:grid-cols-3 2xl:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'}`}
      >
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
