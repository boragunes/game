import { chromium } from 'playwright-core';

const CANDIDATES = ['/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/chromium'];
const URL = (process.env.URL || 'http://localhost:4173/') + 'devlab';

let browser;
for (const exe of CANDIDATES) {
  try {
    browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-gpu'] });
    break;
  } catch {
    /* next */
  }
}
const page = await browser.newPage({ viewport: { width: 800, height: 1000 } });
let ok = false;
for (let i = 0; i < 20; i++) {
  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 3000 });
    ok = true;
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}
await page.waitForTimeout(800);
await page.screenshot({ path: '/tmp/rr-lab.png', fullPage: true });
console.log(ok ? 'captured /tmp/rr-lab.png' : 'failed to connect');
await browser.close();
