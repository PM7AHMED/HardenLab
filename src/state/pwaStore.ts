import { create } from 'zustand';

interface PwaState {
  needRefresh: boolean;
  offlineReady: boolean;
  update: (() => Promise<void>) | null;
  setNeedRefresh: (update: () => Promise<void>) => void;
  setOfflineReady: () => void;
  dismiss: () => void;
}

export const usePwaStore = create<PwaState>((set) => ({
  needRefresh: false,
  offlineReady: false,
  update: null,
  setNeedRefresh: (update) => set({ needRefresh: true, update }),
  setOfflineReady: () => set({ offlineReady: true }),
  dismiss: () => set({ needRefresh: false, offlineReady: false }),
}));
