// Generates public/og-image.png — the 1280×640 social-share preview image.
//
// Run with: npm run gen:og
//
// The image is composed as a single SVG (eclipse ring + wordmark + headline) and rasterized to PNG by `sharp`. Re-run any
// time the brand or tagline changes.

import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outPath = resolve(here, '..', 'public', 'og-image.png');

const W = 1280;
const H = 640;

const FONT = "Space Grotesk, Segoe UI Variable Display, Segoe UI, system-ui, sans-serif";
const BODY = "Inter, Segoe UI Variable, Segoe UI, system-ui, sans-serif";

// Eclipse look: near-black violet ground with the icon's eclipse ring on the right.
const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="ring" x1="0.15" y1="0.1" x2="0.85" y2="0.95">
      <stop offset="0" stop-color="#00f2ff"/>
      <stop offset="0.38" stop-color="#4cd129"/>
      <stop offset="0.7" stop-color="#9d7bff"/>
      <stop offset="1" stop-color="#b57bff"/>
    </linearGradient>
    <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="26"/>
    </filter>
  </defs>

  <rect width="${W}" height="${H}" fill="#0b0a12"/>

  <g transform="translate(1010, 320)">
    <circle r="250" fill="none" stroke="url(#ring)" stroke-width="56" opacity="0.55" filter="url(#glow)"/>
    <circle r="250" fill="none" stroke="url(#ring)" stroke-width="8"/>
    <circle r="245" fill="#050506"/>
  </g>

  <text x="80" y="130" font-family="${FONT}" font-size="34" font-weight="600" fill="#ece9f6">AuraShell</text>

  <text x="80" y="270" font-family="${FONT}" font-size="70" font-weight="700" fill="#ffffff" letter-spacing="-2">Theme your whole</text>
  <text x="80" y="350" font-family="${FONT}" font-size="70" font-weight="700" fill="#ffffff" letter-spacing="-2">desktop, not just</text>
  <text x="80" y="430" font-family="${FONT}" font-size="70" font-weight="700" fill="#ffffff" letter-spacing="-2">the wallpaper.</text>

  <text x="80" y="510" font-family="${BODY}" font-size="26" fill="#b9b3cc">Theme packs for Windows 11. In development.</text>
</svg>`;

await mkdir(dirname(outPath), { recursive: true });
await sharp(Buffer.from(svg))
  .png({ compressionLevel: 9, palette: false })
  .toFile(outPath);

console.log(`[gen:og] ${outPath}`);
console.log(`         ${W}×${H} PNG`);
