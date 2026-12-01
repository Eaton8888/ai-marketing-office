import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { DECK, type FloorView } from './layout';
import type { OfficeTextures } from './textures';

const GOLD = '#d4b36a';
const WALNUT = '#3d2918';
const STONE = '#34373e';
const FY = DECK.topY;

export function Architecture({
  textures,
  low,
  floorView,
}: {
  textures: OfficeTextures;
  low: boolean;
  floorView: FloorView;
}) {
  const show1 = floorView !== '2';
  const show2 = floorView !== '1';
  return (
    <group>
      <City />
      <Plinth />
      {show1 ? <LowerFloor low={low} /> : null}
      {show1 ? <Stairs /> : null}
      {show1 ? <Entrance /> : null}
      {show2 ? <UpperFloor low={low} textures={textures} /> : null}
      <DeptHits floorView={floorView} />
    </group>
  );
}

function Plinth() {
  return (
    <group>
      <mesh position={[0, -0.08, 0.1]} receiveShadow>
        <boxGeometry args={[16.6, 0.16, 12.7]} />
        <meshStandardMaterial color={STONE} roughness={0.38} metalness={0.22} />
      </mesh>
      <mesh position={[0, -0.42, 0.1]}>
        <boxGeometry args={[17.15, 0.52, 13.25]} />
        <meshStandardMaterial color="#0c0e12" roughness={0.46} metalness={0.4} />
      </mesh>
      <mesh position={[0, -0.66, 0.1]}>
        <boxGeometry args={[17.2, 0.045, 13.3]} />
        <meshStandardMaterial color="#1d4e86" emissive="#1a4e9a" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

function LowerFloor({ low }: { low: boolean }) {
  return (
    <group>
      <Wall position={[0, 1.5, -6.25]} size={[16.6, 3.0, 0.12]} />
      <Wall position={[-8.3, 1.5, 0.1]} size={[0.12, 3.0, 12.7]} />
      <Wall position={[8.3, 1.5, 0.1]} size={[0.12, 3.0, 12.7]} />
      <HalfWall position={[-5.55, 1.5, -0.7]} size={[5.4, 3.0, 0.08]} />
      <HalfWall position={[5.55, 1.5, -0.55]} size={[5.4, 3.0, 0.08]} />
      <ZoneTint x={-5.55} z={-3.4} w={5.2} d={5.2} color="#2a2e36" />
      <ZoneTint x={-5.55} z={2.2} w={5.2} d={4.6} color="#262a30" />
      <ZoneTint x={5.55} z={-3.3} w={5.2} d={5.2} color="#2a2e36" />
      <ZoneTint x={5.55} z={2.3} w={5.2} d={4.4} color="#262a30" />
      <ZoneTint x={0.1} z={4.55} w={6.4} d={3.2} color="#2e3036" />
      <Cove y={2.92} z={-6.16} w={16.2} />
      <Sign en="ADVERTISING" zh="廣告投放部" position={[-5.5, 2.55, -0.64]} width={1.7} />
      <Sign en="CREATIVE / CONTENT" zh="創意與內容部" position={[-5.5, 2.55, 0.55]} width={1.9} />
      <Sign en="DATA ANALYSIS" zh="市場數據部" position={[5.5, 2.55, -0.5]} width={1.7} />
      <Sign en="TECHNICAL / AUTOMATION" zh="技術與自動化部" position={[5.5, 2.55, 0.7]} width={2.15} />
      <Sign en="LOUNGE / COLLABORATION" zh="休憩協作" position={[0.1, 2.15, 3.05]} width={2.1} />
      <Bookshelf position={[-7.85, 0, -5.2]} rotation={[0, Math.PI / 2, 0]} />
      {low ? null : <pointLight position={[-6.2, 1.15, -4.6]} color="#e7c98a" intensity={0.6} distance={3.2} />}
    </group>
  );
}

function UpperFloor({ low, textures }: { low: boolean; textures: OfficeTextures }) {
  const zCenter = (DECK.z0 + DECK.z1) / 2;
  const depth = DECK.z1 - DECK.z0;
  return (
    <group>
      <mesh position={[0, FY - DECK.thickness / 2, zCenter]} receiveShadow>
        <boxGeometry args={[16.6, DECK.thickness, depth]} />
        <meshStandardMaterial color={STONE} roughness={0.36} metalness={0.24} />
      </mesh>
      <Wall position={[0, FY + 1.4, -6.25]} size={[16.6, 2.8, 0.12]} />
      <Wall position={[-8.3, FY + 1.4, zCenter]} size={[0.12, 2.8, depth]} />
      <Wall position={[8.3, FY + 1.4, zCenter]} size={[0.12, 2.8, depth]} />
      <GlassWall position={[-2.75, FY + 1.25, -2.4]} size={[0.04, 2.3, 6.4]} />
      <GlassWall position={[3.15, FY + 1.25, -2.4]} size={[0.04, 2.3, 6.4]} />
      <GoldBar position={[-2.75, FY + 2.42, -2.4]} size={[0.06, 0.04, 6.5]} />
      <GoldBar position={[3.15, FY + 2.42, -2.4]} size={[0.06, 0.04, 6.5]} />
      <Railing />
      <Cove y={FY + 2.7} z={-6.16} w={16.2} />
      <Sign en="EXECUTIVE STRATEGY / CEO" zh="策略長辦公室" position={[-5.4, FY + 2.35, -5.95]} width={2.3} />
      <Sign en="CENTRAL MEETING ROOM" zh="中央策略會議室" position={[0.2, FY + 2.45, -5.95]} width={2.4} />
      <Sign en="FINANCE / RISK" zh="財務與風險" position={[5.6, FY + 2.35, -5.95]} width={2.05} />
      <BigSign />
      <mesh position={[-5.6, FY + 0.04, -4.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 0.55]} />
        <meshBasicMaterial map={textures.plaque} toneMapped={false} />
      </mesh>
      <Bookshelf position={[-7.9, FY, -5.15]} rotation={[0, Math.PI / 2, 0]} />
      <Bookshelf position={[-7.9, FY, -3.3]} rotation={[0, Math.PI / 2, 0]} />
      {low ? null : <pointLight position={[0, FY + 2.4, -2]} color="#f0d7a0" intensity={1.1} distance={6} />}
    </group>
  );
}

function Railing() {
  return (
    <group position={[0, FY, DECK.z1]}>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[16.4, 0.9, 0.03]} />
        <meshPhysicalMaterial color="#e7eef5" transparent opacity={0.2} roughness={0.08} metalness={0.04} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <boxGeometry args={[16.4, 0.04, 0.05]} />
        <meshStandardMaterial color={GOLD} metalness={0.82} roughness={0.28} />
      </mesh>
    </group>
  );
}

function Stairs() {
  const steps = 12;
  const rise = FY / steps;
  const run = (2.45 - 0.15) / steps;
  return (
    <group>
      {Array.from({ length: steps }, (_, index) => {
        const y = rise * index + rise / 2;
        const z = 2.45 - run * index - run / 2;
        return (
          <group key={index} position={[-2.55, y, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.5, rise * 0.9, run * 0.94]} />
              <meshStandardMaterial color="#1a1d24" roughness={0.48} metalness={0.28} />
            </mesh>
            <mesh position={[0, rise * 0.38, run * 0.4]}>
              <boxGeometry args={[1.5, 0.018, 0.025]} />
              <meshStandardMaterial color={GOLD} emissive="#b8883a" emissiveIntensity={0.65} metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
      {[-0.78, 0.78].map((side) => (
        <mesh key={side} position={[-2.55 + side, FY * 0.48, 1.3]}>
          <boxGeometry args={[0.03, 0.7, 2.3]} />
          <meshPhysicalMaterial color="#e7eef5" transparent opacity={0.18} roughness={0.06} />
        </mesh>
      ))}
    </group>
  );
}

function Entrance() {
  return (
    <group position={[0, 0, 5.85]}>
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 1.25, 0]}>
          <boxGeometry args={[0.06, 2.5, 1.3]} />
          <meshStandardMaterial color={GOLD} metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[2.36, 0.06, 1.3]} />
        <meshStandardMaterial color={GOLD} metalness={0.75} roughness={0.3} />
      </mesh>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, 1.2, 0.62]}>
          <boxGeometry args={[0.78, 2.2, 0.03]} />
          <meshPhysicalMaterial color="#d5e4f2" transparent opacity={0.28} roughness={0.05} metalness={0.08} />
        </mesh>
      ))}
    </group>
  );
}

