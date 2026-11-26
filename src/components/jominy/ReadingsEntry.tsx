/**
 * Fast keyboard entry of Jominy readings: type the HRC and press Enter; the position then moves one step
 * (1/16 in, or 1/32 in near the quenched end as the book describes on p.114). Positions may be typed in
 * J (1/16 in) or mm and are stored in inches. Arabic digits are accepted, and a block pasted from a
 * spreadsheet is read line by line. The validation warnings of analyse() are shown beside the reading
 * they concern; nothing is removed automatically.
 */
import { useId, useRef, useState, type ClipboardEvent } from 'react';
import { t } from '../../i18n/ar';
import { digits, formatNumber } from '../../i18n/format';
import { bandCheck, bandProvenance } from '../../lib/band';
import { readingStepProvenance, type FiveSteps } from '../../lib/fiveSteps';
import { inchesToPosition, isBlockPaste, nextPositionIn, parseNumber, parsePastedReadings, positionToInches, stepInches, type PositionInputUnit } from '../../lib/readingsInput';
import type { EngineWarning } from '../../lib/result';
import { inchesToMm, inchesToSixteenths } from '../../lib/units';
import type { Reading } from '../../state/experimentsStore';
import { useLabStore } from '../../state/labStore';
import { Icon } from '../Icon';
import { ProvenanceList } from '../ProvenanceBadge';
import { NumberField } from './NumberField';

const unitDigits = (u: PositionInputUnit) => (u === 'mm' ? 2 : 3);

function Warn({ w }: { w: EngineWarning }) {
  return <li className={w.level === 'warning' ? 'text-warn' : 'text-muted'}>{w.messageAr}</li>;
}

