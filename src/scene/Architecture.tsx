import { DECK, GROUND, STAIRS } from './layout';
import type { OfficeTextures } from './textures';

const WHITE = '#f4f8fd';
const TRIM = '#d5e0ee';

export function Architecture({ textures, low }: { textures: OfficeTextures; low: boolean }) {
  const deckW = DECK.x1 - DECK.x0;
  const deckD = DECK.z1 - DECK.z0;
  const deckCx = (DECK.x0 + DECK.x1) / 2;
  const deckCz = (DECK.z0 + DECK.z1) / 2;
  const groundW = GROUND.x1 - GROUND.x0;
  const groundD = GROUND.z1 - GROUND.z0;
  const groundCx = (GROUND.x0 + GROUND.x1) / 2;
  const groundCz = (GROUND.z0 + GROUND.z1) / 2;
  const shadow = !low;

  return (
    <group>
      <mesh position={[groundCx, -0.62, groundCz]} receiveShadow={shadow}>
        <boxGeometry args={[groundW + 2.3, 0.78, groundD + 1.7]} />
        <meshStandardMaterial color="#10182c" metalness={0.28} roughness={0.48} />
      </mesh>
      <Neon position={[groundCx, -0.22, GROUND.z1 + 0.86]} size={[groundW + 2.3, 0.045, 0.08]} color="#3de1ff" />
      <Neon position={[groundCx, -0.22, GROUND.z0 - 0.86]} size={[groundW + 2.3, 0.045, 0.08]} color="#ff3ec8" />

      <mesh position={[groundCx, GROUND.topY - GROUND.thickness / 2, groundCz]} receiveShadow={shadow}>
        <boxGeometry args={[groundW, GROUND.thickness, groundD]} />
        <meshStandardMaterial color="#e7eef8" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[groundCx, 0.025, groundCz]} receiveShadow={shadow}>
        <planeGeometry args={[groundW - 0.08, groundD - 0.08]} />
        <meshStandardMaterial map={textures.floors.ground} roughness={0.86} metalness={0.02} />
      </mesh>
      <Neon position={[groundCx, 0.05, GROUND.z1 - 0.04]} size={[groundW, 0.035, 0.045]} color="#3de1ff" />
      <Neon position={[GROUND.x0 + 0.04, 0.05, groundCz]} size={[0.045, 0.035, groundD]} color="#3de1ff" />
      <Neon position={[GROUND.x1 - 0.04, 0.05, groundCz]} size={[0.045, 0.035, groundD]} color="#ff3ec8" />

      <mesh position={[deckCx, DECK.topY - DECK.thickness / 2, deckCz]} castShadow={shadow} receiveShadow={shadow}>
        <boxGeometry args={[deckW, DECK.thickness, deckD]} />
        <meshStandardMaterial color={WHITE} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[deckCx, DECK.topY + 0.02, deckCz]} receiveShadow={shadow}>
        <planeGeometry args={[deckW - 0.08, deckD - 0.08]} />
        <meshStandardMaterial map={textures.floors.deck} roughness={0.84} />
      </mesh>
      <mesh position={[deckCx, DECK.topY - 0.42, DECK.z1]}>
        <boxGeometry args={[deckW, 0.7, 0.16]} />
        <meshStandardMaterial color={WHITE} />
      </mesh>
      <Neon position={[deckCx, DECK.topY + 0.04, DECK.z1 + 0.02]} size={[deckW, 0.035, 0.05]} color="#ff3ec8" />

      <mesh position={[0, 3.62, -8.02]} castShadow={shadow}>
        <boxGeometry args={[20.9, 7.28, 0.22]} />
        <meshStandardMaterial color="#e9f0fa" />
      </mesh>
      <mesh position={[0, 7.28, -7.82]}>
        <boxGeometry args={[21.1, 0.12, 0.55]} />
        <meshStandardMaterial color={WHITE} />
      </mesh>
      <Neon position={[0, 7.36, -7.55]} size={[21.1, 0.06, 0.08]} color="#ff3ec8" />
      <Neon position={[0, 3.95, -7.88]} size={[20.4, 0.045, 0.05]} color="#3de1ff" />

      <mesh position={[-10.28, 1.75, -4.9]}>
        <boxGeometry args={[0.16, 3.5, 6.0]} />
        <meshStandardMaterial color={TRIM} />
      </mesh>
      <mesh position={[10.28, 1.75, -4.9]}>
        <boxGeometry args={[0.16, 3.5, 6.0]} />
        <meshStandardMaterial color={TRIM} />
      </mesh>
      <mesh position={[-10.28, 5.35, -4.9]}>
        <boxGeometry args={[0.08, 3.5, 5.8]} />
        <meshPhysicalMaterial color="#bfefff" transparent opacity={0.16} roughness={0.05} metalness={0.05} />
      </mesh>
      <mesh position={[10.28, 5.35, -4.9]}>
        <boxGeometry args={[0.08, 3.5, 5.8]} />
        <meshPhysicalMaterial color="#bfefff" transparent opacity={0.16} roughness={0.05} metalness={0.05} />
      </mesh>

      <Column x={-9.9} z={-7.55} height={7.2} />
      <Column x={9.9} z={-7.55} height={7.2} />
      <Column x={-9.9} z={-1.95} height={DECK.topY} />
      <Column x={9.9} z={-1.95} height={DECK.topY} />

      <mesh position={[0, 4.15, DECK.z1 + 0.02]}>
        <boxGeometry args={[deckW - 0.4, 0.72, 0.05]} />
        <meshPhysicalMaterial color="#c8f4ff" transparent opacity={0.2} roughness={0.04} metalness={0.08} />
      </mesh>
      <Neon position={[0, 4.52, DECK.z1 + 0.05]} size={[deckW - 0.3, 0.045, 0.06]} color="#3de1ff" />

      <StairFlight x={STAIRS.leftX} />
      <StairFlight x={STAIRS.rightX} />
      <Landing x={(DECK.x0 + STAIRS.leftX) / 2} width={Math.abs(STAIRS.leftX - DECK.x0) + STAIRS.width} />
      <Landing x={(DECK.x1 + STAIRS.rightX) / 2} width={Math.abs(STAIRS.rightX - DECK.x1) + STAIRS.width} />
    </group>
  );
}

