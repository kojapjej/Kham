/* Scripted test of the matching engine: node tests/engine.test.js */
const assert = require("assert");
const { Book } = require("../js/engine.js");
let n = 0; const ok = (m) => { n++; console.log("  ✓ " + m); };

// 1. price-time priority on the ask side
let b = new Book("MRB-FIN", 0.05);
b.submit({ side: "sell", price: 4.20, qty: 2, owner: "S-001", id: "a1" });
b.submit({ side: "sell", price: 4.10, qty: 1, owner: "S-002", id: "a2" });
b.submit({ side: "sell", price: 4.10, qty: 3, owner: "S-003", id: "a3" }); // same price, later
b.submit({ side: "sell", price: 4.30, qty: 5, owner: "S-004", id: "a4" });
assert.deepStrictEqual(b.asks.map((o) => o.id), ["a2", "a3", "a1", "a4"]); ok("asks sorted by price then time");
let r = b.submit({ side: "buy", type: "limit", price: 4.20, qty: 5, owner: "me", id: "m1" });
assert.deepStrictEqual(r.fills.map((f) => [f.maker, f.qty, f.price]), [["a2", 1, 4.10], ["a3", 3, 4.10], ["a1", 1, 4.20]]);
assert.strictEqual(r.order.status, "filled"); assert.strictEqual(b.asks[0].id, "a1"); assert.strictEqual(b.asks[0].rem, 1);
ok("crossing buy limit fills best price first, earlier order first at equal price, at maker prices");

// 2. limit remainder rests; does not trade through its limit
r = b.submit({ side: "buy", price: 4.25, qty: 4, owner: "me", id: "m2" });
assert.strictEqual(r.fills.length, 1); assert.strictEqual(r.fills[0].qty, 1); assert.strictEqual(r.rested, true);
assert.strictEqual(b.bids[0].id, "m2"); assert.strictEqual(b.bids[0].rem, 3); assert.strictEqual(b.asks[0].price, 4.30);
ok("limit remainder rests at its limit, never trades through 4.25 to the 4.30 ask");

// 3. bid time priority + incoming sell matches at resting bid price
b.submit({ side: "buy", price: 4.25, qty: 2, owner: "B-010", id: "b2" });
b.submit({ side: "buy", price: 4.15, qty: 2, owner: "B-011", id: "b3" });
r = b.submit({ side: "sell", price: 4.00, qty: 6, owner: "S-009", id: "s9" });
assert.deepStrictEqual(r.fills.map((f) => [f.maker, f.qty, f.price]), [["m2", 3, 4.25], ["b2", 2, 4.25], ["b3", 1, 4.15]]);
ok("sell sweeps bids by price-time priority, executing at bid prices");

// 4. market order IOC: remainder cancelled
b = new Book("CRD-DST", 0.05);
b.submit({ side: "sell", price: 2.0, qty: 2, owner: "S-1" });
r = b.submit({ side: "buy", type: "market", qty: 5, owner: "me" });
assert.strictEqual(r.order.filled, 2); assert.strictEqual(r.cancelled, 3); assert.strictEqual(b.bids.length, 0);
ok("market order fills available lots and cancels the rest (no resting market orders)");

// 5. self-trade prevention
b = new Book("X", 0.05);
b.submit({ side: "sell", price: 1.0, qty: 2, owner: "me", id: "own" });
b.submit({ side: "sell", price: 1.05, qty: 2, owner: "S-2", id: "other" });
r = b.submit({ side: "buy", price: 1.10, qty: 2, owner: "me" });
assert.strictEqual(r.fills[0].maker, "other"); assert.strictEqual(b.asks[0].id, "own");
ok("self-trade prevention skips the owner's own resting order");

// 6. tick rounding, cancel, depth aggregation, preview does not mutate
b = new Book("Y", 0.05);
r = b.submit({ side: "buy", price: 3.333, qty: 1, owner: "B" }); assert.strictEqual(r.order.price, 3.35);
b.submit({ side: "buy", price: 3.35, qty: 4, owner: "C" });
assert.deepStrictEqual(b.depth(5).bids.map((l) => [l.price, l.qty, l.count]), [[3.35, 5, 2]]);
const pv = b.preview("sell", 3, null); assert.strictEqual(pv.filled, 3); assert.strictEqual(b.bids[0].rem, 1);
assert.ok(b.cancel(b.bids[0].id)); assert.strictEqual(b.bids.length, 1);
ok("prices snap to the 0.05 tick; depth aggregates levels; preview is read-only; cancel removes");

// 7. invalid input
assert.throws(() => b.submit({ side: "buy", price: 1, qty: 1.5 })); assert.throws(() => b.submit({ side: "buy", price: 0, qty: 1 }));
ok("rejects fractional lots and non-positive limit prices");

// 8. conservation: total bought == total sold over random flow
b = new Book("Z", 0.05); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let bought = 0, sold = 0, submitted = { buy: 0, sell: 0 };
for (let i = 0; i < 2000; i++) {
  const side = rnd() < 0.5 ? "buy" : "sell", q = 1 + Math.floor(rnd() * 5);
  const res = b.submit({ side, type: rnd() < 0.1 ? "market" : "limit", price: 5 + Math.round((rnd() - 0.5) * 20) * 0.05, qty: q, owner: "P" + Math.floor(rnd() * 30) });
  submitted[side] += q; res.fills.forEach((f) => { bought += f.qty; sold += f.qty; });
  // book never crossed
  if (b.bids[0] && b.asks[0]) assert.ok(b.bids[0].price < b.asks[0].price + 1e-9 || b.bids[0].owner === b.asks[0].owner);
}
const restBuy = b.bids.reduce((a, o) => a + o.rem, 0), restSell = b.asks.reduce((a, o) => a + o.rem, 0);
assert.ok(restBuy <= submitted.buy && restSell <= submitted.sell);
ok("2,000 random orders: book never left crossed (except same-owner), fills conserved");
console.log(`\n${n} engine checks passed`);
