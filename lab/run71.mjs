// 策略實驗室 第六十七輪（12/25 CEO：新辦公室「插針獵人」規則回測，不佔每日會名額）
// 規則與 scripts/v2.mjs 完全相同（會前寫死）：SNR 收盤關鍵位（第五十四輪定義＋碰 ≥2 次的高低點群聚）與自家斐波數值
//   （回撤 0.5／0.618／0.786／0.886、越過起點延伸 −0.277／−0.5／−0.618）距離 ≤0.3×ATR 處預掛限價單接插針；離現價 ≥0.5×ATR、≤6×ATR；同方向最多 2 張。
// 四個子帳戶各 2,500 美元、每筆風險 2%（複利）、TP1＝1R 平 1/3 移保本、TP2＝2R 平 1/3、TP3＝3R 全平；熔斷連虧 5 筆或回落 20% 停 3 天。
//   btcLong：4h 關鍵位、價格止損 10%、掛單 48h、最長 45 天、最多 2 張（套保不回測，另列說明）
//   btcShort：1h 關鍵位、價格止損 1%、掛單 6h、最長 1 天、最多 2 張
//   altA：1h 關鍵位、價格止損 10%、掛單 12h、最長 7 天、最多 5 張
//   altB：1h 關鍵位、價格止損 0.5%、掛單 3h、最長 1 天、最多 5 張
// 限制：歷史只有 1 小時 K（Yahoo 730 天），實盤用 15 分 K 成交，這裡用 1 小時 K 判斷成交與出場（同一根碰到停損與停利算停損＝保守）。資金費率未計。
// 成本：BTC／ETH／SOL 0.14%，其他 0.25%（來回）。樣本內 65%／樣本外 35%。
// 判定（審查表）：樣本內外各 ≥30 筆且平均R 都 >0；損益兩平成本倍數 ≥1.5；鄰近（重疊距離、最小距離、TP 倍數 ±20%）過半兩段都正；贏過隨機方向；
//   另列「只用 SNR（不要求斐波重疊）」「只用斐波（不要求 SNR）」看重疊有沒有加分。
import fs from "node:fs/promises";
import { prep, levels as srLevels, fibAt, atr } from "../scripts/ta-core.mjs";
const UA = { "User-Agent": "Mozilla/5.0" };
const H1 = 36e5, H4 = 4 * H1, D1 = 864e5, SPLIT = 0.65;
async function yahoo(sym, interval, range) {
  if (process.env.MOCK) { let s = sym.length * 97 + interval.length; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const dt = interval === "5m" ? 3e5 : 36e5, n = interval === "5m" ? 16000 : 12000, out = []; let p = 100; const t0 = Math.floor(Date.now() / 864e5) * 864e5 - n * dt; for (let i = 0; i < n; i++) { const t = t0 + i * dt, wd = new Date(t).getUTCDay(); if (wd === 6) continue; const sg = dt === 3e5 ? 0.0012 : 0.004, o = p, c = o * (1 + (rnd() - 0.49) * sg); out.push({ t, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.3), l: Math.min(o, c) * (1 - rnd() * sg * 0.3), c }); p = c; } return out; }
  for (const host of ["query1", "query2"]) {
    try {
      const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${interval}&range=${range}&includePrePost=true`, { headers: UA });
      if (!r.ok) { console.log("yahoo", sym, interval, host, r.status); continue; }
      const res = (await r.json()).chart?.result?.[0]; if (!res) continue;
      const q = res.indicators.quote[0], out = [];
      res.timestamp.forEach((t, i) => { if ([q.open[i], q.high[i], q.low[i], q.close[i]].every(v => v != null)) out.push({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] }); });
      return out;
    } catch (e) { console.log("yahoo 失敗", sym, e.message); }
  }
  return [];
}

const agg = (B, dt) => { const m = new Map(); for (const b of B) { const k = Math.floor(b.t / dt) * dt; const g = m.get(k); if (!g) m.set(k, { t: k, o: b.o, h: b.h, l: b.l, c: b.c, v: 1 }); else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; } } return [...m.values()].sort((a, b) => a.t - b.t); };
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
function runBook(cfg, series, Q) {
  cfg = { ...cfg, ...(Q.cfg || {}) }; if (Q.only) series = series.filter(S => Q.only.includes(S.base));
  // 事件：每根 1h 執行 K 依時間合併
  const per = series.map(S => { const HB = cfg.htf === H4 ? S.h4 : S.h1, P = prep(HB, cfg.htf); return { ...S, HB, P, ema: emaArr(HB.map(b => b.c), Q.trend || 200) }; });
  const times = [...new Set(per.flatMap(S => S.h1.map(b => b.t)))].sort((a, b) => a - b);
  const idx = per.map(() => 0), hIdx = per.map(() => 0), rk = per.map(() => 0);
  const BT = Q.btcReg && Q.btcS ? { B: Q.btcS.h4, ema: emaArr(Q.btcS.h4.map(b => b.c), 200), i: 0 } : null;
  const btcUp = t => { while (BT.i < BT.B.length - 1 && BT.B[BT.i + 1].t + H4 <= t + H1) BT.i++; return BT.B[BT.i].c > BT.ema[BT.i]; };
  const LB = Q.rsBars || Math.round(20 * D1 / cfg.htf);
  const strong = (s, t) => { const rs = []; for (let k = 0; k < per.length; k++) { const HB = per[k].HB; while (rk[k] < HB.length - 1 && HB[rk[k] + 1].t + cfg.htf <= t + H1) rk[k]++; if (rk[k] >= LB && HB[rk[k]].t + cfg.htf * 3 > t) rs.push([k, HB[rk[k]].c / HB[rk[k] - LB].c - 1]); } rs.sort((a, b) => b[1] - a[1]); const p = rs.findIndex(x => x[0] === s); return p < 0 ? null : p < rs.length / 2; };
  let usd = cfg.cap, peak = cfg.cap, streak = 0, pausedUntil = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const orders = [], open = [], trades = [];
  const tStart = times[Math.min(times.length - 1, 400)];
  for (const t of times) {
    for (let s = 0; s < per.length; s++) {
      const S = per[s]; while (idx[s] < S.h1.length && S.h1[idx[s]].t < t) idx[s]++;
      const b = S.h1[idx[s]]; if (!b || b.t !== t) continue;
      // 掛單成交
      for (const o of orders) { if (o.s !== s || o.done) continue; if (t >= o.t0 + cfg.valid) { o.done = 1; continue; }
        if (o.mkt || (o.side === "long" ? b.l <= o.price : b.h >= o.price)) { o.done = 1;
          if (open.length >= cfg.maxOpen || open.some(p => p.s === s)) continue;
          const e = o.mkt ? b.o : o.side === "long" ? Math.min(b.o, o.price) : Math.max(b.o, o.price), dir = o.side === "long" ? 1 : -1, r = e * cfg.stopPct, risk = usd * 0.02;
          const p = { s, side: o.side, dir, e, r, stop: e - dir * r, tp: Q.tpm.map(m => e + dir * m * r), hit: 0, left: 1, real: 0, qty: risk / r, risk, t, cost: S.cost };
          if (dir > 0 ? b.l <= p.stop : b.h >= p.stop) { closeP(p, p.stop, t); continue; } // 成交當根就碰止損
          open.push(p); } }
      // 持倉
      for (const p of [...open]) { if (p.s !== s || p.t === t) continue;
        if (p.dir > 0 ? b.l <= p.stop : b.h >= p.stop) { closeP(p, p.dir > 0 ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop), t); continue; }
        let done = false;
        while (p.hit < 3 && (p.dir > 0 ? b.h >= p.tp[p.hit] : b.l <= p.tp[p.hit])) { const x = p.tp[p.hit];
          if (p.hit < 2) { p.real += p.dir * (x - p.e) * p.qty / 3; p.left -= 1 / 3; p.hit++; if (p.hit === 1) p.stop = p.e; }
          else { p.hit = 3; closeP(p, x, t); done = true; break; } }
        if (done) continue;
        if (t + H1 - p.t >= cfg.maxHold) closeP(p, b.c, t); }
      // 新掛單（大週期 K 收完才算）
      while (hIdx[s] < S.HB.length - 1 && S.HB[hIdx[s] + 1].t + cfg.htf <= t + H1) hIdx[s]++;
      const hi = hIdx[s]; if (t < tStart || hi < 200) continue;
      if (cfg.htf === H4 && (t + H1) % H4 !== 0) continue;
      if (pausedUntil > t) continue;
      for (const st of (Q.brk ? brkAt(S, hi, Q) : Q.sweep ? sweepAt(S, hi, Q) : setupsAt(S.HB, S.P, hi, Q))) {
        let side = st.side, price = st.price;
        if (Q.trend) { const up = S.HB[hi].c > S.ema[hi]; if ((side === "long") !== (Q.counter ? !up : up)) continue; }
        if (Q.sideOnly && side !== Q.sideOnly) continue;
        if (BT && (side === "long") !== btcUp(t)) continue;
        if (Q.rs) { const sg = strong(s, t); if (sg == null || (side === "long") !== sg) continue; }
        if (Q.randomDir && rnd() < 0.5) { side = side === "long" ? "short" : "long"; price = 2 * S.HB[hi].c - price; }
        if (orders.some(o => o.s === s && !o.done && o.side === side && Math.abs(o.price - price) / price < 0.001)) continue;
        if (orders.filter(o => !o.done).length >= cfg.maxOpen * 2) break;
        orders.push({ s, side, price, t0: t + H1, mkt: st.mkt }); }
    }
    if (orders.length > 4000) orders.splice(0, orders.length - 2000);
  }
  function closeP(p, x, t) {
    const pnl = p.real + p.dir * (x - p.e) * p.qty * p.left - p.cost * Q.costK * p.e * p.qty, rawPnl = pnl + p.cost * Q.costK * p.e * p.qty;
    usd += pnl; peak = Math.max(peak, usd); const R = pnl / p.risk;
    trades.push({ t: p.t, R, rawR: rawPnl / p.risk, cR: p.cost * Q.costK * p.e * p.qty / p.risk, base: per[p.s].base, side: p.side });
    streak = pnl < 0 ? streak + 1 : 0;
    if (streak >= 5 || (peak - usd) / peak >= 0.2) { pausedUntil = t + 3 * D1; streak = 0; peak = usd; }
    const k = open.indexOf(p); if (k >= 0) open.splice(k, 1);
  }
  return { trades, usd, tStart };
}
const stat = xs => { const n = xs.length, w = xs.filter(x => x.R > 0).length, s = xs.reduce((a, x) => a + x.R, 0); return { n, win: n ? Math.round(w / n * 100) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(1) }; };
const ddPct = (xs, cap) => { let u = cap, pk = cap, dd = 0; for (const x of xs) { u *= 1 + 0.02 * x.R; pk = Math.max(pk, u); dd = Math.max(dd, (pk - u) / pk); } return +(dd * 100).toFixed(1); };
const CFG = { htf: H4, stopPct: 0.05, valid: 48 * H1, maxHold: 45 * D1, maxOpen: 5, cap: 2500 };
const ALT = [["ETH", "ETH-USD", 0.0014], ["SOL", "SOL-USD", 0.0014], ["XRP", "XRP-USD", 0.0025], ["BNB", "BNB-USD", 0.0025], ["DOGE", "DOGE-USD", 0.0025], ["LINK", "LINK-USD", 0.0025], ["LTC", "LTC-USD", 0.0025], ["AVAX", "AVAX-USD", 0.0025], ["NEAR", "NEAR-USD", 0.0025], ["ZEC", "ZEC-USD", 0.0025], ["UNI", "UNI7083-USD", 0.0025], ["ADA", "ADA-USD", 0.0025], ["DOT", "DOT-USD", 0.0025], ["TRX", "TRX-USD", 0.0025], ["BCH", "BCH-USD", 0.0025], ["XLM", "XLM-USD", 0.0025], ["AAVE", "AAVE-USD", 0.0025], ["HBAR", "HBAR-USD", 0.0025], ["ATOM", "ATOM-USD", 0.0025], ["FIL", "FIL-USD", 0.0025], ["ETC", "ETC-USD", 0.0025]];
const load = async (base, sym, cost) => { const h1 = await yahoo(sym, "60m", "730d"); return h1.length > 3000 ? { base, h1, h4: agg(h1, H4), cost } : null; };
const btc = await load("BTC", "BTC-USD", 0.0014);
const alts = []; for (const [b, s, c] of ALT) { const x = await load(b, s, c); if (x) alts.push(x); else console.log("略過", b); }
const COMMON = { tol: 0.3, minD: 0.5, tpm: [1, 2, 3], costK: 1, noFib: 1, trend: 200, btcS: btc };
const T15 = [1.5, 3, 6];
const PLANS = {
  brk: { name: "甲：突破 55 根＋順勢＋比特幣同向", base: { brk: 55, btcReg: 1 }, nei: [["突破 45 根", { brk: 45 }], ["突破 65 根", { brk: 65 }], ["止損 4%", { cfg: { stopPct: 0.04 } }], ["止損 6%", { cfg: { stopPct: 0.06 } }], ["均線 150", { trend: 150 }], ["均線 250", { trend: 250 }], ["TP 0.8／1.6／2.4R", { tpm: [0.8, 1.6, 2.4] }], ["TP 1.2／2.4／3.6R", { tpm: [1.2, 2.4, 3.6] }]], ex: [["對照：不看比特幣", { btcReg: 0 }], ["另列：再加挑強弱", { rs: 1 }]] },
  brkT: { name: "乙：突破 55 根＋順勢＋比特幣同向＋挑強弱＋停利 1.5／3／6R", base: { brk: 55, btcReg: 1, rs: 1, tpm: T15 }, nei: [["突破 45 根", { brk: 45 }], ["突破 65 根", { brk: 65 }], ["止損 4%", { cfg: { stopPct: 0.04 } }], ["止損 6%", { cfg: { stopPct: 0.06 } }], ["均線 150", { trend: 150 }], ["均線 250", { trend: 250 }], ["TP 1.2／2.4／4.8R", { tpm: [1.2, 2.4, 4.8] }], ["TP 1.8／3.6／7.2R", { tpm: [1.8, 3.6, 7.2] }], ["強弱看 15 天", { rsBars: 90 }], ["強弱看 25 天", { rsBars: 150 }]], ex: [["對照：不看比特幣", { btcReg: 0 }], ["對照：不挑強弱", { rs: 0 }]] },
  fib: { name: "丙：斐波＋SNR 重疊＋順勢＋比特幣同向＋挑強弱", base: { noFib: 0, btcReg: 1, rs: 1 }, nei: [["重疊距離 0.24×ATR", { tol: 0.24 }], ["重疊距離 0.36×ATR", { tol: 0.36 }], ["最小距離 0.4×ATR", { minD: 0.4 }], ["最小距離 0.6×ATR", { minD: 0.6 }], ["止損 4%", { cfg: { stopPct: 0.04 } }], ["止損 6%", { cfg: { stopPct: 0.06 } }], ["均線 150", { trend: 150 }], ["均線 250", { trend: 250 }], ["TP 0.8／1.6／2.4R", { tpm: [0.8, 1.6, 2.4] }], ["TP 1.2／2.4／3.6R", { tpm: [1.2, 2.4, 3.6] }]], ex: [["對照：不看比特幣", { btcReg: 0 }], ["對照：不挑強弱", { rs: 0 }], ["另列：只做空", { sideOnly: "short" }]] },
};
const L = ["# 第七十一輪：驗證小幣三個候選（4 小時）", "", `跑於 ${new Date().toISOString().slice(0, 16)} UTC。規則會前寫死（見 lab/run71.mjs）。小幣 ${alts.length} 個：${alts.map(a => a.base).join("、")}。成本 0.25% 來回，止損 5%，最多同時 5 筆。`, ""];
const OUT = { created: new Date().toISOString(), plans: {} };
const HDR = ["| 版本 | 筆數 | 勝率 | 平均R | 合計R | 本金回落% | 期末美元 | 樣本內 筆／勝率／平均R | 樣本外 筆／勝率／平均R | 損益兩平 |", "|---|---|---|---|---|---|---|---|---|---|"];
const ser = alts, cfg = CFG;
for (const [k, P] of Object.entries(PLANS)) {
  const go = q => { const Q = { ...COMMON, ...P.base, ...q }, r = runBook(cfg, ser, Q), T = r.trades.sort((a, b) => a.t - b.t); const ts = ser[0].h1, split = ts[Math.floor(ts.length * SPLIT)].t; const g = T.reduce((a, x) => a + x.rawR, 0), c = T.reduce((a, x) => a + x.cR, 0); return { T, all: stat(T), IS: stat(T.filter(x => x.t < split)), OOS: stat(T.filter(x => x.t >= split)), dd: ddPct(T, cfg.cap), usd: +r.usd.toFixed(0), be: c > 0 ? +(g / c).toFixed(2) : null }; };
  const row = (nm, s) => `| ${nm} | ${s.all.n} | ${s.all.win}% | ${s.all.avgR} | ${s.all.sumR} | ${s.dd} | ${s.usd} | ${s.IS.n}／${s.IS.win}%／${s.IS.avgR} | ${s.OOS.n}／${s.OOS.win}%／${s.OOS.avgR} | ${s.be ?? "—"} |`;
  const B0 = go({}); L.push(`## ${P.name}`, "", ...HDR, row("**主版**", B0));
  let pos = 0; const nres = {};
  for (const [nm, q] of P.nei) { const r = go(q); nres[nm] = { all: r.all, IS: r.IS, OOS: r.OOS, usd: r.usd, dd: r.dd }; if (r.IS.avgR > 0 && r.OOS.avgR > 0) pos++; L.push(row("　鄰近：" + nm, r)); }
  const EX = [["對照：隨機方向（不加任何濾網）", { randomDir: true, trend: 0, btcReg: 0, rs: 0 }], ...P.ex, ["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }]];
  const xres = {}; for (const [nm, q] of EX) { const r = go(q); xres[nm] = { all: r.all, IS: r.IS, OOS: r.OOS, usd: r.usd, dd: r.dd }; L.push(row("　" + nm, r)); }
  const s = B0, rd = xres[EX[0][0]], f = [];
  if (s.IS.n < 30 || s.OOS.n < 30) f.push("樣本不足"); if (s.IS.avgR <= 0) f.push(`樣本內平均 ${s.IS.avgR}R ≤0`); if (s.OOS.avgR <= 0) f.push(`樣本外平均 ${s.OOS.avgR}R ≤0`);
  if (s.be == null || s.be < 1.5) f.push(`損益兩平 ${s.be} <1.5`); if (pos * 2 <= P.nei.length) f.push(`鄰近只有 ${pos}/${P.nei.length} 組兩段都為正`); if (s.all.avgR <= rd.all.avgR) f.push(`沒贏過隨機方向（${rd.all.avgR}R）`);
  const verdict = f.length ? "不合格" : "合格";
  const sides = { 多: stat(s.T.filter(x => x.side === "long")), 空: stat(s.T.filter(x => x.side === "short")) };
  const grp = fn => { const o = {}; for (const x of s.T) (o[fn(x)] ||= []).push(x); return Object.entries(o).map(([b, xs]) => { const t = stat(xs); return `${b} ${t.n} 筆 ${t.avgR}R`; }).join("、"); };
  L.push("", `做多 ${sides.多.n} 筆 ${sides.多.win}%／${sides.多.avgR}R；做空 ${sides.空.n} 筆 ${sides.空.win}%／${sides.空.avgR}R。`, `各幣：${grp(x => x.base)}。`, `各半年：${grp(x => { const d = new Date(x.t); return d.getUTCFullYear() + (d.getUTCMonth() < 6 ? "上" : "下"); })}。`, `鄰近 ${pos}/${P.nei.length} 組兩段都為正。`, "", `**判定：${verdict}**${f.length ? "——" + f.join("；") : "——全部關卡通過"}`, "");
  OUT.plans[k] = { name: P.name, main: { all: s.all, IS: s.IS, OOS: s.OOS, dd: s.dd, usd: s.usd, be: s.be }, neighbors: nres, extras: xres, verdict, fails: f, sides, pos, nNei: P.nei.length };
}
await fs.writeFile("lab/results71.json", JSON.stringify(OUT, null, 1));
await fs.writeFile("lab/report71.md", L.join("\n"));
console.log(L.join("\n"));
