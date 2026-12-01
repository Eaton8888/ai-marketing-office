import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { MEMBER_SEEDS } from '../domain/members';
import { DECK, EXTRA_STATIONS, LAYOUT, PLANTS, TABLE, TABLE_CHAIRS, type FloorView } from './layout';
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
        return (
          <group key={member.id} position={[seat.x, seat.y, seat.z]} rotation={[0, seat.rot, 0]}>
            <Chair low={low} />
            <group position={[0, 0, 0.98]}>
              <Desk low={low} texture={textures.desks[member.id]} />
            </group>
          </group>
        );
      })}
      <ExtraStations floorView={floorView} low={low} texture={textures.desks.ace} />
    </group>
  );
}

function Desk({ low, texture }: { low: boolean; texture?: OfficeTextures['desks'][string] }) {
  return (
    <group>
      <RoundedBox args={[1.7, 0.06, 0.74]} radius={0.02} smoothness={2} position={[0, 0.76, 0]} castShadow={!low}>
        <meshStandardMaterial color={WALNUT} roughness={0.55} metalness={0.12} />
      </RoundedBox>
      <mesh position={[0, 0.792, 0.35]}>
        <boxGeometry args={[1.64, 0.012, 0.018]} />
        <meshStandardMaterial color={GOLD} metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.4, -0.02]}>
        <boxGeometry args={[1.4, 0.64, 0.5]} />
        <meshStandardMaterial color="#14161c" metalness={0.28} roughness={0.48} />
      </mesh>
      {[-0.5, 0, 0.5].map((x) => (
        <Monitor key={x} position={[x, 1.05, -0.08]} texture={texture} w={0.44} h={0.3} />
      ))}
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
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.18, 0.012, 6, 12]} />
        <meshStandardMaterial color="#2a241c" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.03, 0.045, 0.32, 10]} />
        <meshStandardMaterial color={GOLD} metalness={0.78} roughness={0.3} />
      </mesh>
      <RoundedBox args={[0.5, 0.08, 0.5]} radius={0.04} position={[0, 0.46, 0]} castShadow={!low}>
        <meshStandardMaterial color={LEATHER} roughness={0.55} />
      </RoundedBox>
      <RoundedBox args={[0.5, 0.62, 0.07]} radius={0.04} position={[0, 0.82, -0.2]} castShadow={!low}>
        <meshStandardMaterial color="#1a1512" roughness={0.6} />
      </RoundedBox>
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, 0.58, 0]}>
          <boxGeometry args={[0.05, 0.05, 0.36]} />
          <meshStandardMaterial color="#241c16" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function ExtraStations({
  floorView,
  low,
  texture,
}: {
  floorView: FloorView;
  low: boolean;
  texture?: OfficeTextures['desks'][string];
}) {
  const seats = EXTRA_STATIONS.filter((seat) => visibleY(seat.y, floorView));
  const tops = useRef<THREE.InstancedMesh>(null);
  const screens = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const topMesh = tops.current;
    const screenMesh = screens.current;
    if (!topMesh || !screenMesh) return;
    const dummy = new THREE.Object3D();
    const local = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    seats.forEach((seat, index) => {
      quaternion.setFromEuler(new THREE.Euler(0, seat.rot, 0));
      local.set(0, 0.76, 0.98).applyQuaternion(quaternion);
      dummy.position.set(seat.x + local.x, seat.y + local.y, seat.z + local.z);
      dummy.quaternion.copy(quaternion);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      topMesh.setMatrixAt(index, dummy.matrix);
      [-0.48, 0, 0.48].forEach((offset, screenIndex) => {
        local.set(offset, 1.05, 0.9).applyQuaternion(quaternion);
        dummy.position.set(seat.x + local.x, seat.y + local.y, seat.z + local.z);
        dummy.updateMatrix();
        screenMesh.setMatrixAt(index * 3 + screenIndex, dummy.matrix);
      });
    });
    topMesh.instanceMatrix.needsUpdate = true;
    screenMesh.instanceMatrix.needsUpdate = true;
  }, [floorView, seats.length]);
  if (seats.length === 0) return null;
  return (
    <group>
      <instancedMesh ref={tops} args={[undefined, undefined, seats.length]} castShadow={!low}>
        <boxGeometry args={[1.55, 0.06, 0.7]} />
        <meshStandardMaterial color={WALNUT} roughness={0.55} metalness={0.12} />
      </instancedMesh>
      <instancedMesh ref={screens} args={[undefined, undefined, seats.length * 3]}>
        <boxGeometry args={[0.42, 0.28, 0.02]} />
        <meshStandardMaterial color="#0c0e12" metalness={0.35} roughness={0.4} />
      </instancedMesh>
      {seats.map((seat) => (
        <group key={`${seat.x}-${seat.z}`} position={[seat.x, seat.y, seat.z]} rotation={[0, seat.rot, 0]}>
          {[-0.48, 0, 0.48].map((x) => (
            <mesh key={x} position={[x, 1.05, 0.91]}>
              <planeGeometry args={[0.36, 0.22]} />
              <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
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
    <group position={[0.05, 0, 4.35]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0.1]} receiveShadow>
        <circleGeometry args={[1.85, 32]} />
        <meshStandardMaterial color="#3a2a22" roughness={0.9} />
      </mesh>
      <Sofa position={[-0.15, 0, -0.55]} rotation={0} length={2.1} />
      <Sofa position={[-1.15, 0, 0.35]} rotation={Math.PI / 2} length={1.15} />
      <Armchair position={[1.05, 0, 0.15]} rotation={-Math.PI / 2} />
      <Armchair position={[0.85, 0, 0.95]} rotation={-2.4} />
      <mesh position={[0.15, 0.28, 0.35]}>
        <cylinderGeometry args={[0.38, 0.4, 0.08, 20]} />
        <meshStandardMaterial color="#1c1916" metalness={0.25} roughness={0.4} />
      </mesh>
      <mesh position={[0.15, 0.33, 0.35]}>
        <torusGeometry args={[0.36, 0.012, 6, 24]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[-0.85, 0.18, 0.85]}>
        <cylinderGeometry args={[0.22, 0.24, 0.16, 16]} />
        <meshStandardMaterial color="#2a211c" roughness={0.65} />
      </mesh>
      <group position={[1.45, 0, -0.35]}>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 1.5, 8]} />
          <meshStandardMaterial color="#cfc6ba" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.15, 1.45, 0]} rotation={[0.4, 0, 0.5]}>
          <coneGeometry args={[0.26, 0.32, 16, 1, true]} />
          <meshStandardMaterial color="#f0d7a0" emissive="#e2b85e" emissiveIntensity={0.55} side={2} />
        </mesh>
        <pointLight position={[0.1, 1.2, 0.1]} color="#f3e2bc" intensity={1.1} distance={4.2} />
      </group>
    </group>
  );
}

