/** Choose, create or delete the experiment shown on the lab and report pages. */
import { t } from '../../i18n/ar';
import { formatDate } from '../../i18n/format';
import { useExperimentsStore, type Experiment } from '../../state/experimentsStore';
import { useLabStore } from '../../state/labStore';

export const experimentLabel = (e: Experiment): string => {
  const base = e.name.trim() || `${t.store.untitled} · ${formatDate(e.createdAt)}`;
  return e.illustrative ? `${base} (${t.jominy.example.tag})` : base;
};

export function ExperimentPicker({ active, allowEdit = true }: { active: Experiment | null; allowEdit?: boolean }) {
  const experiments = useExperimentsStore((s) => s.experiments);
  const add = useExperimentsStore((s) => s.add);
  const remove = useExperimentsStore((s) => s.remove);
  const setActive = useLabStore((s) => s.setActive);

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {experiments.length > 0 && (
        <label className="flex min-w-0 items-center gap-2 text-sm">
          <span className="text-muted">{t.jominy.experiment}</span>
          <select
            value={active?.id ?? ''}
            onChange={(e) => setActive(e.target.value || null)}
            className="max-w-[16rem] min-w-0 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 outline-none transition-colors duration-300 focus:border-action"
          >
            {experiments.map((e) => (
              <option key={e.id} value={e.id}>
                {experimentLabel(e)}
              </option>
            ))}
          </select>
        </label>
      )}
      {allowEdit && (
        <button
          type="button"
          onClick={() => setActive(add({ testDate: new Date().toISOString().slice(0, 10) }))}
          className="rounded-lg border border-action px-3 py-1.5 text-sm font-semibold text-action transition-colors duration-300 hover:bg-action-soft"
        >
          {t.jominy.newExperiment}
        </button>
      )}
      {allowEdit && active && (
        <button
          type="button"
          onClick={() => {
            if (window.confirm(t.jominy.confirmDelete)) {
              remove(active.id);
              setActive(null);
            }
          }}
          className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors duration-300 hover:bg-paper hover:text-warn"
        >
          {t.jominy.deleteExperiment}
        </button>
      )}
    </div>
  );
}
