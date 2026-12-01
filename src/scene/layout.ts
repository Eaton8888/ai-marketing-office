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

export type FloorView = 'all' | '1' | '2';

export interface CameraShot {
  pos: [number, number, number];
  target: [number, number, number];
}

/** Two-storey cutaway. 2F is the decision floor; 1F runs to the front entrance. */
export const DECK = {
  topY: 3.2,
  thickness: 0.14,
  x0: -8.3,
  x1: 8.3,
  z0: -6.25,
  z1: 1.35,
};

export const GROUND = {
  topY: 0,
  x0: -8.3,
  x1: 8.3,
  z0: -6.25,
  z1: 6.45,
};

export const STAIRS = {
  x: -2.55,
  topZ: 0.15,
  bottomZ: 2.45,
  topY: DECK.topY,
  bottomY: 0,
  steps: 12,
  width: 1.5,
};

export const TABLE = { x: 0.2, y: DECK.topY, z: -2.05 };

export const SHOTS: Record<string, CameraShot> = {
  full: { pos: [16.4, 13.6, 17.2], target: [0, 2.2, 0.15] },
  f1: { pos: [12.8, 7.2, 12.6], target: [0, 0.7, 1.5] },
  f2: { pos: [12.6, 10.2, 10.8], target: [0, 4.2, -1.5] },
  meeting: { pos: [5.6, 7.6, 4.4], target: [0.2, 4.05, -2.05] },
  holo: { pos: [6.2, 4.6, 8.4], target: [0.15, 1.15, 2.55] },
  lounge: { pos: [5.4, 4.2, 9.2], target: [0, 0.55, 4.55] },
  ceo: { pos: [0.8, 7.2, 3.2], target: [-5.5, 4.25, -2.8] },
  finance: { pos: [9.2, 7.4, 2.8], target: [5.7, 4.25, -2.8] },
  ace: { pos: [-1.6, 4.4, 1.6], target: [-6.3, 1.2, -3.2] },
  muse: { pos: [-1.4, 3.6, 6.2], target: [-6.2, 1.05, 2.1] },
  nova: { pos: [2.2, 4.4, 1.4], target: [6.2, 1.2, -3.2] },
  byte: { pos: [2.4, 3.6, 6.4], target: [6.2, 1.05, 2.3] },
};

const FY = DECK.topY;

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function slot(deg: number): Seat {
  const rad = (deg * Math.PI) / 180;
  const x = TABLE.x + Math.cos(rad) * 1.85;
  const z = TABLE.z + Math.sin(rad) * 1.05;
  return { x: round(x), y: FY, z: round(z), rot: Math.atan2(TABLE.x - x, TABLE.z - z) };
}

export const MEETING_SLOTS: Record<string, Seat> = {
  hunter: slot(125),
  muse: slot(165),
  atlas: slot(205),
  morgan: slot(245),
  ace: slot(285),
  nova: slot(325),
  zero: slot(5),
  byte: slot(45),
};

export const CEO_TABLE_CHAIR = slot(85);

export const TABLE_CHAIRS: Seat[] = [...Object.values(MEETING_SLOTS), CEO_TABLE_CHAIR];

const stairUp: Waypoint[] = [
  { x: STAIRS.x, y: 0, z: STAIRS.bottomZ },
  { x: STAIRS.x, y: 1.07, z: 1.68 },
  { x: STAIRS.x, y: 2.13, z: 0.92 },
  { x: STAIRS.x, y: FY, z: STAIRS.topZ },
  { x: TABLE.x, y: FY, z: -0.65 },
];

function from1F(desk: Seat): Waypoint[] {
  return [{ x: desk.x * 0.35, y: 0, z: desk.z }, { x: -1.15, y: 0, z: 2.15 }, ...stairUp];
}

function from2F(desk: Seat): Waypoint[] {
  return [
    { x: desk.x, y: FY, z: 0.55 },
    { x: TABLE.x, y: FY, z: -0.6 },
  ];
}

export const CEO_SEAT: Seat = { x: -5.55, y: FY, z: -4.15, rot: Math.PI };

export const LAYOUT: Record<string, MemberLayout> = {
  atlas: { desk: { x: -6.85, y: FY, z: -2.2, rot: 0.85 }, descend: from2F({ x: -6.85, y: FY, z: -2.2, rot: 0 }), delay: 0.08 },
  hunter: { desk: { x: -4.15, y: FY, z: -2.05, rot: -0.7 }, descend: from2F({ x: -4.15, y: FY, z: -2.05, rot: 0 }), delay: 0.16 },
  morgan: { desk: { x: 4.55, y: FY, z: -4.05, rot: Math.PI }, descend: from2F({ x: 4.55, y: FY, z: -4.05, rot: 0 }), delay: 0.05 },
  zero: { desk: { x: 6.75, y: FY, z: -1.75, rot: Math.PI / 2 }, descend: from2F({ x: 6.75, y: FY, z: -1.75, rot: 0 }), delay: 0.2 },
  ace: { desk: { x: -6.35, y: 0, z: -3.55, rot: Math.PI }, descend: from1F({ x: -6.35, y: 0, z: -3.55, rot: 0 }), delay: 0.28 },
  muse: { desk: { x: -6.35, y: 0, z: 2.15, rot: -Math.PI / 2 }, descend: from1F({ x: -6.35, y: 0, z: 2.15, rot: 0 }), delay: 0.34 },
  nova: { desk: { x: 6.25, y: 0, z: -3.45, rot: Math.PI / 2 }, descend: from1F({ x: 6.25, y: 0, z: -3.45, rot: 0 }), delay: 0.4 },
  byte: { desk: { x: 6.25, y: 0, z: 2.25, rot: Math.PI / 2 }, descend: from1F({ x: 6.25, y: 0, z: 2.25, rot: 0 }), delay: 0.46 },
};

export const PLANTS: { x: number; y: number; z: number; scale: number }[] = [
  { x: -7.5, y: 0, z: 5.4, scale: 1.15 },
  { x: 7.45, y: 0, z: 5.35, scale: 1.1 },
  { x: -1.7, y: 0, z: 5.15, scale: 0.85 },
  { x: 1.75, y: 0, z: 5.2, scale: 0.9 },
  { x: -7.6, y: 0, z: -0.2, scale: 0.8 },
  { x: 7.55, y: 0, z: -0.15, scale: 0.8 },
  { x: -7.4, y: FY, z: -5.2, scale: 0.7 },
  { x: 7.35, y: FY, z: -5.15, scale: 0.68 },
  { x: -1.15, y: FY, z: 0.85, scale: 0.62 },
  { x: 1.7, y: FY, z: 0.8, scale: 0.62 },
];

for (const member of MEMBER_SEEDS) {
  const layout = LAYOUT[member.id];
  if (!layout || !MEETING_SLOTS[member.id]) throw new Error(`缺少座位：${member.id}`);
  const expectY = member.floor === 2 ? DECK.topY : 0;
  if (layout.desk.y !== expectY) throw new Error(`樓層與座位不符：${member.id}`);
}
