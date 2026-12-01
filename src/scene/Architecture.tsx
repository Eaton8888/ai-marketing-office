import { DECK, GROUND, STAIRS } from './layout';
import type { OfficeTextures } from './textures';

const WHITE = '#f7f9fc';

export function Architecture({ textures, low }: { textures: OfficeTextures; low: boolean }) {
  const shadow = !low;
  const deckW = DECK.x1 - DECK.x0;
  const deckD = DECK.z1 - DECK.z0;
  const deckCz = (DECK.z0 + DECK.z1) / 2;
  const groundW = GROUND.x1 - GROUND.x0;
  const groundD = GROUND.z1 - GROUND.z0;
  const groundCz = (GROUND.z0 + GROUND.z1) / 2;

  return (
    <group>
      <mesh position={[0, -0.78, -0.45]} castShadow={shadow} receiveShadow={shadow}>
        <boxGeometry args={[16.6, 1.2, 11.6]} />
        <meshStandardMaterial color={WHITE} roughness={0.42} />
      </mesh>
      <Neon position={[0, -0.16, 5.38]} size={[16.6, 0.045, 0.08]} color="#3de1ff" />
      <Neon position={[0, -0.16, -6.28]} size={[16.6, 0.04, 0.06]} color="#ff3ec8" />
      <Neon position={[-8.32, -0.16, -0.45]} size={[0.06, 0.04, 11.6]} color="#ff4fd8" />
      <Neon position={[8.32, -0.16, -0.45]} size={[0.06, 0.04, 11.6]} color="#3de1ff" />
      <mesh position={[0, -0.62, 5.42]}>
        <boxGeometry args={[7.4, 0.78, 0.16]} />
        <meshStandardMaterial color="#141a30" metalness={0.25} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.62, 5.52]}>
        <planeGeometry args={[6.6, 0.62]} />
        <meshBasicMaterial map={textures.plaque} toneMapped={false} />
      </mesh>

      <mesh position={[0, -0.045, groundCz]} receiveShadow={shadow}>
        <boxGeometry args={[groundW, 0.1, groundD]} />
        <meshPhysicalMaterial color="#f5f8fc" roughness={0.18} metalness={0.12} clearcoat={0.7} clearcoatRoughness={0.18} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, groundCz]} receiveShadow={shadow}>
        <planeGeometry args={[groundW - 0.12, groundD - 0.12]} />
        <meshStandardMaterial map={textures.floors.ground} roughness={0.55} metalness={0.08} transparent opacity={0.45} />
      </mesh>
      <Neon position={[0, 0.06, GROUND.z1]} size={[groundW, 0.035, 0.05]} color="#3de1ff" />
      <Neon position={[0, 0.06, GROUND.z0]} size={[groundW, 0.03, 0.045]} color="#ff4fd8" />
      <Neon position={[GROUND.x0, 0.06, groundCz]} size={[0.045, 0.03, groundD]} color="#3de1ff" />
      <Neon position={[GROUND.x1, 0.06, groundCz]} size={[0.045, 0.03, groundD]} color="#ff4fd8" />

      <BackWall />
      <mesh position={[0, 5.15, -5.15]}>
        <planeGeometry args={[5.6, 0.48]} />
        <meshBasicMaterial map={textures.header} toneMapped={false} />
      </mesh>
      <Neon position={[0, 5.42, -5.05]} size={[13.4, 0.05, 0.08]} color="#ff3ec8" />

      <mesh position={[0, DECK.topY - DECK.thickness / 2, deckCz]} castShadow={shadow} receiveShadow={shadow}>
        <boxGeometry args={[deckW, DECK.thickness, deckD]} />
        <meshStandardMaterial color={WHITE} roughness={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, DECK.topY + 0.02, deckCz]}>
        <planeGeometry args={[deckW - 0.08, deckD - 0.08]} />
        <meshStandardMaterial map={textures.floors.deck} roughness={0.4} metalness={0.06} />
      </mesh>
      <mesh position={[0, DECK.topY - 0.28, DECK.z1]}>
        <boxGeometry args={[deckW, 0.42, 0.12]} />
        <meshStandardMaterial color={WHITE} />
      </mesh>
      <Neon position={[0, DECK.topY + 0.03, DECK.z1 + 0.02]} size={[deckW, 0.03, 0.045]} color="#ff4fd8" />
      <GlassRail width={deckW - 0.2} />

      <StairFlight x={STAIRS.leftX} />
      <StairFlight x={STAIRS.rightX} />

      <GlassRoom />
    </group>
  );
}

