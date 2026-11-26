/**
 * GPU resources the scenes create by hand (geometries, textures, the environment map) are tracked here and
 * disposed when the scene leaves the page. In development the live count is exposed as
 * window.__hardenlabScene.live, so leaving a page can be checked to bring it back to 0.
 */
import { useEffect, useMemo } from 'react';

interface Disposable {
  dispose: () => void;
}

let live = 0;

function report() {
  if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __hardenlabScene?: { live: number } }).__hardenlabScene = { live };
}

const tracked = new WeakMap<Disposable, { alive: boolean; dispose: () => void }>();

/** Track one resource: its dispose() is counted (once) in the live total. */
export function track<T extends Disposable>(o: T): T {
  if (tracked.has(o)) return o;
  const original = o.dispose.bind(o);
  const entry = { alive: true, dispose: original };
  tracked.set(o, entry);
  live++;
  report();
  o.dispose = () => {
    if (entry.alive) {
      entry.alive = false;
      live--;
      report();
    }
    original();
  };
  return o;
}

/** Mark a disposed resource as used again (React StrictMode mounts effects twice in development). */
function revive(o: Disposable) {
  const e = tracked.get(o);
  if (e && !e.alive) {
    e.alive = true;
    live++;
    report();
  }
}

/**
 * Resources built once for a component (with useMemo) and disposed on unmount. A disposed geometry or texture
 * is uploaded again if it is drawn after a StrictMode remount, so this is safe in development too.
 */
export function useOwned<T>(build: () => T, collect: (v: T) => Disposable[], deps: unknown[]): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(build, deps);
  useEffect(() => {
    const list = collect(value).map((d) => track(d));
    list.forEach(revive);
    return () => list.forEach((d) => d.dispose());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return value;
}

export const liveResources = (): number => live;
