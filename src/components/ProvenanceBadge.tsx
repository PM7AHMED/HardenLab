/**
 * Provenance pill (CLAUDE.md): one small pill per source of a value. Clicking it opens a popover with
 * the source, printed page and PDF page, the formula ('computed', in Arabic and in symbols) and the reading uncertainty
 * (digitized values).
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Provenance } from '../data/types';
import { provenanceAr, t } from '../i18n/ar';
import { formatPlusMinus, isolate, sourceDocumentAr, sourceItemAr, sourcePagesAr } from '../i18n/format';
import { formulaAr } from '../i18n/formula';
import type { ProvenanceItem } from '../lib/result';

const PILL: Record<Provenance, string> = {
  'book-table': 'border-ink/25 bg-surface text-ink',
  'book-text': 'border-ink/20 bg-paper text-ink',
  'book-figure': 'border-teal/40 bg-teal/10 text-teal',
  lecture: 'border-sand/70 bg-sand/15 text-warn',
  computed: 'border-action/35 bg-action-soft text-action',
  input: 'border-ink/30 border-dashed bg-paper text-ink',
  illustrative: 'border-dashed border-muted/60 bg-transparent text-muted',
};

const DOT: Record<Provenance, string> = {
  'book-table': 'bg-ink',
  'book-text': 'bg-ink/55',
  'book-figure': 'bg-teal',
  lecture: 'bg-sand',
  computed: 'bg-action',
  input: 'bg-ink/60',
  illustrative: 'bg-muted',
};

const POPOVER_WIDTH = 304; // px, 19rem
const MARGIN = 8;

/**
 * Items that would show identical pills (same kind, same document and page) become one group, in the order
 * they first appear, so two identical badges never stand side by side; exact duplicates are dropped.
 */
export function groupProvenance(items: readonly ProvenanceItem[]): ProvenanceItem[][] {
  const groups = new Map<string, ProvenanceItem[]>();
  for (const it of items) {
    const key = `${it.badge}|${it.source?.document ?? ''}|${it.source?.printedPage ?? ''}`;
    const g = groups.get(key) ?? [];
    if (!g.some((x) => JSON.stringify(x) === JSON.stringify(it))) g.push(it);
    groups.set(key, g);
  }
  return [...groups.values()];
}

/** What one source item adds to the popover: source and pages, uncertainty, formula, note. */
function ItemDetails({ item }: { item: ProvenanceItem }) {
  const u = item.uncertainty;
  const fAr = item.formula ? formulaAr(item.formula) : null;
  return (
    <>
      {item.source && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted">{t.provenance.source}</dt>
          <dd>
            {sourceDocumentAr(item.source)}، {sourceItemAr(item.source.id)}
          </dd>
          <dt className="text-muted">{t.provenance.pages}</dt>
          <dd>{sourcePagesAr(item.source)}</dd>
        </dl>
      )}
      {u && (u.x > 0 || u.y > 0) && (
        <div>
          <div className="text-muted">{t.provenance.uncertainty}</div>
          <ul className="num">
            {u.x > 0 && (
              <li>
                {formatPlusMinus(u.x, u.xUnit, { digits: 2 })} <span className="font-sans">{t.provenance.uncertaintyX}</span>
              </li>
            )}
            {u.y > 0 && (
              <li>
                {formatPlusMinus(u.y, u.yUnit, { digits: 2 })} <span className="font-sans">{t.provenance.uncertaintyY}</span>
              </li>
            )}
          </ul>
        </div>
      )}
      {item.formula && (
        <div>
          <div className="text-muted">{t.provenance.formula}</div>
          {fAr && <p>{fAr}</p>}
          <code dir="ltr" className={`num block rounded bg-paper px-2 py-1 text-[12px] break-words ${fAr ? 'mt-1 text-muted' : ''}`}>
            {item.formula}
          </code>
        </div>
      )}
      {item.noteAr && (
        <div>
          <div className="text-muted">{t.provenance.note}</div>
          <p>{item.noteAr}</p>
        </div>
      )}
    </>
  );
}

