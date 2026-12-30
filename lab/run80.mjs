// 策略實驗室 第八十輪（12/30 會議決議；run79 當晚出爐後立刻排的第二個名額）：波段A／B／B 先平 1/4 在「可實作幣池 P60」加「30 日均成交額下限」濾網 vs 兩種隨機對照
// 背景：run79 證實機器人實際在跑的池（動態池＋上市滿 60 天＝P60）上，波段A −0.037R／回撤 60.7%、波段B −0.069R＝沒有邊；
//   但 P60 再加「池內只留 30 日均成交額 ≥5 億U」（P60L5，平均每天只剩約 10 個幣）波段A 變 +0.293R／24.7%／150 筆、樣本內 +0.263／樣本外 +0.37、×1.5 +0.267、×2 +0.242、滾動 12 個月正窗 16/17；波段B +0.213R、B 1/4 +0.24R。
//   這和 11 月「波段A／B 加成交額濾網→不套用」的決定不衝突：那次是在 list19（事後挑的倖存者）上測，濾網砍單沒改善；這次是在誠實的池上，濾網是「有邊／沒邊」的分水嶺。但 12/13 run53 證明小樣本下「砍單本身」就能矇過鐵律，所以本輪重點是兩種隨機對照（審查表 B8）。
// 設計：基準池 P60（上市滿 60 天、前一日 30 日均成交額前 40）。濾網變體：L2／L3／L5（主版）／L7／L10（成交額下限 2／3／5／7／10 億U）、L5 配上市滿 90／180 天（鄰近 7 組）。每組跑 波段A、波段B、B 先平 1/4；主版另跑成本 ×1.5／×2、按月／季／滾動、按狀態。
//   對照①「隨機砍單」：從 P60 波段A 的原始訊號裡隨機保留與 L5 相同的筆數，200 次，取樣本內／樣本外平均R 的中位數與 95 分位、回撤中位數；主版要贏過 95 分位（樣本內與樣本外都要）。
//   對照②「隨機小池」：每週從 P60 的 40 個幣裡隨機抽與 L5 相同數量（約 10 個）當池，60 次，取全期與樣本外平均R 的 95 分位；主版要贏過 95 分位。這條回答「是不是只要池小、幣少就會變好」。
// 判準（會前寫死；「原本」依 run79 分支④＝P60 常數，鐵律對 P60 幾乎必過，所以改以絕對關卡＋對照為準，較嚴者優先）：
//   ①樣本內與樣本外各 ≥30 筆且平均R 都 >0；②回撤 <50% 且 ≤ list19 波段A 回撤（19.1%）的 1.5 倍（＝28.7%；比鐵律 1.2 倍寬，因為池小、筆少，但寫死不再放寬）；③成本 ×1.5 仍正（兩段）；④樣本外平均R ≥ 樣本內 50%；⑤滾動 12 個月正窗 ≥ 一半；
//   ⑥高原：L3／L5／L7 三格兩段都正（≥5 億不是尖峰）；⑦贏過隨機砍單 95 分位（樣本內與樣本外）；⑧贏過隨機小池 95 分位（全期與樣本外）；⑨勝率 > P60 勝率（鐵律「勝率提高」）。
//   九關全過＝合格 → 下一期實作新一組虛擬單「波段A-L5」（規則同波段A、池內只留 30 日均成交額 ≥5 億U）並列，不刪波段A；波段B 同樣九關（基準 P60 B）過才另加「波段B-L5」。少一關＝不合格，只准補測、不准微調（例如不准改成 4 億或 6 億再試）。
//   不合格時波段A／B／A-M 維持 run79 分支④「再修、不停單」；合格時因為 L5 版在同池上全面優於無濾網版，無濾網的波段A／B／A-M 進「停止新開單」審查（下一期會議裁決）。
// 偏誤交代：B1 已收盤 K、下一根開盤進；B2／B3 含下架幣、當時的前 40 名＋上市年齡；B4 分級成本；B6 7 變體×3 策略＋主版壓力＝全列；B7 65／35；B8 兩種隨機對照；B9 分狀態／按月／按季／滾動。本輪不改機器人、不上線、不下線。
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
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k80-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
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
  const { minAge = 0, minLiq = 0, randomK = 0, seed = 1 } = opts; const dc = {}, LIQ = {}, pre = {}, first = {};
  for (const cn of cs) { const m = new Map(); D[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; first[cn] = dk(D[cn].h[0].t) <= WIN0 + 2 ? -Infinity : dk(D[cn].h[0].t); const d = D[cn].d, lm = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) lm.set(dk(d[i].t), s / 30); } LIQ[cn] = lm; const c = D[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
  const poolCache = new Map();
  const poolAt = day => { if (!dynamicPool) return cs; if (poolCache.has(day)) return poolCache.get(day); const sc = []; for (const cn of cs) { const v = LIQ[cn].get(day); if (v > 0 && v >= minLiq && day - first[cn] >= minAge) sc.push([cn, v]); } sc.sort((x, y) => y[1] - x[1]); let p = sc.slice(0, 40).map(x => x[0]); if (randomK > 0 && p.length > randomK) { const r = prng(seed * 1000003 + Math.floor(day / 7)); const a = p.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } p = a.slice(0, randomK); } poolCache.set(day, p); return p; };
  const rkCache = new Map();
  const top = day => { if (rkCache.has(day)) return rkCache.get(day); const sc = []; for (const cn of poolAt(day)) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(day, s); return s; };
  const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && top(dk(t) - 1).has(cn);
  const tieredCost = (cn, t) => { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
  return { pre, okF, tieredCost, cs, poolAt, first };
}
const WIN0 = dk(data.BTC.h[0].t);
const CTX = buildCtx(data, coins, false);
const POOLS = [["P60 基準（上市滿 60 天、無成交額下限）", { minAge: 60 }], ["L2 ≥2 億U", { minAge: 60, minLiq: 2e8 }], ["L3 ≥3 億U", { minAge: 60, minLiq: 3e8 }], ["L5 ≥5 億U（主版）", { minAge: 60, minLiq: 5e8 }], ["L7 ≥7 億U", { minAge: 60, minLiq: 7e8 }], ["L10 ≥10 億U", { minAge: 60, minLiq: 10e8 }], ["L5 ＋上市滿 90 天", { minAge: 90, minLiq: 5e8 }], ["L5 ＋上市滿 180 天", { minAge: 180, minLiq: 5e8 }]];
const CTXS = POOLS.map(([lb, o]) => [lb, buildCtx(dataD, coinsD, true, o), o]);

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


