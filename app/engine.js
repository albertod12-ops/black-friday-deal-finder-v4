// DealSummit v3 — scoring, filtering and cross-store compare logic.
// A deal's score is half its discount share and half its verdict weight:
// LOWEST EVER counts 100, STRONG 75, ROUTINE 45. The board's Top 12
// ranks by sale price, highest first (v4-top12price, user order 28 Nov
// 2026 — the Top 12 used to rank by score; the order changed, the scores
// did not); the full list below it ranks by score, ties broken by the
// bigger dollar saving, then the bigger discount.
import { DEALS, COMPARE_IDS } from "./catalog.js";

export const VERDICT_WEIGHT = { "LOWEST EVER": 100, STRONG: 75, ROUTINE: 45 };

export function discountPct(d) {
  return Math.round(((d.was - d.sale) / d.was) * 1000) / 10;
}

export function dollarsSaved(d) {
  return Math.round((d.was - d.sale) * 100) / 100;
}

// Price-trap overlay: the real saving is the sale against the street price
// the store charged just before the sale, not against the list "was".
// Scores and verdicts are untouched — a trap is a flag, not a re-grade.
export function realSaved(d) {
  return d.trap ? Math.round((d.trap.street - d.sale) * 100) / 100 : dollarsSaved(d);
}

export function trapPadding(d) {
  return d.trap ? Math.round((dollarsSaved(d) - realSaved(d)) * 100) / 100 : 0;
}

export function traps() {
  return DEALS.filter((d) => d.trap);
}

// Spotlight: the real discount is the sale against the street price the
// item actually sold at just before Black Friday — the same standard as
// a trap, but the cut holds up. Scores and verdicts are untouched.
export function realDiscountPct(d) {
  if (!d.spotlight) return discountPct(d);
  return Math.round(((d.spotlight.street - d.sale) / d.spotlight.street) * 1000) / 10;
}

export function realSavedSpot(d) {
  return d.spotlight ? Math.round((d.spotlight.street - d.sale) * 100) / 100 : dollarsSaved(d);
}

export function spotlightDeals() {
  return DEALS.filter((d) => d.spotlight).sort((a, b) => realDiscountPct(b) - realDiscountPct(a));
}

export function totalSpotSave() {
  return spotlightDeals().reduce((s, d) => s + realSavedSpot(d), 0);
}

export function dealScore(d) {
  const w = VERDICT_WEIGHT[d.verdict] ?? 45;
  return Math.round(discountPct(d) * 0.5 + w * 0.5);
}

export function money(n) {
  const s = n.toFixed(2);
  return "$" + (s.endsWith(".00") ? s.slice(0, -3) : s);
}

export function byScore(a, b) {
  const s = dealScore(b) - dealScore(a);
  if (s !== 0) return s;
  const d = dollarsSaved(b) - dollarsSaved(a);
  if (d !== 0) return d;
  return discountPct(b) - discountPct(a);
}

export function byBiggestPct(a, b) {
  return discountPct(b) - discountPct(a);
}

export function byBiggestSave(a, b) {
  return dollarsSaved(b) - dollarsSaved(a);
}

export function byLowestPrice(a, b) {
  return a.sale - b.sale;
}

// Highest sale price first — the board's Top 12 order. Ties broken by
// the bigger deal score, then the bigger discount, so the cut at the 12th
// row is deterministic: at $1,500, zfold8 (score 61) beats
// de-xps14-core7 (score 54).
export function byHighestPrice(a, b) {
  const p = b.sale - a.sale;
  if (p !== 0) return p;
  const s = dealScore(b) - dealScore(a);
  if (s !== 0) return s;
  return discountPct(b) - discountPct(a);
}

// title = the phrase the board title uses for this order ("Top 12 deals
// — highest price first"); order = the phrase the board note uses
// ("Top 12 ordered by sale price, highest first").
export const SORTS = {
  highest: { label: "Highest price", title: "highest price first", order: "sale price, highest first", fn: byHighestPrice },
  score: { label: "Top score", title: "by score", order: "deal score", fn: byScore },
  pct: { label: "Biggest % off", title: "biggest % off first", order: "biggest % off", fn: byBiggestPct },
  save: { label: "Biggest $ saving", title: "biggest $ saving first", order: "biggest $ saving", fn: byBiggestSave },
  price: { label: "Lowest price", title: "lowest price first", order: "lowest price", fn: byLowestPrice },
};

