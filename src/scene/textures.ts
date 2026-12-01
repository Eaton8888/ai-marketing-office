import * as THREE from 'three';
import { MEMBER_SEEDS } from '../domain/members';
import { createLeatherMaps, createOakTexture, type LeatherMaps } from './monogram';

const FONT = '"Droid Sans Fallback", "WenQuanYi Micro Hei", "PingFang TC", "Microsoft JhengHei", sans-serif';

export interface ScreenSpec {
  id: string;
  title: string;
  kind: 'bars' | 'line' | 'donut' | 'kpis' | 'list' | 'mini' | 'map';
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number];
  glow: string;
  tone: 'light' | 'dark';
}

export const SCREENS: ScreenSpec[] = [
  { id: 'meta', title: 'Meta 廣告', kind: 'line', position: [-6.15, 1.55, -5.84], rotation: [0, 0, 0], size: [1.55, 1.05], glow: '#c4a574', tone: 'light' },
  { id: 'chatgpt', title: 'ChatGPT Ads', kind: 'bars', position: [-4.45, 1.55, -5.84], rotation: [0, 0, 0], size: [1.55, 1.05], glow: '#1c1916', tone: 'dark' },
  { id: 'budget', title: '預算監控', kind: 'donut', position: [-2.75, 1.55, -5.84], rotation: [0, 0, 0], size: [1.55, 1.05], glow: '#b08d57', tone: 'light' },
  { id: 'market', title: '市場與庫存', kind: 'map', position: [-1.15, 1.55, -5.84], rotation: [0, 0, 0], size: [1.45, 1.05], glow: '#1c1916', tone: 'dark' },
];

export interface OfficeTextures {
  screens: Record<string, THREE.Texture>;
  desks: Record<string, THREE.Texture>;
  signs: Record<string, THREE.Texture>;
  floors: { ground: THREE.Texture; deck: THREE.Texture };
  leather: LeatherMaps;
  plaque: THREE.Texture;
  header: THREE.Texture;
  strategy: THREE.Texture;
  dispose: () => void;
}

export function createOfficeTextures(): OfficeTextures {
  const screens: Record<string, THREE.Texture> = {};
  for (const screen of SCREENS) screens[screen.id] = chartTexture(screen.title, screen.kind, screen.size);
  const desks: Record<string, THREE.Texture> = {};
  const signs: Record<string, THREE.Texture> = {};
  for (const member of MEMBER_SEEDS) {
    desks[member.id] = chartTexture(member.zone, 'mini', [1.2, 0.68]);
    signs[member.id] = signTexture(member.zone);
  }
  const floors = {
    ground: createOakTexture(),
    deck: floorTexture(6, 2),
  };
  const leather = createLeatherMaps();
  const plaque = plaqueTexture();
  const header = headerTexture();
  const strategy = strategyTexture();
  const all = [...Object.values(screens), ...Object.values(desks), ...Object.values(signs), floors.ground, floors.deck, leather.color, leather.normal, plaque, header, strategy];
  return {
    screens,
    desks,
    signs,
    floors,
    leather,
    plaque,
    header,
    strategy,
    dispose: () => all.forEach((texture) => texture.dispose()),
  };
}

