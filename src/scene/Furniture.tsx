import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { MEMBER_SEEDS } from '../domain/members';
import { DECK, LAYOUT, PLANTS, TABLE, TABLE_CHAIRS, type FloorView } from './layout';
import { SCREENS, type OfficeTextures } from './textures';

const GOLD = '#d4b36a';
const LEATHER = '#2a211c';
const WALNUT = '#5a3a24';
const FY = DECK.topY;

export function Screens({ textures, floorView }: { textures: OfficeTextures; floorView: FloorView }) {
  return (
    <group>
      {SCREENS.filter((screen) => visibleY(screen.position[1], floorView)).map((screen) => (
        <ScreenPanel key={screen.id} position={screen.position} rotation={screen.rotation} size={screen.size} texture={textures.screens[screen.id]} />
      ))}
    </group>
  );
}

export function ScreenPanel({
  position,
  rotation = [0, 0, 0],
  size,
  texture,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number];
  texture?: OfficeTextures['screens'][string];
}) {
  const [w, h] = size;
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w + 0.06, h + 0.06, 0.035]} radius={0.012} smoothness={3}>
        <meshStandardMaterial color="#0c0e12" metalness={0.45} roughness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Desks({ textures, low, floorView }: { textures: OfficeTextures; low: boolean; floorView: FloorView }) {
  return (
    <group>
      {MEMBER_SEEDS.map((member) => {
        const seat = LAYOUT[member.id]?.desk;
        if (!seat || !visibleY(seat.y, floorView)) return null;
        const monitors = member.id === 'ace' || member.id === 'nova' || member.id === 'byte' ? 2 : 1;
        return (
          <group key={member.id} position={[seat.x, seat.y, seat.z]} rotation={[0, seat.rot, 0]}>
            <Chair low={low} />
            <group position={[0, 0, 0.98]}>
              <Desk low={low} texture={textures.desks[member.id]} monitors={monitors} />
            </group>
          </group>
        );
      })}
    </group>
  );
}

function Desk({ low, texture, monitors }: { low: boolean; texture?: OfficeTextures['desks'][string]; monitors: number }) {
  return (
    <group>
      <RoundedBox args={[1.55, 0.06, 0.74]} radius={0.02} smoothness={2} position={[0, 0.76, 0]} castShadow={!low}>
        <meshStandardMaterial color={WALNUT} roughness={0.55} metalness={0.12} />
      </RoundedBox>
      <mesh position={[0, 0.792, 0.35]}>
        <boxGeometry args={[1.5, 0.012, 0.018]} />
        <meshStandardMaterial color={GOLD} metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.4, -0.02]}>
        <boxGeometry args={[1.32, 0.64, 0.5]} />
        <meshStandardMaterial color="#14161c" metalness={0.28} roughness={0.48} />
      </mesh>
      {monitors === 1 ? (
        <Monitor position={[0, 1.08, -0.08]} texture={texture} w={0.7} h={0.4} />
      ) : (
        <>
          <Monitor position={[-0.34, 1.08, -0.08]} texture={texture} w={0.58} h={0.36} />
          <Monitor position={[0.34, 1.08, -0.08]} texture={texture} w={0.58} h={0.36} />
        </>
      )}
      <pointLight position={[0, 1.15, 0.2]} color="#f3e2bc" intensity={0.25} distance={1.8} />
    </group>
  );
}

function Monitor({ position, texture, w, h }: { position: [number, number, number]; texture?: OfficeTextures['desks'][string]; w: number; h: number }) {
  return (
    <group position={position}>
      <mesh position={[0, -h * 0.55, 0]}>
        <cylinderGeometry args={[0.012, 0.016, 0.16, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.75} roughness={0.32} />
      </mesh>
      <RoundedBox args={[w, h, 0.028]} radius={0.008} smoothness={2}>
        <meshStandardMaterial color="#0b0d11" metalness={0.4} roughness={0.32} />
      </RoundedBox>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[w - 0.035, h - 0.035]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Chair({ low }: { low: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.035, 0.05, 0.34, 12]} />
        <meshStandardMaterial color={GOLD} metalness={0.78} roughness={0.3} />
      </mesh>
      <RoundedBox args={[0.48, 0.07, 0.48]} radius={0.03} position={[0, 0.46, 0]} castShadow={!low}>
        <meshStandardMaterial color={LEATHER} roughness={0.62} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.52, 0.07]} radius={0.03} position={[0, 0.78, -0.2]} castShadow={!low}>
        <meshStandardMaterial color="#1a1512" roughness={0.66} />
      </RoundedBox>
    </group>
  );
}

