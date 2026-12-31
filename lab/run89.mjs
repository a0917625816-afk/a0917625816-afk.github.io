// 策略實驗室 第八十九輪（12/31 策略會議第八十輪名額①；編號接在 v2 線 run81～88 之後）：波段A／B 在可實作幣池 P60 上「20 日漲幅前 10」排名變體 vs 隨機對照
// 背景：run79 證實機器人實際在跑的池（動態池＋上市滿 60 天＝P60）上波段A −0.037R／回撤 60.7%（沒有邊）；run80 的對照②「每週從 P60 隨機抽 10 個幣、池內全部合格就進」
//   中位數 +0.211R、95 分位 +0.579R，比 L5 濾網版 +0.293R 還好——暗示「追 20 日漲最多的前 10 名」這個排名在誠實池上是反邊（run14 做空版追最強／最弱都虧是同一件事的另一面）。
// 設計：池固定 P60（上市滿 60 天、前一日 30 日均成交額前 40），只改「排名」：前 5／前 10（現行＝基準）／前 20／不排名（主版：池內 40 幣只要突破 55 根新高＋EMA200 之上＋BTC>EMA50 就進）
//   ／不排名但 20 日漲幅 >0（高原鄰格）／倒序（20 日漲幅最弱 10 名，對照）。每格波段A、波段B（先平 1/3）各一列，兩段、成本 ×1.5／×2、按月／季／滾動、按狀態、出場桶。
//   對照①「隨機砍單」：從「不排名」的原始訊號裡隨機保留與「前 10」相同筆數，200 次——問的是「前 10 這個挑法有沒有比隨機挑好」。
//   對照②「隨機小池」：run80 同設定（每週從 P60 的 40 幣隨機抽 10 個、60 次）——問的是「不排名」有沒有輸給隨機小池。
// 判準（12/30 會前寫死，審查員 12/31 開跑前更正一條，寫在這裡公開）：主版＝「不排名」波段A。
//   ①樣本內與樣本外各 ≥30 筆且平均R 都 >0；②回撤 <50%；③成本 ×1.5 兩段仍正；④樣本外平均R ≥ 樣本內 50%；⑤滾動 12 個月正窗 ≥ 一半；
//   ⑥高原：前 20／不排名／不排名>0 三格兩段都正；
//   ⑦排名無價值（更正：原文「主版贏隨機砍單 95 分位」是拿母體跟自己的子樣本比、幾乎必敗，題意是「排名有沒有用」）＝「前 10 現行」沒贏過隨機砍單 95 分位（樣本內與樣本外），且「不排名」全期平均R ≥ 隨機砍單中位數；
//   ⑧不輸隨機小池中位數（全期與樣本外）且回撤 ≤ 小池回撤中位數；⑨勝率 > P60 前 10（現行）。
//   九關全過＝合格 → 下一期實作新一組虛擬單「波段A-N」（規則同波段A、取消 20 日漲幅前 10 排名）並列，不刪波段A；波段B 不排名另判、合格才同列「波段B-N」。
//   不合格＝只准補測，不准把前 10 改前 15 再試；波段A／B／A-M 維持 run79 分支④「再修、不停單；btcUp 翻正時若無合格版本就停新開單」。
// 偏誤交代：B1 已收盤 K、下一根開盤進；B2／B3 含下架幣、當時的前 40 名＋上市年齡；B4 分級成本（費率未計、與 run79／80 同口徑）；B6 6 變體×2 策略＝12 格全列不挑，主版只有一格；B7 切點 65/35 同 run77～80；B8 兩種隨機對照；B9 按狀態拆。
// 本輪不改任何機器人參數。試跑：MOCK=1 N_COINS=4 MONTHS=14 node lab/run89.mjs
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 30), MOCK = !!process.env.MOCK;
const H1 = 36e5, H4 = 144e5, D1 = 864e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;
const EXCLUDE = new Set("MU MUU SKHYNIX TSM SOXL SNDK SNXX QQQ SPY NVDA TSLA AAPL AMZN META GOOGL MSFT COIN MSTR HOOD XAU XAG WDC AMD INTC CRCL PAXG XAUT USDC FDUSD USDE BUSD TUSD USDP DAI".split(" "));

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
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k89-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
// 全部歷史交易對（含下架）：S3 目錄列表
async function listAllSymbols() {
  const base = "https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=data/futures/um/monthly/klines/";
  const out = []; let marker = "";
  for (let page = 0; page < 20; page++) {
    const r = await fetch(base + (marker ? `&marker=${encodeURIComponent(marker)}` : "")); if (!r.ok) throw new Error("S3 HTTP " + r.status);
    const x = await r.text(); const ps = [...x.matchAll(/<Prefix>data\/futures\/um\/monthly\/klines\/([^<\/]+)\/<\/Prefix>/g)].map(m => m[1]);
    out.push(...ps); const trunc = /<IsTruncated>true<\/IsTruncated>/.test(x); const nm = x.match(/<NextMarker>([^<]+)<\/NextMarker>/);
    if (!trunc) break; marker = nm ? nm[1] : `data/futures/um/monthly/klines/${ps.at(-1)}/`;
  }
  return [...new Set(out)];
}
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, n, dt) { const r = prng(seed); const out = []; let p = 100 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; let drift = 0; const sg = 0.012 * Math.sqrt(dt / H1); for (let i = 0; i < n; i++) { if (i % 200 === 0) drift = (r() - 0.45) * 0.004 * Math.sqrt(dt / H1); const o = p; const c = o * (1 + (r() - 0.5) * sg + drift); const q = 3e9 / (D1 / dt) * (0.4 + r() * 1.2) * (seed % 5 + 1) / 3; out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + r() * sg * 0.3), l: Math.min(o, c) * (1 - r() * sg * 0.3), c, v: q / o, q }); p = c; } return out; }
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q; } } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const yms = ymList(MONTHS);

