/** Experiment header: name, steel, carbon %, grain size (optional) and the hardness scale (HRC). */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { t } from '../../i18n/ar';
import type { Experiment, ExperimentInput } from '../../state/experimentsStore';
import { ProvenanceList } from '../ProvenanceBadge';
import { NumberField } from './NumberField';

const field = 'w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 outline-none transition-colors duration-300 focus:border-action';

function Labelled({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid min-w-0 content-start gap-1 text-xs text-muted">
      <span>
        {label}
        {hint && <span className="ms-1 opacity-80">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

/** a text field committed on blur, so typing does not write the store on every key */
function TextField({ value, onCommit, placeholder }: { value: string; onCommit: (v: string) => void; placeholder?: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <input
      type="text"
      value={draft}
      placeholder={placeholder}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onCommit(draft)}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className={`${field} text-ink`}
    />
  );
}

export function ExperimentHeader({ e, update }: { e: Experiment; update: (patch: ExperimentInput) => void }) {
  const uid = useId();
  const h = t.jominy.header;
  return (
    <section aria-labelledby={`${uid}-t`} className="rounded-2xl border border-hairline bg-surface p-4 shadow-card xl:px-4 xl:py-3">
      <div className="flex items-center gap-2">
        <h2 id={`${uid}-t`} className="font-semibold">
          {h.title}
        </h2>
        <ProvenanceList items={[{ badge: 'input' }]} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 xl:mt-2 xl:gap-x-3 xl:gap-y-2">
        <div className="col-span-2 xl:col-span-1">
          <Labelled label={h.name}>
            <TextField value={e.name} onCommit={(name) => update({ name })} />
          </Labelled>
        </div>
        <div className="col-span-2 xl:col-span-1">
          <Labelled label={h.steel}>
            <TextField value={e.steel} onCommit={(steel) => update({ steel })} placeholder={h.steelHint.replace(/[⁦⁩]/g, '')} />
          </Labelled>
        </div>
        <Labelled label={h.carbon}>
          <NumberField
            value={e.carbonWt}
            onCommit={(carbonWt) => update({ carbonWt })}
            validate={(v) => v > 0 && v < 2.5}
            invalidLabel={h.invalid}
            className="w-full text-ink"
          />
        </Labelled>
        <Labelled label={h.grain} hint={h.grainHint}>
          <NumberField
            value={e.grainSize}
            onCommit={(grainSize) => update({ grainSize })}
            validate={(v) => v > 0 && v < 20}
            invalidLabel={h.invalid}
            shownDigits={1}
            className="w-full text-ink"
          />
        </Labelled>
        <div className="col-span-2 flex items-center justify-between gap-2 text-xs text-muted">
          <span>{h.scale}</span>
          <span className="font-semibold text-ink">{h.scaleValue}</span>
        </div>
      </div>
    </section>
  );
}
