import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { SpeChip } from './SpeChip';
import { Studio } from '../story/Studio';
import { LazyMount } from './LazyMount';

/**
 * Interactive 3D viewer for a single NanoX strip. Drag to rotate. Each catalogue card mounts its own instance once it scrolls into view
 * (see LazyMount).
 */
export function SpeViewer({ coating }: { coating: string }) {
  return (
    <LazyMount
      className="h-full w-full"
      placeholder={
        <div className="grid h-full w-full place-items-center">
          <div className="h-40 w-24 animate-pulse rounded-xl bg-white/5" />
        </div>
      }
    >
      <Canvas
        dpr={[1, 1.6]}
        camera={{ position: [0, 0.15, 4.4], fov: 40 }}
        gl={{ antialias: true, alpha: true, toneMappingExposure: 1.35 }}
        onCreated={({ camera }) => {
          camera.near = 1.5; // so 0.05 mm of print still sorts in depth
          camera.updateProjectionMatrix();
        }}
      >
        <Studio resolution={256} shadows={false} />
        <Suspense fallback={null}>
          <SpeChip coating={coating} />
        </Suspense>
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 1.6}
        />
      </Canvas>
    </LazyMount>
  );
}
