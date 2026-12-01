import * as THREE from 'three';
import { MEMBER_SEEDS } from '../domain/members';

const FONT = '"Droid Sans Fallback", "WenQuanYi Micro Hei", "PingFang TC", "Microsoft JhengHei", sans-serif';

export interface ScreenSpec {
  id: string;
  title: string;
  kind: 'bars' | 'line' | 'donut' | 'kpis' | 'list' | 'mini';
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number];
  glow: string;
}

const wallZ = -7.52;

export const SCREENS: ScreenSpec[] = [
  { id: 'budget', title: '預算監控', kind: 'kpis', position: [-6.15, 6.22, wallZ], rotation: [0, 0, 0], size: [3.15, 1.28], glow: '#f5c14a' },
  { id: 'overview', title: '廣告數據總覽', kind: 'bars', position: [0.05, 6.22, wallZ], rotation: [0, 0, 0], size: [5.55, 1.42], glow: '#3de1ff' },
  { id: 'market', title: '市場與庫存分析', kind: 'donut', position: [6.35, 6.22, wallZ], rotation: [0, 0, 0], size: [3.25, 1.28], glow: '#2ee6c7' },
  { id: 'meta', title: 'Meta 廣告數據', kind: 'line', position: [-5.75, 4.7, wallZ], rotation: [0, 0, 0], size: [3.75, 1.16], glow: '#3d8bff' },
  { id: 'chatgpt', title: 'ChatGPT Ads 數據', kind: 'bars', position: [-1.1, 4.7, wallZ], rotation: [0, 0, 0], size: [3.45, 1.16], glow: '#ff4fd8' },
  { id: 'channel', title: '渠道指數', kind: 'line', position: [2.9, 4.7, wallZ], rotation: [0, 0, 0], size: [2.85, 1.16], glow: '#7c5cff' },
  { id: 'effect', title: '成效指數', kind: 'kpis', position: [6.5, 4.7, wallZ], rotation: [0, 0, 0], size: [2.45, 1.16], glow: '#3de1ff' },
  { id: 'board-l', title: '數據看板', kind: 'list', position: [-9.55, 5.45, -5.15], rotation: [0, 0.62, 0], size: [1.45, 2.35], glow: '#3de1ff' },
  { id: 'board-r', title: '圖表示意', kind: 'list', position: [9.55, 5.45, -5.15], rotation: [0, -0.62, 0], size: [1.45, 2.35], glow: '#ff4fd8' },
];

export interface OfficeTextures {
  screens: Record<string, THREE.Texture>;
  desks: Record<string, THREE.Texture>;
  floors: { ground: THREE.Texture; deck: THREE.Texture };
  dispose: () => void;
}

export function createOfficeTextures(): OfficeTextures {
  const screens: Record<string, THREE.Texture> = {};
  for (const screen of SCREENS) screens[screen.id] = chartTexture(screen.title, screen.kind, screen.size);
  const desks: Record<string, THREE.Texture> = {};
  for (const member of MEMBER_SEEDS) desks[member.id] = chartTexture(member.zone, 'mini', [1.2, 0.68]);
  const floors = {
    ground: floorTexture(8, 6),
    deck: floorTexture(6, 2),
  };
  const all = [...Object.values(screens), ...Object.values(desks), floors.ground, floors.deck];
  return {
    screens,
    desks,
    floors,
    dispose: () => all.forEach((texture) => texture.dispose()),
  };
}

