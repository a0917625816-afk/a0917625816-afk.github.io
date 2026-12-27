// 策略實驗室 第七十四輪（12/27 會議決議）：空頭期的兩條「反手空」規則，用我們的資料與分級成本第一次正式回測
// 名額①：壓力簇反彈空 程式化版（做空研究員 12/25 定義照抄、會前寫死；把劇本單唯一賺錢的紐約盤 P0／P11 空單拿去回測）
//   BTC／ETH 1h；只在「該幣前一日日線收盤 < 日線 EMA50」時；壓力簇＝ sr1h（levels(P1h,i,200) 碰 ≥5）／sr4h（levels(P4h,j,200) 任一簇）／4h 下跌段反彈 0.382／0.5／0.618（fibAt(P4h,j,−1,80)），
//   三者任一在現價之上、距離 ≤4×atr1h；訊號＝該 1h K 最高 ≥ 簇 −0.3×atr1h（進入簇區）且 收盤 < 簇 −0.3×atr1h（收回簇下）→ 下一根 1h 開盤市價空（主版＝「1h 收回失敗後市價」）；
//   停損主版＝簇 +1.0×atr1h；另列 h24+0.1×atr1h、簇+0.5×atr1h；停利＝下方最近參考位（sr1h 碰 ≥2 的簇或前一日最低，取較近者）；R:R <1.5 跳過；最長 24 根 1h；
//   另列掛法：限價簇中點（訊號後 8 根內掛簇價）、兩段掛（半張簇價、半張簇 +0.3×atr1h）；分時段：紐約（進場 13–21 UTC）vs 全時段。參數：0.3、1.0、1.5、24、碰 ≥5（5 個）。
//   鄰近 8 組（會前寫死）：簇區 0.24／0.36、停損 0.75／1.25×atr、R:R 1.2／1.8、最長 18／30 根。對照＝同幣同期「<EMA50 日隨機 1h 做空、停損 1.0×atr、停利同主版中位 R:R、24 根」50 次 95 分位。
// 名額②：4h 假突破 10 日高反手空（空方辯手 12/26 定義照抄、會前寫死）
//   BTC 4h；只在「前一日日線收盤 < 日線 EMA50」時；4h 收盤 > 前 60 根（10 日）最高（突破棒）、下一根 4h 收盤回到該高點之下 → 再下一根 4h 開盤空；停損＝突破棒最高 ×1.005；出場 2R 或 18 根 4h 時停；
//   參數：10 日、0.5%、2R、18 根、EMA50（5 個）。鄰近 8 組：8／12 日、停損 0.4%／0.6%、1.6R／2.4R、14／22 根。
//   另列：加嚴「突破棒當日 OI 日變化 ≤0」（fo-daily 日檔，BTC 2020-10 起）、BTC＋ETH＋SOL、不看 EMA50、只時停不設 2R。對照＝同期 <EMA50 日隨機 4h 做空、停損＝主版中位停損幅度、2R、18 根，50 次 95 分位。
// 偏誤交代（審查表 B）：B1 只用已收盤 K（轉折簇只用已確認的 pivot，pivot 需右側 3 根已收盤）、下一根開盤進場；B2／B3 只做 BTC／ETH／SOL（主流幣，不涉幣池挑選）；B4 分級成本（依前一日 30 日均成交額）＋逐筆資金費率（空單收正費率）、停損以停損價或開盤較差者、同根停損停利同碰算停損；
//   B5 主流幣成交額 ≥20 億U，成本 0.14%；B6 共試組數寫在各題；B7 樣本內 65%／樣本外 35%、參數照原文不調；B8 隨機對照（同狀態隨機進場、同停損停利）＋波段A 原本基準；B9 分狀態／分時段／按半年／按月。
// 判準（會前寫死）：鐵律＝對波段A 常數（run51）；審查表 A；另加做空研究員判準：樣本內外 >0、成本 ×1.5 仍正、贏隨機 95 分位、樣本外 ≥30、紐約腿單獨 ≥30 筆且 >0 才算「紐約盤壓力簇空可程式化」。12/13 董事長指示：先比一年預估 R、再回撤、最後勝率。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr, prep, levels, fibAt, tIdx } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, MONTHS = +(process.env.MONTHS || 32), RUNS = process.env.MOCK ? 6 : 50;
const H1 = 36e5, H4 = 144e5, D1 = 864e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;