export function Plants({ floorView }: { floorView: FloorView }) {
  return (
    <group>
      {PLANTS.filter((plant) => visibleY(plant.y, floorView)).map((plant) => (
        <Plant key={`${plant.x}-${plant.z}`} {...plant} />
      ))}
    </group>
  );
}

function Plant({ x, y, z, scale }: { x: number; y: number; z: number; scale: number }) {
  const leaf = useMemo(() => leafTexture(), []);
  useEffect(() => () => leaf.dispose(), [leaf]);
  const leaves = [
    [0.05, 0.7, 0, 0.4],
    [-0.12, 0.85, 0.04, -0.5],
    [0.16, 0.78, -0.02, 0.8],
    [0.02, 0.95, 0.1, 0.1],
    [-0.04, 0.62, -0.1, -0.9],
  ] as const;
  return (
    <group position={[x, y, z]} scale={scale}>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.16, 0.13, 0.28, 12]} />
        <meshStandardMaterial color="#1c140e" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.025, 12]} />
        <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.32} />
      </mesh>
      {leaves.map(([lx, ly, lz, rot]) => (
        <mesh key={ly} position={[lx, ly, lz]} rotation={[0.3, rot, 0.4]}>
          <planeGeometry args={[0.28, 0.46]} />
          <meshStandardMaterial map={leaf} transparent roughness={0.7} side={2} />
        </mesh>
      ))}
    </group>
  );
}

export function MeetingRoom({ floorView, low }: { floorView: FloorView; low: boolean }) {
  if (floorView === '1') return null;
  return (
    <group>
      <mesh position={[TABLE.x, FY + 0.78, TABLE.z]} scale={[1.72, 1, 1]} castShadow={!low}>
        <cylinderGeometry args={[1.05, 1.08, 0.08, 48]} />
        <meshStandardMaterial color="#3a2618" roughness={0.48} metalness={0.16} />
      </mesh>
      <mesh position={[TABLE.x, FY + 0.83, TABLE.z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.72, 1, 1]}>
        <ringGeometry args={[0.98, 1.04, 48]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.28} />
      </mesh>
      {TABLE_CHAIRS.map((chair) => (
        <group key={`${chair.x}-${chair.z}`} position={[chair.x, chair.y, chair.z]} rotation={[0, chair.rot, 0]}>
          <Chair low={low} />
        </group>
      ))}
    </group>
  );
}

export function Lounge({ floorView }: { floorView: FloorView }) {
  if (floorView === '2') return null;
  return (
    <group position={[0.05, 0, 4.25]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[1.55, 32]} />
        <meshStandardMaterial color="#3a2a22" roughness={0.85} />
      </mesh>
      <Sofa position={[-0.95, 0, 0.15]} rotation={Math.PI / 2} />
      <Sofa position={[0.95, 0, -0.05]} rotation={-Math.PI / 2} />
      <RoundedBox args={[0.9, 0.08, 0.55]} radius={0.03} position={[0, 0.32, 0.05]}>
        <meshStandardMaterial color="#1a1c22" metalness={0.25} roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 0.37, 0.05]}>
        <boxGeometry args={[0.86, 0.015, 0.5]} />
        <meshStandardMaterial color={GOLD} metalness={0.75} roughness={0.3} />
      </mesh>
      <group position={[1.35, 0, 0.85]}>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.4, 8]} />
          <meshStandardMaterial color="#cfc6ba" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <coneGeometry args={[0.22, 0.28, 16, 1, true]} />
          <meshStandardMaterial color="#f0d7a0" emissive="#e2b85e" emissiveIntensity={0.45} side={2} />
        </mesh>
        <pointLight position={[0, 1.1, 0]} color="#f3e2bc" intensity={0.8} distance={3.5} />
      </group>
    </group>
  );
}

