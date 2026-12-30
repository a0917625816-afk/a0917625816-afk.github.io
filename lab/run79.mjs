// 策略實驗室 第七十九輪（12/30 會議決議；12/29 run78 裁決指定）：名額①＝波段A／B／B 先平 1/4 在「可實作幣池」重驗（不新增策略、不動任何參數，只換幣池定義）
// 背景：run78 用含下架幣的動態幣池（每天前一日 30 日均成交額前 40）重測波段A 只剩 +0.012R／回撤 54.2%／樣本外 −0.074R，而 list19（事後挑的倖存者 40 幣）是 +0.581R。
//   機器人（scripts/bot.mjs）實際用的池＝BingX 當天成交額前 40、且日線 ≥60 根（＝上市滿 60 天）。run78 的動態池沒有「上市滿 60 天」這條，剛上市的幣（上市首月常暴漲暴跌）會被 20 日漲幅前 10 撈進來。
// 本輪五個池（其餘規則全部同 run51／run77／run78 引擎，一個參數都不改）：
//   P0 動態池（run78 同版，無年齡濾網）；P60 動態池＋上市滿 60 天（＝機器人現行門檻，主版）；P90 ＋90 天；P180 ＋180 天；P60L5 ＝P60 且池內只留 30 日均成交額 ≥5 億U。
//   「上市日」＝該幣在 Binance 永續 4h 月檔第一根 K 的日期；資料窗第一個月就有資料的幣視為「老幣」（上市日不詳、至少早於資料窗），這會讓 2024-06 才上市的極少數幣被當老幣，誤差寫進報告。
// 每個池各跑 波段A、波段B（先平 1/3）、波段B 先平 1/4 三條，另列 波段A 成本 ×1.5／×2、按月／按季／滾動 12 個月（第 7 關）、按狀態、出場桶。共 5 池 × 3 策略＝15 組＋成本壓力，全部列出不挑（B6）。
// 判準（會前寫死，以 P60 為主版）：
//   (a) 第 2 關：波段A P60 樣本內與樣本外平均R 都 >0；(b) 第 3 關：回撤 <50%；(c) 第 4 關：成本 ×1.5 仍正；(d) 第 7 關：滾動 12 個月正窗 ≥ 一半 且 正季 ≥ 一半；(e) 鐵律對 run51 常數（兩段各 ≥30、勝率、平均R ≥90%、回撤 ≤1.2 倍）。
//   裁決分支：①P60 過 (a)(b)(c)(d)(e) ＝ list19 常數仍可當「原本」，run78 名額① 波段B2（先平 1/4）若在 P60 上也 ≥ 先平 1/3（平均R 與一年R）就可在下一期實作並列；
//   ②P60 不過但 P180 過 (a)(b)(c)(d) ＝ 邊只在老幣身上，機器人 UNIV 的「上市滿 60 天」要改 180 天 → 另開名額回測後才改 bot.mjs；
//   ③P60、P90、P180、P60L5 全部不過 (a) 或 (b) ＝ 波段A／B／A-M 的「原本」常數改用 P60 數字，三組進「停止新開單」審查（目前 btcUp=false 空手，不影響持倉）；list19 常數降級為「倖存者參考」。
//   (a)～(d) 全部過但 (e) 不過＝「有邊、但比 run51 少」，寫成「再修」，常數改用 P60、不停單。
// 偏誤交代（審查表 B）：B1 只用已收盤 K、下一根開盤進場；B2／B3 全部歷史交易對（含下架）＋當時的前 40 名＋上市年齡濾網（這就是本輪主題）；B4 分級成本（前一日 30 日均成交額）、停損以停損價或開盤較差者；B6 15 組全列；B7 65／35 切點同 run77／78；B8 對照＝run51 常數與 list19 同版；B9 分狀態／按月／按季／滾動。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查表只能更嚴。本輪不改機器人、不上線、不下線。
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
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k79-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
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
  const { minAge = 0, minLiq = 0 } = opts; const dc = {}, LIQ = {}, pre = {}, first = {};
  for (const cn of cs) { const m = new Map(); D[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; first[cn] = dk(D[cn].h[0].t) <= WIN0 + 2 ? -Infinity : dk(D[cn].h[0].t); const d = D[cn].d, lm = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) lm.set(dk(d[i].t), s / 30); } LIQ[cn] = lm; const c = D[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
  const poolCache = new Map();
  const poolAt = day => { if (!dynamicPool) return cs; if (poolCache.has(day)) return poolCache.get(day); const sc = []; for (const cn of cs) { const v = LIQ[cn].get(day); if (v > 0 && v >= minLiq && day - first[cn] >= minAge) sc.push([cn, v]); } sc.sort((x, y) => y[1] - x[1]); const p = sc.slice(0, 40).map(x => x[0]); poolCache.set(day, p); return p; };
  const rkCache = new Map();
  const top = day => { if (rkCache.has(day)) return rkCache.get(day); const sc = []; for (const cn of poolAt(day)) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(day, s); return s; };
  const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && top(dk(t) - 1).has(cn);
  const tieredCost = (cn, t) => { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
  return { pre, okF, tieredCost, cs, poolAt, first };
}
const WIN0 = dk(data.BTC.h[0].t);
const CTX = buildCtx(data, coins, false);
const POOLS = [["P0 動態池（無年齡濾網，run78 同版）", { minAge: 0 }], ["P60 動態池＋上市滿 60 天（機器人現行門檻，主版）", { minAge: 60 }], ["P90 ＋上市滿 90 天", { minAge: 90 }], ["P180 ＋上市滿 180 天", { minAge: 180 }], ["P60L5 ＋上市滿 60 天且 ≥5 億U", { minAge: 60, minLiq: 5e8 }]];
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
const L = ["# 策略實驗室 第七十九輪：波段A／B／B 先平 1/4 在「可實作幣池」重驗（上市滿 60／90／180 天、≥5 億U）", "",
  `產生時間：${OUT.created}；list19 ${coins.length} 幣（固定清單、有存活者偏差，只當參考）＋ 動態幣池 ${coinsD.length} 個歷史交易對（Binance 永續 USDT 全部、含已下架，每天取前一日 30 日均成交額前 40 名，再依各池加上市年齡／成交額濾網）；Binance 永續 4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}；日線由 4h 合成）；成本分級（依前一日 30 日均成交額：≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "判準全部會前寫死（見 lab/run79.mjs 檔頭）。本輪不改任何機器人參數、不新增策略；只換幣池定義。", ""];
const mainA = seg(rawOf(CTX, A0)), mainB = seg(rawOf(CTX, B0)), v4L = seg(rawOf(CTX, B4));
L.push("## 參考：list19（run78 同版）", "", ...HDR, rowT("波段A list19", mainA, ` ${bothPos(mainA) ? "✓" : "✗"} | ${ironPass(RUN51_A, mainA) ? "過" : "沒過"}（對 run51） |`), rowT("波段B 先平 1/3 list19", mainB, ` ${bothPos(mainB) ? "✓" : "✗"} | — |`), rowT("波段B 先平 1/4 list19", v4L, ` ${bothPos(v4L) ? "✓" : "✗"} | ${ironPass(mainB, v4L) ? "過" : "沒過"}（對 list19 B） |`), "");
OUT.list19 = { A: mainA, B: mainB, B4: v4L };
console.log("list19 完成", elapsed());

// 幣池組成統計
const newListed = coinsD.filter(cn => CTXS[0][1].first[cn] !== -Infinity).length;
const delisted = coinsD.filter(cn => dataD[cn].h.at(-1).t < t1 - 20 * D1).length;
L.push("## 五個池", "", `動態池 ${coinsD.length} 個交易對有 ≥50 天資料：資料窗內才上市（上市日可知）${newListed} 個、資料窗第一個月就有資料（視為老幣）${coinsD.length - newListed} 個、期末前 20 天以上就沒資料（已下架／停牌）${delisted} 個。`, "");
function poolStats(ctx) { const days = []; for (let d = dk(t0); d <= dk(t1); d += 7) days.push(d); const sizes = days.map(d => ctx.poolAt(d).length); const ever = new Set(); for (const d of days) for (const cn of ctx.poolAt(d)) ever.add(cn); const youngShare = days.map(d => { const p = ctx.poolAt(d); return p.length ? p.filter(cn => ctx.first[cn] !== -Infinity && d - ctx.first[cn] < 180).length / p.length : 0; }); const inL19 = days.map(d => { const p = ctx.poolAt(d); return p.length ? p.filter(cn => coins.includes(cn)).length / p.length : 0; }); const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; return { avgSize: +avg(sizes).toFixed(1), ever: ever.size, everDelisted: [...ever].filter(cn => dataD[cn].h.at(-1).t < t1 - 20 * D1).length, young: +(avg(youngShare) * 100).toFixed(1), l19: +(avg(inL19) * 100).toFixed(1) }; }
L.push("| 池 | 每週抽樣平均池大小 | 曾入池幣數 | 其中已下架 | 池內上市未滿 180 天的比例 | 池內屬 list19 的比例 |", "|---|---|---|---|---|---|");
const PS = {}; for (const [lb, ctx] of CTXS) { const s = poolStats(ctx); PS[lb] = s; L.push(`| ${lb} | ${s.avgSize} | ${s.ever} | ${s.everDelisted} | ${s.young}% | ${s.l19}% |`); }
L.push("");

// 每池三條
const RES = {}; const gate = {};
for (const [lb, ctx] of CTXS) {
  const A = seg(rawOf(ctx, A0)), B = seg(rawOf(ctx, B0)), B4r = seg(rawOf(ctx, B4)), A15 = seg(costMul(rawOf(ctx, A0), 1.5)), A20 = seg(costMul(rawOf(ctx, A0), 2)), B15 = seg(costMul(rawOf(ctx, B0), 1.5));
  const mo = monthly(A.ALL), moB = monthly(B.ALL);
  RES[lb] = { A, B, B4: B4r, A15, A20, B15, mo, moB, be: breakEven(rawOf(ctx, A0)) };
  const g = {
    "(a) 第 2 關 樣本內外平均R 都 >0": A.IS.avgR > 0 && A.OOS.avgR > 0,
    "(b) 第 3 關 回撤 <50%": A.ALL.dd < 50,
    "(c) 第 4 關 成本 ×1.5 仍正": A15.ALL.avgR > 0 && A15.IS.avgR > 0 && A15.OOS.avgR > 0,
    "(d) 第 7 關 滾動 12 月正窗 ≥ 一半 且 正季 ≥ 一半": mo.rN > 0 && mo.rPos * 2 >= mo.rN && mo.qPos * 2 >= mo.qN,
    "(e) 鐵律對 run51 常數": ironPass(RUN51_A, A),
    "B：樣本內外平均R 都 >0": B.IS.avgR > 0 && B.OOS.avgR > 0,
    "B 先平 1/4 ≥ 先平 1/3（平均R 與一年R）": B4r.ALL.avgR >= B.ALL.avgR && B4r.ALL.perYear >= B.ALL.perYear && B.ALL.avgR > 0,
  };
  gate[lb] = g;
  L.push(`### ${lb}`, "", ...HDR,
    rowT("波段A", A, ` ${bothPos(A) ? "✓" : "✗"} | ${ironPass(RUN51_A, A) ? "過" : "沒過"}（對 run51） |`),
    rowT("波段A 成本 ×1.5", A15, ` ${bothPos(A15) ? "✓" : "✗"} | — |`), rowT("波段A 成本 ×2", A20, ` ${bothPos(A20) ? "✓" : "✗"} | — |`),
    rowT("波段B 先平 1/3", B, ` ${bothPos(B) ? "✓" : "✗"} | — |`), rowT("波段B 先平 1/3 成本 ×1.5", B15, ` ${bothPos(B15) ? "✓" : "✗"} | — |`),
    rowT("波段B 先平 1/4", B4r, ` ${bothPos(B4r) ? "✓" : "✗"} | ${ironPass(B, B4r) ? "過" : "沒過"}（對同池 B） |`), "",
    `波段A 損益兩平 ${RES[lb].be}；按月正月 ${mo.pos}/${mo.months}、正季 ${mo.qPos}/${mo.qN}、滾動 12 個月正窗 ${mo.rPos}/${mo.rN}（最差窗 ${mo.rollMin}R）；最賺 2 個月佔 ${mo.top2 == null ? "—" : Math.round(mo.top2 * 100) + "%"}；按季：${mo.q}`,
    `波段A 按月：${mo.text}`, `波段A 按狀態：${fmtM(A.ALL.byState)}；出場桶：${fmtM(A.ALL.byWhy)}`,
    `波段B 按月正月 ${moB.pos}/${moB.months}、滾動正窗 ${moB.rPos}/${moB.rN}；按狀態：${fmtM(B.ALL.byState)}`, "",
    ...Object.entries(g).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "");
  console.log(lb, "完成", A.ALL.n, B.ALL.n, elapsed());
}
OUT.pools = Object.fromEntries(Object.entries(RES).map(([k, v]) => [k, { A: v.A, B: v.B, B4: v.B4, A15: v.A15, mo: v.mo, gate: gate[k], stats: PS[k] }]));

