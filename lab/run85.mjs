// 策略實驗室 第八十五輪（12/31 三日復盤）：四個現行席位的正式體檢＋讓獲利跑的單要不要加保護＋小幣 B 替代案
// 規則會前寫死，不看結果再改：
//   ①四席位照 scripts/v2.mjs 現行規則原樣回測（小幣 B 從沒單獨測過）；鄰近參數每席 6 組；成本加倍；扣掉最賺 2 個幣。
//   ②對照組：同幣池、同濾網、同止損出場、同方向的「隨機時間進場」，筆數調到相近，各 20 次；主流幣另做隨機方向 20 次。
//   ③利潤保護：主流幣波段與小幣 A 各試 4 種（曾賺 1R／2R 後止損移到成本、賺 1R 先平三分之一、賺 2R 先平三分之一）。
//   ④小幣 B 替代案只有 3 個。合格＝兩段各至少 30 筆、平均R 都大於 0、兩平倍數至少 1.5、成本加倍仍正、鄰近過半兩段都正、贏過隨機進場中位數；而且期末或回落明顯優於現行才換。
//   ⑤四席位合起來的資金曲線、回落與每月損益相關。
// 注意：這兩段資料第八十四輪已看過，這一輪只能抓出不合格的，不能當成新的驗證。
import { execFileSync } from "node:child_process";
import { prep, levels as srLevels, fibAt, atr } from "../scripts/ta-core.mjs";
import fs from "node:fs/promises";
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
  else { const parts = []; await pool(yms, async ym => { try { const csv = await zipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${cn}USDT/1h/${cn}USDT-1h-${ym}.zip`, `/tmp/k85-${cn}-${ym}.zip`); if (!csv) { missing.push(cn + ym); return; } for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 8 || isNaN(+x[0])) continue; parts.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] }); } } catch (e) { missing.push(cn + ym); console.log("抓檔失敗", cn, ym, e.message); } }, 8); parts.sort((a, b) => a.t - b.t); k = parts.filter((x, i) => !i || x.t !== parts[i - 1].t); }
  FO[cn] = { fr: {} }; if (!MOCK && k.length) await pool(yms, async ym => { try { const csv = await zipCsv(`https://data.binance.vision/data/futures/um/monthly/fundingRate/${cn}USDT/${cn}USDT-fundingRate-${ym}.zip`, `/tmp/f85-${cn}-${ym}.zip`); if (!csv) return; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0]) || !x[0]) continue; const d = dk(fixT(+x[0])); FO[cn].fr[d] = (FO[cn].fr[d] || 0) + (+x[2]) * 100; } } catch (e) {} }, 8);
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
function brkAt(S, hi, Q) { const n = Q.brk; if (hi < n + 1) return []; const b = S.HB[hi]; let mx = -Infinity, mn = Infinity; for (let k = hi - n; k < hi; k++) { mx = Math.max(mx, S.HB[k].h); mn = Math.min(mn, S.HB[k].l); } return b.c > mx ? [{ side: "long", price: b.c, mkt: 1 }] : b.c < mn ? [{ side: "short", price: b.c, mkt: 1 }] : []; }
function rndAt(S, hi, Q) { return Q._r() < Q.rndP ? [{ side: S.HB[hi].c > S.ema[hi] ? "long" : "short", price: S.HB[hi].c, mkt: 1 }] : []; }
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
  Q._r = rnd; const orders = [], open = [], trades = [];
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
      if (pausedUntil > t) continue;
      for (const st of (Q.randEntry ? (rnd() < 0.05 ? randAt(S, dk(t), Q) : []) : Q.chan ? chanAt(S, dk(t), Q) : Q.rndP ? rndAt(S, hi, Q) : Q.brk ? brkAt(S, hi, Q) : Q.sweep ? sweepAt(S, hi, Q) : setupsAt(S.HB, S.P, hi, Q))) {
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
const mergeQ = (...qs) => { const o = {}; for (const q of qs) for (const [k, v] of Object.entries(q)) o[k] = k === "cfg" ? { ...(o.cfg || {}), ...v } : v; return o; };
const NR = MOCK ? 3 : 20, LONGH = { maxHold: 400 * D1 }, AL = { btcReg: 1, top: 10, sideOnly: "long", trend: 200, atrK: 3 };
const nb = (...xs) => xs;
const SEATS = {
  btcLong: { nm: "主流幣波段", P: { cfg: C3, ser: maj, base: {} }, q: { brk: 55, trend: 200, atrK: 3, noTp: 1, trail: 20, cfg: { ...LONGH, maxOpen: 1 } },
    near: nb(["突破 44 根", { brk: 44 }], ["突破 66 根", { brk: 66 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["跌破 16 根", { trail: 16 }], ["跌破 24 根", { trail: 24 }]) },
  btcShort: { nm: "主流幣突破", P: { cfg: C3, ser: maj, base: {} }, q: { brk: 55, trend: 200, atrK: 3, cfg: { maxOpen: 3 } },
    near: nb(["突破 44 根", { brk: 44 }], ["突破 66 根", { brk: 66 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["停利 0.8／1.6／2.4R", { tpm: [0.8, 1.6, 2.4] }], ["停利 1.2／2.4／3.6R", { tpm: [1.2, 2.4, 3.6] }]) },
  altA: { nm: "小幣 A", P: { cfg: C5, ser: alts, base: {} }, q: { ...AL, brk: 55, slice: [0, 20], noTp: 1, trail: 20, cfg: { ...LONGH, maxOpen: 5 } },
    near: nb(["突破 44 根", { brk: 44 }], ["突破 66 根", { brk: 66 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["跌破 16 根", { trail: 16 }], ["跌破 24 根", { trail: 24 }]) },
  altB: { nm: "小幣 B", P: { cfg: C3, ser: alts, base: {} }, q: { ...AL, brk: 100, slice: [0, 10], cfg: { maxOpen: 3 } },
    near: nb(["突破 80 根", { brk: 80 }], ["突破 120 根", { brk: 120 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["停利 0.8／1.6／2.4R", { tpm: [0.8, 1.6, 2.4] }], ["停利 1.2／2.4／3.6R", { tpm: [1.2, 2.4, 3.6] }]) },
};
const bB = SEATS.altB.P;
const CAND = {
  c1: { nm: "替代一：前 10 大、突破 100 根、停利 2／4／6R、最多 3 張", P: bB, q: { ...AL, brk: 100, slice: [0, 10], tpm: [2, 4, 6], cfg: { maxOpen: 3 } }, near: nb(["突破 80 根", { brk: 80 }], ["突破 120 根", { brk: 120 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["停利 1.6／3.2／4.8R", { tpm: [1.6, 3.2, 4.8] }], ["停利 2.4／4.8／7.2R", { tpm: [2.4, 4.8, 7.2] }]) },
  c2: { nm: "替代二：前 10 大、突破 100 根、不停利跌破 20 根出場、最多 3 張", P: bB, q: { ...AL, brk: 100, slice: [0, 10], noTp: 1, trail: 20, cfg: { ...LONGH, maxOpen: 3 } }, near: nb(["突破 80 根", { brk: 80 }], ["突破 120 根", { brk: 120 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["跌破 16 根", { trail: 16 }], ["跌破 24 根", { trail: 24 }]) },
  c3: { nm: "替代三：前 20 大、突破 100 根、停利 1／2／3R、最多 5 張", P: bB, q: { ...AL, brk: 100, slice: [0, 20], cfg: { maxOpen: 5 } }, near: nb(["突破 80 根", { brk: 80 }], ["突破 120 根", { brk: 120 }], ["止損 2.4 倍", { atrK: 2.4 }], ["止損 3.6 倍", { atrK: 3.6 }], ["停利 0.8／1.6／2.4R", { tpm: [0.8, 1.6, 2.4] }], ["停利 1.2／2.4／3.6R", { tpm: [1.2, 2.4, 3.6] }]) },
};
const slim = r => ({ n: r.all.n, win: r.all.win, avgR: r.all.avgR, usd: r.usd, dd: r.dd, be: r.be, fR: r.fR });
const row = r => `${r.n}／${r.win}%／${r.avgR}／${r.usd}／${r.dd}%`;
const pct = (xs, v) => Math.round(xs.filter(x => x < v).length / xs.length * 100), medn = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const exTop = T => { const by = {}; for (const t of T) by[t.base] = (by[t.base] || 0) + t.R; const t2 = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(z => z[0]), R = T.filter(t => !t2.includes(t.base)); return [R.length ? +(R.reduce((s, t) => s + t.R, 0) / R.length).toFixed(3) : 0, t2.join("、")]; };
const L = ["# 第八十五輪：四個現行席位體檢、利潤保護、小幣 B 替代案", "", `跑於 ${new Date().toISOString().slice(0, 16)}（世界標準時間）。${coins.length} 個幣。前段 2021-01～2024-03、後段 2024-04～今，各從 2,500 美元起算，含資金費率。`, ""], OUT = { created: new Date().toISOString(), r: {} };
const KEEP = {};
function exam(key, X) {
  const o = { nm: X.nm, seg: [], c2: [], near: [], rnd: [], dir: [], ex: [], yr: [] };
  for (const i of [0, 1]) {
    const g = go(X.P, i, X.q); (KEEP[key] ||= [])[i] = g; o.seg[i] = slim(g); o.ex[i] = exTop(g.T); o.c2[i] = go(X.P, i, mergeQ(X.q, { costK: 2 })).all.avgR;
    const y = {}; for (const t of g.T) { const k = new Date(t.t).getUTCFullYear(); (y[k] ||= []).push(t.R); } o.yr[i] = Object.entries(y).map(([k, v]) => `${k} 年 ${v.length} 筆 ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)}R`).join("、");
    // 隨機時間進場：先調機率讓筆數接近，再跑 NR 次
    let p = 0.05; for (let k = 0; k < 5; k++) { const n = go(X.P, i, mergeQ(X.q, { rndP: p, seed: 99 + k })).all.n; if (!n) { p = Math.min(1, p * 3); continue; } if (Math.abs(n / g.all.n - 1) < 0.08) break; p = Math.max(0.001, Math.min(1, p * (g.all.n / n) ** 1.3)); }
    const rs = Array.from({ length: NR }, (_, k) => slim(go(X.P, i, mergeQ(X.q, { rndP: p, seed: 1000 + k * 77 }))));
    o.rnd[i] = { p: +p.toFixed(4), n: medn(rs.map(x => x.n)), med: medn(rs.map(x => x.avgR)), usd: medn(rs.map(x => x.usd)), pr: pct(rs.map(x => x.avgR), g.all.avgR), pu: pct(rs.map(x => x.usd), g.usd) };
    if (X.P.ser === maj) { const ds = Array.from({ length: NR }, (_, k) => go(X.P, i, mergeQ(X.q, { randomDir: 1, seed: 2000 + k * 77 })).all.avgR); o.dir[i] = { med: medn(ds), pr: pct(ds, g.all.avgR) }; }
  }
  for (const [n, q] of X.near) o.near.push([n, slim(go(X.P, 0, mergeQ(X.q, q))), slim(go(X.P, 1, mergeQ(X.q, q)))]);
  o.nok = o.near.filter(x => x[1].avgR > 0 && x[2].avgR > 0).length;
  const f = []; [0, 1].forEach(i => { const s = o.seg[i], w = i ? "後段" : "前段"; if (s.n < 30) f.push(w + "不到 30 筆"); if (s.avgR <= 0) f.push(w + "平均R 不為正"); if (!(s.be >= 1.5)) f.push(w + "兩平倍數不到 1.5"); if (o.c2[i] <= 0) f.push(w + "成本加倍轉負"); if (s.avgR <= o.rnd[i].med) f.push(w + "沒贏過隨機進場中位"); if (o.dir[i] && s.avgR <= o.dir[i].med) f.push(w + "沒贏過隨機方向中位"); });
  if (o.nok * 2 <= o.near.length) f.push("鄰近沒過半"); o.fail = f; OUT.r[key] = o;
  L.push(`### ${X.nm}：${f.length ? "不合格（" + f.join("、") + "）" : "全部關卡通過"}`, "", "| 項目 | 前段 | 後段 |", "|---|---|---|", `| 筆／勝率／平均R／期末／回落 | ${o.seg.map(row).join(" | ")} |`, `| 兩平倍數 | ${o.seg.map(s => s.be).join(" | ")} |`, `| 每筆資金費率（R） | ${o.seg.map(s => s.fR).join(" | ")} |`, `| 成本加倍平均R | ${o.c2.join(" | ")} |`, `| 扣掉最賺 2 個幣 | ${o.ex.map(e => e[0] + "（" + e[1] + "）").join(" | ")} |`, `| 隨機時間進場 中位平均R／中位期末／我們贏過的比例（平均R、期末） | ${o.rnd.map(r => `${r.med}／${r.usd}／${r.pr}%、${r.pu}%（${r.n} 筆）`).join(" | ")} |`, ...(o.dir.length ? [`| 隨機方向 中位／我們贏過的比例 | ${o.dir.map(d => `${d.med}／${d.pr}%`).join(" | ")} |`] : []), `| 逐年 | ${o.yr.join(" | ")} |`, ...o.near.map(x => `| 鄰近：${x[0]} | ${row(x[1])} | ${row(x[2])} |`), ""); console.log(X.nm, f.join("、") || "通過", el());
}
L.push("## 一、四個現行席位", ""); for (const [k, X] of Object.entries(SEATS)) exam(k, X);
L.push("## 二、小幣 B 替代案", ""); for (const [k, X] of Object.entries(CAND)) exam(k, X);
L.push("## 三、利潤保護（讓獲利跑的兩席）", "", "| 席位與做法 | 前段 筆／勝率／平均R／期末／回落 | 後段 | 曾賺 1R 以上、最後虧超過 0.1R 的筆數（前／後） |", "|---|---|---|---|");
const OV = [["現行（不加保護）", { type: "none", k: 1 }], ["賺到 1R 後止損移到成本", { type: "be", k: 1 }], ["賺到 2R 後止損移到成本", { type: "be", k: 2 }], ["賺到 1R 先平三分之一", { type: "part", k: 1 }], ["賺到 2R 先平三分之一", { type: "part", k: 2 }]]; OUT.ov = [];
for (const k of ["btcLong", "altA"]) for (const [n, ov] of OV) { const g = [0, 1].map(i => go(SEATS[k].P, i, mergeQ(SEATS[k].q, { ov }))), gb = g.map(x => `${x.T.filter(t => t.seen && t.R < -0.1).length}`), s = g.map(slim); OUT.ov.push([k, n, ...s, gb]); L.push(`| ${SEATS[k].nm}：${n} | ${row(s[0])} | ${row(s[1])} | ${gb.join("／")}${ov.k === 2 ? "（這列以 2R 計）" : ""} |`); }
L.push("", "## 四、四席位合起來（各 2,500，共 10,000）", "", "| 組合 | 前段 期末／回落 | 後段 期末／回落 |", "|---|---|---|");
const combo = (ks, i) => { const ev = ks.flatMap((k, j) => KEEP[k][i].curve.map(([t, u]) => [t, j, u])).sort((a, b) => a[0] - b[0]), cur = ks.map(() => 2500); let pk = 2500 * ks.length, dd = 0; for (const [, j, u] of ev) { cur[j] = u; const s = cur.reduce((a, b) => a + b, 0); pk = Math.max(pk, s); dd = Math.max(dd, (pk - s) / pk); } return `${cur.reduce((a, b) => a + b, 0).toFixed(0)}／${(dd * 100).toFixed(1)}%`; };
const SK = Object.keys(SEATS); for (const [n, ks] of [["現行四席", SK], ["小幣 B 換替代一", ["btcLong", "btcShort", "altA", "c1"]], ["小幣 B 換替代二", ["btcLong", "btcShort", "altA", "c2"]], ["小幣 B 換替代三", ["btcLong", "btcShort", "altA", "c3"]], ["只看主流幣兩席", ["btcLong", "btcShort"]], ["只看小幣兩席", ["altA", "altB"]]]) L.push(`| ${n} | ${combo(ks, 0)} | ${combo(ks, 1)} |`);
const mon = (k, i) => { const m = {}; for (const t of KEEP[k][i].T) { const q = new Date(t.tx).toISOString().slice(0, 7); m[q] = (m[q] || 0) + t.R; } return m; };
const cor = (a, b) => { const ks = [...new Set([...Object.keys(a), ...Object.keys(b)])], x = ks.map(k => a[k] || 0), y = ks.map(k => b[k] || 0), mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length; let c = 0, u = 0, v = 0; x.forEach((_, i) => { c += (x[i] - mx) * (y[i] - my); u += (x[i] - mx) ** 2; v += (y[i] - my) ** 2; }); return (c / Math.sqrt(u * v)).toFixed(2); };
L.push("", "每月損益相關（1＝同漲同跌，0＝互不相關）", "", "| 兩席 | 前段 | 後段 |", "|---|---|---|"); for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) L.push(`| ${SEATS[SK[a]].nm}與${SEATS[SK[b]].nm} | ${[0, 1].map(i => cor(mon(SK[a], i), mon(SK[b], i))).join(" | ")} |`);
// 附帶：確認機器人能不能抓到 BingX 資金費率（公開資料、免金鑰），供實單帳本補扣資金費率
if (!MOCK) for (const s of ["ETH-USDT", "STRK-USDT"]) try { const r = await fetch(`https://open-api.bingx.com/openApi/swap/v2/quote/fundingRate?symbol=${s}&limit=100`), j = await r.json(), d = j.data || []; console.log("資金費率測試", s, r.status, j.code, d.length, JSON.stringify(d.slice(0, 3)), JSON.stringify(d.slice(-1))); } catch (e) { console.log("資金費率測試失敗", s, e.message); }
await fs.writeFile("lab/results85.json", JSON.stringify(OUT)); await fs.writeFile("lab/report85.md", L.join("\n")); console.log(L.join("\n"), "\n", el());
