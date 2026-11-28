[![make.fun](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/albertod12-ops/black-friday-deal-finder-v4/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/albertod12-ops/black-friday-deal-finder-v4/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

# DealSummit v4 — Black Friday 2026 deal finder

105 verified Black Friday deals from Amazon, Best Buy, Walmart and Target, ranked by deal score on a Top 12 board, with a 10-product cross-store compare table, working search and filters (category, store, discount, sort), and a detail page per deal with its price evidence, verdict and store link. 43 deals are lowest-ever prices and the deepest cut is 70% off.

Every price was checked 28 Nov 2026 at the named store or in a deals source naming the store (9to5Toys, 9to5Mac, 9to5Google, densky, beebulletin, svrdeals, Inc., thurrott, ProductBible, PopSci, topsave, HM Journal, buyvia, TradingView, The Oregonian, CNN Underscored, techbargains, Gizmodo, Slickdeals).

Static site under `app/` (no build step, no network): open `app/index.html` via any static server. `main.ts` (Node 22, stdlib only) copies `app/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
