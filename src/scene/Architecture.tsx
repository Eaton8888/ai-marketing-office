import { Html } from '@react-three/drei';
import { LeatherMaterial } from './materials';
import type { OfficeTextures } from './textures';

const PLASTER = '#f3efe6';
const BRASS = '#b08d57';

export function Architecture({ textures, low }: { textures: OfficeTextures; low: boolean }) {
  const shadow = !low;
  return (
    <group>
      <mesh position={[0, -0.1, 0]} receiveShadow={shadow}>
        <boxGeometry args={[16.8, 0.18, 12.6]} />
        <meshStandardMaterial map={textures.floors.ground} color="#f3e6d2" roughness={0.88} metalness={0.02} />
      </mesh>
      <mesh position={[0, -0.55, 0]}>
        <boxGeometry args={[17.3, 0.7, 13.1]} />
        <meshStandardMaterial color="#cfc6ba" roughness={0.92} metalness={0.02} />
      </mesh>
      <mesh position={[0, -0.22, 6.55]}>
        <boxGeometry args={[6.4, 0.42, 0.08]} />
        <meshStandardMaterial color="#1c1916" />
      </mesh>
      <mesh position={[0, -0.22, 6.6]}>
        <planeGeometry args={[5.8, 0.36]} />
        <meshBasicMaterial map={textures.plaque} toneMapped={false} />
      </mesh>

      <ZoneFloor x={-4.05} z={-3.85} w={7.5} d={3.9} tint="#e7d3b4" />
      <ZoneFloor x={4.05} z={-3.85} w={7.5} d={3.9} tint="#efe6d6" />
      <ZoneFloor x={-5.15} z={0.15} w={5.3} d={2.7} tint="#e8d8c4" />
      <ZoneFloor x={0} z={0.95} w={4.2} d={4.3} tint="#f7f1e6" />
      <ZoneFloor x={-5.15} z={3.9} w={5.3} d={3.2} tint="#e4ddd2" />
      <ZoneFloor x={5.15} z={3.9} w={5.1} d={3.2} tint="#d9c3a8" />
      <mesh position={[0, 0.02, 0.85]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <LeatherMaterial textures={textures} repeat={[1.3, 1]} roughness={0.72} />
      </mesh>
      <mesh position={[-4.8, 0.42, 6.12]}>
        <planeGeometry args={[5.2, 0.72]} />
        <LeatherMaterial textures={textures} repeat={[1.6, 0.45]} />
      </mesh>
      <mesh position={[4.8, 0.42, 6.12]}>
        <planeGeometry args={[5.2, 0.72]} />
        <LeatherMaterial textures={textures} repeat={[1.6, 0.45]} />
      </mesh>

      <Walls />
      <DataWall textures={textures} />
      <StrategyWall />
      <MuseWall />
      <ByteBay low={low} />
      <ZeroBooth textures={textures} />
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
      <meshStandardMaterial color={tint} metalness={0.02} roughness={0.9} />
    </mesh>
  );
}

function Wall({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={PLASTER} metalness={0.02} roughness={0.94} />
      </mesh>
      <mesh position={[0, size[1] / 2, 0]}>
        <boxGeometry args={[size[0] + 0.02, 0.02, size[2] + 0.02]} />
        <meshStandardMaterial color={BRASS} metalness={0.72} roughness={0.38} />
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
      <mesh position={[-4.05, 1.35, -5.96]}>
        <boxGeometry args={[7.4, 2.35, 0.08]} />
        <LeatherMaterial textures={textures} repeat={[1.6, 0.7]} />
      </mesh>
      {screens.map(([id, x]) => (
        <group key={id} position={[x, 1.55, -5.84]}>
          <mesh position={[0, 0, -0.02]}>
            <boxGeometry args={[1.68, 1.16, 0.04]} />
            <meshStandardMaterial color="#1c1916" metalness={0.2} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0, -0.045]}>
            <boxGeometry args={[1.74, 1.22, 0.02]} />
            <meshStandardMaterial color={BRASS} metalness={0.7} roughness={0.36} />
          </mesh>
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
        <meshStandardMaterial color="#f7f1e6" roughness={0.9} />
      </mesh>
      {[-1.6, -0.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 0.15, 0.04]}>
          <boxGeometry args={[0.9, 0.55, 0.02]} />
          <meshStandardMaterial color="#e7dcc8" />
        </mesh>
      ))}
      <mesh position={[0, -0.45, 0.04]}>
        <boxGeometry args={[4.2, 0.03, 0.02]} />
        <meshStandardMaterial color={BRASS} metalness={0.7} roughness={0.38} />
      </mesh>
    </group>
  );
}

function MuseWall() {
  const colors = ['#c4a574', '#efe6d6', '#1c1916', '#8d5a36'];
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
        <meshStandardMaterial color="#1c1916" metalness={0.35} roughness={0.48} />
      </mesh>
      {[-0.35, -0.1, 0.15, 0.4].map((z) => (
        <mesh key={z} position={[0.24, 0.85, z]}>
          <boxGeometry args={[0.02, 0.08, 0.16]} />
          <meshStandardMaterial color="#f3e6c8" emissive="#f3e6c8" emissiveIntensity={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function GlassPane() {
  return <meshPhysicalMaterial color="#f4efe6" transparent opacity={0.38} roughness={0.42} metalness={0.04} />;
}

function ZeroBooth({ textures }: { textures: OfficeTextures }) {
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
      <mesh position={[0, 1.4, -1.45]}>
        <boxGeometry args={[4.7, 0.035, 0.06]} />
        <meshStandardMaterial color={BRASS} metalness={0.75} roughness={0.34} />
      </mesh>
      <mesh position={[2.15, 1.05, -1.38]}>
        <boxGeometry args={[1.15, 0.85, 0.04]} />
        <LeatherMaterial textures={textures} repeat={[1, 1]} />
      </mesh>
      {[-0.7, -0.2, 0.35].map((x) => (
        <mesh key={x} position={[x, 1.05, -1.37]}>
          <boxGeometry args={[0.35, 0.045, 0.02]} />
          <meshStandardMaterial color="#6b3a32" roughness={0.6} />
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
