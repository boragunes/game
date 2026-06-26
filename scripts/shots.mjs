import { chromium } from 'playwright-core';

const CANDIDATES = [process.env.CHROME, '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/chromium'].filter(Boolean);
const BASE = process.env.URL || 'http://localhost:4173/';

async function launch() {
  let lastErr;
  for (const executablePath of CANDIDATES) {
    try {
      return await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

const errors = [];
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto(BASE, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(800);
if (await page.locator('text=Begin your journey').count()) {
  await page.fill('input', 'Bora');
  await page.locator('text=Begin your journey').click();
  await page.waitForTimeout(700);
}

// give some gold by completing several habits (quick energy/gold)
for (const name of ['Weight Training', 'Stretch', 'Progressive Overload', 'Sleep 8h']) {
  const b = page.locator(`button:has-text("${name}")`).first();
  if (await b.count()) {
    await b.click().catch(() => {});
    await page.waitForTimeout(120);
  }
}

const shots = [
  ['home', BASE],
  ['shop', BASE + 'shop'],
  ['rewards', BASE + 'rewards'],
  ['hero', BASE + 'hero'],
  ['category', BASE + 'category/academics'],
  ['skills', BASE + 'skills/academics'],
  ['quests', BASE + 'quests'],
  ['stats', BASE + 'stats'],
  ['settings', BASE + 'settings'],
];

for (const [name, url] of shots) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `/tmp/rr-${name}.png`, fullPage: true });
}

console.log(JSON.stringify({ errors }, null, 2));
await browser.close();
