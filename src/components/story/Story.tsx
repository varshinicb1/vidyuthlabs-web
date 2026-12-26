import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Text } from '../three/Text';
import { createMaterials, dress, type Materials } from './materials';
import { createDropGeometry, shapeDrop } from './drop';
import { preloadModels, useModel } from './models';
import { createScreen } from './screen';
import { CELL, PHONE_AWAY, setPose, shotsAt, STRIP_ALONE } from './shots';
import { ramp, timeline } from './timeline';
import { Studio } from './Studio';

preloadModels();

const STAGE = 12; // the shots are composed in a box of this many units
const FOV = 22;
const WIDE = 1024; // Tailwind lg: text on the right half, stage on the left

/** Rest position of an inserted strip on the device (strip centre). */
const HOME = new THREE.Vector3(0, 5.34, 1.655);
const FAN = ['Water', 'Soil', 'Food', 'Fish'];

/** Fits the stage box into the part of the window that the text leaves free. */
function useStageCamera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const { width: w, height: h } = size;
    const wide = w >= WIDE;
    const free = wide ? { x: 0.26 * w, y: 0.5 * h, w: 0.47 * w, h: 0.86 * h } : { x: 0.5 * w, y: 0.29 * h, w: 0.96 * w, h: 0.44 * h };
    const unit = STAGE / Math.min(free.w, free.h);
    camera.fov = FOV;
    camera.aspect = w / h;
    camera.position.set(0, 0, (unit * h) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.near = Math.max(1, camera.position.z - 25); // close in, so 0.05 mm of print still sorts in depth
    camera.far = camera.position.z + 60;
    camera.rotation.set(0, 0, 0);
    camera.setViewOffset(w, h, w / 2 - free.x, h / 2 - free.y, w, h);
    camera.updateProjectionMatrix();
  }, [camera, size]);
}

function phoneShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2).absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(w / 2, h / 2 - r).absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false);
  s.lineTo(-w / 2 + r, h / 2).absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-w / 2, -h / 2 + r).absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, 1.5 * Math.PI, false);
  return s;
}

function usePhone() {
  return useMemo(() => {
    const screen = createScreen();
    const body = new THREE.ExtrudeGeometry(phoneShape(6.96, 14.76, 1.0), { depth: 0.56, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 6, curveSegments: 24 });
    body.translate(0, 0, -0.28);
    const glass = new THREE.ShapeGeometry(phoneShape(6.98, 14.78, 1.0), 24);
    const face = new THREE.ShapeGeometry(phoneShape(6.7, 14.5, 0.88), 24);
    const p = face.attributes.position;
    const uv = face.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6.7 + 0.5, p.getY(i) / 14.5 + 0.5);
    return { screen, body, glass, face };
  }, []);
}

const tmpA = new THREE.Object3D();
const tmpB = new THREE.Object3D();
const tilt = new THREE.Quaternion();
const euler = new THREE.Euler();

