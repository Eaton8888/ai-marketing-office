import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { MEMBER_SEEDS } from '../domain/members';
import { DECK, EXTRA_STATIONS, LAYOUT, PLANTS, TABLE, TABLE_CHAIRS, type FloorView } from './layout';
import { Prop } from './realProps';
import { SCREENS, type OfficeTextures } from './textures';

const GOLD = '#d4b36a';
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
      <Prop name="desk" height={0.76} maxWidth={1.62} tint="#f0e6d4" low={low} />
      {[-0.36, 0.36].map((x) => (
        <group key={x} position={[x, 0.78, -0.12]}>
          <Prop name="screen" height={0.3} maxWidth={0.46} tint="#f4f0e8" low={low} />
          <mesh position={[0, 0.15, 0.04]}>
            <planeGeometry args={[0.26, 0.15]} />
            <meshBasicMaterial map={texture} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Chair({ low }: { low: boolean }) {
  return <Prop name="chair" height={0.9} maxWidth={0.62} tint="#f3e6d8" low={low} />;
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
  return (
    <group>
      {seats.map((seat) => (
        <group key={`${seat.x}-${seat.z}`} position={[seat.x, seat.y, seat.z]} rotation={[0, seat.rot, 0]}>
          <Chair low={low} />
          <group position={[0, 0, 0.98]}>
            <Desk low={low} texture={texture} />
          </group>
        </group>
      ))}
    </group>
  );
}

export function Plants({ floorView, low = false }: { floorView: FloorView; low?: boolean }) {
  const plants = PLANTS.filter((plant) => visibleY(plant.y, floorView)).slice(0, low ? 3 : 6);
  return (
    <group>
      {plants.map((plant) => (
        <group key={`${plant.x}-${plant.z}`} position={[plant.x, plant.y, plant.z]}>
          <Prop name="plant" height={1.05 * plant.scale} maxWidth={0.7} tint="#d5e2c8" low={low} />
        </group>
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

export function Lounge({ floorView, low = false }: { floorView: FloorView; low?: boolean }) {
  if (floorView === '2') return null;
  return (
    <group position={[-0.2, 0, 3.55]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.1]} receiveShadow>
        <circleGeometry args={[1.7, 28]} />
        <meshStandardMaterial color="#3a2a22" roughness={0.92} />
      </mesh>
      <group position={[-0.1, 0, -0.15]} rotation={[0, 0.15, 0]}>
        <Prop name="sofa" height={0.62} maxWidth={1.7} tint="#f4ece4" low={low} />
      </group>
      <group position={[1.05, 0, 0.35]} rotation={[0, -1.2, 0]}>
        <Prop name="chair" height={0.78} maxWidth={0.62} tint="#f3e6d8" low={low} />
      </group>
      <group position={[0.1, 0, 0.4]}>
        <Prop name="table" height={0.34} maxWidth={0.75} tint="#f0e6d4" low={low} />
      </group>
      <group position={[-0.95, 0, 0.7]}>
        <Prop name="ottoman" height={0.28} maxWidth={0.48} tint="#f4ece4" low={low} />
      </group>
      <group position={[1.25, 0, -0.35]}>
        <Prop name="lamp" height={0.85} maxWidth={0.4} tint="#f6edd8" low={low} />
      </group>
      <pointLight position={[1.2, 1.1, -0.1]} color="#f3e2bc" intensity={low ? 0.4 : 1.1} distance={4.2} />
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

export function Shelves({ floorView, low = false }: { floorView: FloorView; low?: boolean }) {
  if (floorView === '1') return null;
  return (
    <group>
      <group position={[-7.85, FY, -5.05]} rotation={[0, Math.PI / 2, 0]}>
        <Prop name="shelf" height={1.85} maxWidth={1.15} tint="#a8845c" low={low} />
      </group>
      <group position={[-7.85, FY, -3.15]} rotation={[0, Math.PI / 2, 0]}>
        <Prop name="shelf" height={1.85} maxWidth={1.15} tint="#a8845c" low={low} />
      </group>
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
      {[0, 1].map((rack) => (
        <group key={rack} position={[7.35, 0, 2.9 + rack * 0.85]}>
          <Prop name="rack" height={1.5} maxWidth={0.85} tint="#c4b39a" low={low} />
        </group>
      ))}
      <instancedMesh ref={leds} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.02, 0.04, 0.16]} />
        <meshStandardMaterial emissive="#3d8bff" emissiveIntensity={0.8} toneMapped={false} />
      </instancedMesh>
    </group>
  );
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
