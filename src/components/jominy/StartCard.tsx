/**
 * Jominy page with no readings: one compact card instead of five empty step cards. It says what the page
 * does, lists the five lecture steps (titles only) and offers the lecture's illustrative example.
 */
import { lectureIllustrativeExample } from '../../data/lecture/lecture04';
import { t } from '../../i18n/ar';
import { isolate } from '../../i18n/format';
import { LECTURE_STEPS_SOURCE } from '../../lib/fiveSteps';
import { Icon } from '../Icon';
import { ProvenanceList } from '../ProvenanceBadge';

export function StartCard({ onTryExample }: { onTryExample: () => void }) {
  const s = t.jominy.steps;
  const titles = [s.s1, s.s2, s.s3, s.s4, s.s5];
  return (
    <section data-start-card aria-labelledby="start-title" className="space-y-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
      <h2 id="start-title" className="text-lg font-bold">
        {t.jominy.start.title}
      </h2>
      <p className="max-w-2xl text-sm leading-6 text-muted">{t.jominy.start.lead}</p>
      <div>
        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
          {t.jominy.start.steps}
          <ProvenanceList items={[{ badge: 'lecture', source: LECTURE_STEPS_SOURCE }]} />
        </div>
        <ol className="flex flex-wrap gap-1.5">
          {titles.map((title, i) => (
            <li key={i} className="flex items-center gap-1.5 rounded-full border border-hairline bg-paper py-1 ps-1 pe-3 text-[13px]">
              <span className="num grid size-5 place-items-center rounded-full bg-ink text-[11px] font-semibold text-surface">{isolate(String(i + 1))}</span>
              {title}
            </li>
          ))}
        </ol>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-hairline pt-3">
        <button
          type="button"
          data-try-example
          onClick={onTryExample}
          className="rounded-xl bg-action px-4 py-2 text-sm font-semibold text-action-ink shadow-card transition-[filter] duration-300 hover:brightness-110"
        >
          {t.jominy.start.tryExample}
        </button>
        <span className="flex flex-wrap items-center gap-1.5 text-xs leading-5 text-muted">
          {t.jominy.start.tryHint}
          <ProvenanceList items={[{ badge: lectureIllustrativeExample.provenance, source: lectureIllustrativeExample.source }]} />
        </span>
      </div>
    </section>
  );
}

/** Shown above an illustrative experiment: what it is, and a one-click remove. */
export function IllustrativeBanner({ onRemove }: { onRemove: () => void }) {
  return (
    <div data-illustrative-banner role="note" className="flex items-center gap-2 rounded-xl border border-dashed border-muted/60 bg-paper px-3 py-1.5 text-[13px] leading-5">
      <ProvenanceList items={[{ badge: lectureIllustrativeExample.provenance, source: lectureIllustrativeExample.source, noteAr: lectureIllustrativeExample.descriptionAr }]} compact />
      <span className="min-w-0 flex-1">{t.jominy.example.banner}</span>
      <button
        type="button"
        data-remove-example
        onClick={onRemove}
        aria-label={t.jominy.example.remove}
        title={t.jominy.example.remove}
        className="grid size-7 shrink-0 place-items-center rounded-lg border border-hairline text-muted transition-colors duration-300 hover:border-warn hover:text-warn"
      >
        <Icon name="close" className="size-4" />
      </button>
    </div>
  );
}
