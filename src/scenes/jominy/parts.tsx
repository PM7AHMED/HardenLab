/**
 * The objects of the Jominy scene, built in code (inches). To scale from Figure 6.7(a), p.114: the bar
 * (1 in x 4 in), the orifice (1/2 in), its distance to the bar end (1/2 in) and the free jet (2.5 in).
 * The stand, the basin, the grinder and the hardness tester are schematic.
 */
import { Line } from '@react-three/drei';
import {
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  LinearFilter,
  Path,
  RGBAFormat,
  Shape,
  SRGBColorSpace,
  Vector2,
  type Group,
  type InstancedMesh,
  type Mesh,
} from 'three';
import { JOMINY_FIXTURE } from '../../lib/scene';
import { flattedBarGeometry } from '../common/barGeometry';
import { useOwned } from '../common/resources';
import { BENCH_X } from './pose';

const F = JOMINY_FIXTURE;
const R = F.barDiameterIn / 2;
const L = F.barLengthIn;
const GAP = F.orificeGapIn;
const ORIFICE_R = F.orificeDiameterIn / 2;
/** height of the measured flat above the bar axis */
export const FLAT_Y = R - F.flatDepthIn;
/** texels along the bar for the colour and glow textures */
export const TEXELS = 256;

/** dull red of hot steel (emission colour of the drawing) */
const GLOW = '#c62d10';
const STEEL = { color: '#a7afb8', metalness: 0.9, roughness: 0.32 } as const;
const DARK_STEEL = { color: '#69727c', metalness: 0.75, roughness: 0.42 } as const;
const PAINT = { color: '#c4ccd5', metalness: 0.05, roughness: 0.75 } as const;

function lathe(points: [number, number][], segments = 64) {
  return new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    segments,
  );
}

/* ------------------------------------------------------------------ */
/* the fixture of Figure 6.7(a)                                       */
/* ------------------------------------------------------------------ */

