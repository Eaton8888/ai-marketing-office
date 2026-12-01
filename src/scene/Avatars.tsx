import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Group } from 'three';
import { groupLabel, statusLabel, type Member } from '../types';
import { CEO_SEAT, LAYOUT, MEETING_SLOTS, type FloorView, type Waypoint } from './layout';

const SKIN: Record<string, string> = {
  atlas: '#e7b899',
  ace: '#c68662',
  muse: '#f0c3a4',
  nova: '#d9a07c',
  zero: '#efc7ab',
  morgan: '#c17b62',
  byte: '#f3d0b4',
  hunter: '#b97855',
  ceo: '#e4b08c',
};

const SUIT: Record<string, string> = {
  atlas: '#2c2824',
  ace: '#1c1e24',
  muse: '#3a302c',
  nova: '#242830',
  zero: '#1a1414',
  morgan: '#2c261c',
  byte: '#1e2428',
  hunter: '#32281c',
  ceo: '#241e18',
};

const HAIR: Record<string, string> = {
  atlas: '#241c18',
  ace: '#1b1e2a',
  muse: '#4a2148',
  nova: '#243044',
  zero: '#111111',
  morgan: '#4a3428',
  byte: '#1d2633',
  hunter: '#2d241c',
  ceo: '#d5dbe6',
};

export function Avatars({
  members,
  gathering,
  floorView,
  onSelectMember,
  onSelectCeo,
}: {
  members: Member[];
  gathering: Set<string> | null;
  floorView: FloorView;
  onSelectMember: (id: string) => void;
  onSelectCeo: () => void;
}) {
  return (
    <group>
      {members.map((member) =>
        onLevel(LAYOUT[member.id]?.desk.y ?? 0, floorView) ? (
          <MemberAvatar
            key={member.id}
            member={member}
            gathered={!!gathering?.has(member.id)}
            onSelect={() => onSelectMember(member.id)}
          />
        ) : null,
      )}
      {onLevel(CEO_SEAT.y, floorView) ? <CeoAvatar onSelect={onSelectCeo} /> : null}
      {onLevel(CEO_SEAT.y, floorView) ? (
      <group position={[CEO_SEAT.x, CEO_SEAT.y, CEO_SEAT.z]} rotation={[0, CEO_SEAT.rot, 0]}>
        <DistantLabel position={[0.35, 2.45, 0]}>
          <button type="button" className="nameplate" style={{ ['--accent' as string]: '#d4b36a', pointerEvents: 'auto' }} onClick={onSelectCeo} onPointerDown={(event) => event.stopPropagation()}>
            <span className="nameplate-row">
              <i className="dot" style={{ background: '#d6e6ff' }} />
              <b>柴</b>
              <em>您</em>
            </span>
            <small>CEO · 使用者</small>
          </button>
        </DistantLabel>
      </group>
      ) : null}
    </group>
  );
}

function nameOffset(id: string): [number, number, number] {
  if (id === 'atlas') return [-0.85, 2.35, 0];
  if (id === 'hunter') return [0.9, 1.7, 0];
  const phase = phaseOf(id);
  return [((phase % 5) - 2) * 0.38, 1.9 + (phase % 3) * 0.14, 0];
}

function onLevel(y: number, floorView: FloorView): boolean {
  if (floorView === 'all') return true;
  return (y > 1 ? '2' : '1') === floorView;
}

