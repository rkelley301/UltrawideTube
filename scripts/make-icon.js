// Generates assets/icon.ico (16–256 px) and assets/icon.png (512 px) with no
// dependencies: a minimal 21:9 monitor with a red play button on the screen.
// Shapes are defined on a 256x256 canvas and rasterized with supersampling.
//
//   node scripts/make-icon.js

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// ---------- shapes (256x256 design space) ----------
const OY = -6; // nudge everything up so monitor + stand is vertically centred

function roundRect(x, y, w, h, r) {
  const cx = x + w / 2, cy = y + h / 2 + OY, hw = w / 2 - r, hh = h / 2 - r;
  return (px, py) => {
    const dx = Math.max(Math.abs(px - cx) - hw, 0);
    const dy = Math.max(Math.abs(py - cy) - hh, 0);
    return dx * dx + dy * dy <= r * r;
  };
}
function polygon(pts) {
  pts = pts.map(([x, y]) => [x, y + OY]);
  return (px, py) => {
    let sign = 0;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      const c = (bx - ax) * (py - ay) - (by - ay) * (px - ax);
      if (c !== 0) {
        if (sign === 0) sign = Math.sign(c);
        else if (Math.sign(c) !== sign) return false;
      }
    }
    return true;
  };
}
const lerp = (a, b, t) => {
  t = Math.min(1, Math.max(0, t));
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
};

// Screen is 226 x 97 ≈ 21:9.
const SCREEN = { x: 15, y: 69, w: 226, h: 97 };

// Top-most layer first.
const LAYERS = [
  { hit: polygon([[118, 100], [118, 135], [147, 117.5]]), color: () => [255, 255, 255] },          // play triangle
  { hit: roundRect(86, 87.5, 84, 60, 17), color: (x, y) => lerp([255, 40, 60], [214, 0, 30], (y - 87.5 - OY) / 60) }, // red button
  { hit: roundRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 4),
    color: (x, y) => lerp([38, 46, 66], [12, 14, 22], (y - SCREEN.y - OY) / SCREEN.h) },           // screen
  { hit: roundRect(8, 62, 240, 111, 12), color: () => [58, 62, 72] },                             // bezel
  { hit: polygon([[117, 172], [139, 172], [143, 196], [113, 196]]), color: () => [48, 51, 60] },   // neck
  { hit: roundRect(80, 193, 96, 11, 5.5), color: () => [58, 62, 72] },                            // base
];

function render(size) {
  const ss = size <= 48 ? 8 : 4;          // more samples at small sizes
  const n = ss * ss, scale = 256 / size;
  const buf = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, covered = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = (x + (sx + 0.5) / ss) * scale, py = (y + (sy + 0.5) / ss) * scale;
          for (const L of LAYERS) {
            if (L.hit(px, py)) {
              const c = L.color(px, py);
              r += c[0]; g += c[1]; b += c[2]; covered++;
              break;
            }
          }
        }
      }
      const i = (y * size + x) * 4;
      if (covered) {
        buf[i] = Math.round(r / covered);
        buf[i + 1] = Math.round(g / covered);
        buf[i + 2] = Math.round(b / covered);
        buf[i + 3] = Math.round((covered / n) * 255);
      }
    }
  }
  return buf;
}

// ---------- PNG encoder ----------
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(rgba, size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- ICO container (PNG-compressed entries, Vista+) ----------
function encodeIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size; e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...pngs.map(p => p.data)]);
}

const outDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(outDir, { recursive: true });

const sizes = [16, 24, 32, 48, 64, 128, 256];
const pngs = sizes.map(size => ({ size, data: encodePng(render(size), size) }));
fs.writeFileSync(path.join(outDir, 'icon.ico'), encodeIco(pngs));
fs.writeFileSync(path.join(outDir, 'icon.png'), encodePng(render(512), 512));
console.log(`Wrote assets/icon.ico (${sizes.join(', ')} px) and assets/icon.png (512 px)`);