export function ReadingsEntry({ readings, steps, onChange }: { readings: Reading[]; steps: FiveSteps; onChange: (r: Reading[]) => void }) {
  const uid = useId();
  const { positionUnit: unit, halfStep, showBand, setPositionUnit, setHalfStep } = useLabStore();
  const hrcRef = useRef<HTMLInputElement>(null);
  const [posOverride, setPosOverride] = useState<number | null>(null);
  const [hrcText, setHrcText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pasteNote, setPasteNote] = useState<string | null>(null);

  const nextIn = posOverride ?? nextPositionIn(readings, halfStep);
  const sorted = [...readings].sort((a, b) => a.positionIn - b.positionIn);

  const add = () => {
    const hrc = parseNumber(hrcText);
    if (hrc == null) {
      setError(t.jominy.readings.badHrc);
      return;
    }
    const next = [...readings, { positionIn: nextIn, hrc }];
    onChange(next);
    setHrcText('');
    setError(null);
    setPasteNote(null);
    setPosOverride(Math.round((nextIn + stepInches(halfStep)) * 1e9) / 1e9);
    hrcRef.current?.focus();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text');
    if (!isBlockPaste(text)) return;
    e.preventDefault();
    const res = parsePastedReadings(text, unit, nextIn, halfStep);
    if (res.readings.length) {
      onChange([...readings, ...res.readings]);
      const last = Math.max(...res.readings.map((r) => r.positionIn));
      setPosOverride(Math.round((last + stepInches(halfStep)) * 1e9) / 1e9);
    }
    setHrcText('');
    setError(null);
    setPasteNote(
      `${t.jominy.readings.pasted} ${formatNumber(res.readings.length, { digits: 0 })}` +
        (res.skipped ? `؛ ${t.jominy.readings.skipped}: ${formatNumber(res.skipped, { digits: 0 })}` : ''),
    );
  };

  const updateAt = (i: number, patch: Partial<Reading>) => {
    const target = sorted[i]!;
    onChange(readings.map((r) => (r === target ? { ...r, ...patch } : r)));
  };
  const removeAt = (i: number) => {
    const target = sorted[i]!;
    onChange(readings.filter((r) => r !== target));
    setPosOverride(null);
  };

  const unitLabel = unit === 'mm' ? t.jominy.readings.unitMm : t.jominy.readings.unitJ;

  return (
    <section aria-labelledby={`${uid}-t`} data-readings-card className="rounded-2xl border border-hairline bg-surface p-4 shadow-card xl:flex xl:min-h-0 xl:flex-1 xl:flex-col xl:px-4 xl:py-3">
      <div className="xl:shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${uid}-t`} className="font-semibold">
          {t.jominy.readings.title}
        </h2>
        <div role="radiogroup" aria-label={t.jominy.readings.unit} className="inline-flex rounded-lg border border-hairline bg-paper p-0.5 text-xs">
          {(['sixteenths', 'mm'] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              onClick={() => {
                setPositionUnit(u);
              }}
              className={`rounded-md px-2.5 py-1 transition-colors duration-300 ${unit === u ? 'bg-surface font-semibold text-ink shadow-card' : 'text-muted hover:text-ink'}`}
            >
              {u === 'mm' ? t.jominy.readings.unitMm : t.jominy.readings.unitJ}
            </button>
          ))}
        </div>
      </div>

      <label className="mt-3 flex items-center gap-2 text-sm xl:mt-2">
        <input
          type="checkbox"
          checked={halfStep}
          onChange={(e) => {
            setHalfStep(e.target.checked);
            setPosOverride(null);
          }}
          className="size-4 accent-[var(--action)]"
        />
        <span>{t.jominy.readings.halfStep}</span>
        <ProvenanceList items={readingStepProvenance} compact />
      </label>

      {/* fast entry */}
      <form
        className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 xl:mt-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="grid gap-1 text-xs text-muted">
          <span>
            {t.jominy.readings.position} {unitLabel}
          </span>
          <NumberField
            value={Math.round(inchesToPosition(nextIn, unit) * 1e6) / 1e6}
            shownDigits={unitDigits(unit)}
            allowEmpty={false}
            validate={(v) => v >= 0}
            invalidLabel={t.jominy.readings.badPosition}
            onCommit={(v) => {
              if (v != null) setPosOverride(positionToInches(v, unit));
              hrcRef.current?.focus();
            }}
            onPaste={onPaste}
            className="w-full text-ink"
          />
        </label>
        <label className="grid gap-1 text-xs text-muted">
          <span>{t.jominy.readings.hrc}</span>
          <input
            ref={hrcRef}
            type="text"
            inputMode="decimal"
            dir="ltr"
            autoComplete="off"
            value={hrcText}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${uid}-hint`}
            onChange={(e) => setHrcText(e.target.value)}
            onPaste={onPaste}
            className={`num w-full rounded-lg border bg-surface px-2.5 py-1.5 text-start text-ink outline-none transition-colors duration-300 focus:border-action ${error ? 'border-warn' : 'border-hairline'}`}
          />
        </label>
        <button type="submit" className="rounded-lg bg-action px-4 py-1.5 font-semibold text-action-ink transition-[filter] duration-300 hover:brightness-110">
          {t.jominy.readings.add}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-1 text-xs text-warn">
          {error}
        </p>
      )}
      {/* how to type and paste: one line, opened on demand (keeps the room for the readings list) */}
      <details className="group mt-2 text-xs leading-5 text-muted">
        <summary className="cursor-pointer transition-colors duration-300 hover:text-ink">{t.jominy.readings.hintToggle}</summary>
        <p id={`${uid}-hint`} className="mt-1">
          {t.jominy.readings.hint}
        </p>
      </details>
      {pasteNote && (
        <p role="status" className="mt-1 text-xs text-action">
          {pasteNote}
        </p>
      )}

      {/* general validation warnings */}
      {steps.generalWarnings.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-lg border border-sand/60 bg-sand/10 p-2.5 text-xs leading-5">
          {steps.generalWarnings.map((w, i) => (
            <Warn key={i} w={w} />
          ))}
        </ul>
      )}

      </div>

      {/* readings: on wide screens the list fills the rest of the sticky column and scrolls inside it */}
      {sorted.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t.jominy.readings.empty}</p>
      ) : (
        <div data-readings-list className="mt-3 max-h-[28rem] overflow-auto xl:max-h-none xl:min-h-0 xl:flex-1">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 bg-surface text-xs text-muted">
              <tr className="border-b border-hairline">
                <th className="py-1 text-start font-medium">{t.jominy.readings.index}</th>
                <th className="py-1 text-start font-medium">{unitLabel}</th>
                <th className="py-1 text-start font-medium">{unit === 'mm' ? t.jominy.readings.unitJ : t.jominy.readings.unitMm}</th>
                <th className="py-1 text-start font-medium">{t.jominy.readings.hrc}</th>
                {showBand && <th className="py-1 text-start font-medium">{t.jominy.readings.band}</th>}
                <th className="py-1">
                  <span className="sr-only">{t.jominy.readings.remove}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => {
                const row = steps.readings[i];
                const warnings = row?.warnings ?? [];
                const band = showBand ? bandCheck(r.positionIn, r.hrc) : null;
                const other = unit === 'mm' ? formatNumber(inchesToSixteenths(r.positionIn), { digits: 2 }) : formatNumber(inchesToMm(r.positionIn), { digits: 2 });
                return (
                  <tr key={`${r.positionIn}-${i}`} className={`border-b border-hairline align-top last:border-b-0 ${warnings.length ? 'bg-sand/10' : ''}`}>
                    <td className="num py-1.5 pe-1.5 text-xs text-muted">{formatNumber(i + 1, { digits: 0 })}</td>
                    <td className="py-0.5 pe-1.5">
                      <NumberField
                        aria-label={`${t.jominy.readings.position} ${digits(i + 1, { digits: 0 })}`}
                        value={Math.round(inchesToPosition(r.positionIn, unit) * 1e6) / 1e6}
                        shownDigits={unitDigits(unit)}
                        allowEmpty={false}
                        validate={(v) => v >= 0}
                        onCommit={(v) => v != null && updateAt(i, { positionIn: positionToInches(v, unit) })}
                        variant="cell"
                        className="w-16 text-sm"
                      />
                    </td>
                    <td className="num py-1.5 pe-1.5 text-xs whitespace-nowrap text-muted">{other}</td>
                    <td className="py-0.5 pe-1.5">
                      <NumberField
                        aria-label={`${t.jominy.readings.hrc} ${digits(i + 1, { digits: 0 })}`}
                        value={r.hrc}
                        shownDigits={2}
                        allowEmpty={false}
                        onCommit={(v) => v != null && updateAt(i, { hrc: v })}
                        variant="cell"
                        className="w-16 text-sm font-semibold"
                      />
                      {warnings.length > 0 && (
                        <ul className="mt-1 space-y-0.5 text-[11.5px] leading-5">
                          {warnings.map((w, k) => (
                            <Warn key={k} w={w} />
                          ))}
                        </ul>
                      )}
                    </td>
                    {band && (
                      <td className="py-1.5 pe-1.5 text-[11px] whitespace-nowrap">
                        <span
                          data-band={band.status}
                          className={band.status === 'inside' ? 'text-teal' : band.status === 'edge' || band.status === 'not-covered' ? 'text-muted' : 'text-warn'}
                        >
                          {t.jominy.band[band.status]}
                        </span>
                      </td>
                    )}
                    <td className="py-0.5 text-end">
                      <button
                        type="button"
                        onClick={() => removeAt(i)}
                        aria-label={`${t.jominy.readings.remove} ${digits(i + 1, { digits: 0 })}`}
                        className="rounded-md p-0.5 text-muted transition-colors duration-300 hover:bg-paper hover:text-warn"
                      >
                        <Icon name="close" className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {sorted.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            {t.jominy.readings.nothingRemoved}
            {showBand && (
              <>
                {' '}
                <ProvenanceList items={bandProvenance} />
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.jominy.readings.confirmClear)) {
                onChange([]);
                setPosOverride(null);
              }
            }}
            className="rounded-md px-2 py-1 text-warn transition-colors duration-300 hover:bg-paper"
          >
            {t.jominy.readings.clear}
          </button>
        </div>
      )}
    </section>
  );
}
