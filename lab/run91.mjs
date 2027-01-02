// 策略實驗室 第九十一輪（1/2 策略會議第八十二輪）：名額① C61 4h EMA200 假突破空（BTC／ETH／SOL、75 個月）；名額② 波段A-L 成交額優先配額（P60 池）＋隨機順位對照；補測 fo-daily 整批補到昨天、OI 日內最高／日末比值統計欄
// 名額①（空方辯手 1/1 登記 C61＝C58 的 4 參數精簡版；做空研究員定義照抄）：BTC／ETH／SOL 4h（Binance 永續 4h 月檔 2020-10 起）；
//   條件：前一 UTC 日收盤 < 日線 EMA50；4h 收盤 < 4h EMA200，且前 12 根 4h 內至少一根收盤 > EMA200（同一段「曾在上方」只用一次：該上方根必須在上一筆出場之後）→ 下一根 4h 開盤做空；
//   停損＝訊號根最高 ×(1+2%)；出場＝4h 收盤重新站上 EMA200（收盤價出）或持倉滿 30 根 4h（收盤價出）；停損與出場同根先算停損。
//   成本：0.14%（三幣 30 日均成交額都 ≥20 億）、空單費率逐根計入（日費率合計 ÷6、正＝空方收、負＝空方付；費率日檔缺的日子以 0 計）、×1.5／×2。
//   鄰近 8 組：回看 8／16 根、停損 +1%／+3%、持倉 20／40 根、EMA150／EMA250。對照 D：不看日線 EMA50；對照 E：隨機根 200 次（BTC<EMA50 期間的 4h 根隨機抽同筆數、同停損／同持倉規則做空）；另列只 BTC、只 ETH。
//   判準（會前寫死，七關同 C56）：①兩段各 ≥30 且 >0（<30＝判不了）；②回撤 <50%；③×1.5 兩段正；④樣本外 ≥ 樣本內 50%；⑤贏隨機根 95 分位（兩段）；⑥平均R 高於對照 D（日線 EMA50 濾網要有價值）；⑦鄰近 8 組至少 5 組兩段都正。
//   全過＝合格 → 下一期實作新一組虛擬單「C61 空」並列（不刪任何組）；不合格＝結案（C58／C61 家族不再開題）；判不了＝等樣本、靠劇本單 P0／P11 空單累積。
// 名額②（run90 補測 16 格事後登記、1/1 會議決定）：規則同波段A（P60 池：上市滿 60 天＋前一日 30 日均成交額前 40、含下架幣），只改「同一根 4h 多個訊號、名額不夠時按前一日 30 日均成交額高者優先」取代先到先得；持倉上限 5（現行）。
//   主版＝不排名＋成交額優先（run90 樣本外 +0.176 的那格）；另列：前 10 現行排名＋成交額優先、波段B（先平 1/3）同配額、鄰近 上限 3／8／不限；
//   對照 A：先到先得原版（run89／run90 不排名）；對照 F：隨機順位 200 次（同根 K 多訊號隨機排序、上限 5）——主版要贏過它的 95 分位才算「成交額優先」有資訊，否則只是順位運氣（run53／run90 教訓）。
//   判準（會前寫死，九關）：①兩段各 ≥30 且平均R >0；②回撤 <50%；③×1.5 兩段正；④樣本外 ≥ 樣本內 50%；⑤滾動 12 月正窗 ≥ 一半；⑥高原：上限 5／8 兩段都正（上限 3 另列）；⑦贏隨機順位 95 分位（兩段）；⑧不輸 run89 隨機小池中位（全期 0.211／樣本外 0.172）且回撤 ≤39%；⑨勝率 > P60 前 10 現行 17.0%。
//   九關全過＝合格 → 下一期實作「波段A-L」並列；不合格＝波段家族「配額」題結案、只剩等 btcUp 翻正的停單口徑（run79 分支④）。
// 補測（不佔名額）：①fo-daily.json 40 幣 費率（2026-12 月檔＋日檔）／OI／多空比 補到昨天（單檔 <2MB 才寫回）；②統計欄：BTC／ETH「OI 日內最高 ÷ 日末」分桶（<1.02／1.02–1.05／≥1.05）× 隔日、隔 3 日報酬，分 BTC<EMA50 與全部（觀察員2 1/1 的新元素，只記錄不開題）。
// 偏誤交代：B1 全部已收盤 K、下一根開盤進；B2／B3 名額② 含下架幣、當時前 40；B4 名額① 含費率，名額② 與 run79～90 同口徑未計費率；B6 名額① 主版 1＋鄰近 8＋對照 2＋另列 2、名額② 主版 1＋另列 3＋鄰近 3＋對照 2，全列不挑；B7 65/35；B8 隨機對照各 200 次；B9 按狀態拆。
// 本輪不改任何機器人參數。試跑：MOCK=1 N_COINS=4 MONTHS=14 node lab/run91.mjs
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
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k91-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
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
const pct = (arr, p) => { const a = arr.filter(Number.isFinite).sort((x, y) => x - y); if (!a.length) return NaN; return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
const f3 = x => Number.isFinite(x) ? x.toFixed(3) : "—";

// ===== 資料 A：list19 4h =====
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
    if (h.length < 300) return;
    dataD[cn] = { h, d: agg(h, D1) };
  } catch (e) { console.log("失敗", sym, e.message); }
}, 10);
const coinsD = Object.keys(dataD); console.log("動態池幣種", coinsD.length, elapsed());

