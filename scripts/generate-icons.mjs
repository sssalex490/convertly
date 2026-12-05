// Generates the PWA icons without any image library: a tiny software rasterizer + PNG encoder.
// Usage: node scripts/generate-icons.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const BLUE = [0, 113, 227];

// Glyph geometry in a 32×32 box: two opposing arrows (convert).
const SEGMENTS = [
  [9, 12.5, 21.5, 12.5],
  [21.5, 12.5, 18, 9],
  [21.5, 12.5, 18, 16],
  [23, 19.5, 10.5, 19.5],
  [10.5, 19.5, 14, 16],
  [10.5, 19.5, 14, 23],
];
const STROKE = 2;

function distToSegment(px, py, [x1, y1, x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function insideRoundedRect(x, y, w, h, r) {
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = Math.min(Math.max(y, r), h - r);
  return Math.hypot(x - cx, y - cy) <= r;
}

/** Renders one icon. `maskable` = full-bleed square with the glyph inside the safe zone. */
function render(size, { maskable = false, glyphScale = 1 } = {}) {
  const px = Buffer.alloc(size * size * 4);
  const SS = 4; // supersampling
  const unit = size / 32;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let bg = 0;
      let fg = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const ux = (x + (sx + 0.5) / SS) / unit; // 0..32
          const uy = (y + (sy + 0.5) / SS) / unit;
          if (maskable || insideRoundedRect(ux, uy, 32, 32, 7.5)) bg += 1;
          // map into glyph space (scaled about the centre)
          const gx = (ux - 16) / glyphScale + 16;
          const gy = (uy - 16) / glyphScale + 16;
          if (SEGMENTS.some((s) => distToSegment(gx, gy, s) <= STROKE / 2)) fg += 1;
        }
      }
      const n = SS * SS;
      const a = bg / n;
      const f = Math.min(fg / n, a);
      const i = (y * size + x) * 4;
      px[i] = Math.round(BLUE[0] * (1 - f) + 255 * f);
      px[i + 1] = Math.round(BLUE[1] * (1 - f) + 255 * f);
      px[i + 2] = Math.round(BLUE[2] * (1 - f) + 255 * f);
      px[i + 3] = Math.round(a * 255);
    }
  }
  return encodePng(size, size, px);
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y += 1) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** ICO container holding a single PNG image (supported by all modern browsers). */
function ico(png, size) {
  const header = Buffer.from([0, 0, 1, 0, 1, 0]);
  const entry = Buffer.alloc(16);
  entry[0] = size;
  entry[1] = size;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, png]);
}

mkdirSync(join(root, "icons"), { recursive: true });
const out = (name, buf) => {
  writeFileSync(join(root, name), buf);
  console.log("wrote", name, buf.length, "bytes");
};
out("icons/icon-192.png", render(192));
out("icons/icon-512.png", render(512));
out("icons/apple-touch-icon.png", render(180, { maskable: true, glyphScale: 0.8 }));
out("icons/maskable-512.png", render(512, { maskable: true, glyphScale: 0.62 }));
out("favicon.ico", ico(render(32), 32));
