import { Html } from '@react-three/drei';
import type { OfficeTextures } from './textures';

const WALL = '#2a3140';
const FLOOR = '#161b24';

export function Architecture({ textures, low }: { textures: OfficeTextures; low: boolean }) {
  const shadow = !low;
  return (
    <group>
      <mesh position={[0, -0.1, 0]} receiveShadow={shadow}>
        <boxGeometry args={[16.8, 0.18, 12.6]} />
        <meshStandardMaterial color={FLOOR} metalness={0.45} roughness={0.42} />
      </mesh>
      <mesh position={[0, -0.55, 0]}>
        <boxGeometry args={[17.3, 0.7, 13.1]} />
        <meshStandardMaterial color="#10141c" metalness={0.35} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.22, 6.55]}>
        <boxGeometry args={[6.4, 0.42, 0.08]} />
        <meshStandardMaterial color="#0c1018" />
      </mesh>
      <mesh position={[0, -0.22, 6.6]}>
        <planeGeometry args={[5.8, 0.36]} />
        <meshBasicMaterial map={textures.plaque} toneMapped={false} />
      </mesh>

      <ZoneFloor x={-4.05} z={-3.85} w={7.5} d={3.9} tint="#16304a" />
      <ZoneFloor x={4.05} z={-3.85} w={7.5} d={3.9} tint="#1a2836" />
      <ZoneFloor x={-5.15} z={0.15} w={5.3} d={2.7} tint="#1c2430" />
      <ZoneFloor x={0} z={0.95} w={4.2} d={4.3} tint="#102033" />
      <ZoneFloor x={-5.15} z={3.9} w={5.3} d={3.2} tint="#141c28" />
      <ZoneFloor x={5.15} z={3.9} w={5.1} d={3.2} tint="#2a211c" />

      <Walls />
      <DataWall textures={textures} />
      <StrategyWall />
      <MuseWall />
      <ByteBay low={low} />
      <ZeroBooth />
      <RoomLabel position={[-4.1, 1.15, -5.55]} text="數據分析區" />
      <RoomLabel position={[4.1, 1.15, -5.55]} text="商業開發／策略區" />
      <RoomLabel position={[-6.9, 1.05, 0.15]} text="創意與內容區" />
      <RoomLabel position={[0, 1.15, -1.15]} text="中央策略會議區" />
      <RoomLabel position={[-6.9, 1.05, 3.9]} text="技術與自動化區" />
      <RoomLabel position={[6.9, 1.05, 3.9]} text="反方策略區" />
    </group>
  );
}

function ZoneFloor({ x, z, w, d, tint }: { x: number; z: number; w: number; d: number; tint: string }) {
  return (
    <mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w - 0.18, d - 0.18]} />
      <meshStandardMaterial color={tint} metalness={0.25} roughness={0.55} />
    </mesh>
  );
}

function Wall({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={WALL} metalness={0.25} roughness={0.48} />
      </mesh>
      <mesh position={[0, size[1] / 2, 0]}>
        <boxGeometry args={[size[0] + 0.02, 0.025, size[2] + 0.02]} />
        <meshStandardMaterial color="#4aa3ff" emissive="#2f7fe0" emissiveIntensity={0.7} />
      </mesh>
    </group>
  );
}

function Walls() {
  const h = 0.92;
  return (
    <group>
      <Wall position={[0, h / 2, -6.05]} size={[16.4, h, 0.1]} />
      <Wall position={[-8.15, h / 2, 0]} size={[0.1, h, 12.2]} />
      <Wall position={[8.15, h / 2, 0]} size={[0.1, h, 12.2]} />
      <Wall position={[0, h / 2, 6.05]} size={[16.4, h, 0.1]} />
      <Wall position={[-4.05, h / 2, -1.85]} size={[6.2, h, 0.08]} />
      <Wall position={[4.2, h / 2, -1.85]} size={[6.4, h, 0.08]} />
      <Wall position={[-2.45, h / 2, -3.2]} size={[0.08, h, 2.4]} />
      <Wall position={[-2.45, h / 2, 2.6]} size={[0.08, h, 2.2]} />
      <Wall position={[2.45, h / 2, 2.55]} size={[0.08, h, 2.5]} />
      <Wall position={[-5.15, h / 2, 2.15]} size={[4.6, h, 0.08]} />
    </group>
  );
}

