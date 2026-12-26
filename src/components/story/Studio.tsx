import { useMemo } from 'react';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Photo studio, built in the page (no image to download): a dark room with soft
 * lights that fade out at their edges. It lights the scene, and its gradients
 * are what the glossy front plate and the gold reflect.
 */
const ROOM = /* glsl */ `
  varying vec3 vDir;
  // round soft light: direction, angular size
  float soft(vec3 d, vec3 at, float size) {
    float a = acos(clamp(dot(d, normalize(at)), -1.0, 1.0)) / size;
    return exp(-a * a);
  }
  // tall strip light at an azimuth, with crisp long edges
  float strip(vec3 d, float azimuth, float halfWidth, float low, float high) {
    float az = abs(atan(d.x, d.z) - azimuth);
    float el = asin(clamp(d.y, -1.0, 1.0));
    return (1.0 - smoothstep(halfWidth * 0.7, halfWidth, az)) * smoothstep(low, low + 0.35, el) * (1.0 - smoothstep(high - 0.35, high, el));
  }
  void main() {
    vec3 d = normalize(vDir);
    vec3 c = vec3(0.035, 0.036, 0.04) * (1.0 + d.y);
    c += vec3(1.0, 0.96, 0.9) * 2.8 * soft(d, vec3(-0.15, 0.8, -0.75), 0.36);
    c += vec3(1.0, 0.93, 0.84) * 3.4 * soft(d, vec3(0.86, 0.36, 0.34), 0.42);
    c += vec3(1.0, 0.98, 0.95) * 0.75 * soft(d, vec3(0.15, 0.7, 0.75), 0.42);
    c += vec3(0.90, 0.94, 1.0) * 6.0 * strip(d, -1.75, 0.16, -0.5, 0.9);
    c += vec3(0.93, 0.96, 1.0) * 0.8 * soft(d, vec3(-0.9, 0.2, 0.5), 0.5);
    c += vec3(1.0, 0.83, 0.6) * 8.0 * strip(d, 2.35, 0.14, -0.4, 0.9);
    c += vec3(1.0, 0.88, 0.7) * 1.6 * soft(d, vec3(-0.2, 0.5, -0.9), 0.4);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export function Studio({ resolution = 512, shadows = true }: { resolution?: number; shadows?: boolean }) {
  const room = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: ROOM,
      }),
    [],
  );
  return (
    <>
      <Environment resolution={resolution} frames={1}>
        <mesh material={room} scale={50}>
          <sphereGeometry args={[1, 64, 32]} />
        </mesh>
      </Environment>
      <directionalLight
        position={[6, 14, 12]}
        intensity={1.1}
        color="#fff4e6"
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-normalBias={0.03}
        shadow-radius={6}
      />
    </>
  );
}
