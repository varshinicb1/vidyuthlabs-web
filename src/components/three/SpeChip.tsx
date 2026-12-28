import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { createMaterials, dress } from './materials';

/** Seconds of one round, and when in it the back shows. */
const ROUND = 13;
const FLIP = { over: 6.5, back: 10.5, takes: 1.4 };

const ease = (x: number) => {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * t * (t * (6 * t - 15) + 10);
};

/** Turn about the strip's long axis, 0 to 2 pi over a round. */
const turnAt = (t: number) => {
  const s = t % ROUND;
  return Math.PI * (ease((s - FLIP.over) / FLIP.takes) + ease((s - FLIP.back) / FLIP.takes));
};

/**
 * The NanoX strip with the sensing layer in the colour of a catalogue item. It
 * rocks gently, and now and then turns over to show the logo on its back;
 * dragging still turns it freely.
 */
export function SpeChip({ coating }: { coating: string }) {
  const group = useRef<THREE.Group>(null!);
  const flip = useRef<THREE.Group>(null!);
  // (path, no Draco, Meshopt): the Meshopt decoder is bundled, Draco's would come from a CDN
  const nanox = useGLTF('/models/nanox.glb', false, true).scene;
  const materials = useMemo(() => {
    const all = createMaterials();
    all.sensing.emissive.set(coating);
    all.sensing.emissiveIntensity = 0.5;
    return all;
  }, [coating]);
  const strip = useMemo(() => dress(nanox, materials), [nanox, materials]);
  useEffect(() => () => {
    Object.values(materials).forEach((m) => m.dispose());
  }, [materials]);

  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useFrame(({ clock }) => {
    const t = calm ? 1 : clock.elapsedTime;
    group.current.rotation.set(0.1 + Math.sin(t * 0.4) * 0.05, Math.sin(t * 0.5) * 0.3, Math.PI - 1.2);
    flip.current.rotation.y = calm ? 0 : turnAt(t);
  });

  return (
    <group ref={group} position={[0, -0.12, 0]}>
      <group ref={flip}>
        <primitive object={strip} />
      </group>
    </group>
  );
}