async function fetchZipCsv(url, tmp) {
  const r = await fetch(url);
  if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status);
  await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer()));
  const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString();
  await fs.unlink(tmp).catch(() => {});
  return s;
}
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 8 || isNaN(+x[0])) continue; out.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], q: +x[7] }); } return out; };
function ymList(months) { const now = new Date(), out = []; for (let k = months; k >= 1; k--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); return out; }
async function pool(items, fn, conc = 4) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: conc }, w)); }
const BV = "https://data.binance.vision/data/futures/um/monthly/klines";
async function binanceK(sym, iv, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k74-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, 4); return { k: parts.flatMap(p => p || []), miss }; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, n, dt = H1) { const r = prng(seed); const out = []; let p = 100 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; let drift = 0; for (let i = 0; i < n; i++) { if (i % 800 === 0) drift = (r() - 0.5) * 0.002; const o = p; const ch = (r() - 0.5) * 0.012 + drift; const c = o * (1 + ch); const q = 3e9 / 24 * (0.4 + r() * 1.2); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + r() * 0.004), l: Math.min(o, c) * (1 - r() * 0.004), c, v: q / o, q }); p = c; } return out; }
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q; } } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };

// ===== 資料：BTC／ETH／SOL 1h 月檔 → 4h、日線 =====
const COINS = ["BTC", "ETH", "SOL"];
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = ((FO.coins[cn] || {}).fr || {})[d]; return v == null ? NaN : v; };
const oiAt = (cn, d) => { const v = ((FO.coins[cn] || {}).oi || {})[d]; return v == null ? NaN : (Array.isArray(v) ? v[0] : v); };
if (process.env.MOCK) for (const cn of COINS) { FO.coins[cn] = { fr: {}, oi: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)); for (let d = dk(Date.now()) - 1200; d < dk(Date.now()); d++) { FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); FO.coins[cn].oi[d] = [1e9 * (1 + r()), 0]; } }
const data = {};
const yms = ymList(MONTHS);
await pool(COINS, async cn => {
  try {
    let k, miss = 0;
    if (process.env.MOCK) k = mock(cn.charCodeAt(0) * 7 + cn.length, MONTHS * 30 * 24);
    else { const r = await binanceK(cn + "USDT", "1h", yms); k = r.k; miss = r.miss; }
    k.sort((a, b) => a.t - b.t); const seen = new Set(); k = k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; });
    if (k.length < 3000) { console.log("1h 太短", cn, k.length); return; }
    data[cn] = { h1: k, h4: agg(k, H4), d: agg(k, D1), miss };
  } catch (e) { console.log("失敗", cn, e.message); }
}, 3);
const coins = COINS.filter(c => data[c]);
console.log("幣種", coins.length, coins.map(c => `${c} 1h ${data[c].h1.length} 根${data[c].miss ? "(缺" + data[c].miss + ")" : ""}`).join("、"), elapsed());
if (!data.BTC) throw new Error("沒有 BTC");