function BigSign() {
  return (
    <group position={[-8.42, 4.7, -2.2]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh>
        <boxGeometry args={[3.4, 1.15, 0.06]} />
        <meshStandardMaterial color="#0e1014" metalness={0.35} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <planeGeometry args={[3.15, 0.95]} />
        <SignMaterial en="AI MARKETING OFFICE" zh="AI 行銷策略指揮中心" large />
      </mesh>
      <mesh position={[0, -0.62, 0.02]}>
        <boxGeometry args={[3.4, 0.035, 0.04]} />
        <meshStandardMaterial color={GOLD} emissive="#a87830" emissiveIntensity={0.35} metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

function City() {
  const map = useMemo(() => cityTexture(), []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group>
      <mesh position={[0, 5.2, -10.5]}>
        <planeGeometry args={[36, 14]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh position={[-14, 4.2, -4]}>
        <boxGeometry args={[3.2, 9, 6]} />
        <meshStandardMaterial color="#161920" roughness={0.7} />
      </mesh>
      <mesh position={[14.5, 5.4, -3]}>
        <boxGeometry args={[2.6, 11, 5]} />
        <meshStandardMaterial color="#12151b" roughness={0.7} />
      </mesh>
    </group>
  );
}

function Wall({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={WALNUT} roughness={0.72} metalness={0.06} />
      </mesh>
      <mesh position={[0, size[1] / 2 - 0.02, 0]}>
        <boxGeometry args={[size[0] + 0.01, 0.035, size[2] + 0.02]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.28} />
      </mesh>
    </group>
  );
}

function HalfWall({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <mesh position={[position[0], position[1] + 0.35, position[2]]} castShadow receiveShadow>
      <boxGeometry args={[size[0], size[1] - 1.3, size[2]]} />
      <meshStandardMaterial color={WALNUT} roughness={0.72} />
    </mesh>
  );
}

function GlassWall({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshPhysicalMaterial color="#e4eef6" transparent opacity={0.2} roughness={0.05} metalness={0.06} />
    </mesh>
  );
}

function GoldBar({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={GOLD} metalness={0.82} roughness={0.28} />
    </mesh>
  );
}

function Cove({ y, z, w }: { y: number; z: number; w: number }) {
  return (
    <mesh position={[0, y, z]}>
      <boxGeometry args={[w, 0.04, 0.06]} />
      <meshStandardMaterial color="#f0d7a0" emissive="#e2b85e" emissiveIntensity={0.85} />
    </mesh>
  );
}

function ZoneTint({ x, z, w, d, color }: { x: number; z: number; w: number; d: number; color: string }) {
  return (
    <mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.16} />
    </mesh>
  );
}

function Bookshelf({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  const books = [0.28, 0.34, 0.24, 0.31, 0.22, 0.36, 0.27];
  const colors = ['#6b3a2a', '#1d2430', '#8a6a3a', '#2a2420', '#4a3030', '#243028', '#5a4632'];
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[0.28, 1.8, 1.15]} />
        <meshStandardMaterial color="#24180f" roughness={0.7} />
      </mesh>
      {[0.35, 0.85, 1.35].map((y) => (
        <mesh key={y} position={[0.02, y, 0]}>
          <boxGeometry args={[0.26, 0.03, 1.05]} />
          <meshStandardMaterial color={WALNUT} />
        </mesh>
      ))}
      {books.map((height, index) => (
        <mesh key={height + index} position={[0.08, 0.5 + (index % 3) * 0.5, -0.42 + index * 0.14]}>
          <boxGeometry args={[0.06, height, 0.1]} />
          <meshStandardMaterial color={colors[index] ?? WALNUT} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Sign({ en, zh, position, width }: { en: string; zh: string; position: [number, number, number]; width: number }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[width, 0.42, 0.03]} />
        <meshStandardMaterial color="#101114" metalness={0.3} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[width - 0.06, 0.36]} />
        <SignMaterial en={en} zh={zh} />
      </mesh>
      <mesh position={[0, -0.2, 0.02]}>
        <boxGeometry args={[width, 0.015, 0.02]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function SignMaterial({ en, zh, large = false }: { en: string; zh: string; large?: boolean }) {
  const map = useMemo(() => plaque(en, zh, large), [en, zh, large]);
  useEffect(() => () => map.dispose(), [map]);
  return <meshBasicMaterial map={map} transparent toneMapped={false} />;
}

function plaque(en: string, zh: string, large: boolean): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = large ? 1024 : 768;
  canvas.height = large ? 320 : 220;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立招牌');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3d48a';
  ctx.font = `700 ${large ? 64 : 40}px "Droid Sans Fallback", sans-serif`;
  ctx.fillText(en, canvas.width / 2, large ? 130 : 90);
  ctx.fillStyle = '#f7f1e4';
  ctx.font = `600 ${large ? 44 : 30}px "Droid Sans Fallback", sans-serif`;
  ctx.fillText(zh, canvas.width / 2, large ? 210 : 150);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function cityTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立夜景');
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#070a12');
  sky.addColorStop(1, '#121826');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i += 1) {
    const x = 20 + ((i * 97) % 980);
    const w = 28 + (i % 4) * 16;
    const h = 80 + (i % 7) * 40;
    ctx.fillStyle = '#0c1018';
    ctx.fillRect(x, 512 - h - 20, w, h);
    for (let y = 512 - h; y < 490; y += 14) {
      for (let px = x + 4; px < x + w - 4; px += 10) {
        if ((px + y + i) % 3 === 0) continue;
        ctx.fillStyle = (px + y) % 2 === 0 ? 'rgba(255,214,140,0.85)' : 'rgba(120,170,220,0.7)';
        ctx.fillRect(px, y, 4, 6);
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function DeptHits({ floorView }: { floorView: FloorView }) {
  const zones = HITS.filter((hit) => floorView === 'all' || String(hit.floor) === floorView);
  return (
    <group>
      {zones.map((hit) => (
        <mesh
          key={hit.id}
          position={hit.position}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(event) => {
            event.stopPropagation();
            window.dispatchEvent(new CustomEvent('amo-focus', { detail: hit.id }));
            if (hit.id === 'meeting') window.dispatchEvent(new Event('amo-open-meeting'));
          }}
        >
          <planeGeometry args={hit.size} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const HITS: { id: string; floor: 1 | 2; position: [number, number, number]; size: [number, number] }[] = [
  { id: 'ceo', floor: 2, position: [-5.5, FY + 0.08, -3.2], size: [5, 5.2] },
  { id: 'meeting', floor: 2, position: [0.2, FY + 0.08, -2.2], size: [5.2, 5.6] },
  { id: 'finance', floor: 2, position: [5.7, FY + 0.08, -3], size: [4.8, 5.4] },
  { id: 'ace', floor: 1, position: [-5.6, 0.06, -3.3], size: [5, 4.6] },
  { id: 'muse', floor: 1, position: [-5.6, 0.06, 2.2], size: [5, 4.2] },
  { id: 'nova', floor: 1, position: [5.6, 0.06, -3.2], size: [5, 4.6] },
  { id: 'byte', floor: 1, position: [5.6, 0.06, 2.3], size: [5, 4.2] },
  { id: 'holo', floor: 1, position: [0.15, 0.06, 2.5], size: [3.2, 2.6] },
  { id: 'lounge', floor: 1, position: [0.1, 0.06, 4.6], size: [5.5, 2.4] },
];
