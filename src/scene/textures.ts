import * as THREE from 'three';
import { MEMBER_SEEDS } from '../domain/members';

const FONT = '"Droid Sans Fallback", "WenQuanYi Micro Hei", "PingFang TC", "Microsoft JhengHei", sans-serif';

export interface ScreenSpec {
  id: string;
  title: string;
  kind: 'bars' | 'line' | 'donut' | 'kpis' | 'list' | 'mini' | 'map';
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number];
  glow: string;
}

export const SCREENS: ScreenSpec[] = [
  { id: 'strategy', title: '策略成長', kind: 'line', position: [-5.5, 4.55, -6.12], rotation: [0, 0, 0], size: [1.7, 1.0], glow: '#d4b36a' },
  { id: 'meeting', title: '策略會議', kind: 'bars', position: [0.2, 4.75, -6.12], rotation: [0, 0, 0], size: [2.4, 1.35], glow: '#3d8bff' },
  { id: 'budget', title: '預算監控', kind: 'donut', position: [4.7, 4.55, -6.12], rotation: [0, 0, 0], size: [1.45, 0.95], glow: '#d4b36a' },
  { id: 'risk', title: '風險評估', kind: 'list', position: [6.7, 4.45, -6.12], rotation: [0, 0, 0], size: [1.35, 0.95], glow: '#d4b36a' },
  { id: 'ads', title: '轉換數據', kind: 'line', position: [-8.16, 1.7, -0.15], rotation: [0, Math.PI / 2, 0], size: [2.4, 1.35], glow: '#3d8bff' },
  { id: 'creative', title: '創意牆', kind: 'kpis', position: [-8.16, 1.65, 2.45], rotation: [0, Math.PI / 2, 0], size: [2.3, 1.25], glow: '#d4b36a' },
  { id: 'market', title: '市場趨勢', kind: 'map', position: [8.16, 1.75, -0.15], rotation: [0, -Math.PI / 2, 0], size: [2.5, 1.4], glow: '#3d8bff' },
  { id: 'rival', title: '競品觀察', kind: 'bars', position: [8.16, 1.5, 1.35], rotation: [0, -Math.PI / 2, 0], size: [1.7, 1.05], glow: '#d4b36a' },
  { id: 'workflow', title: 'API 工作流', kind: 'list', position: [8.16, 1.5, 2.5], rotation: [0, -Math.PI / 2, 0], size: [1.7, 1.0], glow: '#3d8bff' },
];

export interface OfficeTextures {
  screens: Record<string, THREE.Texture>;
  desks: Record<string, THREE.Texture>;
  signs: Record<string, THREE.Texture>;
  floors: { ground: THREE.Texture; deck: THREE.Texture };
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
    ground: floorTexture(8, 6),
    deck: floorTexture(6, 2),
  };
  const plaque = plaqueTexture();
  const header = headerTexture();
  const strategy = strategyTexture();
  const all = [...Object.values(screens), ...Object.values(desks), ...Object.values(signs), floors.ground, floors.deck, plaque, header, strategy];
  return {
    screens,
    desks,
    signs,
    floors,
    plaque,
    header,
    strategy,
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
    if (kind === 'list') drawList(ctx, title, 28, top, w - 56, h - top - 20);
    if (kind === 'map') drawMap(ctx, 36, top, w - 72, h - top - 24);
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
  const colors = ['#3de1ff', '#d4b36a', '#8a7044', '#f5c14a', '#3ddc97', '#ff8a3d'];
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
  const colors = ['#3de1ff', '#d4b36a', '#f5c14a', '#8a7044'];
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

function drawList(ctx: CanvasRenderingContext2D, title: string, x: number, y: number, w: number, h: number): void {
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
    ctx.fillStyle = '#d5e8f8';
    ctx.font = `600 ${Math.max(16, Math.round(rowH * 0.28))}px ${FONT}`;
    ctx.fillText(row[0], x, py + 8);
    roundRect(ctx, x, py + rowH * 0.48, w, Math.max(8, rowH * 0.22), 6);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    roundRect(ctx, x, py + rowH * 0.48, w * (row[1] / 100), Math.max(8, rowH * 0.22), 6);
    ctx.fillStyle = index % 2 ? '#d4b36a' : '#3de1ff';
    ctx.fill();
  });
}

function drawMap(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.translate(x + w * 0.5, y + h * 0.52);
  ctx.scale(1, 0.62);
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(w, h) * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(61, 225, 255, 0.12)';
  ctx.fill();
  ctx.strokeStyle = '#3de1ff';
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
    ctx.fillStyle = '#d4b36a';
    ctx.fill();
  }
}

function signTexture(title: string): THREE.Texture {
  return makeTexture(768, 192, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(8, 16, 36, 0.92)';
    roundRect(ctx, 8, 16, w - 16, h - 32, 18);
    ctx.fill();
    ctx.strokeStyle = '#3de1ff';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#f4fbff';
    ctx.font = `700 54px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, h / 2 - 8);
    ctx.font = `700 28px ${FONT}`;
    ctx.fillStyle = '#ffc14a';
    ctx.fillText('示意資料', w / 2, h / 2 + 36);
  });
}

function plaqueTexture(): THREE.Texture {
  return makeTexture(1280, 320, (ctx, w, h) => {
    ctx.fillStyle = '#141a30';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7af4ff';
    ctx.font = `700 42px ${FONT}`;
    ctx.fillText('AI MARKETING OFFICE', w / 2, 78);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 64px ${FONT}`;
    ctx.fillText('AI 行銷策略指揮中心', w / 2, 168);
    ctx.fillStyle = '#9eb6d4';
    ctx.font = `500 32px ${FONT}`;
    ctx.fillText('策略 · 會議 · 分析 · 成長', w / 2, 236);
  });
}

function headerTexture(): THREE.Texture {
  return makeTexture(1400, 220, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(8, 14, 32, 0.88)';
    roundRect(ctx, 8, 12, w - 16, h - 24, 16);
    ctx.fill();
    ctx.strokeStyle = '#d4b36a';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7af4ff';
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText('AI MARKETING COMMAND CENTER', w / 2, h * 0.38);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 48px ${FONT}`;
    ctx.fillText('行銷數據指揮中心', w / 2, h * 0.68);
  });
}

function strategyTexture(): THREE.Texture {
  return makeTexture(1024, 640, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#12304a');
    bg.addColorStop(1, '#07121f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e9f7ff';
    ctx.font = `700 48px ${FONT}`;
    ctx.textBaseline = 'top';
    ctx.fillText('AI MARKETING STRATEGY', 36, 28);
    ctx.font = `600 32px ${FONT}`;
    ctx.fillStyle = '#b7e9ff';
    ctx.fillText('策略會議', 36, 86);
    ctx.strokeStyle = '#3de1ff';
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
