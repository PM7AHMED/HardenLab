/**
 * A length typed in mm or in. The value is kept in inches (CLAUDE.md Units) and converted only through
 * src/lib/units.ts; the other unit is shown beside the field. Values outside [min, max] are refused with a message.
 */
import { t } from '../../i18n/ar';
import { formatInchMm } from '../../i18n/format';
import { inchesToMm, mmToInches } from '../../lib/units';
import type { LengthUnit } from '../../state/barStore';
import { NumberField } from '../jominy/NumberField';

export function LengthField({
  label,
  valueIn,
  unit,
  onCommit,
  min,
  max,
  invalidLabel,
}: {
  label: string;
  valueIn: number | null;
  unit: LengthUnit;
  onCommit: (inch: number) => void;
  min?: number;
  max?: number;
  invalidLabel: string;
}) {
  const shown = valueIn == null ? null : unit === 'mm' ? inchesToMm(valueIn) : valueIn;
  const toIn = (v: number) => (unit === 'mm' ? mmToInches(v) : v);
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="text-xs font-semibold text-muted">{label}</span>
      <span className="flex flex-wrap items-center gap-2">
        <NumberField
          value={shown}
          shownDigits={unit === 'mm' ? 1 : 3}
          allowEmpty={false}
          invalidLabel={invalidLabel}
          validate={(v) => {
            const inch = toIn(v);
            return inch > 0 && (min === undefined || inch >= min - 1e-9) && (max === undefined || inch <= max + 1e-9);
          }}
          onCommit={(v) => v != null && onCommit(toIn(v))}
          className="w-24"
          aria-label={`${label} (${unit === 'mm' ? t.length.mm : t.length.in})`}
        />
        <span className="num text-xs text-muted">{unit === 'mm' ? t.length.mm : t.length.in}</span>
        <span className="num text-xs text-muted">{valueIn != null && formatInchMm(valueIn, 3, 1)}</span>
      </span>
    </label>
  );
}
