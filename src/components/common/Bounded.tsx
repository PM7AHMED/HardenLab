/** A length result in inches (shown with mm): the value, or the bound the chart gives, in words. */
import { t } from '../../i18n/ar';
import { formatInchMm } from '../../i18n/format';
import type { Result } from '../../lib/result';

export function InchesResult({ r, inchDigits = 2, mmDigits = 1 }: { r: Result; inchDigits?: number; mmDigits?: number }) {
  if (r.value != null) return <span className="num">{formatInchMm(r.value, inchDigits, mmDigits)}</span>;
  if (r.bound?.lower !== undefined)
    return (
      <span>
        {t.grossmann.larger} <span className="num">{formatInchMm(r.bound.lower, inchDigits, mmDigits)}</span>
      </span>
    );
  if (r.bound?.upper !== undefined)
    return (
      <span>
        {t.grossmann.smaller} <span className="num">{formatInchMm(r.bound.upper, inchDigits, mmDigits)}</span>
      </span>
    );
  return <span className="text-muted">{t.grossmann.noValue}</span>;
}
