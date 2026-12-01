import { MEMBER_SEEDS } from '../domain/members';

export interface Seat {
  x: number;
  y: number;
  z: number;
  rot: number;
}

export interface Waypoint {
  x: number;
  y: number;
  z: number;
}

export interface MemberLayout {
  desk: Seat;
  descend: Waypoint[];
  delay: number;
}

/** Single-level cutaway. topY stays 0 so existing floor metadata still lines up. */
export const DECK = {
  topY: 0,
  thickness: 0.12,
  x0: -8.2,
  x1: 8.2,
  z0: -6.1,
  z1: 6.1,
};

export const GROUND = {
  topY: 0,
  x0: -8.2,
  x1: 8.2,
  z0: -6.1,
  z1: 6.1,
};

export const STAIRS = {
  leftX: -6.15,
  rightX: 6.15,
  topZ: -1.35,
  bottomZ: 3.35,
  topY: 0,
  bottomY: 0,
  steps: 8,
  width: 1.7,
};

export const TABLE = { x: 0, z: 0.85 };

export const CEO_SEAT: Seat = { x: 0.05, y: 0, z: 2.62, rot: Math.PI };

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function slot(deg: number): Seat {
  const radius = 1.38;
  const rad = (deg * Math.PI) / 180;
  const x = TABLE.x + Math.cos(rad) * radius;
  const z = TABLE.z + Math.sin(rad) * radius;
  return { x: round(x), y: 0, z: round(z), rot: Math.atan2(TABLE.x - x, TABLE.z - z) };
}

export const MEETING_SLOTS: Record<string, Seat> = {
  hunter: slot(112),
  muse: slot(156),
  atlas: slot(200),
  morgan: slot(236),
  ace: slot(270),
  nova: slot(308),
  zero: slot(344),
  byte: slot(24),
};

const door = (points: Waypoint[]): Waypoint[] => points;

export const LAYOUT: Record<string, MemberLayout> = {
  morgan: {
    desk: { x: -5.85, y: 0, z: -3.65, rot: Math.PI },
    descend: door([
      { x: -5.85, y: 0, z: -2.15 },
      { x: -3.4, y: 0, z: -1.35 },
      { x: -1.15, y: 0, z: 0.15 },
    ]),
    delay: 0,
  },
  ace: {
    desk: { x: -3.85, y: 0, z: -3.65, rot: Math.PI },
    descend: door([
      { x: -3.85, y: 0, z: -2.05 },
      { x: -2.2, y: 0, z: -1.25 },
      { x: -0.4, y: 0, z: 0.05 },
    ]),
    delay: 0.25,
  },
  nova: {
    desk: { x: -1.9, y: 0, z: -3.65, rot: Math.PI },
    descend: door([
      { x: -1.9, y: 0, z: -1.9 },
      { x: -1.2, y: 0, z: -0.9 },
    ]),
    delay: 0.5,
  },
  atlas: {
    desk: { x: 2.55, y: 0, z: -3.55, rot: Math.PI },
    descend: door([
      { x: 2.55, y: 0, z: -2.05 },
      { x: 1.7, y: 0, z: -1.25 },
      { x: 0.7, y: 0, z: -0.15 },
    ]),
    delay: 0.15,
  },
  hunter: {
    desk: { x: 5.45, y: 0, z: -3.55, rot: Math.PI },
    descend: door([
      { x: 5.45, y: 0, z: -2.1 },
      { x: 3.3, y: 0, z: -1.3 },
      { x: 1.3, y: 0, z: 0.1 },
    ]),
    delay: 0.4,
  },
  muse: {
    desk: { x: -5.15, y: 0, z: 0.15, rot: -Math.PI / 2 },
    descend: door([{ x: -2.7, y: 0, z: 0.15 }]),
    delay: 0.12,
  },
  byte: {
    desk: { x: -5.05, y: 0, z: 3.85, rot: Math.PI },
    descend: door([
      { x: -3.2, y: 0, z: 3.85 },
      { x: -2.15, y: 0, z: 2.2 },
    ]),
    delay: 0.2,
  },
  zero: {
    desk: { x: 5.15, y: 0, z: 3.95, rot: Math.PI },
    descend: door([
      { x: 3.3, y: 0, z: 3.7 },
      { x: 2.15, y: 0, z: 2.15 },
    ]),
    delay: 0.3,
  },
};

export const PLANTS: { x: number; y: number; z: number; scale: number }[] = [
  { x: -7.5, y: 0, z: -5.4, scale: 0.85 },
  { x: 7.45, y: 0, z: -5.35, scale: 0.8 },
  { x: -7.45, y: 0, z: 5.35, scale: 0.9 },
  { x: 7.4, y: 0, z: 5.3, scale: 0.75 },
  { x: -2.55, y: 0, z: -1.95, scale: 0.55 },
  { x: 2.5, y: 0, z: 1.7, scale: 0.55 },
];

for (const member of MEMBER_SEEDS) {
  const layout = LAYOUT[member.id];
  if (!layout || !MEETING_SLOTS[member.id]) throw new Error(`缺少座位：${member.id}`);
  const expectY = member.floor === 2 ? DECK.topY : 0;
  if (layout.desk.y !== expectY) throw new Error(`樓層與座位不符：${member.id}`);
}