// ===== 資料 C：BTC／ETH／SOL 4h 月檔（2020-10 起、75 個月）＝名額① 用；日線由 4h 聚合 =====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { created: new Date().toISOString(), coins: {} }; }
const LONG_M = MOCK ? MONTHS : 75, ymsL = ymList(LONG_M);
const dataL = {};
await pool(["BTC", "ETH", "SOL"], async cn => {
  try {
    let h;
    if (MOCK) h = mock(cn.charCodeAt(0) * 13 + 5, LONG_M * 30 * 6, H4);
    else { const r = await binanceK(cn + "USDT", "4h", ymsL, 6); h = r.k; }
    if (h.length < 2000) { console.log("4h 長檔太短", cn, h.length); return; }
    dataL[cn] = { h, d: agg(h, D1) };
  } catch (e) { console.log("4h 長檔失敗", cn, e.message); }
}, 3);
console.log("長檔幣種", Object.keys(dataL).map(c => `${c} ${dataL[c].h.length} 根`).join("、"), elapsed());
// ===== 補測①：fo-daily 整批補到昨天（40 幣：OI／多空比 metrics 日檔、費率 月檔＋日檔）=====
const today = dk(Date.now());
async function refreshFO() {
  if (MOCK) return;
  const cs = Object.keys(FO.coins); const jobsM = [], jobsF = [], jobsFm = [];
  for (const cn of cs) { const f = FO.coins[cn]; f.oi ||= {}; f.ls ||= {}; f.fr ||= {}; const have = Object.keys(f.oi).map(Number); const mx = have.length ? Math.max(...have) : today - 30; for (let d = Math.max(mx + 1, today - 45); d < today; d++) jobsM.push([cn, d]); const hf = Object.keys(f.fr).map(Number); const mf = hf.length ? Math.max(...hf) : today - 60; const firstM = fmtD((mf + 1) * D1).slice(0, 7), lastFullM = fmtD((today - 1) * D1).slice(0, 7); for (const ym of ymList(3)) if (ym >= firstM && ym < lastFullM) jobsFm.push([cn, ym]); for (let d = Math.max(mf + 1, dk(Date.UTC(+lastFullM.slice(0, 4), +lastFullM.slice(5) - 1, 1))); d < today; d++) jobsF.push([cn, d]); }
  let iM = 0, okM = 0, missM = 0, iF = 0, okF = 0, iFm = 0, okFm = 0; const budget = Date.now() + 8 * 60000;
  const wM = async () => { while (iM < jobsM.length && Date.now() < budget) { const [cn, d] = jobsM[iM++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/m91-${sym}-${ds}.zip`); if (!csv) { missM++; continue; } const lines = csv.split("\n"); const hdr = lines[0].split(","); const ci = { oiv: hdr.indexOf("sum_open_interest_value"), ct: hdr.indexOf("count_toptrader_long_short_ratio"), st: hdr.indexOf("sum_toptrader_long_short_ratio"), cg: hdr.indexOf("count_long_short_ratio"), tk: hdr.indexOf("sum_taker_long_short_vol_ratio") }; let lastT = "", last = null, tkS = 0, tkN = 0, oiLast = NaN, oiMax = 0; for (let j = 1; j < lines.length; j++) { const x = lines[j].split(","); if (x.length < 5) continue; const tk = +x[ci.tk]; if (tk > 0) { tkS += tk; tkN++; } const o = +x[ci.oiv]; if (o > 0) oiMax = Math.max(oiMax, o); if (x[0] >= lastT) { lastT = x[0]; last = x; if (o > 0) oiLast = o; } } if (!last) { missM++; continue; } if (oiLast > 0) FO.coins[cn].oi[d] = [Math.round(oiLast), Math.round(oiMax)]; if (ci.st >= 0 && FO.coins[cn].ls[d] == null) FO.coins[cn].ls[d] = [+(+last[ci.st]).toFixed(3), +(+last[ci.ct]).toFixed(3), +(+last[ci.cg]).toFixed(3), tkN ? +(tkS / tkN).toFixed(3) : NaN]; okM++; } catch { missM++; } } };
  const wFm = async () => { while (iFm < jobsFm.length && Date.now() < budget) { const [cn, ym] = jobsFm[iFm++]; const sym = cn + "USDT"; try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/fundingRate/${sym}/${sym}-fundingRate-${ym}.zip`, `/tmp/fm91-${sym}-${ym}.zip`); if (!csv) continue; const fr = {}; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; const d = dk(fixT(+x[0])); fr[d] = +((fr[d] || 0) + (+x[2]) * 100).toFixed(5); } Object.assign(FO.coins[cn].fr, fr); okFm++; } catch { } } };
  const wF = async () => { while (iF < jobsF.length && Date.now() < budget) { const [cn, d] = jobsF[iF++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/fundingRate/${sym}/${sym}-fundingRate-${ds}.zip`, `/tmp/fd91-${sym}-${ds}.zip`); if (!csv) continue; let s = 0, n = 0; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; s += (+x[2]) * 100; n++; } if (n) { FO.coins[cn].fr[d] = +s.toFixed(5); okF++; } } catch { } } };
  await Promise.all([...Array.from({ length: 12 }, wM), ...Array.from({ length: 4 }, wFm), ...Array.from({ length: 6 }, wF)]);
  FO.refresh91 = { oiPlanned: jobsM.length, oiOk: okM, oiMiss: missM, frMonthPlanned: jobsFm.length, frMonthOk: okFm, frDailyPlanned: jobsF.length, frDailyOk: okF, left: (jobsM.length - iM) + (jobsF.length - iF) + (jobsFm.length - iFm) };
  console.log("fo-daily 補檔", FO.refresh91, elapsed());
}
await refreshFO();
if (!MOCK) { FO.updated = new Date().toISOString(); const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); else console.log("超過 2MB 不寫回"); }
const oiOf = cn => { const m = new Map(); for (const [d, v] of Object.entries(FO.coins[cn]?.oi || {})) m.set(+d, v); return m; };
const frOf = cn => { const m = new Map(); for (const [d, v] of Object.entries(FO.coins[cn]?.fr || {})) m.set(+d, v); return m; };
const foLast = k => { const ks = Object.keys(FO.coins.BTC?.[k] || {}).map(Number); return ks.length ? fmtD(Math.max(...ks) * D1) : "—"; };

// ===== 共用：濾網、狀態、成本（同 run89）=====
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const bA = atr(bD, 14);
const stateMap = new Map(), panicMap = new Map(), ratioMap = new Map();
bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; const panic = r5 <= -0.08 || ap >= 0.045; let s; if (panic) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); panicMap.set(dk(b.t), panic); ratioMap.set(dk(b.t), b.c / bE[i]); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
// 名額② 的開單日濾網（看前一日）
const trendUp = (th, excludePanic) => t => { const d = dk(t) - 1; const r = ratioMap.get(d); if (r == null) return false; if (excludePanic && panicMap.get(d)) return false; return r > th; };
function buildCtx(D, cs, dynamicPool, opts = {}) {
  const { minAge = 0, minLiq = 0, randomK = 0, seed = 1, rank = { mode: "top", n: 10, posOnly: true }, allow = null } = opts; const dc = {}, LIQ = {}, pre = {}, first = {};
  for (const cn of cs) { const m = new Map(); D[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; first[cn] = dk(D[cn].h[0].t) <= WIN0 + 2 ? -Infinity : dk(D[cn].h[0].t); const d = D[cn].d, lm = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) lm.set(dk(d[i].t), s / 30); } LIQ[cn] = lm; const c = D[cn].h; pre[cn] = PRE.get(c) || (() => { const N = 55, M = 27, hiN = new Array(c.length).fill(-Infinity), loM = new Array(c.length).fill(Infinity); for (let i = 1; i < c.length; i++) { let hi = -Infinity; for (let j = Math.max(0, i - N); j < i; j++) hi = Math.max(hi, c[j].h); hiN[i] = hi; let lo = Infinity; for (let j = Math.max(0, i - M); j < i; j++) lo = Math.min(lo, c[j].l); loM[i] = lo; } const p = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200), hiN, loM }; PRE.set(c, p); return p; })(); }
  const poolCache = new Map();
  const poolAt = day => { if (!dynamicPool) return cs; if (poolCache.has(day)) return poolCache.get(day); const sc = []; for (const cn of cs) { const v = LIQ[cn].get(day); if (v > 0 && v >= minLiq && day - first[cn] >= minAge) sc.push([cn, v]); } sc.sort((x, y) => y[1] - x[1]); let p = sc.slice(0, 40).map(x => x[0]); if (randomK > 0 && p.length > randomK) { const r = prng(seed * 1000003 + Math.floor(day / 7)); const a = p.slice(); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } p = a.slice(0, randomK); } poolCache.set(day, p); return p; };
  const rkCache = new Map();
  const sel = day => { if (rkCache.has(day)) return rkCache.get(day); const sc = []; for (const cn of poolAt(day)) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); let pick; if (rank.mode === "all") pick = sc; else if (rank.mode === "bottom") pick = sc.slice(-rank.n); else pick = sc.slice(0, rank.n); if (rank.posOnly) pick = pick.filter(x => x[1] > 0); const s = new Set(pick.map(x => x[0])); rkCache.set(day, s); return s; };
  const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && sel(dk(t) - 1).has(cn) && (!allow || allow(t));
  const tieredCost = (cn, t) => { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
  const liqAt = (cn, t) => LIQ[cn].get(dk(t) - 1) || 0;
  return { pre, okF, tieredCost, liqAt, cs, poolAt, first, __o: opts };
}
const PRE = new Map();
const WIN0 = dk(data.BTC.h[0].t);
// ===== 波段引擎（run89 同版，rolling 高低改預先算好）=====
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
        if (b.c < P.loM[i]) { ex = b.c; why = "跌破低點"; }
      }
      if (ex != null) { const left = pos.took ? 1 - f : 1; const gross = pos.real + left * (ex - pos.e) / pos.r, costR = pos.cost * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + H4, R: gross - costR, gross, costR, state: pos.state, why, liq: pos.liq }); pos = null; }
      continue;
    }
    if (!(b.c > P.hiN[i])) continue;
    if (!(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!ctx.okF(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, real: 0, took: false, cost: ctx.tieredCost(cn, t), state: stateAt(t), liq: ctx.liqAt(cn, t) };
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity, order = "fifo") {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t || (order === "liq" ? (b.liq || 0) - (a.liq || 0) : typeof order === "function" ? order(a, b) : 0));
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byMonth = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byMonth: fin(byMonth) };
}
const t0 = data.BTC.h[0].t + 45 * D1, t1 = data.BTC.h.at(-1).t, cut = t0 + SPLIT * (t1 - t0);
const segX = (tr, mo = 5, order = "fifo") => ({ IS: portfolio(tr, t0, cut, mo, Infinity, order), OOS: portfolio(tr, cut, Infinity, mo, t1, order), ALL: portfolio(tr, t0, Infinity, mo, t1, order) });
const seg = tr => segX(tr);
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
const bothPos = v => v.IS.n >= 30 && v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0;
const ironPass = (base, v) => okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS);
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", q: "無", rPos: 0, rN: 0, rollMin: null, qPos: 0, qN: 0, top2: null }; const pos = ms.filter(([, v]) => v.sumR > 0).length; const tot = ms.reduce((a, [, v]) => a + v.sumR, 0); const top2 = ms.map(([, v]) => v.sumR).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0);
  const first = ms[0][0], last = ms.at(-1)[0]; const all = []; for (let y = +first.slice(0, 4), m = +first.slice(5); `${y}-${String(m).padStart(2, "0")}` <= last;) { const k = `${y}-${String(m).padStart(2, "0")}`; all.push([k, p.byMonth[k] ? p.byMonth[k].sumR : 0]); m++; if (m > 12) { m = 1; y++; } }
  const qs = {}; for (const [k, v] of all) { const qk = `${k.slice(0, 4)}Q${Math.ceil(+k.slice(5) / 3)}`; qs[qk] = (qs[qk] || 0) + v; } const qe = Object.entries(qs); const qPos = qe.filter(([, v]) => v > 0).length;
  const rolls = []; for (let i = 11; i < all.length; i++) rolls.push(all.slice(i - 11, i + 1).reduce((a, [, v]) => a + v, 0)); const rPos = rolls.filter(v => v > 0).length;
  return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、"), qPos, qN: qe.length, q: qe.map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v.toFixed(1)}`).join("、"), rPos, rN: rolls.length, rollMin: rolls.length ? +Math.min(...rolls).toFixed(1) : null }; }