// ===== 指標、成本、狀態 =====
const pre = {};
for (const cn of coins) {
  const { h1, h4, d } = data[cn];
  const P1 = prep(h1, H1), P4 = prep(h4, H4);
  const dc = d.map(x => x.c), dE50 = ema(dc, 50);
  const below = new Map(); d.forEach((b, i) => below.set(dk(b.t), isNaN(dE50[i]) ? null : b.c < dE50[i]));
  const pdl = new Map(), pdh = new Map(); d.forEach(b => { pdl.set(dk(b.t), b.l); pdh.set(dk(b.t), b.h); });
  const liq = new Map(); { let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) liq.set(dk(d[i].t), s / 30); } }
  pre[cn] = { P1, P4, d, below, pdl, pdh, liq, lv4: new Map() };
}
function tieredCost(cn, t) { const v = pre[cn].liq.get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; }
const belowAt = (cn, t) => pre[cn].below.get(dk(t) - 1); // 前一日日線收盤 < EMA50（true／false／null）
const bD = data.BTC.d, bC = bD.map(x => x.c), bE50 = ema(bC, 50), bA = atr(bD, 14);
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE50[i] * 1.03) s = "趨勢上"; else if (b.c < bE50[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
let frMiss = 0, frHit = 0;
function fundingR(cn, dir, tIn, tOut, r, e) { let s = 0; for (let d = dk(tIn); d < dk(tOut); d++) { const f = frAt(cn, d); if (isNaN(f)) { frMiss++; continue; } frHit++; s += f / 100; } return dir * s * e / r; } // 多單付正費率；空單收正費率
const sesOf = t => { const h = new Date(t).getUTCHours(); return h >= 13 && h < 21 ? "紐約" : h >= 7 ? "倫敦" : "亞洲"; };
const mkTrade = (cn, pos, ex, tx, why, dir) => { const gross = dir * (ex - pos.e) / pos.r; const costR = pos.cost * pos.e / pos.r; const fr = fundingR(cn, dir, pos.t, tx, pos.r, pos.e); return { cn, t: pos.t, tx, side: "空", gross: gross - fr, costR, R: gross - fr - costR, fr, state: pos.state, ses: pos.ses, why, rr: pos.rr, src: pos.src, r0: pos.r0 }; };

// ===== 名額①引擎：壓力簇反彈空（1h）=====
function lv4At(cn, j) { const m = pre[cn].lv4; if (!m.has(j)) { const P4 = pre[cn].P4; const sr = levels(P4, j, 200).map(x => ({ p: x.price, src: "sr4h" })); let fb = []; try { const f = fibAt(P4, j, -1, 80); if (f.range > 0) fb = [0.382, 0.5, 0.618].map(x => ({ p: f.lvl(x), src: "fib" })); } catch { } m.set(j, [...sr, ...fb]); } return m.get(j); }
function cluster(cn, Q, o = {}) {
  const Z = Q.zone, SL = Q.sl, RRm = Q.rr, HOLD = Q.hold, TOUCH = Q.touch, rnd = o.rnd;
  const { P1, P4, pdl } = pre[cn], c = P1.c, A = P1.atr, out = []; let pos = null, pend = null;
  for (let i = 400; i < c.length - 2; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.h >= pos.st) { ex = Math.max(b.o, pos.st); why = "停損"; }
      else if (b.l <= pos.tp) { ex = Math.min(b.o, pos.tp); why = "停利"; }
      else if (i - pos.i >= HOLD) { ex = b.c; why = "時間到"; }
      if (ex != null) { out.push(mkTrade(cn, pos, ex, b.t + H1, why, -1)); pos = null; }
      continue;
    }
    if (pend) { // 限價掛單（另列掛法）
      let fill = null;
      if (b.h >= pend.lim) fill = Math.max(b.o, pend.lim);
      if (fill != null) { const r = pend.st - fill; if (r > 0 && (fill - pend.tp) / r >= RRm) { pos = { ...pend, e: fill, r, i, t: b.t, rr: +((fill - pend.tp) / r).toFixed(2) }; if (b.h >= pos.st) { out.push(mkTrade(cn, pos, Math.max(b.o, pos.st), b.t + H1, "停損", -1)); pos = null; } } pend = null; continue; }
      if (i - pend.i0 >= 8) pend = null; else continue;
    }
    if (!(A[i] > 0)) continue;
    if (!Q.noGate && belowAt(cn, b.t) !== true) continue;
    const a = A[i];
    let L = null, src = "";
    if (rnd) { if (rnd() > Q.rndP) continue; L = b.c + 0.3 * a; src = "隨機"; }
    else {
      const prevC = c[i - 1].c;
      const cand = levels(P1, i, 200).filter(x => x.touches >= TOUCH).map(x => ({ p: x.price, src: "sr1h" }));
      const j4 = tIdx(P4, b.t); if (j4 >= 250) cand.push(...lv4At(cn, j4));
      let best = null; for (const x of cand) { if (!(x.p > prevC) || x.p - prevC > 4 * a) continue; if (b.h >= x.p - Z * a && b.c < x.p - Z * a && b.h < x.p + 2 * a) { if (!best || x.p < best.p) best = x; } }
      if (!best) continue; L = best.p; src = best.src;
    }
    const nb = c[i + 1], e = nb.o, t = nb.t; if (!(e > 0)) continue;
    let st; if (Q.stopMode === "h24") { let h24 = -Infinity; for (let k = i - 23; k <= i; k++) h24 = Math.max(h24, c[k].h); st = Math.max(h24, L) + 0.1 * a; } else st = L + SL * a;
    const r = st - e; if (!(r > 0)) continue;
    // 停利＝下方最近參考位：sr1h 碰 ≥2 的簇或前一日最低，取較近（較高）者；至少離進場 0.3×atr
    let tp = -Infinity;
    if (rnd) tp = e - Q.rrMed * r;
    else { for (const x of levels(P1, i, 200)) if (x.touches >= 2 && x.price < e - 0.3 * a) tp = Math.max(tp, x.price); const pl = pdl.get(dk(b.t) - 1); if (pl != null && pl < e - 0.3 * a) tp = Math.max(tp, pl); }
    if (!isFinite(tp)) continue;
    const rr = (e - tp) / r; if (rr < RRm) continue;
    if (Q.nyOnly && sesOf(t) !== "紐約") continue;
    const base = { st, tp, cost: tieredCost(cn, t), state: stateAt(t), ses: sesOf(t), src, i0: i };
    if (Q.entry === "limit") { pend = { ...base, lim: L }; continue; }
    if (Q.entry === "two") { pend = { ...base, lim: L + 0.15 * a }; continue; } // 兩段掛（簇價、簇 +0.3×atr）近似為平均掛價一段
    pos = { ...base, e, r, i: i + 1, t, rr: +rr.toFixed(2) };
    if (nb.h >= st) { out.push(mkTrade(cn, pos, Math.max(nb.o, st), nb.t + H1, "停損", -1)); pos = null; }
  }
  return out;
}

