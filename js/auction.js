/* Tadweer — weekly sealed-bid auction: clearing logic and Muscat session clock.
   Pure functions, no DOM. Works in the browser (window.TDAuction) and in Node (require) for tests/auction.test.js.

   Rule (pay-as-bid, per lot, whole lot only):
     1. Bids are sealed: nobody sees another bid before the close.
     2. At the close, bids on a lot are ranked by price (high → low), then by time (earlier first).
     3. The top bid wins only if it is at or above the seller's reserve price; the winner pays its own bid.
     4. Otherwise the lot is unsold ("below reserve"), or "no bids" if none were placed.

   Session clock (Muscat = UTC+4, no daylight saving):
     listing  Sunday 12:00 → Thursday 08:00   sellers list lots
     bidding  Thursday 08:00 → Sunday 12:00   sealed bids accepted
     close    Sunday 12:00                     lots cleared, results published */
(function (root) {
  "use strict";
  const MCT = 4 * 3600e3, DAY = 864e5, HOUR = 3600e3;
  const CLOSE_DOW = 0, CLOSE_H = 12; // Sunday 12:00
  const OPEN_BEFORE = 3 * DAY + 4 * HOUR; // Thursday 08:00 is 76 h before the close

  const num = (x) => (typeof x === "number" ? x : parseFloat(x));

  function rankBids(bids) {
    return bids.slice().sort((a, b) => num(b.price) - num(a.price) || (a.ts || 0) - (b.ts || 0) || String(a.id).localeCompare(String(b.id)));
  }

  /* lot: { id, reserve, tonnes }; bids: [{ id, lot, price, ts, bidder }] (bids for other lots are ignored) */
  function clearLot(lot, bids) {
    const valid = (bids || []).filter((b) => b && b.lot === lot.id && isFinite(num(b.price)) && num(b.price) > 0);
    const ranked = rankBids(valid);
    const top = ranked[0] || null;
    const reserve = num(lot.reserve) || 0;
    const base = { lot: lot.id, ranked, bids: ranked.length, top: top ? num(top.price) : null, reserve };
    if (!top) return Object.assign(base, { status: "no_bids", winner: null, price: null, value: 0 });
    if (num(top.price) < reserve) return Object.assign(base, { status: "below_reserve", winner: null, price: null, value: 0 });
    const price = num(top.price);
    return Object.assign(base, { status: "sold", winner: top, price, value: price * (num(lot.tonnes) || 0) });
  }

  /* feePerT(lot) → market fee per tonne per side (charged to buyer and seller on sold lots only) */
  function clearSession(lots, bids, opts) {
    opts = opts || {};
    const feeFn = opts.feePerT || (() => 0);
    const results = lots.map((lot) => {
      const r = clearLot(lot, bids);
      r.fee = r.status === "sold" ? feeFn(lot) * (num(lot.tonnes) || 0) * 2 : 0;
      return r;
    });
    const sold = results.filter((r) => r.status === "sold");
    const tonnesOf = (r) => num((lots.find((l) => l.id === r.lot) || {}).tonnes) || 0;
    return {
      results,
      sold: sold.length,
      unsold: results.length - sold.length,
      tonnes: sold.reduce((a, r) => a + tonnesOf(r), 0),
      value: sold.reduce((a, r) => a + r.value, 0),
      fees: sold.reduce((a, r) => a + r.fee, 0)
    };
  }

  /* ---------- Muscat session clock ---------- */
  function muscatMidnight(ts) { const d = new Date(ts + MCT); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - MCT; }
  /* the next Sunday-12:00 close strictly after `now` (epoch ms) */
  function nextClose(now) {
    now = now == null ? Date.now() : now;
    const dow = new Date(now + MCT).getUTCDay();
    let t = muscatMidnight(now) + ((7 + CLOSE_DOW - dow) % 7) * DAY + CLOSE_H * HOUR;
    if (t <= now) t += 7 * DAY;
    return t;
  }
  function prevClose(now) { return nextClose(now) - 7 * DAY; }
  /* YYYY-MM-DD (Muscat) of a close timestamp — used as the session key */
  function keyOf(ts) { const d = new Date(ts + MCT); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); }
  function sessionState(now) {
    now = now == null ? Date.now() : now;
    const closeAt = nextClose(now), opensAt = closeAt - OPEN_BEFORE;
    return { phase: now >= opensAt ? "bidding" : "listing", closeAt, opensAt, key: keyOf(closeAt), prevKey: keyOf(closeAt - 7 * DAY), msToClose: closeAt - now, msToOpen: Math.max(0, opensAt - now) };
  }

  const api = { rankBids, clearLot, clearSession, nextClose, prevClose, keyOf, sessionState, MCT, OPEN_BEFORE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.TDAuction = api;
})(typeof window !== "undefined" ? window : null);
