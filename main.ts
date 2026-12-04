// The World Today — Friday 4 December 2026.
// A deterministic, stdlib-only Node 22 program that draws the day's world
// news as a 1024x1024 newspaper front page and writes /output/entry.png.
// No network, no clock, no randomness: the same input always yields the
// same bytes.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: RGB = [245, 239, 227];
const INK: RGB = [20, 20, 20];
const WHITE: RGB = [255, 255, 255];
const NIGHT: RGB = [12, 26, 46];
const NIGHT_DEEP: RGB = [6, 13, 24];
const SKYLINE: RGB = [8, 17, 32];
const TOWER: RGB = [42, 53, 71];
const EMBER: RGB = [255, 154, 31];
const BURST: RGB = [255, 210, 62];
const BURST_CORE: RGB = [255, 243, 176];
const WINDOW_LIT: RGB = [255, 217, 122];
const MOON: RGB = [232, 228, 210];
const SMOKE: RGB = [120, 128, 140];
const RULE: RGB = [20, 20, 20];

type RGB = [number, number, number];

// ------------------------------------------------------------- 5x7 font
// Each glyph is 7 rows of 5 bits, top row first.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "-": [0, 0, 0, 0x0e, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x06, 0x04, 0, 0x04],
  "/": [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  "%": [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "•": [0, 0x04, 0x0e, 0x0e, 0x0e, 0x04, 0],
  "×": [0, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

// ------------------------------------------------------- deterministic rng
// Fixed-seed LCG: identical on every run, no Math.random, no clock.
let rngState = 123456789;
function rng(): number {
  rngState = (rngState * 1103515245 + 12345) & 0x7fffffff;
  return rngState / 0x7fffffff;
}

// ---------------------------------------------------------------- canvas
class Canvas {
  buf: Buffer;
  constructor() {
    this.buf = Buffer.alloc(W * H * 3);
    this.fill(PAPER);
  }
  fill(c: RGB): void {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = c[0];
      this.buf[i * 3 + 1] = c[1];
      this.buf[i * 3 + 2] = c[2];
    }
  }
  px(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.ceil(x + w));
    const y1 = Math.min(H, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, c);
    }
  }
  // Bresenham line with square thickness.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    const half = Math.floor(t / 2);
    for (;;) {
      for (let a = -half; a <= half; a++)
        for (let b = -half; b <= half; b++) this.px(x + a, y + b, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const span = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -span; x <= span; x++) this.px(cx + x, cy + y, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.px(Math.round(cx + (r + k) * Math.cos(rad)), Math.round(cy + (r + k) * Math.sin(rad)), c);
      }
    }
  }
  // Filled triangle.
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.floor(Math.min(x0, x1, x2));
    const maxX = Math.ceil(Math.max(x0, x1, x2));
    const minY = Math.floor(Math.min(y0, y1, y2));
    const maxY = Math.ceil(Math.max(y0, y1, y2));
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const a = ((x - x0) * (y2 - y0) - (y - y0) * (x2 - x0)) / d;
        const b = ((x - x1) * (y0 - y1) - (y - y1) * (x0 - x1)) / d;
        const cc = 1 - a - b;
        if (a >= 0 && b >= 0 && cc >= 0) this.px(x, y, c);
      }
    }
  }
}