// ===== 名額②引擎：4h 假突破 10 日高反手空 =====
function fakeout(cn, Q, o = {}) {
  const N = Q.days * 6, SP = Q.stopPct, RRm = Q.rr, HOLD = Q.hold, rnd = o.rnd;
  const { P4 } = pre[cn], c = P4.c, out = []; let pos = null;
  for (let i = 300; i < c.length - 2; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.h >= pos.st) { ex = Math.max(b.o, pos.st); why = "停損"; }
      else if (Q.tp && b.l <= pos.tp) { ex = Math.min(b.o, pos.tp); why = "停利"; }
      else if (i - pos.i >= HOLD) { ex = b.c; why = "時間到"; }
      if (ex != null) { out.push(mkTrade(cn, pos, ex, b.t + H4, why, -1)); pos = null; }
      continue;
    }
    let st, src = "假突破";
    if (rnd) { if (rnd() > Q.rndP) continue; if (!Q.noGate && belowAt(cn, b.t) !== true) continue; st = c[i + 1].o * (1 + Q.stopMed); src = "隨機"; }
    else {
      // 突破棒＝i−1，回收棒＝i，進場＝i+1 開盤
      const k = i - 1; if (k < N + 1) continue;
      let hi = -Infinity; for (let j = k - N; j < k; j++) hi = Math.max(hi, c[j].h);
      if (!(c[k].c > hi && b.c < hi)) continue;
      if (!Q.noGate && belowAt(cn, c[k].t) !== true) continue;
      if (Q.oiDown) { const d0 = dk(c[k].t), o1 = oiAt(cn, d0), o0 = oiAt(cn, d0 - 1); if (!(o1 > 0 && o0 > 0)) continue; if (o1 > o0) continue; }
      st = c[k].h * (1 + SP);
    }
    const nb = c[i + 1], e = nb.o, t = nb.t; const r = st - e; if (!(r > 0)) continue;
    pos = { e, r, st, tp: e - RRm * r, i: i + 1, t, cost: tieredCost(cn, t), state: stateAt(t), ses: sesOf(t), src, rr: RRm, r0: st / e - 1 };
    if (nb.h >= st) { out.push(mkTrade(cn, pos, Math.max(nb.o, st), nb.t + H4, "停損", -1)); pos = null; }
  }
  return out;
}