// ===== 資料 A：list19 4h（同 run77）=====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const data = {};
await pool(LIST19.slice(0, N_COINS), async cn => {
  try {
    let h, miss = 0;
    if (MOCK) h = mock(cn.charCodeAt(0) * 7 + cn.length, MONTHS * 30 * 6, H4);
    else { const r = await binanceK(cn + "USDT", "4h", yms); h = r.k; miss = r.miss; }
    if (h.length < MONTHS * 30 * 6 * 0.9) { console.log("4h 太短", cn, h.length); return; }
    data[cn] = { h, d: agg(h, D1), miss };
  } catch (e) { console.log("失敗", cn, e.message); }
}, 6);
const coins = LIST19.filter(c => data[c]); console.log("list19 幣種", coins.length, elapsed());
if (!data.BTC) throw new Error("沒有 BTC");

// ===== 資料 B：全部歷史交易對（含下架）4h =====
const dataD = {}; let allSyms = [];
if (MOCK) allSyms = ["BTC", "ETH", "SOL", "XRP", "AAA", "BBB", "CCC", "DDD", "EEE", "FFF"].map(x => x + "USDT");
else { try { allSyms = (await listAllSymbols()).filter(s => s.endsWith("USDT") && !s.includes("_") && !EXCLUDE.has(s.slice(0, -4))); } catch (e) { console.log("S3 列表失敗", e.message); } }
console.log("歷史交易對", allSyms.length, elapsed());
let kFetched = 0;
await pool(allSyms, async sym => {
  const cn = sym.slice(0, -4);
  try {
    let h;
    if (MOCK) { if (data[cn]) h = data[cn].h; else { const n = Math.floor(MONTHS * 30 * 6 * (0.3 + prng(cn.charCodeAt(0))() * 0.7)); const full = mock(cn.charCodeAt(0) * 11 + 3, MONTHS * 30 * 6, H4); h = cn < "DDD" ? full.slice(0, n) : full.slice(-n); } }
    else if (data[cn]) h = data[cn].h;
    else { const r = await binanceK(sym, "4h", yms, 3); h = r.k; }
    kFetched++; if (kFetched % 50 === 0) console.log("已抓", kFetched, elapsed());
    if (h.length < 300) return; // 不到 50 天的直接略過（EMA200＋突破 55 根本來就進不了場）
    dataD[cn] = { h, d: agg(h, D1) };
  } catch (e) { console.log("失敗", sym, e.message); }
}, 10);
const coinsD = Object.keys(dataD); console.log("動態池幣種", coinsD.length, elapsed());

