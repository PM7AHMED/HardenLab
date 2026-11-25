import type { PageId } from '../app/pages';
import { Icon, type IconName } from '../components/Icon';
import { JominyHero } from '../components/JominyHero';
import { ProvenanceList } from '../components/ProvenanceBadge';
import { bookFacts } from '../data/book/bookFacts';
import { t } from '../i18n/ar';
import { useNavStore } from '../state/navStore';

const hardenability = bookFacts.find((f) => f.id === 'hardenability-vs-hardness')!;

const ENTRIES: { key: keyof typeof t.home.entries; page: PageId; icon: IconName }[] = [
  { key: 'jominy', page: 'jominy', icon: 'jominy' },
  { key: 'composition', page: 'composition', icon: 'composition' },
  { key: 'diameter', page: 'grossmann', icon: 'bar' },
];

export function Home() {
  const go = useNavStore((s) => s.go);
  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="pt-1">
        <h1 className="text-[1.9rem] leading-tight font-bold tracking-tight sm:text-4xl">{t.home.question}</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-7 text-muted">{t.home.lead}</p>
      </header>

      <nav aria-label={t.home.question} className="grid gap-3 sm:grid-cols-3">
        {ENTRIES.map(({ key, page, icon }) => {
          const e = t.home.entries[key];
          return (
            <a
              key={key}
              href={`#/${page}`}
              onClick={(ev) => {
                ev.preventDefault();
                go(page);
              }}
              className="group flex items-start gap-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-action sm:flex-col"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-action-soft text-action">
                <Icon name={icon} className="size-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{e.title}</span>
                <span className="mt-1 block text-[13px] leading-6 text-muted">{e.body}</span>
              </span>
              <span className="hidden items-center gap-1 text-sm font-semibold text-action sm:inline-flex">
                {t.home.start}
                <Icon name="forward" className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
              </span>
            </a>
          );
        })}
      </nav>

      <JominyHero />

      <aside className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
        <h2 className="text-base font-semibold">{t.home.hardenabilityTitle}</h2>
        <p className="mt-1.5 text-[15px] leading-7">
          {hardenability.textAr} <ProvenanceList items={[{ badge: hardenability.provenance, source: hardenability.source }]} />
        </p>
      </aside>
    </div>
  );
}
