import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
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
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[w + 0.16, h + 0.16]} />
        <meshBasicMaterial color={glow} transparent opacity={0.28} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.04]} />
        <meshStandardMaterial color="#07111f" metalness={0.45} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.015]}>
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
            <Chair low={low} />
            <group position={[0, 0, 0.95]}>
              <Desk accent={member.accent} texture={textures.desks[member.id]} low={low} wide={member.floor === 2} />
            </group>
            <group position={[0, 1.72, 0.35]}>
              <mesh>
                <planeGeometry args={[1.35, 0.38]} />
                <meshBasicMaterial map={textures.signs[member.id]} transparent toneMapped={false} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
}

function Desk({ accent, texture, low, wide }: { accent: string; texture?: OfficeTextures['desks'][string]; low: boolean; wide: boolean }) {
  const w = wide ? 1.7 : 1.45;
  return (
    <group>
      <mesh position={[0, 0.76, 0]} castShadow={!low}>
        <boxGeometry args={[w, 0.07, 0.72]} />
        <meshStandardMaterial color="#f8fbff" roughness={0.28} metalness={0.08} />
      </mesh>
      <mesh position={[w * 0.42, 0.76, 0.42]} castShadow={!low}>
        <boxGeometry args={[0.55, 0.07, 0.7]} />
        <meshStandardMaterial color="#f8fbff" roughness={0.28} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.4, 0]}>
        <boxGeometry args={[w - 0.15, 0.62, 0.5]} />
        <meshStandardMaterial color="#d5deec" />
      </mesh>
      <mesh position={[0, 0.8, 0.34]}>
        <boxGeometry args={[w, 0.02, 0.03]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.8} toneMapped={false} />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <group key={x} position={[x * (wide ? 1.3 : 1), 1.08, 0.18]}>
          <mesh>
            <boxGeometry args={[0.52, 0.36, 0.04]} />
            <meshStandardMaterial color="#0b1426" />
          </mesh>
          <mesh position={[0, 0, -0.025]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.46, 0.3]} />
            <meshBasicMaterial map={texture} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Chair({ low }: { low: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 0.36, 8]} />
        <meshStandardMaterial color="#2c3548" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow={!low}>
        <boxGeometry args={[0.48, 0.07, 0.48]} />
        <meshStandardMaterial color="#2a3344" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.82, -0.2]} castShadow={!low}>
        <boxGeometry args={[0.48, 0.56, 0.07]} />
        <meshStandardMaterial color="#242c3c" roughness={0.5} />
      </mesh>
    </group>
  );
}

export function Plants() {
  return (
    <group>
      {PLANTS.map((plant, index) => (
        <Plant key={`${plant.x}-${plant.z}`} {...plant} variant={index} />
      ))}
    </group>
  );
}

function Plant({ x, y, z, scale, variant }: { x: number; y: number; z: number; scale: number; variant: number }) {
  const leaf = variant % 2 === 0 ? '#1c9a6e' : '#24966a';
  return (
    <group position={[x, y, z]} scale={scale}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.16, 0.13, 0.28, 10]} />
        <meshStandardMaterial color="#f7fbff" />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshStandardMaterial color={leaf} roughness={0.6} />
      </mesh>
      <mesh position={[0.16, 0.78, 0.05]}>
        <sphereGeometry args={[0.18, 10, 8]} />
        <meshStandardMaterial color="#2fbf84" roughness={0.55} />
      </mesh>
      <mesh position={[-0.12, 0.86, -0.04]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial color="#187a58" roughness={0.6} />
      </mesh>
      {variant % 3 === 0 ? (
        <mesh position={[0.05, 1.02, 0.08]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#ff4fd8" emissive="#ff4fd8" emissiveIntensity={0.5} />
        </mesh>
      ) : null}
    </group>
  );
}

export function HoloTable({ texture }: { texture: OfficeTextures['strategy'] }) {
  const rig = useRef<Group>(null);
  useFrame((_, delta) => {
    if (rig.current) rig.current.rotation.y += delta * 0.28;
  });
  return (
    <group position={[TABLE.x, 0, TABLE.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[1.05, 1.14, 48]} />
        <meshBasicMaterial color="#ff4ad8" transparent opacity={0.9} toneMapped={false} side={2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[1.28, 1.34, 56]} />
        <meshBasicMaterial color="#3de1ff" transparent opacity={0.8} toneMapped={false} side={2} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[1.15, 1.22, 0.1, 40]} />
        <meshStandardMaterial color="#f7fbff" roughness={0.25} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 0.02, 36]} />
        <meshStandardMaterial color="#12344a" emissive="#3de1ff" emissiveIntensity={0.55} />
      </mesh>
      <group position={[0, 1.85, -0.15]} rotation={[-0.12, 0, 0]}>
        <mesh position={[0, 0, -0.04]}>
          <planeGeometry args={[2.15, 1.28]} />
          <meshBasicMaterial color="#7af4ff" transparent opacity={0.18} toneMapped={false} />
        </mesh>
        <mesh>
          <planeGeometry args={[1.9, 1.12]} />
          <meshBasicMaterial map={texture} transparent opacity={0.92} toneMapped={false} />
        </mesh>
      </group>
      <group ref={rig} position={[0, 1.35, 0.35]}>
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.28, 0.46, 20, 1, true]} />
          <meshBasicMaterial color="#7af4ff" transparent opacity={0.45} side={2} toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.16, 14, 12]} />
          <meshBasicMaterial color="#d9fbff" wireframe toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0, 1.5, 0]} color="#8ef6ff" intensity={4} distance={5} />
    </group>
  );
}
