import { chromium } from 'playwright-core';
import fs from 'node:fs';

const CANDIDATES = ['/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/chromium'];
const OUT = 'public/icons';
fs.mkdirSync(OUT, { recursive: true });

function html(size, padPct, rounded, withBorder) {
  const inset = Math.round(size * padPct);
  const emojiSize = size - inset * 2;
  const radius = rounded ? Math.round(size * 0.2) : 0;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html,body{margin:0;padding:0;background:transparent}
    .box{width:${size}px;height:${size}px;border-radius:${radius}px;overflow:hidden;
      display:flex;align-items:center;justify-content:center;
      background:radial-gradient(circle at 50% 35%, #4a3420, #1c150e 75%);
      ${withBorder ? `box-shadow: inset 0 0 0 ${Math.round(size * 0.03)}px #5a3a20, inset 0 0 0 ${Math.round(size * 0.045)}px #f2c14e;` : ''}
    }
    .emoji{font-size:${emojiSize}px;line-height:1;filter:drop-shadow(0 ${Math.round(size * 0.01)}px 0 rgba(0,0,0,.5))}
  </style></head><body><div class="box"><span class="emoji">⚔️</span></div></body></html>`;
}

const targets = [
  { name: 'icon-192.png', size: 192, pad: 0.16, rounded: true, border: true },
  { name: 'icon-512.png', size: 512, pad: 0.16, rounded: true, border: true },
  { name: 'icon-512-maskable.png', size: 512, pad: 0.26, rounded: false, border: false },
  { name: 'apple-touch-icon.png', size: 180, pad: 0.16, rounded: false, border: true },
  { name: 'icon-48.png', size: 48, pad: 0.12, rounded: false, border: false },
];

let browser;
for (const exe of CANDIDATES) {
  try {
    browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-gpu', '--force-color-profile=srgb'] });
    break;
  } catch {
    /* try next */
  }
}
if (!browser) throw new Error('No chromium found');

const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(html(t.size, t.pad, t.rounded, t.border), { waitUntil: 'load' });
  await page.waitForTimeout(120);
  const el = await page.$('.box');
  await el.screenshot({ path: `${OUT}/${t.name}`, omitBackground: true });
}
await browser.close();
console.log('icons written to', OUT, targets.map((t) => t.name).join(', '));
