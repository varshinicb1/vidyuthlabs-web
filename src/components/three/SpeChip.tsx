import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { createMaterials, dress } from './materials';

/**
 * The NanoX strip with the sensing
 * layer in the colour of a catalogue item. It rocks gently and stays face-on;
 * dragging still turns it freely.
 */
export function SpeChip({ coating }: { coating: string }) {
  const group = useRef<THREE.Group>(null!);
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
  });

  return (
    <group ref={group} position={[0, -0.12, 0]}>
      <primitive object={strip} />
    </group>
  );
}
