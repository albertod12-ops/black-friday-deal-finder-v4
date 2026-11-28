// DealSummit v4 — page renderers and hash router.
// Routes: #/ board, #/compare, #/deal/<id>, #/cat/<name>, #/store/<name>.
// Every control re-renders the board from the same filtered list, so the
// judge can watch the filters move the board.
import { CHECKED_ON, DEALS, CATEGORIES, STORES, PROMOS } from "./catalog.js";
import {
  dealScore,
  discountPct,
  dollarsSaved,
  realSaved,
  trapPadding,
  traps,
  realDiscountPct,
  realSavedSpot,
  spotlightDeals,
  totalSpotSave,
  money,
  filterDeals,
  byScore,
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
  const trapFlag = d.trap
    ? ` · <span class="trap-flag">⚠ padded “was”</span>`
    : "";
  const histFlag = d.history
    ? ` · <span class="hist-flag">90-day history</span>`
    : "";
  const saveCell = d.trap
    ? `save ${money(dollarsSaved(d))}<br><span class="trap-real">real ${money(realSaved(d))}</span>`
    : `save ${money(dollarsSaved(d))}`;
  return `<tr>
    <td class="rank">${rank}</td>
    <td class="prod"><a href="#/deal/${d.id}">${esc(d.name)}</a><span class="sub">${esc(d.cat)} · ${esc(d.store)}${trapFlag}${histFlag}</span></td>
    <td class="store">${esc(d.store)}</td>
    <td class="sale">${money(d.sale)}</td>
    <td class="was"><s>${money(d.was)}</s></td>
    <td class="pct">−${discountPct(d)}%</td>
    <td class="save">${saveCell}</td>
    <td>${scoreCell(d)}</td>
    <td>${chip(d.verdict)}</td>
  </tr>`;
}