// ===== 共用：濾網、狀態、成本 =====
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const bA = atr(bD, 14);
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const belowE50 = t => { const v = btcUp.get(dk(t) - 1); return v == null ? null : !v; };
function buildCtx(D, cs, dynamicPool, opts = {}) {
  const { minAge = 0, minLiq = 0, randomK = 0, seed = 1, rank = { mode: "top", n: 10, posOnly: true } } = opts; const dc = {}, LIQ = {}, pre = {}, first = {};
  for (const cn of cs) { const m = new Map(); D[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; first[cn] = dk(D[cn].h[0].t) <= WIN0 + 2 ? -Infinity : dk(D[cn].h[0].t); const d = D[cn].d, lm = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) lm.set(dk(d[i].t), s / 30); } LIQ[cn] = lm; const c = D[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
  const poolCache = new Map();
  const poolAt = day => { if (!dynamicPool) return cs; if (poolCache.has(day)) return poolCache.get(day); const sc = []; for (const cn of cs) { const v = LIQ[cn].get(day); if (v > 0 && v >= minLiq && day - first[cn] >= minAge) sc.push([cn, v]); } sc.sort((x, y) => y[1] - x[1]); let p = sc.slice(0, 40).map(x => x[0]); if (randomK > 0 && p.length > randomK) { const r = prng(seed * 1000003 + Math.floor(day / 7)); const a = p.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } p = a.slice(0, randomK); } poolCache.set(day, p); return p; };
  const rkCache = new Map();
  // 排名變體：top＝20 日漲幅前 n（posOnly＝要 >0，現行）；all＝池內全部（posOnly 可選）；bottom＝20 日漲幅最弱 n 名（對照）
  const sel = day => { if (rkCache.has(day)) return rkCache.get(day); const sc = []; for (const cn of poolAt(day)) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); let pick; if (rank.mode === "all") pick = sc; else if (rank.mode === "bottom") pick = sc.slice(-rank.n); else pick = sc.slice(0, rank.n); if (rank.posOnly) pick = pick.filter(x => x[1] > 0); const s = new Set(pick.map(x => x[0])); rkCache.set(day, s); return s; };
  const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && sel(dk(t) - 1).has(cn);
  const tieredCost = (cn, t) => { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
  return { pre, okF, tieredCost, cs, poolAt, first, __o: opts };
}
const WIN0 = dk(data.BTC.h[0].t);
const CTX = buildCtx(data, coins, false);
const VARS = [
  ["前 5", { mode: "top", n: 5, posOnly: true }],
  ["前 10（現行＝基準）", { mode: "top", n: 10, posOnly: true }],
  ["前 20", { mode: "top", n: 20, posOnly: true }],
  ["不排名（主版）", { mode: "all", n: 40, posOnly: false }],
  ["不排名但 20 日漲幅 >0", { mode: "all", n: 40, posOnly: true }],
  ["倒序：最弱 10 名（對照）", { mode: "bottom", n: 10, posOnly: false }],
];
const CTXS = VARS.map(([lb, rk]) => [lb, buildCtx(dataD, coinsD, true, { minAge: 60, rank: rk }), rk]);
// ===== 波段引擎（run51／run77 同版）=====
function swing(ctx, cn, Q) {
  const { N, M, stopK, tp, f, be } = Q, P = ctx.pre[cn], c = P.c, a = P.a, out = [];
  let pos = null;
  for (let i = Math.max(N, 210); i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.l <= pos.st) { ex = Math.min(b.o, pos.st); why = "停損"; }
      else {
        if (tp && !pos.took && b.h >= pos.e + tp * pos.r) { pos.took = true; pos.real += f * tp; if (be) pos.st = Math.max(pos.st, pos.e + 0.05 * pos.r); }
        let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) { ex = b.c; why = "跌破低點"; }
      }
      if (ex != null) { const left = pos.took ? 1 - f : 1; const gross = pos.real + left * (ex - pos.e) / pos.r, costR = pos.cost * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + H4, R: gross - costR, gross, costR, state: pos.state, why }); pos = null; }
      continue;
    }
    let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(b.c > hi)) continue;
    if (!(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!ctx.okF(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, real: 0, took: false, cost: ctx.tieredCost(cn, t), state: stateAt(t) };
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byMonth = {}, byReg = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); acc(byReg, x.reg || "", x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byMonth: fin(byMonth), byReg: fin(byReg) };
}
const t0 = data.BTC.h[0].t + 45 * D1, t1 = data.BTC.h.at(-1).t, cut = t0 + SPLIT * (t1 - t0);
const seg = tr => ({ IS: portfolio(tr, t0, cut), OOS: portfolio(tr, cut, Infinity, 5, t1), ALL: portfolio(tr, t0, Infinity, 5, t1) });
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
const bothPos = v => v.IS.n >= 30 && v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0;
const ironPass = (base, v) => okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS);
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", q: "無", roll: "無" }; const pos = ms.filter(([, v]) => v.sumR > 0).length; const tot = ms.reduce((a, [, v]) => a + v.sumR, 0); const top2 = ms.map(([, v]) => v.sumR).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0);
  // 按季（含 0 筆月＝0）與滾動 12 個月
  const first = ms[0][0], last = ms.at(-1)[0]; const all = []; for (let y = +first.slice(0, 4), m = +first.slice(5); `${y}-${String(m).padStart(2, "0")}` <= last;) { const k = `${y}-${String(m).padStart(2, "0")}`; all.push([k, p.byMonth[k] ? p.byMonth[k].sumR : 0]); m++; if (m > 12) { m = 1; y++; } }
  const qs = {}; for (const [k, v] of all) { const qk = `${k.slice(0, 4)}Q${Math.ceil(+k.slice(5) / 3)}`; qs[qk] = (qs[qk] || 0) + v; } const qe = Object.entries(qs); const qPos = qe.filter(([, v]) => v > 0).length;
  const rolls = []; for (let i = 11; i < all.length; i++) rolls.push(all.slice(i - 11, i + 1).reduce((a, [, v]) => a + v, 0)); const rPos = rolls.filter(v => v > 0).length;
  return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、"), qPos, qN: qe.length, q: qe.map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v.toFixed(1)}`).join("、"), rPos, rN: rolls.length, rollMin: rolls.length ? +Math.min(...rolls).toFixed(1) : null }; }
