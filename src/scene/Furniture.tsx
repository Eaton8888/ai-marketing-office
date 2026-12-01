import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, RoundedBox } from '@react-three/drei';
import type { Group } from 'three';
import { MEMBER_SEEDS } from '../domain/members';
import { LAYOUT, PLANTS, TABLE } from './layout';
import { SCREENS, type OfficeTextures } from './textures';

export function Screens({ textures }: { textures: OfficeTextures }) {
  return (
    <group>
      {SCREENS.map((screen) => (
        <ScreenPanel
          key={screen.id}
          position={screen.position}
          rotation={screen.rotation}
          size={screen.size}
          glow={screen.glow}
          texture={textures.screens[screen.id]}
        />
      ))}
    </group>
  );
}

export function ScreenPanel({
  position,
  rotation = [0, 0, 0],
  size,
  glow,
  texture,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number];
  glow: string;
  texture?: OfficeTextures['screens'][string];
}) {
  const [w, h] = size;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.045]}>
        <planeGeometry args={[w + 0.22, h + 0.22]} />
        <meshBasicMaterial color={glow} transparent opacity={0.22} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.045]} />
        <meshStandardMaterial color="#07111f" metalness={0.45} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Desks({ textures, low }: { textures: OfficeTextures; low: boolean }) {
  return (
    <group>
      {MEMBER_SEEDS.map((member) => {
        const seat = LAYOUT[member.id]?.desk;
        if (!seat) return null;
        return (
          <group key={member.id} position={[seat.x, seat.y, seat.z]} rotation={[0, seat.rot, 0]}>
            <Chair accent={member.accent} low={low} />
            <group position={[0, 0, 0.86]}>
              <Desk accent={member.accent} texture={textures.desks[member.id]} low={low} />
            </group>
            <Html position={[0, 1.72, 0.7]} center distanceFactor={18} zIndexRange={[6, 0]} pointerEvents="none">
              <div className="zone-sign">{member.zone}</div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

function Desk({ accent, texture, low }: { accent: string; texture?: OfficeTextures['desks'][string]; low: boolean }) {
  return (
    <group>
      <RoundedBox args={[1.46, 0.08, 0.74]} radius={0.03} smoothness={2} position={[0, 0.76, 0]} castShadow={!low}>
        <meshStandardMaterial color="#f8fbff" roughness={0.4} metalness={0.04} />
      </RoundedBox>
      <mesh position={[0, 0.38, 0]}>
        <boxGeometry args={[1.28, 0.66, 0.58]} />
        <meshStandardMaterial color="#d7e2f1" />
      </mesh>
      <mesh position={[0, 0.81, 0.34]}>
        <boxGeometry args={[1.46, 0.02, 0.035]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.7} toneMapped={false} />
      </mesh>
      <group position={[0, 1.08, 0.22]}>
        <mesh>
          <boxGeometry args={[0.92, 0.54, 0.045]} />
          <meshStandardMaterial color="#0b1426" metalness={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, -0.028]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.82, 0.44]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[0, 0.78, 0.02]}>
        <boxGeometry args={[0.42, 0.018, 0.14]} />
        <meshStandardMaterial color="#9eb0c8" emissive="#3de1ff" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function Chair({ accent, low }: { accent: string; low: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.28, 8]} />
        <meshStandardMaterial color="#90a4be" metalness={0.45} roughness={0.3} />
      </mesh>
      <RoundedBox args={[0.52, 0.08, 0.5]} radius={0.03} smoothness={2} position={[0, 0.46, 0]} castShadow={!low}>
        <meshStandardMaterial color="#f5f8fc" />
      </RoundedBox>
      <RoundedBox args={[0.52, 0.52, 0.08]} radius={0.04} smoothness={2} position={[0, 0.78, -0.2]} castShadow={!low}>
        <meshStandardMaterial color="#f5f8fc" />
      </RoundedBox>
      <mesh position={[0, 0.84, -0.15]}>
        <boxGeometry args={[0.16, 0.16, 0.02]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Plants() {
  return (
    <group>
      {PLANTS.map((plant, index) => (
        <Plant key={index} {...plant} />
      ))}
    </group>
  );
}

function Plant({ x, y, z, scale, bloom }: { x: number; y: number; z: number; scale: number; bloom: boolean }) {
  return (
    <group position={[x, y, z]} scale={scale}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.16, 0.12, 0.26, 8]} />
        <meshStandardMaterial color="#f7fbff" />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <sphereGeometry args={[0.22, 12, 10]} />
        <meshStandardMaterial color="#1f9d72" roughness={0.65} />
      </mesh>
      <mesh position={[0.14, 0.5, 0.04]}>
        <sphereGeometry args={[0.13, 10, 8]} />
        <meshStandardMaterial color="#2fce8e" roughness={0.55} />
      </mesh>
      {bloom ? (
        <mesh position={[-0.08, 0.58, 0.08]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#ff4fd8" emissive="#ff4fd8" emissiveIntensity={0.7} />
        </mesh>
      ) : null}
    </group>
  );
}

export function HoloTable() {
  const rig = useRef<Group>(null);
  useFrame((_, delta) => {
    if (rig.current) rig.current.rotation.y += delta * 0.35;
  });
  return (
    <group position={[TABLE.x, 0, TABLE.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[1.15, 1.24, 48]} />
        <meshBasicMaterial color="#ff4ad8" transparent opacity={0.85} toneMapped={false} side={2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[1.42, 1.48, 56]} />
        <meshBasicMaterial color="#3de1ff" transparent opacity={0.75} toneMapped={false} side={2} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow>
        <cylinderGeometry args={[1.28, 1.36, 0.12, 40]} />
        <meshStandardMaterial color="#f7fbff" roughness={0.35} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.69, 0]}>
        <cylinderGeometry args={[1.05, 1.05, 0.02, 36]} />
        <meshStandardMaterial color="#12344a" emissive="#3de1ff" emissiveIntensity={0.45} roughness={0.15} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.15, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.62, 0.95, 28, 1, true]} />
        <meshBasicMaterial color="#7af4ff" transparent opacity={0.28} side={2} toneMapped={false} />
      </mesh>
      <group ref={rig} position={[0, 1.72, 0]}>
        <mesh>
          <sphereGeometry args={[0.28, 18, 14]} />
          <meshBasicMaterial color="#bff8ff" wireframe transparent opacity={0.9} toneMapped={false} />
        </mesh>
        <mesh rotation={[0.6, 0.4, 0]}>
          <torusKnotGeometry args={[0.2, 0.045, 48, 8]} />
          <meshStandardMaterial color="#9af6ff" emissive="#3de1ff" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (index / 8) * Math.PI * 2;
          return (
            <mesh key={index} position={[Math.cos(angle) * 0.62, (index % 3) * 0.16 - 0.1, Math.sin(angle) * 0.62]}>
              <boxGeometry args={[0.08, 0.16, 0.02]} />
              <meshBasicMaterial color={index % 2 ? '#ff4fd8' : '#3de1ff'} transparent opacity={0.9} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <pointLight position={[0, 1.4, 0]} color="#7af6ff" intensity={6} distance={6} />
      <Html position={[0, 2.45, 0]} center distanceFactor={16} zIndexRange={[5, 0]} pointerEvents="none">
        <div className="holo-label">策略會議 · 示意資料</div>
      </Html>
    </group>
  );
}
