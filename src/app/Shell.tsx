import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { RAMP_STOPS } from '../theme/ramp';
import { Icon } from '../components/Icon';
import { t } from '../i18n/ar';
import { useNavStore } from '../state/navStore';
import { usePwaStore } from '../state/pwaStore';
import { THEME_MODES, useThemeStore } from '../state/themeStore';
import { MAIN_PAGES, MORE_PAGES, PAGES, hashOf, type PageId } from './pages';

function Logo() {
  // a small Jominy bar coloured by the hardness ramp (hard at the quenched end, below)
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" className="size-7 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          {RAMP_STOPS.map((s, i) => (
            <stop key={s.hrc} offset={i / (RAMP_STOPS.length - 1)} stopColor={s.hex} />
          ))}
        </linearGradient>
      </defs>
      <rect x="8" y="2" width="8" height="16" rx="1.5" fill={`url(#${id})`} />
      <path d="M12 20v2.5" stroke="var(--action)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ThemeToggle() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const labelId = useId();
  return (
    <div className="mt-auto border-t border-hairline px-2 pt-4">
      <div id={labelId} className="mb-2 text-xs font-semibold text-muted">
        {t.theme.label}
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-3 gap-1 rounded-xl border border-hairline bg-paper p-1">
        {THEME_MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            title={m === 'system' ? t.theme.systemHint : undefined}
            onClick={() => setMode(m)}
            className={`rounded-lg px-2 py-1.5 text-xs transition-colors duration-300 ${
              mode === m ? 'bg-surface font-semibold text-ink shadow-card' : 'text-muted hover:text-ink'
            }`}
          >
            {t.theme[m]}
          </button>
        ))}
      </div>
    </div>
  );
}

function NavLink({ id, active, variant, onNavigate }: { id: PageId; active: boolean; variant: 'rail' | 'bar' | 'sheet'; onNavigate?: () => void }) {
  const go = useNavStore((s) => s.go);
  const label = variant === 'bar' ? t.pages[id].short : t.pages[id].title;
  const base = 'transition-colors duration-300';
  const cls =
    variant === 'bar'
      ? `${base} flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 pt-2 pb-1.5 text-[11px] leading-tight ${active ? 'text-action' : 'text-muted hover:text-ink'}`
      : `${base} flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] ${active ? 'bg-action-soft font-semibold text-action' : 'text-ink hover:bg-paper'}`;
  return (
    <a
      href={hashOf(id)}
      aria-current={active ? 'page' : undefined}
      className={cls}
      onClick={(e) => {
        e.preventDefault();
        go(id);
        onNavigate?.();
      }}
    >
      <Icon name={id} className={variant === 'bar' ? 'size-6' : 'size-5 shrink-0'} />
      <span className="truncate">{label}</span>
    </a>
  );
}

function MoreSheet({ open, onClose, page }: { open: boolean; onClose: () => void; page: PageId }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('a')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="anim-backdrop absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={t.nav.moreTitle}
        className="anim-sheet absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-hairline bg-surface px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-card"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-hairline" aria-hidden="true" />
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold">{t.nav.moreTitle}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-muted hover:bg-paper" aria-label={t.nav.close}>
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label={t.nav.moreTitle} className="grid gap-1 sm:grid-cols-2">
          {MORE_PAGES.map((id) => (
            <NavLink key={id} id={id} active={page === id} variant="sheet" onNavigate={onClose} />
          ))}
        </nav>
      </div>
    </div>
  );
}

function PwaToast() {
  const { needRefresh, offlineReady, update, dismiss } = usePwaStore();
  if (!needRefresh && !offlineReady) return null;
  return (
    <div role="status" className="anim-fade fixed inset-x-4 bottom-24 z-30 mx-auto flex max-w-md items-center gap-3 rounded-xl border border-hairline bg-surface p-3 text-sm shadow-card lg:bottom-6 print:hidden">
      <span className="flex-1">{needRefresh ? t.pwa.needRefresh : t.pwa.offlineReady}</span>
      {needRefresh && update && (
        <button type="button" className="rounded-lg bg-action px-3 py-1.5 font-semibold text-action-ink" onClick={() => void update()}>
          {t.pwa.update}
        </button>
      )}
      <button type="button" className="rounded-lg px-3 py-1.5 text-muted hover:bg-paper" onClick={dismiss}>
        {t.pwa.dismiss}
      </button>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const page = useNavStore((s) => s.page);
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = useCallback(() => setMoreOpen(false), []);
  const moreActive = MORE_PAGES.includes(page);

  useEffect(() => {
    document.title = page === 'home' ? t.app.name : `${t.pages[page].title} · ${t.app.name}`;
    window.scrollTo({ top: 0 });
  }, [page]);

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:p-2">
        {t.app.skip}
      </a>

      {/* desktop: side rail on the start side */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-hairline bg-surface/90 px-3 py-5 backdrop-blur lg:flex print:hidden">
        <div className="mb-6 flex items-center gap-2 px-2">
          <Logo />
          <div className="min-w-0">
            <div className="truncate font-bold leading-tight">{t.app.name}</div>
            <div className="truncate text-xs text-muted">{t.app.tagline}</div>
          </div>
        </div>
        <nav aria-label={t.nav.main} className="flex flex-col gap-0.5">
          {PAGES.map((id) => (
            <NavLink key={id} id={id} active={page === id} variant="rail" />
          ))}
        </nav>
        <ThemeToggle />
      </aside>

      <div className="min-w-0 flex-1">
        {/* phone: compact header */}
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-hairline bg-paper/85 px-4 py-2.5 backdrop-blur lg:hidden print:hidden">
          <Logo />
          <span className="truncate font-bold">{t.app.name}</span>
        </header>
        <main id="main" key={page} className="anim-fade mx-auto w-full max-w-6xl min-[1600px]:max-w-[96rem] px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12 print:max-w-none print:p-0">
          {children}
        </main>
      </div>

      {/* phone: bottom bar with the 4 main pages and 'more' */}
      <nav aria-label={t.nav.main} className="fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden">
        {MAIN_PAGES.map((id) => (
          <NavLink key={id} id={id} active={page === id} variant="bar" />
        ))}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen(true)}
          className={`flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 pt-2 pb-1.5 text-[11px] leading-tight transition-colors duration-300 ${moreActive ? 'text-action' : 'text-muted hover:text-ink'}`}
        >
          <Icon name="more" className="size-6" />
          <span>{t.nav.more}</span>
        </button>
      </nav>
      <MoreSheet open={moreOpen} onClose={closeMore} page={page} />
      <PwaToast />
    </div>
  );
}
