import { ProvenanceBadge } from '../components/ProvenanceBadge';
import type { Provenance } from '../data/types';
import { provenanceAr, t } from '../i18n/ar';
import { Placeholder } from './Placeholder';

const ORDER: Provenance[] = ['book-table', 'book-text', 'book-figure', 'lecture', 'computed', 'input', 'illustrative'];

export function Sources() {
  return (
    <div className="space-y-6">
      <Placeholder page="sources" />
      <section className="rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
        <h2 className="font-semibold">{t.sources.legend}</h2>
        <p className="mt-1 text-sm text-muted">{t.sources.lead}</p>
        <ul className="mt-3 divide-y divide-hairline">
          {ORDER.map((p) => (
            <li key={p} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
              <ProvenanceBadge item={{ badge: p }} />
              <span className="text-sm">{provenanceAr[p].meaning}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
