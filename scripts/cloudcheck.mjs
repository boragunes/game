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
const errors = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

for (let i = 0; i < 20; i++) {
  try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 3000 });
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}
await page.waitForTimeout(1200);
const signIn = (await page.locator('text=Send magic link').count()) > 0;
const onboarding = (await page.locator('text=Begin your journey').count()) > 0;
await page.screenshot({ path: '/tmp/rr-signin.png' });
console.log(JSON.stringify({ signInScreen: signIn, onboardingScreen: onboarding, errors }, null, 2));
await browser.close();
