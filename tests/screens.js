// Screenshots every screen at phone, tablet and desktop sizes into tests/out/.
// Usage: node tests/screens.js [screen ...]   screens: game market-suppliers market-nearby market-pantry chefs recipe ledger
const path = require('path');
const { launch, openGame, playDay, OUT } = require('./harness');

const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 820, height: 1180 }, desktop: { width: 1280, height: 800 } };
const SCREENS = {
  'game': async p => { await p.click('#closeMkt'); },
  'market-suppliers': async () => {},
  'market-nearby': async p => { await p.click('[data-view=europe]'); },
  'market-pantry': async p => { await p.click('[data-mt=pantry]'); },
  'chefs': async p => { await p.click('#closeMkt'); if (await p.isVisible('#manageToggle')) await p.click('#manageToggle'); await p.click('#hireC'); },
  'recipe': async p => { await p.click('#closeMkt'); if (await p.isVisible('#manageToggle')) await p.click('#manageToggle'); await p.click('[data-tab=menu]'); await p.click('#newDish'); await p.click('[data-ing=chicken]'); await p.click('[data-ing=lemon]'); },
  'ledger': async p => { await playDay(p); },
};

(async () => {
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(SCREENS);
  const browser = await launch();
  const files = [], allErrors = [];
  for (const [size, vp] of Object.entries(SIZES)) for (const name of want) {
    const { page, errors } = await openGame(browser, vp);
    await SCREENS[name](page);
    await page.waitForTimeout(250);
    const file = path.join(OUT, `${name}-${size}.png`);
    await page.screenshot({ path: file });
    files.push(file); allErrors.push(...errors.map(e => `${name}-${size}: ${e}`));
    await page.close();
  }
  console.log(JSON.stringify({ files, errors: allErrors }, null, 2));
  await browser.close();
})();
