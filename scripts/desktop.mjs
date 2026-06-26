import { chromium } from 'playwright-core';

const CANDIDATES = ['/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/chromium'];
const BASE = process.env.URL || 'http://localhost:4173/';

let browser;
for (const exe of CANDIDATES) {
  try {
    browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-gpu'] });
    break;
  } catch {
    /* next */
  }
}
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
for (let i = 0; i < 20; i++) {
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 3000 });
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}
await page.waitForTimeout(700);
if (await page.locator('text=Begin your journey').count()) {
  await page.fill('input', 'Bora');
  await page.locator('text=Begin your journey').click();
  await page.waitForTimeout(900);
}
await page.screenshot({ path: '/tmp/rr-desktop.png' });
console.log('captured /tmp/rr-desktop.png');
await browser.close();