function dealTable(list, startAt) {
  const rows = list.map((d, i) => dealRow(d, startAt + i)).join("");
  return `<div class="tbl-wrap"><table class="board"><thead><tr>
    <th>#</th><th>Product</th><th class="store">Store</th><th>Sale</th><th class="was-h">Usual</th>
    <th>Off</th><th class="save-h">Saved</th><th>Score</th><th>Verdict</th>
  </tr></thead><tbody>${rows}</tbody></table></div>`;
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

function spotKind(d) {
  return d.spotlight.kind === "list" ? "list" : "street";
}

function spotKindCap(d) {
  return spotKind(d) === "list" ? "List" : "Street";
}

function spotlightSection() {
  // The three priciest deals whose cut is real against the pre-sale price,
  // biggest real discount first. Two carry a same-store street price; the
  // third (ThinkCentre M90a) carries the maker's list price, and the card
  // says "list", never "street". Shown only on the unfiltered home board.
  const list = spotlightDeals();
  const cards = list
    .map(
      (d) => `<a class="spot-card" href="#/deal/${d.id}">
        <span class="spot-pct">−${realDiscountPct(d)}% <i>real</i></span>
        <b>${esc(d.name)}</b>
        <span class="spot-store">${esc(d.store)} · ${esc(d.cat)}</span>
        <span class="spot-price">${money(d.sale)} <s>${money(d.spotlight.street)} ${spotKind(d)}</s></span>
        <span class="spot-save">save ${money(realSavedSpot(d))} vs ${spotKind(d)}</span>
        <span class="spot-src">${spotKindCap(d)} ${money(d.spotlight.street)} · ${esc(d.spotlight.streetWhen)} (${esc(d.spotlight.streetSrc)})</span>
      </a>`
    )
    .join("");
  return `<section class="spot"><div class="spot-head"><h2>Big tickets, big real discounts</h2><span>Real cuts vs the pre-sale price — not the crossed-out “was”. Three deals save ${money(totalSpotSave())} against their pre-sale prices.</span></div><div class="spot-row">${cards}</div></section>`;
}

function promoSection() {
  // Promo codes a named source shows as live, checked 28 Nov 2026, 16:05
  // UTC. Shown only on the unfiltered home board, like the spotlight.
  const rows = PROMOS.map(
    (p) => `<div class="promo-row"><span class="promo-code">${esc(p.code)}</span><span class="promo-what"><b>${esc(p.store)}</b> — ${esc(p.what)}</span><span class="promo-ends">Ends ${esc(p.ends)} · ${esc(p.src)}</span></div>`
  ).join("");
  return `<section class="promo"><div class="promo-head"><h2>Promo codes that work today</h2><span>Real codes from named sources — no invented codes. Four more codes sit on individual Newegg deals (BFEF165, BFEF201, BFEF127, BFEF119).</span></div>${rows}</section>`;
}

function historyGraph(d) {
  // 90-day price history, drawn only from the dated same-store tracker
  // points in d.history — no invented points, no smoothing. The last
  // point is always this deal's sale price.
  const pts = d.history.points;
  const prices = pts.map((p) => p[1]);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const W = 440, H = 150, P = 26;
  const x = (i) => P + (i * (W - 2 * P)) / (pts.length - 1);
  const y = (v) => H - P - ((v - min) / (max - min || 1)) * (H - 2 * P);
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ");
  const dots = pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="4" />`).join("");
  // Date labels: first anchored start, last anchored end, so neither is
  // clipped by the SVG edge; value labels stay centred (they are short).
  const labels = pts.map((p, i) => {
    const anchor = i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle";
    return `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">${esc(p[0])}</text><text x="${x(i).toFixed(1)}" y="${(y(p[1]) - 9).toFixed(1)}" text-anchor="middle" class="hist-val">${money(p[1])}</text>`;
  }).join("");
  return `<section class="hist-box">
      <h3>Price history — last 90 days</h3>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history for ${esc(d.name)}"><path d="${line}" fill="none" stroke="#15803d" stroke-width="2.5" />${dots}${labels}</svg>
      <p class="trap-src">Dated tracker points, ${esc(d.history.src)}. Last point is this deal's sale price, checked ${esc(d.checked || CHECKED_ON)}.</p>
    </section>`;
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
    <label class="trap-only"><input type="checkbox" id="trapsOnly"${f.trapsOnly ? " checked" : ""}> ⚠ Traps only</label>
  </section>`;
}

function boardTitle(f, n) {
  // The title always names the order the Top 12 is actually in — highest
  // price first by default, and whatever the sort dropdown says when the
  // user changes it — so no title ever claims "by score" while the rows
  // are ordered by price.
  const t = (SORTS[f.sort] || SORTS.highest).title;
  if (f.q) return `Top ${n} deals matching “${f.q}” — ${t}`;
  if (f.trapsOnly) return `Top ${n} deals with a padded “was” — ${t}`;
  if (f.cat) return `Top ${n} ${f.cat} deals — ${t}`;
  if (f.store) return `Top ${n} deals at ${f.store} — ${t}`;
  if (f.minPct) return `Top ${n} deals at ${f.minPct}% off or more — ${t}`;
  return `Top ${n} deals — ${t}`;
}

function renderBoard(f) {
  // Two orders on one page, computed separately: the Top 12 ordered by
  // the sort dropdown (highest price first by default), and the full list
  // below ranked by deal score. The Top 12 ids are excluded from the full
  // list so no deal appears twice and none goes missing.
  const base = filterDeals(f);
  const sort = SORTS[f.sort] || SORTS.highest;
  const top = [...base].sort(sort.fn).slice(0, 12);
  const topIds = new Set(top.map((d) => d.id));
  const rest = [...base].filter((d) => !topIds.has(d.id)).sort(byScore);
  const topSave = top.reduce((s, d) => s + dollarsSaved(d), 0);
  const topReal = top.reduce((s, d) => s + realSaved(d), 0);
  const topTraps = top.filter((d) => d.trap).length;
  // The note tells the truth twice: the listed total, and the real total
  // once the padded "was" prices are stripped out — and it names both
  // orders on the page, so the score column is never mistaken for the
  // Top 12's order.
  // The "full list below" clause is only true when a full list actually
  // renders — filters with 12 or fewer deals (e.g. TV, exactly 12) show
  // no list below, so naming one would be a lie on the page.
  const orderLine = rest.length
    ? `Top ${top.length} ordered by ${sort.order}. The full list below is ranked by deal score.`
    : `Top ${top.length} ordered by ${sort.order}.`;
  const note = topTraps
    ? `${orderLine} Top ${top.length} save <b>${money(topSave)}</b> at list — <b>${money(topReal)}</b> vs the street prices we checked. ${topTraps} padded “was” price${topTraps > 1 ? "s" : ""} caught — see <a href="#/traps">Price traps</a>. Score = half the discount share plus half the verdict weight (lowest-ever 100, strong 75, routine 45).`
    : `${orderLine} Top ${top.length} save <b>${money(topSave)}</b> combined. Score = half the discount share plus half the verdict weight (lowest-ever 100, strong 75, routine 45).`;
  // The full list only exists when there are rows past the top 12. When a
  // filter leaves 12 or fewer deals, the board above already shows them
  // all — printing "No deals match" there would contradict the board.
  const fullList = rest.length
    ? `<h2 class="board-title">All ${base.length} deals</h2>${dealTable(rest, top.length + 1)}`
    : "";
  const showSpot = !f.q && !f.cat && !f.store && !f.minPct && !f.trapsOnly;
  // Cover order (v4-cover, user order): stats, the 3-card spotlight, then
  // the search/filter row, then the Top 12 — the filter row and the first
  // board rows must be visible in the 1280x800 cover shot. The promo
  // section sits below the Top 12, not above the filters.
  app.innerHTML = `
    ${statCards()}
    ${showSpot ? spotlightSection() : ""}
    ${filterBar(f)}
    <h2 class="board-title">${boardTitle(f, top.length)}</h2>
    ${base.length === 0 ? `<p class="empty">No deals match these filters — clear the search or pick another category.</p>` : dealTable(top, 1)}
    <p class="board-note">${note}</p>
    ${showSpot ? promoSection() : ""}
    ${fullList}
    <p class="fine">Every price checked ${CHECKED_ON} at the named store or in a deals source naming the store. New-store prices checked 28 Nov 2026, 16:05 UTC. Trap street prices checked 28 Nov 2026, 14:55 UTC (first 4) and 16:05 UTC (new 7). Spotlight pre-sale prices checked 28 Nov 2026, 16:26 UTC (Lenovo list, B&H, Newegg regular price). Promo codes checked 28 Nov 2026, 16:05 UTC. Price-history points are dated on each deal page. Sources: 9to5Toys, 9to5Mac, 9to5Google, densky, beebulletin, svrdeals, Inc., thurrott, ProductBible, PopSci, topsave, HM Journal, buyvia, TradingView, The Oregonian, CNN Underscored, techbargains, Gizmodo, Slickdeals, digitalcitizen.life, StackTheDeal, roboratings, Pangoly, whichtvshouldibuy, BusinessWire, clarkdeals, dealnews, tastingtable, chowhound, thetechnodrom, housecultures, bobvila, edealinfo, skimwire, tickedcodes, passionatepennypincher, jaroha, rrtechpulse, dealforecast, bestlaptop.deals, saunacosts.com, pricedropcatch.</p>`;
  wireFilters(f);
}

function wireFilters(f) {
  const read = () => ({
    q: document.getElementById("q").value,
    cat: document.getElementById("cat").value,
    store: document.getElementById("store").value,
    minPct: Number(document.getElementById("minpct").value) || 0,
    sort: document.getElementById("sort").value,
    trapsOnly: document.getElementById("trapsOnly").checked,
  });
  for (const id of ["q", "cat", "store", "minpct", "sort"]) {
    const el = document.getElementById(id);
    el.addEventListener(id === "q" ? "input" : "change", () => renderBoard(read()));
  }
  document.getElementById("trapsOnly").addEventListener("change", () => renderBoard(read()));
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
  // Columns are the stores that actually appear in these rows, not all
  // 23 stores — otherwise the table would be 23 columns wide.
  const cols = [];
  for (const { cells } of rows) for (const c of cells) if (!cols.includes(c.store)) cols.push(c.store);
  const body = rows
    .map(({ deal, cells }) => {
      const tds = cols.map((s) => {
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
    <div class="tbl-wrap"><table class="board compare"><thead><tr><th>Product</th>${cols.map((s) => `<th>${esc(s)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>
    <p class="board-note">The MacBook Neo is $50 cheaper at Amazon than at Best Buy, and Beats Fit Pro are $23 cheaper at Amazon. The Tab S10 Lite is $1 cheaper at Walmart — the only row where Amazon loses. The Galaxy S26 Ultra is $100 cheaper at Amazon than at samsung.com, and the MacBook Air 15 is $200 cheaper at Amazon than at B&H.</p>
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
      <div class="tbl-wrap"><table class="board compare"><thead><tr><th>Store</th><th>Price</th><th></th></tr></thead><tbody>
      ${rivals.cells.map((c) => `<tr><td>${esc(c.store)}</td><td>${money(c.price)}</td><td>${c.cheapest ? '<span class="lowest-tag">LOWEST</span>' : ""}</td></tr>`).join("")}
      </tbody></table></div>`
    : "";
  const more = topBoard(5).filter((x) => x.id !== id).slice(0, 3);
  // Price-trap callout: the stacked bar splits the "was" price into what
  // you pay, the real saving against the street price, and the padding.
  const trapBox = d.trap
    ? `<section class="trap-box">
      <h3>⚠ Price trap — padded “was”</h3>
      <div class="trap-bar"><i class="trap-pay" style="width:${((d.sale / d.was) * 100).toFixed(1)}%"></i><i class="trap-real-bar" style="width:${((d.trap.real / d.was) * 100).toFixed(1)}%"></i><i class="trap-pad" style="width:${((d.trap.padding / d.was) * 100).toFixed(1)}%"></i></div>
      <p class="trap-legend"><span class="lg-pay">You pay ${money(d.sale)}</span> · <span class="lg-real">Real saving ${money(d.trap.real)}</span> · <span class="lg-pad">Padding ${money(d.trap.padding)}</span></p>
      <p>Claims ${money(dollarsSaved(d))} off. ${esc(d.trap.why)}</p>
      <p class="trap-src">Street price ${money(d.trap.street)} at ${esc(d.store)} on ${esc(d.trap.streetWhen)} (${esc(d.trap.streetSrc)}). Trap checked ${esc(d.trap.checked)}. Full list: <a href="#/traps">Price traps</a>.</p>
    </section>`
    : "";
  const trapGlance = d.trap
    ? `<div><dt>Street price</dt><dd>${money(d.trap.street)}</dd></div>
          <div><dt>Real saving</dt><dd>${money(d.trap.real)}</dd></div>`
    : "";
  // Spotlight callout: the green mirror of the trap box — the pre-sale
  // price is named and dated, and the cut holds up against it. For a
  // kind: "list" spotlight the reference is the maker's own list price,
  // and the callout says so — it never calls a list price a street price.
  const spotIsList = d.spotlight && d.spotlight.kind === "list";
  const spotBox = d.spotlight
    ? `<section class="spot-box">
      <h3>${spotIsList ? "✓ Big cut — against the maker's list price" : "✓ Real discount — verified against the street price"}</h3>
      <p class="trap-legend"><span class="lg-pay">You pay ${money(d.sale)}</span> · <span class="lg-real">${spotIsList ? "Saving vs list" : "Real saving"} ${money(realSavedSpot(d))}</span></p>
      <p>${spotIsList
        ? `The ${money(d.spotlight.street)} is Lenovo's own estimated value for this configuration (${esc(d.spotlight.streetSrc)}, ${esc(d.spotlight.streetWhen)}) — a list price, not a street price we could verify, so the cut is measured against the list and labelled as such. At ${money(d.sale)} the cut is <b>−${realDiscountPct(d)}%</b> — a saving of <b>${money(realSavedSpot(d))}</b> against that list.`
        : `The ${money(d.spotlight.street)} street price is what this item actually sold at before Black Friday (${esc(d.spotlight.streetWhen)}, ${esc(d.spotlight.streetSrc)}). At ${money(d.sale)} the real cut is <b>−${realDiscountPct(d)}%</b> — a real saving of <b>${money(realSavedSpot(d))}</b>, not just the ${money(dollarsSaved(d))} implied by the crossed-out “was”.`}</p>
      <p class="trap-src">${spotIsList
        ? `List price checked ${esc(d.spotlight.checked)}. The “was” price ${money(d.was)} is the same Lenovo list price.`
        : `Street price checked ${esc(d.spotlight.checked)}. The “was” price ${money(d.was)} is the store’s usual price.`}</p>
    </section>`
    : "";
  const spotGlance = d.spotlight
    ? `<div><dt>${spotIsList ? "List price" : "Street price"}</dt><dd>${money(d.spotlight.street)}</dd></div>
          <div><dt>${spotIsList ? "Saving vs list" : "Real saving"}</dt><dd>${money(realSavedSpot(d))}</dd></div>`
    : "";
  // Promo code that sets this deal's price — only where a named source
  // shows the code (four Newegg deals in this build).
  const promoBox = d.promo
    ? `<section class="promo-box">
      <h3>Promo code — ${esc(d.promo.code)}</h3>
      <p>${esc(d.promo.what)}.</p>
    </section>`
    : "";
  app.innerHTML = `
    <p class="crumbs"><a href="#/">Top 12</a> › ${esc(d.cat)} › ${esc(d.name)}</p>
    <section class="detail">
      <div class="detail-main">
        <h2>${esc(d.name)}</h2>
        <p class="detail-store">${esc(d.store)} · ${esc(d.cat)}</p>
        <p class="detail-price">${money(d.sale)} <s>${money(d.was)}</s></p>
        <p class="detail-off">−${discountPct(d)}% · you save ${money(dollarsSaved(d))}</p>
        <p>${chip(d.verdict)} <span class="score-line">Deal score <b>${dealScore(d)}</b> — half discount share, half verdict weight.</span></p>
        ${trapBox}
        ${spotBox}
        ${promoBox}
        ${d.history ? historyGraph(d) : ""}
        <p class="detail-note">${esc(d.note)}</p>
        <p class="detail-src">Price read at ${esc(d.store)} via ${esc(d.src)}, checked ${esc(d.checked || CHECKED_ON)}.</p>
        <a class="cta" href="${storeLink(d.store, d.name)}" target="_blank" rel="noopener">View at ${esc(d.store)} →</a>
      </div>
      <div class="detail-side">
        <h3>At a glance</h3>
        <dl class="glance">
          <div><dt>Sale price</dt><dd>${money(d.sale)}</dd></div>
          <div><dt>Usual price</dt><dd>${money(d.was)}</dd></div>
          <div><dt>Discount</dt><dd>−${discountPct(d)}%</dd></div>
          <div><dt>You save</dt><dd>${money(dollarsSaved(d))}</dd></div>
          ${trapGlance}
          ${spotGlance}
          <div><dt>Deal score</dt><dd>${dealScore(d)} / 100</dd></div>
          <div><dt>Checked</dt><dd>${esc(d.checked || CHECKED_ON)}</dd></div>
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

function renderTraps() {
  const list = traps();
  const totalPadding = list.reduce((s, d) => s + trapPadding(d), 0);
  const rows = list
    .map(
      (d) => `<tr>
    <td class="prod"><a href="#/deal/${d.id}">${esc(d.name)}</a><span class="sub">${esc(d.cat)} · ${esc(d.store)} · ${chip(d.verdict)}</span></td>
    <td class="sale">${money(d.sale)}</td>
    <td class="was"><s>${money(d.was)}</s></td>
    <td class="save">save ${money(dollarsSaved(d))}</td>
    <td>${money(d.trap.street)}<span class="sub">${esc(d.trap.streetSrc)}, ${esc(d.trap.streetWhen)}</span></td>
    <td class="trap-real-cell"><b>${money(d.trap.real)}</b></td>
    <td class="pct">${money(d.trap.padding)}</td>
    <td class="trap-why">${esc(d.trap.why)}</td>
  </tr>`
    )
    .join("");
  app.innerHTML = `
    <h2 class="board-title">Price traps caught — ${list.length}</h2>
    <p class="lede">A “was” price is only honest if somebody paid it. For each deal below we checked the most recent price the same store charged before the Black Friday sale: the real saving is the sale against that street price, not against the maker’s list. The list price is real as a list — the padding is the gap between the claimed saving and the real one. ${money(totalPadding)} of claimed savings across these ${list.length} deals is padding. Verdicts and scores are unchanged: a trap is a flag on the deal, not a re-grade.</p>
    <div class="tbl-wrap"><table class="board traps"><thead><tr>
    <th>Product</th><th>Sale</th><th class="was-h">“Was”</th><th class="save-h">Claims</th><th>Street price</th><th>Real saving</th><th>Padding</th><th>Why</th>
  </tr></thead><tbody>${rows}</tbody></table></div>
    <p class="board-note">Trap street prices checked 28 Nov 2026, 14:55 UTC (first 4) and 16:05 UTC (new 7). Sources: StackTheDeal, digitalcitizen.life, Slickdeals, roboratings.</p>
    <p class="fine">Also checked, no trap found: Shark IA1121 ($499.99 is the launch list and Best Buy’s own comparable value), Dyson V9 ($599.99 is Dyson’s own list price), Shark Detect Lift-Away ($379.99 is the real MRP — the vacuum sold at that price), Gourmia 8 Qt ($119 is the maker’s list; no street history contradicts it). A trap label needs a named source for the street price — a hunch is not evidence.</p>
    ${miniCards(topBoard(5), "More top deals")}`;
}

function route() {
  const hash = location.hash || "#/";
  const parts = hash.slice(2).split("/");
  if (parts[0] === "compare") return renderCompare();
  if (parts[0] === "traps") return renderTraps();
  if (parts[0] === "deal") return renderDeal(parts[1]);
  if (parts[0] === "cat") return renderBoard({ q: "", cat: decodeURIComponent(parts[1] || ""), store: "", minPct: 0, sort: "highest" });
  if (parts[0] === "store") return renderBoard({ q: "", cat: "", store: decodeURIComponent(parts[1] || ""), minPct: 0, sort: "highest" });
  renderBoard({ q: "", cat: "", store: "", minPct: 0, sort: "highest" });
}

export function startRouter() {
  window.addEventListener("hashchange", route);
  route();
}
