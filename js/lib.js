/* Tadweer — core helpers: i18n, formatting, storage (with in-memory fallback), deterministic random, material textures */
(function () {
  "use strict";

  /* ---------- i18n ---------- */
  const S = (window.TDS = {
    lang: (function () { try { return localStorage.getItem("td_lang") || "ar"; } catch (e) { return "ar"; } })()
  });
  const L = (ar, en) => (S.lang === "en" && en != null ? en : ar);
  const isEn = () => S.lang === "en";

  /* ---------- formatting ---------- */
  const nf = (n, d = 0) => (n == null || isNaN(n) ? "—" : Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const omr = (n, d = 0) => nf(n, d) + (isEn() ? " OMR" : " ر.ع");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- storage ---------- */
  /* localStorage with an in-memory fallback, so the demo still works in a sandboxed iframe without storage */
  const MEM = {};
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch (e) { /* no storage */ } return k in MEM ? JSON.parse(MEM[k]) : def; },
    set(k, v) { MEM[k] = JSON.stringify(v); try { localStorage.setItem(k, MEM[k]); } catch (e) { /* sandbox without storage: memory only */ } },
    del(k) { delete MEM[k]; try { localStorage.removeItem(k); } catch (e) {} },
    reset() { ["td_listings", "td_pledges", "td_purchases", "td_lastround", "td_cert", "td_me", "td_adv"].forEach((k) => store.del(k)); }
  };

  /* ---------- deterministic random ---------- */
  function hash(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* texture palettes (generated SVG, no images) */
  const TEX = {
    marble: { tex: "marble", c1: "#EEEAE2", c2: "#8E8A84" }, slab: { tex: "slab", c1: "#F2EEE7", c2: "#6E6A66" },
    powder: { tex: "powder", c1: "#F7F5F0", c2: "#D8D3C8" }, dust: { tex: "dust", c1: "#BCA98E", c2: "#7D6A52" },
    soil: { tex: "soil", c1: "#A97E5A", c2: "#6B4A33" }, metal: { tex: "metal", c1: "#9AA3AB", c2: "#4D555C" },
    copper: { tex: "metal", c1: "#C98A55", c2: "#7A4A26" },
  };
  /* ---------- textures (generated SVG, no images) ---------- */
  let _uid = 0;
  /* real material photos (AI-generated illustrations): five materials x five variants, picked by the seed */
  const PHOTO_TEX = ["powder", "slab", "dust", "soil", "metal"];
  function texture(mat, seedStr, w, h) {
    w = w || 400; h = h || 240;
    if (PHOTO_TEX.indexOf(mat) >= 0) return `<img class="tex photo" src="img/mat/${mat}-${hash(seedStr || mat) % 5}.webp" alt="" loading="lazy" decoding="async" width="${w}" height="${h}">`;
    const m = TEX[mat] || TEX.powder;
    const id = "tx" + (++_uid);
    const seed = hash(seedStr || mat) % 997;
    const R = rng(seed + 7);
    let defs = "", body = "";
    const rect = (fill, extra) => `<rect width="${w}" height="${h}" fill="${fill}" ${extra || ""}/>`;
    const turb = (fid, type, bf, oct, matrix, extra) => `<filter id="${fid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="${type}" baseFrequency="${bf}" numOctaves="${oct}" seed="${seed}" stitchTiles="stitch"/><feColorMatrix type="matrix" values="${matrix}"/>${extra || ""}</filter>`;
    switch (m.tex) {
      case "marble":
      case "slab": {
        defs += turb(id + "v", "turbulence", "0.006 0.018", 5, "0 0 0 0 0.42  0 0 0 0 0.41  0 0 0 0 0.40  -2.6 0 0 0 0.62", `<feGaussianBlur stdDeviation="0.4"/>`);
        defs += turb(id + "c", "fractalNoise", "0.02", 3, "0 0 0 0 0.80  0 0 0 0 0.76  0 0 0 0 0.70  0.9 0 0 0 -0.25");
        body += rect(m.c1) + rect("#000", `filter="url(#${id}c)" opacity=".55"`) + rect("#000", `filter="url(#${id}v)"`);
        if (m.tex === "slab") {
          let polys = "";
          for (let i = 0; i < 7; i++) {
            const x = R() * w, y = R() * h, s = 40 + R() * 90, a = R() * 6.28;
            const pts = [0, 1.3, 2.6, 4.1, 5.2].map((k, j) => [x + Math.cos(a + k) * s * (0.6 + 0.4 * ((j * 37) % 5) / 5), y + Math.sin(a + k) * s * 0.55]);
            polys += `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="rgba(30,34,39,.28)" stroke-width="1.4"/>`;
          }
          body += polys;
        } else {
          body += `<rect width="${w}" height="${h}" fill="url(#${id}g)"/>`;
          defs += `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>`;
        }
        break;
      }
      case "powder":
        defs += turb(id + "n", "fractalNoise", "0.85", 2, `0 0 0 0 0.55  0 0 0 0 0.52  0 0 0 0 0.47  1.6 0 0 0 -0.85`);
        defs += turb(id + "m", "fractalNoise", "0.012", 3, `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0 0 0 -0.3`);
        defs += `<radialGradient id="${id}r" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="${m.c2}" stop-opacity=".55"/></radialGradient>`;
        body += rect(m.c1) + rect(`url(#${id}r)`) + rect("#000", `filter="url(#${id}m)" opacity=".6"`) + rect("#000", `filter="url(#${id}n)"`);
        break;
      case "slurry":
        defs += turb(id + "n", "fractalNoise", "0.012 0.02", 4, `0 0 0 0 0.35  0 0 0 0 0.37  0 0 0 0 0.38  1.4 0 0 0 -0.45`);
        defs += `<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
        body += rect(m.c1) + rect("#000", `filter="url(#${id}n)"`) + rect(`url(#${id}s)`);
        for (let i = 0; i < 5; i++) body += `<ellipse cx="${(R() * w).toFixed(0)}" cy="${(R() * h).toFixed(0)}" rx="${(20 + R() * 50).toFixed(0)}" ry="${(4 + R() * 7).toFixed(0)}" fill="#fff" opacity=".18"/>`;
        break;
      case "dust":
        defs += turb(id + "n", "fractalNoise", "0.7", 3, `0 0 0 0 0.30  0 0 0 0 0.24  0 0 0 0 0.17  2 0 0 0 -1`);
        defs += turb(id + "m", "fractalNoise", "0.02", 2, `0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.33  1 0 0 0 -0.35`);
        body += rect(m.c1) + rect("#000", `filter="url(#${id}m)"`) + rect("#000", `filter="url(#${id}n)"`);
        for (let i = 0; i < 60; i++) body += `<circle cx="${(R() * w).toFixed(0)}" cy="${(R() * h).toFixed(0)}" r="${(0.8 + R() * 2.6).toFixed(1)}" fill="${R() > 0.5 ? "#6e5c46" : "#e3d6c2"}" opacity=".7"/>`;
        break;
      case "soil":
        defs += turb(id + "n", "fractalNoise", "0.04", 4, `0 0 0 0 0.30  0 0 0 0 0.20  0 0 0 0 0.12  1.5 0 0 0 -0.4`);
        defs += turb(id + "g", "fractalNoise", "0.9", 2, `0 0 0 0 0.85  0 0 0 0 0.75  0 0 0 0 0.6  2 0 0 0 -1.2`);
        body += rect(m.c1) + rect("#000", `filter="url(#${id}n)"`) + rect("#000", `filter="url(#${id}g)"`);
        for (let i = 0; i < 18; i++) body += `<ellipse cx="${(R() * w).toFixed(0)}" cy="${(R() * h).toFixed(0)}" rx="${(3 + R() * 9).toFixed(1)}" ry="${(2 + R() * 6).toFixed(1)}" fill="${R() > 0.5 ? "#c9b39a" : "#5a3d29"}" opacity=".8"/>`;
        break;
      case "metal": {
        defs += `<linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C5CBD0"/><stop offset=".45" stop-color="${m.c1}"/><stop offset="1" stop-color="${m.c2}"/></linearGradient>`;
        defs += turb(id + "b", "fractalNoise", "0.002 0.6", 2, `0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.9 0 0 0 -0.35`);
        body += rect(`url(#${id}l)`) + rect("#000", `filter="url(#${id}b)" opacity=".5"`);
        for (let i = 0; i < 9; i++) {
          const x = R() * w, y = R() * h, ww = 50 + R() * 120, hh = 8 + R() * 22, a = (R() * 60 - 30).toFixed(0);
          body += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${ww.toFixed(0)}" height="${hh.toFixed(0)}" rx="2" transform="rotate(${a} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${R() > 0.5 ? "#59626A" : "#8D969E"}" stroke="#3a4148" stroke-opacity=".4"/>`;
        }
        break;
      }
      case "pellets": {
        body += rect("#EEF1F2");
        const cols = ["#2F6F8F", "#FFFFFF", "#9FB4BF", "#D9E1E5", "#1F4E66", "#E8E2D6"];
        for (let i = 0; i < 160; i++) {
          const x = R() * w, y = R() * h, r = 5 + R() * 9;
          body += `<rect x="${(x - r).toFixed(0)}" y="${(y - r * 0.6).toFixed(0)}" width="${(r * 2).toFixed(0)}" height="${(r * 1.2).toFixed(0)}" rx="${(r * 0.4).toFixed(1)}" transform="rotate(${(R() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${cols[(R() * cols.length) | 0]}" stroke="rgba(0,0,0,.12)"/>`;
        }
        break;
      }
      case "wood": {
        defs += turb(id + "w", "turbulence", "0.004 0.09", 3, `0 0 0 0 0.45  0 0 0 0 0.27  0 0 0 0 0.12  -1.6 0 0 0 0.85`);
        body += rect(m.c1) + rect("#000", `filter="url(#${id}w)"`);
        for (let i = 0; i < 70; i++) {
          const x = R() * w, y = R() * h;
          body += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(2 + R() * 7).toFixed(1)}" ry="${(1 + R() * 2.5).toFixed(1)}" transform="rotate(${(R() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="${R() > 0.5 ? "#E8C58E" : "#8B5E34"}" opacity=".85"/>`;
        }
        break;
      }
    }
    return `<svg class="tex" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
  }

  window.TDL = { L, isEn, nf, omr, esc, clamp, store, hash, rng, texture, TEX };
})();