function chartTexture(title: string, kind: ScreenSpec['kind'], world: [number, number]): THREE.Texture {
  const [w, h] = canvasSize(world);
  const dark = title === 'ChatGPT Ads' || title === '市場與庫存';
  const ink = dark ? '#f6f1e8' : '#1c1916';
  const paper = dark ? '#1c1916' : '#f6f1e8';
  const grid = dark ? 'rgba(244,236,220,0.08)' : 'rgba(80,60,40,0.08)';
  return makeTexture(w, h, (ctx) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const titleSize = Math.max(22, Math.round(h * 0.085));
    ctx.fillStyle = ink;
    ctx.font = `700 ${titleSize}px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.fillText(title, 28, 22);
    ctx.fillStyle = dark ? 'rgba(232,214,184,0.75)' : '#6e6458';
    ctx.font = `500 ${Math.max(14, Math.round(titleSize * 0.48))}px ${FONT}`;
    ctx.fillText('指數，非真實帳戶', 28, 22 + titleSize + 8);
    const top = 22 + titleSize + 36;
    const values = series(title, kind === 'kpis' ? 4 : 6);
    if (kind === 'bars' || kind === 'mini') drawBars(ctx, values, 36, top, w - 72, h - top - 28);
    if (kind === 'line') drawLine(ctx, values, 36, top, w - 72, h - top - 28);
    if (kind === 'donut') drawDonut(ctx, values.slice(0, 4), w, top, h, paper);
    if (kind === 'kpis') drawKpis(ctx, values, 28, top, w - 56, h - top - 24, dark);
    if (kind === 'list') drawList(ctx, title, 28, top, w - 56, h - top - 20, dark);
    if (kind === 'map') drawMap(ctx, 36, top, w - 72, h - top - 24);
    badge(ctx, w);
  });
}

function floorTexture(cols: number, rows: number): THREE.Texture {
  return makeTexture(1024, Math.round(1024 * (rows / cols)), (ctx, w, h) => {
    ctx.fillStyle = '#e7dccb';
    ctx.fillRect(0, 0, w, h);
    const gap = 10;
    const tw = w / cols;
    const th = h / rows;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f7f1e6' : '#efe4d2';
        roundRect(ctx, x * tw + gap / 2, y * th + gap / 2, tw - gap, th - gap, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(138, 112, 72, 0.28)';
        ctx.stroke();
      }
    }
  });
}

function makeTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立畫面貼圖');
  draw(ctx, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function canvasSize(world: [number, number]): [number, number] {
  const aspect = world[0] / world[1];
  if (aspect >= 1) {
    const w = 1024;
    return [w, Math.max(180, Math.round(w / aspect))];
  }
  const h = 1024;
  return [Math.max(180, Math.round(h * aspect)), h];
}

function series(seed: string, count: number): number[] {
  let hash = 7;
  for (const char of seed) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  const values: number[] = [];
  for (let i = 0; i < count; i += 1) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    values.push(26 + (hash % 62));
  }
  return values;
}

function drawBars(ctx: CanvasRenderingContext2D, values: number[], x: number, y: number, w: number, h: number): void {
  const gap = 16;
  const bw = (w - gap * (values.length - 1)) / values.length;
  const colors = ['#8d5a36', '#1c1916', '#b08d57', '#6e6458', '#c4a574', '#3a2a22'];
  values.forEach((value, index) => {
    const bh = (value / 100) * (h - 18);
    ctx.fillStyle = colors[index % colors.length] ?? '#8d5a36';
    roundRect(ctx, x + index * (bw + gap), y + h - bh, bw, bh, 8);
    ctx.fill();
  });
}

function drawLine(ctx: CanvasRenderingContext2D, values: number[], x: number, y: number, w: number, h: number): void {
  ctx.beginPath();
  values.forEach((value, index) => {
    const px = x + (index / (values.length - 1)) * w;
    const py = y + h - (value / 100) * h;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = '#8d5a36';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(141, 90, 54, 0.16)';
  ctx.fill();
}

function drawDonut(ctx: CanvasRenderingContext2D, values: number[], w: number, top: number, h: number, paper: string): void {
  const cx = w * 0.5;
  const cy = top + (h - top) * 0.48;
  const radius = Math.min(w, h - top) * 0.28;
  const total = values.reduce((sum, value) => sum + value, 0);
  const colors = ['#8d5a36', '#1c1916', '#b08d57', '#c4a574'];
  let angle = -Math.PI / 2;
  values.forEach((value, index) => {
    const slice = (value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length] ?? '#8d5a36';
    ctx.fill();
    angle += slice;
  });
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = paper;
  ctx.fill();
}

function drawKpis(ctx: CanvasRenderingContext2D, values: number[], x: number, y: number, w: number, h: number, dark = false): void {
  const labels = ['曝光', '點擊', '轉換', '互動'];
  const gap = 12;
  const bw = (w - gap * 3) / 4;
  values.slice(0, 4).forEach((value, index) => {
    const px = x + index * (bw + gap);
    roundRect(ctx, px, y, bw, h, 12);
    ctx.fillStyle = dark ? 'rgba(32, 28, 24, 0.9)' : 'rgba(255, 250, 242, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(176, 141, 87, 0.55)';
    ctx.stroke();
    ctx.fillStyle = dark ? '#c4b49a' : '#6e6458';
    ctx.font = `600 ${Math.max(14, Math.round(h * 0.16))}px ${FONT}`;
    ctx.fillText(labels[index] ?? '指數', px + 12, y + 16);
    ctx.fillStyle = dark ? '#f6f1e8' : '#1c1916';
    ctx.font = `700 ${Math.max(28, Math.round(h * 0.38))}px ${FONT}`;
    ctx.fillText(String(value), px + 12, y + h * 0.42);
  });
}

function drawList(ctx: CanvasRenderingContext2D, title: string, x: number, y: number, w: number, h: number, dark = false): void {
  const rows: [string, number][] =
    title === '分析清單'
      ? [
          ['ChatGPT Ads', 64],
          ['市場與庫存', 48],
          ['渠道', 57],
          ['漏斗', 36],
          ['預測', 44],
        ]
      : [
          ['預算監控', 70],
          ['Meta 廣告', 62],
          ['花費指數', 40],
          ['轉換指數', 28],
          ['ROI 指數', 51],
        ];
  const rowH = h / rows.length;
  rows.forEach((row, index) => {
    const py = y + index * rowH;
    ctx.fillStyle = dark ? '#f6f1e8' : '#1c1916';
    ctx.font = `600 ${Math.max(16, Math.round(rowH * 0.28))}px ${FONT}`;
    ctx.fillText(row[0], x, py + 8);
    roundRect(ctx, x, py + rowH * 0.48, w, Math.max(8, rowH * 0.22), 6);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(28,25,22,0.08)';
    ctx.fill();
    roundRect(ctx, x, py + rowH * 0.48, w * (row[1] / 100), Math.max(8, rowH * 0.22), 6);
    ctx.fillStyle = index % 2 ? '#b08d57' : '#8d5a36';
    ctx.fill();
  });
}

function drawMap(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.52);
  ctx.scale(1, 0.62);
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(141, 90, 54, 0.12)';
  ctx.fill();
  ctx.strokeStyle = '#8d5a36';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  const dots = [
    [0.28, 0.4],
    [0.46, 0.48],
    [0.62, 0.38],
    [0.4, 0.62],
    [0.7, 0.58],
    [0.34, 0.55],
  ];
  for (const [px, py] of dots) {
    ctx.beginPath();
    ctx.arc(x + w * px, y + h * py, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1916';
    ctx.fill();
  }
}

function signTexture(title: string): THREE.Texture {
  return makeTexture(768, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(247, 241, 230, 0.94)';
    roundRect(ctx, 8, 16, w - 16, h - 32, 18);
    ctx.fill();
    ctx.strokeStyle = '#b08d57';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#1c1916';
    ctx.font = `700 54px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, h / 2 - 8);
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = '#8d5a36';
    ctx.fillText('示意資料', w / 2, h / 2 + 36);
  });
}

