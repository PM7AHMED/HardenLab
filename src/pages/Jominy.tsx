/**
 * Jominy experiment page: entry (header and readings) on the start side, the chart and the five-step
 * result beside it. Every number comes from fiveSteps() in src/lib.
 */
import { useMemo } from 'react';
import { ExperimentHeader } from '../components/jominy/ExperimentHeader';
import { ExperimentPicker } from '../components/jominy/ExperimentPicker';
import { FiveStepsView } from '../components/jominy/FiveStepsView';
import { JominyChart } from '../components/jominy/JominyChart';
import { ReadingsEntry } from '../components/jominy/ReadingsEntry';
import { IllustrativeBanner, StartCard } from '../components/jominy/StartCard';
import { Icon } from '../components/Icon';
import { JominySceneCard, SceneToggle } from '../components/scene/SceneCard';
import { jominySceneInput } from '../components/scene/sceneInputs';
import { t } from '../i18n/ar';
import { isolate } from '../i18n/format';
import { useExperimentsStore } from '../state/experimentsStore';
import { useLabStore } from '../state/labStore';
import { useNavStore } from '../state/navStore';
import { lectureExampleInput } from '../state/lectureExample';
import { useActiveExperiment, useFiveSteps } from '../state/useActiveExperiment';
import { bookCurves } from '../state/bookCurves';
import { useSceneStore } from '../state/sceneStore';
import type { Experiment } from '../state/experimentsStore';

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

/** The 3D scene card: the open experiment's readings, or a read-only book curve the student picks. */
function SceneBlock({ e }: { e: Experiment | null }) {
  const bookCurveId = useSceneStore((s) => s.bookCurveId);
  const setBookCurve = useSceneStore((s) => s.setBookCurve);
  const input = useMemo(() => jominySceneInput(e, bookCurveId), [e, bookCurveId]);
  const extra =
    input.source === 'book' ? (
      <label className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-xs font-semibold text-muted">{t.scene.jominy.bookCurve}</span>
        <select
          value={input.bookCurveId ?? ''}
          onChange={(ev) => setBookCurve(ev.target.value)}
          className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 outline-none transition-colors duration-300 focus:border-action"
        >
          {bookCurves.map((c) => (
            <option key={c.id} value={c.id}>
              {isolate(c.steel)}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted">{t.scene.jominy.noReadings}</span>
      </label>
    ) : null;
  return <JominySceneCard input={input} extra={extra} />;
}

export function Jominy() {
  const e = useActiveExperiment();
  const steps = useFiveSteps(e);
  const update = useExperimentsStore((s) => s.update);
  const { showBookCurves, showBand, setBarExperiment } = useLabStore();
  const go = useNavStore((s) => s.go);
  const add = useExperimentsStore((s) => s.add);
  const remove = useExperimentsStore((s) => s.remove);
  const setActive = useLabStore((s) => s.setActive);
  const empty = !e || e.readings.length === 0;
  const tryExample = () => setActive(add(lectureExampleInput()));
  const removeExperiment = (id: string) => {
    remove(id);
    setActive(null);
  };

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
        <div className="flex flex-wrap items-center gap-3">
          <SceneToggle page="jominy" />
          <ExperimentPicker active={e} />
        </div>
      </header>

      {!e ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-dashed border-hairline bg-surface/70 p-6 text-muted">{t.jominy.empty}</div>
          <StartCard onTryExample={tryExample} />
          <SceneBlock e={null} />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[22rem_minmax(0,1fr)] xl:items-start">
          {/* side column: sticky, at most the viewport height (24 px above and below); the page is the only
              scroll container except the readings list, which takes all the height left in this column */}
          <div data-side-column className="space-y-4 xl:sticky xl:top-6 xl:flex xl:h-[calc(100dvh-3rem)] xl:max-h-[calc(100dvh-3rem)] xl:flex-col xl:gap-3 xl:space-y-0">
            {e.illustrative && (
              <div className="xl:shrink-0">
                <IllustrativeBanner onRemove={() => removeExperiment(e.id)} />
              </div>
            )}
            <div className="xl:shrink-0">
              <ExperimentHeader e={e} update={(patch) => update(e.id, patch)} />
            </div>
            <ReadingsEntry readings={e.readings} steps={steps} onChange={(readings) => update(e.id, { readings })} />
          </div>
          <div className="min-w-0 space-y-5">
            {empty && <StartCard onTryExample={tryExample} />}
            <SceneBlock e={e} />
            <section className="rounded-2xl border border-hairline bg-surface p-4 shadow-card">
              <h2 className="mb-2 font-semibold">{t.jominy.chart.title}</h2>
              <JominyChart steps={steps} showBookCurves={showBookCurves} showBand={showBand} controls={<OverlayToggles />} />
            </section>
            {!empty && (
              <FiveStepsView
                steps={steps}
                illustrative={e.illustrative === true}
                onChooseH={(quenchKey) => update(e.id, { quenchKey })}
                onOpenBar={() => {
                  setBarExperiment(e.id);
                  go('bar');
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
