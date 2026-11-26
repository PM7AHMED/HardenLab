/**
 * The canvas every scene uses: rendered on demand only (frameloop 'demand'), reflections from three's
 * RoomEnvironment through a PMREMGenerator (built in code, nothing loaded from the network), soft lights, the
 * camera controls (drag to orbit; the wheel keeps scrolling the page) and the DOM label projector.
 */
import { forwardRef, useEffect, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { ACESFilmicToneMapping, PMREMGenerator, SRGBColorSpace } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { t } from '../../i18n/ar';
import { LabelProjector } from './Labels';
import { track } from './resources';

const { ACTION } = CameraControlsImpl;

/** Reflections for the metal: RoomEnvironment prefiltered by PMREMGenerator; everything disposed on unmount. */
function RoomEnv() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const pmrem = track(new PMREMGenerator(gl));
    const room = new RoomEnvironment();
    const rt = track(pmrem.fromScene(room, 0.04));
    room.dispose();
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.85;
    invalidate();
    return () => {
      if (scene.environment === rt.texture) scene.environment = null;
      rt.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

/** Design tokens read from the page (light, dark or print), so the ground and lines follow the theme. */
export interface Tokens {
  paper: string;
  surface: string;
  hairline: string;
  muted: string;
  ink: string;
  action: string;
}

const readTokens = (): Tokens => {
  const cs = getComputedStyle(document.documentElement);
  const get = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb;
  return {
    paper: get('--paper', '#F3F5F7'),
    surface: get('--surface', '#FFFFFF'),
    hairline: get('--hairline', '#E3E7EC'),
    muted: get('--muted', '#5B6576'),
    ink: get('--ink', '#142033'),
    action: get('--action', '#0B8FC7'),
  };
};

export function useTokens(): Tokens {
  const [tokens, setTokens] = useState(readTokens);
  useEffect(() => {
    const update = () => setTokens(readTokens());
    const obs = new MutationObserver(update);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    const m = window.matchMedia('(prefers-color-scheme: dark)');
    m.addEventListener('change', update);
    return () => {
      obs.disconnect();
      m.removeEventListener('change', update);
    };
  }, []);
  return tokens;
}

export interface StageProps {
  camera: { position: [number, number, number]; fov?: number };
  children: ReactNode;
  className?: string;
}

/** Canvas with the shared settings. Its height comes from the wrapper (the card). */
export function Stage({ camera, children, className = '' }: StageProps) {
  return (
    <Canvas
      className={className}
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: camera.position, fov: camera.fov ?? 32, near: 0.05, far: 300 }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.outputColorSpace = SRGBColorSpace;
        gl.domElement.setAttribute('aria-label', t.scene.canvasLabel);
        gl.domElement.setAttribute('role', 'img');
      }}
    >
      <RoomEnv />
      <hemisphereLight args={['#ffffff', '#8d96a3', 0.9]} />
      <directionalLight position={[4, 8, 6]} intensity={1.6} />
      <directionalLight position={[-6, 3, -4]} intensity={0.45} />
      {children}
      <LabelProjector />
    </Canvas>
  );
}

/** Drag to orbit (limited), no wheel zoom: the wheel keeps scrolling the page. */
export const Controls = forwardRef<CameraControlsImpl, { minPolar?: number; maxPolar?: number }>(function Controls({ minPolar = 0.35, maxPolar = 1.45 }, ref) {
  return (
    <CameraControls
      ref={ref}
      makeDefault
      minPolarAngle={minPolar}
      maxPolarAngle={maxPolar}
      smoothTime={0.35}
      mouseButtons={{ left: ACTION.ROTATE, middle: ACTION.NONE, right: ACTION.NONE, wheel: ACTION.NONE }}
      touches={{ one: ACTION.TOUCH_ROTATE, two: ACTION.NONE, three: ACTION.NONE }}
    />
  );
});
