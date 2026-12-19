/* Run: node tests/rounds.test.js — checks the allocation math of the 6-month distribution round. */
"use strict";
const assert = require("assert");
const R = require("../js/rounds.js");

let passed = 0;
function test(name, fn) { fn(); passed++; console.log("ok -", name); }
const sumKg = (a) => a.results.reduce((s, r) => s + r.kg, 0);

test("quote: amount ÷ price, in whole kg", () => {
  assert.strictEqual(R.quote(10, 8), 1250); // 10 OMR at 8 OMR/t = 1.25 t
  assert.strictEqual(R.quote(10, 3), 3333); // floored to whole kg
  assert.strictEqual(R.quote(10, 0), 0);
});

test("undersubscribed: everyone gets the full ask, no refund, remainder stays", () => {
  const a = R.allocate({ capacityT: 100, pricePerT: 10, pledges: [{ id: "a", amount: 100 }, { id: "b", amount: 250 }] });
  assert.strictEqual(a.oversubscribed, false);
  assert.strictEqual(a.ratio, 1);
  assert.deepStrictEqual(a.results.map((r) => r.kg), [10000, 25000]);
  assert.deepStrictEqual(a.results.map((r) => r.refund), [0, 0]);
  assert.strictEqual(a.leftoverKg, 65000);
  assert.strictEqual(a.collected, 350);
});

test("oversubscribed: pro-rata, capacity filled exactly, refund the rest", () => {
  const a = R.allocate({ capacityT: 10, pricePerT: 10, pledges: [{ id: "a", amount: 100 }, { id: "b", amount: 300 }] });
  // asks 10 t + 30 t = 40 t for 10 t → each gets 25%
  assert.strictEqual(a.oversubscribed, true);
  assert.strictEqual(a.ratio, 0.25);
  assert.deepStrictEqual(a.results.map((r) => r.kg), [2500, 7500]);
  assert.deepStrictEqual(a.results.map((r) => r.paid), [25, 75]);
  assert.deepStrictEqual(a.results.map((r) => r.refund), [75, 225]);
  assert.strictEqual(sumKg(a), 10000);
  assert.strictEqual(a.leftoverKg, 0);
  assert.strictEqual(a.collected + a.refunded, 400);
});

test("rounding to kg: never above capacity, leftover kg handed out, paid + refund = amount", () => {
  const pledges = [7, 13, 29, 10, 10, 11].map((x, i) => ({ id: "p" + i, amount: x * 3.7 }));
  const a = R.allocate({ capacityT: 0.333, pricePerT: 7.3, pledges });
  assert.ok(a.oversubscribed);
  assert.ok(sumKg(a) <= 333);
  assert.ok(333 - sumKg(a) <= 1, "at most 1 kg unassigned after largest-remainder");
  a.results.forEach((r, i) => {
    assert.ok(Number.isInteger(r.kg));
    assert.ok(r.kg <= r.askKg);
    assert.ok(r.refund >= 0);
    assert.strictEqual(R.toBaisa(r.paid) + R.toBaisa(r.refund), R.toBaisa(pledges[i].amount));
  });
});

test("minimum amount: below 10 OMR is refused and fully refunded", () => {
  const a = R.allocate({ capacityT: 1, pricePerT: 10, pledges: [{ id: "tiny", amount: 9.999 }, { id: "ok", amount: 10 }] });
  const [t, o] = a.results;
  assert.strictEqual(t.valid, false);
  assert.strictEqual(t.reason, "min");
  assert.strictEqual(t.kg, 0);
  assert.strictEqual(t.refund, 9.999);
  assert.strictEqual(o.valid, true);
  assert.strictEqual(o.kg, 1000);
});

test("custom minimum and empty round", () => {
  const a = R.allocate({ capacityT: 5, pricePerT: 4, minAmount: 50, pledges: [{ amount: 40 }] });
  assert.strictEqual(a.results[0].valid, false);
  const e = R.allocate({ capacityT: 5, pricePerT: 4, pledges: [] });
  assert.strictEqual(e.filledKg, 0);
  assert.strictEqual(e.leftoverKg, 5000);
  assert.strictEqual(e.ratio, 1);
});

test("bad price throws", () => {
  assert.throws(() => R.allocate({ capacityT: 1, pricePerT: 0, pledges: [] }));
});

test("countdown: months and days", () => {
  const now = Date.UTC(2026, 0, 1);
  assert.deepStrictEqual(R.countdown(now + 75 * 86400000, now), { months: 2, days: 15 });
  assert.deepStrictEqual(R.countdown(now - 1000, now), { months: 0, days: 0 });
});

console.log(`\n${passed} tests passed`);
