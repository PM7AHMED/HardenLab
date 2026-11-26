/**
 * The 'عرض ثلاثي الأبعاد' switch and the card that holds a 3D scene. Desktop only (>= 1024 px): on a phone
 * neither is rendered and src/scenes is never requested. Without WebGL (or if the scene fails) the card shows an
 * Arabic note and the page keeps its SVG drawings and charts.
 */
import { Component, lazy, Suspense, type ReactNode } from 'react';
import { t } from '../../i18n/ar';
import { useSceneStore, type ScenePage } from '../../state/sceneStore';
import { gate, hasWebGL, loadBarSectionScene, loadJominyScene, useDesktop } from './sceneGate';
import type { BarSectionSceneProps, JominySceneProps } from './sceneInputs';

const JominyScene = lazy(loadJominyScene);
const BarSectionScene = lazy(loadBarSectionScene);

/** The switch, shown on desktop only. */
export function SceneToggle({ page }: { page: ScenePage }) {
  const desktop = useDesktop();
  const on = useSceneStore((s) => s.show[page]);
  const setShow = useSceneStore((s) => s.setShow);
  if (!desktop) return null;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      data-scene-toggle={page}
      onClick={() => setShow(page, !on)}
      className="flex shrink-0 items-center gap-2 rounded-xl border border-hairline bg-surface px-3 py-2 text-sm shadow-card transition-colors duration-300 hover:border-action"
    >
      <span aria-hidden="true" className={`relative inline-block h-5 w-9 rounded-full transition-colors duration-300 ${on ? 'bg-action' : 'bg-hairline'}`}>
        <span
          className={`absolute top-0.5 size-4 rounded-full bg-surface shadow transition-[inset-inline-start] duration-300 ${on ? 'start-[1.125rem]' : 'start-0.5'}`}
        />
      </span>
      {t.scene.toggle}
    </button>
  );
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <SceneNote text={t.scene.failed} /> : this.props.children;
  }
}

function SceneNote({ text }: { text: string }) {
  return (
    <p role="note" data-scene-note className="rounded-lg border border-sand/60 bg-sand/10 p-3 text-sm leading-6">
      {text}
    </p>
  );
}

function SceneLoading() {
  return (
    <div className="grid h-[30rem] place-items-center rounded-xl border border-dashed border-hairline text-sm text-muted" role="status">
      {t.scene.loading}
    </div>
  );
}

function SceneSlot({ page, extra, children }: { page: ScenePage; extra?: ReactNode; children: ReactNode }) {
  const desktop = useDesktop();
  const enabled = useSceneStore((s) => s.show[page]);
  const state = gate({ enabled, desktop, webgl: hasWebGL });
  if (state === 'off' || state === 'phone') return null;
  return (
    <section data-scene-card={page} aria-label={page === 'jominy' ? t.scene.jominy.title : t.scene.bar.title} className="anim-fade min-w-0 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
      {state === 'no-webgl' ? (
        <SceneNote text={t.scene.noWebgl} />
      ) : (
        <div className="space-y-3">
          {extra}
          <SceneBoundary>
            <Suspense fallback={<SceneLoading />}>{children}</Suspense>
          </SceneBoundary>
        </div>
      )}
    </section>
  );
}

export function JominySceneCard({ extra, ...props }: JominySceneProps & { extra?: ReactNode }) {
  return (
    <SceneSlot page="jominy" extra={extra}>
      <JominyScene {...props} />
    </SceneSlot>
  );
}

export function BarSceneCard(props: BarSectionSceneProps) {
  return (
    <SceneSlot page="bar">
      <BarSectionScene {...props} />
    </SceneSlot>
  );
}
