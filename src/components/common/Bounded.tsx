/** A length result in inches (shown with mm): the value, or the bound the chart gives, in words. */
import type { ReactNode } from 'react';
import { t } from '../../i18n/ar';
import { formatInchMm, formatQuantity } from '../../i18n/format';
import type { Result } from '../../lib/result';
import { inchesToMm } from '../../lib/units';

/** inch value on one line (with `after` beside it), the mm value on its own line under it; nothing wraps mid-value */
function Stacked({ inch, inchDigits, mmDigits, after }: { inch: number; inchDigits: number; mmDigits: number; after?: ReactNode }) {
  return (
    <span className="inline-flex flex-col align-top">
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="num whitespace-nowrap">{formatQuantity(inch, 'in', { digits: inchDigits })}</span>
        {after}
      </span>
      <span className="num text-xs font-normal whitespace-nowrap text-muted">{formatQuantity(inchesToMm(inch), 'mm', { digits: mmDigits })}</span>
    </span>
  );
}

export function InchesResult({
  r,
  inchDigits = 2,
  mmDigits = 1,
  stacked = false,
  after,
}: {
  r: Result;
  inchDigits?: number;
  mmDigits?: number;
  /** inch and mm on two lines (result boxes) */
  stacked?: boolean;
  /** shown beside the inch value when stacked (e.g. the reading uncertainty) */
  after?: ReactNode;
}) {
  const show = (inch: number) =>
    stacked ? <Stacked inch={inch} inchDigits={inchDigits} mmDigits={mmDigits} after={after} /> : <span className="num">{formatInchMm(inch, inchDigits, mmDigits)}</span>;
  if (r.value != null) return show(r.value);
  if (r.bound?.lower !== undefined)
    return (
      <span className={stacked ? 'inline-flex items-start gap-1.5' : ''}>
        {t.grossmann.larger} {show(r.bound.lower)}
      </span>
    );
  if (r.bound?.upper !== undefined)
    return (
      <span className={stacked ? 'inline-flex items-start gap-1.5' : ''}>
        {t.grossmann.smaller} {show(r.bound.upper)}
      </span>
    );
  return <span className="text-muted">{t.grossmann.noValue}</span>;
}