const fmtM = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const rowT = (label, r, extra = "") => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R）|${extra}`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 | 兩段都正 | 鐵律（對基準） |", "|---|---|---|---|---|---|"];
const A0 = { N: 55, M: 27, stopK: 2, tp: 0, f: 0, be: false }, B0 = { ...A0, tp: 1, f: 1 / 3, be: true };
let R89 = null; try { R89 = JSON.parse(await fs.readFile("lab/results89.json", "utf8")); } catch { }
const POOL89 = R89?.rand?.pool || { ALL: { med: 0.211 }, OOS: { med: 0.172 }, DD: { med: 39 } }, TOP10WIN = R89?.vars?.["前 10（現行＝基準）"]?.A?.ALL?.win ?? 17;

const OUT = { created: new Date().toISOString(), coins, coinsD: coinsD.length, period: [fmtD(t0), fmtD(cut), fmtD(t1)], c61: {}, quota: {}, stat: {} };
const L = ["# 策略實驗室 第九十一輪：名額① C61 4h EMA200 假突破空；名額② 波段A-L 成交額優先配額 vs 隨機順位；補測 fo-daily 補檔、OI 日內最高／日末統計欄", "",
  `產生時間：${OUT.created}；動態幣池 ${coinsD.length} 個歷史交易對（Binance 永續 USDT 全部、含已下架；P60＝上市滿 60 天、每天前一日 30 日均成交額前 40 名）；4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}）；成本分級（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆（鄰近另列）。`, "",
  "判準全部會前寫死（見 lab/run91.mjs 檔頭）。本輪不改任何機器人參數。", ""];

// ===== 名額①：C61 4h EMA200 假突破空 =====
function c61(cn, Q) {
  const { look = 12, stopPad = 0.02, hold = 30, emaN = 200, useD = true } = Q; const H = dataL[cn].h, D = dataL[cn].d, cl = H.map(x => x.c), e = ema(cl, emaN), dcl = D.map(x => x.c), de50 = ema(dcl, 50), below = new Map(); D.forEach((b, i) => below.set(dk(b.t), b.c < de50[i])); const FR = frOf(cn), out = [];
  const cost = 0.0014; let lastAbove = -1, lastExit = -1;
  for (let i = 0; i < H.length - 1; i++) {
    if (!(e[i] > 0)) continue; if (cl[i] > e[i]) { lastAbove = i; continue; }
    if (!(cl[i] < e[i])) continue; if (lastAbove < i - look || lastAbove <= lastExit) continue;
    if (useD && below.get(dk(H[i].t) - 1) !== true) continue;
    const en = H[i + 1].o, st = H[i].h * (1 + stopPad), r = st - en; if (!(r > 0) || r / en < 0.002) continue;
    let x = null, why = "", j = i + 1, fr = 0;
    for (; j < H.length && j <= i + hold; j++) { const k = H[j]; fr += (FR.get(dk(k.t)) || 0) / 6; if (k.h >= st) { x = Math.max(k.o, st); why = "停損"; break; } if (k.c > e[j]) { x = k.c; why = "站回 EMA"; break; } if (j === i + hold) { x = k.c; why = "時間到"; break; } }
    if (x == null) break;
    const gross = (en - x) / r, costR = cost * en / r, frR = fr / 100 * en / r;
    out.push({ cn, t: H[i + 1].t, tx: H[j].t + H4, R: gross - costR + frR, gross: gross + frR, costR, why, fr, bars: j - i });
    lastExit = j; i = j;
  }
  return out;
}
const lB = dataL.BTC?.d; const stateL = new Map();
if (lB) { const lc = lB.map(x => x.c), le = ema(lc, 50), la = atr(lB, 14); lB.forEach((b, i) => { if (i < 50) return; const r5 = b.c / lB[i - 5].c - 1, ap = la[i] / b.c; stateL.set(dk(b.t), r5 <= -0.08 || ap >= 0.045 ? "恐慌" : b.c > le[i] * 1.03 ? "趨勢上" : b.c < le[i] * 0.97 ? "趨勢下" : "盤整"); }); }
const tagState = tr => tr.map(x => ({ ...x, state: stateL.get(dk(x.t) - 1) || "未知" }));
const lH = dataL.BTC?.h; const lt0 = lH ? lH[Math.min(260, lH.length - 1)].t : t0, lt1 = lH ? lH.at(-1).t : t1, lcut = lt0 + SPLIT * (lt1 - lt0);
const segL = tr => ({ IS: portfolio(tr, lt0, lcut), OOS: portfolio(tr, lcut, Infinity, 5, lt1), ALL: portfolio(tr, lt0, Infinity, 5, lt1) });
const C_MAIN = { look: 12, stopPad: 0.02, hold: 30, emaN: 200, useD: true };
const NB = [["回看 8", { look: 8 }], ["回看 16", { look: 16 }], ["停損 +1%", { stopPad: 0.01 }], ["停損 +3%", { stopPad: 0.03 }], ["持 20 根", { hold: 20 }], ["持 40 根", { hold: 40 }], ["EMA150", { emaN: 150 }], ["EMA250", { emaN: 250 }]];
const CC = ["BTC", "ETH", "SOL"].filter(c => dataL[c]);
const runC = (Q, cs = CC) => tagState(cs.flatMap(cn => c61(cn, Q)));
const cRaw = runC(C_MAIN), cMain = segL(cRaw), c15 = segL(costMul(cRaw, 1.5)), c20 = segL(costMul(cRaw, 2)), cMo = monthly(cMain.ALL);
const cD = runC({ ...C_MAIN, useD: false }), cDseg = segL(cD);
const cBTC = segL(runC(C_MAIN, ["BTC"])), cETH = dataL.ETH ? segL(runC(C_MAIN, ["ETH"])) : null;
const cNB = NB.map(([lb, q]) => [lb, segL(runC({ ...C_MAIN, ...q }))]);
// 對照 E：隨機根 200 次——BTC<EMA50 期間的 4h 根隨機抽同筆數、同停損 +2%／同持倉 30／同「站回 EMA200 出」規則
function randShort(cn, seed, nWant) {
  const H = dataL[cn].h, D = dataL[cn].d, cl = H.map(x => x.c), e = ema(cl, 200), dcl = D.map(x => x.c), de50 = ema(dcl, 50), below = new Map(); D.forEach((b, i) => below.set(dk(b.t), b.c < de50[i])); const FR = frOf(cn);
  const cand = []; for (let i = 260; i < H.length - 31; i++) if (below.get(dk(H[i].t) - 1) === true && e[i] > 0) cand.push(i);
  const r = prng(seed); const a = cand.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const pick = a.slice(0, nWant).sort((x, y) => x - y); const out = []; let lastExit = -1;
  for (const i of pick) { if (i <= lastExit) continue; const en = H[i + 1].o, st = H[i].h * 1.02, rr = st - en; if (!(rr > 0)) continue; let x = null, why = "", j = i + 1, fr = 0; for (; j < H.length && j <= i + 30; j++) { const k = H[j]; fr += (FR.get(dk(k.t)) || 0) / 6; if (k.h >= st) { x = Math.max(k.o, st); why = "停損"; break; } if (k.c > e[j]) { x = k.c; why = "站回 EMA"; break; } if (j === i + 30) { x = k.c; why = "時間到"; break; } } if (x == null) continue; const gross = (en - x) / rr, costR = 0.0014 * en / rr, frR = fr / 100 * en / rr; out.push({ cn, t: H[i + 1].t, tx: H[j].t + H4, R: gross - costR + frR, gross: gross + frR, costR, why }); lastExit = j; }
  return out;
}
const RE_N = MOCK ? 8 : 200; const reIS = [], reOOS = [], reALL = [];
const perCoin = Object.fromEntries(CC.map(cn => [cn, cRaw.filter(x => x.cn === cn).length]));
for (let s = 1; s <= RE_N; s++) { const v = segL(tagState(CC.flatMap(cn => randShort(cn, 6100 + s * 7 + cn.length, Math.round(perCoin[cn] * 1.3))))); reIS.push(v.IS.avgR); reOOS.push(v.OOS.avgR); reALL.push(v.ALL.avgR); if (s % 50 === 0) console.log("隨機根", s, elapsed()); }
const re = { times: RE_N, keepN: cRaw.length, IS: { med: pct(reIS, 0.5), p95: pct(reIS, 0.95) }, OOS: { med: pct(reOOS, 0.5), p95: pct(reOOS, 0.95) }, ALL: { med: pct(reALL, 0.5), p95: pct(reALL, 0.95) } };
const HDRC = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 | 兩段都正 | 備註 |", "|---|---|---|---|---|---|"];
const whyTxt = p => fmtM(p.byWhy);
L.push("## 名額①：C61 4h EMA200 假突破空（BTC／ETH／SOL 4h，空單含費率）", "", `資料：4h 月檔 ${lH ? fmtD(lt0) + "～" + fmtD(lt1) : "無"}（樣本內到 ${fmtD(lcut)}）；費率日檔到 ${foLast("fr")}（缺的日子以 0 計）；OI 日檔到 ${foLast("oi")}；多空比到 ${foLast("ls")}。`, "",
  ...HDRC, rowT("C61 主版（回看 12／停損 +2%／持 30 根／EMA200／日線 <EMA50）", cMain, ` ${bothPos(cMain) ? "✓" : "✗"} | 主版 |`), rowT("成本 ×1.5", c15, ` ${bothPos(c15) ? "✓" : "✗"} | 壓力 |`), rowT("成本 ×2", c20, ` ${bothPos(c20) ? "✓" : "✗"} | 壓力 |`), rowT("對照 D：不看日線 EMA50", cDseg, ` ${bothPos(cDseg) ? "✓" : "✗"} | 對照 |`), rowT("另列：只 BTC", cBTC, ` ${bothPos(cBTC) ? "✓" : "✗"} | 只看 |`), ...(cETH ? [rowT("另列：只 ETH", cETH, ` ${bothPos(cETH) ? "✓" : "✗"} | 只看 |`)] : []), ...cNB.map(([lb, v]) => rowT("鄰近 " + lb, v, ` ${bothPos(v) ? "✓" : "✗"} | 鄰近 |`)), "",
  `對照 E 隨機根（BTC<EMA50 期間 4h 根隨機抽、同規則做空、${RE_N} 次）：樣本內 中位／95 分位 ${f3(re.IS.med)}／${f3(re.IS.p95)}；樣本外 ${f3(re.OOS.med)}／${f3(re.OOS.p95)}；全期 ${f3(re.ALL.med)}／${f3(re.ALL.p95)}。`,
  `主版 按狀態：${fmtM(cMain.ALL.byState)}；出場桶：${whyTxt(cMain.ALL)}；各幣原始訊號 ${JSON.stringify(perCoin)}；按月：${cMo.text}；正月 ${cMo.pos}/${cMo.months}、滾動正窗 ${cMo.rPos}/${cMo.rN}、前兩名月份占比 ${cMo.top2 ?? "—"}。`, "");
const nbPos = cNB.filter(([, v]) => bothPos(v)).length;
const jC = { c: {
  "①兩段各 ≥30 且 >0": cMain.IS.n >= 30 && cMain.OOS.n >= 30 && cMain.IS.avgR > 0 && cMain.OOS.avgR > 0,
  "②回撤 <50%": cMain.ALL.dd < 50,
  "③×1.5 兩段正": c15.IS.avgR > 0 && c15.OOS.avgR > 0,
  "④樣本外 ≥ 樣本內 50%": cMain.OOS.avgR >= 0.5 * cMain.IS.avgR,
  "⑤贏隨機根 95 分位（兩段）": cMain.IS.avgR > re.IS.p95 && cMain.OOS.avgR > re.OOS.p95,
  "⑥平均R 高於對照 D（不看 EMA50）": cMain.ALL.avgR > cDseg.ALL.avgR,
  "⑦鄰近 8 組至少 5 組兩段都正": nbPos >= 5,
} }; jC.pass = Object.values(jC.c).every(Boolean); jC.undecidable = cMain.IS.n < 30 || cMain.OOS.n < 30;
L.push("### 判定：C61", "", ...Object.entries(jC.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jC.undecidable ? `判不了（樣本內 ${cMain.IS.n}／樣本外 ${cMain.OOS.n} 筆 <30）——不能上線、也不能說它差；只能靠劇本單 P0／P11 空單累積` : jC.pass ? "合格——下一期實作新一組虛擬單「C61 空」並列（先推播、董事長可否決）" : "不合格（沒過的關：" + Object.entries(jC.c).filter(([, v]) => !v).map(([k]) => k).join("、") + "）；C58／C61 家族結案"}**`, "");
OUT.c61 = { main: cMain, x15: c15, x20: c20, ctrl: cDseg, btc: cBTC, eth: cETH, nb: Object.fromEntries(cNB), rand: re, verdict: jC, mo: cMo, perCoin };
console.log("名額① 完成", cMain.ALL.n, elapsed());

