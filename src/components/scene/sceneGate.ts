/**
 * The only door to src/scenes (React Three Fiber, three.js, drei). Phones never pass it: the scenes are loaded
 * with a dynamic import, and only when the window is at least 1024 px wide, the student turned the 3D view on
 * and the browser can create a WebGL context. No other module may import src/scenes or three
 * (src/components/scene/importGraph.test.tsx).
 */
import { useEffect, useState } from 'react';

/** the desktop breakpoint of the shell (Tailwind 'lg') */
export const DESKTOP_QUERY = '(min-width: 1024px)';

export const isDesktop = (): boolean => typeof window !== 'undefined' && window.matchMedia?.(DESKTOP_QUERY).matches === true;

/** true while the window is at least 1024 px wide (false on the server and in tests) */
export function useDesktop(): boolean {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.(DESKTOP_QUERY);
    if (!m) return;
    setDesktop(m.matches);
    const on = () => setDesktop(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return desktop;
}

let webglCache: boolean | null = null;

/** Can this browser create a WebGL context? Checked once, the probe context is released at once. */
export function hasWebGL(): boolean {
  if (webglCache != null) return webglCache;
  if (typeof document === 'undefined') return false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null;
    webglCache = gl != null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webglCache = false;
  }
  return webglCache;
}

export type GateState = 'off' | 'phone' | 'no-webgl' | 'load';

/** What the scene slot does: nothing, nothing (phone), the no-WebGL note, or load the scene module. */
export function gate({ enabled, desktop, webgl }: { enabled: boolean; desktop: boolean; webgl: () => boolean }): GateState {
  if (!desktop) return 'phone';
  if (!enabled) return 'off';
  return webgl() ? 'load' : 'no-webgl';
}

/* the dynamic imports: the only references to src/scenes in the app */
export const loadJominyScene = () => import('../../scenes/JominyScene');
export const loadBarSectionScene = () => import('../../scenes/BarSectionScene');
