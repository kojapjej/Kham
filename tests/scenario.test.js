/* Tadweer — scenario logic test: the default demo deal must match, value and show on the board.
   Run: node tests/scenario.test.js */
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const ctx = { console, Date, Math, JSON, Intl, URL };
ctx.window = ctx; ctx.location = { hash: "" };
vm.createContext(ctx);
const run = (f) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8"), ctx, { filename: f });
["data.js", "lib.js", "realdata.js", "auction.js", "market.js"].forEach(run);
/* minimal browser stubs for the screen modules */
ctx.SCREENS = {};
ctx.TDA = { $: () => null, $$: () => [], icon: () => "", modal() {}, closeModal() {}, toast() {}, countUp() {}, render() {}, route: () => ({ name: "", params: [] }), ROUTES: [] };
run("screens.js"); run("scenario.js");
const T = ctx.TDL, S = ctx.TDscn;

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const close = (a, b, m) => ok(Math.abs(a - b) < 0.01, `${m}: ${a} vs ${b}`);

/* formula: net/t = price + disposal − (km × rate + loading) − sorting − processing − fee */
close(T.netPerT({ price: 5, disposal: 3, km: 10, rate: 0.08, loading: 0.4, sorting: 0.5, processing: 2, fee: 0.2, commission: 0 }), 4.1, "netPerT with sorting & processing");
close(T.netPerT({ price: 5, disposal: 3, km: 10, rate: 0.08, loading: 0.4, fee: 0.2, commission: 0 }), 6.6, "netPerT backward compatible");

/* default listing → best valid match is the paints & fillers plant, capped by its remaining capacity */
const l = Object.assign({}, S.DEF, { company: "Demo" });
const ms = S.match(l);
ok(ms.length > 0, "has candidates");
const top = ms.find((c) => c.ok);
ok(top && top.buyer.id === "B3", "top valid match is B3");
ok(top.qty > 0 && top.qty <= l.qty, "deal qty within listing and buyer capacity");
ok(ms[0] === top, "top valid match ranks first");

/* advisor puts the use the matched buyer needs first, with tests before approval */
const as = S.advise(l, top.buyer.id);
ok(as[0].linked && as[0].pr.id === "caco3_filler", "linked use first");
ok(as[0].tests.length >= 3, "tests listed");

/* deal economics and impact on the board */
const st = { step: 5, listing: l, match: { buyerId: top.buyer.id, needMat: top.need.material, qty: top.qty, km: top.km, price: top.price, fee: top.fee, score: top.score }, use: "caco3_filler", over: {} };
const d = S.dealResult(st);
const v = d.v;
close(d.r.perT, v.price + v.disposal - (v.km * v.rate + v.loading) - v.sorting - v.processing - v.fee, "deal net per tonne");
ok(d.r.perT > 0 && d.r.monthly > 0, "deal is viable");
ctx.TDL.store.set(S.KEY, Object.assign({ confirmed: true }, st));
const t0 = T.totals(), im = S.impact(t0);
close(im.t.diverted - t0.diverted, v.qty, "diverted tonnes increase by the deal");
ok(im.t.value > t0.value && im.t.co2 > t0.co2, "value and CO2 increase");
close(im.rest, l.qty - v.qty, "remainder shows as unsold supply");
ctx.TDL.store.reset();
ok(S.impact(T.totals()) === null, "reset removes the deal");

console.log(`scenario.test.js: ${n} checks passed`);