// ------------------------------------------------------------- text bits
function glyphFor(ch: string): number[] {
  const g = FONT[ch];
  return g ? g : FONT[" "]!;
}
function textWidth(s: string, scale: number): number {
  let w = 0;
  for (const ch of s) w += 6 * scale;
  return w > 0 ? w - scale : 0; // no trailing space
}
function drawText(cv: Canvas, s: string, x: number, y: number, scale: number, c: RGB, bold = false): void {
  let cx = x;
  // Normalise punctuation the 5x7 font does not carry to its ASCII twin,
  // so an em dash renders as a hyphen instead of a blank.
  const up = s
    .toUpperCase()
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');
  for (const ch of up) {
    const g = glyphFor(ch);
    for (let r = 0; r < 7; r++) {
      const row = g[r]!;
      for (let col = 0; col < 5; col++) {
        if (row & (1 << (4 - col))) {
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) {
              cv.px(cx + col * scale + dx, y + r * scale + dy, c);
              if (bold) cv.px(cx + col * scale + dx + 1, y + r * scale + dy, c);
            }
          }
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCentered(cv: Canvas, s: string, cx: number, y: number, scale: number, c: RGB, bold = false): void {
  drawText(cv, s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c, bold);
}
function wrapText(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ------------------------------------------------------------------ png
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(cv: Canvas): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    cv.buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- pictograms
function drawColumns(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  // Parliament: roof triangle + three columns + base.
  cv.tri(x, y + 3 * s, x + 10 * s, y, x + 20 * s, y + 3 * s, c);
  for (let i = 0; i < 3; i++) cv.rect(x + (1 + i * 7) * s, y + 4 * s, 3 * s, 9 * s, c);
  cv.rect(x, y + 14 * s, 20 * s, 2 * s, c);
}
function drawExit(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  // Door with an arrow leaving it: quitting the group.
  cv.rect(x, y, 8 * s, 16 * s, c);
  cv.rect(x + 2 * s, y + 2 * s, 4 * s, 12 * s, NIGHT);
  cv.line(x + 10 * s, y + 8 * s, x + 19 * s, y + 8 * s, c, 2 * s);
  cv.line(x + 19 * s, y + 8 * s, x + 15 * s, y + 4 * s, c, 2 * s);
  cv.line(x + 19 * s, y + 8 * s, x + 15 * s, y + 12 * s, c, 2 * s);
}
function drawWheat(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  // A stalk of grain: stem + paired grains.
  cv.line(x + 10 * s, y + 16 * s, x + 10 * s, y + 2 * s, c, s);
  for (let i = 0; i < 4; i++) {
    const gy = y + (2 + i * 3) * s;
    cv.circle(x + 6 * s, gy, 2 * s, c);
    cv.circle(x + 14 * s, gy, 2 * s, c);
  }
  cv.circle(x + 10 * s, y, 2 * s, c);
}
function drawChip(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  // Microchip: square, inner die, pins on four sides.
  cv.rect(x + 4 * s, y + 4 * s, 12 * s, 12 * s, c);
  cv.rect(x + 8 * s, y + 8 * s, 4 * s, 4 * s, NIGHT);
  for (let i = 0; i < 3; i++) {
    cv.rect(x + (6 + i * 4) * s, y, 2 * s, 4 * s, c);
    cv.rect(x + (6 + i * 4) * s, y + 16 * s, 2 * s, 4 * s, c);
    cv.rect(x, y + (6 + i * 4) * s, 4 * s, 2 * s, c);
    cv.rect(x + 16 * s, y + (6 + i * 4) * s, 4 * s, 2 * s, c);
  }
}
function drawSunWaves(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  // Blazing sun over two waves: the record El Nino.
  cv.circle(x + 10 * s, y + 6 * s, 4 * s, c);
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    cv.line(
      Math.round(x + 10 * s + 6 * s * Math.cos(rad)),
      Math.round(y + 6 * s + 6 * s * Math.sin(rad)),
      Math.round(x + 10 * s + 8 * s * Math.cos(rad)),
      Math.round(y + 6 * s + 8 * s * Math.sin(rad)),
      c,
      s,
    );
  }
  for (let r = 0; r < 2; r++) {
    const wy = y + (13 + r * 3) * s;
    for (let px = 0; px <= 20 * s; px += 2) {
      const wave = Math.round(Math.sin((px / (20 * s)) * Math.PI * 2 + r * 2) * s);
      cv.px(x + px, wy + wave, c);
      cv.px(x + px, wy + wave + 1, c);
    }
  }
}
function drawPi(cv: Canvas, x: number, y: number, s: number, c: RGB): void {
  // The Greek letter pi, drawn from bars.
  cv.rect(x, y, 20 * s, 3 * s, c);
  cv.rect(x + 2 * s, y + 3 * s, 3 * s, 13 * s, c);
  cv.rect(x + 15 * s, y + 3 * s, 3 * s, 13 * s, c);
  cv.rect(x + 15 * s, y + 10 * s, 5 * s, 3 * s, c);
  cv.rect(x + 18 * s, y + 13 * s, 2 * s, 3 * s, c);
}

// ---------------------------------------------------------------- layout
const MARGIN = 28;
const CW = W - MARGIN * 2; // 968 content width

type Story = {
  kicker: string;
  accent: RGB;
  icon: (cv: Canvas, x: number, y: number, s: number, c: RGB) => void;
  head: string;
  body: string;
};

const STORIES: Story[] = [
  {
    kicker: "INDIA",
    accent: [31, 58, 95],
    icon: drawColumns,
    head: "PARLIAMENT PASSES WOMEN'S RESERVATION BILLS",
    body: "Rajya Sabha clears the 132nd Amendment, 177 votes to 65.",
  },
  {
    kicker: "SUDAN",
    accent: [122, 31, 31],
    icon: drawExit,
    head: "UAE QUITS THE SUDAN QUAD",
    body: "Emirates leaves the group over its approach to peace.",
  },
  {
    kicker: "HORN OF AFRICA",
    accent: [15, 91, 82],
    icon: drawWheat,
    head: "UN APPEALS FOR $2.8BN TO FIGHT HUNGER",
    body: "Guterres warns famine risk is rising across the region.",
  },
  {
    kicker: "WASHINGTON",
    accent: [176, 122, 16],
    icon: drawChip,
    head: "NVIDIA CHIEF GRILLED BY THE US SENATE",
    body: "Jensen Huang faces public questioning in Washington.",
  },
  {
    kicker: "CLIMATE",
    accent: [46, 107, 52],
    icon: drawSunWaves,
    head: "STRONGEST EL NINO ON RECORD",
    body: "UN warns the fiercest ever will peak in December-January.",
  },
  {
    kicker: "SCIENCE",
    accent: [91, 42, 90],
    icon: drawPi,
    head: "$1M PRIZE IN LIMBO OVER AI MATH PROOF",
    body: "Clay Institute undecided on AI-assisted Riemann proof.",
  },
];

function drawLead(cv: Canvas): void {
  const x0 = MARGIN;
  const y0 = 158;
  const w = CW;
  const h = 304;
  cv.rect(x0, y0, w, h, NIGHT);
  // Stars (fixed-seed, deterministic).
  for (let i = 0; i < 70; i++) {
    const sx = x0 + 8 + Math.floor(rng() * (w - 16));
    const sy = y0 + 8 + Math.floor(rng() * 150);
    const bright: RGB = rng() > 0.7 ? [255, 255, 255] : [180, 195, 220];
    cv.px(sx, sy, bright);
    if (rng() > 0.85) cv.px(sx + 1, sy, bright);
  }
  // Crescent moon, upper left.
  cv.circle(x0 + 92, y0 + 62, 20, MOON);
  cv.circle(x0 + 104, y0 + 54, 18, NIGHT);
  // Skyline silhouettes along the bottom.
  let bx = x0;
  while (bx < x0 + w - 40) {
    const bw = 34 + Math.floor(rng() * 46);
    const bh = 60 + Math.floor(rng() * 110);
    const top = y0 + h - 30 - bh;
    cv.rect(bx, top, bw, bh + 30, SKYLINE);
    // Lit windows.
    for (let wy = top + 8; wy < y0 + h - 40; wy += 14) {
      for (let wx = bx + 6; wx < bx + bw - 6; wx += 12) {
        if (rng() > 0.72) cv.rect(wx, wy, 4, 5, WINDOW_LIT);
      }
    }
    bx += bw + 6;
  }
  // Landmark tower with blast damage near its crown.
  const tx = x0 + 600;
  const tw = 56;
  const ttop = y0 + 78;
  cv.rect(tx, ttop, tw, h - 30 - (ttop - y0), TOWER);
  cv.rect(tx + 4, ttop, 3, h - 30 - (ttop - y0), [74, 88, 110]);
  // Jagged damage hole near the top.
  cv.tri(tx + 6, ttop + 22, tx + 26, ttop + 8, tx + 50, ttop + 24, NIGHT_DEEP);
  cv.tri(tx + 10, ttop + 26, tx + 30, ttop + 14, tx + 48, ttop + 28, NIGHT_DEEP);
  cv.circle(tx + 22, ttop + 18, 3, EMBER);
  cv.circle(tx + 36, ttop + 12, 2, EMBER);
  // Smoke curling above the tower.
  cv.circle(tx + 18, ttop - 16, 12, SMOKE);
  cv.circle(tx + 34, ttop - 30, 16, SMOKE);
  cv.circle(tx + 52, ttop - 46, 12, SMOKE);
  // Missile trail arcing up to the intercept burst.
  const burstX = x0 + 700;
  const burstY = y0 + 118;
  const p0x = x0 + w - 30;
  const p0y = y0 + h - 46;
  const cxp = x0 + w - 180;
  const cyp = y0 + 30;
  let prevX = p0x;
  let prevY = p0y;
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const mt = 1 - t;
    const qx = mt * mt * p0x + 2 * mt * t * cxp + t * t * burstX;
    const qy = mt * mt * p0y + 2 * mt * t * cyp + t * t * burstY;
    cv.line(Math.round(prevX), Math.round(prevY), Math.round(qx), Math.round(qy), EMBER, 3);
    cv.line(Math.round(prevX), Math.round(prevY), Math.round(qx), Math.round(qy), BURST, 1);
    prevX = qx;
    prevY = qy;
  }
  // Intercept burst.
  for (let a = 0; a < 16; a++) {
    const rad = (a * Math.PI) / 8;
    const len = a % 2 === 0 ? 42 : 26;
    cv.line(
      Math.round(burstX + 10 * Math.cos(rad)),
      Math.round(burstY + 10 * Math.sin(rad)),
      Math.round(burstX + len * Math.cos(rad)),
      Math.round(burstY + len * Math.sin(rad)),
      a % 2 === 0 ? BURST : EMBER,
      3,
    );
  }
  cv.ring(burstX, burstY, 24, EMBER, 2);
  cv.circle(burstX, burstY, 15, BURST);
  cv.circle(burstX, burstY, 8, BURST_CORE);
  // Caption strip.
  cv.rect(x0, y0 + h - 30, w, 30, NIGHT_DEEP);
  drawText(cv, "RIYADH — 01:59 LOCAL • DEBRIS HITS OFFICE TOWER, FOUR HURT", x0 + 14, y0 + h - 22, 2, WHITE);
}

function drawCard(cv: Canvas, s: Story, x: number, y: number, w: number, h: number): void {
  // Card frame.
  cv.rect(x, y, w, h, WHITE);
  for (let i = 0; i < 2; i++) {
    cv.line(x + i, y + i, x + w - 1 - i, y + i, RULE, 1);
    cv.line(x + i, y + h - 1 - i, x + w - 1 - i, y + h - 1 - i, RULE, 1);
    cv.line(x + i, y + i, x + i, y + h - 1 - i, RULE, 1);
    cv.line(x + w - 1 - i, y + i, x + w - 1 - i, y + h - 1 - i, RULE, 1);
  }
  // Accent icon chip.
  const chip = 88;
  cv.rect(x, y, chip, h, s.accent);
  s.icon(cv, x + Math.floor((chip - 40) / 2), y + Math.floor((h - 32) / 2), 2, WHITE);
  const tx = x + chip + 14;
  const tw = w - chip - 14 - 12;
  drawText(cv, s.kicker, tx, y + 12, 2, s.accent, true);
  const headLines = wrapText(s.head, tw, 2);
  let hy = y + 34;
  for (const ln of headLines.slice(0, 2)) {
    drawText(cv, ln, tx, hy, 2, INK, true);
    hy += 16;
  }
  const bodyLines = wrapText(s.body, tw, 2);
  let by = hy + 4;
  for (const ln of bodyLines.slice(0, 2)) {
    drawText(cv, ln, tx, by, 2, [70, 70, 70]);
    by += 15;
  }
}

function drawPage(cv: Canvas): void {
  // Outer double border.
  cv.rect(20, 20, W - 40, H - 40, PAPER);
  for (let i = 0; i < 3; i++) {
    cv.line(20 + i, 20 + i, W - 21 - i, 20 + i, RULE, 1);
    cv.line(20 + i, H - 21 - i, W - 21 - i, H - 21 - i, RULE, 1);
    cv.line(20 + i, 20 + i, 20 + i, H - 21 - i, RULE, 1);
    cv.line(W - 21 - i, 20 + i, W - 21 - i, H - 21 - i, RULE, 1);
  }
  // Masthead.
  cv.rect(MARGIN, 36, CW, 84, INK);
  drawTextCentered(cv, "THE WORLD TODAY", W / 2, 50, 8, WHITE, true);
  // Date line with flanking rules.
  const dateStr = "FRIDAY, 4 DECEMBER 2026";
  const dw = textWidth(dateStr, 3);
  drawText(cv, dateStr, Math.floor((W - dw) / 2), 130, 3, INK, true);
  cv.line(MARGIN, 139, Math.floor((W - dw) / 2) - 18, 139, RULE, 2);
  cv.line(Math.floor((W + dw) / 2) + 18, 139, W - MARGIN, 139, RULE, 2);
  cv.line(MARGIN, 152, W - MARGIN, 152, RULE, 3);
  // Lead image + headline + summary.
  drawLead(cv);
  drawTextCentered(cv, "MISSILE FIRE OVER RIYADH", W / 2, 474, 4, INK, true);
  const summary =
    "HOUTHI CRUISE MISSILE INTERCEPTED ABOVE THE SAUDI CAPITAL; DEBRIS FALLS ON AN OFFICE TOWER IN AL-OLAYA. THE FIRST STRIKE ON THE CITY CENTRE IN YEARS.";
  const sumLines = wrapText(summary, 920, 2);
  let sy = 516;
  for (const ln of sumLines) {
    drawTextCentered(cv, ln, W / 2, sy, 2, [40, 40, 40]);
    sy += 15;
  }
  cv.line(MARGIN, 566, W - MARGIN, 566, RULE, 3);
  // Story grid: 2 columns x 3 rows.
  const gap = 20;
  const cardW = Math.floor((CW - gap) / 2);
  const cardH = 108;
  for (let i = 0; i < STORIES.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = MARGIN + col * (cardW + gap);
    const cy = 578 + row * (cardH + 8);
    drawCard(cv, STORIES[i]!, cx, cy, cardW, cardH);
  }
  // Footer strip.
  cv.line(MARGIN, 930, W - MARGIN, 930, RULE, 3);
  drawTextCentered(cv, "ALSO: MAGNITUDE 5.5 QUAKE STRIKES TURKEY'S CORUM PROVINCE", W / 2, 942, 2, INK, true);
  drawTextCentered(cv, "GUKESH DRAWS GAME 7 AT THE WORLD CHESS CHAMPIONSHIP IN GENEVA", W / 2, 960, 2, INK, true);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const cv = new Canvas();
  drawPage(cv);
  const png = encodePNG(cv);
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
