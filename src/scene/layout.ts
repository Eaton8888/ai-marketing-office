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

export const DECK = {
  topY: 3.62,
  thickness: 0.18,
  x0: -10.15,
  x1: 10.15,
  z0: -7.9,
  z1: -1.9,
};

export const GROUND = {
  topY: 0,
  thickness: 0.22,
  x0: -10.4,
  x1: 10.4,
  z0: -7.9,
  z1: 6.5,
};

export const STAIRS = {
  leftX: -11.2,
  rightX: 11.2,
  topZ: -1.5,
  bottomZ: 4.05,
  topY: DECK.topY,
  bottomY: 0,
  steps: 12,
  width: 1.42,
};

export const TABLE = { x: 0, z: 0.9 };

export const CEO_SEAT: Seat = { x: 0.15, y: 0, z: 4.32, rot: Math.PI };

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function slot(deg: number): Seat {
  const radius = 2.42;
  const rad = (deg * Math.PI) / 180;
  const x = TABLE.x + Math.cos(rad) * radius;
  const z = TABLE.z + Math.sin(rad) * radius;
  return { x: round(x), y: 0, z: round(z), rot: Math.atan2(TABLE.x - x, TABLE.z - z) };
}

export const MEETING_SLOTS: Record<string, Seat> = {
  hunter: slot(114),
  muse: slot(154),
  atlas: slot(196),
  morgan: slot(234),
  ace: slot(272),
  nova: slot(314),
  zero: slot(352),
  byte: slot(32),
};

const Y2 = DECK.topY;

export const LAYOUT: Record<string, MemberLayout> = {
  morgan: {
    desk: { x: -4.8, y: Y2, z: -4.65, rot: Math.PI },
    descend: [
      { x: -4.8, y: Y2, z: -2.45 },
      { x: -10.45, y: Y2, z: -2.2 },
      { x: STAIRS.leftX, y: Y2, z: -1.45 },
      { x: STAIRS.leftX, y: 1.8, z: 1.25 },
      { x: STAIRS.leftX, y: 0, z: 4.0 },
    ],
    delay: 0,
  },
  ace: {
    desk: { x: 0, y: Y2, z: -4.65, rot: Math.PI },
    descend: [
      { x: 0, y: Y2, z: -2.45 },
      { x: 10.45, y: Y2, z: -2.2 },
      { x: STAIRS.rightX, y: Y2, z: -1.45 },
      { x: STAIRS.rightX, y: 1.8, z: 1.25 },
      { x: STAIRS.rightX, y: 0, z: 4.0 },
    ],
    delay: 0.4,
  },
  nova: {
    desk: { x: 4.8, y: Y2, z: -4.65, rot: Math.PI },
    descend: [
      { x: 4.8, y: Y2, z: -2.45 },
      { x: 10.55, y: Y2, z: -2.15 },
      { x: STAIRS.rightX, y: Y2, z: -1.3 },
      { x: STAIRS.rightX, y: 1.65, z: 1.7 },
      { x: STAIRS.rightX, y: 0, z: 4.2 },
    ],
    delay: 1.15,
  },
  atlas: { desk: { x: -6.85, y: 0, z: -0.15, rot: -Math.PI / 2 }, descend: [], delay: 0.12 },
  zero: { desk: { x: 6.85, y: 0, z: -0.1, rot: Math.PI / 2 }, descend: [], delay: 0.22 },
  muse: { desk: { x: -6.35, y: 0, z: 3.2, rot: -Math.PI / 2 }, descend: [], delay: 0.18 },
  byte: { desk: { x: 6.55, y: 0, z: 2.75, rot: Math.PI / 2 }, descend: [], delay: 0.28 },
  hunter: { desk: { x: -3.35, y: 0, z: 5.15, rot: 0 }, descend: [], delay: 0.08 },
};

export const PLANTS: { x: number; y: number; z: number; scale: number; bloom: boolean }[] = [
  { x: -9.15, y: 0, z: 5.55, scale: 1, bloom: false },
  { x: 9.2, y: 0, z: 5.45, scale: 1.05, bloom: true },
  { x: -9.35, y: 0, z: 0.4, scale: 0.85, bloom: false },
  { x: 9.35, y: 0, z: 0.2, scale: 0.9, bloom: false },
  { x: -8.7, y: Y2, z: -3.3, scale: 0.75, bloom: false },
  { x: 8.7, y: Y2, z: -3.15, scale: 0.75, bloom: true },
  { x: -2.4, y: Y2, z: -2.15, scale: 0.62, bloom: false },
  { x: 2.5, y: Y2, z: -2.15, scale: 0.62, bloom: false },
];

for (const member of MEMBER_SEEDS) {
  const layout = LAYOUT[member.id];
  if (!layout || !MEETING_SLOTS[member.id]) throw new Error(`缺少座位：${member.id}`);
  const expectY = member.floor === 2 ? DECK.topY : 0;
  if (layout.desk.y !== expectY) throw new Error(`樓層與座位不符：${member.id}`);
}