function Scene({ onReady }: { onReady: () => void }) {
  useStageCamera();
  const analytex = useModel('analytex');
  const nanox = useModel('nanox');
  const materials = useMemo<Materials>(createMaterials, []);
  const device = useMemo(() => dress(analytex, materials), [analytex, materials]);
  const strip = useMemo(() => dress(nanox, materials), [nanox, materials]);
  const fan = useMemo(() => FAN.map(() => dress(nanox, materials)), [nanox, materials]);
  const drop = useMemo(createDropGeometry, []);
  const phone = usePhone();
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const deviceRef = useRef<THREE.Group>(null!);
  const stripRef = useRef<THREE.Group>(null!);
  const phoneRef = useRef<THREE.Group>(null!);
  const fanRef = useRef<THREE.Group>(null!);
  const dropRef = useRef<THREE.Mesh>(null!);

  useEffect(() => {
    // the screen is drawn on a canvas, so it has to wait for the page's font
    document.fonts.ready.then(() => phone.screen.redraw());
  }, [phone]);

  const frames = useRef(0);
  useFrame((state, delta) => {
    if (++frames.current === 2) onReady();
    timeline.now = calm ? timeline.target : THREE.MathUtils.damp(timeline.now, timeline.target, 7, Math.min(delta, 0.1));
    const s = timeline.now;
    const { a, b, t } = shotsAt(s, state.size.width < WIDE);
    const time = calm ? 0 : state.clock.elapsedTime;

    // a slow drift, and on desktop a slight turn towards the pointer
    const px = calm ? 0 : state.pointer.x * 0.05;
    const py = calm ? 0 : state.pointer.y * 0.03;
    const sway = (amount: number, phase = 0) =>
      tilt.setFromEuler(euler.set(-py + Math.cos(time * 0.55 + phase) * 0.022 * amount, px + Math.sin(time * 0.42 + phase) * 0.06 * amount, 0));

    const dev = deviceRef.current;
    setPose(dev, a.again ?? a.device, b.device, t);
    dev.quaternion.premultiply(sway(1));

    // the strip is on its own for the second section, then goes into the reader
    const st = stripRef.current;
    // (and all the way inside while the fan of strips is out)
    const open = ramp(s, 6.72, 7) * (1 - ramp(s, 7.3, 7.6));
    const slide = 3.7 * (1 - ramp(s, 1.78, 2.08)) * ramp(s, 1.1, 1.6) - 2.7 * open;
    dev.updateMatrixWorld();
    tmpB.position.copy(HOME).setY(HOME.y + slide).applyMatrix4(dev.matrixWorld);
    tmpB.quaternion.copy(dev.quaternion);
    tmpB.scale.copy(dev.scale);
    setPose(tmpA, STRIP_ALONE, STRIP_ALONE, 0);
    tmpA.quaternion.premultiply(sway(1.6, 1));
    const free = s < 1 ? ramp(s, 0.22, 0.82) : 1 - ramp(s, 1.2, 1.78);
    st.position.lerpVectors(tmpB.position, tmpA.position, free);
    st.quaternion.slerpQuaternions(tmpB.quaternion, tmpA.quaternion, free);
    st.scale.lerpVectors(tmpB.scale, tmpA.scale, free);

    dropRef.current.visible = shapeDrop(drop, s);

    const ph = phoneRef.current;
    ph.visible = a.phone !== PHONE_AWAY || b.phone !== PHONE_AWAY;
    if (ph.visible) {
      setPose(ph, a.phone, b.phone, t);
      ph.quaternion.premultiply(sway(0.5, 2));
      phone.screen.draw(ramp(s, 3.5, 4.3), ramp(s, 4.45, 4.8));
    }

    // one strip for each kind of sample, opening like a hand of cards behind the reader
    const f = fanRef.current;
    f.visible = open > 0.001;
    if (f.visible) {
      f.children.forEach((c, i) => {
        c.rotation.z = -(i - 1.5) * 0.34 * open;
        const card = c.children[0];
        card.position.y = 1.6 + 5.9 * open;
        card.children[1].scale.setScalar(ramp(open, 0.45, 0.9) || 0.001);
      });
    }

    materials.lamp.emissiveIntensity = 0.9 + (s > 3.5 && s < 4.6 && !calm ? 0.9 * (0.5 + 0.5 * Math.sin(time * 3.2)) : 0.3);
  });

  return (
    <>
      <Studio />
      <group ref={deviceRef}>
        <primitive object={device} />
        <group ref={fanRef} position={[0, -0.9, -0.3]} visible={false}>
          {FAN.map((name, i) => (
            <group key={name}>
              <group scale={2.04}>
                <primitive object={fan[i]} />
                <Text position={[0, 2.05, 0]} fontSize={0.36} color="#d4a24c" anchorX="center" anchorY="middle">{name}</Text>
              </group>
            </group>
          ))}
        </group>
      </group>
      <group ref={stripRef}>
        <primitive object={strip} />
        <mesh ref={dropRef} geometry={drop} position={[0, CELL[1] - HOME.y, 0.056]} visible={false} frustumCulled={false}>
          <meshPhysicalMaterial transmission={1} thickness={0.35} ior={1.333} roughness={0} color="#ffffff" specularIntensity={1} envMapIntensity={1.4} />
        </mesh>
      </group>

      <group ref={phoneRef} visible={false}>
        <mesh geometry={phone.body} castShadow receiveShadow>
          <meshStandardMaterial color="#3a3a3e" metalness={1} roughness={0.3} />
        </mesh>
        <mesh geometry={phone.glass} position={[0, 0, 0.402]}>
          <meshBasicMaterial color="#000000" />
        </mesh>
        <mesh geometry={phone.face} position={[0, 0, 0.408]}>
          <meshPhysicalMaterial color="#000000" roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.05} emissive="#ffffff" emissiveMap={phone.screen.texture} emissiveIntensity={1.15} />
        </mesh>
      </group>
    </>
  );
}

/** The fixed 3D backdrop of the homepage. */
export default function Story({ onReady }: { onReady: () => void }) {
  const [running, setRunning] = useState(true);
  useEffect(() => {
    // nothing moves once the story has scrolled away, so stop drawing
    const check = () => setRunning(!timeline.passed);
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  return (
    <Canvas
      shadows="soft"
      dpr={[1, 2]}
      frameloop={running ? 'always' : 'demand'}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
      eventSource={document.body}
      eventPrefix="client"
    >
      <Suspense fallback={null}>
        <Scene onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
