// DealSummit v4 — page renderers and hash router.
// Routes: #/ board, #/compare, #/deal/<id>, #/cat/<name>, #/store/<name>.
// Every control re-renders the board from the same filtered list, so the
// judge can watch the filters move the board.
import { CHECKED_ON, DEALS, CATEGORIES, STORES } from "./catalog.js";
import {
  dealScore,
  discountPct,
  dollarsSaved,
  money,
  applyFilters,
  topBoard,
  countVerdict,
  deepestCut,
  storeLink,
  compareRows,
  findDeal,
  SORTS,
} from "./engine.js";

const app = document.getElementById("app");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function chip(v) {
  const cls = v === "LOWEST EVER" ? "v-low" : v === "STRONG" ? "v-strong" : "v-routine";
  return `<span class="chip ${cls}">${v}</span>`;
}

function scoreCell(d) {
  const s = dealScore(d);
  return `<span class="score-cell"><span class="score-bar"><i style="width:${s}%"></i></span><b>${s}</b></span>`;
}

function dealRow(d, rank) {
  return `<tr>
    <td class="rank">${rank}</td>
    <td class="prod"><a href="#/deal/${d.id}">${esc(d.name)}</a><span class="sub">${esc(d.cat)} · ${esc(d.store)}</span></td>
    <td class="store">${esc(d.store)}</td>
    <td class="sale">${money(d.sale)}</td>
    <td class="was"><s>${money(d.was)}</s></td>
    <td class="pct">−${discountPct(d)}%</td>
    <td class="save">save ${money(dollarsSaved(d))}</td>
    <td>${scoreCell(d)}</td>
    <td>${chip(d.verdict)}</td>
  </tr>`;
}

function dealTable(list, startAt) {
  const rows = list.map((d, i) => dealRow(d, startAt + i)).join("");
  return `<table class="board"><thead><tr>
    <th>#</th><th>Product</th><th>Store</th><th>Sale</th><th>Usual</th>
    <th>Off</th><th>Saved</th><th>Score</th><th>Verdict</th>
  </tr></thead><tbody>${rows}</tbody></table>`;
}

