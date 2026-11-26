/**
 * 3D cut of a quenched round bar (desktop only, loaded on demand by src/components/scene/SceneCard.tsx).
 * A round bar rests on a stand and is sliced: the cut face shows the radial hardness colours and the dashed
 * 50% martensite ring exactly as barHardness() gives them (src/lib/scene.ts sectionScene), and the slice that
 * was cut off lies in front of it. Changing the diameter or the medium morphs the section over 0.6 s
 * (no animation with prefers-reduced-motion). Labels are DOM; every number comes from src/lib.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line, type CameraControlsImpl } from '@react-three/drei';
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, type BufferAttribute, type Group, type Mesh } from 'three';
import { useReducedMotion } from '../components/common/useReducedMotion';
import { ProvenanceList } from '../components/ProvenanceBadge';
import type { BarSceneCase, BarSectionSceneProps } from '../components/scene/sceneInputs';
import { t } from '../i18n/ar';
import { digits, formatInchMm, formatQuantity, isolate } from '../i18n/format';
import type { BarPosition } from '../lib/bar';
import { lerpSection, type SectionScene } from '../lib/scene';
import { inchesToMm } from '../lib/units';
import { hardnessColor, HALF_MARTENSITE_COLOR, RAMP_STOPS } from '../theme/ramp';
import { Label, LabelLayer, LabelProvider, useLabelRegistry, type LabelRegistry } from './common/Labels';
import { useOwned } from './common/resources';
import { Controls, Stage, useTokens } from './common/Stage';

const MORPH_S = 0.6;
const SLICE_S = 0.8;
const SEG = 96;
/** colour of a radius neither Figure 6.10 nor the readings cover (not a hardness) */
const NOT_COVERED = '#9aa1a9';
const STEEL = { color: '#a9b1ba', metalness: 0.9, roughness: 0.3 } as const;
const PAINT = { color: '#c4ccd5', metalness: 0.05, roughness: 0.75 } as const;
const BLOCK_H = 0.6;
/** each Figure 6.10 position gets its own spoke on the face, so the four labels do not overlap */
const SPOKE: Record<BarPosition, { angle: number; placement: 'above' | 'below' | 'start' | 'end' }> = {
  centre: { angle: 0, placement: 'below' },
  r12: { angle: Math.PI / 2, placement: 'above' },
  r34: { angle: (200 * Math.PI) / 180, placement: 'start' },
  surface: { angle: (340 * Math.PI) / 180, placement: 'end' },
};

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const lengthOf = (R: number) => Math.max(2.6, 3 * R);