function Sofa({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[1.35, 0.28, 0.55]} radius={0.06} position={[0, 0.32, 0]}>
        <meshStandardMaterial color="#3a2418" roughness={0.7} />
      </RoundedBox>
      <RoundedBox args={[1.35, 0.42, 0.12]} radius={0.04} position={[0, 0.58, -0.22]}>
        <meshStandardMaterial color="#2a1a12" roughness={0.72} />
      </RoundedBox>
    </group>
  );
}

export function CommandGlobe({ floorView }: { floorView: FloorView }) {
  const rig = useRef<Group>(null);
  const icons = useMemo(() => iconTextures(), []);
  useFrame((_, delta) => {
    if (rig.current) rig.current.rotation.y += delta * 0.28;
  });
  if (floorView === '2') return null;
  return (
    <group position={[0.15, 0, 1.65]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[0.72, 0.8, 40]} />
        <meshStandardMaterial color="#3d8bff" emissive="#1d4e86" emissiveIntensity={0.8} />
      </mesh>
      <group ref={rig} position={[0, 1.15, 0]}>
        <mesh>
          <sphereGeometry args={[0.48, 28, 20]} />
          <meshStandardMaterial color="#071426" emissive="#1a6cff" emissiveIntensity={0.7} wireframe />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.34, 24, 16]} />
          <meshStandardMaterial color="#0d2a4e" emissive="#3d8bff" emissiveIntensity={0.85} roughness={0.25} metalness={0.2} />
        </mesh>
        {icons.map((map, index) => {
          const angle = (index / icons.length) * Math.PI * 2;
          return (
            <mesh key={map.uuid} position={[Math.cos(angle) * 0.78, Math.sin(index) * 0.12, Math.sin(angle) * 0.78]}>
              <planeGeometry args={[0.16, 0.16]} />
              <meshBasicMaterial map={map} transparent toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <pointLight position={[0, 1.2, 0]} color="#3d8bff" intensity={1.6} distance={4.2} />
    </group>
  );
}

export function ServerRacks({ floorView }: { floorView: FloorView }) {
  if (floorView === '2') return null;
  return (
    <group position={[7.55, 0, 3.15]}>
      {[0, 0.55].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <RoundedBox args={[0.42, 1.45, 0.38]} radius={0.02} position={[0, 0.78, 0]}>
            <meshStandardMaterial color="#14161c" metalness={0.45} roughness={0.38} />
          </RoundedBox>
          {[0.35, 0.55, 0.75, 0.95, 1.15].map((y, index) => (
            <mesh key={y} position={[0.22, y, 0]}>
              <boxGeometry args={[0.015, 0.05, 0.22]} />
              <meshStandardMaterial
                color={index % 2 === 0 ? '#3d8bff' : GOLD}
                emissive={index % 2 === 0 ? '#1d4e86' : '#8a6428'}
                emissiveIntensity={0.5}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function leafTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立葉片');
  ctx.clearRect(0, 0, 128, 256);
  ctx.fillStyle = '#2c6a42';
  ctx.beginPath();
  ctx.moveTo(64, 6);
  ctx.bezierCurveTo(124, 70, 108, 190, 64, 248);
  ctx.bezierCurveTo(20, 190, 4, 70, 64, 6);
  ctx.fill();
  ctx.strokeStyle = '#173d28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 20);
  ctx.lineTo(64, 230);
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function iconTextures(): THREE.Texture[] {
  return ['圖', '人', '廣', '齒', '表', '鏈'].map((glyph) => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('無法建立圖示');
    ctx.clearRect(0, 0, 128, 128);
    ctx.strokeStyle = '#9fd0ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, 96, 96);
    ctx.fillStyle = '#d7ecff';
    ctx.font = '700 54px "Droid Sans Fallback", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 64, 68);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  });
}

function visibleY(y: number, floorView: FloorView): boolean {
  if (floorView === 'all') return true;
  return floorView === '2' ? y >= 2.5 : y < 2.5;
}
