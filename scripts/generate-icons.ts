/**
 * Generates crisp anti-aliased PNG PWA icons (180x180, 192x192, 512x512, and maskable 512x512)
 * using pure Node.js zlib + CRC32 PNG encoding (no native binaries needed).
 */

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

type RGB = [number, number, number];

const DARK_BG: RGB = [5, 6, 26]; // Portfolio Ink (#05061A)
const Q0: RGB = [26, 34, 144]; // Portfolio Cobalt (#1A2290)
const Q1: RGB = [255, 79, 163]; // Portfolio Pink (#FF4FA3)
const Q2: RGB = [62, 230, 176]; // Portfolio Mint (#3EE6B0)
const Q3: RGB = [255, 216, 61]; // Portfolio Yellow (#FFD83D)
const WHITE: RGB = [255, 253, 247]; // Portfolio Warm Cream (#FFFDF7)

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter none
    const srcOff = y * width * 4;
    raw.set(rgba.subarray(srcOff, srcOff + width * 4), y * stride + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundedRect(
  x: number,
  y: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  rad: number
): boolean {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(rx + rw - rad, x));
  const cy = Math.max(ry + rad, Math.min(ry + rh - rad, y));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

const CROWN_POLY: Array<[number, number]> = [
  [162, 328],
  [350, 328],
  [370, 206],
  [302, 254],
  [256, 172],
  [210, 254],
  [142, 206],
];

function sampleIcon(nx: number, ny: number, maskable: boolean): [number, number, number, number] {
  // Map normalized [0, 1] into 512x512 design space; maskable shrinks content into central 74% safe zone
  const pad = maskable ? 0.13 : 0;
  const u = ((nx - pad) / (1 - 2 * pad)) * 512;
  const v = ((ny - pad) / (1 - 2 * pad)) * 512;

  // Full-bleed solid dark background for maskable & Apple touch icon
  let col: RGB = DARK_BG;

  if (u >= 0 && u <= 512 && v >= 0 && v <= 512) {
    // 2x2 pastel quadrants
    if (inRoundedRect(u, v, 44, 44, 204, 204, 28)) col = Q0;
    else if (inRoundedRect(u, v, 264, 44, 204, 204, 28)) col = Q1;
    else if (inRoundedRect(u, v, 44, 264, 204, 204, 28)) col = Q2;
    else if (inRoundedRect(u, v, 264, 264, 204, 204, 28)) col = Q3;

    // Dark center tile behind crown
    if (inRoundedRect(u, v, 112, 112, 288, 288, 56)) {
      col = DARK_BG;
    }

    // Geometric crown body + yellow base bar
    if (pointInPolygon(u, v, CROWN_POLY)) {
      col = WHITE;
    }
    if (inRoundedRect(u, v, 162, 344, 188, 20, 10)) {
      col = Q3;
    }

    // Three jewel tips (pink, yellow, mint)
    const d1 = (u - 142) ** 2 + (v - 192) ** 2;
    const d2 = (u - 256) ** 2 + (v - 156) ** 2;
    const d3 = (u - 370) ** 2 + (v - 192) ** 2;
    if (d1 <= 15 * 15) col = Q1;
    if (d2 <= 17 * 17) col = Q3;
    if (d3 <= 15 * 15) col = Q2;
  }

  return [col[0], col[1], col[2], 255];
}

function renderPng(size: number, maskable: boolean, outPath: string): void {
  const rgba = new Uint8Array(size * size * 4);
  const ss = 2; // 2x2 supersampling for crisp edges
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const nx = (x + (sx + 0.5) / ss) / size;
          const ny = (y + (sy + 0.5) / ss) / size;
          const [sr, sg, sb, sa] = sampleIcon(nx, ny, maskable);
          r += sr;
          g += sg;
          b += sb;
          a += sa;
        }
      }
      const off = (y * size + x) * 4;
      rgba[off] = Math.round(r / 4);
      rgba[off + 1] = Math.round(g / 4);
      rgba[off + 2] = Math.round(b / 4);
      rgba[off + 3] = Math.round(a / 4);
    }
  }
  fs.writeFileSync(outPath, encodePng(size, size, rgba));
}

const outDir = path.resolve(process.cwd(), 'public/icons');
fs.mkdirSync(outDir, { recursive: true });
renderPng(180, false, path.join(outDir, 'apple-touch-icon.png'));
renderPng(192, false, path.join(outDir, 'pwa-192x192.png'));
renderPng(512, false, path.join(outDir, 'pwa-512x512.png'));
renderPng(512, true, path.join(outDir, 'pwa-maskable-512x512.png'));
console.log('Generated PNG PWA icons in public/icons/');
