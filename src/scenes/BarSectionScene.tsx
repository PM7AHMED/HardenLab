/**
 * 3D cut of a quenched round bar (desktop only, loaded on demand by src/components/scene/SceneCard.tsx).
 * A round bar rests in two V-blocks (scaled with the bar) and is sliced: the cut face shows the radial hardness
 * colours and the dashed 50% martensite ring exactly as barHardness() gives them (src/lib/scene.ts
 * sectionScene); radii with no hardness are hatched as in the SVG cross-section. The slice that was cut off lies
 * in front, face up; a 1 in ruler keeps its true size. Labels are DOM, outside the face, each tied to its dot by
 * a leader line. Changing the diameter or the medium morphs the section over 0.6 s (none with
 * prefers-reduced-motion). The camera is fitted to the bounding sphere of everything (bar/layout.ts).
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line, type CameraControlsImpl } from '@react-three/drei';
import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Frustum,
  Matrix4,
  RepeatWrapping,
  RGBAFormat,
  RingGeometry,
  Shape,
  SRGBColorSpace,
  Vector3,
  type BufferAttribute,
  type Camera,
  type Group,
  type Mesh,
} from 'three';
import type { Line2 } from 'three-stdlib';
import { useReducedMotion } from '../components/common/useReducedMotion';
import { ProvenanceList } from '../components/ProvenanceBadge';
import type { BarSceneCase, BarSectionSceneProps } from '../components/scene/sceneInputs';
import { t } from '../i18n/ar';
import { digits, formatInchMm, formatQuantity, isolate } from '../i18n/format';
import type { BarPosition } from '../lib/bar';
import { lerpSection, type SectionScene, type UncoveredBand } from '../lib/scene';
import { inchesToMm } from '../lib/units';
import { hardnessColor, HALF_MARTENSITE_COLOR, RAMP_STOPS } from '../theme/ramp';
import { boundingSphere, contentPoints, fitCamera, nearFor, onFace, placementOf, sceneLayout, SPOKE_DEG, VBLOCK, type CaseGeom, type SpokeId } from './bar/layout';
import { Label, LabelLayer, LabelProvider, useLabelRegistry, type LabelRegistry } from './common/Labels';
import { useOwned } from './common/resources';
import { Controls, Stage, useTokens, type Tokens } from './common/Stage';

const MORPH_S = 0.6;
const SLICE_S = 0.8;
const SEG = 96;
const POSITIONS: readonly BarPosition[] = ['surface', 'r34', 'r12', 'centre'];
/** stripes per bar radius, as dense as the SVG cross-section's hatch (7 px tiles on a 122 px radius) */
const HATCH_PER_R = 17;
const STEEL = { color: '#a9b1ba', metalness: 0.9, roughness: 0.3 } as const;
const PAINT = { color: '#c4ccd5', metalness: 0.05, roughness: 0.75 } as const;
/** leader ids per bar: four positions, the ring, and up to two hatched bands */
const LEADERS = ['surface', 'r34', 'r12', 'centre', 'ring', 'band0', 'band1'] as const;
type LeaderId = (typeof LEADERS)[number];

const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/* ------------------------------------------------------------------ */
/* geometry built in code                                             */
/* ------------------------------------------------------------------ */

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
  // a radius with no hardness keeps its covered neighbour's colour; the hatch is drawn over it
  const fallback = s.radial.find((x) => x.hrc != null)?.hrc ?? 45;
  let last = fallback;
  s.radial.forEach((sample, j) => {
    if (sample.hrc != null) last = sample.hrc;
    colour.set(hardnessColor(last));
    for (let k = 0; k < SEG; k++) attr.setXYZ(j * SEG + k, colour.r, colour.g, colour.b);
  });
  attr.needsUpdate = true;
}

