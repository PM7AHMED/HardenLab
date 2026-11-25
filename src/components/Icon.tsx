/** Simple stroked icons on a 24 px grid (decorative; the label carries the meaning). */
import type { PageId } from '../app/pages';

export type IconName = PageId | 'more' | 'forward' | 'close' | 'drop';

const PATHS: Record<IconName, string> = {
  home: 'M4 11 12 4l8 7M6 9.5V20h4.5v-5h3v5H18V9.5',
  // a Jominy bar standing on its quenched end, with a jet below
  jominy: 'M10 3h4v13h-4zM12 18.5v2.5M9.5 21h5',
  // a round part and its radius
  bar: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 12h9M12 12m-4 0a4 4 0 1 0 8 0 4 4 0 0 0-8 0',
  grossmann: 'M4 20V4M4 20h16M6 17c4 0 6-9 13-11',
  composition: 'M9 3h6M10 3v6l-5 9.5A1.7 1.7 0 0 0 6.5 21h11a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9',
  factors: 'M5 4v16M12 4v16M19 4v16M3 8h4M10 15h4M17 10h4',
  select: 'M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11',
  sources: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z',
  report: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  // in RTL the reading direction points to the left
  forward: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
};

export function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
