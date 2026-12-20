import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(__dirname, '../src/icons');

// Minimal pure-Node PNG encoder (RGBA) + clean Wikipedia-inspired monochrome serif "B" icon
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdRoundedRect(px, py, cx, cy, hx, hy, r) {
  const qx = Math.abs(px - cx) - (hx - r);
  const qy = Math.abs(py - cy) - (hy - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Check if normalized (u, v) in [0, 1] is inside a crisp Wikipedia-style serif "B" glyph
function isInsideSerifB(u, v) {
  // Main vertical stem
  if (u >= 0.29 && u <= 0.415 && v >= 0.215 && v <= 0.785) return true;
  // Top & bottom left serifs
  if (u >= 0.235 && u <= 0.56 && v >= 0.205 && v <= 0.268) return true;
  if (u >= 0.235 && u <= 0.58 && v >= 0.732 && v <= 0.795) return true;
  // Middle crossbar
  if (u >= 0.38 && u <= 0.57 && v >= 0.462 && v <= 0.525) return true;

  // Upper bowl (outer ring minus inner counter)
  if (u >= 0.41 && v >= 0.205 && v <= 0.525) {
    const cx = 0.535;
    const cy = 0.365;
    const rx = 0.195;
    const ry = 0.16;
    const outer = ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
    const inner = ((u - (cx - 0.025)) / (rx - 0.1)) ** 2 + ((v - cy) / (ry - 0.068)) ** 2;
    if (outer <= 1 && inner >= 1) return true;
  }

  // Lower bowl (slightly wider, classic serif B proportion)
  if (u >= 0.41 && v >= 0.465 && v <= 0.795) {
    const cx = 0.545;
    const cy = 0.63;
    const rx = 0.22;
    const ry = 0.165;
    const outer = ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
    const inner = ((u - (cx - 0.028)) / (rx - 0.108)) ** 2 + ((v - cy) / (ry - 0.07)) ** 2;
    if (outer <= 1 && inner >= 1) return true;
  }

  return false;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const pad = size * 0.05;
  const radius = size * 0.2;
  const borderWidth = Math.max(1, size * 0.055);
  const samples = 4;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;

          const d = sdRoundedRect(px, py, half, half, half - pad, half - pad, radius);
          if (d <= 0) {
            const u = px / size;
            const v = py / size;

            let cr = 248, cg = 249, cb = 250, ca = 255; // #f8f9fa Wikipedia surface
            if (d >= -borderWidth) {
              cr = 162; cg = 169; cb = 177; // #a2a9b1 border
            } else if (isInsideSerifB(u, v)) {
              cr = 32; cg = 33; cb = 34; // #202122 ink
            } else if (v >= 0.855 && v <= 0.895 && u >= 0.24 && u <= 0.76) {
              cr = 51; cg = 102; cb = 204; // #3366cc Wikipedia blue rule
            }

            rAcc += cr;
            gAcc += cg;
            bAcc += cb;
            aAcc += ca;
          }
        }
      }

      const n = samples * samples;
      const a = Math.round(aAcc / n);
      if (a > 0) {
        const covered = aAcc / 255;
        const idx = (y * size + x) * 4;
        rgba[idx] = Math.round(rAcc / covered);
        rgba[idx + 1] = Math.round(gAcc / covered);
        rgba[idx + 2] = Math.round(bAcc / covered);
        rgba[idx + 3] = a;
      }
    }
  }

  return encodePng(size, size, rgba);
}

const svgSource = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect x="6.4" y="6.4" width="115.2" height="115.2" rx="25.6" fill="#f8f9fa" stroke="#a2a9b1" stroke-width="7"/>
  <text x="64" y="96" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="86" font-weight="700" fill="#202122">B</text>
  <rect x="31" y="109" width="66" height="5" rx="2" fill="#3366cc"/>
</svg>
`;

fs.mkdirSync(iconsDir, { recursive: true });
fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svgSource, 'utf8');

for (const size of [16, 48, 128]) {
  const png = renderIcon(size);
  fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), png);
}

console.log('Generated Boring Wiki icons in src/icons/ (icon.svg, icon16.png, icon48.png, icon128.png)');