function Sofa({ position, rotation, length }: { position: [number, number, number]; rotation: number; length: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[length, 0.32, 0.62]} radius={0.07} position={[0, 0.32, 0]}>
        <meshStandardMaterial color="#3a2418" roughness={0.62} />
      </RoundedBox>
      <RoundedBox args={[length, 0.46, 0.12]} radius={0.04} position={[0, 0.62, -0.26]}>
        <meshStandardMaterial color="#2a1a12" roughness={0.66} />
      </RoundedBox>
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[0.1, 0.32, 0.62]} radius={0.03} position={[(length / 2 - 0.02) * side, 0.48, 0]}>
          <meshStandardMaterial color="#2a1a12" roughness={0.66} />
        </RoundedBox>
      ))}
    </group>
  );
}

function Armchair({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={[0.62, 0.28, 0.58]} radius={0.06} position={[0, 0.3, 0]}>
        <meshStandardMaterial color="#3a2418" roughness={0.62} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.42, 0.1]} radius={0.04} position={[0, 0.55, -0.24]}>
        <meshStandardMaterial color="#2a1a12" roughness={0.66} />
      </RoundedBox>
    </group>
  );
}

export function CommandGlobe({ floorView }: { floorView: FloorView }) {
  const rig = useRef<Group>(null);
  const icons = useMemo(() => iconTextures(), []);
  const label = useMemo(() => aiLabel(), []);
  useEffect(() => () => label.dispose(), [label]);
  useFrame((_, delta) => {
    if (rig.current) rig.current.rotation.y += delta * 0.18;
  });
  if (floorView === '2') return null;
  return (
    <group position={[0.15, 0, 1.65]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.78, 0.92, 48]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.28} emissive="#8a6428" emissiveIntensity={0.25} />
      </mesh>
      <group ref={rig} position={[0, 1.2, 0]}>
        <mesh>
          <sphereGeometry args={[0.46, 28, 20]} />
          <meshStandardMaterial color="#071426" emissive="#1a6cff" emissiveIntensity={0.85} wireframe />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.3, 24, 16]} />
          <meshStandardMaterial color="#0d2a4e" emissive="#3d8bff" emissiveIntensity={1} roughness={0.2} metalness={0.15} />
        </mesh>
        {[0.22, 0.38, 0.5].map((radius) => (
          <mesh key={radius} rotation={[Math.PI / 2.4, 0.2, 0]}>
            <torusGeometry args={[radius, 0.008, 6, 40]} />
            <meshBasicMaterial color="#7eb6ff" transparent opacity={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.32]}>
          <planeGeometry args={[0.28, 0.16]} />
          <meshBasicMaterial map={label} transparent toneMapped={false} />
        </mesh>
        {icons.map((map, index) => {
          const angle = (index / icons.length) * Math.PI * 2;
          const radius = index % 2 === 0 ? 0.82 : 1.05;
          const lift = index % 2 === 0 ? 0.08 : -0.16;
          return (
            <mesh key={map.uuid} position={[Math.cos(angle) * radius, lift, Math.sin(angle) * radius]} rotation={[0, -angle + Math.PI / 2, 0]}>
              <planeGeometry args={[0.28, 0.18]} />
              <meshBasicMaterial map={map} transparent toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <pointLight position={[0, 1.2, 0]} color="#3d8bff" intensity={1.4} distance={3.6} />
    </group>
  );
}

export function ServerRacks({ floorView, low }: { floorView: FloorView; low: boolean }) {
  const leds = useRef<THREE.InstancedMesh>(null);
  const count = 24;
  useLayoutEffect(() => {
    const mesh = leds.current;
    if (!mesh || floorView === '2') return;
    const dummy = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const rack = Math.floor(index / 6);
      const row = index % 6;
      dummy.position.set(7.72, 0.4 + row * 0.18, 2.7 + rack * 0.42);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [floorView]);
  useFrame(({ clock }) => {
    const mesh = leds.current;
    if (!mesh || low) return;
    const color = new THREE.Color();
    const time = clock.elapsedTime;
    for (let index = 0; index < count; index += 1) {
      const on = Math.sin(time * 4 + index * 0.7) > 0;
      color.set(on ? (index % 3 === 0 ? '#d4b36a' : '#3d8bff') : '#102033');
      mesh.setColorAt(index, color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  if (floorView === '2') return null;
  return (
    <group>
      {[0, 1, 2, 3].map((rack) => (
        <mesh key={rack} position={[7.55, 0.85, 2.7 + rack * 0.42]}>
          <boxGeometry args={[0.4, 1.55, 0.34]} />
          <meshStandardMaterial color="#12141a" metalness={0.45} roughness={0.4} />
        </mesh>
      ))}
      <instancedMesh ref={leds} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.02, 0.04, 0.16]} />
        <meshStandardMaterial emissive="#3d8bff" emissiveIntensity={0.8} toneMapped={false} />
      </instancedMesh>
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

function aiLabel(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立全息標籤');
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(8, 24, 48, 0.85)';
  ctx.fillRect(8, 8, 240, 112);
  ctx.strokeStyle = '#7eb6ff';
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#d7ecff';
  ctx.font = '700 54px "Droid Sans Fallback", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AI', 128, 62);
  ctx.font = '600 18px "Droid Sans Fallback", sans-serif';
  ctx.fillStyle = '#d4b36a';
  ctx.fillText('示意資料', 128, 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function iconTextures(): THREE.Texture[] {
  return ['圖表', '受眾', '投放', '流程', '庫存', '渠道'].map((glyph) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('無法建立圖示');
    ctx.clearRect(0, 0, 256, 160);
    ctx.fillStyle = 'rgba(10, 28, 56, 0.88)';
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = '#9fd0ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 152);
    ctx.fillStyle = '#d7ecff';
    ctx.font = '700 42px "Droid Sans Fallback", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 128, 62);
    ctx.fillStyle = '#d4b36a';
    ctx.font = '600 20px "Droid Sans Fallback", sans-serif';
    ctx.fillText('示意資料', 128, 112);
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
