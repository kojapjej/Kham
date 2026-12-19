/* Tadweer — the half-yearly distribution round ("جولة التوزيع كل 6 أشهر"). Pure math, no DOM.
   Works in the browser (window.TDR) and in Node (module.exports).

   How a round works:
   - A factory puts in the quantity it will have over 6 months (capacity, in tonnes) at one all-in price per tonne.
   - Each buyer puts in an amount of money (at least `minAmount`, e.g. 10 OMR).
   - Each buyer asks for amount ÷ price tonnes.
   - If buyers ask for more than the capacity, everyone is scaled down by the same ratio and the rest of their money is refunded.
   - If they ask for less, everyone gets their full share, and the remainder stays with the factory or goes to the market.

   Money is handled in baisa (1 OMR = 1000 baisa), quantities in whole kg.
   Handy fact: a price in OMR per tonne is the same number in baisa per kg. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.TDR = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MIN_AMOUNT = 10; // OMR

  const toBaisa = (omr) => Math.round((Number(omr) || 0) * 1000);
  const toOmr = (baisa) => Math.round(baisa) / 1000;

  /* instant estimate for one buyer: how many kg does this amount buy? (before any scaling) */
  function quote(amount, pricePerT) {
    const p = Number(pricePerT);
    if (!(p > 0)) return 0;
    return Math.floor(toBaisa(amount) / p); // baisa ÷ (baisa per kg) = kg
  }

  /* allocate a round.
     input: { capacityT, pricePerT, minAmount?, pledges: [{ id, amount }] }
     output: { results: [{ id, amount, valid, reason, askKg, kg, paid, refund }], ...totals }  (money in OMR, qty in kg) */
  function allocate(input) {
    const capacityKg = Math.max(0, Math.floor((Number(input.capacityT) || 0) * 1000));
    const price = Number(input.pricePerT);
    const minAmount = input.minAmount == null ? MIN_AMOUNT : Number(input.minAmount);
    if (!(price > 0)) throw new Error("pricePerT must be > 0");

    const rows = (input.pledges || []).map((p, i) => {
      const amountB = toBaisa(p.amount);
      const valid = amountB > 0 && amountB >= toBaisa(minAmount);
      const askKg = valid ? Math.floor(amountB / price) : 0;
      return { id: p.id != null ? p.id : "p" + i, amountB, valid, reason: valid ? "" : "min", askKg, kg: 0, i };
    });

    const demandKg = rows.reduce((s, r) => s + r.askKg, 0);
    const over = demandKg > capacityKg;
    const ratio = demandKg === 0 ? 1 : Math.min(1, capacityKg / demandKg);

    if (!over) {
      rows.forEach((r) => (r.kg = r.askKg));
    } else {
      /* pro-rata, floored to whole kg, then hand out the leftover kg by largest remainder (never above what a buyer paid for) */
      const exact = rows.map((r) => (r.askKg * capacityKg) / demandKg);
      rows.forEach((r, i) => (r.kg = Math.floor(exact[i])));
      let left = capacityKg - rows.reduce((s, r) => s + r.kg, 0);
      const order = rows
        .map((r, i) => ({ i, rem: exact[i] - r.kg }))
        .filter((o) => rows[o.i].valid)
        .sort((a, b) => b.rem - a.rem || a.i - b.i);
      for (let k = 0; left > 0 && k < order.length; k++) {
        const r = rows[order[k].i];
        if (r.kg + 1 <= r.askKg && Math.round((r.kg + 1) * price) <= r.amountB) { r.kg += 1; left -= 1; }
      }
    }

    const results = rows.map((r) => {
      const paidB = Math.min(r.amountB, Math.round(r.kg * price));
      return { id: r.id, amount: toOmr(r.amountB), valid: r.valid, reason: r.reason, askKg: r.askKg, kg: r.kg, paid: toOmr(paidB), refund: toOmr(r.amountB - paidB) };
    });
    const filledKg = results.reduce((s, r) => s + r.kg, 0);
    return {
      results,
      capacityKg,
      demandKg,
      filledKg,
      leftoverKg: capacityKg - filledKg,
      ratio, // share of each request that is served (1 = everyone got all they asked)
      fill: capacityKg ? demandKg / capacityKg : 0, // demand vs capacity (can be above 1)
      oversubscribed: over,
      pricePerT: price,
      minAmount,
      collected: toOmr(results.reduce((s, r) => s + toBaisa(r.paid), 0)),
      refunded: toOmr(results.reduce((s, r) => s + toBaisa(r.refund), 0))
    };
  }

  /* calm countdown: whole months and days until a date */
  function countdown(toMs, nowMs) {
    let days = Math.max(0, Math.ceil((toMs - nowMs) / 86400000));
    const months = Math.floor(days / 30);
    days -= months * 30;
    return { months, days };
  }

  return { MIN_AMOUNT, quote, allocate, countdown, toBaisa, toOmr };
});
