# Copper Pan Bistro

An original browser restaurant-management sim built on Three.js r128 (UMD build from cdnjs). There is no build step: index.html loads css/style.css and the js/ files as classic scripts.

## Layout
- `js/data.js`: ingredients, recipe scoring (`analyze`), chef tiers, suppliers, pantry and forecast, game state `G`
- `js/scene.js`: renderer, lights, room geometry, model builders
- `js/sim.js`: pathfinding, agents, placement, staff, guests, ordering, kitchen, day cycle, `tick()`
- `js/guests.js`: guest types, thought bubbles, daily random events (critic, inspection, festival, ...)
- `js/ui.js`: panels and modals (menu, recipe card, chef applicants, market and world map)
- `js/save.js`: autosave to localStorage during prep and at the nightly ledger; restore on load
- `js/main.js`: camera and pointer input, start-up, frame loop, and the `window.__G` test hook

The scripts share top-level declarations in load order, so keep that order in index.html. Functions may reference names from later files, but top-level statements may not.

## Rules
- The game must stay original: no names, characters, art or levels from existing games.
- External scripts load only from cdnjs, jsDelivr, unpkg or code.jquery.com, pinned to exact versions. Fonts load only from Google Fonts.
- The page must work at 390px phone width without sideways scrolling.

## Testing
`npm install` once, then:
- `npm run playtest`: scripted scenarios, exits 1 on failure (sub-agent: playtester)
- `npm run screens`: screenshots of every screen at three sizes in tests/out/ (sub-agent: layout-checker)
- `npm run balance -- 10`: 10-day autopilot economy table (sub-agent: economy-balancer)