function MemberAvatar({
  member,
  gathered,
  onSelect,
}: {
  member: Member;
  gathered: boolean;
  onSelect: () => void;
}) {
  const layout = LAYOUT[member.id];
  const slot = MEETING_SLOTS[member.id];
  const root = useRef<Group>(null);
  const pos = useRef(new THREE.Vector3(layout?.desk.x ?? 0, layout?.desk.y ?? 0, layout?.desk.z ?? 0));
  const rot = useRef(layout?.desk.rot ?? 0);
  const path = useRef<Waypoint[]>([]);
  const wait = useRef(0);
  const sit = useRef(1);
  const first = useRef(true);
  const gatheredRef = useRef(gathered);
  const tmp = useRef(new THREE.Vector3());
  const body = useRef<AvatarHandle>(null);
  gatheredRef.current = gathered;

  useEffect(() => {
    if (!layout || !slot) return;
    const initial = first.current;
    first.current = false;
    if (initial && !gathered) return;
    wait.current = gathered ? layout.delay : 0.05;
    path.current = gathered ? [...layout.descend, slot] : [...layout.descend].slice().reverse().concat([layout.desk]);
  }, [gathered, layout, slot]);

  useFrame((state, delta) => {
    if (!layout || !root.current) return;
    const step = Math.min(delta, 0.05);
    let moving = false;
    if (wait.current > 0) wait.current -= step;
    else if (path.current[0]) {
      const next = path.current[0];
      tmp.current.set(next.x, next.y, next.z);
      const dist = pos.current.distanceTo(tmp.current);
      if (dist < 0.05) {
        pos.current.copy(tmp.current);
        path.current.shift();
      } else {
        const travel = Math.min(dist, step * 3.15);
        pos.current.lerp(tmp.current, travel / dist);
        moving = true;
        const face = Math.atan2(tmp.current.x - pos.current.x, tmp.current.z - pos.current.z);
        rot.current = lerpAngle(rot.current, face, 1 - Math.pow(0.001, step));
      }
    }
    const resting = path.current.length === 0 && wait.current <= 0;
    if (resting) {
      const home = gatheredRef.current ? (slot?.rot ?? layout.desk.rot) : layout.desk.rot;
      rot.current = lerpAngle(rot.current, home, 1 - Math.pow(0.0006, step));
    }
    root.current.position.copy(pos.current);
    root.current.rotation.y = rot.current;
    const sitTarget = !gatheredRef.current && resting ? 1 : 0;
    sit.current = THREE.MathUtils.damp(sit.current, sitTarget, 5, step);
    body.current?.apply(sit.current, moving, state.clock.elapsedTime, gatheredRef.current && resting);
  });

  if (!layout) return null;
  const shown = gathered ? 'meeting' : member.status;
  return (
    <group ref={root} position={[layout.desk.x, layout.desk.y, layout.desk.z]} rotation={[0, layout.desk.rot, 0]}>
      <group
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default';
        }}
      >
        <AvatarBody ref={body} id={member.id} accent={SUIT[member.id] ?? '#241c18'} phase={phaseOf(member.id)} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.28, 0.34, 20]} />
          <meshStandardMaterial color="#b08d57" metalness={0.7} roughness={0.35} transparent opacity={0.65} />
        </mesh>
      </group>
      <DistantLabel position={nameOffset(member.id)}>
        <button
          type="button"
          className={`nameplate ${shown}`}
          style={{ ['--accent' as string]: '#d4b36a', pointerEvents: 'auto' }}
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span className="nameplate-row">
            <i className="dot" />
            <b>{member.name}</b>
            <em>{groupLabel(member.group, true)}</em>
          </span>
          <small className="name-detail">{member.title}</small>
          <small className="name-detail">{statusLabel(shown)}</small>
        </button>
      </DistantLabel>
    </group>
  );
}

function DistantLabel({ position, children }: { position: [number, number, number]; children: ReactNode }) {
  const ref = useRef<Group>(null);
  const [near, setNear] = useState(false);
  const point = useRef(new THREE.Vector3());
  useFrame(({ camera }) => {
    if (!ref.current) return;
    ref.current.getWorldPosition(point.current);
    const next = camera.position.distanceTo(point.current) < 6.2;
    setNear((value) => (value === next ? value : next));
  });
  return (
    <group ref={ref}>
      {near ? null : (
        <Html position={position} center distanceFactor={18} zIndexRange={[8, 0]} pointerEvents="none">
          {children}
        </Html>
      )}
    </group>
  );
}

interface AvatarHandle {
  apply: (sit: number, moving: boolean, time: number, talking: boolean) => void;
}

