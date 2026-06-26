import { chromium } from 'playwright-core';

const CANDIDATES = [process.env.CHROME, '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/chromium'].filter(Boolean);
const URL = process.env.URL || 'http://localhost:4173/';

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

const steps = [];
const log = (s) => steps.push(s);

await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.waitForTimeout(1000);

// Onboarding
if (await page.locator('text=Begin your journey').count()) {
  await page.fill('input', 'Bora');
  await page.locator('text=Begin your journey').click();
  await page.waitForTimeout(800);
}
log('onboarded: ' + ((await page.locator('text=Active Quests').count()) > 0));

// Complete a habit
await page.locator('button:has-text("Weight Training")').first().click();
await page.waitForTimeout(500);
log('completed a habit (toast/energy)');

// Go to battle
await page.locator('nav >> text=Battle').click();
await page.waitForTimeout(400);
log('world shown: ' + ((await page.locator('text=Combat Power').count()) > 0));

// Start a training battle
await page.locator('button:has-text("Train")').click();
await page.waitForTimeout(800);
log('battle started: ' + ((await page.locator('text=MP').count()) > 0));
await page.screenshot({ path: '/tmp/rr-battle.png' });

// Fight: spam Attack until the battle resolves
let resolved = false;
for (let i = 0; i < 60; i++) {
  if ((await page.locator('button:has-text("Claim Rewards")').count()) || (await page.locator('button:has-text("Continue")').count())) {
    resolved = true;
    break;
  }
  const atk = page.locator('button:has-text("Attack")').first();
  if (await atk.count()) {
    await atk.click().catch(() => {});
  }
  await page.waitForTimeout(220);
}
log('battle resolved: ' + resolved);

// Finalize + close summary
const claim = page.locator('button:has-text("Claim Rewards")');
if (await claim.count()) await claim.click();
else {
  const cont = page.locator('button:has-text("Continue")').first();
  if (await cont.count()) await cont.click();
}
await page.waitForTimeout(500);
await page.screenshot({ path: '/tmp/rr-summary.png' });
const summaryContinue = page.locator('button:has-text("Continue")').first();
if (await summaryContinue.count()) await summaryContinue.click();
await page.waitForTimeout(500);
log('returned to game: ' + ((await page.locator('text=Combat Power').count()) > 0 || (await page.locator('text=Active Quests').count()) > 0));

console.log(JSON.stringify({ steps, errors }, null, 2));
await browser.close();
