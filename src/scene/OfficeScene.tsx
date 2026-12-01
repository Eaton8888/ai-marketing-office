import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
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
      <color attach="background" args={['#070b16']} />
      <fog attach="fog" args={['#070b16', 32, 64]} />
      <hemisphereLight args={['#f5f8ff', '#c5d0e2', 0.88]} />
      <ambientLight intensity={0.26} />
      <directionalLight
        position={[9, 16, 8]}
        intensity={1.5}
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
      <HoloTable />
      <Avatars members={members} gathering={gathering} onSelectMember={onSelectMember} onSelectCeo={onSelectCeo} />
      <Html position={[0, 4.5, -1.62]} center pointerEvents="none" distanceFactor={22} zIndexRange={[4, 0]}>
        <div className="floor-sign">2F 行銷數據指揮中心</div>
      </Html>
      <Html position={[0, 0.4, 6.05]} center pointerEvents="none" distanceFactor={20} zIndexRange={[4, 0]}>
        <div className="floor-sign">1F 創意與行銷執行中心</div>
      </Html>
      <Html position={[0, -0.32, 7.25]} center pointerEvents="none" distanceFactor={13} zIndexRange={[4, 0]}>
        <div className="plinth-label">
          <strong>AI MARKETING OFFICE</strong>
          <span>AI 行銷策略指揮中心</span>
          <small>策略 · 會議 · 分析 · 成長</small>
        </div>
      </Html>
      {!low ? <ContactShadows position={[0, -0.98, -0.5]} opacity={0.32} scale={38} blur={2.2} far={7} /> : null}
      <CameraRig />
      {!low ? (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          <Bloom intensity={0.4} luminanceThreshold={0.88} mipmapBlur radius={0.42} />
        </EffectComposer>
      ) : null}
    </>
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
      minPolarAngle={0.5}
      maxPolarAngle={1.18}
      minAzimuthAngle={-0.9}
      maxAzimuthAngle={0.95}
      minDistance={10}
      maxDistance={30}
      target={[0, 2.15, -0.15]}
    />
  );
}
