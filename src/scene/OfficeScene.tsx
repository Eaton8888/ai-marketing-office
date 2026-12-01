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
      <hemisphereLight args={['#f7f4ff', '#d5d0ea', 1.05]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 14, 8]}
        intensity={1.65}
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
      <pointLight position={[-8, 5.5, 1]} color="#ff4ad8" intensity={9} distance={18} />
      <pointLight position={[8, 6, 2]} color="#3de1ff" intensity={11} distance={20} />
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
          <Bloom intensity={0.72} luminanceThreshold={0.72} mipmapBlur radius={0.5} />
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
            vec3 top = vec3(0.80, 0.76, 0.96);
            vec3 mid = vec3(0.63, 0.58, 0.88);
            vec3 bot = vec3(0.47, 0.43, 0.74);
            vec3 col = mix(bot, mix(mid, top, smoothstep(0.0, 1.0, h)), 0.85 + h * 0.15);
            float streak = smoothstep(0.965, 1.0, sin(vPos.x * 1.55 + vPos.z * 0.35));
            float streak2 = smoothstep(0.972, 1.0, sin(vPos.x * 0.72 - 1.4));
            col += vec3(0.55, 0.9, 1.0) * streak * 0.45;
            col += vec3(1.0, 0.45, 0.9) * streak2 * 0.32;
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
      minPolarAngle={0.86}
      maxPolarAngle={1.18}
      minAzimuthAngle={-0.4}
      maxAzimuthAngle={0.95}
      minDistance={16}
      maxDistance={32}
      target={[0, 1.15, -0.35]}
    />
  );
}
