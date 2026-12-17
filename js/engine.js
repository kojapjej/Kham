/* Tadweer Exchange — matching engine (pure, no DOM, no dependencies).
   Continuous double auction with price-time priority:
   - bids sorted by price DESC then time ASC; asks by price ASC then time ASC
   - an incoming order matches against the best opposite level while prices cross
   - every fill executes at the RESTING (maker) order's price
   - limit remainder rests in the book; market remainder is cancelled (IOC)
   - self-trade prevention: an owner never trades against its own resting order
   Quantities are integer lots; prices are OMR/t on a tick grid. Usable in browsers and Node. */
(function (root) {
  "use strict";
  const EPS = 1e-9;
  const r2 = (x) => Math.round(x * 100) / 100;

  function Book(sym, tick) {
    this.sym = sym;
    this.tick = tick || 0.05;
    this.bids = [];
    this.asks = [];
    this.seq = 0;
  }

  Book.prototype.roundToTick = function (p) {
    return r2(Math.round(p / this.tick) * this.tick);
  };

  Book.prototype._insert = function (o) {
    const side = o.side === "buy" ? this.bids : this.asks;
    const better = o.side === "buy" ? (a, b) => a.price > b.price + EPS : (a, b) => a.price < b.price - EPS;
    let i = 0;
    // after all orders with better or equal price (equal price keeps time priority: newer goes after)
    while (i < side.length && (better(side[i], o) || Math.abs(side[i].price - o.price) < EPS)) i++;
    side.splice(i, 0, o);
  };

  /* Submit an order. o = { side, type: "limit"|"market", price?, qty (lots), owner, id?, ts?, meta? }
     Returns { order, fills: [{ price, qty, maker, taker, buyId, sellId, buyOwner, sellOwner, seq }], rested, cancelled } */
  Book.prototype.submit = function (o) {
    if (!(o.qty > 0) || Math.floor(o.qty) !== o.qty) throw new Error("qty must be a positive integer number of lots");
    if (o.side !== "buy" && o.side !== "sell") throw new Error("side must be buy or sell");
    const type = o.type || "limit";
    if (type === "limit") {
      if (!(o.price > 0)) throw new Error("limit price must be > 0");
      o.price = this.roundToTick(o.price);
    }
    const order = Object.assign({}, o, { type, rem: o.qty, seq: ++this.seq, id: o.id || this.sym + "-" + this.seq, ts: o.ts || Date.now(), status: "new" });
    const opp = order.side === "buy" ? this.asks : this.bids;
    const crosses = (rest) => type === "market" || (order.side === "buy" ? order.price >= rest.price - EPS : order.price <= rest.price + EPS);
    const fills = [];
    let i = 0;
    while (order.rem > 0 && i < opp.length) {
      const rest = opp[i];
      if (!crosses(rest)) break;
      if (order.owner != null && rest.owner === order.owner) { i++; continue; } // self-trade prevention: skip own order
      const q = Math.min(order.rem, rest.rem);
      order.rem -= q;
      rest.rem -= q;
      const f = {
        price: rest.price, qty: q, seq: ++this.seq, ts: order.ts,
        maker: rest.id, taker: order.id, aggressor: order.side,
        buyId: order.side === "buy" ? order.id : rest.id, sellId: order.side === "sell" ? order.id : rest.id,
        buyOwner: order.side === "buy" ? order.owner : rest.owner, sellOwner: order.side === "sell" ? order.owner : rest.owner,
        makerMeta: rest.meta || null
      };
      fills.push(f);
      rest.filled = (rest.filled || 0) + q;
      if (rest.rem === 0) { rest.status = "filled"; opp.splice(i, 1); } else { rest.status = "partial"; i++; }
    }
    order.filled = order.qty - order.rem;
    let rested = false, cancelled = 0;
    if (order.rem > 0) {
      if (type === "limit") { this._insert(order); rested = true; order.status = order.filled ? "partial" : "open"; }
      else { cancelled = order.rem; order.status = order.filled ? "partial-cancelled" : "cancelled"; }
    } else order.status = "filled";
    return { order, fills, rested, cancelled };
  };

  Book.prototype.cancel = function (id) {
    for (const side of [this.bids, this.asks]) {
      const i = side.findIndex((o) => o.id === id);
      if (i >= 0) { const o = side.splice(i, 1)[0]; o.status = "cancelled"; return o; }
    }
    return null;
  };

  Book.prototype.bestBid = function () { return this.bids[0] || null; };
  Book.prototype.bestAsk = function () { return this.asks[0] || null; };

  /* aggregated depth: [{ price, qty, count }] for n levels */
  Book.prototype.depth = function (n) {
    const agg = (arr) => {
      const out = [];
      arr.forEach((o) => {
        const last = out[out.length - 1];
        if (last && Math.abs(last.price - o.price) < EPS) { last.qty += o.rem; last.count++; last.owners.push(o.owner); }
        else out.push({ price: o.price, qty: o.rem, count: 1, owners: [o.owner] });
      });
      return out.slice(0, n || 10);
    };
    return { bids: agg(this.bids), asks: agg(this.asks) };
  };

  /* walk the book without mutating it: expected fills for a hypothetical order */
  Book.prototype.preview = function (side, qty, limit, owner) {
    const opp = side === "buy" ? this.asks : this.bids;
    let rem = qty, cost = 0;
    const legs = [];
    for (const o of opp) {
      if (rem <= 0) break;
      if (limit != null && (side === "buy" ? o.price > limit + EPS : o.price < limit - EPS)) break;
      if (owner != null && o.owner === owner) continue;
      const q = Math.min(rem, o.rem);
      legs.push({ price: o.price, qty: q, owner: o.owner, meta: o.meta || null });
      cost += q * o.price; rem -= q;
    }
    const filled = qty - rem;
    return { legs, filled, unfilled: rem, avg: filled ? cost / filled : null };
  };

  Book.prototype.toJSON = function () { return { sym: this.sym, tick: this.tick, bids: this.bids, asks: this.asks, seq: this.seq }; };
  Book.from = function (o) { const b = new Book(o.sym, o.tick); b.bids = o.bids || []; b.asks = o.asks || []; b.seq = o.seq || 0; return b; };

  const api = { Book, r2 };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TDXE = api;
})(typeof window !== "undefined" ? window : globalThis);