/** V-block in units of the bar radius (90° notch), extruded along z with depth 1 and centred */
function vBlockGeometry(): ExtrudeGeometry {
  const { halfWidth: w, height: h, notchDepth: n } = VBLOCK;
  const s = new Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.lineTo(n, h);
  s.lineTo(0, h - n);
  s.lineTo(-n, h);
  s.lineTo(-w, h);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  return g;
}

/** the SVG hatch: thin muted lines at 45° on the paper colour, tiled */
function hatchTexture(tokens: Tokens): DataTexture {
  const N = 16;
  const data = new Uint8Array(N * N * 4);
  const bg = new Color(tokens.paper);
  const line = new Color(tokens.muted).lerp(bg, 0.55);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const on = (x + y) % N < 3;
      const c = on ? line : bg;
      data.set([Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255), 255], (y * N + x) * 4);
    }
  const tex = new DataTexture(data, N, N, RGBAFormat);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** a band of the unit face (radii from..to) with UVs in face units, so the stripes keep their density */
function bandGeometry(b: UncoveredBand): RingGeometry {
  const g = new RingGeometry(b.from, b.to, SEG, 1);
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * HATCH_PER_R * 0.5, pos.getY(i) * HATCH_PER_R * 0.5);
  uv.needsUpdate = true;
  return g;
}

const UNIT_CIRCLE: [number, number, number][] = Array.from({ length: 129 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  return [Math.cos(a), Math.sin(a), 0];
});

/* ------------------------------------------------------------------ */
/* one bar                                                            */
/* ------------------------------------------------------------------ */

/** what one bar shows right now (moving towards its target during the morph) */
interface CaseLive {
  x: number;
  g: CaseGeom;
  shown: SectionScene;
  from: SectionScene;
  to: SectionScene;
  start: number;
  sliceStart: number;
}

/**
 * The live state of a case, created on first use. Both the page render and the canvas frame loop may be the first
 * to see a new case (the canvas renders on its own), so neither may assume the other created it.
 */
function liveOf(lives: Map<string, CaseLive>, c: BarSceneCase): CaseLive {
  let l = lives.get(c.key);
  if (!l) {
    const g = sceneLayout([c.section.radiusIn]).cases[0]!.g;
    l = { x: 0, g, shown: c.section, from: c.section, to: c.section, start: -Infinity, sliceStart: NaN };
    lives.set(c.key, l);
  }
  return l;
}

interface CaseRefs {
  root: Group | null;
  blocks: Group | null;
  body: Group | null;
  face: Group | null;
  ring: Group | null;
  slice: Group | null;
  sliceFace: Group | null;
  sliceRing: Group | null;
  markers: Partial<Record<BarPosition, Mesh | null>>;
  leaders: Partial<Record<LeaderId, Line2 | null>>;
}

/** the spoke a hatched band's label uses: the spoke of the deepest position inside it */
function bandSpoke(s: SectionScene, b: UncoveredBand): SpokeId {
  const inside = s.points.filter((p) => p.rFraction >= b.from - 1e-9 && p.rFraction <= b.to + 1e-9 && p.hrc == null);
  const p = b.from === 0 ? inside.sort((a, c) => a.rFraction - c.rFraction)[0] : inside.sort((a, c) => c.rFraction - a.rFraction)[0];
  return p?.position ?? (b.from === 0 ? 'centre' : 'surface');
}

/** where a leader starts on the face (in) and which spoke it follows */
function leaderStart(s: SectionScene, id: LeaderId): { r: number; deg: number } | null {
  const R = s.radiusIn;
  if (id === 'ring') return s.ring.rIn != null ? { r: s.ring.rIn, deg: SPOKE_DEG.ring } : null;
  if (id === 'band0' || id === 'band1') {
    const b = s.uncovered[id === 'band0' ? 0 : 1];
    if (!b) return null;
    return { r: ((b.from + b.to) / 2) * R, deg: SPOKE_DEG[bandSpoke(s, b)] };
  }
  const p = s.points.find((x) => x.position === id);
  return p && p.hrc != null ? { r: p.rFraction * R, deg: SPOKE_DEG[id] } : null;
}