// ===== 名額②：波段A-L 成交額優先配額 =====
const ctxN = buildCtx(dataD, coinsD, true, { minAge: 60, rank: { mode: "all", n: 40, posOnly: false } });
const ctxT = buildCtx(dataD, coinsD, true, { minAge: 60, rank: { mode: "top", n: 10, posOnly: true } });
const rawN_A = ctxN.cs.flatMap(cn => swing(ctxN, cn, A0)), rawN_B = ctxN.cs.flatMap(cn => swing(ctxN, cn, B0)), rawT_A = ctxT.cs.flatMap(cn => swing(ctxT, cn, A0)), rawT_B = ctxT.cs.flatMap(cn => swing(ctxT, cn, B0));
console.log("波段訊號 不排名 A/B", rawN_A.length, rawN_B.length, "前 10 A/B", rawT_A.length, rawT_B.length, elapsed());
const Q = {};
const put = (lb, raw, mo, od) => { Q[lb] = { v: segX(raw, mo, od), v15: segX(costMul(raw, 1.5), mo, od), v20: segX(costMul(raw, 2), mo, od), raw: raw.length }; Q[lb].mo = monthly(Q[lb].v.ALL); };
put("對照 A：不排名＋先到先得（run89／run90 原版）", rawN_A, 5, "fifo");
put("主版：不排名＋成交額優先（上限 5）", rawN_A, 5, "liq");
put("鄰近：不排名＋成交額優先（上限 3）", rawN_A, 3, "liq");
put("鄰近：不排名＋成交額優先（上限 8）", rawN_A, 8, "liq");
put("鄰近：不排名＋成交額優先（不限）", rawN_A, Infinity, "liq");
put("另列：前 10 現行＋先到先得（＝波段A 現行）", rawT_A, 5, "fifo");
put("另列：前 10 現行＋成交額優先", rawT_A, 5, "liq");
put("另列：波段B 不排名＋先到先得", rawN_B, 5, "fifo");
put("另列：波段B-L 不排名＋成交額優先", rawN_B, 5, "liq");
put("另列：波段B 前 10＋成交額優先", rawT_B, 5, "liq");
const KQ = Object.keys(Q), BASEQ = Q[KQ[0]], MAINQ = Q[KQ[1]];
L.push("## 名額②：波段A-L 成交額優先配額（P60 池；同根 4h 多訊號按前一日 30 日均成交額高者優先）", "", ...HDR, ...KQ.map(k => rowT(k, Q[k].v, ` ${bothPos(Q[k].v) ? "✓" : "✗"} | ${ironPass(BASEQ.v, Q[k].v) ? "過" : "沒過"} |`)), "");
L.push("### 成本壓力（×1.5／×2；樣本內／樣本外／全期 平均R）", "", "| 變體 | ×1.5 | ×2 | 原始訊號數 |", "|---|---|---|---|", ...KQ.map(k => `| ${k} | ${Q[k].v15.IS.avgR}／${Q[k].v15.OOS.avgR}／${Q[k].v15.ALL.avgR} | ${Q[k].v20.IS.avgR}／${Q[k].v20.OOS.avgR}／${Q[k].v20.ALL.avgR} | ${Q[k].raw} |`), "");
L.push("### 時間穩定（正月／正季／滾動 12 個月正窗、最差窗／前兩名月份占比）", "", "| 變體 | 正月 | 正季 | 滾動正窗（最差窗） | 前兩名占比 |", "|---|---|---|---|---|", ...KQ.map(k => { const m = Q[k].mo; return `| ${k} | ${m.pos}/${m.months} | ${m.qPos}/${m.qN} | ${m.rPos}/${m.rN}（${m.rollMin}R） | ${m.top2 ?? "—"} |`; }), "", `主版 按月：${MAINQ.mo.text}`, `主版 按季：${MAINQ.mo.q}`, `主版 按狀態：${fmtM(MAINQ.v.ALL.byState)}；出場桶：${fmtM(MAINQ.v.ALL.byWhy)}`, `對照 A 按狀態：${fmtM(BASEQ.v.ALL.byState)}`, "");
// 同根 K 多訊號有多少根？
{ const byT = new Map(); for (const x of rawN_A) byT.set(x.t, (byT.get(x.t) || 0) + 1); const multi = [...byT.values()].filter(n => n > 1).length; OUT.quota.multiBars = { bars: byT.size, multi, sigInMulti: [...byT.values()].filter(n => n > 1).reduce((a, b) => a + b, 0) }; L.push(`同根 4h 出現多個訊號的根數：${multi}／${byT.size}（涉及 ${OUT.quota.multiBars.sigInMulti}／${rawN_A.length} 個訊號）——排序只影響這些根。`, ""); }
// 對照 F：隨機順位 200 次
const RF_N = MOCK ? 8 : 200; const rfIS = [], rfOOS = [], rfALL = [], rfDD = [];
for (let s = 1; s <= RF_N; s++) { const r = prng(7100 + s); const key = new Map(); for (const x of rawN_A) key.set(x, r()); const v = segX(rawN_A, 5, (a, b) => key.get(a) - key.get(b)); rfIS.push(v.IS.avgR); rfOOS.push(v.OOS.avgR); rfALL.push(v.ALL.avgR); rfDD.push(v.ALL.dd); }
const rf = { times: RF_N, IS: { med: pct(rfIS, 0.5), p95: pct(rfIS, 0.95), p05: pct(rfIS, 0.05) }, OOS: { med: pct(rfOOS, 0.5), p95: pct(rfOOS, 0.95), p05: pct(rfOOS, 0.05) }, ALL: { med: pct(rfALL, 0.5), p95: pct(rfALL, 0.95), p05: pct(rfALL, 0.05) }, DD: { med: pct(rfDD, 0.5), p05: pct(rfDD, 0.05) } };
OUT.quota.randOrder = rf;
L.push("### 對照 F：隨機順位（同根 K 多訊號隨機排序、上限 5、200 次）", "", `樣本內 5 分位／中位／95 分位 ${f3(rf.IS.p05)}／${f3(rf.IS.med)}／${f3(rf.IS.p95)}；樣本外 ${f3(rf.OOS.p05)}／${f3(rf.OOS.med)}／${f3(rf.OOS.p95)}；全期 ${f3(rf.ALL.p05)}／${f3(rf.ALL.med)}／${f3(rf.ALL.p95)}；回撤中位 ${f3(rf.DD.med)}%（5 分位 ${f3(rf.DD.p05)}%）。**主版：樣本內 ${MAINQ.v.IS.avgR}、樣本外 ${MAINQ.v.OOS.avgR}、全期 ${MAINQ.v.ALL.avgR}、回撤 ${MAINQ.v.ALL.dd}%；先到先得：${BASEQ.v.IS.avgR}／${BASEQ.v.OOS.avgR}／${BASEQ.v.ALL.avgR}、回撤 ${BASEQ.v.ALL.dd}%。**`, "");
function judgeQ(S, X15, mo) {
  const c = {
    "①兩段各 ≥30 且平均R 都 >0": S.IS.n >= 30 && S.OOS.n >= 30 && S.IS.avgR > 0 && S.OOS.avgR > 0,
    "②回撤 <50%": S.ALL.dd < 50,
    "③成本 ×1.5 兩段仍正": X15.IS.avgR > 0 && X15.OOS.avgR > 0,
    "④樣本外 ≥ 樣本內 50%": S.OOS.avgR >= 0.5 * S.IS.avgR,
    "⑤滾動 12 月正窗 ≥ 一半": mo.rN > 0 && mo.rPos * 2 >= mo.rN,
    "⑥高原：上限 5／8 兩段都正": bothPos(Q[KQ[1]].v) && bothPos(Q[KQ[3]].v),
    "⑦贏過隨機順位 95 分位（兩段）": S.IS.avgR > rf.IS.p95 && S.OOS.avgR > rf.OOS.p95,
    "⑧不輸 run89 隨機小池中位（全期／樣本外）且回撤 ≤ 小池中位": S.ALL.avgR >= POOL89.ALL.med && S.OOS.avgR >= POOL89.OOS.med && S.ALL.dd <= POOL89.DD.med + 1e-9,
    "⑨勝率 > P60 前 10 現行": S.ALL.win > TOP10WIN,
  };
  return { c, pass: Object.values(c).every(Boolean) };
}
const jQ = judgeQ(MAINQ.v, MAINQ.v15, MAINQ.mo), jQB = judgeQ(Q[KQ[8]].v, Q[KQ[8]].v15, Q[KQ[8]].mo);
L.push("### 判定：波段A-L（主版：不排名＋成交額優先、上限 5）", "", ...Object.entries(jQ.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jQ.pass ? "合格——下一期實作新一組虛擬單「波段A-L」並列（不刪波段A；先推播、董事長可否決）" : "不合格；波段家族「配額」題結案，只剩 run79 分支④（再修、不停單；btcUp 翻正時若仍無合格版本就停新開單）"}**`, "",
  "### 判定：波段B-L（不排名＋成交額優先）", "", ...Object.entries(jQB.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jQB.pass ? "合格——下一期實作「波段B-L」並列" : "不合格（結案）"}**`, "");
