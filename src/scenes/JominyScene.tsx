/**
 * 3D Jominy end-quench test (desktop only, loaded on demand by src/components/scene/SceneCard.tsx).
 * The hot bar is placed in the fixture of Figure 6.7(a), the jet starts and a cooling front climbs the bar in
 * the order of the Figure 6.10 cooling-rate scale (schematic timing, labelled so). Then two flats are ground
 * 180° apart and the indenter steps along the measured flat; each reading appears as a DOM label and colours
 * the bar with the hardness ramp. Every number comes from src/lib; no text is drawn inside the canvas.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { CameraControlsImpl } from '@react-three/drei';
import { Color, Matrix4, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import { useReducedMotion } from '../components/common/useReducedMotion';
import { ProvenanceList } from '../components/ProvenanceBadge';
import type { JominySceneProps } from '../components/scene/sceneInputs';
import { t } from '../i18n/ar';
import { digits, formatInchMm, formatJominy, formatQuantity, isolate } from '../i18n/format';
import { coolingRateAt } from '../lib/jominy';
import {
  barColourProvenance,
  coolingFrontSchedule,
  fixtureProvenance,
  GLOW_LIMIT_BADGE,
  GLOW_LIMIT_C,
  glowAt,
  hardnessAlongBar,
  JOMINY_FIXTURE,
  type SceneReading,
} from '../lib/scene';
import { sixteenthsToInches } from '../lib/units';
import { hardnessColor } from '../theme/ramp';
import { Label, LabelLayer, LabelProvider, useLabelRegistry, type LabelRegistry } from './common/Labels';
import { Controls, Stage, useTokens } from './common/Stage';
import { Bench, DIMS, DimLines, Fixture, FLAT_Y, Specimen, TEXELS, useSpecimenTextures, Water, type BenchRefs, type SpecimenRefs, type SpecimenTextures, type WaterRefs } from './jominy/parts';
import { BENCH_X, keyTime, PHASES, poseAt, timeline, type Phase, type Pose, type Timeline } from './jominy/pose';

const F = JOMINY_FIXTURE;
const L = F.barLengthIn;
/** colour of the bar where no reading has been taken yet (steel, not a hardness) */
const UNMEASURED = '#8f979f';
/** dull red of hot steel (an emission colour of the drawing, not a hardness) */
export const GLOW_COLOUR = '#c62d10';

type View = { position: [number, number, number]; target: [number, number, number] };
const FIXTURE_VIEW: View = { position: [7.4, 3.6, 14.6], target: [0, 0.4, 0] };
const BENCH_VIEW: View = { position: [BENCH_X + 1.4, 4.8, 11.4], target: [BENCH_X, 0.95, 0] };

const look = (c: CameraControlsImpl | null, v: View, smooth: boolean) => void c?.setLookAt(...v.position, ...v.target, smooth);

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** dark scaled surface of hot steel; the red glow is emitted on top of it */
const HOT = '#3b3634';

/**
 * Both textures along the bar in one pass: the base colour (steel, the hardness ramp where readings were taken,
 * dark oxide where the bar is still hot) and the glow (dull red emission above the cooling front).
 */
function paintBar(t: SpecimenTextures, readings: readonly SceneReading[], quenchT: number | null, schedule: ReturnType<typeof coolingFrontSchedule>) {
  const colour = t.colour.image.data as Uint8Array;
  const glow = t.glow.image.data as Uint8Array;
  const bg = rgb(UNMEASURED);
  const hot = rgb(HOT);
  for (let i = 0; i < TEXELS; i++) {
    const x = ((i + 0.5) / TEXELS) * L;
    const g = quenchT == null ? 1 : glowAt(schedule, x * 16, quenchT, 1.5);
    const hrc = readings.length > 1 ? hardnessAlongBar(readings, x) : null;
    const base = hrc == null ? bg : rgb(hardnessColor(hrc));
    colour.set([0, 1, 2].map((k) => Math.round(base[k]! + (hot[k]! - base[k]!) * g)).concat(255), i * 4);
    const v = Math.round(255 * g);
    glow.set([v, v, v, 255], i * 4);
  }
  t.colour.needsUpdate = true;
  t.glow.needsUpdate = true;
}