/** The kind (label and meaning) once, then the details of every item behind this pill. */
function PopoverBody({ items }: { items: readonly ProvenanceItem[] }) {
  const b = provenanceAr[items[0]!.badge];
  return (
    <div className="space-y-2.5 text-[13px] leading-6">
      <div>
        <div className="flex items-center gap-2 font-semibold">
          <span className={`inline-block size-2 rounded-full ${DOT[items[0]!.badge]}`} aria-hidden="true" />
          {b.label}
        </div>
        <p className="text-muted">{b.meaning}</p>
      </div>
      {items.map((item, i) => (
        <div key={i} data-popover-item className={`space-y-2.5 ${i > 0 ? 'border-t border-hairline pt-2.5' : ''}`}>
          <ItemDetails item={item} />
        </div>
      ))}
    </div>
  );
}

/** `compact`: a small coloured dot instead of the pill (dense tables); same label, same popover */
export function ProvenanceBadge({ item, extra = [], compact = false }: { item: ProvenanceItem; extra?: readonly ProvenanceItem[]; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; start: number; width: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useCallback(() => setOpen(false), []);

  const place = useCallback(() => {
    const b = btn.current;
    if (!b) return;
    const r = b.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const width = Math.min(POPOVER_WIDTH, vw - 2 * MARGIN);
    const rtl = getComputedStyle(b).direction === 'rtl';
    // align the popover's start edge with the pill's start edge, kept inside the viewport
    let start = rtl ? vw - r.right : r.left;
    start = Math.max(MARGIN, Math.min(start, vw - width - MARGIN));
    const h = pop.current?.offsetHeight ?? 0;
    let top = r.bottom + 6;
    if (h && top + h > vh - MARGIN && r.top - 6 - h > MARGIN) top = r.top - 6 - h;
    setPos({ top, start, width });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!pop.current?.contains(n) && !btn.current?.contains(n)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        btn.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    // second pass once the popover has its height
    const raf = requestAnimationFrame(place);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      cancelAnimationFrame(raf);
    };
  }, [open, close, place]);

  const label = provenanceAr[item.badge].label;
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="dialog"
        aria-label={`${t.provenance.label}: ${label}`}
        data-badge={item.badge}
        data-count={extra.length ? extra.length + 1 : undefined}
        onClick={() => setOpen((o) => !o)}
        title={compact ? `${label}${item.source ? ` · ${t.provenance.pageShort} ${isolate(String(item.source.printedPage))}` : ''}` : undefined}
        className={
          compact
            ? `grid size-4 shrink-0 place-items-center rounded-full border align-middle transition-[filter,transform] duration-300 hover:scale-110 ${PILL[item.badge]}`
            : `inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-px align-middle text-[10.5px] leading-4 font-medium whitespace-nowrap transition-colors duration-300 hover:brightness-95 ${PILL[item.badge]}`
        }
      >
        <span className={`${compact ? 'size-2' : 'size-1.5'} rounded-full ${DOT[item.badge]}`} aria-hidden="true" />
        {!compact && label}
        {!compact && item.source && (
          <span className="opacity-80">
            {t.provenance.pageShort} <span className="num">{isolate(String(item.source.printedPage))}</span>
          </span>
        )}
      </button>
      {open &&
        createPortal(
          <div
            ref={pop}
            id={id}
            role="dialog"
            aria-label={`${t.provenance.label}: ${label}`}
            dir="rtl"
            className="anim-fade fixed z-50 rounded-xl border border-hairline bg-surface p-3.5 text-ink shadow-card"
            style={{ top: pos?.top ?? -9999, insetInlineStart: pos?.start ?? 0, width: pos?.width ?? POPOVER_WIDTH }}
          >
            <PopoverBody items={[item, ...extra]} />
          </div>,
          document.body,
        )}
    </>
  );
}

/** All badges of a value, in order. */
export function ProvenanceList({
  items,
  className = '',
  compact = false,
  nowrap = false,
}: {
  items: readonly ProvenanceItem[];
  className?: string;
  compact?: boolean;
  /** keep the pills on one line */
  nowrap?: boolean;
}) {
  return (
    <span data-prov-list className={`inline-flex items-center ${compact ? 'gap-0.5' : 'gap-1'} ${compact || nowrap ? 'flex-nowrap' : 'flex-wrap'} ${className}`}>
      {groupProvenance(items).map((g, i) => (
        <ProvenanceBadge key={`${g[0]!.badge}-${g[0]!.source?.id ?? ''}-${i}`} item={g[0]!} extra={g.slice(1)} compact={compact} />
      ))}
    </span>
  );
}