/** Concentric rings of vertices (one ring per radial sample) so the colours follow the engine's profile. */
function faceGeometry(rs: readonly number[]): BufferGeometry {
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  for (const r of rs)
    for (let k = 0; k < SEG; k++) {
      const a = (k / SEG) * Math.PI * 2;
      pos.push(r * Math.cos(a), r * Math.sin(a), 0);
      nrm.push(0, 0, 1);
      col.push(1, 1, 1);
    }
  for (let j = 0; j < rs.length - 1; j++)
    for (let k = 0; k < SEG; k++) {
      const a = j * SEG + k;
      const b = j * SEG + ((k + 1) % SEG);
      const c = (j + 1) * SEG + k;
      const d = (j + 1) * SEG + ((k + 1) % SEG);
      index.push(a, c, b, b, c, d);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}

const colour = new Color();
function paintFace(g: BufferGeometry, s: SectionScene) {
  const attr = g.getAttribute('color') as BufferAttribute;
  s.radial.forEach((sample, j) => {
    colour.set(sample.hrc == null ? NOT_COVERED : hardnessColor(sample.hrc));
    for (let k = 0; k < SEG; k++) attr.setXYZ(j * SEG + k, colour.r, colour.g, colour.b);
  });
  attr.needsUpdate = true;
}

const UNIT_CIRCLE: [number, number, number][] = Array.from({ length: 129 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  return [Math.cos(a), Math.sin(a), 0];
});

/** what one bar shows right now (moving towards its target during the morph) */
interface CaseLive {
  x: number;
  shown: SectionScene;
  from: SectionScene;
  to: SectionScene;
  start: number;
  sliceStart: number;
}

interface CaseRefs {
  root: Group | null;
  body: Group | null;
  blocks: Group | null;
  face: Mesh | null;
  ring: Group | null;
  slice: Group | null;
  sliceRing: Group | null;
  markers: Record<string, Mesh | null>;
}

function BarCase({ refs, faceGeo, halo }: { refs: CaseRefs; faceGeo: BufferGeometry; halo: string }) {
  const geos = useOwned(
    () => {
      const body = new CylinderGeometry(1, 1, 1, SEG, 1, true);
      body.rotateX(Math.PI / 2);
      body.translate(0, 0, -0.5);
      const slice = new CylinderGeometry(1, 1, 1, SEG);
      return { body, slice };
    },
    (g) => Object.values(g),
    [],
  );
  const ringLines = (
    <>
      <Line points={UNIT_CIRCLE} color={halo} lineWidth={4.5} transparent opacity={0.85} />
      <Line points={UNIT_CIRCLE} color={HALF_MARTENSITE_COLOR} lineWidth={2.4} dashed dashSize={0.12} gapSize={0.075} />
    </>
  );
  return (
    <group ref={(g) => void (refs.root = g)}>
      {/* stand */}
      <group ref={(g) => void (refs.blocks = g)}>
        {[-0.25, -0.75].map((f) => (
          <mesh key={f} position={[0, BLOCK_H / 2, f]}>
            <boxGeometry args={[1, BLOCK_H, 1]} />
            <meshStandardMaterial {...PAINT} />
          </mesh>
        ))}
      </group>
      {/* the bar: body, back end and the cut face */}
      <group ref={(g) => void (refs.body = g)}>
        <mesh geometry={geos.body}>
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh position={[0, 0, -1]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[1, SEG]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      </group>
      <mesh ref={(m) => void (refs.face = m)} geometry={faceGeo}>
        <meshStandardMaterial vertexColors roughness={0.55} metalness={0.08} />
      </mesh>
      <group ref={(g) => void (refs.ring = g)}>{ringLines}</group>
      {(['centre', 'r12', 'r34', 'surface'] as const).map((p) => (
        <mesh key={p} ref={(m) => void (refs.markers[p] = m)}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} metalness={0} />
        </mesh>
      ))}
      {/* the slice that was cut off, lying with its cut face up */}
      <group ref={(g) => void (refs.slice = g)}>
        <mesh geometry={geos.slice}>
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh geometry={faceGeo} position={[0, 0.501, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshStandardMaterial vertexColors roughness={0.55} metalness={0.08} />
        </mesh>
        <group ref={(g) => void (refs.sliceRing = g)} rotation={[-Math.PI / 2, 0, 0]}>
          {ringLines}
        </group>
      </group>
    </group>
  );
}

function placeCase(live: CaseLive, refs: CaseRefs, s: SectionScene, sliceK: number, faceGeo: BufferGeometry) {
  const R = s.radiusIn;
  const L = lengthOf(R);
  const axisY = BLOCK_H + R;
  if (refs.root) refs.root.position.set(live.x, 0, 0);
  if (refs.blocks)
    refs.blocks.children.forEach((b, i) => {
      b.scale.set(1.3 * R * 2, 1, 0.35 * R + 0.25);
      b.position.z = (i === 0 ? -0.25 : -0.75) * L;
    });
  if (refs.body) {
    refs.body.position.set(0, axisY, 0);
    refs.body.scale.set(R, R, L);
  }
  if (refs.face) {
    refs.face.position.set(0, axisY, 0.001);
    refs.face.scale.set(R, R, 1);
  }
  const ringR = s.ring.rIn;
  if (refs.ring) {
    refs.ring.visible = ringR != null;
    refs.ring.position.set(0, axisY, 0.004 + 0.002 * R);
    if (ringR != null) refs.ring.scale.set(ringR, ringR, 1);
  }
  for (const p of s.points) {
    const m = refs.markers[p.position];
    if (!m) continue;
    const a = SPOKE[p.position].angle;
    const rr = p.rFraction * R;
    m.position.set(rr * Math.cos(a), axisY + rr * Math.sin(a), 0.01 + 0.004 * R);
    m.scale.setScalar(0.035 + 0.02 * R);
    m.visible = p.hrc != null;
  }
  // slice: starts as the end of the bar, slides forward and tips over onto its back
  if (refs.slice) {
    const th = 0.12 * R + 0.06;
    const k = ease(sliceK);
    const restX = 1.55 * R + 0.5;
    const restZ = 1.1 * R + 0.5;
    refs.slice.scale.set(R, th, R);
    // standing: axis along Z at the bar end; lying: axis vertical
    refs.slice.rotation.set((Math.PI / 2) * (1 - k), 0, 0);
    refs.slice.position.set(restX * k, axisY * (1 - k) + (th / 2) * k + Math.sin(Math.PI * k) * 0.3 * R, (th / 2 + 0.02) * (1 - k) + restZ * k);
  }
  if (refs.sliceRing) {
    refs.sliceRing.visible = ringR != null;
    refs.sliceRing.position.set(0, 0.503, 0);
    if (ringR != null) refs.sliceRing.scale.set(ringR / R, ringR / R, 1);
  }
  paintFace(faceGeo, s);
}

function Driver({ cases, lives, refs, faces, reducedRef, controlsRef }: { cases: BarSceneCase[]; lives: Map<string, CaseLive>; refs: Map<string, CaseRefs>; faces: Map<string, BufferGeometry>; reducedRef: { current: boolean }; controlsRef: { current: CameraControlsImpl | null } }) {
  const invalidate = useThree((s) => s.invalidate);
  const clock = useThree((s) => s.clock);
  const size = useThree((s) => s.size);
  const lastFrame = useRef('');

  // a new target: start the morph from what is shown now
  useEffect(() => {
    const now = clock.getElapsedTime();
    for (const c of cases) {
      const l = lives.get(c.key);
      if (l && l.to !== c.section) {
        l.from = l.shown;
        l.to = c.section;
        l.start = reducedRef.current ? -Infinity : now;
      }
    }
    invalidate();
  }, [cases, lives, clock, invalidate, reducedRef]);

  useFrame(() => {
    const now = clock.getElapsedTime();
    let busy = false;
    for (const c of cases) {
      const l = lives.get(c.key);
      const r = refs.get(c.key);
      const g = faces.get(c.key);
      if (!l || !r || !g) continue;
      if (!Number.isFinite(l.sliceStart)) l.sliceStart = reducedRef.current ? -Infinity : now;
      const k = (now - l.start) / MORPH_S;
      const sk = (now - l.sliceStart) / SLICE_S;
      l.shown = k >= 1 ? l.to : lerpSection(l.from, l.to, ease(k));
      placeCase(l, r, l.shown, Math.min(1, Math.max(0, sk)), g);
      if (k < 1 || sk < 1) busy = true;
    }
    // frame the largest bar (smoothly unless motion is reduced)
    const Rm = Math.max(...cases.map((c) => c.section.radiusIn), 0.2);
    const span = cases.length > 1 ? Math.abs((lives.get(cases[0]!.key)?.x ?? 0) - (lives.get(cases[1]!.key)?.x ?? 0)) : 0;
    const aspect = size.width / Math.max(1, size.height);
    const key = `${Rm.toFixed(3)}:${span.toFixed(3)}:${aspect.toFixed(2)}`;
    if (key !== lastFrame.current) {
      const first = lastFrame.current === '';
      lastFrame.current = key;
      // the bars, their stands and the slices in front of them all stay in the frame (fov 32°)
      const w = span + 3.4 * Rm + 2;
      const h = 2.6 * Rm + 1.6;
      const tanHalf = Math.tan((16 * Math.PI) / 180);
      const d = Math.max(w / 2 / (tanHalf * aspect), h / 2 / tanHalf) * 1.3 + 1.2;
      const ty = BLOCK_H + Rm * 0.55;
      const tz = Rm * 0.35;
      void controlsRef.current?.setLookAt(d * 0.4, ty + d * 0.36, tz + d * 0.84, 0, ty, tz, !first && !reducedRef.current);
    }
    if (busy) invalidate();
  });
  return null;
}

function useCaseAnchors(registry: LabelRegistry, cases: BarSceneCase[], lives: Map<string, CaseLive>) {
  useEffect(() => {
    for (const c of cases) {
      const live = () => lives.get(c.key);
      registry.setAnchor(`cap-${c.key}`, (out) => {
        const l = live();
        if (!l) return false;
        const R = l.shown.radiusIn;
        return !!out.set(l.x, BLOCK_H + 2 * R + 0.12, -lengthOf(R) * 0.5);
      });
      registry.setAnchor(`ring-${c.key}`, (out) => {
        const l = live();
        if (!l || l.shown.ring.rIn == null) return false;
        const R = l.shown.radiusIn;
        // upper right of the ring, away from the four position labels
        const a = Math.PI * 0.27;
        return !!out.set(l.x + l.shown.ring.rIn * Math.cos(a), BLOCK_H + R + l.shown.ring.rIn * Math.sin(a), 0.01);
      }, 'end');
      for (const p of ['centre', 'r12', 'r34', 'surface'] as const)
        registry.setAnchor(
          `pt-${c.key}-${p}`,
          (out) => {
            const l = live();
            const pt = l?.shown.points.find((x) => x.position === p);
            if (!l || !pt || pt.hrc == null) return false;
            const R = l.shown.radiusIn;
            const a = SPOKE[p].angle;
            return !!out.set(l.x + pt.rFraction * R * Math.cos(a), BLOCK_H + R + pt.rFraction * R * Math.sin(a), 0.01);
          },
          SPOKE[p].placement,
        );
    }
  }, [registry, cases, lives]);
}

const MEDIUM_AR = { water: t.bar.water, oil: t.bar.oil } as const;

export default function BarSectionScene({ cases }: BarSectionSceneProps) {
  const registry = useLabelRegistry();
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const tokens = useTokens();
  const controlsRef = useRef<CameraControlsImpl | null>(null);

  // side by side when two bars are compared (the first on the start side, as the panels below)
  const Rm = Math.max(...cases.map((c) => c.section.radiusIn), 0.2);
  const spacing = cases.length > 1 ? 2 * Rm + 2.2 + 1.6 * Rm : 0;
  const xs = cases.map((_, i) => (cases.length > 1 ? (i === 0 ? spacing / 2 : -spacing / 2) : 0));

  const lives = useMemo(() => new Map<string, CaseLive>(), []);
  const refs = useMemo(() => new Map<string, CaseRefs>(), []);
  cases.forEach((c, i) => {
    const l = lives.get(c.key);
    if (!l) lives.set(c.key, { x: xs[i]!, shown: c.section, from: c.section, to: c.section, start: -Infinity, sliceStart: NaN });
    else l.x = xs[i]!;
    if (!refs.has(c.key)) refs.set(c.key, { root: null, body: null, blocks: null, face: null, ring: null, slice: null, sliceRing: null, markers: {} });
  });
  for (const k of [...lives.keys()]) if (!cases.some((c) => c.key === k)) lives.delete(k);

  const faceKey = cases.map((c) => `${c.key}:${c.section.radial.length}`).join('|');
  const faces = useOwned(
    () => new Map(cases.map((c) => [c.key, faceGeometry(c.section.radial.map((s) => s.rFraction))])),
    (m) => [...m.values()],
    [faceKey],
  );
  useCaseAnchors(registry, cases, lives);

  const s = t.scene.bar;
  return (
    <LabelProvider registry={registry}>
      <div className="space-y-3" data-scene="bar">
        <header className="space-y-1">
          <h2 className="font-semibold">{s.title}</h2>
          <p className="text-sm leading-6 text-muted">{s.lead}</p>
        </header>
        <div className="relative h-[30rem] overflow-hidden rounded-xl border border-hairline bg-paper/60">
          <Stage camera={{ position: [3, 3, 7] }}>
            <Controls ref={controlsRef} minPolar={0.4} maxPolar={1.4} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, -2]}>
              <circleGeometry args={[80, 96]} />
              <meshStandardMaterial color={tokens.hairline} roughness={1} metalness={0} />
            </mesh>
            {/* 1 in reference ruler */}
            <group position={[-(spacing / 2 + Rm * 1.4 + 1.6), 0.03, Rm + 0.8]}>
              <mesh position={[0.5, 0, 0]}>
                <boxGeometry args={[1, 0.05, 0.12]} />
                <meshStandardMaterial color={tokens.ink} roughness={0.6} />
              </mesh>
              {[0, 1].map((x) => (
                <mesh key={x} position={[x, 0.06, 0]}>
                  <boxGeometry args={[0.03, 0.14, 0.14]} />
                  <meshStandardMaterial color={tokens.ink} roughness={0.6} />
                </mesh>
              ))}
            </group>
            <RulerAnchor registry={registry} x={-(spacing / 2 + Rm * 1.4 + 1.6) + 0.5} z={Rm + 0.8} />
            {cases.map((c) => (
              <BarCase key={c.key} refs={refs.get(c.key)!} faceGeo={faces.get(c.key)!} halo={tokens.surface} />
            ))}
            <Driver cases={cases} lives={lives} refs={refs} faces={faces} reducedRef={reducedRef} controlsRef={controlsRef} />
          </Stage>
          <LabelLayer>
            <Label id="ruler">
              <span className="text-muted">{s.ruler}</span> <span className="num">{formatInchMm(1, 0, 1)}</span>
            </Label>
            {cases.map((c) => (
              <CaseLabels key={c.key} c={c} />
            ))}
          </LabelLayer>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
          <li className="flex items-center gap-2">
            <RampSwatch />
            {t.ramp.legend} <span className="num">{isolate('65 → 20 HRC')}</span>
          </li>
          <li className="flex items-center gap-2">
            <svg width="26" height="10" aria-hidden="true">
              <line x1="1" y1="5" x2="25" y2="5" stroke="var(--indigo)" strokeWidth="2" strokeDasharray="6 4" />
            </svg>
            {t.bar.ring}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-2.5 rounded-sm" style={{ background: NOT_COVERED }} />
            {s.notCovered}
          </li>
          <li>{s.morph}</li>
          <li>{t.scene.hint}</li>
        </ul>
        <ul className="space-y-1 text-xs">
          {cases.map((c) => (
            <li key={c.key} className="flex flex-wrap items-center gap-x-2 gap-y-1" data-scene-case={c.key} data-ring-r-in={c.section.ring.rIn ?? ''}>
              <span className="font-semibold">{MEDIUM_AR[c.medium]}</span>
              <span className="num">{formatInchMm(c.section.diameterIn, 3, 1)}</span>
              <span className="text-muted">·</span>
              {c.section.ring.rIn != null ? (
                <span>
                  {t.bar.ring}: <span className="num">{formatInchMm(c.section.ring.rIn, 3, 1)}</span>
                </span>
              ) : (
                <span className="text-muted">{s.noRing}</span>
              )}
              <ProvenanceList items={c.provenance} compact />
            </li>
          ))}
        </ul>
      </div>
    </LabelProvider>
  );
}

/** the hardness ramp, 65 HRC to 20 HRC (drawn left to right like the section legend) */
function RampSwatch() {
  return (
    <svg width="64" height="10" direction="ltr" aria-hidden="true">
      <defs>
        <linearGradient id="scene-ramp">
          {RAMP_STOPS.map((r, i) => (
            <stop key={r.hrc} offset={i / (RAMP_STOPS.length - 1)} stopColor={r.hex} />
          ))}
        </linearGradient>
      </defs>
      <rect x="0" y="1" width="64" height="8" rx="2" fill="url(#scene-ramp)" />
    </svg>
  );
}

function RulerAnchor({ registry, x, z }: { registry: LabelRegistry; x: number; z: number }) {
  useEffect(() => registry.setAnchor('ruler', (out) => !!out.set(x, 0.1, z), 'above'), [registry, x, z]);
  return null;
}

function CaseLabels({ c }: { c: BarSceneCase }) {
  return (
    <>
      <Label id={`cap-${c.key}`} tone="strong">
        {MEDIUM_AR[c.medium]} <span className="num">{isolate(`D = ${digits(c.section.diameterIn, { digits: 3 })} in`)}</span>
      </Label>
      {c.section.ring.rIn != null && (
        <Label id={`ring-${c.key}`} tone="ring">
          <span className="num">{isolate(`r50 = ${digits(c.section.ring.rIn, { digits: 2 })} in (${digits(inchesToMm(c.section.ring.rIn), { digits: 1 })} mm)`)}</span>
        </Label>
      )}
      {c.section.points.map((p) =>
        p.hrc == null ? null : (
          <Label key={p.position} id={`pt-${c.key}-${p.position}`}>
            <span className="num">{formatQuantity(p.hrc, 'HRC', { digits: 1 })}</span>
          </Label>
        ),
      )}
    </>
  );
}
