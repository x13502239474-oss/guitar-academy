import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = process.cwd();

// --- 1. Pure Node PNG Icon Generator (Luthier Soundhole & 6 Strings Emblem) ---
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

function renderIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.36;
  const rosetteR = size * 0.255;
  const holeR = size * 0.205;
  const stringXs = [-0.09, -0.054, -0.018, 0.018, 0.054, 0.09].map((o) => cx + o * size);
  const stringWidths = [0.0082, 0.007, 0.0058, 0.0048, 0.0038, 0.003].map((w) => Math.max(1.1, w * size));

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);

      // Rich dark espresso background gradient
      const t = (x + y) / (size * 2);
      let r = 42 - t * 22;
      let g = 33 - t * 17;
      let b = 27 - t * 13;

      // Subtle warm spruce halo
      if (dist < outerR) {
        const k = 1 - dist / outerR;
        r += k * 42;
        g += k * 27;
        b += k * 12;
      }

      // Outer wooden rosette ring
      if (Math.abs(dist - rosetteR) < size * 0.013) {
        r = 216;
        g = 166;
        b = 104;
      } else if (Math.abs(dist - (rosetteR + size * 0.025)) < size * 0.005) {
        r = 186;
        g = 132;
        b = 74;
      }

      // Deep dark soundhole
      if (dist < holeR) {
        const edge = Math.max(0, 1 - (holeR - dist) / (size * 0.02));
        r = 16 + edge * 14;
        g = 12 + edge * 10;
        b = 10 + edge * 8;
      }

      // 6 metallic bronze/silver strings across the center
      if (y > size * 0.13 && y < size * 0.87) {
        for (let s = 0; s < 6; s++) {
          const sx = Math.abs(x - stringXs[s]);
          if (sx < stringWidths[s]) {
            const blend = 1 - sx / stringWidths[s];
            const sr = s < 4 ? 232 : 246;
            const sg = s < 4 ? 194 : 236;
            const sb = s < 4 ? 138 : 220;
            r = r * (1 - blend) + sr * blend;
            g = g * (1 - blend) + sg * blend;
            b = b * (1 - blend) + sb * blend;
          }
        }
      }

      const p = rowStart + 1 + x * 4;
      raw[p] = Math.max(0, Math.min(255, Math.round(r)));
      raw[p + 1] = Math.max(0, Math.min(255, Math.round(g)));
      raw[p + 2] = Math.max(0, Math.min(255, Math.round(b)));
      raw[p + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', compressed), pngChunk('IEND', Buffer.alloc(0))]);
}

const iconsDir = path.join(root, 'public', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });
fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), renderIconPng(192));
fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), renderIconPng(512));
fs.writeFileSync(path.join(iconsDir, 'apple-touch-icon.png'), renderIconPng(180));
console.log('Generated PNG PWA icons in public/icons/');

// --- 2. Bundle FluidR3_GM Open-Licensed Guitar Samples (MIT / CC-BY-3.0) ---
const ANCHORS = [
  { midi: 40, note: 'E2' },
  { midi: 44, note: 'Ab2' },
  { midi: 48, note: 'C3' },
  { midi: 52, note: 'E3' },
  { midi: 56, note: 'Ab3' },
  { midi: 60, note: 'C4' },
  { midi: 64, note: 'E4' },
  { midi: 68, note: 'Ab4' },
  { midi: 72, note: 'C5' },
  { midi: 76, note: 'E5' },
  { midi: 80, note: 'Ab5' },
];

const SOURCES = [
  { mode: 'acoustic', bank: 'acoustic_guitar_steel-mp3' },
  { mode: 'electric', bank: 'electric_guitar_clean-mp3' },
];

async function downloadSamples() {
  let okCount = 0;
  for (const src of SOURCES) {
    const outDir = path.join(root, 'public', 'samples', src.mode);
    fs.mkdirSync(outDir, { recursive: true });

    for (const item of ANCHORS) {
      const target = path.join(outDir, `${item.midi}.mp3`);
      if (fs.existsSync(target) && fs.statSync(target).size > 2000) {
        okCount++;
        continue;
      }
      const urls = [
        `https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM/${src.bank}/${item.note}.mp3`,
        `https://gleitz.github.io/midi-js-soundfonts/FluidR3_GM/${src.bank}/${item.note}.mp3`,
      ];
      let saved = false;
      for (const url of urls) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8000);
          const resp = await fetch(url, { signal: controller.signal });
          clearTimeout(timer);
          if (resp.ok) {
            const buf = Buffer.from(await resp.arrayBuffer());
            if (buf.length > 2000) {
              fs.writeFileSync(target, buf);
              okCount++;
              saved = true;
              break;
            }
          }
        } catch {
          // Try next mirror
        }
      }
      if (!saved) {
        console.warn(`Could not fetch ${src.mode}/${item.midi} (${item.note})`);
      }
    }
  }

  const licensePath = path.join(root, 'public', 'samples', 'LICENSE.txt');
  fs.writeFileSync(
    licensePath,
    [
      'Guitar Audio Samples Attribution',
      'Source: FluidR3_GM SoundFont (acoustic_guitar_steel & electric_guitar_clean)',
      'Distributed via gleitz/midi-js-soundfonts under MIT / CC-BY-3.0 license.',
      'Original SoundFont by Frank Wen (FluidR3_GM, MIT License).',
    ].join('\n')
  );
  console.log(`Bundled ${okCount}/${ANCHORS.length * SOURCES.length} guitar audio samples locally.`);
}

await downloadSamples();
