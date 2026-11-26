/**
 * A round bar along +Y (from y = 0, the quenched end, to y = length) whose two ground flats can be morphed in:
 * morph target 0 grinds the flat facing local +X, target 1 the flat facing local -X, each `flatDepth` deep
 * (the book's two flats 180° apart). uv.x runs along the length (0 at the quenched end), so 1D textures colour
 * the bar along its axis. Built in code; no model is loaded.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';

interface RingVertex {
  theta: number;
  /** which flat this vertex belongs to when ground (0: +X, 1: -X), or -1 for the round part */
  flat: -1 | 0 | 1;
}

export function flattedBarGeometry(radius: number, length: number, flatDepth: number, segments = 96): BufferGeometry {
  const r = radius;
  const c = r - flatDepth; // distance of each flat from the axis
  const edge = Math.acos(c / r); // half-angle of a flat
  const TAU = Math.PI * 2;

  // angles around the bar, with each flat edge doubled (one vertex for the flat, one for the round part)
  const ring: RingVertex[] = [];
  const inFlat = (th: number): -1 | 0 | 1 => {
    const a = ((th % TAU) + TAU) % TAU;
    if (a <= edge + 1e-9 || a >= TAU - edge - 1e-9) return 0;
    if (Math.abs(a - Math.PI) <= edge + 1e-9) return 1;
    return -1;
  };
  const edges = [-edge, edge, Math.PI - edge, Math.PI + edge];
  const angles = new Set<number>();
  for (let k = 0; k < segments; k++) angles.add(-edge + (k * TAU) / segments);
  const sorted = [...angles, ...edges.slice(1)].map((a) => (a < -edge ? a + TAU : a)).sort((a, b) => a - b);
  for (const th of sorted) {
    const isEdge = edges.some((e) => Math.abs(e - th) < 1e-9 || Math.abs(e + TAU - th) < 1e-9);
    if (!isEdge) ring.push({ theta: th, flat: inFlat(th) });
    else {
      // entering a flat: round then flat; leaving: flat then round
      const f = inFlat(th + 1e-6) !== -1 ? inFlat(th + 1e-6) : inFlat(th - 1e-6);
      const entering = inFlat(th + 1e-6) !== -1;
      if (entering) ring.push({ theta: th, flat: -1 }, { theta: th, flat: f });
      else ring.push({ theta: th, flat: f }, { theta: th, flat: -1 });
    }
  }
  ring.push({ ...ring[0]!, theta: ring[0]!.theta + TAU }); // seam

  const pos: number[] = [];
  const nrm: number[] = [];
  const uv: number[] = [];
  const morphPos: [number[], number[]] = [[], []];
  const morphNrm: [number[], number[]] = [[], []];
  const index: number[] = [];

  const push = (p: [number, number, number], n: [number, number, number], u: number, w: number, m: [[number, number, number], [number, number, number]], mn: [[number, number, number], [number, number, number]]) => {
    pos.push(...p);
    nrm.push(...n);
    uv.push(u, w);
    for (const i of [0, 1] as const) {
      morphPos[i].push(...m[i]);
      morphNrm[i].push(...mn[i]);
    }
    return pos.length / 3 - 1;
  };

  const flatX = (th: number, f: 0 | 1) => (f === 0 ? Math.min(r * Math.cos(th), c) : Math.max(r * Math.cos(th), -c));

  // side: two rows (the colour comes from the 1D textures, so one segment along the length is enough)
  const side = (y: number, u: number) =>
    ring.map((rv) => {
      const x = r * Math.cos(rv.theta);
      const z = r * Math.sin(rv.theta);
      const n: [number, number, number] = [Math.cos(rv.theta), 0, Math.sin(rv.theta)];
      const target = (i: 0 | 1): [number, number, number] => (inFlat(rv.theta) === i ? [flatX(rv.theta, i), y, z] : [x, y, z]);
      const tn = (i: 0 | 1): [number, number, number] => (rv.flat === i ? [i === 0 ? 1 : -1, 0, 0] : n);
      return push([x, y, z], n, u, rv.theta / TAU, [target(0), target(1)], [tn(0), tn(1)]);
    });
  const bottom = side(0, 0);
  const top = side(length, 1);
  for (let i = 0; i < ring.length - 1; i++) {
    const a = bottom[i]!;
    const b = bottom[i + 1]!;
    const cTop = top[i]!;
    const d = top[i + 1]!;
    index.push(a, cTop, b, b, cTop, d);
  }

  // end caps: a fan from the axis (normals along the axis; flats move the rim)
  const cap = (y: number, ny: number, u: number) => {
    const n: [number, number, number] = [0, ny, 0];
    const centre = push([0, y, 0], n, u, 0.5, [[0, y, 0], [0, y, 0]], [n, n]);
    const rim = ring.map((rv) => {
      const x = r * Math.cos(rv.theta);
      const z = r * Math.sin(rv.theta);
      const target = (i: 0 | 1): [number, number, number] => (inFlat(rv.theta) === i ? [flatX(rv.theta, i), y, z] : [x, y, z]);
      return push([x, y, z], n, u, 0.5, [target(0), target(1)], [n, n]);
    });
    for (let i = 0; i < rim.length - 1; i++) {
      if (ny > 0) index.push(centre, rim[i + 1]!, rim[i]!);
      else index.push(centre, rim[i]!, rim[i + 1]!);
    }
  };
  cap(0, -1, 0);
  cap(length, 1, 1);

  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.morphAttributes.position = morphPos.map((a) => new Float32BufferAttribute(a, 3));
  g.morphAttributes.normal = morphNrm.map((a) => new Float32BufferAttribute(a, 3));
  g.computeBoundingSphere();
  return g;
}
