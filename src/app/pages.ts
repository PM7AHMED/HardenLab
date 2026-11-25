/** The app's pages, in menu order. The first four are the phone bottom bar's main pages. */
export const PAGES = ['home', 'jominy', 'bar', 'grossmann', 'composition', 'factors', 'select', 'sources', 'report'] as const;
export type PageId = (typeof PAGES)[number];

export const MAIN_PAGES: readonly PageId[] = PAGES.slice(0, 4);
export const MORE_PAGES: readonly PageId[] = PAGES.slice(4);

export const isPageId = (s: string): s is PageId => (PAGES as readonly string[]).includes(s);

/** '#/jominy' -> 'jominy'; anything unknown -> 'home' */
export function pageFromHash(hash: string): PageId {
  const id = hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  return isPageId(id) ? id : 'home';
}

export const hashOf = (p: PageId): string => (p === 'home' ? '#/' : `#/${p}`);