function chartTexture(title: string, kind: ScreenSpec['kind'], world: [number, number]): THREE.Texture {
  const [w, h] = canvasSize(world);
  return makeTexture(w, h, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#10203a');
    bg.addColorStop(1, '#070f1e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130, 200, 255, 0.14)';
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
    ctx.fillStyle = '#eef7ff';
    ctx.font = `700 ${titleSize}px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.fillText(title, 28, 22);
    ctx.fillStyle = 'rgba(186, 214, 236, 0.8)';
    ctx.font = `500 ${Math.max(14, Math.round(titleSize * 0.48))}px ${FONT}`;
    ctx.fillText('指數，非真實帳戶', 28, 22 + titleSize + 8);
    const top = 22 + titleSize + 36;
    const values = series(title, kind === 'kpis' ? 4 : 6);
    if (kind === 'bars' || kind === 'mini') drawBars(ctx, values, 36, top, w - 72, h - top - 28);
    if (kind === 'line') drawLine(ctx, values, 36, top, w - 72, h - top - 28);
    if (kind === 'donut') drawDonut(ctx, values.slice(0, 4), w, top, h);
    if (kind === 'kpis') drawKpis(ctx, values, 28, top, w - 56, h - top - 24);
    if (kind === 'list') drawList(ctx, 28, top, w - 56, h - top - 20);
    badge(ctx, w);
  });
}

function floorTexture(cols: number, rows: number): THREE.Texture {
  return makeTexture(1024, Math.round(1024 * (rows / cols)), (ctx, w, h) => {
    ctx.fillStyle = '#d5dfed';
    ctx.fillRect(0, 0, w, h);
    const gap = 10;
    const tw = w / cols;
    const th = h / rows;
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f7fbff' : '#e7eef8';
        roundRect(ctx, x * tw + gap / 2, y * th + gap / 2, tw - gap, th - gap, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(61, 225, 255, 0.28)';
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
  const colors = ['#3de1ff', '#ff4fd8', '#8d7bff', '#f5c14a', '#3ddc97', '#ff8a3d'];
  values.forEach((value, index) => {
    const bh = (value / 100) * (h - 18);
    ctx.fillStyle = colors[index % colors.length] ?? '#3de1ff';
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
  ctx.strokeStyle = '#3de1ff';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(61, 225, 255, 0.16)';
  ctx.fill();
}

function drawDonut(ctx: CanvasRenderingContext2D, values: number[], w: number, top: number, h: number): void {
  const cx = w * 0.5;
  const cy = top + (h - top) * 0.48;
  const radius = Math.min(w, h - top) * 0.28;
  const total = values.reduce((sum, value) => sum + value, 0);
  const colors = ['#3de1ff', '#ff4fd8', '#f5c14a', '#8d7bff'];
  let angle = -Math.PI / 2;
  values.forEach((value, index) => {
    const slice = (value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length] ?? '#3de1ff';
    ctx.fill();
    angle += slice;
  });
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = '#07101e';
  ctx.fill();
}

function drawKpis(ctx: CanvasRenderingContext2D, values: number[], x: number, y: number, w: number, h: number): void {
  const labels = ['曝光', '點擊', '轉換', '互動'];
  const gap = 12;
  const bw = (w - gap * 3) / 4;
  values.slice(0, 4).forEach((value, index) => {
    const px = x + index * (bw + gap);
    roundRect(ctx, px, y, bw, h, 12);
    ctx.fillStyle = 'rgba(12, 28, 52, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(61, 225, 255, 0.35)';
    ctx.stroke();
    ctx.fillStyle = '#9eb4cc';
    ctx.font = `600 ${Math.max(14, Math.round(h * 0.16))}px ${FONT}`;
    ctx.fillText(labels[index] ?? '指數', px + 12, y + 16);
    ctx.fillStyle = '#f3fbff';
    ctx.font = `700 ${Math.max(28, Math.round(h * 0.38))}px ${FONT}`;
    ctx.fillText(String(value), px + 12, y + h * 0.42);
  });
}

function drawList(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  const rows = [
    ['曝光指數', 72],
    ['點擊指數', 41],
    ['花費指數', 55],
    ['轉換指數', 18],
    ['互動指數', 63],
  ] as const;
  const rowH = h / rows.length;
  rows.forEach((row, index) => {
    const py = y + index * rowH;
    ctx.fillStyle = '#d5e8f8';
    ctx.font = `600 ${Math.max(16, Math.round(rowH * 0.28))}px ${FONT}`;
    ctx.fillText(row[0], x, py + 8);
    roundRect(ctx, x, py + rowH * 0.48, w, Math.max(8, rowH * 0.22), 6);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    roundRect(ctx, x, py + rowH * 0.48, w * (row[1] / 100), Math.max(8, rowH * 0.22), 6);
    ctx.fillStyle = index % 2 ? '#ff4fd8' : '#3de1ff';
    ctx.fill();
  });
}

function badge(ctx: CanvasRenderingContext2D, w: number): void {
  const text = '示意資料';
  ctx.font = `700 22px ${FONT}`;
  const width = ctx.measureText(text).width;
  const x = w - width - 36;
  const y = 16;
  roundRect(ctx, x, y, width + 20, 32, 8);
  ctx.fillStyle = '#ffc14a';
  ctx.fill();
  ctx.fillStyle = '#241803';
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
