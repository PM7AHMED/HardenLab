// Phones never load the 3D scenes: src/scenes (three.js, React Three Fiber, drei) is reachable only through the
// dynamic imports of sceneGate.ts, which run only on a desktop window with WebGL; its build chunks are not precached.
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { lectureExampleInput } from '../../state/lectureExample';
import { BarSceneCard, JominySceneCard, SceneToggle } from './SceneCard';
import { gate } from './sceneGate';
import { jominySceneInput } from './sceneInputs';

const SOURCES = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const VITE_CONFIG = (import.meta.glob('/vite.config.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>)['/vite.config.ts']!;

interface Ref {
  spec: string;
  dynamic: boolean;
  typeOnly: boolean;
}

/** import / export-from / dynamic import() specifiers of one module (comments removed) */
function refsOf(src: string): Ref[] {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const out: Ref[] = [];
  for (const m of code.matchAll(/(?:^|\n)\s*(import|export)\s+(type\s+)?(?:[^'"`;]*?\sfrom\s+)?['"]([^'"]+)['"]/g))
    out.push({ spec: m[3]!, dynamic: false, typeOnly: !!m[2] });
  for (const m of code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push({ spec: m[1]!, dynamic: true, typeOnly: false });
  return out;
}

const norm = (parts: string[]) => {
  const out: string[] = [];
  for (const p of parts) {
    if (p === '..') out.pop();
    else if (p !== '.' && p !== '') out.push(p);
  }
  return '/' + out.join('/');
};

/** resolve a relative specifier to a source file of the glob, or null for a package or a stylesheet */
function resolve(from: string, spec: string): string | null {
  if (!spec.startsWith('.') || /\.(css|svg|png|json)(\?.*)?$/.test(spec)) return null;
  const base = norm([...from.split('/').slice(0, -1), ...spec.split('/')]);
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) if (c in SOURCES) return c;
  return `UNRESOLVED:${base}`;
}

const isScene = (file: string) => file.startsWith('/src/scenes/');
const isThree = (spec: string) => spec === 'three' || spec.startsWith('three/') || spec.startsWith('@react-three/');

describe('import graph: phones never load src/scenes', () => {
  const files = Object.keys(SOURCES);
  it('reads the app sources, including the scenes', () => {
    expect(files.length).toBeGreaterThan(80);
    expect(files.filter(isScene).length).toBeGreaterThanOrEqual(5);
  });

  it('every relative import resolves', () => {
    const bad = files.flatMap((f) => refsOf(SOURCES[f]!).map((r) => resolve(f, r.spec)).filter((x) => x?.startsWith('UNRESOLVED')));
    expect(bad).toEqual([]);
  });

  it('the static graph from src/main.tsx reaches no scene module and no three.js package', () => {
    const seen = new Set<string>();
    const packages = new Set<string>();
    const stack = ['/src/main.tsx'];
    while (stack.length) {
      const f = stack.pop()!;
      if (seen.has(f)) continue;
      seen.add(f);
      for (const r of refsOf(SOURCES[f]!)) {
        if (r.dynamic) continue;
        const to = resolve(f, r.spec);
        if (to) stack.push(to);
        else if (!r.typeOnly) packages.add(r.spec);
      }
    }
    expect(seen.size).toBeGreaterThan(30);
    expect([...seen].filter(isScene)).toEqual([]);
    expect([...packages].filter(isThree)).toEqual([]);
  });

  it('three.js, React Three Fiber and drei are imported only inside src/scenes', () => {
    const outside = files.filter((f) => !isScene(f) && refsOf(SOURCES[f]!).some((r) => isThree(r.spec)));
    expect(outside).toEqual([]);
  });

  it('only sceneGate.ts refers to src/scenes, and only with dynamic imports', () => {
    const refs = files
      .filter((f) => !isScene(f))
      .flatMap((f) => refsOf(SOURCES[f]!).map((r) => ({ f, r, to: resolve(f, r.spec) })))
      .filter((x) => x.to != null && isScene(x.to));
    expect(refs.map((x) => x.f)).toEqual(['/src/components/scene/sceneGate.ts', '/src/components/scene/sceneGate.ts']);
    expect(refs.every((x) => x.r.dynamic)).toBe(true);
  });

  it('the gate loads the scenes only on a desktop window with WebGL and the switch on', () => {
    const webgl = vi.fn(() => true);
    expect(gate({ enabled: true, desktop: false, webgl })).toBe('phone');
    expect(gate({ enabled: false, desktop: true, webgl })).toBe('off');
    expect(webgl).not.toHaveBeenCalled();
    expect(gate({ enabled: true, desktop: true, webgl })).toBe('load');
    expect(gate({ enabled: true, desktop: true, webgl: () => false })).toBe('no-webgl');
  });

  it('without a desktop window the cards and the switch render nothing (no lazy import starts)', () => {
    const input = jominySceneInput(null, null);
    expect(renderToString(<JominySceneCard input={input} />)).toBe('');
    expect(renderToString(<BarSceneCard cases={[]} />)).toBe('');
    expect(renderToString(<SceneToggle page="jominy" />)).toBe('');
    expect(lectureExampleInput().readings!.length).toBeGreaterThan(0);
  });

  it('the build names the scene chunks scene-* and keeps them out of the service worker precache', () => {
    expect(VITE_CONFIG).toMatch(/globIgnores:\s*\[[^\]]*SCENE_CHUNK_GLOB/);
    expect(VITE_CONFIG).toContain("SCENE_CHUNK_GLOB = '**/scene-*.js'");
    expect(VITE_CONFIG).toMatch(/chunkFileNames:[\s\S]*SCENE_MODULE\.test\(id\)\) \? 'assets\/scene-/);
    const re = new RegExp(VITE_CONFIG.match(/SCENE_MODULE = \/(.+)\/;/)![1]!);
    expect(re.test('/app/src/scenes/JominyScene.tsx')).toBe(true);
    expect(re.test('C:\\app\\node_modules\\three\\build\\three.module.js')).toBe(true);
    expect(re.test('/app/node_modules/@react-three/fiber/dist/index.js')).toBe(true);
    expect(re.test('/app/src/lib/scene.ts')).toBe(false);
    expect(re.test('/app/node_modules/react/index.js')).toBe(false);
  });
});

describe('scene inputs', () => {
  it('the Jominy scene shows exactly the experiment readings', () => {
    const ex = lectureExampleInput();
    const e = { kind: 'student', id: 'x', readings: ex.readings!, illustrative: true } as Parameters<typeof jominySceneInput>[0];
    const input = jominySceneInput(e, null);
    expect(input.source).toBe('illustrative');
    expect(input.readings.readings.map((r) => ({ positionIn: r.positionIn, hrc: r.hrc }))).toEqual(ex.readings);
  });
  it('without readings it falls back to a read-only book curve', () => {
    const input = jominySceneInput(null, null);
    expect(input.source).toBe('book');
    expect(input.readings.provenance[0]!.badge).toBe('book-figure');
  });
});