// Filters: { q, cat, store, minPct, sort, trapsOnly }. Every filter narrows
// the same list the board renders, so the board visibly follows the controls.
// filterDeals is the filter half without sorting: the board needs the
// filtered set twice — the Top 12 ordered by the sort dropdown, and the
// full list ranked by deal score — so the two orders are computed
// separately instead of sharing one sorted list.
export function filterDeals(f) {
  const q = (f.q || "").trim().toLowerCase();
  return DEALS.filter((d) => {
    if (f.cat && d.cat !== f.cat) return false;
    if (f.store && d.store !== f.store) return false;
    if (f.minPct && discountPct(d) < f.minPct) return false;
    if (f.trapsOnly && !d.trap) return false;
    if (q && !(d.name + " " + d.cat + " " + d.store).toLowerCase().includes(q))
      return false;
    return true;
  });
}

export function applyFilters(f) {
  const sort = SORTS[f.sort] || SORTS.highest;
  return [...filterDeals(f)].sort(sort.fn);
}

export function topBoard(n) {
  return [...DEALS].sort(byScore).slice(0, n);
}

// The board's Top 12: the priciest deals first. Scores, verdicts and
// prices are untouched — only the order changes.
export function topBoardByPrice(n) {
  return [...DEALS].sort(byHighestPrice).slice(0, n);
}

export function countVerdict(v) {
  return DEALS.filter((d) => d.verdict === v).length;
}

export function deepestCut() {
  return Math.max(...DEALS.map((d) => discountPct(d)));
}

export function totalTopSave(n) {
  return topBoard(n).reduce((t, d) => t + dollarsSaved(d), 0);
}

// Store search links: the store's own search for the product name.
const SEARCH_BASE = {
  Amazon: "https://www.amazon.com/s?k=",
  "Best Buy": "https://www.bestbuy.com/site/searchpage.jsp?st=",
  Walmart: "https://www.walmart.com/search?q=",
  Target: "https://www.target.com/s?searchTerm=",
  Newegg: "https://www.newegg.com/p/pl?d=",
  Costco: "https://www.costco.com/CatalogSearch?dept=All&keyword=",
  "Kohl's": "https://www.kohls.com/search.jsp?search=",
  "Macy's": "https://www.macys.com/shop/featured?searchTerm=",
  "Home Depot": "https://www.homedepot.com/s/",
  "Lowe's": "https://www.lowes.com/search?searchTerm=",
  "B&H": "https://www.bhphotovideo.com/c/search?q=",
  Dell: "https://www.dell.com/en-us/search/",
  Lenovo: "https://www.lenovo.com/us/en/search?query=",
  Samsung: "https://www.samsung.com/us/search/?search=",
};

// Maker stores: their search-URL format was not verified, so the CTA links
// to the store home page instead of a guessed search URL (a guessed URL
// risks a 404). Retail stores above link to the store's own search.
const HOME_BASE = {
  eufy: "https://us.eufy.com/",
  Roborock: "https://us.roborock.com/",
  XREAL: "https://www.xreal.com/",
  Insta360: "https://store.insta360.com/",
  Dreame: "https://us.dreametech.com/",
  ECOVACS: "https://www.ecovacs.com/us/",
  iRobot: "https://www.irobot.com/",
  VITURE: "https://www.viture.com/",
  GoPro: "https://gopro.com/",
};

export function storeLink(store, name) {
  if (HOME_BASE[store]) return HOME_BASE[store];
  return (SEARCH_BASE[store] || "https://www.amazon.com/s?k=") + encodeURIComponent(name);
}

// One compare row per product: the deal itself plus every rival price,
// cheapest first, with the winning store flagged.
export function compareRows() {
  return COMPARE_IDS.map((id) => {
    const d = DEALS.find((x) => x.id === id);
    const cells = [{ store: d.store, price: d.sale, main: true }];
    for (const [store, price] of d.rivals || []) cells.push({ store, price, main: false });
    cells.sort((a, b) => a.price - b.price);
    const best = cells[0].price;
    return { deal: d, cells: cells.map((c) => ({ ...c, cheapest: c.price === best })) };
  });
}

export function findDeal(id) {
  return DEALS.find((d) => d.id === id);
}
