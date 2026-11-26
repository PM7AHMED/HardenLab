import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App.tsx';
import { usePwaStore } from './state/pwaStore.ts';
import { bindTheme } from './state/themeStore.ts';
import { bindScrollState } from './app/scrollState.ts';

bindTheme();
bindScrollState();

// registerType 'prompt': a new version is installed only after the user accepts it
const updateSW = registerSW({
  onNeedRefresh() {
    usePwaStore.getState().setNeedRefresh(() => updateSW(true));
  },
  onOfflineReady() {
    usePwaStore.getState().setOfflineReady();
  },
});

const root = document.getElementById('root');
if (!root) throw new Error('missing #root');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
