// 策略實驗室 第八十七輪（12/31 董事長：追忽然暴漲的小幣；CEO 自提：空頭期放空最弱的幣）＝研究排隊第 1、2 項的大量篩選
// ①急漲追多：4 小時 K「單根」或「近 24 小時（6 根）」漲幅 ≥10／15／20／30%，且這段成交額是前 20 根平均的 2／3／5 倍，下一根開盤追多。
// ②空頭放空最弱：比特幣在 4 小時 200 均線下方時，放空跌破 20／55 根低點的幣；可加「只挑 20 日最弱 10／20 名」。
// 每種都跑前後兩段，看類別層級（兩段都賺的比例）、扣掉最賺 2 個幣、成本加倍。不挑單一最賺組合。這兩段資料已用過很多輪，結果只能當方向，不能當保證。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { prep, levels as srLevels, fibAt, atr } from "../scripts/ta-core.mjs";
const H1 = 36e5, H4 = 4 * H1, D1 = 864e5, SPLIT = 0.65, MOCK = !!process.env.MOCK, MONTHS = +(process.env.MONTHS || 73), RUNS = MOCK ? 2 : 20;
const T0 = Date.now(), el = () => ((Date.now() - T0) / 6e4).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1), fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;
async function zipCsv(url, tmp) { for (let k = 0; k < 3; k++) { try { const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status); await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer())); const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString(); await fs.unlink(tmp).catch(() => {}); return s; } catch (e) { if (k === 2) throw e; } } }
async function pool(xs, fn, n) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await fn(xs[i++]); })); }
const yms = []; { const n = new Date(); for (let k = MONTHS; k >= 1; k--) yms.push(new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); }
function mock(seed) { let s = seed * 7919 % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const n = MONTHS * 720, t0 = dk(Date.now()) * D1 - n * H1, out = []; let p = 10 + r() * 90, dr = 0; for (let i = 0; i < n; i++) { if (i % 700 === 0) dr = (r() - 0.5) * 0.002; const o = p; p = o * (1 + (r() - 0.5) * 0.014 + dr); out.push({ t: t0 + i * H1, o, h: Math.max(o, p) * (1 + r() * 0.003), l: Math.min(o, p) * (1 - r() * 0.003), c: p, q: 1e6 * (1 + r() * 5) }); } return out; }
const agg = (B, dt) => { const out = []; let g = null; for (const b of B) { const k = Math.floor(b.t / dt) * dt; if (!g || g.t !== k) { g = { t: k, o: b.o, h: b.h, l: b.l, c: b.c, v: 1, q: b.q }; out.push(g); } else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; g.q += b.q; } } return out; };
const LIST = MOCK ? ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK", "AVAX"] : JSON.parse(await fs.readFile("lab/data/coins.json", "utf8")).list19.concat("LUNA FTT MATIC FTM EOS TRX ETC XLM VET THETA AXS SAND MANA GALA ATOM ALGO ICP CRV SUSHI 1000SHIB RUNE KAVA WAVES EGLD ZIL DYDX GMT APE FIL KSM YFI SNX COMP MKR GRT CHZ ENJ HOT QTUM NEO IOST IOTA DASH XTZ ONT ZEN SXP ALICE REEF SRM RAY BAKE C98 MASK PEOPLE ROSE LRC IMX LDO OMG BLUR ORDI WIF 1000PEPE 1000BONK 1000FLOKI SEI TRB GAS STORJ UNFI LINA HBAR AR JASMY CELO ONE TLM DENT RSR ANKR BEL CTSI RLC BLZ LIT STMX OCEAN FET RNDR RENDER AGIX STX CFX MINA SSV HIGH HOOK MAGIC LQTY ACH PENDLE MEME BIGTIME POPCAT TRUMP MOODENG PNUT GOAT NEIRO TURBO NOT IO ZK STRK EIGEN MOVE VIRTUAL PENGU S KAITO BERA IP WLFI".split(" ")).filter((x, i, a) => a.indexOf(x) === i);
const FO = {};
const SER = {}, missing = [];
await pool(LIST, async cn => {
  let k;
  if (MOCK) k = mock([...cn].reduce((a, c) => a * 3 + c.charCodeAt(0), 1));
  else { const parts = []; await pool(yms, async ym => { try { const csv = await zipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${cn}USDT/1h/${cn}USDT-1h-${ym}.zip`, `/tmp/k87-${cn}-${ym}.zip`); if (!csv) { missing.push(cn + ym); return; } for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 8 || isNaN(+x[0])) continue; parts.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] }); } } catch (e) { missing.push(cn + ym); console.log("抓檔失敗", cn, ym, e.message); } }, 8); parts.sort((a, b) => a.t - b.t); k = parts.filter((x, i) => !i || x.t !== parts[i - 1].t); }
  FO[cn] = { fr: {} }; if (!MOCK && k.length) await pool(yms, async ym => { try { const csv = await zipCsv(`https://data.binance.vision/data/futures/um/monthly/fundingRate/${cn}USDT/${cn}USDT-fundingRate-${ym}.zip`, `/tmp/f87-${cn}-${ym}.zip`); if (!csv) return; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0]) || !x[0]) continue; const d = dk(fixT(+x[0])); FO[cn].fr[d] = (FO[cn].fr[d] || 0) + (+x[2]) * 100; } } catch (e) {} }, 8);
  if (k.length < 1500) { console.log("資料太短", cn, k.length); return; }
  SER[cn] = { base: cn, h1: k, h4: agg(k, H4), d1: agg(k, D1), cost: ["BTC", "ETH", "SOL"].includes(cn) ? 0.0015 : 0.002 };
}, 6);
const coins = LIST.filter(c => SER[c]); console.log("幣", coins.length, el());
// 每日成交額排名、20 日強弱、比特幣日線方向（全部只用前一天已收盤的資料）
const altC = coins.filter(c => c !== "BTC"), dayMap = {}; for (const c of coins) dayMap[c] = new Map(SER[c].d1.map((b, i) => [dk(b.t), { ...b, i }]));
const rankC = new Map(), rsC = new Map();
const rankOf = (c, t) => { const d = dk(t) - 1; if (!rankC.has(d)) { const xs = altC.filter(x => dayMap[x].has(d)).map(x => [x, dayMap[x].get(d).q]).sort((a, b) => b[1] - a[1]); rankC.set(d, new Map(xs.map((x, i) => [x[0], i]))); } const r = rankC.get(d).get(c); return r == null ? 999 : r; };
const rsOf = (c, t) => { const d = dk(t) - 1; if (!rsC.has(d)) { const xs = altC.map(x => { const a = dayMap[x].get(d), b = dayMap[x].get(d - 20); return a && b ? [x, a.c / b.c - 1] : null; }).filter(Boolean).sort((a, b) => b[1] - a[1]); rsC.set(d, new Map(xs.map((x, i) => [x[0], x[1] > 0 ? i : 999]))); } const r = rsC.get(d).get(c); return r == null ? 999 : r; };
const btcD = new Map(); { const k = 2 / 51; let e = SER.BTC.d1[0].c; for (const b of SER.BTC.d1) { e = b.c * k + e * (1 - k); btcD.set(dk(b.t), b.c > e); } }
let frHit = 0, frMiss = 0;
const fundOf = (c, a, b) => { let s = 0; for (let d = dk(a); d < dk(b); d++) { const v = ((FO[c] || {}).fr || {})[d]; if (v == null) frMiss++; else { frHit++; s += v / 100; } } return s; };
function msnr(B, A, look = 160) {
  const out = [], n = B.length, s = Math.max(1, n - look);
  for (let j = s; j < n - 2; j++) {
    const isV = B[j].c < B[j - 1].c && B[j].c < B[j + 1].c, isA = B[j].c > B[j - 1].c && B[j].c > B[j + 1].c;
    for (const [ok, kind] of [[isV, "res"], [isA, "sup"]]) {
      if (!ok) continue; const ref = B[j].c;
      for (let k = j + 2; k < Math.min(n, j + 40); k++) {
        const b = B[k];
        if (kind === "res" ? b.c < ref && b.c < b.o : b.c > ref && b.c > b.o) { if (A[k] > 0) out.push({ p: b.o, kind, t: b.t, k, src: kind === "res" ? "收盤破尖底的陰線開盤（壓力）" : "收盤破尖頂的陽線開盤（支撐）" }); break; }
      }
    }
  }
  // 之後被收盤穿過（支撐被收在下面／壓力被收在上面）就作廢；只留沒被碰過的新鮮位
  return out.filter(L => { for (let k = L.k + 1; k < n; k++) { const b = B[k]; if (L.kind === "sup" ? b.c < L.p : b.c > L.p) return false; if (L.kind === "sup" ? b.l <= L.p : b.h >= L.p) L.touched = true; } return true; }).filter(L => !L.touched);
}

const FIB_IN = [0.5, 0.618, 0.786, 0.886], FIB_OVER = [0.277, 0.5, 0.618];
function setupsAt(B, P, i, Q) {
  const a = P.atr[i], px = B[i].c, out = []; if (!(a > 0)) return out;
  const W = B.slice(Math.max(0, i - 299), i + 1), WA = P.atr.slice(Math.max(0, i - 299), i + 1);
  const keys = Q.noSnr ? [] : msnr(W, WA);
  const piv = Q.noSnr ? [] : srLevels(P, i).filter(x => x.touches >= 2).map(x => ({ p: x.price, kind: x.price < px ? "sup" : "res" }));
  const fU = fibAt(P, i, 1, 120), fD = fibAt(P, i, -1, 120);
  const fibLong = [...FIB_IN.map(x => fU.hi - x * fU.range), ...FIB_OVER.map(e => fU.lo - e * fU.range)];
  const fibShort = [...FIB_IN.map(x => fD.lo + x * fD.range), ...FIB_OVER.map(e => fD.hi + e * fD.range)];
  let cands = [...keys, ...piv];
  if (Q.noSnr) cands = [...fibLong.map(p => ({ p, kind: "sup" })), ...fibShort.map(p => ({ p, kind: "res" }))];
  for (const L of cands) {
    const side = L.kind === "sup" ? "long" : "short";
    if (side === "long" ? L.p > px - Q.minD * a : L.p < px + Q.minD * a) continue;
    if (Math.abs(L.p - px) > 6 * a) continue;
    const rg = side === "long" ? fU.range : fD.range; if (!(rg >= 2 * a)) continue;
    if (!Q.noFib && !Q.noSnr) { const fibs = side === "long" ? fibLong : fibShort; if (!fibs.some(f => Math.abs(f - L.p) <= Q.tol * a)) continue; }
    out.push({ side, price: L.p });
  }
  const pick = s => out.filter(x => x.side === s).sort((x, y) => Math.abs(x.price - px) - Math.abs(y.price - px)).slice(0, 2);
  return [...pick("long"), ...pick("short")];
}
// 一個子帳戶、多個幣一起模擬（共用資金、最多同時持倉數）
const emaArr = (xs, n) => { const k = 2 / (n + 1), o = []; let e = xs[0]; for (const x of xs) { e = x * k + e * (1 - k); o.push(e); } return o; };
// 掃單反轉：上一根的 SNR 關鍵位被這根影線刺穿、收盤收回 → 下一根開盤市價進
function sweepAt(S, hi, Q) {
  if (hi < 1) return []; const bar = S.HB[hi], out = [];
  for (const L of setupsAt(S.HB, S.P, hi - 1, { ...Q, noFib: !Q.sweepFib })) {
    if (L.side === "long" ? bar.l < L.price && bar.c > L.price : bar.h > L.price && bar.c < L.price) out.push({ side: L.side, price: bar.c, mkt: 1 });
  }
  return out.slice(0, 1);
}
// 突破追勢：收盤創 N 根新高／新低 → 下一根開盤市價進
function pumpAt(S, hi, Q) { const { g, w, vk } = Q.pump; if (hi < w + 21) return []; const b = S.HB[hi], gain = w === 1 ? b.c / b.o - 1 : b.c / S.HB[hi - w].c - 1; if (!(gain >= g)) return []; let q1 = 0, q0 = 0; for (let k = hi - w + 1; k <= hi; k++) q1 += S.HB[k].q; for (let k = hi - w - 19; k <= hi - w; k++) q0 += S.HB[k].q; return q0 > 0 && (q1 / w) / (q0 / 20) >= vk ? [{ side: "long", price: b.c, mkt: 1 }] : []; }
const botC = new Map(); const botOf = (c, t) => { const d = dk(t) - 1; if (!botC.has(d)) { const xs = altC.map(x => { const a = dayMap[x].get(d), b = dayMap[x].get(d - 20); return a && b ? [x, a.c / b.c - 1] : null; }).filter(Boolean).sort((a, b) => a[1] - b[1]); botC.set(d, new Map(xs.map((x, i) => [x[0], x[1] < 0 ? i : 999]))); } const r = botC.get(d).get(c); return r == null ? 999 : r; };
function brkAt(S, hi, Q) { const n = Q.brk; if (hi < n + 1) return []; const b = S.HB[hi]; let mx = -Infinity, mn = Infinity; for (let k = hi - n; k < hi; k++) { mx = Math.max(mx, S.HB[k].h); mn = Math.min(mn, S.HB[k].l); } return b.c > mx ? [{ side: "long", price: b.c, mkt: 1 }] : b.c < mn ? [{ side: "short", price: b.c, mkt: 1 }] : []; }
function runBook(cfg, series, Q) {
  cfg = { ...cfg, ...(Q.cfg || {}) }; if (Q.only) series = series.filter(S => Q.only.includes(S.base));
  // 事件：每根 1h 執行 K 依時間合併
  const per = series.map(S => { S.P4 ||= prep(S.h4, H4); const em = (S.EM ||= {})[Q.trend || 200] ||= emaArr(S.h4.map(b => b.c), Q.trend || 200); return { ...S, HB: S.h4, P: S.P4, ema: em }; });
  const times = SER.BTC.h1.map(b => b.t).filter(t => t >= Q.from && t < Q.to);
  const idx = per.map(() => 0), hIdx = per.map(() => 0), rk = per.map(() => 0);
  const BT = Q.btcReg && Q.btcS ? { B: Q.btcS.h4, ema: emaArr(Q.btcS.h4.map(b => b.c), 200), i: 0 } : null;
  const btcUp = t => { while (BT.i < BT.B.length - 1 && BT.B[BT.i + 1].t + H4 <= t + H1) BT.i++; return BT.B[BT.i].c > BT.ema[BT.i]; };
  const LB = Q.rsBars || Math.round(20 * D1 / cfg.htf);
  const strong = (s, t) => { const rs = []; for (let k = 0; k < per.length; k++) { const HB = per[k].HB; while (rk[k] < HB.length - 1 && HB[rk[k] + 1].t + cfg.htf <= t + H1) rk[k]++; if (rk[k] >= LB && HB[rk[k]].t + cfg.htf * 3 > t) rs.push([k, HB[rk[k]].c / HB[rk[k] - LB].c - 1]); } rs.sort((a, b) => b[1] - a[1]); const p = rs.findIndex(x => x[0] === s); return p < 0 ? null : p < rs.length / 2; };
  let usd = cfg.cap, peak = cfg.cap, streak = 0, pausedUntil = 0, seed = Q.seed || 7; const curve = [];
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const orders = [], open = [], trades = [];
  const tStart = times[0], tEnd = times.at(-1), step = Q.chan ? D1 : H4; per.forEach((S, s) => { const lb = (xs, t) => { let a = 0, b = xs.length; while (a < b) { const m = (a + b) >> 1; xs[m].t < t ? a = m + 1 : b = m; } return a; }; idx[s] = lb(S.h1, times[0]); hIdx[s] = Math.max(0, lb(S.HB, times[0] - H4) - 1); });
  for (const t of times) {
    for (let s = 0; s < per.length; s++) {
      const S = per[s]; if ((t + H1) % step !== 0 && t !== tEnd && !open.some(p => p.s === s) && !orders.some(o => o.s === s && !o.done)) continue; while (idx[s] < S.h1.length && S.h1[idx[s]].t < t) idx[s]++;
      const b = S.h1[idx[s]]; if (!b || b.t !== t) continue;
      // 掛單成交
      for (const o of orders) { if (o.s !== s || o.done) continue; if (t >= o.t0 + cfg.valid) { o.done = 1; continue; }
        if (o.mkt || (o.side === "long" ? b.l <= o.price : b.h >= o.price)) { o.done = 1;
          if (open.length >= cfg.maxOpen || open.some(p => p.s === s)) continue;
          const e = o.mkt ? b.o : o.side === "long" ? Math.min(b.o, o.price) : Math.max(b.o, o.price), dir = o.side === "long" ? 1 : -1, r = o.rK ? o.rK : o.stopP ? Math.max(e - o.stopP, e * 0.01) : e * cfg.stopPct, risk = usd * 0.02;
          const p = { s, side: o.side, dir, e, r, stop: e - dir * r, tp: Q.noTp ? [Infinity * dir, Infinity * dir, Infinity * dir] : Q.tpm.map(m => e + dir * m * r), hit: 0, left: 1, real: 0, qty: risk / r, risk, t, cost: S.cost };
          if (dir > 0 ? b.l <= p.stop : b.h >= p.stop) { closeP(p, p.stop, t); continue; } // 成交當根就碰止損
          open.push(p); } }
      // 持倉
      for (const p of [...open]) { if (p.s !== s || p.t === t) continue;
        if (Q.ov) overlay(p, b, t, S);
        if (p.dir > 0 ? b.l <= p.stop : b.h >= p.stop) { closeP(p, p.dir > 0 ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop), t); continue; }
        let done = false;
        while (p.hit < 3 && (p.dir > 0 ? b.h >= p.tp[p.hit] : b.l <= p.tp[p.hit])) { const x = p.tp[p.hit];
          if (p.hit < 2) { p.real += p.dir * (x - p.e) * p.qty / 3; p.left -= 1 / 3; p.hit++; if (p.hit === 1) p.stop = p.e; }
          else { p.hit = 3; closeP(p, x, t); done = true; break; } }
        if (done) continue;
        if (Q.trail && (t + H1) % H4 === 0) { let k = hIdx[s]; while (k < S.HB.length - 1 && S.HB[k + 1].t + H4 <= t + H1) k++; let lo = Infinity, hiX = -Infinity; for (let j = k - Q.trail; j < k; j++) { lo = Math.min(lo, S.HB[j].l); hiX = Math.max(hiX, S.HB[j].h); } if (p.dir > 0 ? b.c < lo : b.c > hiX) { closeP(p, b.c, t); continue; } }
        if (Q.chan && (t + H1) % D1 === 0) { const m = midOf(S, dk(t), Q.chan); if (m) p.stop = p.dir > 0 ? Math.max(p.stop, m) : Math.min(p.stop, 2 * p.e - m); }
        if (t + H1 - p.t >= cfg.maxHold || t === tEnd || idx[s] >= S.h1.length - 1) closeP(p, b.c, t); }
      // 新掛單（大週期 K 收完才算）
      while (hIdx[s] < S.HB.length - 1 && S.HB[hIdx[s] + 1].t + cfg.htf <= t + H1) hIdx[s]++;
      const hi = hIdx[s]; if (t < tStart || hi < 200) continue;
      if (cfg.htf === H4 && (t + H1) % (Q.chan ? D1 : H4) !== 0) continue;
      if (Q.slice) { const r = rankOf(S.base, t + H1); if (r < Q.slice[0] || r >= Q.slice[1]) continue; }
      if (Q.btcDay && btcD.get(dk(t + H1) - 1) !== true) continue;
      if (Q.top && rsOf(S.base, t + H1) >= Q.top) continue;
      if (Q.bot && botOf(S.base, t + H1) >= Q.bot) continue;
      if (pausedUntil > t) continue;
      for (const st of (Q.randEntry ? (rnd() < 0.05 ? randAt(S, dk(t), Q) : []) : Q.chan ? chanAt(S, dk(t), Q) : Q.pump ? pumpAt(S, hi, Q) : Q.brk ? brkAt(S, hi, Q) : Q.sweep ? sweepAt(S, hi, Q) : setupsAt(S.HB, S.P, hi, Q))) {
        let side = st.side, price = st.price;
        if (Q.trend) { const up = S.HB[hi].c > S.ema[hi]; if ((side === "long") !== (Q.counter ? !up : up)) continue; }
        if (Q.sideOnly && side !== Q.sideOnly) continue;
        if (BT && (side === "long") !== btcUp(t)) continue;
        if (Q.rs) { const sg = strong(s, t); if (sg == null || (side === "long") !== sg) continue; }
        if (Q.randomDir && rnd() < 0.5) { side = side === "long" ? "short" : "long"; price = 2 * S.HB[hi].c - price; }
        if (orders.some(o => o.s === s && !o.done && o.side === side && Math.abs(o.price - price) / price < 0.001)) continue;
        if (orders.filter(o => !o.done).length >= cfg.maxOpen * 2) break;
        orders.push({ s, side, price, t0: t + H1, mkt: st.mkt, rK: Q.atrK ? Q.atrK * S.P.atr[hi] : null, stopP: st.stopP ? (side === "long" ? st.stopP : null) : null }); }
    }
    for (let k = orders.length - 1; k >= 0; k--) if (orders[k].done) orders.splice(k, 1);
  }
  function at(p, k) { return p.e + p.dir * k * p.r; }
  function hOpen(p, x, f, extra = {}) { p.hg = { x, q: p.qty * p.left * f, ...extra }; p.hN = (p.hN || 0) + 1; p.hC = (p.hC || 0) + x * p.qty * p.left * f * p.cost * Q.costK; }
  function hClose(p, x) { const g = -p.dir * (x - p.hg.x) * p.hg.q; p.hP = (p.hP || 0) + g; p.hg = null; }
  // 同一根 K 內無法分辨先後，一律取對套保較不利的一邊
  function overlay(p, b, t, S) {
    const o = Q.ov, k = o.k ?? 0.5, up = p.dir > 0, best = up ? b.h : b.l, worst = up ? b.l : b.h, d = p.dir;
    if (p.hit >= 1 && o.type !== "wick") { if (p.hg) hClose(p, d * (b.o - at(p, o.back ?? k)) > 0 ? b.o : at(p, o.back ?? k)); return; }
    const reach = (x, lv) => d * (x - lv) >= 0, seen = p.seen; // seen＝前面的 K 已經賺到 k
    if (o.type === "give") { // 回吐才保護
      if (p.hg) { if (reach(best, at(p, k))) hClose(p, reach(b.o, at(p, k)) ? b.o : at(p, k)); }
      else if (seen && !p.cut && !reach(worst, at(p, 0.2))) { const x = reach(b.o, at(p, 0.2)) ? at(p, 0.2) : b.o; if (o.cut) { p.real += d * (x - p.e) * p.qty * p.left * o.f; p.left *= 1 - o.f; p.cut = 1; } else hOpen(p, x, o.f); }
    }
    if (o.type === "be" && seen) p.stop = up ? Math.max(p.stop, p.e) : Math.min(p.stop, p.e);
    if (o.type === "part" && !p.cut && reach(best, at(p, k))) { const x = reach(b.o, at(p, k)) ? b.o : at(p, k); p.real += d * (x - p.e) * p.qty / 3; p.left -= 1 / 3; p.cut = 1; }
    if (o.type === "loss") {
      if (p.hg) { if (reach(best, p.e)) hClose(p, reach(b.o, p.e) ? b.o : p.e); }
      else if (!p.cut && !reach(worst, at(p, -k))) { const x = reach(b.o, at(p, -k)) ? at(p, -k) : b.o; if (o.cut) { p.real += d * (x - p.e) * p.qty * p.left * o.f; p.left *= 1 - o.f; p.cut = 1; } else hOpen(p, x, o.f); }
    }
    if (o.type === "wick") {
      if (p.hg) { const h = p.hg; if (reach(best, h.stop)) hClose(p, reach(b.o, h.stop) ? b.o : h.stop); else if (!reach(worst, h.tgt)) hClose(p, h.tgt); else if (t - h.t >= 3 * D1) hClose(p, b.c); }
      else if (reach(b.c, at(p, k))) { let j = hIdx[p.s]; while (j < S.HB.length - 1 && S.HB[j + 1].t + H4 <= t) j++; if (j > 200) {
        const W = S.HB.slice(j - 299 < 0 ? 0 : j - 299, j + 1), WA = S.P.atr.slice(j - 299 < 0 ? 0 : j - 299, j + 1), rg = b.h - b.l, wk = up ? b.h - Math.max(b.o, b.c) : Math.min(b.o, b.c) - b.l;
        const ks = msnr(W, WA).filter(L => L.kind === (up ? "res" : "sup")); if (rg > 0 && wk / rg >= 0.5 && ks.some(L => up ? b.h >= L.p && b.c < L.p : b.l <= L.p && b.c > L.p)) { const st = best + d * 0.15 * S.P.atr[j]; hOpen(p, b.c, o.f, { stop: st, tgt: b.c - d * 2 * Math.abs(st - b.c), t }); } } }
    }
    if (reach(best, at(p, k))) p.seen = 1;
  }
  function closeP(p, x, t) {
    if (p.hg) hClose(p, x);
    const fund = p.dir * fundOf(per[p.s].base, p.t, t) * p.e * p.qty * (p.left + 1) / 2; const pnl = (p.hP || 0) - (p.hC || 0) + p.real + p.dir * (x - p.e) * p.qty * p.left - fund - p.cost * Q.costK * p.e * p.qty, rawPnl = pnl + p.cost * Q.costK * p.e * p.qty;
    usd += pnl; peak = Math.max(peak, usd); const R = pnl / p.risk;
    trades.push({ t: p.t, R, rawR: rawPnl / p.risk, cR: p.cost * Q.costK * p.e * p.qty / p.risk, base: per[p.s].base, side: p.side, tx: t, fR: fund / p.risk, pnl, hN: p.hN || 0, hR: ((p.hP || 0) - (p.hC || 0)) / p.risk, seen: p.seen }); curve.push([t, usd]);
    streak = pnl < 0 ? streak + 1 : 0;
    if (streak >= 5 || (peak - usd) / peak >= 0.2) { pausedUntil = t + 3 * D1; streak = 0; peak = usd; }
    const k = open.indexOf(p); if (k >= 0) open.splice(k, 1);
  }
  return { trades, usd, tStart, curve };
}
function midOf(S, d, n) { const m = dayMap[S.base].get(d); if (!m || m.i < n) return null; let hi = -Infinity, lo = Infinity; for (let j = m.i - n + 1; j <= m.i; j++) { hi = Math.max(hi, S.d1[j].h); lo = Math.min(lo, S.d1[j].l); } return (hi + lo) / 2; }
function randAt(S, d, Q) { const m = dayMap[S.base].get(d), mid = m && m.i > Q.chan ? midOf(S, d, Q.chan) : null; return mid && m.c > mid ? [{ side: "long", price: m.c, mkt: 1, stopP: mid }] : []; }
function chanAt(S, d, Q) { const n = Q.chan, m = dayMap[S.base].get(d); if (!m || m.i < n + 1) return []; let hi = -Infinity; for (let j = m.i - n; j < m.i; j++) hi = Math.max(hi, S.d1[j].h); return m.c > hi ? [{ side: "long", price: m.c, mkt: 1, stopP: midOf(S, d, n) }] : []; }
const stat = xs => { const n = xs.length, w = xs.filter(x => x.R > 0).length, s = xs.reduce((a, x) => a + x.R, 0); return { n, win: n ? Math.round(w / n * 100) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(1) }; };
const ddOf = (c, cap) => { let pk = cap, dd = 0; for (const [, u] of c) { pk = Math.max(pk, u); dd = Math.max(dd, (pk - u) / pk); } return +(dd * 100).toFixed(1); };
const maj = ["BTC", "ETH", "SOL"].map(c => SER[c]).filter(Boolean), alts = altC.map(c => SER[c]);
const now0 = SER.BTC.h1[0].t, nowZ = SER.BTC.h1.at(-1).t + H1, PER = MOCK ? [["前段", now0 + 60 * D1, now0 + (nowZ - now0) / 2], ["後段", now0 + (nowZ - now0) / 2, nowZ]] : [["前段", Date.UTC(2021, 0, 1), Date.UTC(2024, 3, 1)], ["後段", Date.UTC(2024, 3, 1), nowZ]];
const COMMON = { tol: 0.3, minD: 0.5, tpm: [1, 2, 3], costK: 1, noFib: 1, trend: 200, btcS: SER.BTC };
const C3 = { htf: H4, stopPct: 0.05, valid: 48 * H1, maxHold: 45 * D1, maxOpen: 3, cap: 2500 }, C5 = { ...C3, maxOpen: 5 }, CL = { ...C5, maxHold: 400 * D1 };
const go = (P, pi, q = {}) => { const r = runBook(P.cfg, P.ser, { ...COMMON, ...P.base, ...q, from: PER[pi][1], to: PER[pi][2] }), T = r.trades.sort((a, b) => a.t - b.t), g = T.reduce((a, x) => a + x.rawR, 0), c = T.reduce((a, x) => a + x.cR, 0); return { T, curve: r.curve, all: stat(T), dd: ddOf(r.curve, P.cfg.cap), usd: +r.usd.toFixed(0), be: c > 0 ? +(g / c).toFixed(2) : null, fR: T.length ? +(T.reduce((a, x) => a + x.fR, 0) / T.length).toFixed(3) : 0 }; };
const CH = { chan: 20, trend: 0, noTp: 1, sideOnly: "long" }, NC = [["通道 12 日", { chan: 12 }], ["通道 16 日", { chan: 16 }], ["通道 24 日", { chan: 24 }], ["通道 30 日", { chan: 30 }], ["最多 4 筆", { cfg: { maxOpen: 4 } }], ["最多 6 筆", { cfg: { maxOpen: 6 } }]];
const noES = { only: altC.filter(c => c !== "ETH" && c !== "SOL") }, W1 = { brk: 55, btcDay: 1, top: 10, atrK: 2, trail: 27, noTp: 1, sideOnly: "long" };
const LS = [["只做多", { sideOnly: "long" }], ["只做空", { sideOnly: "short" }]];
const BUD = +(process.env.BUDGET || (MOCK ? 0.25 : 17)), TOP = 12;
const mergeQ = (...qs) => { const o = {}; for (const q of qs) for (const [k, v] of Object.entries(q)) o[k] = k === "cfg" ? { ...(o.cfg || {}), ...v } : v; return o; };
const cart = (...ls) => ls.reduce((a, l) => a.flatMap(x => l.map(y => [...x, y])), [[]]);
let sd = 20261231; const rnd0 = () => (sd = sd * 16807 % 2147483647) / 2147483647; const shuffle = xs => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(rnd0() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
const LONGH = { maxHold: 400 * D1 };
const STOP = [["止損 3%", { cfg: { stopPct: 0.03 } }], ["止損 5%", { cfg: { stopPct: 0.05 } }], ["止損 8%", { cfg: { stopPct: 0.08 } }], ["止損 2 倍波動", { atrK: 2 }], ["止損 3 倍波動", { atrK: 3 }]];
const EXIT = [["停利 1／2／3R", { tpm: [1, 2, 3] }], ["停利 2／4／6R", { tpm: [2, 4, 6] }], ["不停利・跌破 20 根低點出場", { noTp: 1, trail: 20, cfg: LONGH }], ["不停利・跌破 55 根低點出場", { noTp: 1, trail: 55, cfg: LONGH }]];
const SIDE = [["", {}], ["只做多", { sideOnly: "long" }], ["只做空", { sideOnly: "short" }]];
const EX3 = [["停利 1／2／3R", { tpm: [1, 2, 3] }], ["不停利・跌破 10 根出場", { noTp: 1, trail: 10, cfg: LONGH }], ["不停利・跌破 20 根出場", { noTp: 1, trail: 20, cfg: LONGH }]], ST2 = STOP.slice(3);
const PUMPS = []; for (const [wl, w] of [["單根 4 小時", 1], ["近 24 小時", 6]]) for (const g of [0.10, 0.15, 0.20, 0.30]) PUMPS.push([`${wl}漲 ${g * 100}%`, { g, w }]);
const U = {
  急漲追多: { P: { cfg: C5, ser: alts, base: { sideOnly: "long" } }, minN: 60, bud: 24, dims: ["急漲條件", "放量", "幣池", "比特幣濾網", "順勢", "止損", "出場"], opts: [
    PUMPS.map(([l, p]) => [l, { _p: p }]), [["量 2 倍", { _v: 2 }], ["量 3 倍", { _v: 3 }], ["量 5 倍", { _v: 5 }]],
    [["全部幣", {}], ["前 30 大", { slice: [0, 30] }]], [["", {}], ["比特幣在均線上方", { btcReg: 1 }]], [["不看均線", { trend: 0 }], ["順 200 均線", { trend: 200 }]], ST2, EX3] },
  空頭放空: { P: { cfg: C5, ser: alts, base: { sideOnly: "short", btcReg: 1 } }, minN: 40, bud: 16, dims: ["進場", "順勢", "幣池", "強弱", "止損", "出場", "同時持倉"], opts: [
    [["跌破 20 根", { brk: 20 }], ["跌破 55 根", { brk: 55 }]], [["不看均線", { trend: 0 }], ["順 200 均線", { trend: 200 }]],
    [["全部幣", {}], ["前 20 大", { slice: [0, 20] }], ["前 30 大", { slice: [0, 30] }]], [["", {}], ["20 日最弱 10 名", { bot: 10 }], ["20 日最弱 20 名", { bot: 20 }]], ST2, EX3,
    [["最多 3 張", { cfg: { maxOpen: 3 } }], ["最多 5 張", { cfg: { maxOpen: 5 } }]]] },
};
const L = ["# 第八十七輪：急漲追多、空頭放空最弱幣", "", `跑於 ${new Date().toISOString().slice(0, 16)}（世界標準時間）。${coins.length} 個幣。前段 2021-01～2024-03、後段 2024-04～今，各從 2,500 美元起算，含資金費率。`, ""], OUT = { created: new Date().toISOString(), u: {} };
const slim = r => ({ n: r.all.n, win: r.all.win, avgR: r.all.avgR, usd: r.usd, dd: r.dd, be: r.be });
const rank = xs => { const o = xs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), r = []; o.forEach(([, i], k) => r[i] = k); return r; };
const corr = (a, b) => { const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let c = 0, va = 0, vb = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); va += (a[i] - ma) ** 2; vb += (b[i] - mb) ** 2; } return va && vb ? +(c / Math.sqrt(va * vb)).toFixed(2) : 0; };
const med = xs => xs.length ? +[...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)].toFixed(3) : 0;