// ===== 組合、判定（同 run73）=====
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byCoin = {}, byMonth = {}, byHalf = {}, bySes = {}, bySrc = {}; const kept = [];
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); kept.push(x); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byCoin, x.cn, x.R); acc(bySes, x.ses || "", x.R); acc(bySrc, x.src || "", x.R); const iso = new Date(x.t).toISOString(); acc(byMonth, iso.slice(0, 7), x.R); acc(byHalf, iso.slice(0, 4) + (+iso.slice(5, 7) <= 6 ? "上" : "下"), x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byCoin: fin(byCoin), byMonth: fin(byMonth), byHalf: fin(byHalf), bySes: fin(bySes), bySrc: fin(bySrc), kept };
}
const t0 = Math.min(...coins.map(cn => data[cn].h1[0].t)) + 45 * D1, t1 = Math.max(...coins.map(cn => data[cn].h1.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const seg = tr => ({ IS: portfolio(tr, t0, cut), OOS: portfolio(tr, cut, Infinity, 5, t1), ALL: portfolio(tr, t0, Infinity, 5, t1) });
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const bothPos = v => v.IS.n >= 30 && v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0;
const fmtM = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const fmtMs = m => Object.entries(m).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: null }; const pos = ms.filter(([, v]) => v.sumR > 0).length; const tot = ms.reduce((a, [, v]) => a + v.sumR, 0); const top2 = ms.map(([, v]) => v.sumR).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R、報酬 ${r.ALL.ret}%）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近兩段皆正 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}