const AvatarBody = forwardRef<AvatarHandle, { id: string; accent: string; phase: number }>(
  function AvatarBody({ id, accent, phase }, ref) {
    const torso = useRef<Group>(null);
    const head = useRef<Group>(null);
    const armL = useRef<Group>(null);
    const armR = useRef<Group>(null);
    const legL = useRef<Group>(null);
    const legR = useRef<Group>(null);
    const shinL = useRef<Group>(null);
    const shinR = useRef<Group>(null);
    const hip = useRef<Group>(null);

    useImperativeHandle(ref, () => ({
      apply(sitAmount, moving, time, talking) {
        if (!hip.current || !torso.current || !head.current || !armL.current || !armR.current || !legL.current || !legR.current || !shinL.current || !shinR.current) return;
        hip.current.position.y = THREE.MathUtils.lerp(1.02, 0.68, sitAmount);
        const swing = moving ? Math.sin(time * 8 + phase) * 0.45 : 0;
        const upper = THREE.MathUtils.lerp(-0.12, -1.25, sitAmount);
        legL.current.rotation.x = upper + swing;
        legR.current.rotation.x = upper - swing;
        shinL.current.rotation.x = THREE.MathUtils.lerp(0.08, 1.35, sitAmount);
        shinR.current.rotation.x = THREE.MathUtils.lerp(0.08, 1.35, sitAmount);
        const typing = sitAmount > 0.82 && !moving;
        const armSwing = typing ? Math.sin(time * 7 + phase) * 0.1 : moving ? Math.sin(time * 8 + phase) * 0.45 : Math.sin(time * 1.4 + phase) * 0.04;
        const armBase = typing ? -0.95 : moving ? -0.35 : -0.18;
        armL.current.rotation.x = armBase + armSwing;
        armR.current.rotation.x = armBase - armSwing;
        torso.current.scale.y = 1 + Math.sin(time * 1.7 + phase) * 0.02;
        head.current.rotation.y = Math.sin(time * (talking ? 2.2 : 0.8) + phase) * (talking ? 0.22 : 0.08);
        head.current.rotation.x = Math.sin(time * 1.3 + phase) * 0.04;
      },
    }));

    const hair = HAIR[id] ?? '#222';
    return (
      <group ref={hip} position={[0, 0.68, 0]}>
        <group ref={legL} position={[-0.11, 0, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.32, 4, 8]} />
            <meshStandardMaterial color="#2a3144" />
          </mesh>
          <group ref={shinL} position={[0, -0.46, 0]}>
            <mesh position={[0, -0.2, 0]}>
              <capsuleGeometry args={[0.048, 0.28, 4, 8]} />
              <meshStandardMaterial color="#2a3144" />
            </mesh>
            <mesh position={[0, -0.38, 0.05]}>
              <boxGeometry args={[0.09, 0.05, 0.16]} />
              <meshStandardMaterial color="#1b212e" />
            </mesh>
          </group>
        </group>
        <group ref={legR} position={[0.11, 0, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.32, 4, 8]} />
            <meshStandardMaterial color="#2a3144" />
          </mesh>
          <group ref={shinR} position={[0, -0.46, 0]}>
            <mesh position={[0, -0.2, 0]}>
              <capsuleGeometry args={[0.048, 0.28, 4, 8]} />
              <meshStandardMaterial color="#2a3144" />
            </mesh>
            <mesh position={[0, -0.38, 0.05]}>
              <boxGeometry args={[0.09, 0.05, 0.16]} />
              <meshStandardMaterial color="#1b212e" />
            </mesh>
          </group>
        </group>
        <group ref={torso}>
          <mesh position={[0, 0.32, 0]} castShadow>
            <capsuleGeometry args={[0.15, 0.34, 4, 10]} />
            <meshStandardMaterial color={accent} roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.4, 0.1]}>
            <boxGeometry args={[0.16, 0.2, 0.03]} />
            <meshStandardMaterial color="#f4f7fb" />
          </mesh>
          <mesh position={[0, 0.18, 0.11]}>
            <boxGeometry args={[0.16, 0.04, 0.02]} />
            <meshStandardMaterial color="#1c2433" />
          </mesh>
          <group ref={armL} position={[-0.22, 0.42, 0]}>
            <mesh position={[0, -0.22, 0]}>
              <capsuleGeometry args={[0.04, 0.28, 4, 8]} />
              <meshStandardMaterial color={accent} />
            </mesh>
          </group>
          <group ref={armR} position={[0.22, 0.42, 0]}>
            <mesh position={[0, -0.22, 0]}>
              <capsuleGeometry args={[0.04, 0.28, 4, 8]} />
              <meshStandardMaterial color={accent} />
            </mesh>
          </group>
          <group ref={head} position={[0, 0.72, 0]}>
            <mesh position={[0, -0.1, 0]}>
              <cylinderGeometry args={[0.05, 0.06, 0.08, 8]} />
              <meshStandardMaterial color={SKIN[id] ?? '#e8b99a'} />
            </mesh>
            <mesh castShadow>
              <sphereGeometry args={[0.13, 18, 16]} />
              <meshStandardMaterial color={SKIN[id] ?? '#e8b99a'} roughness={0.52} />
            </mesh>
            <Hair id={id} color={hair} />
            <Accessories id={id} />
          </group>
        </group>
      </group>
    );
  },
);