/** shared, mutable state the label anchors read on every frame */
interface Live {
  pose: Pose | null;
  dimAlpha: Record<string, number>;
}

interface DriverProps {
  tl: Timeline;
  readings: readonly SceneReading[];
  timeRef: RefObject<number>;
  playingRef: RefObject<boolean>;
  reducedRef: RefObject<boolean>;
  invalidateRef: RefObject<() => void>;
  controlsRef: RefObject<CameraControlsImpl | null>;
  live: Live;
  textures: SpecimenTextures;
  specimen: SpecimenRefs;
  water: WaterRefs;
  bench: BenchRefs;
  dims: Record<string, Group | null>;
  frontText: RefObject<HTMLSpanElement | null>;
  onPhase: (p: Phase) => void;
  onRevealed: (n: number) => void;
  onEnd: () => void;
}

const setOpacity = (o: Group | Mesh | null, a: number, base: number) =>
  o?.traverse((c) => {
    const m = (c as Mesh).material as MeshStandardMaterial | undefined;
    if (m && 'opacity' in m) m.opacity = base * a;
  });

/** Advances the timeline while playing and applies the pose to the objects (on rendered frames only). */
function Driver(p: DriverProps) {
  const invalidate = useThree((s) => s.invalidate);
  const schedule = useMemo(coolingFrontSchedule, []);
  const positions = useMemo(() => p.readings.map((r) => r.positionIn), [p.readings]);
  const last = useRef({ revealed: -1, bench: null as boolean | null, phase: null as Phase | null, colourKey: '' });

  useEffect(() => {
    p.invalidateRef.current = invalidate;
    invalidate();
  }, [invalidate, p.invalidateRef]);

  // marks: one per reading on the measured flat (local +X), coloured with the reading's hardness
  useEffect(() => {
    const m = p.specimen.marks;
    if (!m) return;
    const mat = new Matrix4();
    const c = new Color();
    p.readings.forEach((r, i) => {
      m.setMatrixAt(i, mat.makeTranslation(FLAT_Y + 0.002, r.positionIn, 0));
      m.setColorAt(i, c.set(hardnessColor(r.hrc)));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    last.current.colourKey = '';
    invalidate();
  }, [p.readings, p.specimen, invalidate]);

  useFrame((_, dt) => {
    if (p.playingRef.current) {
      p.timeRef.current = Math.min(p.tl.total, p.timeRef.current + Math.min(dt, 1 / 20));
      if (p.timeRef.current >= p.tl.total) p.onEnd();
      else invalidate();
    }
    const pose = poseAt(p.tl, p.timeRef.current, positions, schedule);
    p.live.pose = pose;
    const { outer, roll, bar, marks } = p.specimen;
    if (outer) {
      outer.visible = pose.barVisible;
      outer.position.set(...pose.barPos);
      outer.rotation.z = pose.barTilt;
    }
    if (roll) roll.rotation.y = pose.barRoll;
    if (bar?.morphTargetInfluences) {
      bar.morphTargetInfluences[0] = pose.flatMeasured;
      bar.morphTargetInfluences[1] = pose.flatRest;
    }
    if (marks) marks.count = pose.revealed;

    // textures change only when their inputs change
    const colourKey = `${pose.revealed}:${p.readings.length}:${pose.quenchT}`;
    if (colourKey !== last.current.colourKey) {
      paintBar(p.textures, p.readings.slice(0, pose.revealed), pose.quenchT, schedule);
      last.current.colourKey = colourKey;
    }

    // water
    const { jet, crown, splash } = p.water;
    if (jet) {
      jet.visible = pose.jetOpacity > 0.01 && pose.jetHeight > 0.005;
      jet.scale.y = Math.max(pose.jetHeight, 0.001);
      setOpacity(jet, pose.jetOpacity, 0.5);
    }
    if (crown) {
      crown.visible = pose.phase === 'setup' && jet?.visible === true;
      crown.position.y = -F.orificeGapIn + pose.jetHeight;
      setOpacity(crown, pose.jetOpacity, 0.5);
    }
    if (splash) {
      splash.visible = pose.splash > 0.01;
      setOpacity(splash, pose.splash, 0.35);
    }

    // dimension lines
    for (const d of DIMS) {
      const a = d.group === 'freeJet' ? pose.freeJetDim : d.group === 'orifice' ? pose.dims : pose.barVisible ? pose.dims : 0;
      p.live.dimAlpha[d.id] = a;
      const g = p.dims[d.id];
      if (g) {
        g.visible = a > 0.02;
        setOpacity(g, a, 1);
      }
    }

    // grinder and tester
    const hx = BENCH_X - L / 2;
    const { wheel, head, tip } = p.bench;
    if (wheel) {
      wheel.visible = pose.wheelDown > 0.01;
      wheel.position.set(hx + pose.wheelX, FLAT_Y + 0.6 + (1 - pose.wheelDown) * 1.2, 0);
      if (wheel.visible) wheel.rotation.z -= dt * 18;
    }
    if (head) head.position.x = hx + pose.headX;
    if (tip) tip.position.y = FLAT_Y + pose.headLift;

    // front label text (DOM)
    const ft = p.frontText.current;
    if (ft && pose.frontJ != null) {
      const rate = coolingRateAt(pose.frontJ).value;
      ft.textContent = `${t.scene.jominy.front}: ${formatJominy(sixteenthsToInches(pose.frontJ), 1)}${rate != null ? ` · ${t.scene.jominy.rateAt} ${formatQuantity(rate, '°C/s', { digits: 0 })}` : ''}`;
    }

    // camera, phase, readings
    if (pose.bench !== last.current.bench) {
      look(p.controlsRef.current, pose.bench ? BENCH_VIEW : FIXTURE_VIEW, last.current.bench !== null && !p.reducedRef.current);
      last.current.bench = pose.bench;
    }
    if (pose.phase !== last.current.phase) {
      last.current.phase = pose.phase;
      p.onPhase(pose.phase);
    }
    if (pose.revealed !== last.current.revealed) {
      last.current.revealed = pose.revealed;
      p.onRevealed(pose.revealed);
    }
  });
  return null;
}

function useAnchors(registry: LabelRegistry, live: Live) {
  useEffect(() => {
    for (const d of DIMS)
      registry.setAnchor(
        d.id,
        (out) => (live.dimAlpha[d.id] ?? 0) > 0.5 && !!out.set(...d.anchor),
        d.id === 'barLength' || d.id === 'orifice' ? 'start' : 'end',
      );
    registry.setAnchor('front', (out) => live.pose?.frontJ != null && live.pose.frontJ > 0.2 && !!out.set(F.barDiameterIn / 2 + 0.08, live.pose.frontJ / 16, 0), 'end');
    registry.setAnchor(
      'reading',
      (out) => live.pose != null && live.pose.revealed > 0 && !!out.set(BENCH_X - L / 2 + live.pose.headX + 0.15, FLAT_Y + live.pose.headLift + 0.3, 0),
      'end',
    );
  }, [registry, live]);
}

const DIM_VALUE: Record<string, number> = {
  barLength: F.barLengthIn,
  barDiameter: F.barDiameterIn,
  orifice: F.orificeDiameterIn,
  gap: F.orificeGapIn,
  freeJet: F.freeJetIn,
};

export default function JominyScene({ input }: JominySceneProps) {
  const registry = useLabelRegistry();
  const reduced = useReducedMotion();
  const tokens = useTokens();
  const readings = input.readings.readings;
  const tl = useMemo(() => timeline(readings.length), [readings.length]);
  const textures = useSpecimenTextures();

  const [phase, setPhase] = useState<Phase>('setup');
  const [revealed, setRevealed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timeRef = useRef(0);
  const playingRef = useRef(false);
  const reducedRef = useRef(reduced);
  const invalidateRef = useRef<() => void>(() => {});
  const controlsRef = useRef<CameraControlsImpl | null>(null);
  const frontText = useRef<HTMLSpanElement | null>(null);
  const live = useMemo<Live>(() => ({ pose: null, dimAlpha: {} }), []);
  const specimen = useMemo<SpecimenRefs>(() => ({ outer: null, roll: null, bar: null, marks: null }), []);
  const water = useMemo<WaterRefs>(() => ({ jet: null, crown: null, splash: null }), []);
  const bench = useMemo<BenchRefs>(() => ({ wheel: null, head: null, tip: null }), []);
  const dims = useMemo<Record<string, Group | null>>(() => ({}), []);
  useAnchors(registry, live);

  const setPlay = (v: boolean) => {
    playingRef.current = v;
    setPlaying(v);
    invalidateRef.current();
  };
  // autoplay once; with reduced motion the scene shows the first key state and waits
  useEffect(() => {
    reducedRef.current = reduced;
    timeRef.current = reduced ? keyTime(tl, 'setup') : 0;
    setPlay(!reduced);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  useEffect(() => {
    if (timeRef.current > tl.total) timeRef.current = tl.total;
    invalidateRef.current();
  }, [tl]);

  const goPhase = (p: Phase) => {
    timeRef.current = reduced ? keyTime(tl, p) : p === 'done' ? tl.total : tl.starts[p];
    setPlay(!reduced && p !== 'done');
  };
  const nextPhase = () => {
    const i = PHASES.indexOf(phase);
    goPhase(PHASES[Math.min(PHASES.length - 1, i + 1)]!);
  };
  const restart = () => goPhase('setup');
  const togglePlay = () => {
    if (!playing && timeRef.current >= tl.total) timeRef.current = 0;
    setPlay(!playing);
  };
  const resetView = () => look(controlsRef.current, phase === 'indent' || phase === 'done' || (live.pose?.bench ?? false) ? BENCH_VIEW : FIXTURE_VIEW, !reduced);

  const s = t.scene.jominy;
  const shown = readings.slice(0, revealed);
  const lastReading = shown[shown.length - 1];
  const schedule = useMemo(coolingFrontSchedule, []);
  const sourceLabel = s.colourFrom[input.source];

  return (
    <LabelProvider registry={registry}>
      <div className="space-y-3" data-scene="jominy">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="font-semibold">{s.title}</h2>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{sourceLabel}</span>
            <ProvenanceList items={input.readings.provenance} compact />
            <ProvenanceList items={barColourProvenance} compact />
          </p>
        </header>

        <div className="relative h-[30rem] overflow-hidden rounded-xl border border-hairline bg-paper/60">
          <Stage camera={{ position: FIXTURE_VIEW.position }}>
            <Controls ref={controlsRef} />
            <mesh position={[4.5, -3.21, -1]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[16, 64]} />
              <meshStandardMaterial color={tokens.hairline} roughness={1} metalness={0} />
            </mesh>
            <Fixture />
            <Water refs={water} color={tokens.action} />
            <Specimen refs={specimen} textures={textures} maxMarks={readings.length} />
            <Bench refs={bench} />
            <DimLines color={tokens.muted} refs={dims} />
            <Driver
              tl={tl}
              readings={readings}
              timeRef={timeRef}
              playingRef={playingRef}
              reducedRef={reducedRef}
              invalidateRef={invalidateRef}
              controlsRef={controlsRef}
              live={live}
              textures={textures}
              specimen={specimen}
              water={water}
              bench={bench}
              dims={dims}
              frontText={frontText}
              onPhase={setPhase}
              onRevealed={setRevealed}
              onEnd={() => {
                playingRef.current = false;
                setPlaying(false);
              }}
            />
          </Stage>
          <LabelLayer>
            {DIMS.map((d) => (
              <Label key={d.id} id={d.id}>
                <span className="text-muted">{s.dim[d.id as keyof typeof s.dim]}</span> <span className="num">{formatInchMm(DIM_VALUE[d.id]!, 2, 1)}</span>
              </Label>
            ))}
            <Label id="front" tone="front">
              <span ref={frontText} />
            </Label>
            <Label id="reading" tone="strong">
              {lastReading && (
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block size-2.5 rounded-sm" style={{ background: hardnessColor(lastReading.hrc) }} />
                  <span className="num">{formatJominy(lastReading.positionIn)}</span>
                  <span className="num">{formatQuantity(lastReading.hrc, 'HRC', { digits: 1 })}</span>
                </span>
              )}
            </Label>
          </LabelLayer>
        </div>

        {/* controls and the phase list */}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={togglePlay} disabled={reduced} data-scene-play className="rounded-lg bg-action px-3 py-1.5 text-sm font-semibold text-action-ink transition-opacity duration-300 disabled:opacity-40">
            {playing ? t.scene.pause : t.scene.play}
          </button>
          <button type="button" onClick={restart} className="rounded-lg border border-hairline px-3 py-1.5 text-sm transition-colors duration-300 hover:border-action">
            {t.scene.restart}
          </button>
          <button type="button" onClick={nextPhase} data-scene-next className="rounded-lg border border-hairline px-3 py-1.5 text-sm transition-colors duration-300 hover:border-action">
            {t.scene.next}
          </button>
          <button type="button" onClick={resetView} className="rounded-lg px-3 py-1.5 text-sm text-muted transition-colors duration-300 hover:text-ink">
            {t.scene.resetView}
          </button>
          <span className="text-xs text-muted">{t.scene.hint}</span>
        </div>
        {reduced && <p className="text-xs text-muted">{t.scene.reducedMotion}</p>}
        <nav aria-label={t.scene.phases}>
          <ol className="grid gap-1.5 sm:grid-cols-3 xl:grid-cols-6">
            {PHASES.map((p, i) => (
              <li key={p} className="min-w-0">
                <button
                  type="button"
                  aria-current={phase === p ? 'step' : undefined}
                  data-scene-phase={p}
                  onClick={() => goPhase(p)}
                  className={`flex w-full min-w-0 items-start gap-1.5 rounded-lg border px-2 py-1.5 text-start text-xs leading-5 transition-colors duration-300 ${
                    phase === p ? 'border-action bg-action-soft font-semibold text-action' : 'border-hairline text-muted hover:text-ink'
                  }`}
                >
                  <span className="num shrink-0">{i + 1}</span>
                  <span className="min-w-0">{s.phase[p]}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <p className="text-sm leading-6" data-scene-phase-note>
          {s.phaseNote[phase]}
        </p>

        {/* readings taken so far (each one also appears as a label in the scene) */}
        <section aria-label={s.readings} className="min-w-0">
          <h3 className="mb-1.5 text-xs font-semibold text-muted">{s.readings}</h3>
          <ol className="flex flex-wrap gap-1.5" data-scene-readings>
            {shown.map((r) => (
              <li key={r.positionIn} data-scene-reading={r.positionIn} className="anim-fade flex items-center gap-1.5 rounded-md border border-hairline bg-paper px-1.5 py-0.5 text-xs">
                <span aria-hidden="true" className="inline-block size-2.5 rounded-sm" style={{ background: hardnessColor(r.hrc) }} />
                <span className="num">{formatJominy(r.positionIn)}</span>
                <span className="num font-semibold">{formatQuantity(r.hrc, 'HRC', { digits: 1 })}</span>
              </li>
            ))}
          </ol>
          {input.readings.offBar > 0 && (
            <p className="mt-1 text-xs text-muted">
              {s.offBar} <span className="num">{formatQuantity(input.readings.offBar, '', { digits: 0 })}</span>
            </p>
          )}
        </section>

        <ul className="space-y-1 border-t border-hairline pt-2 text-xs leading-5 text-muted">
          <li className="flex flex-wrap items-center gap-x-1.5">
            <span>{s.schematic}</span>
            <ProvenanceList items={schedule.provenance} compact />
          </li>
          <li className="flex flex-wrap items-center gap-x-1.5">
            <span>{s.toScale}</span>
            <ProvenanceList items={fixtureProvenance.slice(0, 1)} compact />
          </li>
          <li className="flex flex-wrap items-center gap-x-1.5">
            <span>
              {s.dim.flatDepth} <span className="num">{formatInchMm(F.flatDepthIn, 2, 2)}</span>، {s.dim.flatAngle} <span className="num">{isolate(`${digits(F.flatAngleDeg, { digits: 0 })}°`)}</span>
            </span>
            <ProvenanceList items={fixtureProvenance.slice(1)} compact />
          </li>
          <li className="flex flex-wrap items-center gap-x-1.5">
            <span aria-hidden="true" className="inline-block h-2.5 w-4 rounded-sm" style={{ background: GLOW_COLOUR, opacity: 0.8 }} />
            <span>
              {s.glow} <span className="num">{formatQuantity(GLOW_LIMIT_C, '°C', { digits: 0 })}</span>
            </span>
            <ProvenanceList items={[{ badge: GLOW_LIMIT_BADGE }]} compact />
          </li>
        </ul>
      </div>
    </LabelProvider>
  );
}
