/** Current page (UI state), kept in sync with the URL hash so back/forward and reload work. */
import { create } from 'zustand';
import { hashOf, pageFromHash, type PageId } from '../app/pages';

interface NavState {
  page: PageId;
  go: (p: PageId) => void;
}

const initial = typeof location === 'undefined' ? 'home' : pageFromHash(location.hash);

export const useNavStore = create<NavState>((set) => ({
  page: initial,
  go: (p) => {
    if (typeof location !== 'undefined' && location.hash !== hashOf(p)) location.hash = hashOf(p);
    set({ page: p });
  },
}));

if (typeof window !== 'undefined')
  window.addEventListener('hashchange', () => {
    useNavStore.setState({ page: pageFromHash(location.hash) });
  });
