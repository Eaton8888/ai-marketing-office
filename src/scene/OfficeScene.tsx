import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Member } from '../types';
import { Architecture } from './Architecture';
import { Avatars } from './Avatars';
import { CommandGlobe, Desks, Lounge, MeetingRoom, Plants, Screens, ServerRacks, Shelves } from './Furniture';
import { SHOTS, type FloorView } from './layout';
import { createOfficeTextures } from './textures';

export function OfficeScene({
  members,
  low,
  gatheringIds,
  onSelectMember,
  onSelectCeo,
}: {
  members: Member[];
  low: boolean;
  gatheringIds: string[] | null;
  onSelectMember: (id: string) => void;
  onSelectCeo: () => void;
}) {
  const textures = useMemo(() => createOfficeTextures(), []);
  useEffect(() => () => textures.dispose(), [textures]);
  const gathering = useMemo(() => (gatheringIds ? new Set(gatheringIds) : null), [gatheringIds]);
  const [floorView, setFloorView] = useState<FloorView>('all');
  useEnvironment();

  return (
    <>
      <Backdrop />
      <hemisphereLight args={['#f4efe4', '#1a1d24', 0.55]} />
      <ambientLight intensity={0.28} color="#f3ead8" />
      <directionalLight
        position={[8, 16, 10]}
        intensity={1.35}
        color="#fff4e2"
        castShadow={!low}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={48}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-4, 6.2, -2]} color="#f0d7a0" intensity={3.5} distance={12} />
      <pointLight position={[4, 2.4, 3]} color="#3d8bff" intensity={1.2} distance={8} />
      <Architecture textures={textures} low={low} floorView={floorView} />
      <Screens textures={textures} floorView={floorView} />
      <Suspense fallback={null}>
        <Desks textures={textures} low={low} floorView={floorView} />
        <Plants floorView={floorView} low={low} />
        <MeetingRoom floorView={floorView} low={low} />
        <Lounge floorView={floorView} low={low} />
        <Shelves floorView={floorView} low={low} />
        <ServerRacks floorView={floorView} low={low} />
      </Suspense>
      <CommandGlobe floorView={floorView} />
      <Avatars
        members={members}
        gathering={gathering}
        floorView={floorView}
        onSelectMember={onSelectMember}
        onSelectCeo={onSelectCeo}
      />
      <CameraRig onFloor={setFloorView} />
      {!low ? (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom intensity={0.22} luminanceThreshold={0.86} mipmapBlur radius={0.35} />
        </EffectComposer>
      ) : null}
    </>
  );
}

function useEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => {
      env.dispose();
      pmrem.dispose();
      if (scene.environment === env) scene.environment = null;
    };
  }, [gl, scene]);
}

function Backdrop() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `
          varying vec3 vPos;
          void main() {
            float h = clamp(vPos.y / 28.0 + 0.35, 0.0, 1.0);
            vec3 top = vec3(0.03, 0.04, 0.07);
            vec3 bot = vec3(0.05, 0.06, 0.09);
            gl_FragColor = vec4(mix(bot, top, h), 1.0);
          }
        `,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh>
      <sphereGeometry args={[40, 24, 16]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function CameraRig({ onFloor }: { onFloor: (floor: FloorView) => void }) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as { target: THREE.Vector3; update: () => void } | null;
  const goalPos = useRef(new THREE.Vector3(...SHOTS.full.pos));
  const goalTarget = useRef(new THREE.Vector3(...SHOTS.full.target));
  const moving = useRef(false);

  useEffect(() => {
    const apply = (id: string) => {
      const shot = SHOTS[id];
      if (!shot) return;
      goalPos.current.set(...shot.pos);
      goalTarget.current.set(...shot.target);
      moving.current = true;
    };
    const onFocus = (event: Event) => apply((event as CustomEvent<string>).detail);
    const onView = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      const floor: FloorView = detail === '1' || detail === '2' ? detail : 'all';
      onFloor(floor);
      apply(floor === '1' ? 'f1' : floor === '2' ? 'f2' : 'full');
    };
    const onReset = () => {
      onFloor('all');
      apply('full');
    };
    window.addEventListener('amo-focus', onFocus);
    window.addEventListener('amo-floor', onView);
    window.addEventListener('amo-reset-camera', onReset);
    return () => {
      window.removeEventListener('amo-focus', onFocus);
      window.removeEventListener('amo-floor', onView);
      window.removeEventListener('amo-reset-camera', onReset);
    };
  }, [onFloor]);

  useFrame((_, delta) => {
    if (!moving.current || !controls) return;
    const alpha = 1 - Math.pow(0.0015, delta);
    camera.position.lerp(goalPos.current, alpha);
    controls.target.lerp(goalTarget.current, alpha);
    controls.update();
    if (camera.position.distanceTo(goalPos.current) < 0.08) moving.current = false;
  });

  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.28}
      maxPolarAngle={1.32}
      minDistance={6}
      maxDistance={36}
      target={SHOTS.full.target}
    />
  );
}