OUT.quota.vars = Object.fromEntries(KQ.map(k => [k, { v: Q[k].v, x15: Q[k].v15.ALL, x20: Q[k].v20.ALL, mo: Q[k].mo, raw: Q[k].raw }])); OUT.quota.verdict = { A: jQ, B: jQB };
console.log("名額② 完成", elapsed());

// ===== 補測②：統計欄 OI 日內最高／日末 =====
L.push("## 補測（不佔名額）", "", `①fo-daily.json 補檔：${MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh91 || {})}；BTC 費率到 ${foLast("fr")}、OI 到 ${foLast("oi")}、多空比到 ${foLast("ls")}。`, "");
{
  const rows = [];
  for (const cn of ["BTC", "ETH"]) { if (!dataL[cn]) continue; const D = dataL[cn].d, OI = oiOf(cn), dcl = D.map(x => x.c), de50 = ema(dcl, 50); const B = { "<1.02": [], "1.02–1.05": [], "≥1.05": [] }, BB = { "<1.02": [], "1.02–1.05": [], "≥1.05": [] }; for (let i = 50; i < D.length - 3; i++) { const o = OI.get(dk(D[i].t)); if (!o || !(o[0] > 0) || !(o[1] > 0)) continue; const ratio = o[1] / o[0], k = ratio < 1.02 ? "<1.02" : ratio < 1.05 ? "1.02–1.05" : "≥1.05"; const r1 = D[i + 1].c / D[i].c - 1, r3 = D[i + 3].c / D[i].c - 1; B[k].push([r1, r3]); if (D[i].c < de50[i]) BB[k].push([r1, r3]); } const f = a => a.length ? `${a.length} 天、隔日 ${(a.reduce((s, x) => s + x[0], 0) / a.length * 100).toFixed(2)}%（正 ${(a.filter(x => x[0] > 0).length / a.length * 100).toFixed(0)}%）、隔 3 日 ${(a.reduce((s, x) => s + x[1], 0) / a.length * 100).toFixed(2)}%` : "0 天"; for (const k of Object.keys(B)) rows.push(`| ${cn} | ${k} | ${f(B[k])} | ${f(BB[k])} |`); OUT.stat[cn] = { all: Object.fromEntries(Object.entries(B).map(([k, a]) => [k, { n: a.length, r1: a.length ? a.reduce((s, x) => s + x[0], 0) / a.length : null, r3: a.length ? a.reduce((s, x) => s + x[1], 0) / a.length : null }])), below: Object.fromEntries(Object.entries(BB).map(([k, a]) => [k, { n: a.length, r1: a.length ? a.reduce((s, x) => s + x[0], 0) / a.length : null, r3: a.length ? a.reduce((s, x) => s + x[1], 0) / a.length : null }])) }; }
  L.push("②統計欄：OI 日內最高 ÷ 日末（日內去槓桿，觀察員2 1/1）× 隔日／隔 3 日報酬（只記錄、不開題；判讀：≥1.05 桶若隔 3 日平均報酬與其他桶差 <0.5 個百分點＝沒有資訊）", "", "| 幣 | 比值桶 | 全部日子 | 只看 BTC<EMA50 的日子 |", "|---|---|---|---|", ...rows, "");
}
L.push("## 結論", "",
  `名額① C61 主版 ${cMain.ALL.n} 筆 ${cMain.ALL.win}%／${cMain.ALL.avgR}R／回撤 ${cMain.ALL.dd}%／一年 ${cMain.ALL.perYear}R（樣本內 ${cMain.IS.n} 筆 ${cMain.IS.avgR}、樣本外 ${cMain.OOS.n} 筆 ${cMain.OOS.avgR}；隨機根 95 分位 ${f3(re.IS.p95)}／${f3(re.OOS.p95)}；對照 D ${cDseg.ALL.avgR}）：${jC.undecidable ? "判不了" : jC.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jC.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）；鄰近 8 組兩段都正 ${nbPos}／8；共 ${1 + NB.length + 1 + 2} 格。`,
  `名額② 波段A-L 主版 ${MAINQ.v.ALL.n} 筆 ${MAINQ.v.ALL.win}%／${MAINQ.v.ALL.avgR}R／回撤 ${MAINQ.v.ALL.dd}%／一年 ${MAINQ.v.ALL.perYear}R（先到先得 ${BASEQ.v.ALL.avgR}R／${BASEQ.v.ALL.dd}%；隨機順位 95 分位 樣本內 ${f3(rf.IS.p95)}／樣本外 ${f3(rf.OOS.p95)}）：${jQ.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jQ.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。波段B-L：${jQB.pass ? "合格" : "不合格"}。共 ${KQ.length} 格。`,
  "對照各 200 次。本輪不改任何機器人參數、不上線、不下線；合格項目下一期會議再實作（先推播、董事長可否決）。", "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report91.md", L.join("\n"));
await fs.writeFile("lab/results91.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