function Hair({ id, color }: { id: string; color: string }) {
  if (id === 'muse') {
    return (
      <group>
        <mesh position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[-0.1, -0.02, 0]} rotation={[0.2, 0, 0.35]}>
          <capsuleGeometry args={[0.03, 0.2, 4, 6]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[0.1, -0.02, 0]} rotation={[0.2, 0, -0.35]}>
          <capsuleGeometry args={[0.03, 0.2, 4, 6]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </group>
    );
  }
  if (id === 'zero') {
    return (
      <mesh position={[0, 0.16, 0]}>
        <coneGeometry args={[0.1, 0.18, 4]} />
        <meshStandardMaterial color={color} />
      </mesh>
    );
  }
  return (
    <mesh position={[0, 0.08, -0.02]}>
      <sphereGeometry args={[id === 'nova' ? 0.142 : 0.136, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.65]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function Accessories({ id }: { id: string }) {
  if (id === 'atlas' || id === 'morgan') {
    return (
      <group position={[0, 0.015, 0.11]}>
        <mesh position={[-0.045, 0, 0]}>
          <torusGeometry args={[0.03, 0.006, 6, 10]} />
          <meshStandardMaterial color="#d7f4ff" metalness={0.4} />
        </mesh>
        <mesh position={[0.045, 0, 0]}>
          <torusGeometry args={[0.03, 0.006, 6, 10]} />
          <meshStandardMaterial color="#d7f4ff" metalness={0.4} />
        </mesh>
      </group>
    );
  }
  if (id === 'ace' || id === 'byte') {
    return (
      <group>
        <mesh rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.135, 0.012, 6, 14, Math.PI]} />
          <meshStandardMaterial color="#111820" />
        </mesh>
        <mesh position={[0.12, 0, 0]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color={id === 'byte' ? '#3ddc97' : '#3d8bff'} emissive={id === 'byte' ? '#3ddc97' : '#3d8bff'} emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }
  if (id === 'nova') {
    return (
      <mesh position={[0, 0.02, 0.16]}>
        <boxGeometry args={[0.28, 0.05, 0.02]} />
        <meshStandardMaterial color="#2ee6c7" emissive="#2ee6c7" emissiveIntensity={1.2} toneMapped={false} />
      </mesh>
    );
  }
  return null;
}

function phaseOf(id: string): number {
  let hash = 0;
  for (const char of id) hash += char.charCodeAt(0);
  return hash;
}

function CeoAvatar({ onSelect }: { onSelect: () => void }) {
  const body = useRef<AvatarHandle>(null);
  useFrame((state) => {
    body.current?.apply(1, false, state.clock.elapsedTime, false);
  });
  return (
    <group
      position={[CEO_SEAT.x, CEO_SEAT.y, CEO_SEAT.z]}
      rotation={[0, CEO_SEAT.rot, 0]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      <AvatarBody ref={body} id="ceo" accent={SUIT.ceo ?? '#241e18'} phase={1.2} />
    </group>
  );
}

function lerpAngle(a: number, b: number, t: number): number {
  const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + delta * t;
}