const fmtM = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const rowT = (label, r, extra = "") => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R）|${extra}`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 | 兩段都正 | 鐵律（對基準） |", "|---|---|---|---|---|---|"];
const RUN51_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231 } };
const A0 = { N: 55, M: 27, stopK: 2, tp: 0, f: 0, be: false }, B0 = { ...A0, tp: 1, f: 1 / 3, be: true }, B4 = { ...B0, f: 0.25 };
const cache = new Map();
const rawOf = (ctx, Q) => { const key = (ctx === CTX ? "L" : "D" + JSON.stringify(ctx.__o || {})) + JSON.stringify(Q); if (!cache.has(key)) cache.set(key, ctx.cs.flatMap(cn => swing(ctx, cn, Q))); return cache.get(key); };

const OUT = { created: new Date().toISOString(), coins, coinsD: coinsD.length, period: [fmtD(t0), fmtD(cut), fmtD(t1)], vars: {} };
const L = ["# 策略實驗室 第八十九輪：波段A／B 在可實作幣池 P60 上的「20 日漲幅前 10」排名變體 vs 隨機對照", "",
  `產生時間：${OUT.created}；list19 ${coins.length} 幣（只當參考）＋ 動態幣池 ${coinsD.length} 個歷史交易對（Binance 永續 USDT 全部、含已下架；P60＝上市滿 60 天、每天前一日 30 日均成交額前 40 名）；Binance 永續 4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}）；成本分級（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "判準全部會前寫死（見 lab/run89.mjs 檔頭；⑦的更正也寫在檔頭）。本輪不改任何機器人參數。", ""];