function BackWall() {
  const panels = [
    { x: -5.7, z: -4.55, rot: 0.48, w: 2.5 },
    { x: -3.15, z: -5.25, rot: 0.2, w: 2.7 },
    { x: 0, z: -5.48, rot: 0, w: 3.3 },
    { x: 3.15, z: -5.25, rot: -0.2, w: 2.7 },
    { x: 5.7, z: -4.55, rot: -0.48, w: 2.5 },
  ];
  return (
    <group>
      {panels.map((panel) => (
        <group key={panel.x} position={[panel.x, 2.55, panel.z]} rotation={[0, panel.rot, 0]}>
          <mesh>
            <boxGeometry args={[panel.w, 5.15, 0.16]} />
            <meshStandardMaterial color="#f4f7fb" roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.55, 0.02]}>
            <boxGeometry args={[panel.w + 0.05, 0.05, 0.06]} />
            <meshStandardMaterial color="#ff3ec8" emissive="#ff3ec8" emissiveIntensity={2.2} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GlassRail({ width }: { width: number }) {
  return (
    <group position={[0, 0, DECK.z1 + 0.04]}>
      {[-width / 2, width / 2].map((x) => (
        <mesh key={x} position={[x, DECK.topY + 0.45, 0]}>
          <boxGeometry args={[0.06, 0.9, 0.06]} />
          <meshStandardMaterial color="#d7f6ff" emissive="#3de1ff" emissiveIntensity={0.4} />
        </mesh>
      ))}
      <mesh position={[0, DECK.topY + 0.55, 0]}>
        <boxGeometry args={[width, 0.62, 0.035]} />
        <meshPhysicalMaterial color="#d5f6ff" transparent opacity={0.22} roughness={0.05} metalness={0.05} />
      </mesh>
      <mesh position={[0, DECK.topY + 0.9, 0]}>
        <boxGeometry args={[width, 0.045, 0.06]} />
        <meshStandardMaterial color="#3de1ff" emissive="#3de1ff" emissiveIntensity={2.3} toneMapped={false} />
      </mesh>
    </group>
  );
}

function GlassRoom() {
  const panels: { pos: [number, number, number]; rot: number; w: number }[] = [
    { pos: [0, 1.15, -0.85], rot: 0, w: 3.4 },
    { pos: [-1.7, 1.15, -0.15], rot: Math.PI / 2, w: 1.4 },
    { pos: [1.7, 1.15, -0.15], rot: Math.PI / 2, w: 1.4 },
  ];
  return (
    <group>
      {panels.map((panel) => (
        <group key={panel.pos.join()} position={panel.pos} rotation={[0, panel.rot, 0]}>
          <mesh>
            <boxGeometry args={[panel.w, 1.7, 0.04]} />
            <meshPhysicalMaterial color="#c9f4ff" transparent opacity={0.16} roughness={0.04} />
          </mesh>
          <mesh position={[0, 0.88, 0]}>
            <boxGeometry args={[panel.w, 0.035, 0.05]} />
            <meshStandardMaterial color="#3de1ff" emissive="#3de1ff" emissiveIntensity={1.6} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function StairFlight({ x }: { x: number }) {
  const { topZ, bottomZ, topY, bottomY, steps, width } = STAIRS;
  const midZ = (topZ + bottomZ) / 2;
  const midY = (topY + bottomY) / 2;
  const length = Math.hypot(bottomZ - topZ, topY - bottomY);
  const tilt = Math.atan2(bottomY - topY, bottomZ - topZ);
  return (
    <group>
      <mesh position={[x, midY, midZ]} rotation={[tilt, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.22, length]} />
        <meshStandardMaterial color="#f7fbff" roughness={0.32} />
      </mesh>
      {Array.from({ length: steps }, (_, index) => {
        const t = (index + 0.5) / steps;
        const z = topZ + (bottomZ - topZ) * t;
        const y = topY + (bottomY - topY) * t + 0.12;
        return (
          <mesh key={index} position={[x, y, z]}>
            <boxGeometry args={[width * 0.98, 0.035, 0.07]} />
            <meshStandardMaterial color="#3de1ff" emissive="#3de1ff" emissiveIntensity={1.8} toneMapped={false} />
          </mesh>
        );
      })}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[x + (side * width) / 2, midY + 0.28, midZ]} rotation={[tilt, 0, 0]}>
          <boxGeometry args={[0.045, 0.045, length]} />
          <meshStandardMaterial color={side < 0 ? '#3de1ff' : '#ff4fd8'} emissive={side < 0 ? '#3de1ff' : '#ff4fd8'} emissiveIntensity={1.7} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Neon({ position, size, color }: { position: [number, number, number]; size: [number, number, number]; color: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.5} toneMapped={false} />
    </mesh>
  );
}