function Hatch({ bands, tex, z }: { bands: readonly UncoveredBand[]; tex: DataTexture; z: number }) {
  const key = bands.map((b) => `${b.from}-${b.to}`).join('|');
  const geos = useOwned(
    () => bands.map(bandGeometry),
    (g) => g,
    [key],
  );
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g} position={[0, 0, z]}>
          <meshStandardMaterial map={tex} roughness={0.85} metalness={0} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
        </mesh>
      ))}
    </>
  );
}

function BarCase({ c, refs, faceGeo, hatch, tokens }: { c: BarSceneCase; refs: CaseRefs; faceGeo: BufferGeometry; hatch: DataTexture; tokens: Tokens }) {
  const geos = useOwned(
    () => {
      const body = new CylinderGeometry(1, 1, 1, SEG, 1, true);
      body.rotateX(Math.PI / 2);
      body.translate(0, 0, -0.5);
      const slice = new CylinderGeometry(1, 1, 1, SEG);
      return { body, slice, block: vBlockGeometry() };
    },
    (g) => Object.values(g),
    [],
  );
  const ringLines = (
    <>
      <Line points={UNIT_CIRCLE} color={tokens.surface} lineWidth={4.5} transparent opacity={0.85} />
      <Line points={UNIT_CIRCLE} color={HALF_MARTENSITE_COLOR} lineWidth={2.4} dashed dashSize={0.12} gapSize={0.075} />
    </>
  );
  const bands = c.section.uncovered;
  return (
    <group ref={(g) => void (refs.root = g)}>
      {/* stand: two V-blocks scaled with the bar */}
      <group ref={(g) => void (refs.blocks = g)}>
        {[0, 1].map((i) => (
          <mesh key={i} geometry={geos.block}>
            <meshStandardMaterial {...PAINT} />
          </mesh>
        ))}
      </group>
      {/* the bar: body and back end */}
      <group ref={(g) => void (refs.body = g)}>
        <mesh geometry={geos.body}>
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh position={[0, 0, -1]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[1, SEG]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      </group>
      {/* the cut face: colours, hatch where there is no hardness, the ring */}
      <group ref={(g) => void (refs.face = g)}>
        <mesh geometry={faceGeo}>
          <meshStandardMaterial vertexColors roughness={0.55} metalness={0.08} />
        </mesh>
        <Hatch bands={bands} tex={hatch} z={0.0005} />
      </group>
      <group ref={(g) => void (refs.ring = g)}>{ringLines}</group>
      {POSITIONS.map((p) => (
        <mesh key={p} ref={(m) => void (refs.markers[p] = m)}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} metalness={0} />
        </mesh>
      ))}
      {LEADERS.map((id) => (
        <Line
          key={id}
          ref={(l: Line2 | null) => void (refs.leaders[id] = l)}
          points={[
            [0, 0, 0],
            [1, 0, 0],
          ]}
          color={id === 'ring' ? HALF_MARTENSITE_COLOR : tokens.ink}
          lineWidth={1.2}
          transparent
          opacity={0.75}
        />
      ))}
      {/* the slice that was cut off, lying with its cut face up */}
      <group ref={(g) => void (refs.slice = g)}>
        <mesh geometry={geos.slice}>
          <meshStandardMaterial {...STEEL} />
        </mesh>
      </group>
      <group ref={(g) => void (refs.sliceFace = g)}>
        <mesh geometry={faceGeo}>
          <meshStandardMaterial vertexColors roughness={0.55} metalness={0.08} />
        </mesh>
        <Hatch bands={bands} tex={hatch} z={0.0005} />
        <group ref={(g) => void (refs.sliceRing = g)}>{ringLines}</group>
      </group>
    </group>
  );
}