const mainA = seg(rawOf(CTX, A0)), mainB = seg(rawOf(CTX, B0));
L.push("## 參考：list19（倖存者池，只看不判）", "", ...HDR, rowT("波段A list19", mainA, ` ${bothPos(mainA) ? "✓" : "✗"} | — |`), rowT("波段B list19", mainB, ` ${bothPos(mainB) ? "✓" : "✗"} | — |`), "");
console.log("list19 完成", elapsed());
function poolStats(ctx) { const days = []; for (let d = dk(t0); d <= dk(t1); d += 7) days.push(d); const sizes = days.map(d => ctx.poolAt(d).length); const ever = new Set(); for (const d of days) for (const cn of ctx.poolAt(d)) ever.add(cn); const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; return { avgSize: +avg(sizes).toFixed(1), minSize: Math.min(...sizes), ever: ever.size }; }
const PS = poolStats(CTXS[1][1]);
L.push(`P60 池：每週抽樣平均池大小 ${PS.avgSize}（最小 ${PS.minSize}）、曾入池幣數 ${PS.ever}。六個排名變體用同一個池，只改「池內哪些幣可以進場」。`, "");
const RES = {};
for (const [lb, ctx] of CTXS) {
  const A = seg(rawOf(ctx, A0)), B = seg(rawOf(ctx, B0));
  RES[lb] = { A, B, rawA: rawOf(ctx, A0), rawB: rawOf(ctx, B0), mo: monthly(A.ALL), moB: monthly(B.ALL), A15: seg(costMul(rawOf(ctx, A0), 1.5)), A20: seg(costMul(rawOf(ctx, A0), 2)), B15: seg(costMul(rawOf(ctx, B0), 1.5)) };
  OUT.vars[lb] = { A: RES[lb].A, B: RES[lb].B, A15: RES[lb].A15.ALL, A20: RES[lb].A20.ALL, rawA: RES[lb].rawA.length, rawB: RES[lb].rawB.length, mo: RES[lb].mo, moB: RES[lb].moB };
  console.log(lb, "完成", A.ALL.n, B.ALL.n, elapsed());
}
const K = VARS.map(p => p[0]); const BASE = RES[K[1]], MAIN = RES[K[3]];
L.push("## 排名變體（共 6 變體 × 2 策略＝12 格，全列不挑；主版只有「不排名」波段A 一格）", "");
L.push("### 波段A", "", ...HDR, ...K.map(k => rowT(k, RES[k].A, ` ${bothPos(RES[k].A) ? "✓" : "✗"} | ${ironPass(BASE.A, RES[k].A) ? "過" : "沒過"}（對前 10） |`)), "");
L.push("### 波段B 先平 1/3", "", ...HDR, ...K.map(k => rowT(k, RES[k].B, ` ${bothPos(RES[k].B) ? "✓" : "✗"} | ${ironPass(BASE.B, RES[k].B) ? "過" : "沒過"}（對前 10 B） |`)), "");
L.push("### 成本壓力（每格波段A ×1.5／×2、波段B ×1.5；格式 樣本內／樣本外／全期 平均R）", "", "| 變體 | A ×1.5 | A ×2 | B ×1.5 | A 損益兩平 | 原始訊號數 A／B |", "|---|---|---|---|---|---|");
for (const k of K) { const r = RES[k]; L.push(`| ${k} | ${r.A15.IS.avgR}／${r.A15.OOS.avgR}／${r.A15.ALL.avgR} | ${r.A20.IS.avgR}／${r.A20.OOS.avgR}／${r.A20.ALL.avgR} | ${r.B15.IS.avgR}／${r.B15.OOS.avgR}／${r.B15.ALL.avgR} | ${breakEven(r.rawA)} | ${r.rawA.length}／${r.rawB.length} |`); }
L.push("", "### 時間穩定（波段A：正月／正季／滾動 12 個月正窗、最差窗）", "", "| 變體 | 正月 | 正季 | 滾動正窗（最差窗） | 前兩名月份占比 |", "|---|---|---|---|---|");
for (const k of K) { const m = RES[k].mo; L.push(`| ${k} | ${m.pos}/${m.months} | ${m.qPos}/${m.qN} | ${m.rPos}/${m.rN}（${m.rollMin}R） | ${m.top2 ?? "—"} |`); }
L.push("", `主版 不排名 波段A 按月：${MAIN.mo.text}`, `主版 按季：${MAIN.mo.q}`, `主版 按狀態：${fmtM(MAIN.A.ALL.byState)}；出場桶：${fmtM(MAIN.A.ALL.byWhy)}`, `前 10（現行）按狀態：${fmtM(BASE.A.ALL.byState)}`, `倒序 按狀態：${fmtM(RES[K[5]].A.ALL.byState)}`, `主版 波段B 按月正月 ${MAIN.moB.pos}/${MAIN.moB.months}、滾動正窗 ${MAIN.moB.rPos}/${MAIN.moB.rN}；按狀態：${fmtM(MAIN.B.ALL.byState)}`, "");
console.log("變體完成", elapsed());