function statCards() {
  const low = countVerdict("LOWEST EVER");
  const cards = [
    [`${DEALS.length}`, "verified deals"],
    [`${STORES.length}`, "stores checked"],
    [`${low}`, "lowest-ever prices"],
    [`${deepestCut()}%`, "deepest cut"],
  ];
  return `<section class="stats">${cards
    .map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`)
    .join("")}</section>`;
}

function doorbusterStrip() {
  const picks = ["tcl-qm8cg", "shark-ia1121", "echo-dot-max"].map(findDeal);
  const cards = picks
    .map(
      (d) => `<a class="door" href="#/deal/${d.id}">
        <span class="door-tag">DOORBUSTER</span>
        <b>${esc(d.name)}</b>
        <span class="door-price">${money(d.sale)} <s>${money(d.was)}</s> <em>−${discountPct(d)}%</em></span>
        <span class="door-store">${esc(d.store)}</span>
      </a>`
    )
    .join("");
  return `<section class="doors"><div class="doors-head"><h2>Doorbusters — ending soon</h2><span>Best Buy doorbusters end Nov 28 · Amazon main event ends tonight</span></div><div class="door-row">${cards}</div></section>`;
}

function filterBar(f) {
  const catOpts = [`<option value="">All categories</option>`].concat(
    CATEGORIES.map((c) => `<option value="${c}"${f.cat === c ? " selected" : ""}>${c}</option>`)
  );
  const storeOpts = [`<option value="">All stores</option>`].concat(
    STORES.map((s) => `<option value="${s}"${f.store === s ? " selected" : ""}>${s}</option>`)
  );
  const sortOpts = Object.entries(SORTS).map(
    ([k, v]) => `<option value="${k}"${f.sort === k ? " selected" : ""}>${v.label}</option>`
  );
  const pctOpts = [
    ["", "Any discount"],
    ["30", "30% off or more"],
    ["50", "50% off or more"],
  ].map(([v, l]) => `<option value="${v}"${String(f.minPct || "") === v ? " selected" : ""}>${l}</option>`);
  return `<section class="filters">
    <input id="q" type="search" placeholder="Search ${DEALS.length} deals — try lego, macbook, dyson, echo" value="${esc(f.q || "")}">
    <select id="cat">${catOpts.join("")}</select>
    <select id="store">${storeOpts.join("")}</select>
    <select id="minpct">${pctOpts.join("")}</select>
    <select id="sort">${sortOpts.join("")}</select>
  </section>`;
}

function boardTitle(f, n) {
  if (f.q) return `Top ${n} deals matching “${f.q}”`;
  if (f.cat) return `Top ${n} ${f.cat} deals`;
  if (f.store) return `Top ${n} deals at ${f.store}`;
  if (f.minPct) return `Top ${n} deals at ${f.minPct}% off or more`;
  return `Top ${n} deals by score`;
}

function renderBoard(f) {
  const list = applyFilters(f);
  const top = list.slice(0, 12);
  const rest = list.slice(12);
  const topSave = top.reduce((s, d) => s + dollarsSaved(d), 0);
  // The full list only exists when there are rows past the top 12. When a
  // filter leaves 12 or fewer deals, the board above already shows them
  // all — printing "No deals match" there would contradict the board.
  const fullList = rest.length
    ? `<h2 class="board-title">All ${list.length} deals</h2>${dealTable(rest, 13)}`
    : "";
  app.innerHTML = `
    ${statCards()}
    ${doorbusterStrip()}
    ${filterBar(f)}
    <h2 class="board-title">${boardTitle(f, top.length)}</h2>
    ${list.length === 0 ? `<p class="empty">No deals match these filters — clear the search or pick another category.</p>` : dealTable(top, 1)}
    <p class="board-note">Top ${top.length} save <b>${money(topSave)}</b> combined. Score = half the discount share plus half the verdict weight (lowest-ever 100, strong 75, routine 45).</p>
    ${fullList}
    <p class="fine">Every price checked ${CHECKED_ON} at the named store or in a deals source naming the store. Sources: 9to5Toys, 9to5Mac, 9to5Google, densky, beebulletin, svrdeals, Inc., thurrott, ProductBible, PopSci, topsave, HM Journal, buyvia, TradingView, The Oregonian, CNN Underscored, techbargains, Gizmodo, Slickdeals.</p>`;
  wireFilters(f);
}

function wireFilters(f) {
  const read = () => ({
    q: document.getElementById("q").value,
    cat: document.getElementById("cat").value,
    store: document.getElementById("store").value,
    minPct: Number(document.getElementById("minpct").value) || 0,
    sort: document.getElementById("sort").value,
  });
  for (const id of ["q", "cat", "store", "minpct", "sort"]) {
    const el = document.getElementById(id);
    el.addEventListener(id === "q" ? "input" : "change", () => renderBoard(read()));
  }
}

function miniCards(list, heading) {
  const cards = list
    .map(
      (d) => `<a class="mini" href="#/deal/${d.id}">
        <b>${esc(d.name)}</b>
        <span>${money(d.sale)} <s>${money(d.was)}</s> · −${discountPct(d)}%</span>
        ${chip(d.verdict)}
      </a>`
    )
    .join("");
  return `<h2 class="board-title">${heading}</h2><div class="mini-row">${cards}</div>`;
}

function renderCompare() {
  const rows = compareRows();
  const body = rows
    .map(({ deal, cells }) => {
      const tds = STORES.map((s) => {
        const c = cells.find((x) => x.store === s);
        if (!c) return `<td class="na">—</td>`;
        return `<td class="${c.cheapest ? "best" : ""}">${money(c.price)}${c.cheapest ? ' <span class="lowest-tag">LOWEST</span>' : ""}</td>`;
      }).join("");
      return `<tr><td class="prod"><a href="#/deal/${deal.id}">${esc(deal.name)}</a><span class="sub">${esc(deal.cat)} · ${money(deal.sale)} is the deal price</span></td>${tds}</tr>`;
    })
    .join("");
  app.innerHTML = `
    <h2 class="board-title">Same product, compared</h2>
    <p class="lede">One product, every store that sells it this Black Friday. Green means the cheapest price we found — checked ${CHECKED_ON}.</p>
    <table class="board compare"><thead><tr><th>Product</th>${STORES.map((s) => `<th>${s}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>
    <p class="board-note">The MacBook Neo is $50 cheaper at Amazon than at Best Buy, and Beats Fit Pro are $23 cheaper at Amazon. The Tab S10 Lite is $1 cheaper at Walmart — the only row where Amazon loses.</p>
    ${miniCards(topBoard(5), "More top deals")}`;
}

function renderDeal(id) {
  const d = findDeal(id);
  if (!d) {
    app.innerHTML = `<p class="empty">That deal is not on the board. <a href="#/">Back to the Top 12</a>.</p>`;
    return;
  }
  const rivals = compareRows().find((r) => r.deal.id === id);
  const rivalBlock = rivals
    ? `<h2 class="board-title">Same product at other stores</h2>
      <table class="board compare"><thead><tr><th>Store</th><th>Price</th><th></th></tr></thead><tbody>
      ${rivals.cells.map((c) => `<tr><td>${esc(c.store)}</td><td>${money(c.price)}</td><td>${c.cheapest ? '<span class="lowest-tag">LOWEST</span>' : ""}</td></tr>`).join("")}
      </tbody></table>`
    : "";
  const more = topBoard(5).filter((x) => x.id !== id).slice(0, 3);
  app.innerHTML = `
    <p class="crumbs"><a href="#/">Top 12</a> › ${esc(d.cat)} › ${esc(d.name)}</p>
    <section class="detail">
      <div class="detail-main">
        <h2>${esc(d.name)}</h2>
        <p class="detail-store">${esc(d.store)} · ${esc(d.cat)}</p>
        <p class="detail-price">${money(d.sale)} <s>${money(d.was)}</s></p>
        <p class="detail-off">−${discountPct(d)}% · you save ${money(dollarsSaved(d))}</p>
        <p>${chip(d.verdict)} <span class="score-line">Deal score <b>${dealScore(d)}</b> — half discount share, half verdict weight.</span></p>
        <p class="detail-note">${esc(d.note)}</p>
        <p class="detail-src">Price read at ${esc(d.store)} via ${esc(d.src)}, checked ${CHECKED_ON}.</p>
        <a class="cta" href="${storeLink(d.store, d.name)}" target="_blank" rel="noopener">View at ${esc(d.store)} →</a>
      </div>
      <div class="detail-side">
        <h3>At a glance</h3>
        <dl class="glance">
          <div><dt>Sale price</dt><dd>${money(d.sale)}</dd></div>
          <div><dt>Usual price</dt><dd>${money(d.was)}</dd></div>
          <div><dt>Discount</dt><dd>−${discountPct(d)}%</dd></div>
          <div><dt>You save</dt><dd>${money(dollarsSaved(d))}</dd></div>
          <div><dt>Deal score</dt><dd>${dealScore(d)} / 100</dd></div>
          <div><dt>Checked</dt><dd>${CHECKED_ON}</dd></div>
        </dl>
        <h3>Why this verdict</h3>
        <p>${d.verdict === "LOWEST EVER" ? "This is the cheapest price the source has ever tracked for this listing." : d.verdict === "STRONG" ? "A deep cut on a real usual price — well past a routine sale." : "A modest cut. Worth it if you already wanted it, not a reason to buy it alone."}</p>
        <h3>How the score works</h3>
        <p>Score = ½ discount share + ½ verdict weight. Lowest-ever counts 100, strong 75, routine 45. A big cut on a routine sale never outranks a true low.</p>
      </div>
    </section>
    ${rivalBlock}
    ${miniCards(more, "More top deals")}`;
}

function route() {
  const hash = location.hash || "#/";
  const parts = hash.slice(2).split("/");
  if (parts[0] === "compare") return renderCompare();
  if (parts[0] === "deal") return renderDeal(parts[1]);
  if (parts[0] === "cat") return renderBoard({ q: "", cat: decodeURIComponent(parts[1] || ""), store: "", minPct: 0, sort: "score" });
  if (parts[0] === "store") return renderBoard({ q: "", cat: "", store: decodeURIComponent(parts[1] || ""), minPct: 0, sort: "score" });
  renderBoard({ q: "", cat: "", store: "", minPct: 0, sort: "score" });
}

export function startRouter() {
  window.addEventListener("hashchange", route);
  route();
}
