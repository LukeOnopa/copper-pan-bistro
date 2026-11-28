// Scripted scenarios. Prints a JSON report; exits 1 if any check fails or the page logs errors.
const { launch, openGame, playDay, nextDay } = require('./harness');

(async () => {
  const browser = await launch();
  const { page, errors } = await openGame(browser);
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

  check('opens in prep with the market showing', await page.isVisible('#market') && await page.evaluate(() => __G.G.phase === 'prep'));

  // Order guide: pick a non-delivery-day supplier (Breton delivers Tue/Fri; day 1 is Monday) and send
  await page.click('[data-pick=salmon][data-m=breton]').catch(() => {});
  await page.click('[data-pick=chicken][data-m=depot]');
  const ordered = await page.evaluate(() => __G.order && Object.keys(__G.order).length);
  await page.click('#placeOrder');
  const slips = await page.locator('#poSlips .slip').count();
  check('order guide sends one purchase order per supplier', slips >= 1 && slips === ordered, `slips=${slips} ordered=${ordered}`);
  check('same-day delivery reached the pantry', await page.evaluate(() => __G.stock.chicken.qty > 0));
  await page.click('#poDone');

  // Recipe card
  await page.click('#closeMkt');
  await page.click('[data-tab=menu]');
  await page.click('#newDish');
  for (const id of ['salmon', 'rice', 'lemon']) await page.click(`[data-ing=${id}]`);
  await page.fill('#dishName', 'Test Salmon Bowl');
  await page.click('#addDish');
  check('custom dish added to menu', await page.evaluate(() => __G.DISHES.some(d => d.name === 'Test Salmon Bowl')));

  // Chef hiring
  await page.click('[data-tab=staff]');
  await page.click('#hireC');
  const before = await page.evaluate(() => __G.chefs.length);
  await page.click('[data-hire="0"]');
  await page.click('#closeHire');
  check('hired a line cook', await page.evaluate(n => __G.chefs.length === n + 1, before));

  // Full day
  await page.click('#mktBtn');
  const day1 = await playDay(page);
  check('day 1 reached the ledger', await page.isVisible('#modal'), day1.ledger.join(' | '));
  check('guests were served', day1.stats.covers > 0, `covers=${day1.stats.covers}`);
  await nextDay(page);
  check('day 2 opens in prep', await page.evaluate(() => __G.G.phase === 'prep' && __G.G.day === 2));
  check('guests have types and left comments', day1.stats.comments && day1.stats.comments.length > 0, `comments=${(day1.stats.comments || []).length}`);

  // Save & continue: reload and confirm the day, cash and room come back
  const saved = await page.evaluate(() => (__G.saveGame(), { day: __G.G.day, cash: Math.round(__G.G.cash), tables: __G.tables.length, dishes: __G.DISHES.length, chefs: __G.chefs.length }));
  await page.reload(); await page.waitForFunction(() => window.__G);
  const restored = await page.evaluate(() => ({ day: __G.G.day, cash: Math.round(__G.G.cash), tables: __G.tables.length, dishes: __G.DISHES.length, chefs: __G.chefs.length }));
  check('save & continue restores the game after a reload', JSON.stringify(saved) === JSON.stringify(restored), `${JSON.stringify(saved)} -> ${JSON.stringify(restored)}`);

  // Critic: spawn one and fast-forward until they leave
  await page.click('#suggest'); if (await page.isEnabled('#placeOrder')) { await page.click('#placeOrder'); await page.click('#poDone'); }
  await page.click('#openDoors');
  const crit = await page.evaluate(() => { __G.G.event = { title: 'Critic in town', critic: true }; __G.spawn(__G.CRITIC); for (let i = 0; i < 12; i++) __G.advance(10); return __G.G.event.result || ''; });
  check('food critic visits and leaves a review', /review|walked out/.test(crit), crit);

  const report = { ok: checks.every(c => c.ok) && errors.length === 0, checks, day1, errors };
  console.log(JSON.stringify(report, null, 2));
  await browser.close();
  process.exit(report.ok ? 0 : 1);
})();