for (const [, c, o] of CTXS) c.__o = o;
const OUT = { created: new Date().toISOString(), coins, coinsD: coinsD.length, period: [fmtD(t0), fmtD(cut), fmtD(t1)], pools: {} };
const L = ["# 策略實驗室 第八十輪：波段A／B／B 1/4 在可實作幣池 P60 加「30 日均成交額下限」濾網 vs 隨機砍單／隨機小池對照", "",
  `產生時間：${OUT.created}；list19 ${coins.length} 幣（只當參考）＋ 動態幣池 ${coinsD.length} 個歷史交易對（Binance 永續 USDT 全部、含已下架；基準 P60＝上市滿 60 天、每天前一日 30 日均成交額前 40 名）；Binance 永續 4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}）；成本分級（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "判準全部會前寫死（見 lab/run80.mjs 檔頭）。本輪不改任何機器人參數。", ""];
const mainA = seg(rawOf(CTX, A0)), mainB = seg(rawOf(CTX, B0));
L.push("## 參考：list19", "", ...HDR, rowT("波段A list19", mainA, ` ${bothPos(mainA) ? "✓" : "✗"} | 過（對 run51） |`), rowT("波段B list19", mainB, ` ${bothPos(mainB) ? "✓" : "✗"} | — |`), "");
console.log("list19 完成", elapsed());
function poolStats(ctx) { const days = []; for (let d = dk(t0); d <= dk(t1); d += 7) days.push(d); const sizes = days.map(d => ctx.poolAt(d).length); const ever = new Set(); for (const d of days) for (const cn of ctx.poolAt(d)) ever.add(cn); const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; const inL19 = days.map(d => { const p = ctx.poolAt(d); return p.length ? p.filter(cn => coins.includes(cn)).length / p.length : 0; }); return { avgSize: +avg(sizes).toFixed(1), minSize: Math.min(...sizes), ever: ever.size, l19: +(avg(inL19) * 100).toFixed(1), everList: [...ever] }; }
L.push("## 濾網變體", "", "| 池 | 每週抽樣平均池大小（最小） | 曾入池幣數 | 池內屬 list19 比例 |", "|---|---|---|---|");
const PS = {}; for (const [lb, ctx] of CTXS) { const s = poolStats(ctx); PS[lb] = s; L.push(`| ${lb} | ${s.avgSize}（${s.minSize}） | ${s.ever} | ${s.l19}% |`); }
L.push("", `L5 曾入池幣：${PS[CTXS[3][0]].everList.join("、")}`, "");
const RES = {};
for (const [lb, ctx] of CTXS) {
  const A = seg(rawOf(ctx, A0)), B = seg(rawOf(ctx, B0)), B4r = seg(rawOf(ctx, B4));
  RES[lb] = { A, B, B4: B4r, rawA: rawOf(ctx, A0), rawB: rawOf(ctx, B0), mo: monthly(A.ALL), moB: monthly(B.ALL) };
  console.log(lb, "完成", A.ALL.n, B.ALL.n, elapsed());
}
const K = POOLS.map(p => p[0]); const BASE = RES[K[0]], MAIN = RES[K[3]];
L.push("### 波段A（各變體）", "", ...HDR, ...K.map(k => rowT(k, RES[k].A, ` ${bothPos(RES[k].A) ? "✓" : "✗"} | ${ironPass(BASE.A, RES[k].A) ? "過" : "沒過"}（對 P60） |`)), "");
L.push("### 波段B 先平 1/3（各變體）", "", ...HDR, ...K.map(k => rowT(k, RES[k].B, ` ${bothPos(RES[k].B) ? "✓" : "✗"} | ${ironPass(BASE.B, RES[k].B) ? "過" : "沒過"}（對 P60 B） |`)), "");
L.push("### 波段B 先平 1/4（各變體）", "", ...HDR, ...K.map(k => rowT(k, RES[k].B4, ` ${bothPos(RES[k].B4) ? "✓" : "✗"} | ${ironPass(RES[k].B, RES[k].B4) ? "過" : "沒過"}（對同池 B） |`)), "");
const A15 = seg(costMul(MAIN.rawA, 1.5)), A20 = seg(costMul(MAIN.rawA, 2)), B15 = seg(costMul(MAIN.rawB, 1.5));
L.push("### 主版 L5 壓力", "", ...HDR, rowT("L5 波段A 成本 ×1.5", A15, ` ${bothPos(A15) ? "✓" : "✗"} | — |`), rowT("L5 波段A 成本 ×2", A20, ` ${bothPos(A20) ? "✓" : "✗"} | — |`), rowT("L5 波段B 成本 ×1.5", B15, ` ${bothPos(B15) ? "✓" : "✗"} | — |`), "",
  `L5 波段A 損益兩平 ${breakEven(MAIN.rawA)}；按月正月 ${MAIN.mo.pos}/${MAIN.mo.months}、正季 ${MAIN.mo.qPos}/${MAIN.mo.qN}、滾動 12 個月正窗 ${MAIN.mo.rPos}/${MAIN.mo.rN}（最差窗 ${MAIN.mo.rollMin}R）；按季：${MAIN.mo.q}`, `L5 波段A 按月：${MAIN.mo.text}`,
  `L5 波段A 按狀態：${fmtM(MAIN.A.ALL.byState)}；出場桶：${fmtM(MAIN.A.ALL.byWhy)}`, `L5 波段B 按月正月 ${MAIN.moB.pos}/${MAIN.moB.months}、滾動正窗 ${MAIN.moB.rPos}/${MAIN.moB.rN}；按狀態：${fmtM(MAIN.B.ALL.byState)}`,
  `P60 基準 波段A 按狀態：${fmtM(BASE.A.ALL.byState)}`, "");
console.log("變體完成", elapsed());

// 對照①：隨機砍單（從 P60 原始訊號保留與 L5 相同筆數）
const pct = (arr, p) => { const a = arr.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return NaN; return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
function randDrop(rawBase, keepN, times, seed0, label) { const r = prng(seed0); const IS = [], OOS = [], ALL = [], DD = []; for (let k = 0; k < times; k++) { const a = rawBase.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const s = seg(a.slice(0, keepN)); IS.push(s.IS.avgR); OOS.push(s.OOS.avgR); ALL.push(s.ALL.avgR); DD.push(s.ALL.dd); } return { label, times, keepN, IS: { med: pct(IS, 0.5), p95: pct(IS, 0.95) }, OOS: { med: pct(OOS, 0.5), p95: pct(OOS, 0.95) }, ALL: { med: pct(ALL, 0.5), p95: pct(ALL, 0.95) }, DD: { med: pct(DD, 0.5) } }; }
const rdA = randDrop(BASE.rawA, MAIN.rawA.length, 200, 80, "波段A"), rdB = randDrop(BASE.rawB, MAIN.rawB.length, 200, 81, "波段B");
console.log("隨機砍單完成", elapsed());
// 對照②：隨機小池（每週從 P60 的 40 幣抽 K 個）
const Kpool = Math.max(3, Math.round(PS[K[3]].avgSize)); const RP_N = MOCK ? 5 : 60;
const rpIS = [], rpOOS = [], rpALL = [], rpDD = [];
for (let s = 1; s <= RP_N; s++) { const ctx = buildCtx(dataD, coinsD, true, { minAge: 60, randomK: Kpool, seed: s }); const tr = ctx.cs.flatMap(cn => swing(ctx, cn, A0)); const v = seg(tr); rpIS.push(v.IS.avgR); rpOOS.push(v.OOS.avgR); rpALL.push(v.ALL.avgR); rpDD.push(v.ALL.dd); if (s % 10 === 0) console.log("隨機小池", s, elapsed()); }
const rp = { K: Kpool, times: RP_N, IS: { med: pct(rpIS, 0.5), p95: pct(rpIS, 0.95) }, OOS: { med: pct(rpOOS, 0.5), p95: pct(rpOOS, 0.95) }, ALL: { med: pct(rpALL, 0.5), p95: pct(rpALL, 0.95) }, DD: { med: pct(rpDD, 0.5) } };
const f3 = x => Number.isFinite(x) ? x.toFixed(3) : "—";
L.push("## 對照", "", `對照① 隨機砍單（P60 波段A ${BASE.rawA.length} 個原始訊號隨機保留 ${rdA.keepN} 個、200 次）：樣本內 中位 ${f3(rdA.IS.med)}／95 分位 ${f3(rdA.IS.p95)}；樣本外 中位 ${f3(rdA.OOS.med)}／95 分位 ${f3(rdA.OOS.p95)}；全期 中位 ${f3(rdA.ALL.med)}／95 分位 ${f3(rdA.ALL.p95)}；回撤中位 ${f3(rdA.DD.med)}%。**L5 波段A：樣本內 ${MAIN.A.IS.avgR}、樣本外 ${MAIN.A.OOS.avgR}、全期 ${MAIN.A.ALL.avgR}、回撤 ${MAIN.A.ALL.dd}%。**`,
  `對照① 波段B（${BASE.rawB.length}→${rdB.keepN}）：樣本內 95 分位 ${f3(rdB.IS.p95)}、樣本外 95 分位 ${f3(rdB.OOS.p95)}；L5 波段B 樣本內 ${MAIN.B.IS.avgR}、樣本外 ${MAIN.B.OOS.avgR}。`,
  `對照② 隨機小池（每週從 P60 的 40 幣隨機抽 ${rp.K} 個、${rp.times} 次、波段A）：樣本內 中位 ${f3(rp.IS.med)}／95 分位 ${f3(rp.IS.p95)}；樣本外 中位 ${f3(rp.OOS.med)}／95 分位 ${f3(rp.OOS.p95)}；全期 中位 ${f3(rp.ALL.med)}／95 分位 ${f3(rp.ALL.p95)}；回撤中位 ${f3(rp.DD.med)}%。`, "");
OUT.rand = { drop: { A: rdA, B: rdB }, pool: rp };

// 判定
function judge(S, base, rd, isA) {
  const V = S; const plateau = [K[2], K[3], K[4]].every(k => bothPos(isA ? RES[k].A : RES[k].B));
  const c = {
    "①兩段各 ≥30 且平均R 都 >0": V.IS.n >= 30 && V.OOS.n >= 30 && V.IS.avgR > 0 && V.OOS.avgR > 0,
    "②回撤 <50% 且 ≤ list19 同策略 1.5 倍": V.ALL.dd < 50 && V.ALL.dd <= 1.5 * (isA ? mainA : mainB).ALL.dd + 1e-9,
    "③成本 ×1.5 兩段仍正": (isA ? A15 : B15).IS.avgR > 0 && (isA ? A15 : B15).OOS.avgR > 0,
    "④樣本外 ≥ 樣本內 50%": V.OOS.avgR >= 0.5 * V.IS.avgR,
    "⑤滾動 12 月正窗 ≥ 一半": (isA ? MAIN.mo : MAIN.moB).rN > 0 && (isA ? MAIN.mo : MAIN.moB).rPos * 2 >= (isA ? MAIN.mo : MAIN.moB).rN,
    "⑥高原 L3／L5／L7 兩段都正": plateau,
    "⑦贏過隨機砍單 95 分位（樣本內與樣本外）": V.IS.avgR > rd.IS.p95 && V.OOS.avgR > rd.OOS.p95,
    "⑧贏過隨機小池 95 分位（全期與樣本外）": isA ? (V.ALL.avgR > rp.ALL.p95 && V.OOS.avgR > rp.OOS.p95) : true,
    "⑨勝率 > P60 同策略": V.ALL.win > base.ALL.win,
  };
  if (!isA) c["⑧贏過隨機小池 95 分位（全期與樣本外）"] = V.ALL.avgR > rp.ALL.p95 && V.OOS.avgR > rp.OOS.p95; // 小池對照只跑波段A，波段B 借用同門檻（較嚴）
  return { c, pass: Object.values(c).every(Boolean) };
}
const jA = judge(MAIN.A, BASE.A, rdA, true), jB = judge(MAIN.B, BASE.B, rdB, false);
L.push("## 判定", "", "### 波段A-L5", "", ...Object.entries(jA.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jA.pass ? "合格——下一期實作新一組虛擬單「波段A-L5」（規則同波段A、池內只留 30 日均成交額 ≥5 億U）並列，不刪波段A；無濾網的波段A／A-M 進停止新開單審查" : "不合格（只准補測、不准微調門檻）；波段A／B／A-M 維持 run79 分支④「再修、不停單」"}**`, "",
  "### 波段B-L5", "", ...Object.entries(jB.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jB.pass ? "合格——下一期實作「波段B-L5」並列" : "不合格（只准補測）"}**；B 先平 1/4 在 L5：${MAIN.B4.ALL.avgR}R／一年 ${MAIN.B4.ALL.perYear}R vs 1/3 ${MAIN.B.ALL.avgR}R／${MAIN.B.ALL.perYear}R（${ironPass(MAIN.B, MAIN.B4) ? "鐵律過" : "鐵律沒過"}）。`, "");
OUT.verdict = { A: jA, B: jB };
L.push("## 結論", "",
  `L5 波段A ${MAIN.A.ALL.n} 筆 ${MAIN.A.ALL.win}%／${MAIN.A.ALL.avgR}R／回撤 ${MAIN.A.ALL.dd}%／一年 ${MAIN.A.ALL.perYear}R（P60 基準 ${BASE.A.ALL.avgR}R／${BASE.A.ALL.dd}%；list19 ${mainA.ALL.avgR}R／${mainA.ALL.dd}%）：${jA.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jA.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。`,
  `L5 波段B ${MAIN.B.ALL.n} 筆 ${MAIN.B.ALL.win}%／${MAIN.B.ALL.avgR}R／回撤 ${MAIN.B.ALL.dd}%／一年 ${MAIN.B.ALL.perYear}R：${jB.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jB.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。`,
  `隨機砍單 95 分位：樣本內 ${f3(rdA.IS.p95)}／樣本外 ${f3(rdA.OOS.p95)}；隨機小池 95 分位：全期 ${f3(rp.ALL.p95)}／樣本外 ${f3(rp.OOS.p95)}。`,
  "本輪不改任何機器人參數、不上線、不下線；合格項目下一期會議再實作。", "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report80.md", L.join("\n"));
await fs.writeFile("lab/results80.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