function DataWall({ textures }: { textures: OfficeTextures }) {
  const screens = [
    ['meta', -6.15],
    ['chatgpt', -4.45],
    ['budget', -2.75],
    ['market', -1.15],
  ] as const;
  return (
    <group>
      <mesh position={[-4.05, 1.35, -5.92]}>
        <boxGeometry args={[7.3, 2.15, 0.08]} />
        <meshStandardMaterial color="#10151e" metalness={0.4} roughness={0.35} />
      </mesh>
      {screens.map(([id, x]) => (
        <group key={id} position={[x, 1.55, -5.84]}>
          <mesh>
            <planeGeometry args={[1.55, 1.05]} />
            <meshBasicMaterial map={textures.screens[id]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function StrategyWall() {
  return (
    <group position={[4.2, 1.25, -5.9]}>
      <mesh>
        <boxGeometry args={[6.4, 1.7, 0.06]} />
        <meshStandardMaterial color="#e7eef6" roughness={0.85} />
      </mesh>
      {[-1.6, -0.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 0.15, 0.04]}>
          <boxGeometry args={[0.9, 0.55, 0.02]} />
          <meshStandardMaterial color="#c5d4e4" />
        </mesh>
      ))}
      <mesh position={[0, -0.45, 0.04]}>
        <boxGeometry args={[4.2, 0.03, 0.02]} />
        <meshStandardMaterial color="#6d7c8d" />
      </mesh>
    </group>
  );
}

function MuseWall() {
  const colors = ['#8d6b4a', '#355c74', '#243044', '#6e4a55'];
  return (
    <group position={[-7.95, 0.85, 0.15]}>
      {colors.map((color, index) => (
        <mesh key={color} position={[0.05, 0.15 - (index % 2) * 0.15, -0.7 + index * 0.45]}>
          <boxGeometry args={[0.04, 0.42, 0.36]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function ByteBay({ low }: { low: boolean }) {
  return (
    <group position={[-7.7, 0, 3.9]}>
      <mesh position={[0, 0.7, 0]} castShadow={!low}>
        <boxGeometry args={[0.45, 1.3, 1.1]} />
        <meshStandardMaterial color="#1b222e" metalness={0.55} roughness={0.35} />
      </mesh>
      {[-0.35, -0.1, 0.15, 0.4].map((z) => (
        <mesh key={z} position={[0.24, 0.85, z]}>
          <boxGeometry args={[0.02, 0.08, 0.16]} />
          <meshStandardMaterial color="#37d67a" emissive="#1fa85a" emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function GlassPane() {
  return <meshPhysicalMaterial color="#d7e4f2" transparent opacity={0.16} roughness={0.04} metalness={0.15} />;
}

function ZeroBooth() {
  return (
    <group position={[5.15, 0, 3.9]}>
      <mesh position={[0, 0.7, -1.45]}>
        <boxGeometry args={[4.6, 1.35, 0.04]} />
        <GlassPane />
      </mesh>
      <mesh position={[-2.3, 0.7, 0]}>
        <boxGeometry args={[0.04, 1.35, 2.8]} />
        <GlassPane />
      </mesh>
      <mesh position={[0, 1.38, -1.45]}>
        <boxGeometry args={[4.6, 0.03, 0.05]} />
        <meshStandardMaterial color="#e0a15a" emissive="#c4843a" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0, 1.05, -1.4]}>
        <boxGeometry args={[2.2, 0.7, 0.03]} />
        <meshStandardMaterial color="#2a211c" />
      </mesh>
      {[-0.7, -0.2, 0.35].map((x) => (
        <mesh key={x} position={[x, 1.05, -1.37]}>
          <boxGeometry args={[0.35, 0.08, 0.02]} />
          <meshStandardMaterial color="#c4524a" emissive="#a33b36" emissiveIntensity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function RoomLabel({ position, text }: { position: [number, number, number]; text: string }) {
  return (
    <Html position={position} center distanceFactor={18} zIndexRange={[4, 0]} pointerEvents="none">
      <div className="zone-sign">{text}</div>
    </Html>
  );
}
