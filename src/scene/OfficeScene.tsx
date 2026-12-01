import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { Member } from '../types';
import { Architecture } from './Architecture';
import { Avatars } from './Avatars';
import { Desks, HoloTable, Plants, Screens } from './Furniture';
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

  return (
    <>
      <Backdrop />
      <hemisphereLight args={['#fff6ea', '#cbbba6', 0.72]} />
      <ambientLight intensity={0.38} color="#fff4e8" />
      <directionalLight
        position={[6, 14, 8]}
        intensity={1.45}
        color="#fff8ee"
        castShadow={!low}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={42}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.00035}
      />
      <pointLight position={[-3.2, 3.2, 1.2]} color="#fff4e0" intensity={2.2} distance={10} />
      <pointLight position={[4.2, 2.8, 2.4]} color="#e7c48a" intensity={1.1} distance={7} />
      <Architecture textures={textures} low={low} />
      <Screens textures={textures} />
      <Desks textures={textures} low={low} />
      <Plants />
      <HoloTable texture={textures.strategy} />
      <Avatars members={members} gathering={gathering} onSelectMember={onSelectMember} onSelectCeo={onSelectCeo} />
      {!low ? <ContactShadows position={[0, -1.35, -0.4]} opacity={0.28} scale={24} blur={2.4} far={5} /> : null}
      <CameraRig />
      {!low ? (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom intensity={0.08} luminanceThreshold={0.92} mipmapBlur radius={0.25} />
        </EffectComposer>
      ) : null}
    </>
  );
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
            float h = clamp(vPos.y / 26.0 + 0.45, 0.0, 1.0);
            vec3 top = vec3(0.95, 0.91, 0.84);
            vec3 mid = vec3(0.86, 0.80, 0.71);
            vec3 bot = vec3(0.72, 0.66, 0.58);
            vec3 col = mix(bot, mix(mid, top, smoothstep(0.0, 1.0, h)), 0.9);
            float wash = smoothstep(0.92, 1.0, sin(vPos.x * 0.35 + 0.4));
            col += vec3(0.08, 0.05, 0.02) * wash * 0.25;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh>
      <sphereGeometry args={[34, 28, 18]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

function CameraRig() {
  const controls = useThree((state) => state.controls) as { saveState?: () => void; reset?: () => void } | null;
  useEffect(() => {
    controls?.saveState?.();
    const onReset = () => controls?.reset?.();
    window.addEventListener('amo-reset-camera', onReset);
    return () => window.removeEventListener('amo-reset-camera', onReset);
  }, [controls]);
  return (
    <OrbitControls
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={0.9}
      maxPolarAngle={1.2}
      minAzimuthAngle={-0.55}
      maxAzimuthAngle={0.85}
      minDistance={14}
      maxDistance={30}
      target={[0, 0.35, 0.2]}
    />
  );
}