const OUT = { created: new Date().toISOString(), coins, period: [fmtD(t0), fmtD(cut), fmtD(t1)], exps: {} };
const L = ["# 策略實驗室 第七十四輪：壓力簇反彈空（1h 程式化版）＋4h 假突破 10 日高反手空——空頭期兩條反手空規則首測", "",
  `產生時間：${OUT.created}；幣種 ${coins.join("／")}、Binance 永續 1h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}；4h、日線由 1h 合成）；成本分級（依前一日 30 日均成交額：≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋逐筆資金費率（fo-daily 日檔，缺以 0 計；空單收正費率）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "為什麼測：劇本單 56 組裡唯一穩定賺的是紐約盤壓力簇反彈空（P0／P11，14 組 +0.93R），做空研究員 12/25 把它寫成程式化定義；空方辯手 12/26 另交「4h 假突破 10 日高反手空」（失敗突破家族，與已結案的追空新低／軋空日反手空不同）。兩條都是「BTC 在日線 EMA50 之下也有單」的候選，用我們的資料與分級成本第一次正式回測。", "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；鄰近大部分兩段都正且過半仍合格；損益兩平成本倍數 <1.5 淘汰；樣本外 <30 筆判不了。「原本」＝波段A（run51 常數：樣本內 20.8%／0.162R／20.2%、樣本外 25.6%／0.729R／16.4%、一年約 35R）。另加做空研究員判準：樣本內外 >0、成本 ×1.5 仍正、贏隨機 95 分位、樣本外 ≥30；名額①紐約腿單獨 ≥30 筆且 >0。12/13 董事長指示：先比一年預估 R、再回撤、最後勝率。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤 K、轉折簇只用右側 3 根已收盤確認的 pivot、下一根開盤進場；B2／B3 只做 BTC／ETH／SOL；B4 分級成本＋逐筆費率、停損以停損價或開盤較差者、同根停損停利同碰算停損；B5 主流幣 ≥20 億U 成本 0.14%；B6 共試組數見各題統計行；B7 65／35、參數照原文不在樣本內調；B8 隨機進場對照（同狀態、同停損停利）" + RUNS + " 次 95 分位＋波段A 原本基準；B9 分狀態／分時段／按半年／按月。", ""];

function runExp(key, title, U, engine, MAIN, NEI, extras, rndCfg) {
  const raw = Q => (Q.only ? U.filter(c => Q.only.includes(c)) : U).flatMap(cn => engine(cn, { ...MAIN, ...Q }));
  const main = raw({}), v = seg(main), j = judge(BASE_A, v);
  const v15 = seg(costMul(main, 1.5)), v2 = seg(costMul(main, 2)), be = breakEven(v.ALL.kept), mo = monthly(v.ALL);
  const rows = [rowT(`**主版**（${title}）`, v)];
  let np = 0, nq = 0; for (const [nm, q] of NEI) { const vv = seg(raw(q)); const jj = judge(BASE_A, vv); if (bothPos(vv)) np++; if (jj.pass) nq++; rows.push(rowT(`　鄰近：${nm}${bothPos(vv) ? " ✓兩段正" : ""}${jj.pass ? " ✓鐵律" : ""}`, vv)); }
  const ex = {}; for (const [nm, q] of extras) { const vv = seg(raw(q)); ex[nm] = vv; rows.push(rowT(`　另列：${nm}`, vv)); OUT.exps[key + ":" + nm] = { n: vv.ALL.n, win: vv.ALL.win, avgR: vv.ALL.avgR, dd: vv.ALL.dd, perYear: vv.ALL.perYear, IS: vv.IS.avgR, OOS: vv.OOS.avgR, isN: vv.IS.n, oosN: vv.OOS.n }; }
  rows.push(rowT("　成本 ×1.5", v15), rowT("　成本 ×2", v2));
  // 隨機對照：同狀態隨機進場、同停損停利；觸發率校準到主版筆數
  const bars = U.reduce((a, cn) => a + (rndCfg.tf === "1h" ? pre[cn].P1.c.length : pre[cn].P4.c.length), 0);
  const rndQ = rndCfg.q(main); rndQ.rndP = Math.min(1, (main.length * 3) / Math.max(1, bars));
  const rs = []; for (let k = 0; k < RUNS; k++) { const rnd = prng(1000 + k * 7 + key.length); const tr = U.flatMap(cn => engine(cn, { ...MAIN, ...rndQ }, { rnd })); rs.push(seg(tr).ALL); }
  const r95 = qq(rs.map(x => x.avgR), 0.95), rMed = qq(rs.map(x => x.avgR), 0.5), rPy95 = qq(rs.map(x => x.perYear), 0.95), rN = mean(rs.map(x => x.n));
  const beatRnd = v.ALL.avgR > r95 && v.ALL.perYear > rPy95;
  const A = auditA(v, v15, be, np, NEI.length, mo, j, beatRnd ? [] : [`沒贏過隨機對照 95 分位（主版 ${v.ALL.avgR}R／一年 ${v.ALL.perYear}R vs 隨機 ${r95}R／${rPy95}R）`]);
  L.push(`## ${title}`, "", ...HDR, ...rows, "",
    `分時段（進場時 UTC：亞洲 0–7、倫敦 7–13、紐約 13–21）：${fmtM(v.ALL.bySes)}`, `分狀態：${fmtM(v.ALL.byState)}`, `出場桶：${fmtM(v.ALL.byWhy)}`, `各幣：${fmtM(v.ALL.byCoin)}`, `訊號來源：${fmtM(v.ALL.bySrc)}`, `按半年：${fmtMs(v.ALL.byHalf)}`,
    `按月：${mo.text}（正月 ${mo.pos}/${mo.months}；最大兩個月佔總 R ${mo.top2 ?? "—"}）`,
    `平均 R:R（設定）：${mean(v.ALL.kept.map(x => x.rr)) ?? "—"}；損益兩平成本倍數：${be ?? "—"}；平均費率 R：${mean(v.ALL.kept.map(x => x.fr)) ?? 0}；隨機對照 ${RUNS} 次（平均每次 ${rN} 筆）：平均R 中位 ${rMed}、95 分位 ${r95}（一年 R 95 分位 ${rPy95}）→ ${beatRnd ? "主版贏過" : "主版沒贏過"}`,
    `鄰近 ${NEI.length} 組：兩段都正 ${np}/${NEI.length}、鐵律合格 ${nq}/${NEI.length}。共試 ${1 + NEI.length + extras.length + 2} 組（另加隨機 ${RUNS} 次）。`, "",
    `鐵律判定（對波段A 原本）：${J(j)}`, "", `**【審查表】${title}：${A.res}**${A.gates.length ? " — 觸發關卡：" + A.gates.join("；") : " — 全關通過"}`, "");
  OUT.exps[key] = { n: v.ALL.n, win: v.ALL.win, avgR: v.ALL.avgR, sumR: v.ALL.sumR, perYear: v.ALL.perYear, dd: v.ALL.dd, IS: { n: v.IS.n, win: v.IS.win, avgR: v.IS.avgR, dd: v.IS.dd }, OOS: { n: v.OOS.n, win: v.OOS.win, avgR: v.OOS.avgR, dd: v.OOS.dd }, be, nei: { bothPos: np, pass: nq, total: NEI.length }, cost15: v15.ALL.avgR, cost2: v2.ALL.avgR, rnd95: r95, rndPy95: rPy95, audit: A, law: j, monthly: { pos: mo.pos, months: mo.months, top2: mo.top2 }, bySes: v.ALL.bySes, byState: v.ALL.byState, byWhy: v.ALL.byWhy };
  console.log(key, "done", v.ALL.n, v.ALL.avgR, A.res, elapsed());
  return { v, A, j, ex };
}

