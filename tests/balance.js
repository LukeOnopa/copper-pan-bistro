// Plays N days on autopilot (forecast shopping, no building) and prints a per-day economy table.
// Usage: node tests/balance.js [days=10]
const { launch, openGame, playDay, nextDay } = require('./harness');

(async () => {
  const days = +process.argv[2] || 10;
  const browser = await launch();
  const { page, errors } = await openGame(browser);
  const rows = [];
  for (let d = 1; d <= days; d++) {
    const r = await playDay(page);
    const s = r.stats;
    rows.push({ day: r.day, cash: r.cash, rating: r.rating, rep: Math.round(await page.evaluate(() => __G.G.rep)), covers: s.covers, walkouts: s.walkouts, turned: s.turned,
      soldOut: s.soldOut, revenue: Math.round(s.revenue), tips: Math.round(s.tips), ingredients: Math.round(s.food),
      spoiledUnits: +((r.ledger.find(l => l.startsWith('Spoiled')) || '').match(/\((\d+) units\)/) || [0, 0])[1] });
    if (d < days) await nextDay(page);
  }
  console.table(rows);
  console.log(JSON.stringify({ rows, errors }));
  await browser.close();
})();
