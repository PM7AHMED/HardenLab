/**
 * Jominy experiment page: entry (header and readings) on the start side, the chart and the five-step
 * result beside it. Every number comes from fiveSteps() in src/lib.
 */
import { ExperimentHeader } from '../components/jominy/ExperimentHeader';
import { ExperimentPicker } from '../components/jominy/ExperimentPicker';
import { FiveStepsView } from '../components/jominy/FiveStepsView';
import { JominyChart } from '../components/jominy/JominyChart';
import { ReadingsEntry } from '../components/jominy/ReadingsEntry';
import { Icon } from '../components/Icon';
import { t } from '../i18n/ar';
import { useExperimentsStore } from '../state/experimentsStore';
import { useLabStore } from '../state/labStore';
import { useNavStore } from '../state/navStore';
import { useActiveExperiment, useFiveSteps } from '../state/useActiveExperiment';

function OverlayToggles() {
  const { showBookCurves, showBand, setShowBookCurves, setShowBand } = useLabStore();
  return (
    <fieldset className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline pt-3 text-sm">
      <legend className="sr-only">{t.jominy.chart.overlays}</legend>
      <span className="text-xs text-muted" aria-hidden="true">
        {t.jominy.chart.overlays}
      </span>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={showBookCurves} onChange={(e) => setShowBookCurves(e.target.checked)} className="size-4 accent-[var(--action)]" />
        {t.jominy.chart.bookCurves}
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={showBand} onChange={(e) => setShowBand(e.target.checked)} className="size-4 accent-[var(--action)]" />
        {t.jominy.chart.band}
      </label>
    </fieldset>
  );
}

export function Jominy() {
  const e = useActiveExperiment();
  const steps = useFiveSteps(e);
  const update = useExperimentsStore((s) => s.update);
  const { showBookCurves, showBand, setBarExperiment } = useLabStore();
  const go = useNavStore((s) => s.go);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
            <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
              <Icon name="jominy" className="size-6" />
            </span>
            {t.pages.jominy.title}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-7 text-muted">{t.jominy.lead}</p>
        </div>
        <ExperimentPicker active={e} />
      </header>

      {!e ? (
        <div className="rounded-2xl border border-dashed border-hairline bg-surface/70 p-6 text-muted">{t.jominy.empty}</div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start">
          <div className="space-y-4">
            <ExperimentHeader e={e} update={(patch) => update(e.id, patch)} />
            <ReadingsEntry readings={e.readings} steps={steps} onChange={(readings) => update(e.id, { readings })} />
          </div>
          <div className="min-w-0 space-y-5">
            <section className="rounded-2xl border border-hairline bg-surface p-4 shadow-card">
              <h2 className="mb-2 font-semibold">{t.jominy.chart.title}</h2>
              <JominyChart steps={steps} showBookCurves={showBookCurves} showBand={showBand} controls={<OverlayToggles />} />
            </section>
            <FiveStepsView
              steps={steps}
              onChooseH={(quenchKey) => update(e.id, { quenchKey })}
              onOpenBar={() => {
                setBarExperiment(e.id);
                go('bar');
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
