import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { MEMBER_SEEDS } from '../domain/members';
import { LAYOUT, PLANTS, TABLE } from './layout';
import { LeatherMaterial } from './materials';
import type { OfficeTextures } from './textures';

export function Screens({ textures }: { textures: OfficeTextures }) {
  void textures;
  return null;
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
        <meshStandardMaterial color="#1c1916" metalness={0.25} roughness={0.5} />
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
              <Desk textures={textures} texture={textures.desks[member.id]} low={low} wide={member.floor === 2} />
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

function Desk({ textures, texture, low, wide }: { textures: OfficeTextures; texture?: OfficeTextures['desks'][string]; low: boolean; wide: boolean }) {
  const w = wide ? 1.7 : 1.45;
  return (
    <group>
      <mesh position={[0, 0.76, 0]} castShadow={!low}>
        <boxGeometry args={[w, 0.07, 0.72]} />
        <meshStandardMaterial color="#e7d5bc" roughness={0.72} metalness={0.04} />
      </mesh>
      <mesh position={[w * 0.42, 0.76, 0.42]} castShadow={!low}>
        <boxGeometry args={[0.55, 0.07, 0.7]} />
        <meshStandardMaterial color="#e7d5bc" roughness={0.72} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.4, 0.02]}>
        <boxGeometry args={[w - 0.12, 0.64, 0.46]} />
        <LeatherMaterial textures={textures} repeat={[1, 0.55]} />
      </mesh>
      <mesh position={[0, 0.8, 0.34]}>
        <boxGeometry args={[w, 0.015, 0.025]} />
        <meshStandardMaterial color="#b08d57" metalness={0.75} roughness={0.34} />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <group key={x} position={[x * (wide ? 1.3 : 1), 1.08, 0.18]}>
          <mesh>
            <boxGeometry args={[0.52, 0.36, 0.04]} />
            <meshStandardMaterial color="#1c1916" />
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
        <meshStandardMaterial color="#b08d57" metalness={0.7} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.48, 0]} castShadow={!low}>
        <boxGeometry args={[0.48, 0.07, 0.48]} />
        <meshStandardMaterial color="#8d5a36" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.82, -0.2]} castShadow={!low}>
        <boxGeometry args={[0.48, 0.56, 0.07]} />
        <meshStandardMaterial color="#6b422c" roughness={0.68} />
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
  const leaf = variant % 2 === 0 ? '#2f4a3c' : '#3d5c4a';
  return (
    <group position={[x, y, z]} scale={scale}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.16, 0.13, 0.28, 10]} />
        <meshStandardMaterial color="#f7f1e6" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.03, 10]} />
        <meshStandardMaterial color="#b08d57" metalness={0.7} roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshStandardMaterial color={leaf} roughness={0.6} />
      </mesh>
      <mesh position={[0.16, 0.78, 0.05]}>
        <sphereGeometry args={[0.18, 10, 8]} />
        <meshStandardMaterial color="#3f6b4e" roughness={0.7} />
      </mesh>
      <mesh position={[-0.12, 0.86, -0.04]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial color="#2a4636" roughness={0.7} />
      </mesh>
      {variant % 3 === 0 ? (
        <mesh position={[0.05, 1.02, 0.08]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#f4efe6" />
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
        <ringGeometry args={[1.15, 1.2, 48]} />
        <meshStandardMaterial color="#b08d57" metalness={0.75} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[1.15, 1.22, 0.1, 40]} />
        <meshStandardMaterial color="#2a241e" roughness={0.55} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.64, 0]}>
        <cylinderGeometry args={[0.92, 0.92, 0.02, 36]} />
        <meshPhysicalMaterial color="#f4efe6" transparent opacity={0.55} roughness={0.28} metalness={0.05} />
      </mesh>
      <group position={[0, 1.72, -0.15]} rotation={[-0.08, 0, 0]}>
        <mesh position={[0, 0, -0.03]}>
          <planeGeometry args={[2.05, 1.22]} />
          <meshStandardMaterial color="#b08d57" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh>
          <planeGeometry args={[1.9, 1.12]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
      <group ref={rig} position={[0, 0.72, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.55, 0.58, 32]} />
          <meshStandardMaterial color="#c4a574" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
      <pointLight position={[0, 1.4, 0]} color="#fff4e0" intensity={1.4} distance={4.5} />
    </group>
  );
}
