// Shared Playwright setup. Serves Three.js from node_modules (the CDN may be
// unreachable from CI or sandboxes) and stubs Google Fonts.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

async function launch() {
  return chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
}

async function openGame(browser, viewport = { width: 1280, height: 800 }, opts = {}) {
  const page = await browser.newPage({ viewport, colorScheme: opts.colorScheme || 'light' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const three = fs.readFileSync(path.join(ROOT, 'node_modules/three/build/three.min.js'));
  await page.route('**/three.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
  await page.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto('file://' + path.join(ROOT, 'index.html'));
  await page.waitForFunction(() => window.__G);
  return { page, errors };
}

// Shop with the forecast helper, open the doors, and fast-forward to the ledger.
async function playDay(page) {
  await page.click('#suggest');
  if (await page.isEnabled('#placeOrder')) { await page.click('#placeOrder'); await page.click('#poDone'); }
  await page.click('#openDoors');
  for (let i = 0; i < 80; i++) {
    const phase = await page.evaluate(() => { __G.advance(10); return __G.G.phase; });
    if (phase === 'ledger') break;
  }
  return page.evaluate(() => ({
    day: __G.G.day, cash: Math.round(__G.G.cash), rating: +(__G.G.ratings.reduce((a, b) => a + b, 0) / __G.G.ratings.length / 20).toFixed(2),
    stats: __G.G.stats, ledger: document.getElementById('ledgerLines').innerText.split('\n').filter(Boolean),
  }));
}

async function nextDay(page) { await page.click('#nextDay'); }

module.exports = { launch, openGame, playDay, nextDay, OUT };
