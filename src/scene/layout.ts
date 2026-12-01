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

/** Compact diorama. 2F is only the back mezzanine. */
export const DECK = {
  topY: 2.82,
  thickness: 0.14,
  x0: -5.85,
  x1: 5.85,
  z0: -4.85,
  z1: -1.55,
};

export const GROUND = {
  topY: 0,
  x0: -7.15,
  x1: 7.15,
  z0: -5.35,
  z1: 4.35,
};

export const STAIRS = {
  leftX: -6.15,
  rightX: 6.15,
  topZ: -1.35,
  bottomZ: 3.35,
  topY: DECK.topY,
  bottomY: 0,
  steps: 8,
  width: 1.7,
};

export const TABLE = { x: 0, z: 0.72 };

export const CEO_SEAT: Seat = { x: 0.15, y: 0, z: 3.05, rot: Math.PI };

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function slot(deg: number): Seat {
  const radius = 1.72;
  const rad = (deg * Math.PI) / 180;
  const x = TABLE.x + Math.cos(rad) * radius;
  const z = TABLE.z + Math.sin(rad) * radius;
  return { x: round(x), y: 0, z: round(z), rot: Math.atan2(TABLE.x - x, TABLE.z - z) };
}

export const MEETING_SLOTS: Record<string, Seat> = {
  hunter: slot(108),
  muse: slot(150),
  atlas: slot(198),
  morgan: slot(236),
  ace: slot(270),
  nova: slot(312),
  zero: slot(348),
  byte: slot(28),
};

const Y2 = DECK.topY;

export const LAYOUT: Record<string, MemberLayout> = {
  morgan: {
    desk: { x: -2.55, y: Y2, z: -3.55, rot: Math.PI },
    descend: [
      { x: -2.55, y: Y2, z: -2.05 },
      { x: STAIRS.leftX, y: Y2, z: -1.7 },
      { x: STAIRS.leftX, y: Y2, z: -1.2 },
      { x: STAIRS.leftX, y: 1.35, z: 1.05 },
      { x: STAIRS.leftX, y: 0, z: STAIRS.bottomZ },
    ],
    delay: 0,
  },
  ace: {
    desk: { x: 0.15, y: Y2, z: -3.55, rot: Math.PI },
    descend: [
      { x: 0.15, y: Y2, z: -2.05 },
      { x: STAIRS.rightX, y: Y2, z: -1.7 },
      { x: STAIRS.rightX, y: Y2, z: -1.2 },
      { x: STAIRS.rightX, y: 1.35, z: 1.05 },
      { x: STAIRS.rightX, y: 0, z: STAIRS.bottomZ },
    ],
    delay: 0.35,
  },
  nova: {
    desk: { x: 2.7, y: Y2, z: -3.55, rot: Math.PI },
    descend: [
      { x: 2.7, y: Y2, z: -2.05 },
      { x: STAIRS.rightX, y: Y2, z: -1.85 },
      { x: STAIRS.rightX, y: Y2, z: -1.05 },
      { x: STAIRS.rightX, y: 1.2, z: 1.45 },
      { x: STAIRS.rightX, y: 0, z: STAIRS.bottomZ + 0.25 },
    ],
    delay: 0.9,
  },
  atlas: { desk: { x: -4.55, y: 0, z: 0.15, rot: -Math.PI / 2 }, descend: [], delay: 0.1 },
  zero: { desk: { x: 4.65, y: 0, z: 0.25, rot: Math.PI / 2 }, descend: [], delay: 0.2 },
  muse: { desk: { x: -3.85, y: 0, z: 2.45, rot: Math.PI }, descend: [], delay: 0.16 },
  byte: { desk: { x: 4.05, y: 0, z: 2.35, rot: 2.4 }, descend: [], delay: 0.24 },
  hunter: { desk: { x: -1.85, y: 0, z: 3.25, rot: Math.PI }, descend: [], delay: 0.06 },
};

export const PLANTS: { x: number; y: number; z: number; scale: number }[] = [
  { x: -6.55, y: 0, z: 3.85, scale: 1.15 },
  { x: 6.55, y: 0, z: 3.75, scale: 1.2 },
  { x: -6.7, y: 0, z: 0.4, scale: 1 },
  { x: 6.65, y: 0, z: 0.55, scale: 0.95 },
  { x: -6.4, y: 0, z: -2.4, scale: 0.9 },
  { x: 6.45, y: 0, z: -2.2, scale: 0.9 },
  { x: -2.2, y: 0, z: 3.9, scale: 0.75 },
  { x: 2.15, y: 0, z: 3.85, scale: 0.72 },
  { x: -5.2, y: Y2, z: -2.15, scale: 0.62 },
  { x: 5.15, y: Y2, z: -2.05, scale: 0.62 },
  { x: -1.15, y: Y2, z: -1.75, scale: 0.5 },
  { x: 1.35, y: Y2, z: -1.75, scale: 0.5 },
  { x: -4.9, y: 0, z: -1.15, scale: 0.7 },
  { x: 5.05, y: 0, z: -1.05, scale: 0.68 },
];

for (const member of MEMBER_SEEDS) {
  const layout = LAYOUT[member.id];
  if (!layout || !MEETING_SLOTS[member.id]) throw new Error(`缺少座位：${member.id}`);
  const expectY = member.floor === 2 ? DECK.topY : 0;
  if (layout.desk.y !== expectY) throw new Error(`樓層與座位不符：${member.id}`);
}
