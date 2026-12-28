// 策略實驗室 第七十五輪（12/28 第一次三日復盤）
// 為什麼測：第六十九／七十一／七十二輪的合格判定用 Yahoo 1 小時 K、挑好的 21 個老幣、成本 0.25%、沒算資金費率；
//   第七十三輪（另一條研究線）改用幣安永續資料後，小幣規則 1,242 筆 −0.101R、主流幣突破沒贏過隨機方向。但那輪成本用分級 0.40～0.70%，跟我們實測 0.15～0.20% 不同，幣池也不是「成交額前 20」。
//   這一輪用最接近實單的設定重驗四個席位，並測兩個小幣替代規則。規則會前寫死，跑完不調。
// 資料：幣安永續 1 小時 K 月檔 32 個月、list19 幣池（2026-11 成交額前 40，有存活者偏差，報告註明）；4 小時與日線由 1 小時合成。
// 成本：比特幣／以太幣／SOL 0.15%、其他 0.20%（來回，v2.json 實測值取上緣），另計逐日資金費率（fo-daily.json，缺檔以 0 計並回報）。壓力測試只放大成本。
// 幣池：小幣席位每天用「前一天成交額」排名，A＝第 1～10、B＝第 11～20（跟機器人一樣會換榜；不含比特幣）。
// 引擎：照抄 run72 的 runBook（1 小時執行、4 小時訊號、同根先碰止損算止損、每筆風險 2% 複利、熔斷連虧 5 筆或回落 20% 停 3 天）。
// 現行規則：S1＝r69 主流幣 SNR 掛單、S2＝r72 主流幣突破、S3＝r71 小幣 A、S4＝r71 小幣 B。
// 候選 H1（小幣只做多的波段）：4 小時收盤突破 55 根新高＋站上 200 均線＋比特幣日線站上 50 日均線＋20 日漲幅為正且排前 10；止損 2×ATR；4 小時收盤跌破前 27 根最低點出場；不設停利。
//   來源：舊系統波段A 的定義（第五十一輪）。注意：波段A 就是在同一段幣安資料上選出來的，這裡的「樣本外」不是全新資料。
// 候選 H2（小幣只做多的日線通道）：日線收盤突破前 20 日最高；止損＝20 日通道中線，每天只往上移；不設停利。來源：Zarattini 等人 2025《Catching Crypto Trends》的簡化版（只取單一天期）。
// 判定：樣本內 65%／樣本外 35% 各 ≥30 筆且平均R >0；損益兩平成本倍數 ≥1.5；鄰近過半兩段都正；贏過隨機方向 20 次的 95 分位；替換另需期末金額或回落明顯優於現行。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { prep, levels as srLevels, fibAt, atr } from "../scripts/ta-core.mjs";
const H1 = 36e5, H4 = 4 * H1, D1 = 864e5, SPLIT = 0.65, MOCK = !!process.env.MOCK, MONTHS = +(process.env.MONTHS || 32), RUNS = MOCK ? 2 : 20;
const T0 = Date.now(), el = () => ((Date.now() - T0) / 6e4).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1), fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;
async function zipCsv(url, tmp) { for (let k = 0; k < 3; k++) { try { const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status); await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer())); const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString(); await fs.unlink(tmp).catch(() => {}); return s; } catch (e) { if (k === 2) throw e; } } }
async function pool(xs, fn, n) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await fn(xs[i++]); })); }
const yms = []; { const n = new Date(); for (let k = MONTHS; k >= 1; k--) yms.push(new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); }
function mock(seed) { let s = seed * 7919 % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const n = MONTHS * 720, t0 = dk(Date.now()) * D1 - n * H1, out = []; let p = 10 + r() * 90, dr = 0; for (let i = 0; i < n; i++) { if (i % 700 === 0) dr = (r() - 0.5) * 0.002; const o = p; p = o * (1 + (r() - 0.5) * 0.014 + dr); out.push({ t: t0 + i * H1, o, h: Math.max(o, p) * (1 + r() * 0.003), l: Math.min(o, p) * (1 - r() * 0.003), c: p, q: 1e6 * (1 + r() * 5) }); } return out; }
const agg = (B, dt) => { const out = []; let g = null; for (const b of B) { const k = Math.floor(b.t / dt) * dt; if (!g || g.t !== k) { g = { t: k, o: b.o, h: b.h, l: b.l, c: b.c, v: 1, q: b.q }; out.push(g); } else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; g.q += b.q; } } return out; };
const LIST = MOCK ? ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK", "AVAX"] : JSON.parse(await fs.readFile("lab/data/coins.json", "utf8")).list19;
const FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")).coins;
const SER = {}, missing = [];
await pool(LIST, async cn => {
  let k;
  if (MOCK) k = mock([...cn].reduce((a, c) => a * 3 + c.charCodeAt(0), 1));
  else { const parts = []; await pool(yms, async ym => { try { const csv = await zipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${cn}USDT/1h/${cn}USDT-1h-${ym}.zip`, `/tmp/k75-${cn}-${ym}.zip`); if (!csv) { missing.push(cn + ym); return; } for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 8 || isNaN(+x[0])) continue; parts.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], q: +x[7] }); } } catch (e) { missing.push(cn + ym); console.log("抓檔失敗", cn, ym, e.message); } }, 4); parts.sort((a, b) => a.t - b.t); k = parts.filter((x, i) => !i || x.t !== parts[i - 1].t); }
  if (k.length < 3000) { console.log("資料太短", cn, k.length); return; }
  SER[cn] = { base: cn, h1: k, h4: agg(k, H4), d1: agg(k, D1), cost: ["BTC", "ETH", "SOL"].includes(cn) ? 0.0015 : 0.002 };
}, 4);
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
  let usd = cfg.cap, peak = cfg.cap, streak = 0, pausedUntil = 0, seed = Q.seed || 7; const curve = [];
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
          const e = o.mkt ? b.o : o.side === "long" ? Math.min(b.o, o.price) : Math.max(b.o, o.price), dir = o.side === "long" ? 1 : -1, r = o.rK ? o.rK : o.stopP ? Math.max(e - o.stopP, e * 0.01) : e * cfg.stopPct, risk = usd * 0.02;
          const p = { s, side: o.side, dir, e, r, stop: e - dir * r, tp: Q.noTp ? [Infinity * dir, Infinity * dir, Infinity * dir] : Q.tpm.map(m => e + dir * m * r), hit: 0, left: 1, real: 0, qty: risk / r, risk, t, cost: S.cost };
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
        if (Q.trail && (t + H1) % H4 === 0) { let k = hIdx[s]; while (k < S.HB.length - 1 && S.HB[k + 1].t + H4 <= t + H1) k++; let lo = Infinity, hiX = -Infinity; for (let j = k - Q.trail; j < k; j++) { lo = Math.min(lo, S.HB[j].l); hiX = Math.max(hiX, S.HB[j].h); } if (p.dir > 0 ? b.c < lo : b.c > hiX) { closeP(p, b.c, t); continue; } }
        if (Q.chan && (t + H1) % D1 === 0) { const m = midOf(S, dk(t), Q.chan); if (m) p.stop = p.dir > 0 ? Math.max(p.stop, m) : Math.min(p.stop, 2 * p.e - m); }
        if (t + H1 - p.t >= cfg.maxHold) closeP(p, b.c, t); }
      // 新掛單（大週期 K 收完才算）
      while (hIdx[s] < S.HB.length - 1 && S.HB[hIdx[s] + 1].t + cfg.htf <= t + H1) hIdx[s]++;
      const hi = hIdx[s]; if (t < tStart || hi < 200) continue;
      if (cfg.htf === H4 && (t + H1) % (Q.chan ? D1 : H4) !== 0) continue;
      if (Q.slice) { const r = rankOf(S.base, t + H1); if (r < Q.slice[0] || r >= Q.slice[1]) continue; }
      if (Q.btcDay && btcD.get(dk(t + H1) - 1) !== true) continue;
      if (Q.top && rsOf(S.base, t + H1) >= Q.top) continue;
      if (pausedUntil > t) continue;
      for (const st of (Q.chan ? chanAt(S, dk(t), Q) : Q.brk ? brkAt(S, hi, Q) : Q.sweep ? sweepAt(S, hi, Q) : setupsAt(S.HB, S.P, hi, Q))) {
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
    if (orders.length > 4000) orders.splice(0, orders.length - 2000);
  }
  function closeP(p, x, t) {
    const fund = p.dir * fundOf(per[p.s].base, p.t, t) * p.e * p.qty * (p.left + 1) / 2; const pnl = p.real + p.dir * (x - p.e) * p.qty * p.left - fund - p.cost * Q.costK * p.e * p.qty, rawPnl = pnl + p.cost * Q.costK * p.e * p.qty;
    usd += pnl; peak = Math.max(peak, usd); const R = pnl / p.risk;
    trades.push({ t: p.t, R, rawR: rawPnl / p.risk, cR: p.cost * Q.costK * p.e * p.qty / p.risk, base: per[p.s].base, side: p.side, tx: t, fR: fund / p.risk, pnl }); curve.push([t, usd]);
    streak = pnl < 0 ? streak + 1 : 0;
    if (streak >= 5 || (peak - usd) / peak >= 0.2) { pausedUntil = t + 3 * D1; streak = 0; peak = usd; }
    const k = open.indexOf(p); if (k >= 0) open.splice(k, 1);
  }
  return { trades, usd, tStart, curve };
}
function midOf(S, d, n) { const m = dayMap[S.base].get(d); if (!m || m.i < n) return null; let hi = -Infinity, lo = Infinity; for (let j = m.i - n + 1; j <= m.i; j++) { hi = Math.max(hi, S.d1[j].h); lo = Math.min(lo, S.d1[j].l); } return (hi + lo) / 2; }
function chanAt(S, d, Q) { const n = Q.chan, m = dayMap[S.base].get(d); if (!m || m.i < n + 1) return []; let hi = -Infinity; for (let j = m.i - n; j < m.i; j++) hi = Math.max(hi, S.d1[j].h); return m.c > hi ? [{ side: "long", price: m.c, mkt: 1, stopP: midOf(S, d, n) }] : []; }
const stat = xs => { const n = xs.length, w = xs.filter(x => x.R > 0).length, s = xs.reduce((a, x) => a + x.R, 0); return { n, win: n ? Math.round(w / n * 100) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(1) }; };
const ddOf = (c, cap) => { let pk = cap, dd = 0; for (const [, u] of c) { pk = Math.max(pk, u); dd = Math.max(dd, (pk - u) / pk); } return +(dd * 100).toFixed(1); };
const tA = Math.min(...["BTC", "ETH", "SOL"].map(c => SER[c].h1[0].t)), tZ = SER.BTC.h1.at(-1).t, split = tA + SPLIT * (tZ - tA), YRS = (tZ - tA) / (365 * D1);
const maj = ["BTC", "ETH", "SOL"].map(c => SER[c]), alts = altC.map(c => SER[c]);
const COMMON = { tol: 0.3, minD: 0.5, tpm: [1, 2, 3], costK: 1, noFib: 1, trend: 200, btcS: SER.BTC };
const C3 = { htf: H4, stopPct: 0.05, valid: 48 * H1, maxHold: 45 * D1, maxOpen: 3, cap: 2500 }, C5 = { ...C3, maxOpen: 5 }, CL = { ...C5, maxHold: 400 * D1 };
const go = (P, q = {}) => { const r = runBook(P.cfg, P.ser, { ...COMMON, ...P.base, ...q }), T = r.trades.sort((a, b) => a.t - b.t), g = T.reduce((a, x) => a + x.rawR, 0), c = T.reduce((a, x) => a + x.cR, 0); return { T, curve: r.curve, all: stat(T), IS: stat(T.filter(x => x.t < split)), OOS: stat(T.filter(x => x.t >= split)), dd: ddOf(r.curve, P.cfg.cap), usd: +r.usd.toFixed(0), be: c > 0 ? +(g / c).toFixed(2) : null, fR: T.length ? +(T.reduce((a, x) => a + x.fR, 0) / T.length).toFixed(3) : 0, cR: T.length ? +(c / T.length).toFixed(3) : 0 }; };
const NB = [["突破 45 根", { brk: 45 }], ["突破 65 根", { brk: 65 }], ["止損 4%", { cfg: { stopPct: 0.04 } }], ["止損 6%", { cfg: { stopPct: 0.06 } }], ["均線 150", { trend: 150 }], ["均線 250", { trend: 250 }], ["停利 0.8／1.6／2.4R", { tpm: [0.8, 1.6, 2.4] }], ["停利 1.2／2.4／3.6R", { tpm: [1.2, 2.4, 3.6] }]];
const NS = [["最小距離 0.4×ATR", { minD: 0.4 }], ["最小距離 0.6×ATR", { minD: 0.6 }], ...NB.slice(2)];
const H1B = { brk: 55, btcDay: 1, top: 10, atrK: 2, trail: 27, noTp: 1, sideOnly: "long" }, H2B = { chan: 20, trend: 0, noTp: 1, sideOnly: "long" };
const NH1 = [["突破 45 根", { brk: 45 }], ["突破 65 根", { brk: 65 }], ["止損 1.6×ATR", { atrK: 1.6 }], ["止損 2.4×ATR", { atrK: 2.4 }], ["出場 22 根低點", { trail: 22 }], ["出場 32 根低點", { trail: 32 }], ["強勢前 8", { top: 8 }], ["強勢前 12", { top: 12 }]];
const NH2 = [["通道 16 日", { chan: 16 }], ["通道 24 日", { chan: 24 }], ["通道 30 日", { chan: 30 }], ["幣池前 16", { slice: [0, 16] }], ["幣池前 24", { slice: [0, 24] }], ["通道 12 日", { chan: 12 }]];
const noES = { only: altC.filter(c => c !== "ETH" && c !== "SOL") };
const PLANS = {
  S1: { name: "現行・主流幣長單 r69（SNR 關鍵位掛單）", cfg: C3, ser: maj, base: {}, nei: NS, ex: [["只做多", { sideOnly: "long" }], ["只做空", { sideOnly: "short" }], ["只做比特幣", { only: ["BTC"] }]] },
  S2: { name: "現行・主流幣突破 r72", cfg: C3, ser: maj, base: { brk: 55 }, nei: NB, ex: [["只做多", { sideOnly: "long" }], ["只做空", { sideOnly: "short" }]] },
  S3: { name: "現行・小幣 A r71（成交額第 1～10）", cfg: C5, ser: alts, base: { brk: 55, btcReg: 1, slice: [0, 10] }, nei: NB, ex: [["去掉以太幣與SOL", noES], ["只做多", { sideOnly: "long" }], ["只做空", { sideOnly: "short" }]] },
  S4: { name: "現行・小幣 B r71（成交額第 11～20）", cfg: C5, ser: alts, base: { brk: 55, btcReg: 1, slice: [10, 20] }, nei: NB, ex: [["只做多", { sideOnly: "long" }], ["只做空", { sideOnly: "short" }]] },
  H1: { name: "候選一・小幣波段只做多（成交額前 20）", cfg: CL, ser: alts, base: { ...H1B, slice: [0, 20] }, nei: NH1, ex: [["只做第 1～10（小幣 A）", { slice: [0, 10] }], ["只做第 11～20（小幣 B）", { slice: [10, 20] }], ["去掉以太幣與SOL", noES], ["不看比特幣日線", { btcDay: 0 }], ["不挑強弱", { top: 0 }]] },
  H2: { name: "候選二・小幣日線通道只做多（成交額前 20）", cfg: CL, ser: alts, base: { ...H2B, slice: [0, 20] }, nei: NH2, ex: [["只做第 1～10（小幣 A）", { slice: [0, 10] }], ["只做第 11～20（小幣 B）", { slice: [10, 20] }], ["去掉以太幣與SOL", noES], ["加比特幣日線站上 50 日均線", { btcDay: 1 }]] },
};
const L = ["# 第七十五輪：用幣安資料重驗四個席位，並測兩個小幣做多規則", "", `跑於 ${new Date().toISOString().slice(0, 16)}（世界標準時間）。資料 ${new Date(tA).toISOString().slice(0, 10)}～${new Date(tZ).toISOString().slice(0, 10)}（${YRS.toFixed(2)} 年），${coins.length} 個幣，樣本外從 ${new Date(split).toISOString().slice(0, 10)} 起。規則會前寫死（見 lab/run75.mjs）。成本：主流幣 0.15%、小幣 0.20%，另計資金費率。每席位 2,500 美元、每筆風險 2%。幣池是 2026 年 11 月的清單，有存活者偏差，做多結果偏樂觀。`, ""];
const OUT = { created: new Date().toISOString(), plans: {} }, MAIN = {};
const HDR = ["| 版本 | 筆數 | 勝率 | 平均R | 合計R | 本金回落% | 期末美元 | 樣本內 筆／勝率／平均R | 樣本外 筆／勝率／平均R | 損益兩平 |", "|---|---|---|---|---|---|---|---|---|---|"];
const row = (nm, s) => `| ${nm} | ${s.all.n} | ${s.all.win}% | ${s.all.avgR} | ${s.all.sumR} | ${s.dd} | ${s.usd} | ${s.IS.n}／${s.IS.win}%／${s.IS.avgR} | ${s.OOS.n}／${s.OOS.win}%／${s.OOS.avgR} | ${s.be ?? "—"} |`;
const slim = r => ({ all: r.all, IS: r.IS, OOS: r.OOS, usd: r.usd, dd: r.dd, be: r.be, fR: r.fR, cR: r.cR });
for (const [k, P] of Object.entries(PLANS)) {
  const s = MAIN[k] = go(P); L.push(`## ${P.name}`, "", ...HDR, row("**主版**", s)); let pos = 0; const nr = {}, xr = {};
  for (const [nm, q] of P.nei) { const r = go(P, q); nr[nm] = slim(r); if (r.IS.avgR > 0 && r.OOS.avgR > 0) pos++; L.push(row("　鄰近：" + nm, r)); }
  for (const [nm, q] of [...P.ex, ["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }], ["成本 ×0", { costK: 0 }]]) { const r = go(P, q); xr[nm] = slim(r); L.push(row("　另列：" + nm, r)); }
  const rs = []; for (let i = 0; i < RUNS; i++) rs.push(go(P, { randomDir: true, seed: 101 + i * 37, ...(P.base.sideOnly ? {} : {}) }).all.avgR); rs.sort((a, b) => a - b); const r95 = rs[Math.min(rs.length - 1, Math.floor(rs.length * 0.95))], r50 = rs[Math.floor(rs.length / 2)];
  const f = []; if (s.IS.n < 30 || s.OOS.n < 30) f.push(`樣本不足（${s.IS.n}／${s.OOS.n}）`); if (s.IS.avgR <= 0) f.push(`樣本內 ${s.IS.avgR}R`); if (s.OOS.avgR <= 0) f.push(`樣本外 ${s.OOS.avgR}R`); if (s.be == null || s.be < 1.5) f.push(`損益兩平 ${s.be} 倍`); if (pos * 2 <= P.nei.length) f.push(`鄰近只有 ${pos}/${P.nei.length} 兩段都正`); if (s.all.avgR <= r95) f.push(`沒贏過隨機方向 95 分位（${r95}R）`);
  const grp = fn => { const o = {}; for (const x of s.T) (o[fn(x)] ||= []).push(x); return Object.entries(o).sort().map(([b, xs]) => { const t = stat(xs); return `${b} ${t.n} 筆 ${t.avgR}R`; }).join("、"); };
  L.push("", `多空：${grp(x => x.side === "long" ? "多" : "空")}。`, `各半年：${grp(x => { const d = new Date(x.t); return d.getUTCFullYear() + (d.getUTCMonth() < 6 ? "上" : "下"); })}。`, `各幣：${grp(x => x.base)}。`, `每筆平均成本 ${s.cR}R、資金費率 ${s.fR}R（正數＝付出）；隨機方向 ${RUNS} 次：中位 ${r50}R、95 分位 ${r95}R；鄰近 ${pos}/${P.nei.length}；每年約 ${(s.all.n / YRS).toFixed(0)} 筆。`, "", `**判定：${f.length ? "不合格" : "合格"}**${f.length ? "——" + f.join("；") : ""}`, "");
  OUT.plans[k] = { name: P.name, main: slim(s), neighbors: nr, extras: xr, r95, r50, pos, nNei: P.nei.length, verdict: f.length ? "不合格" : "合格", fails: f }; console.log(k, s.all.n, s.all.avgR, s.usd, el());
}
// 四席位合併：總資產走勢、同方向風險、同幣重疊
function combo(name, parts) {
  const ev = parts.flatMap(([, r], i) => r.curve.map(([t, u]) => [t, i, u])).sort((a, b) => a[0] - b[0]); const cur = parts.map(() => 2500); let pk = 2500 * parts.length, dd = 0; for (const [, i, u] of ev) { cur[i] = u; const s = cur.reduce((a, b) => a + b, 0); pk = Math.max(pk, s); dd = Math.max(dd, (pk - s) / pk); }
  const T = parts.flatMap(([k, r]) => r.T.map(x => ({ ...x, k }))); let mx = 0, over = 0, days = 0, ov = 0; for (let t = tA; t < tZ; t += D1) { const o = T.filter(x => x.t <= t && x.tx > t); if (!o.length) continue; days++; const l = o.filter(x => x.side === "long").length, s = o.length - l, m = Math.max(l, s); mx = Math.max(mx, m); if (m >= 5) over++; const key = new Set(); let d = false; for (const x of o) { const q = x.base + x.side; if (key.has(q)) d = true; key.add(q); } if (d) ov++; }
  const end = cur.reduce((a, b) => a + b, 0), r = { name, end: +end.toFixed(0), dd: +(dd * 100).toFixed(1), n: T.length, maxSame: mx, pctOver5: +(over / days * 100).toFixed(0), pctOverlap: +(ov / days * 100).toFixed(0) };
  L.push(`| ${name} | ${r.end} | ${r.dd} | ${r.n} | ${mx} 筆 | ${r.pctOver5}% | ${r.pctOverlap}% |`); return r;
}
L.push("## 四席位合併（起始 10,000 美元）", "", "| 組合 | 期末美元 | 總資產回落% | 筆數 | 同方向最多幾筆 | 同方向 ≥5 筆的日子 | 同幣同向重疊的日子 |", "|---|---|---|---|---|---|---|");
const M = MAIN, H = (k, s) => go(PLANS[k], { slice: s });
OUT.combo = [combo("現行四席位", [["S1", M.S1], ["S2", M.S2], ["S3", M.S3], ["S4", M.S4]]), combo("小幣兩席換候選一", [["S1", M.S1], ["S2", M.S2], ["A", H("H1", [0, 10])], ["B", H("H1", [10, 20])]]), combo("小幣兩席換候選二", [["S1", M.S1], ["S2", M.S2], ["A", H("H2", [0, 10])], ["B", H("H2", [10, 20])]])];
L.push("", `資金費率：有檔 ${frHit}、缺檔 ${frMiss}（以 0 計）。缺月檔 ${missing.length} 個（多半是當時還沒上市）。`, "", "全部是虛擬單，不是投資建議。");
await fs.writeFile("lab/results75.json", JSON.stringify(OUT, null, 1)); await fs.writeFile("lab/report75.md", L.join("\n")); console.log(L.join("\n")); console.log("完成", el());