// 名額①
const M1 = { zone: 0.3, sl: 1.0, rr: 1.5, hold: 24, touch: 5, stopMode: "cluster", entry: "mkt" };
const N1 = [["簇區 0.24×atr", { zone: 0.24 }], ["簇區 0.36×atr", { zone: 0.36 }], ["停損 0.75×atr", { sl: 0.75 }], ["停損 1.25×atr", { sl: 1.25 }], ["R:R 門檻 1.2", { rr: 1.2 }], ["R:R 門檻 1.8", { rr: 1.8 }], ["最長 18 根", { hold: 18 }], ["最長 30 根", { hold: 30 }]];
const X1 = [["只紐約盤進場（13–21 UTC）", { nyOnly: true }], ["停損 h24+0.1×atr", { stopMode: "h24" }], ["停損 簇+0.5×atr", { sl: 0.5 }], ["掛法：限價簇中點（8 根內）", { entry: "limit" }], ["掛法：兩段掛（簇價／簇+0.3×atr 平均）", { entry: "two" }], ["只 BTC", { only: ["BTC"] }], ["只 ETH", { only: ["ETH"] }], ["不看日線 EMA50", { noGate: true }], ["碰 ≥3 的 sr1h", { touch: 3 }]];
const U1 = ["BTC", "ETH"].filter(c => data[c]);
const E1 = runExp("cluster", "名額①：壓力簇反彈空（BTC／ETH 1h；日線 <EMA50；sr1h 碰 ≥5／sr4h／4h 反彈 0.382–0.618 簇 ±0.3×atr 收回失敗 → 下一根開盤空；停損簇+1.0×atr；停利下方最近參考位；R:R ≥1.5；24 根）", U1, cluster, M1, N1, X1,
  { tf: "1h", q: main => ({ rrMed: qq(main.map(x => x.rr), 0.5) || 1.5 }) });
