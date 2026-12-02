# Kebun Pelangi

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/DullVentura/make-fun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/DullVentura/make-fun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening game built for the make.fun bounty
[best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200).

A complete 2D gardening game on one canvas (1280x720). Four beds x six
plots. Eight crops on different schedules (1-5 days), each with a favoured
season that grows it 1.5x. Water and soil moisture carry between days; dry
soil stalls growth and withers crops. Hoe / plant / water / harvest / shovel
/ **compost** tools — compost (3 coins) feeds one plot so it grows 2x
overnight, a real spend-now-vs-save choice. A seed bag with a shop, a harvest
basket with a market, three market orders, and a 28-day season calendar
(Spring / Summer / Autumn / Winter) on screen, under the rainbow stripe that
gives the Rainbow Garden its name. Win by earning 300 coins before Day 28
ends. Sounds are synthesised WebAudio; no assets, no network.

- **Play:** open `game/index.html` in a desktop browser (or `node serve.ts`,
  then http://localhost:8080). No network requests, no build step.
- **Controls:** mouse + keyboard — pick a tool, click a plot to hoe, plant,
  water, harvest, feed compost, or clear; end the day to grow the garden and move the season on.
- **Files:** `main.ts` hands the game in (copies `game/` and `screenshots/`,
  writes `dossier.json`); `game/src/` holds one module per job
  (`feed.js` is the compost rules); `vendor/` holds the kit's make.fun
  library unchanged.
- **Screenshots:** real renders of the game's own code (`?shot=` scenes),
  one per season: spring, summer, autumn, winter. v2 cover: all 24 plots
  planted, 6 ripe, one sunflower compost-fed under the rainbow stripe.

License: MIT.