// 裁決
const K = POOLS.map(p => p[0]); const g60 = gate[K[1]], g180 = gate[K[3]];
const passABCD = g => g["(a) 第 2 關 樣本內外平均R 都 >0"] && g["(b) 第 3 關 回撤 <50%"] && g["(c) 第 4 關 成本 ×1.5 仍正"] && g["(d) 第 7 關 滾動 12 月正窗 ≥ 一半 且 正季 ≥ 一半"];
const passAB = g => g["(a) 第 2 關 樣本內外平均R 都 >0"] && g["(b) 第 3 關 回撤 <50%"];
let branch, verdict;
if (passABCD(g60) && g60["(e) 鐵律對 run51 常數"]) { branch = "①"; verdict = `P60 五關全過：list19 常數仍可當「原本」；波段B2（先平 1/4）在 P60 上 ${g60["B 先平 1/4 ≥ 先平 1/3（平均R 與一年R）"] ? "也 ≥ 先平 1/3 → 下一期可實作「波段B2」並列（上線前再過審查表 A）" : "沒有 ≥ 先平 1/3 → 波段B2 維持「list19 合格、暫緩實作」"}。`; }
else if (passABCD(g60)) { branch = "①'"; verdict = "P60 過 (a)(b)(c)(d) 但鐵律對 run51 常數沒過＝有邊、但比 list19 少：波段A／B／A-M 的「原本」常數改用 P60 數字（再修、不停單）；波段B2 暫緩，等下一輪用 P60 常數重判。"; }
else if (!passABCD(g60) && passABCD(g180)) { branch = "②"; verdict = "P60 不過、P180 過＝邊只在老幣身上：機器人 UNIV 的「上市滿 60 天」要改 180 天 → 另開名額回測「60 vs 180 天」後才改 bot.mjs；在那之前波段A／B／A-M 常數改用 P60 數字。"; }
else if (K.slice(1).every(k => !passAB(gate[k]))) { branch = "③"; verdict = "P60、P90、P180、P60L5 全部不過第 2 或第 3 關＝波段A 的邊在可實作幣池上不存在：波段A／B／A-M 的「原本」常數改用 P60 數字，三組進「停止新開單」審查（目前空手、不影響持倉）；list19 常數降級為「倖存者參考」；run78 波段B2 結案。"; }
else { branch = "④"; verdict = "混合：P60 沒過 (a)～(d) 全部、但某個池過第 2／3 關；照「較嚴者為準」，波段A／B／A-M 常數改用 P60 數字、列「再修」，不停單；下一輪只准補測、不准微調參數。"; }
L.push("## 裁決", "", `主版 P60：${Object.entries(g60).map(([k, v]) => `${k}＝${v ? "過" : "沒過"}`).join("；")}`, "", `**分支 ${branch}：${verdict}**`, "");
OUT.verdict = { branch, verdict, g60 };