function Neon({ position, size, color }: { position: [number, number, number]; size: [number, number, number]; color: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.4} toneMapped={false} />
    </mesh>
  );
}

function Column({ x, z, height }: { x: number; z: number; height: number }) {
  return (
    <group position={[x, height / 2, z]}>
      <mesh castShadow>
        <boxGeometry args={[0.28, height, 0.28]} />
        <meshStandardMaterial color="#f7fbff" />
      </mesh>
      <mesh position={[0, height / 2 - 0.18, 0]}>
        <boxGeometry args={[0.36, 0.06, 0.36]} />
        <meshStandardMaterial color="#3de1ff" emissive="#3de1ff" emissiveIntensity={2} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Landing({ x, width }: { x: number; width: number }) {
  return (
    <mesh position={[x, DECK.topY - DECK.thickness / 2, (DECK.z1 + STAIRS.topZ) / 2]}>
      <boxGeometry args={[width, DECK.thickness, Math.abs(STAIRS.topZ - DECK.z1) + 0.8]} />
      <meshStandardMaterial color="#f4f8fd" />
    </mesh>
  );
}

function StairFlight({ x }: { x: number }) {
  const { topZ, bottomZ, topY, bottomY, steps, width } = STAIRS;
  const run = (bottomZ - topZ) / steps;
  const midZ = (topZ + bottomZ) / 2;
  const midY = (topY + bottomY) / 2 + 0.55;
  const length = Math.hypot(bottomZ - topZ, bottomY - topY);
  const tilt = Math.atan2(bottomY - topY, bottomZ - topZ);
  return (
    <group>
      {Array.from({ length: steps }, (_, index) => {
        const z = topZ + run * (index + 0.5);
        const y = topY - ((topY - bottomY) * (index + 1)) / steps;
        return (
          <group key={index} position={[x, y, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[width, 0.11, run * 0.9]} />
              <meshStandardMaterial color="#f7fbff" />
            </mesh>
            <mesh position={[0, 0.065, run * 0.28]}>
              <boxGeometry args={[width, 0.03, 0.05]} />
              <meshStandardMaterial color="#3de1ff" emissive="#3de1ff" emissiveIntensity={2.1} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[x - width / 2 - 0.02, midY, midZ]} rotation={[tilt, 0, 0]}>
        <boxGeometry args={[0.05, 0.05, length]} />
        <meshStandardMaterial color="#3de1ff" emissive="#3de1ff" emissiveIntensity={1.8} toneMapped={false} />
      </mesh>
      <mesh position={[x + width / 2 + 0.02, midY, midZ]} rotation={[tilt, 0, 0]}>
        <boxGeometry args={[0.05, 0.05, length]} />
        <meshStandardMaterial color="#ff3ec8" emissive="#ff3ec8" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
    </group>
  );
}
