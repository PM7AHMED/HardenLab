/** The bar page until its own phase: it already knows which Jominy curve the lab handed to it. */
import { experimentLabel } from '../components/jominy/ExperimentPicker';
import { t } from '../i18n/ar';
import { formatNumber } from '../i18n/format';
import { useExperimentsStore } from '../state/experimentsStore';
import { useLabStore } from '../state/labStore';
import { Placeholder } from './Placeholder';

export function BarPending() {
  const id = useLabStore((s) => s.barExperimentId);
  const e = useExperimentsStore((s) => s.experiments.find((x) => x.id === id));
  return (
    <Placeholder page="bar">
      {e && (
        <p data-bar-curve={e.id} className="rounded-xl border border-hairline bg-surface p-4 text-sm">
          <span className="text-muted">{t.bar.fromJominy}: </span>
          <span className="font-semibold">{experimentLabel(e)}</span> ({t.jominy.steps.readingsCount} {formatNumber(e.readings.length, { digits: 0 })})
        </p>
      )}
    </Placeholder>
  );
}