// ===== 結論 =====
const A60 = RES[K[1]].A, B60 = RES[K[1]].B, B460 = RES[K[1]].B4, A0r = RES[K[0]].A, A180 = RES[K[3]].A;
L.push("## 結論", "",
  `波段A：list19 ${mainA.ALL.avgR}R／${mainA.ALL.dd}%／一年 ${mainA.ALL.perYear}R（${mainA.ALL.n} 筆）；P0 ${A0r.ALL.avgR}R／${A0r.ALL.dd}%／一年 ${A0r.ALL.perYear}R（${A0r.ALL.n} 筆）；**P60 ${A60.ALL.avgR}R／${A60.ALL.dd}%／一年 ${A60.ALL.perYear}R（${A60.ALL.n} 筆；樣本內 ${A60.IS.avgR}R、樣本外 ${A60.OOS.avgR}R）**；P180 ${A180.ALL.avgR}R／${A180.ALL.dd}%／一年 ${A180.ALL.perYear}R（${A180.ALL.n} 筆）。`,
  `波段B 先平 1/3：list19 ${mainB.ALL.avgR}R／${mainB.ALL.dd}%；P60 ${B60.ALL.avgR}R／${B60.ALL.dd}%（樣本內 ${B60.IS.avgR}R、樣本外 ${B60.OOS.avgR}R）。波段B 先平 1/4：list19 ${v4L.ALL.avgR}R；P60 ${B460.ALL.avgR}R／一年 ${B460.ALL.perYear}R vs 1/3 一年 ${B60.ALL.perYear}R。`,
  `分支 ${branch}：${verdict}`,
  "本輪不改任何機器人參數、不上線、不下線；常數改用與停單審查都由下一次會議依本報告裁決。", "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report79.md", L.join("\n"));
await fs.writeFile("lab/results79.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