function plaqueTexture(): THREE.Texture {
  return makeTexture(1280, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe6';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8a7044';
    ctx.font = `700 42px ${FONT}`;
    ctx.fillText('AI MARKETING OFFICE', w / 2, 78);
    ctx.fillStyle = '#1c1916';
    ctx.font = `700 64px ${FONT}`;
    ctx.fillText('AI 行銷策略指揮中心', w / 2, 168);
    ctx.fillStyle = '#6e6458';
    ctx.font = `500 32px ${FONT}`;
    ctx.fillText('策略 · 會議 · 分析 · 成長', w / 2, 236);
  });
}

function headerTexture(): THREE.Texture {
  return makeTexture(1400, 220, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(247, 241, 230, 0.94)';
    roundRect(ctx, 8, 12, w - 16, h - 24, 16);
    ctx.fill();
    ctx.strokeStyle = '#b08d57';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#8a7044';
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText('AI MARKETING COMMAND CENTER', w / 2, h * 0.38);
    ctx.fillStyle = '#1c1916';
    ctx.font = `700 48px ${FONT}`;
    ctx.fillText('行銷數據指揮中心', w / 2, h * 0.68);
  });
}

function strategyTexture(): THREE.Texture {
  return makeTexture(1024, 640, (ctx, w, h) => {
    ctx.fillStyle = '#f7f1e6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1c1916';
    ctx.font = `700 48px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.fillText('AI MARKETING STRATEGY', 36, 28);
    ctx.font = `600 32px ${FONT}`;
    ctx.fillStyle = '#8d5a36';
    ctx.fillText('策略會議', 36, 86);
    ctx.strokeStyle = '#8d5a36';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(180, 220);
    ctx.lineTo(420, 220);
    ctx.lineTo(300, 430);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(620, 330, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(620, 318, 28, 0, Math.PI * 2);
    ctx.stroke();
    drawBars(ctx, [40, 62, 48, 74], 760, 200, 220, 280);
    badge(ctx, w);
  });
}

function badge(ctx: CanvasRenderingContext2D, w: number): void {
  const text = '示意資料';
  ctx.font = `700 22px ${FONT}`;
  const width = ctx.measureText(text).width;
  const x = w - width - 36;
  const y = 16;
  roundRect(ctx, x, y, width + 20, 32, 8);
  ctx.fillStyle = '#b08d57';
  ctx.fill();
  ctx.fillStyle = '#1c1916';
  ctx.textBaseline = 'top';
  ctx.fillText(text, x + 10, y + 5);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