// 名額②
const M2 = { days: 10, stopPct: 0.005, rr: 2, hold: 18, tp: true };
const N2 = [["8 日高", { days: 8 }], ["12 日高", { days: 12 }], ["停損 +0.4%", { stopPct: 0.004 }], ["停損 +0.6%", { stopPct: 0.006 }], ["1.6R", { rr: 1.6 }], ["2.4R", { rr: 2.4 }], ["14 根時停", { hold: 14 }], ["22 根時停", { hold: 22 }]];
const X2 = [["加嚴：突破棒當日 OI 日變化 ≤0", { oiDown: true }], ["BTC＋ETH＋SOL", { only: coins }], ["不看日線 EMA50", { noGate: true }], ["只時停、不設 2R", { tp: false }], ["停損 +1.0%", { stopPct: 0.01 }]];
const E2 = runExp("fakeout", "名額②：4h 假突破 10 日高反手空（BTC；日線 <EMA50；4h 收上前 60 根最高、下一根收回其下 → 再下一根開盤空；停損突破棒高 ×1.005；2R 或 18 根）", ["BTC"], fakeout, M2, N2, X2,
  { tf: "4h", q: main => ({ stopMed: qq(main.map(x => x.r0).filter(x => x > 0), 0.5) || 0.02 }) });

// 做空研究員判準（名額①紐約腿）
const ny = E1.ex["只紐約盤進場（13–21 UTC）"];
const nyOK = ny && ny.IS.n >= 30 && ny.OOS.n >= 30 && ny.IS.avgR > 0 && ny.OOS.avgR > 0;
L.push("## 結論", "",
  `名額①壓力簇反彈空：全時段 ${E1.v.ALL.n} 筆 ${E1.v.ALL.win}%／${E1.v.ALL.avgR}R、回撤 ${E1.v.ALL.dd}%、一年 ${E1.v.ALL.perYear}R → 審查表 ${E1.A.res}。紐約腿單獨：${ny ? `${ny.ALL.n} 筆 ${ny.ALL.win}%／${ny.ALL.avgR}R（樣本內 ${ny.IS.n} 筆 ${ny.IS.avgR}R、樣本外 ${ny.OOS.n} 筆 ${ny.OOS.avgR}R）→ ${nyOK ? "紐約腿兩段都正且各 ≥30 筆＝劇本單紐約盤空單『可程式化』的證據成立" : "紐約腿未同時滿足『兩段 ≥30 筆且 >0』＝劇本單 14 組 +0.93R 目前仍只能當人工盤前室的實績，不能說已程式化重現"}` : "無"}。`,
  `名額②4h 假突破 10 日高反手空：${E2.v.ALL.n} 筆 ${E2.v.ALL.win}%／${E2.v.ALL.avgR}R、回撤 ${E2.v.ALL.dd}%、一年 ${E2.v.ALL.perYear}R → 審查表 ${E2.A.res}（樣本外 ${E2.v.OOS.n} 筆）。`,
  `波段A 原本（run51）：一年約 35R、回撤 23.2%、22.5%。上線規則：鐵律＋審查表都過才以「新增一組虛擬單並列」上線；判不了＝等樣本；再修＝回佇列；淘汰＝結案。`,
  `費率：有檔 ${frHit} 日、缺檔 ${frMiss} 日（以 0 計）。`, "",
  "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report74.md", L.join("\n"));
await fs.writeFile("lab/results74.json", JSON.stringify(OUT, (k, v) => k === "kept" ? undefined : v, 1));
console.log("完成", elapsed());