export function Fixture() {
  const geos = useOwned(
    () => {
      // tube of the orifice: inner radius 1/4 in, top 1/2 in below the bar end
      const pipe = lathe([
        [ORIFICE_R, -2.9],
        [ORIFICE_R + 0.1, -2.9],
        [ORIFICE_R + 0.1, -GAP],
        [ORIFICE_R, -GAP],
      ]);
      const basin = lathe([
        [0, -3.0],
        [1.9, -3.0],
        [1.95, -2.25],
        [1.85, -2.25],
        [1.8, -2.9],
        [0, -2.9],
      ]);
      // top plate with a hole for the bar
      const plateShape = new Shape();
      // shape y becomes world -z once the plate is laid flat: it reaches back to the posts
      plateShape.moveTo(-2.3, -0.9);
      plateShape.lineTo(2.3, -0.9);
      plateShape.lineTo(2.3, 1.1);
      plateShape.lineTo(-2.3, 1.1);
      plateShape.closePath();
      const hole = new Path();
      hole.absarc(0, 0, R + 0.04, 0, Math.PI * 2, true);
      plateShape.holes.push(hole);
      const plate = new ExtrudeGeometry(plateShape, { depth: 0.16, bevelEnabled: false, curveSegments: 48 });
      plate.rotateX(-Math.PI / 2); // lies flat; extruded upwards
      const collar = lathe([
        [R + 0.01, 3.86],
        [R + 0.16, 3.86],
        [R + 0.16, 4.12],
        [R + 0.01, 4.12],
      ]);
      return { pipe, basin, plate, collar };
    },
    (g) => Object.values(g),
    [],
  );
  return (
    <group>
      <mesh geometry={geos.pipe}>
        <meshStandardMaterial {...STEEL} side={DoubleSide} />
      </mesh>
      <mesh geometry={geos.basin}>
        <meshStandardMaterial {...DARK_STEEL} side={DoubleSide} />
      </mesh>
      <mesh position={[0, -3.1, -0.2]}>
        <boxGeometry args={[5.2, 0.2, 3]} />
        <meshStandardMaterial {...PAINT} />
      </mesh>
      {[-2.05, 2.05].map((x) => (
        <mesh key={x} position={[x, 0.45, -0.6]}>
          <cylinderGeometry args={[0.09, 0.09, 7, 20]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      ))}
      <mesh geometry={geos.plate} position={[0, 3.7, 0]}>
        <meshStandardMaterial {...PAINT} />
      </mesh>
      <mesh geometry={geos.collar}>
        <meshStandardMaterial {...STEEL} side={DoubleSide} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* the water                                                          */
/* ------------------------------------------------------------------ */

export interface WaterRefs {
  jet: Mesh | null;
  crown: Mesh | null;
  splash: Mesh | null;
}

export function Water({ refs, color }: { refs: WaterRefs; color: string }) {
  const geos = useOwned(
    () => {
      const jet = new CylinderGeometry(ORIFICE_R * 0.96, ORIFICE_R * 0.96, 1, 40, 1, true);
      jet.translate(0, 0.5, 0);
      // umbrella of water spreading from the bar end and falling into the basin
      const splash = lathe(
        [
          [ORIFICE_R, -0.005],
          [R, -0.02],
          [0.72, -0.1],
          [0.95, -0.3],
          [1.15, -0.7],
          [1.32, -1.3],
          [1.45, -2.2],
        ],
        64,
      );
      return { jet, splash };
    },
    (g) => Object.values(g),
    [],
  );
  const mat = { color, transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0, depthWrite: false, emissive: color, emissiveIntensity: 0.15 } as const;
  return (
    <group>
      <mesh ref={(m) => void (refs.jet = m)} geometry={geos.jet} position={[0, -GAP, 0]} visible={false}>
        <meshStandardMaterial {...mat} side={DoubleSide} />
      </mesh>
      <mesh ref={(m) => void (refs.crown = m)} visible={false}>
        <sphereGeometry args={[ORIFICE_R * 0.96, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial {...mat} />
      </mesh>
      <mesh ref={(m) => void (refs.splash = m)} geometry={geos.splash} visible={false}>
        <meshStandardMaterial {...mat} opacity={0.35} side={DoubleSide} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* the specimen                                                       */
/* ------------------------------------------------------------------ */

export interface SpecimenRefs {
  outer: Group | null;
  roll: Group | null;
  bar: Mesh | null;
  marks: InstancedMesh | null;
}

export interface SpecimenTextures {
  colour: DataTexture;
  glow: DataTexture;
}

function dataTexture(srgb: boolean) {
  const tex = new DataTexture(new Uint8Array(TEXELS * 4).fill(255), TEXELS, 1, RGBAFormat);
  if (srgb) tex.colorSpace = SRGBColorSpace;
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function useSpecimenTextures(): SpecimenTextures {
  return useOwned(
    () => ({ colour: dataTexture(true), glow: dataTexture(false) }),
    (t) => [t.colour, t.glow],
    [],
  );
}

export function Specimen({ refs, textures, maxMarks }: { refs: SpecimenRefs; textures: SpecimenTextures; maxMarks: number }) {
  const geos = useOwned(
    () => {
      const bar = flattedBarGeometry(R, L, F.flatDepthIn, 120);
      // indentation: a small dark disc lying on the measured flat (local +X)
      const mark = new CylinderGeometry(0.028, 0.028, 0.004, 16);
      mark.rotateZ(Math.PI / 2);
      return { bar, mark };
    },
    (g) => [g.bar, g.mark],
    [],
  );
  return (
    <group ref={(g) => void (refs.outer = g)}>
      <group ref={(g) => void (refs.roll = g)}>
        <mesh
          ref={(m) => {
            refs.bar = m;
            if (m && !m.morphTargetInfluences) m.updateMorphTargets();
          }}
          geometry={geos.bar}
        >
          <meshStandardMaterial color="#ffffff" map={textures.colour} emissive={GLOW} emissiveIntensity={1.5} emissiveMap={textures.glow} metalness={0.6} roughness={0.4} />
        </mesh>
        <instancedMesh ref={(m) => void (refs.marks = m)} args={[geos.mark, undefined, Math.max(1, maxMarks)]} frustumCulled={false}>
          <meshStandardMaterial color="#1d2430" roughness={0.6} metalness={0.2} />
        </instancedMesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* grinder and hardness tester (schematic)                            */
/* ------------------------------------------------------------------ */

export interface BenchRefs {
  wheel: Group | null;
  head: Group | null;
  tip: Group | null;
}

export function Bench({ refs }: { refs: BenchRefs }) {
  const x0 = BENCH_X;
  const anvilTop = -FLAT_Y;
  return (
    <group>
      <mesh position={[x0, anvilTop - 1.05, -0.2]}>
        <boxGeometry args={[7.2, 0.2, 3.2]} />
        <meshStandardMaterial {...PAINT} />
      </mesh>
      {[-1.25, 1.25].map((dx) => (
        <mesh key={dx} position={[x0 + dx, anvilTop - 0.475, 0]}>
          <boxGeometry args={[0.6, 0.95, 1.1]} />
          <meshStandardMaterial {...DARK_STEEL} />
        </mesh>
      ))}
      {/* gantry of the tester */}
      {[-3.0, 3.0].map((dx) => (
        <mesh key={dx} position={[x0 + dx, 0.85, -0.7]}>
          <boxGeometry args={[0.3, 3.8, 0.3]} />
          <meshStandardMaterial {...PAINT} />
        </mesh>
      ))}
      <mesh position={[x0, 2.65, -0.7]}>
        <boxGeometry args={[6.3, 0.3, 0.3]} />
        <meshStandardMaterial {...PAINT} />
      </mesh>
      {/* carriage, spindle and diamond-cone indenter */}
      <group ref={(g) => void (refs.head = g)}>
        <mesh position={[0, 2.65, -0.35]}>
          <boxGeometry args={[0.55, 0.42, 0.55]} />
          <meshStandardMaterial {...DARK_STEEL} />
        </mesh>
        <group ref={(g) => void (refs.tip = g)}>
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 2.0, 24]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
          <mesh position={[0, 0.11, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.09, 0.22, 24]} />
            <meshStandardMaterial color="#dfe6ee" metalness={0.3} roughness={0.12} />
          </mesh>
        </group>
      </group>
      {/* grinding wheel (axis across the bar) */}
      <group ref={(g) => void (refs.wheel = g)} visible={false}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 0.3, 40]} />
          <meshStandardMaterial color="#8c8577" metalness={0.1} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* dimension lines (labels are DOM)                                   */
/* ------------------------------------------------------------------ */

type V3 = [number, number, number];

export interface DimSpec {
  id: string;
  points: V3[];
  /** where the DOM label is anchored */
  anchor: V3;
  group: 'bar' | 'orifice' | 'gap' | 'freeJet';
}

const tick = (a: V3, axis: 'x' | 'y', s = 0.12): V3[] =>
  axis === 'x' ? [[a[0] - s, a[1], a[2]], [a[0] + s, a[1], a[2]]] : [[a[0], a[1] - s, a[2]], [a[0], a[1] + s, a[2]]];

export const DIMS: DimSpec[] = [
  { id: 'barLength', group: 'bar', points: [[-1.05, 0, 0], [-1.05, L, 0]], anchor: [-1.1, L / 2, 0] },
  { id: 'barDiameter', group: 'bar', points: [[-R, 3.3, 0.8], [R, 3.3, 0.8]], anchor: [R + 0.05, 3.3, 0.8] },
  { id: 'orifice', group: 'orifice', points: [[-ORIFICE_R, -GAP - 0.18, 0.6], [ORIFICE_R, -GAP - 0.18, 0.6]], anchor: [-ORIFICE_R - 0.05, -GAP - 0.18, 0.6] },
  { id: 'gap', group: 'gap', points: [[0.7, -GAP, 0], [0.7, 0, 0]], anchor: [0.75, -GAP / 2, 0] },
  { id: 'freeJet', group: 'freeJet', points: [[0.9, -GAP, 0], [0.9, -GAP + F.freeJetIn, 0]], anchor: [0.95, -GAP + F.freeJetIn / 2, 0] },
];

export const dimTicks = (d: DimSpec): V3[][] => {
  const [a, b] = [d.points[0]!, d.points[1]!];
  const axis = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 'y' : 'x';
  return [tick(a, axis), tick(b, axis)];
};

export function DimLines({ color, refs }: { color: string; refs: Record<string, Group | null> }) {
  return (
    <>
      {DIMS.map((d) => (
        <group key={d.id} ref={(g) => void (refs[d.id] = g)} visible={false}>
          <Line points={d.points} color={color} lineWidth={1.4} transparent opacity={1} />
          {dimTicks(d).map((p, i) => (
            <Line key={i} points={p} color={color} lineWidth={1.4} transparent opacity={1} />
          ))}
        </group>
      ))}
    </>
  );
}
