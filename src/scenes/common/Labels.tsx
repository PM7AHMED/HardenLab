/**
 * Labels are DOM, never text inside the canvas. A scene registers a 3D anchor for each label (a function that
 * writes the world position); the DOM layer registers the element. On every rendered frame the projector moves
 * each element to its anchor's screen position, clamped inside the canvas box so nothing spills or is cut.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';

export type Placement = 'above' | 'below' | 'start' | 'end';

interface Anchor {
  /** writes the world position into `out`; returns false to hide the label */
  get?: (out: Vector3) => boolean;
  el?: HTMLElement | null;
  placement: Placement;
}

export class LabelRegistry {
  anchors = new Map<string, Anchor>();
  private entry(id: string): Anchor {
    let a = this.anchors.get(id);
    if (!a) {
      a = { placement: 'above' };
      this.anchors.set(id, a);
    }
    return a;
  }
  setAnchor(id: string, get: ((out: Vector3) => boolean) | undefined, placement: Placement = 'above') {
    const a = this.entry(id);
    a.get = get;
    a.placement = placement;
  }
  setElement(id: string, el: HTMLElement | null) {
    this.entry(id).el = el;
    if (el) el.style.visibility = 'hidden';
  }
}

const Ctx = createContext<LabelRegistry | null>(null);

export function LabelProvider({ registry, children }: { registry: LabelRegistry; children: ReactNode }) {
  return <Ctx.Provider value={registry}>{children}</Ctx.Provider>;
}

export function useLabels(): LabelRegistry {
  const r = useContext(Ctx);
  if (!r) throw new Error('useLabels outside LabelProvider');
  return r;
}

export const useLabelRegistry = () => useMemo(() => new LabelRegistry(), []);

/** The DOM layer over the canvas (left-to-right box for the screen coordinates; each label is RTL inside). */
export function LabelLayer({ children }: { children: ReactNode }) {
  return (
    <div dir="ltr" aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {children}
    </div>
  );
}

/** One label; `id` ties it to the anchor a scene object registers. */
export function Label({ id, children, tone = 'plain', className = '' }: { id: string; children?: ReactNode; tone?: 'plain' | 'strong' | 'ring' | 'front'; className?: string }) {
  const registry = useLabels();
  const toneCls =
    tone === 'strong'
      ? 'border-ink/20 font-semibold'
      : tone === 'ring'
        ? 'border-indigo/50 font-semibold text-indigo'
        : tone === 'front'
          ? 'border-action/50 text-ink'
          : 'border-hairline text-ink';
  return (
    <div
      ref={(el) => registry.setElement(id, el)}
      data-scene-label={id}
      className={`absolute start-0 top-0 w-max max-w-[18rem] rounded-md border bg-surface/90 px-1.5 py-0.5 text-xs leading-5 shadow-card backdrop-blur-sm ${toneCls} ${className}`}
    >
      {/* the box itself takes the layer's left-to-right direction, so start-0 is the layer's left edge */}
      <div dir="rtl">{children}</div>
    </div>
  );
}

const v = new Vector3();
const PAD = 4;
const GAP = 8;

/**
 * Inside the Canvas: moves every registered label to its anchor on each rendered frame. Mounted last, so it runs
 * after the scene's own frame callbacks (priority 0; a positive priority would take over rendering).
 */
export function LabelProjector() {
  const registry = useLabels();
  useFrame(({ camera, size }) => {
    for (const a of registry.anchors.values()) {
      const el = a.el;
      if (!el) continue;
      if (!a.get || !a.get(v)) {
        el.style.visibility = 'hidden';
        continue;
      }
      v.project(camera);
      if (v.z > 1 || v.z < -1) {
        el.style.visibility = 'hidden';
        continue;
      }
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let left = x - w / 2;
      let top = y - h - GAP;
      if (a.placement === 'below') top = y + GAP;
      else if (a.placement === 'end') {
        left = x + GAP;
        top = y - h / 2;
      } else if (a.placement === 'start') {
        left = x - w - GAP;
        top = y - h / 2;
      }
      left = Math.min(Math.max(left, PAD), Math.max(PAD, size.width - w - PAD));
      top = Math.min(Math.max(top, PAD), Math.max(PAD, size.height - h - PAD));
      el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
      el.style.visibility = 'visible';
    }
  });
  return null;
}