// 對照①：隨機砍單（從「不排名」原始訊號保留與「前 10」相同筆數）
const pct = (arr, p) => { const a = arr.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return NaN; return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
function randDrop(rawBase, keepN, times, seed0, label) { const r = prng(seed0); const IS = [], OOS = [], ALL = [], DD = []; for (let k = 0; k < times; k++) { const a = rawBase.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const s = seg(a.slice(0, keepN)); IS.push(s.IS.avgR); OOS.push(s.OOS.avgR); ALL.push(s.ALL.avgR); DD.push(s.ALL.dd); } return { label, times, keepN, IS: { med: pct(IS, 0.5), p95: pct(IS, 0.95), p05: pct(IS, 0.05) }, OOS: { med: pct(OOS, 0.5), p95: pct(OOS, 0.95), p05: pct(OOS, 0.05) }, ALL: { med: pct(ALL, 0.5), p95: pct(ALL, 0.95), p05: pct(ALL, 0.05) }, DD: { med: pct(DD, 0.5) } }; }
const RD_N = MOCK ? 10 : 200;
const rdA = randDrop(MAIN.rawA, BASE.rawA.length, RD_N, 89, "波段A"), rdB = randDrop(MAIN.rawB, BASE.rawB.length, RD_N, 90, "波段B");
console.log("隨機砍單完成", elapsed());
// 對照②：隨機小池（run80 同設定：每週從 P60 的 40 幣抽 10 個、池內 20 日漲幅 >0 就進）
const Kpool = 10, RP_N = MOCK ? 5 : 60;
const rpIS = [], rpOOS = [], rpALL = [], rpDD = [];
for (let s = 1; s <= RP_N; s++) { const ctx = buildCtx(dataD, coinsD, true, { minAge: 60, randomK: Kpool, seed: s }); const tr = ctx.cs.flatMap(cn => swing(ctx, cn, A0)); const v = seg(tr); rpIS.push(v.IS.avgR); rpOOS.push(v.OOS.avgR); rpALL.push(v.ALL.avgR); rpDD.push(v.ALL.dd); if (s % 10 === 0) console.log("隨機小池", s, elapsed()); }
const rp = { K: Kpool, times: RP_N, IS: { med: pct(rpIS, 0.5), p95: pct(rpIS, 0.95) }, OOS: { med: pct(rpOOS, 0.5), p95: pct(rpOOS, 0.95) }, ALL: { med: pct(rpALL, 0.5), p95: pct(rpALL, 0.95) }, DD: { med: pct(rpDD, 0.5) } };
const f3 = x => Number.isFinite(x) ? x.toFixed(3) : "—";
L.push("## 對照", "", `對照① 隨機砍單（「不排名」波段A ${MAIN.rawA.length} 個原始訊號隨機保留 ${rdA.keepN} 個＝前 10 的筆數、${RD_N} 次）：樣本內 5 分位／中位／95 分位 ${f3(rdA.IS.p05)}／${f3(rdA.IS.med)}／${f3(rdA.IS.p95)}；樣本外 ${f3(rdA.OOS.p05)}／${f3(rdA.OOS.med)}／${f3(rdA.OOS.p95)}；全期 ${f3(rdA.ALL.p05)}／${f3(rdA.ALL.med)}／${f3(rdA.ALL.p95)}；回撤中位 ${f3(rdA.DD.med)}%。**前 10（現行）：樣本內 ${BASE.A.IS.avgR}、樣本外 ${BASE.A.OOS.avgR}、全期 ${BASE.A.ALL.avgR}、回撤 ${BASE.A.ALL.dd}%；不排名：全期 ${MAIN.A.ALL.avgR}、回撤 ${MAIN.A.ALL.dd}%。**`,
  `對照① 波段B（${MAIN.rawB.length}→${rdB.keepN}）：樣本內 中位／95 分位 ${f3(rdB.IS.med)}／${f3(rdB.IS.p95)}、樣本外 ${f3(rdB.OOS.med)}／${f3(rdB.OOS.p95)}、全期中位 ${f3(rdB.ALL.med)}；前 10 B 樣本內 ${BASE.B.IS.avgR}、樣本外 ${BASE.B.OOS.avgR}；不排名 B 全期 ${MAIN.B.ALL.avgR}。`,
  `對照② 隨機小池（每週從 P60 的 40 幣隨機抽 ${rp.K} 個、${rp.times} 次、波段A）：樣本內 中位 ${f3(rp.IS.med)}／95 分位 ${f3(rp.IS.p95)}；樣本外 中位 ${f3(rp.OOS.med)}／95 分位 ${f3(rp.OOS.p95)}；全期 中位 ${f3(rp.ALL.med)}／95 分位 ${f3(rp.ALL.p95)}；回撤中位 ${f3(rp.DD.med)}%。`, "");
OUT.rand = { drop: { A: rdA, B: rdB }, pool: rp };

// 判定
function judge(S, base, rd, isA) {
  const V = S, R = isA ? k => RES[k].A : k => RES[k].B, X15 = isA ? MAIN.A15 : MAIN.B15, mo = isA ? MAIN.mo : MAIN.moB;
  const c = {
    "①兩段各 ≥30 且平均R 都 >0": V.IS.n >= 30 && V.OOS.n >= 30 && V.IS.avgR > 0 && V.OOS.avgR > 0,
    "②回撤 <50%": V.ALL.dd < 50,
    "③成本 ×1.5 兩段仍正": X15.IS.avgR > 0 && X15.OOS.avgR > 0,
    "④樣本外 ≥ 樣本內 50%": V.OOS.avgR >= 0.5 * V.IS.avgR,
    "⑤滾動 12 月正窗 ≥ 一半": mo.rN > 0 && mo.rPos * 2 >= mo.rN,
    "⑥高原 前 20／不排名／不排名>0 兩段都正": [K[2], K[3], K[4]].every(k => bothPos(R(k))),
    "⑦排名無價值：前 10 沒贏隨機砍單 95 分位（兩段）且不排名 ≥ 砍單中位": !(base.IS.avgR > rd.IS.p95 && base.OOS.avgR > rd.OOS.p95) && V.ALL.avgR >= rd.ALL.med,
    "⑧不輸隨機小池中位數（全期與樣本外）且回撤不更大": V.ALL.avgR >= rp.ALL.med && V.OOS.avgR >= rp.OOS.med && V.ALL.dd <= rp.DD.med + 1e-9,
    "⑨勝率 > P60 前 10（現行）": V.ALL.win > base.ALL.win,
  };
  return { c, pass: Object.values(c).every(Boolean) };
}
const jA = judge(MAIN.A, BASE.A, rdA, true), jB = judge(MAIN.B, BASE.B, rdB, false);
const rankHelps = BASE.A.IS.avgR > rdA.IS.p95 && BASE.A.OOS.avgR > rdA.OOS.p95, rankHurts = BASE.A.ALL.avgR < rdA.ALL.p05;
L.push("## 判定", "", "### 波段A-N（不排名，主版）", "", ...Object.entries(jA.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jA.pass ? "合格——下一期實作新一組虛擬單「波段A-N」（規則同波段A、取消 20 日漲幅前 10 排名）並列，不刪波段A" : "不合格（只准補測、不准把前 10 改前 15 再試）；波段A／B／A-M 維持 run79 分支④「再修、不停單；btcUp 翻正時若無合格版本就停新開單」"}**`, "",
  "### 波段B-N（不排名）", "", ...Object.entries(jB.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jB.pass ? "合格——下一期實作「波段B-N」並列" : "不合格（只准補測）"}**`, "",
  `排名本身的證據：前 10（現行）vs 隨機砍單——${rankHelps ? "前 10 贏過 95 分位＝排名有用" : rankHurts ? "前 10 低於 5 分位＝排名是反邊（追最強的幣反而更差）" : "前 10 落在隨機砍單的 5～95 分位之間＝排名沒有可分辨的價值"}；倒序（最弱 10 名）全期 ${RES[K[5]].A.ALL.avgR}R／${RES[K[5]].A.ALL.n} 筆。`, "");
OUT.verdict = { A: jA, B: jB, rankHelps, rankHurts };
L.push("## 結論", "",
  `不排名 波段A ${MAIN.A.ALL.n} 筆 ${MAIN.A.ALL.win}%／${MAIN.A.ALL.avgR}R／回撤 ${MAIN.A.ALL.dd}%／一年 ${MAIN.A.ALL.perYear}R（前 10 現行 ${BASE.A.ALL.avgR}R／${BASE.A.ALL.dd}%；list19 ${mainA.ALL.avgR}R／${mainA.ALL.dd}%）：${jA.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jA.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。`,
  `不排名 波段B ${MAIN.B.ALL.n} 筆 ${MAIN.B.ALL.win}%／${MAIN.B.ALL.avgR}R／回撤 ${MAIN.B.ALL.dd}%／一年 ${MAIN.B.ALL.perYear}R：${jB.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jB.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。`,
  `共 12 格（6 變體×2 策略）、兩段都正 ${K.filter(k => bothPos(RES[k].A)).length}／6（A）、${K.filter(k => bothPos(RES[k].B)).length}／6（B）；隨機砍單 95 分位：樣本內 ${f3(rdA.IS.p95)}／樣本外 ${f3(rdA.OOS.p95)}；隨機小池中位：全期 ${f3(rp.ALL.med)}／樣本外 ${f3(rp.OOS.med)}／回撤 ${f3(rp.DD.med)}%。`,
  "本輪不改任何機器人參數、不上線、不下線；合格項目下一期會議再實作。", "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report89.md", L.join("\n"));
await fs.writeFile("lab/results89.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
