/** Report page: pick an experiment, fill the student's fields, then print or save as PDF (A4, light theme). */
import { ExperimentPicker } from '../components/jominy/ExperimentPicker';
import { Icon } from '../components/Icon';
import { ReportView } from '../components/report/ReportView';
import { t } from '../i18n/ar';
import { useExperimentsStore } from '../state/experimentsStore';
import { useLabStore } from '../state/labStore';
import { useActiveExperiment, useFiveSteps } from '../state/useActiveExperiment';

export function Report() {
  const e = useActiveExperiment();
  const steps = useFiveSteps(e);
  const update = useExperimentsStore((s) => s.update);
  const { showBookCurves, showBand } = useLabStore();
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
          <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
            <Icon name="report" className="size-6" />
          </span>
          {t.pages.report.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <ExperimentPicker active={e} allowEdit={false} />
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-action px-4 py-1.5 font-semibold text-action-ink transition-[filter] duration-300 hover:brightness-110"
            title={t.report.printHint}
          >
            {t.report.print}
          </button>
        </div>
      </header>
      <ReportView
        key={e?.id ?? 'none'}
        experiment={e}
        steps={steps}
        showBookCurves={showBookCurves}
        showBand={showBand}
        onChange={e ? (patch) => update(e.id, patch) : undefined}
      />
    </div>
  );
}
