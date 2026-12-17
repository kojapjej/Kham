/* Auction clearing & session clock tests: node tests/auction.test.js */
"use strict";
const assert = require("assert");
const A = require("../js/auction.js");
let n = 0; const ok = (m) => { n++; console.log("  ✓ " + m); };

// 1. highest bid at or above the reserve wins and pays its own bid (pay-as-bid)
const lot = { id: "L1", reserve: 2.0, tonnes: 100 };
let r = A.clearLot(lot, [
  { id: "b1", lot: "L1", price: 2.10, ts: 1, bidder: "B-021" },
  { id: "b2", lot: "L1", price: 2.40, ts: 2, bidder: "B-022" },
  { id: "b3", lot: "L1", price: 1.90, ts: 3, bidder: "B-023" },
  { id: "x9", lot: "OTHER", price: 9.99, ts: 0, bidder: "B-099" }
]);
assert.strictEqual(r.status, "sold"); assert.strictEqual(r.winner.bidder, "B-022"); assert.strictEqual(r.price, 2.40);
assert.strictEqual(r.value, 240); assert.strictEqual(r.bids, 3);
assert.deepStrictEqual(r.ranked.map((b) => b.id), ["b2", "b1", "b3"]);
ok("highest bid wins, pays its own price; bids on other lots are ignored");

// 2. a bid exactly at the reserve wins
r = A.clearLot(lot, [{ id: "b1", lot: "L1", price: 2.0, ts: 1, bidder: "B-030" }]);
assert.strictEqual(r.status, "sold"); assert.strictEqual(r.price, 2.0);
ok("a bid equal to the reserve covers it");

// 3. top bid below reserve → unsold, even if many bids
r = A.clearLot(lot, [{ id: "b1", lot: "L1", price: 1.95, ts: 1 }, { id: "b2", lot: "L1", price: 1.5, ts: 2 }]);
assert.strictEqual(r.status, "below_reserve"); assert.strictEqual(r.winner, null); assert.strictEqual(r.top, 1.95); assert.strictEqual(r.value, 0);
ok("top bid below the reserve leaves the lot unsold");

// 4. no bids / invalid bids
r = A.clearLot(lot, [{ id: "b1", lot: "L1", price: 0, ts: 1 }, { id: "b2", lot: "L1", price: "abc", ts: 2 }]);
assert.strictEqual(r.status, "no_bids");
ok("zero or non-numeric bids are ignored → no bids");

// 5. tie on price → earlier bid wins
r = A.clearLot(lot, [{ id: "late", lot: "L1", price: 2.5, ts: 20 }, { id: "early", lot: "L1", price: 2.5, ts: 10 }]);
assert.strictEqual(r.winner.id, "early");
ok("equal prices: the earlier bid wins");

// 6. string prices (from form inputs) are handled
r = A.clearLot(lot, [{ id: "s", lot: "L1", price: "2.75", ts: 1 }, { id: "t", lot: "L1", price: "2.8", ts: 2 }]);
assert.strictEqual(r.winner.id, "t"); assert.strictEqual(r.price, 2.8);
ok("numeric strings compare as numbers");

// 7. whole session totals and fees (fee charged both sides on sold lots only)
const lots = [{ id: "A", reserve: 1, tonnes: 50 }, { id: "B", reserve: 5, tonnes: 25 }, { id: "C", reserve: 0.5, tonnes: 100 }];
const bids = [{ id: 1, lot: "A", price: 1.2, ts: 1 }, { id: 2, lot: "B", price: 4, ts: 1 }, { id: 3, lot: "C", price: 0.6, ts: 1 }, { id: 4, lot: "C", price: 0.7, ts: 2 }];
const s = A.clearSession(lots, bids, { feePerT: () => 0.2 });
assert.strictEqual(s.sold, 2); assert.strictEqual(s.unsold, 1); assert.strictEqual(s.tonnes, 150);
assert.ok(Math.abs(s.value - (1.2 * 50 + 0.7 * 100)) < 1e-9);
assert.ok(Math.abs(s.fees - 0.2 * 2 * 150) < 1e-9);
assert.strictEqual(s.results[1].fee, 0);
ok("session totals: sold lots, tonnes, value, fees on sold lots only");

// 8. Muscat clock: the close is Sunday 12:00 Muscat (08:00 UTC)
const thu = Date.parse("2026-12-17T06:00:00Z"); // Thu 10:00 Muscat → bidding open
let st = A.sessionState(thu);
assert.strictEqual(new Date(st.closeAt).toISOString(), "2026-12-20T08:00:00.000Z"); assert.strictEqual(st.phase, "bidding"); assert.strictEqual(st.key, "2026-12-20");
assert.strictEqual(new Date(st.opensAt).toISOString(), "2026-12-17T04:00:00.000Z");
ok("Thursday 10:00 Muscat: bidding is open, closes Sunday 12:00");
st = A.sessionState(Date.parse("2026-12-15T10:00:00Z")); // Tue 14:00 Muscat → listing
assert.strictEqual(st.phase, "listing"); assert.strictEqual(st.key, "2026-12-20");
ok("Tuesday: listing phase, bids open Thursday 08:00");
st = A.sessionState(Date.parse("2026-12-20T08:00:00Z")); // exactly at the close → next week's session
assert.strictEqual(st.key, "2026-12-27"); assert.strictEqual(st.prevKey, "2026-12-20"); assert.strictEqual(st.phase, "listing");
ok("at the Sunday close the clock rolls over to next week");
st = A.sessionState(Date.parse("2026-12-20T07:59:00Z")); // Sun 11:59 Muscat
assert.strictEqual(st.key, "2026-12-20"); assert.strictEqual(st.phase, "bidding"); assert.strictEqual(st.msToClose, 60e3);
ok("one minute before the close: still bidding");
st = A.sessionState(Date.parse("2026-12-19T21:30:00Z")); // Sun 01:30 Muscat (still Saturday in UTC)
assert.strictEqual(st.key, "2026-12-20");
ok("Muscat date (not UTC date) decides the day");

console.log(`\n${n} checks passed.`);