const leaderArr = new Float32Array(6);

function placeCase(live: CaseLive, refs: CaseRefs, s: SectionScene, sliceK: number, faceGeo: BufferGeometry) {
  const g = live.g;
  const R = g.R;
  const zf = 0.006 + 0.003 * R; // just in front of the face
  if (refs.root) refs.root.position.set(live.x, 0, 0);
  if (refs.blocks)
    refs.blocks.children.forEach((b, i) => {
      b.scale.set(R, R, g.blockDepth);
      b.position.set(0, 0, g.blockZ[i]!);
    });
  if (refs.body) {
    refs.body.position.set(0, g.axisY, 0);
    refs.body.scale.set(R, R, g.L);
  }
  if (refs.face) {
    refs.face.position.set(0, g.axisY, 0.001);
    refs.face.scale.set(R, R, 1);
  }
  const ringR = s.ring.rIn;
  if (refs.ring) {
    refs.ring.visible = ringR != null;
    refs.ring.position.set(0, g.axisY, 0.004 + 0.002 * R);
    if (ringR != null) refs.ring.scale.set(ringR, ringR, 1);
  }
  for (const p of POSITIONS) {
    const m = refs.markers[p];
    const pt = s.points.find((x) => x.position === p);
    if (!m || !pt) continue;
    const [x, y] = onFace(g, pt.rFraction * R, SPOKE_DEG[p]);
    m.position.set(x, y, zf);
    m.scale.setScalar(0.03 + 0.018 * R);
    m.visible = pt.hrc != null;
  }
  for (const id of LEADERS) {
    const l = refs.leaders[id];
    if (!l) continue;
    const st = leaderStart(s, id);
    l.visible = st != null;
    if (!st) continue;
    const [x0, y0] = onFace(g, st.r, st.deg);
    const [x1, y1] = onFace(g, R + g.leader, st.deg);
    leaderArr.set([x0, y0, zf, x1, y1, zf]);
    l.geometry.setPositions(leaderArr);
  }
  // slice: starts as the end of the bar, slides forward and tips over onto its back, cut face up
  const th = g.sliceTh;
  const k = ease(sliceK);
  const [rx, ry, rz] = g.sliceRest;
  const pos: [number, number, number] = [rx * k, g.axisY * (1 - k) + ry * k + Math.sin(Math.PI * k) * 0.3 * R, (th / 2 + 0.02) * (1 - k) + rz * k];
  const tilt = (Math.PI / 2) * (1 - k);
  if (refs.slice) {
    refs.slice.scale.set(R, th, R);
    refs.slice.rotation.set(tilt, 0, 0);
    refs.slice.position.set(...pos);
  }
  if (refs.sliceFace) {
    // the face sits on top of the slice (its +Y end), facing up once the slice lies flat
    const up = new Vector3(0, th / 2 + 0.002, 0).applyAxisAngle(new Vector3(1, 0, 0), tilt);
    refs.sliceFace.position.set(pos[0] + up.x, pos[1] + up.y, pos[2] + up.z);
    refs.sliceFace.rotation.set(tilt - Math.PI / 2, 0, 0);
    refs.sliceFace.scale.set(R, R, 1);
  }
  if (refs.sliceRing) {
    refs.sliceRing.visible = ringR != null;
    refs.sliceRing.position.set(0, 0, 0.003);
    if (ringR != null) refs.sliceRing.scale.set(ringR / R, ringR / R, 1);
  }
  paintFace(faceGeo, s);
}

/* ------------------------------------------------------------------ */
/* frame loop                                                         */
/* ------------------------------------------------------------------ */

interface ViewDebug {
  distance: number;
  near: number;
  sphereR: number;
  cameraOutside: boolean;
  allInFrustum: boolean;
  faces: Record<string, [number, number][]>;
}

