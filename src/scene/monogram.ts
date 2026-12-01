import * as THREE from 'three';

/** Original AMO monogram. Geometric only: initials, diamond, circle, chevron. */
export interface LeatherMaps {
  color: THREE.Texture;
  normal: THREE.Texture;
}

export function createLeatherMaps(): LeatherMaps {
  const size = 512;
  const colorCanvas = canvas(size);
  const colorCtx = colorCanvas.getContext('2d');
  const heightCanvas = canvas(size);
  const heightCtx = heightCanvas.getContext('2d');
  if (!colorCtx || !heightCtx) throw new Error('無法建立皮革貼圖');
  paintLeather(colorCtx, size, 'color');
  paintLeather(heightCtx, size, 'height');

  const color = new THREE.CanvasTexture(colorCanvas);
  color.colorSpace = THREE.SRGBColorSpace;
  color.anisotropy = 4;
  color.wrapS = color.wrapT = THREE.RepeatWrapping;
  color.needsUpdate = true;

  const normal = new THREE.CanvasTexture(normalFromHeight(heightCanvas));
  normal.colorSpace = THREE.NoColorSpace;
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
  normal.needsUpdate = true;
  return { color, normal };
}

export function createOakTexture(): THREE.Texture {
  const texture = new THREE.CanvasTexture(oakCanvas());
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.2, 2.4);
  texture.needsUpdate = true;
  return texture;
}

function canvas(size: number): HTMLCanvasElement {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  return element;
}

function paintLeather(ctx: CanvasRenderingContext2D, size: number, mode: 'color' | 'height'): void {
  if (mode === 'color') {
    ctx.fillStyle = '#8d5a36';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2200; i += 1) {
      const x = (i * 97) % size;
      const y = (i * 57) % size;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,236,214,0.045)' : 'rgba(40,22,12,0.05)';
      ctx.fillRect(x, y, i % 5 === 0 ? 3 : 1, 1);
    }
  } else {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
  }
  const step = 256;
  for (let y = -step; y <= size + step; y += step) {
    const row = Math.round(y / step);
    const shift = row % 2 === 0 ? 0 : step / 2;
    for (let x = -step; x <= size + step; x += step) drawMotif(ctx, x + shift, y, mode);
  }
}

function drawMotif(ctx: CanvasRenderingContext2D, x: number, y: number, mode: 'color' | 'height'): void {
  ctx.save();
  ctx.translate(x + 64, y + 64);
  ctx.rotate(-0.35);
  if (mode === 'height') {
    ctx.translate(2.2, 2.2);
    strokeMotif(ctx, '#3a3a3a', '#3a3a3a');
    ctx.translate(-4.6, -4.6);
    strokeMotif(ctx, '#ececec', '#f2f2f2');
  } else {
    strokeMotif(ctx, 'rgba(42,22,12,0.72)', 'rgba(255,244,228,0.78)');
  }
  ctx.restore();
}

function strokeMotif(ctx: CanvasRenderingContext2D, stroke: string, fill: string): void {
  ctx.lineWidth = 3.5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.fillStyle = fill;
  ctx.font = '600 54px "Times New Roman", Times, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('A', -28, -8);
  ctx.fillText('M', 2, 2);
  ctx.fillText('O', 32, -8);
  ctx.beginPath();
  ctx.moveTo(62, -16);
  ctx.lineTo(84, 10);
  ctx.lineTo(62, 36);
  ctx.lineTo(40, 10);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-68, 12, 16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, 30);
  ctx.lineTo(0, 46);
  ctx.lineTo(16, 30);
  ctx.stroke();
}

function normalFromHeight(height: HTMLCanvasElement): HTMLCanvasElement {
  const w = height.width;
  const h = height.height;
  const source = height.getContext('2d')?.getImageData(0, 0, w, h);
  if (!source) throw new Error('無法讀取皮革高度');
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const destCtx = out.getContext('2d');
  if (!destCtx) throw new Error('無法建立法線貼圖');
  const dest = destCtx.createImageData(w, h);
  const sample = (x: number, y: number) => source.data[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const dx = (sample(x - 1, y) - sample(x + 1, y)) * 3.2;
      const dy = (sample(x, y - 1) - sample(x, y + 1)) * 3.2;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      dest.data[i] = (dx / len * 0.5 + 0.5) * 255;
      dest.data[i + 1] = (dy / len * 0.5 + 0.5) * 255;
      dest.data[i + 2] = (1 / len * 0.5 + 0.5) * 255;
      dest.data[i + 3] = 255;
    }
  }
  destCtx.putImageData(dest, 0, 0);
  return out;
}

function oakCanvas(): HTMLCanvasElement {
  const element = document.createElement('canvas');
  element.width = 1024;
  element.height = 1024;
  const ctx = element.getContext('2d');
  if (!ctx) throw new Error('無法建立地板貼圖');
  ctx.fillStyle = '#e6d5bc';
  ctx.fillRect(0, 0, 1024, 1024);
  const plank = 1024 / 8;
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#efe2cd' : '#dcc7a8';
    ctx.fillRect(0, i * plank + 2, 1024, plank - 4);
    ctx.strokeStyle = 'rgba(90, 62, 36, 0.18)';
    ctx.strokeRect(0.5, i * plank + 2.5, 1023, plank - 5);
    for (let g = 0; g < 18; g += 1) {
      const y = i * plank + 8 + ((i * 17 + g * 29) % (plank - 16));
      ctx.strokeStyle = 'rgba(120, 84, 48, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(240, y + 4, 640, y - 3, 1024, y + 2);
      ctx.stroke();
    }
  }
  return element;
}
