import type { ReactNode } from 'react';
import type { PageId } from '../app/pages';
import { Icon } from '../components/Icon';
import { t } from '../i18n/ar';
import { useNavStore } from '../state/navStore';

export function Placeholder({ page, children }: { page: PageId; children?: ReactNode }) {
  const go = useNavStore((s) => s.go);
  return (
    <div className="space-y-4">
      <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
        <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
          <Icon name={page} className="size-6" />
        </span>
        {t.pages[page].title}
      </h1>
      {children}
      <div className="rounded-2xl border border-dashed border-hairline bg-surface/70 p-6 text-muted">
        <p>{t.placeholder.lead}</p>
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            go('home');
          }}
          className="mt-3 inline-block font-semibold text-action"
        >
          {t.placeholder.back}
        </a>
      </div>
    </div>
  );
}