for (const [un, { P, minN, opts, bud: bud0, dims }] of Object.entries(U)) {
  const combos = shuffle(cart(...opts)), t0 = Date.now(), res = [], bud = MOCK ? 0.3 : bud0;
  for (const c of combos) { if ((Date.now() - t0) / 6e4 > bud) break; const q = mergeQ(...c.map(x => x[1])); if (q._p) { q.pump = { ...q._p, vk: q._v }; delete q._p; delete q._v; } let a, b; try { a = slim(go(P, 0, q)); b = slim(go(P, 1, q)); } catch (e) { console.log("失敗", e.message); continue; } res.push({ lb: c.map(x => x[0] || "（不加）"), nm: c.map(x => x[0]).filter(Boolean).join("＋"), q, a, b }); if (res.length % 100 === 0) console.log(un, res.length, "/", combos.length, el()); }
  const win = r => r.avgR > 0 && r.usd > 2500, pass = (r, n) => r.n >= n && r.avgR > 0 && r.be >= 1.5 && r.dd <= 40;
  const V = res.filter(x => x.a.n >= 30 && x.b.n >= 30), sp = V.length > 5 ? corr(rank(V.map(x => x.a.avgR)), rank(V.map(x => x.b.avgR))) : 0;
  const pa = res.filter(x => pass(x.a, minN)).length, pb = res.filter(x => pass(x.b, 30)).length, both = res.filter(x => pass(x.a, minN) && pass(x.b, 30)), exp = res.length ? pa * pb / res.length : 0;
  L.push(`## ${un}`, "", `跑了 ${res.length}／${combos.length} 種（兩段都跑）。前段賺錢 ${(res.filter(x => win(x.a)).length / res.length * 100).toFixed(0)}%、後段賺錢 ${(res.filter(x => win(x.b)).length / res.length * 100).toFixed(0)}%、兩段都賺 ${(res.filter(x => win(x.a) && win(x.b)).length / res.length * 100).toFixed(0)}%。`, `前後段平均R 的排名相關：${sp}（0＝毫無持續性，1＝完全一致）。`, `兩段都過門檻：${both.length} 種；若兩段互不相關，期望 ${exp.toFixed(0)} 種。`, "", "### 逐個選項（兩段都賺的比例，由高到低）", "", "| 類別 | 選項 | 組數 | 前段平均R 中位 | 後段平均R 中位 | 兩段都賺 | 兩段都過門檻 |", "|---|---|---|---|---|---|---|");
  const feat = [];
  dims.forEach((dn, d) => { const g = {}; for (const x of res) (g[x.lb[d]] ||= []).push(x); for (const [k, xs] of Object.entries(g)) feat.push({ dn, k, n: xs.length, ma: med(xs.map(x => x.a.avgR)), mb: med(xs.map(x => x.b.avgR)), w: +(xs.filter(x => win(x.a) && win(x.b)).length / xs.length * 100).toFixed(0), p: +(xs.filter(x => pass(x.a, minN) && pass(x.b, 30)).length / xs.length * 100).toFixed(0) }); });
  feat.sort((x, y) => y.w - x.w).forEach(f => L.push(`| ${f.dn} | ${f.k} | ${f.n} | ${f.ma} | ${f.mb} | ${f.w}% | ${f.p}% |`));
  both.sort((x, y) => Math.min(y.a.usd, y.b.usd) - Math.min(x.a.usd, x.b.usd)); const top = both.slice(0, 8);
  L.push("", "### 兩段都過門檻的前 8 名（依兩段中較差那段的期末金額排序）", "", "| 做法 | 前段 筆／勝率／平均R／期末／回落 | 後段 筆／勝率／平均R／期末／回落 | 成本加倍 平均R（前／後） | 扣掉最賺 2 個幣 平均R（前／後） | 最賺 2 個幣 |", "|---|---|---|---|---|---|");
  const row = r => `${r.n}／${r.win}%／${r.avgR}／${r.usd}／${r.dd}%`;
  for (const x of top) { const ex = [0, 1].map(i => { const T = go(P, i, x.q).T, by = {}; for (const t of T) by[t.base] = (by[t.base] || 0) + t.R; const t2 = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(z => z[0]), R = T.filter(t => !t2.includes(t.base)); return [R.length ? +(R.reduce((s, t) => s + t.R, 0) / R.length).toFixed(3) : 0, t2.join("、")]; }), c2 = [0, 1].map(i => go(P, i, { ...x.q, costK: 2 }).all.avgR);
    x.c2 = c2; x.ex = ex; L.push(`| ${x.nm} | ${row(x.a)} | ${row(x.b)} | ${c2.join("／")} | ${ex.map(e => e[0]).join("／")} | ${ex.map(e => e[1]).join("；")} |`); }
  L.push(""); OUT.u[un] = { ran: res.length, total: combos.length, sp, both: both.length, exp: +exp.toFixed(1), feat, top: top.map(({ nm, q, a, b, c2, ex }) => ({ nm, q, a, b, c2, ex })), all: res.map(x => [x.nm, x.a.n, x.a.avgR, x.a.usd, x.a.dd, x.b.n, x.b.avgR, x.b.usd, x.b.dd]) };
}
await fs.writeFile("lab/results87.json", JSON.stringify(OUT)); await fs.writeFile("lab/report87.md", L.join("\n")); console.log(L.join("\n"));