function Driver({
  cases,
  lives,
  refs,
  faces,
  reducedRef,
  controlsRef,
}: {
  cases: BarSceneCase[];
  lives: Map<string, CaseLive>;
  refs: Map<string, CaseRefs>;
  faces: Map<string, BufferGeometry>;
  reducedRef: { current: boolean };
  controlsRef: { current: CameraControlsImpl | null };
}) {
  const invalidate = useThree((s) => s.invalidate);
  const clock = useThree((s) => s.clock);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  const lastFrame = useRef('');

  // a new target: start the morph from what is shown now
  useEffect(() => {
    const now = clock.getElapsedTime();
    for (const c of cases) {
      const l = liveOf(lives, c);
      if (l.to !== c.section) {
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
    const shownR: number[] = [];
    const frameR: number[] = [];
    for (const c of cases) {
      const l = liveOf(lives, c);
      if (!Number.isFinite(l.sliceStart)) l.sliceStart = reducedRef.current ? -Infinity : now;
      const k = (now - l.start) / MORPH_S;
      l.shown = k >= 1 ? l.to : lerpSection(l.from, l.to, ease(k));
      shownR.push(l.shown.radiusIn);
      // frame both the shown and the target size, so the camera is never inside a bar that is shrinking
      frameR.push(Math.max(l.shown.radiusIn, l.to.radiusIn));
      if (k < 1) busy = true;
    }
    if (shownR.length === 0) return;
    const layout = sceneLayout(shownR);
    cases.forEach((c, i) => {
      const l = liveOf(lives, c);
      const r = refs.get(c.key);
      const g = faces.get(c.key);
      if (!r || !g) return;
      l.x = layout.cases[i]!.x;
      l.g = layout.cases[i]!.g;
      const sk = (now - l.sliceStart) / SLICE_S;
      placeCase(l, r, l.shown, Math.min(1, Math.max(0, sk)), g);
      if (sk < 1) busy = true;
    });

    // camera: fitted to the bounding sphere of everything drawn (smoothly unless motion is reduced)
    const aspect = size.width / Math.max(1, size.height);
    const framed = contentPoints(sceneLayout(frameR));
    const sphere = boundingSphere(framed);
    const key = `${sphere.r.toFixed(3)}:${sphere.c.map((v) => v.toFixed(3)).join(',')}:${aspect.toFixed(3)}`;
    if (key !== lastFrame.current) {
      const first = lastFrame.current === '';
      lastFrame.current = key;
      const fit = fitCamera(sphere, aspect, framed);
      void controlsRef.current?.setLookAt(...fit.position, ...fit.target, !first && !reducedRef.current);
    }
    // a small near plane that never reaches the content, from where the camera is now
    const dist = camera.position.distanceTo(new Vector3(...sphere.c));
    const near = nearFor(dist, sphere.r);
    if (Math.abs(camera.near - near) > 1e-4) {
      camera.near = near;
      camera.far = dist + sphere.r + 200;
      camera.updateProjectionMatrix();
    }
    if (import.meta.env.DEV) debugView(camera, layout, sphere, dist, near, size);
    if (busy) invalidate();
  });
  return null;
}

/** development only: what the browser check reads (camera, frustum, projected face outlines) */
function debugView(camera: Camera, layout: ReturnType<typeof sceneLayout>, sphere: { c: number[]; r: number }, dist: number, near: number, size: { width: number; height: number }) {
  camera.updateMatrixWorld();
  const fr = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const pts = contentPoints(layout);
  const v = new Vector3();
  const faces: ViewDebug['faces'] = {};
  layout.cases.forEach((c, i) => {
    faces[i] = Array.from({ length: 24 }, (_, k) => {
      const a = (k / 24) * Math.PI * 2;
      v.set(c.x + c.g.R * Math.cos(a), c.g.axisY + c.g.R * Math.sin(a), 0.001).project(camera);
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height];
    });
  });
  (window as unknown as { __hardenlabBarView?: ViewDebug }).__hardenlabBarView = {
    distance: dist,
    near,
    sphereR: sphere.r,
    cameraOutside: dist - sphere.r > near,
    allInFrustum: pts.every((p) => fr.containsPoint(v.set(...p))),
    faces,
  };
}

/* ------------------------------------------------------------------ */
/* labels                                                             */
/* ------------------------------------------------------------------ */

function useCaseAnchors(registry: LabelRegistry, cases: BarSceneCase[], lives: Map<string, CaseLive>) {
  useEffect(() => {
    for (const c of cases) {
      const live = () => lives.get(c.key);
      // the cut face: no label may cover it
      registry.setObstacle(`face-${c.key}`, () => {
        const l = live();
        if (!l) return null;
        return Array.from({ length: 24 }, (_, k) => {
          const [x, y] = onFace(l.g, l.g.R, (k / 24) * 360);
          return new Vector3(l.x + x, y, 0.001);
        });
      });
      registry.setAnchor(`cap-${c.key}`, (out) => {
        const l = live();
        if (!l) return false;
        // above the far end of the bar, clear of the labels around the face
        return !!out.set(l.x, l.g.axisY + l.g.R + 0.08, -l.g.L);
      });
      for (const id of LEADERS) {
        const s0 = c.section;
        const deg = (() => {
          if (id === 'band0' || id === 'band1') {
            const b = s0.uncovered[id === 'band0' ? 0 : 1];
            return b ? SPOKE_DEG[bandSpoke(s0, b)] : 0;
          }
          return SPOKE_DEG[id];
        })();
        registry.setAnchor(
          `${id}-${c.key}`,
          (out) => {
            const l = live();
            if (!l || !leaderStart(l.shown, id)) return false;
            const [x, y] = onFace(l.g, l.g.R + l.g.leader, deg);
            return !!out.set(l.x + x, y, 0.01);
          },
          placementOf(deg),
        );
      }
    }
    return () => {
      for (const c of cases) registry.setObstacle(`face-${c.key}`, undefined);
    };
  }, [registry, cases, lives]);
}

const MEDIUM_AR = { water: t.bar.water, oil: t.bar.oil } as const;

function bandText(b: UncoveredBand): string {
  const s = t.scene.bar;
  if (b.reason === 'figure' || b.J == null) return s.outOfFigure;
  return `${s.outOfData} (${b.reason === 'after-data' ? s.after : s.before} ${isolate(`J = ${digits(b.J, { digits: 1 })}`)})`;
}

function CaseLabels({ c }: { c: BarSceneCase }) {
  const s = c.section;
  return (
    <>
      <Label id={`cap-${c.key}`} tone="strong">
        {MEDIUM_AR[c.medium]} <span className="num">{isolate(`D = ${digits(s.diameterIn, { digits: 3 })} in`)}</span>
      </Label>
      {s.ring.rIn != null && (
        <Label id={`ring-${c.key}`} tone="ring">
          <span className="num">{isolate(`r50 = ${digits(s.ring.rIn, { digits: 2 })} in (${digits(inchesToMm(s.ring.rIn), { digits: 1 })} mm)`)}</span>
        </Label>
      )}
      {s.points.map((p) =>
        p.hrc == null ? null : (
          <Label key={p.position} id={`${p.position}-${c.key}`}>
            <span className="text-muted">{t.bar.pos[p.position]}</span> <span className="num">{formatQuantity(p.hrc, 'HRC', { digits: 1 })}</span>
          </Label>
        ),
      )}
      {s.uncovered.map((b, i) => (
        <Label key={i} id={`band${i}-${c.key}`}>
          <span className="text-muted">{bandText(b)}</span>
        </Label>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* the scene                                                          */
/* ------------------------------------------------------------------ */

export default function BarSectionScene({ cases }: BarSectionSceneProps) {
  const registry = useLabelRegistry();
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const tokens = useTokens();
  const controlsRef = useRef<CameraControlsImpl | null>(null);

  const lives = useMemo(() => new Map<string, CaseLive>(), []);
  const refs = useMemo(() => new Map<string, CaseRefs>(), []);
  for (const c of cases) {
    liveOf(lives, c);
    if (!refs.has(c.key)) refs.set(c.key, { root: null, blocks: null, body: null, face: null, ring: null, slice: null, sliceFace: null, sliceRing: null, markers: {}, leaders: {} });
  }
  // forget bars that are no longer shown, after the commit (never during a render)
  const caseKeys = cases.map((c) => c.key).join('|');
  useEffect(() => {
    const keep = new Set(caseKeys.split('|'));
    for (const k of [...lives.keys()]) if (!keep.has(k)) lives.delete(k);
  }, [caseKeys, lives]);

  const faceKey = cases.map((c) => `${c.key}:${c.section.radial.length}`).join('|');
  const faces = useOwned(
    () => new Map(cases.map((c) => [c.key, faceGeometry(c.section.radial.map((s) => s.rFraction))])),
    (m) => [...m.values()],
    [faceKey],
  );
  const hatch = useOwned(
    () => hatchTexture(tokens),
    (h) => [h],
    [tokens.paper, tokens.muted],
  );
  useCaseAnchors(registry, cases, lives);

  // the ruler stays where the target layout puts it (true size, left of the bars, in front)
  const ruler = sceneLayout(cases.map((c) => c.section.radiusIn)).ruler;
  const s = t.scene.bar;
  return (
    <LabelProvider registry={registry}>
      <div className="space-y-3" data-scene="bar">
        <header className="space-y-1">
          <h2 className="font-semibold">{s.title}</h2>
          <p className="text-sm leading-6 text-muted">{s.lead}</p>
        </header>
        <div className="relative h-[30rem] overflow-hidden rounded-xl border border-hairline bg-paper/60">
          <Stage camera={{ position: [3, 3, 7], fov: 32 }}>
            <Controls ref={controlsRef} minPolar={0.4} maxPolar={1.4} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, -2]}>
              <circleGeometry args={[80, 96]} />
              <meshStandardMaterial color={tokens.hairline} roughness={1} metalness={0} />
            </mesh>
            {/* 1 in reference ruler, true size */}
            <group position={ruler}>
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
            <RulerAnchor registry={registry} x={ruler[0] + 0.5} z={ruler[2]} />
            {cases.map((c) => (
              <BarCase key={c.key} c={c} refs={refs.get(c.key)!} faceGeo={faces.get(c.key)!} hatch={hatch} tokens={tokens} />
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
            <HatchSwatch />
            {s.notCovered}
          </li>
          <li>{s.morph}</li>
          <li>{t.scene.hint}</li>
        </ul>
        <ul className="space-y-1 text-xs">
          {cases.map((c) => (
            <li key={c.key} className="flex flex-wrap items-center gap-x-2 gap-y-1" data-scene-case={c.key} data-ring-r-in={c.section.ring.rIn ?? ''} data-uncovered={c.section.uncovered.map((b) => `${b.from}-${b.to}:${b.reason}`).join(' ')}>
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

/** the same hatch key as the SVG section legend */
function HatchSwatch() {
  return (
    <svg width="16" height="12" aria-hidden="true">
      <defs>
        <pattern id="scene-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="var(--muted)" strokeWidth="1.3" />
        </pattern>
      </defs>
      <rect x="0.5" y="0.5" width="15" height="11" rx="2" fill="url(#scene-hatch)" stroke="var(--hairline)" />
    </svg>
  );
}

function RulerAnchor({ registry, x, z }: { registry: LabelRegistry; x: number; z: number }) {
  useEffect(() => registry.setAnchor('ruler', (out) => !!out.set(x - 0.5, 0.1, z), 'start'), [registry, x, z]);
  return null;
}

