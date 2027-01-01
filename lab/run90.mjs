// 策略實驗室 第九十輪（1/1 策略會議第八十一輪）：名額① C56 量縮 OI 增反彈空；名額② 波段A-NT（不排名＋BTC 趨勢上才開單）＋隨機禁單對照；補測 持倉上限／成交額優先
// 名額②（run89 事後登記、分類員 12/31 會前判準②觸發）：run89 發現不排名版在 BTC「趨勢上」桶 +0.489R（163 筆）、盤整桶 −0.342R（123 筆）、恐慌 8 筆全停損。
//   主版「波段A-NT」＝P60 池、不排名（池內 40 幣只要突破 55 根高＋EMA200 之上＋BTC>EMA50 就進）＋「前一日 BTC 狀態＝趨勢上（收 > EMA50×1.03 且非恐慌）才開新單」；已開的單照原規則出場。
//   鄰近：1.02／1.05（同含恐慌排除）；對照 A：同池不排名原版（run89 主版）；對照 B：「只用 BTC>EMA50×1.03 不看狀態（不排除恐慌）」；
//   對照 C：隨機禁單 200 次——在 BTC>EMA50 的日子裡隨機保留與主版相同比例的「可開單日」（12/13 run53 教訓：小樣本下任何砍單都可能矇過鐵律）。波段B-NT 另列一格。
//   判準（會前寫死，九關同 run89、⑦改隨機禁單）：①兩段各 ≥30 且平均R >0；②回撤 <50%；③成本 ×1.5 兩段仍正；④樣本外 ≥ 樣本內 50%；⑤滾動 12 月正窗 ≥ 一半；
//   ⑥高原：1.02／1.03／1.05 三格兩段都正；⑦贏過隨機禁單 95 分位（樣本內與樣本外都要）；⑧不輸 run89 隨機小池中位數（全期 0.211／樣本外 0.172）且回撤 ≤39%；⑨勝率 > P60 前 10 現行 17.0%。
//   九關全過＝合格 → 下一期實作「波段A-NT」並列（不刪波段A）；不合格＝只准補測，不准再換門檻。對照 B 若和主版差不多＝「恐慌排除」沒有額外價值，寫進報告。
// 補測（不佔名額）：不排名原版與主版的「持倉上限 3／5（現行）／8／不限」×「先到先得（現行）／同根 K 多訊號按 30 日均成交額高者優先」＝8 格，只做診斷不上線。
// 名額①（空方辯手 12/30；C56）：BTC／ETH 日線（UTC 日，Binance 永續 1d 月檔 2020-10 起）收 <EMA50、當日收紅（收 >開）、當日成交額 <20 日均 0.8 倍、OI（日末 USD，fo-daily）較前一日 ≥+1% → 次日開盤做空；
//   停損＝訊號日最高 +1%；出場＝第 3 日收盤或獲利 4% 先到者（同日都碰到算停損）。5 參數（EMA50、0.8、1%、1%、3 日／4%）。鄰近 8 組：量 0.7／0.9、OI 0.5／2%、停損 +0.5／+2%、持 2／5 日。
//   成本：分級（BTC／ETH ≥20 億 0.14%）、空單費率逐日計入（持倉日費率合計：正＝空方收、負＝空方付）、×1.5／×2；對照 D「只看收紅 <EMA50 不看量／OI」；對照 E 隨機日 200 次（從對照 D 的訊號日隨機保留與主版同筆數）；按狀態拆；SOL 併入另列一格只當參考。
//   判準（會前寫死）：①兩段各 ≥30 且 >0（<30＝判不了）；②回撤 <50%；③×1.5 兩段正；④樣本外 ≥ 樣本內 50%；⑤贏隨機日 95 分位（兩段）；⑥平均R 高於對照 D；⑦鄰近 8 組至少 5 組兩段都正。全過＝合格 → 下期實作新一組虛擬單「C56 空」並列。
// 資料工程師：fo-daily OI 到 2026-12-12，本輪順便用 metrics 日檔補抓 BTC／ETH 2026-12-13 起到昨天（寫進 lab/data/oi-ext90.json，小檔）；1d 月檔若 2026-12 尚未出就到 11/30。
// 偏誤交代：B1 全部用已收盤 K、下一根（日）開盤進；B2／B3 名額② 含下架幣、當時前 40 名＋上市滿 60 天；B4 名額① 含費率，名額② 與 run79～89 同口徑未計費率；B6 名額② 主版一格＋鄰近 2＋對照 3、名額① 主版一格＋鄰近 8＋對照 2，全列不挑；B7 65/35；B8 隨機對照各 200 次；B9 按狀態拆。
// 本輪不改任何機器人參數。試跑：MOCK=1 N_COINS=4 MONTHS=14 node lab/run90.mjs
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
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k90-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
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

// ===== 資料 C：BTC／ETH／SOL 1d 月檔（2020-10 起）＋ OI（fo-daily＋補抓）=====
const FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8"));
const LONG_M = MOCK ? MONTHS : 75, ymsL = ymList(LONG_M);
const dataL = {};
await pool(["BTC", "ETH", "SOL"], async cn => {
  try {
    let d;
    if (MOCK) d = agg(mock(cn.charCodeAt(0) * 13 + 5, LONG_M * 30 * 6, H4), D1);
    else { const r = await binanceK(cn + "USDT", "1d", ymsL, 6); d = r.k; }
    if (d.length < 400) { console.log("1d 太短", cn, d.length); return; }
    dataL[cn] = { d };
  } catch (e) { console.log("1d 失敗", cn, e.message); }
}, 3);
console.log("1d 幣種", Object.keys(dataL).join(","), elapsed());
// OI 補抓：fo-daily 最後一天之後到昨天
const OIX = { created: new Date().toISOString(), note: "run90 補抓 BTC／ETH／SOL metrics 日檔（日末 sum_open_interest_value 與日內最高）；day＝UTC 日序號", coins: {} };
if (!MOCK) {
  const today = dk(Date.now());
  for (const cn of ["BTC", "ETH", "SOL"]) {
    const src = FO.coins[cn]?.oi || {}; const last = Math.max(...Object.keys(src).map(Number), 0); const jobs = []; for (let d = last + 1; d < today; d++) jobs.push(d);
    OIX.coins[cn] = {}; let ok = 0, miss = 0;
    await pool(jobs, async d => { const ds = fmtD(d * D1), sym = cn + "USDT"; try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/oi90-${sym}-${ds}.zip`); if (!csv) { miss++; return; } let lastV = NaN, mx = 0, lastT = ""; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 4 || x[0] === "create_time") continue; const v = +x[3]; if (!(v > 0)) continue; if (x[0] >= lastT) { lastT = x[0]; lastV = v; } mx = Math.max(mx, v); } if (lastV > 0) { OIX.coins[cn][d] = [Math.round(lastV), Math.round(mx)]; ok++; } } catch { miss++; } }, 6);
    console.log("OI 補抓", cn, "自", fmtD((last + 1) * D1), "ok", ok, "miss", miss, elapsed());
  }
  await fs.writeFile("lab/data/oi-ext90.json", JSON.stringify(OIX));
}
const oiOf = cn => { const m = new Map(); for (const [d, v] of Object.entries(FO.coins[cn]?.oi || {})) m.set(+d, v[0]); for (const [d, v] of Object.entries(OIX.coins[cn] || {})) m.set(+d, v[0]); return m; };
const frOf = cn => { const m = new Map(); for (const [d, v] of Object.entries(FO.coins[cn]?.fr || {})) m.set(+d, v); return m; };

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
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t || (order === "liq" ? (b.liq || 0) - (a.liq || 0) : 0));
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

const OUT = { created: new Date().toISOString(), coins, coinsD: coinsD.length, period: [fmtD(t0), fmtD(cut), fmtD(t1)], vars: {}, c56: {} };
const L = ["# 策略實驗室 第九十輪：名額① C56 量縮 OI 增反彈空；名額② 波段A-NT（不排名＋BTC 趨勢上才開單）vs 隨機禁單；補測 持倉上限／成交額優先", "",
  `產生時間：${OUT.created}；動態幣池 ${coinsD.length} 個歷史交易對（Binance 永續 USDT 全部、含已下架；P60＝上市滿 60 天、每天前一日 30 日均成交額前 40 名）；4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}）；成本分級（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆（補測另列）。`, "",
  "判準全部會前寫死（見 lab/run90.mjs 檔頭）。本輪不改任何機器人參數。", ""];

// ===== 名額②：波段A-NT =====
const mk = (lb, allow) => [lb, buildCtx(dataD, coinsD, true, { minAge: 60, rank: { mode: "all", n: 40, posOnly: false }, allow })];
const V2 = [
  mk("不排名原版（對照 A＝run89 主版）", null),
  mk("A-NT 1.03（主版：趨勢上＝收 >EMA50×1.03 且非恐慌）", trendUp(1.03, true)),
  mk("A-NT 1.02（鄰近）", trendUp(1.02, true)),
  mk("A-NT 1.05（鄰近）", trendUp(1.05, true)),
  mk("只看 BTC>EMA50×1.03 不排除恐慌（對照 B）", trendUp(1.03, false)),
];
const RES = {};
for (const [lb, ctx] of V2) { const rawA = ctx.cs.flatMap(cn => swing(ctx, cn, A0)), rawB = ctx.cs.flatMap(cn => swing(ctx, cn, B0)); const A = seg(rawA), B = seg(rawB); RES[lb] = { A, B, rawA, rawB, mo: monthly(A.ALL), moB: monthly(B.ALL), A15: seg(costMul(rawA, 1.5)), A20: seg(costMul(rawA, 2)), B15: seg(costMul(rawB, 1.5)), ctx }; OUT.vars[lb] = { A, B, A15: RES[lb].A15.ALL, A20: RES[lb].A20.ALL, rawA: rawA.length, rawB: rawB.length, mo: RES[lb].mo, moB: RES[lb].moB }; console.log(lb, "完成", A.ALL.n, B.ALL.n, elapsed()); }
const K2 = V2.map(v => v[0]); const BASE = RES[K2[0]], MAIN = RES[K2[1]];
L.push("## 名額②：波段A-NT（不排名＋BTC 趨勢上才開新單）", "", "### 波段A（鐵律對「不排名原版」）", "", ...HDR, ...K2.map(k => rowT(k, RES[k].A, ` ${bothPos(RES[k].A) ? "✓" : "✗"} | ${ironPass(BASE.A, RES[k].A) ? "過" : "沒過"} |`)), "");
L.push("### 波段B 先平 1/3（同濾網）", "", ...HDR, ...K2.map(k => rowT(k, RES[k].B, ` ${bothPos(RES[k].B) ? "✓" : "✗"} | ${ironPass(BASE.B, RES[k].B) ? "過" : "沒過"} |`)), "");
L.push("### 成本壓力（波段A ×1.5／×2、波段B ×1.5；樣本內／樣本外／全期 平均R）", "", "| 變體 | A ×1.5 | A ×2 | B ×1.5 | 原始訊號數 A／B |", "|---|---|---|---|---|");
for (const k of K2) { const r = RES[k]; L.push(`| ${k} | ${r.A15.IS.avgR}／${r.A15.OOS.avgR}／${r.A15.ALL.avgR} | ${r.A20.IS.avgR}／${r.A20.OOS.avgR}／${r.A20.ALL.avgR} | ${r.B15.IS.avgR}／${r.B15.OOS.avgR}／${r.B15.ALL.avgR} | ${r.rawA.length}／${r.rawB.length} |`); }
L.push("", "### 時間穩定（波段A：正月／正季／滾動 12 個月正窗、最差窗）", "", "| 變體 | 正月 | 正季 | 滾動正窗（最差窗） | 前兩名月份占比 |", "|---|---|---|---|---|");
for (const k of K2) { const m = RES[k].mo; L.push(`| ${k} | ${m.pos}/${m.months} | ${m.qPos}/${m.qN} | ${m.rPos}/${m.rN}（${m.rollMin}R） | ${m.top2 ?? "—"} |`); }
L.push("", `主版 按月：${MAIN.mo.text}`, `主版 按季：${MAIN.mo.q}`, `主版 按狀態：${fmtM(MAIN.A.ALL.byState)}；出場桶：${fmtM(MAIN.A.ALL.byWhy)}`, `對照 B 按狀態：${fmtM(RES[K2[4]].A.ALL.byState)}`, "");
// 對照 C：隨機禁單 200 次
const upDays = []; for (let d = dk(t0); d <= dk(t1); d++) if (btcUp.get(d - 1) === true) upDays.push(d - 1);
const allowedN = upDays.filter(d => !panicMap.get(d) && ratioMap.get(d) > 1.03).length;
const RB_N = MOCK ? 8 : 200; const rbIS = [], rbOOS = [], rbALL = [], rbDD = [];
for (let s = 1; s <= RB_N; s++) { const r = prng(9000 + s); const a = upDays.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const keep = new Set(a.slice(0, allowedN)); const ctx = buildCtx(dataD, coinsD, true, { minAge: 60, rank: { mode: "all", n: 40, posOnly: false }, allow: t => keep.has(dk(t) - 1) }); const v = seg(ctx.cs.flatMap(cn => swing(ctx, cn, A0))); rbIS.push(v.IS.avgR); rbOOS.push(v.OOS.avgR); rbALL.push(v.ALL.avgR); rbDD.push(v.ALL.dd); if (s % 25 === 0) console.log("隨機禁單", s, elapsed()); }
const rb = { times: RB_N, keepDays: allowedN, totalDays: upDays.length, IS: { med: pct(rbIS, 0.5), p95: pct(rbIS, 0.95), p05: pct(rbIS, 0.05) }, OOS: { med: pct(rbOOS, 0.5), p95: pct(rbOOS, 0.95), p05: pct(rbOOS, 0.05) }, ALL: { med: pct(rbALL, 0.5), p95: pct(rbALL, 0.95), p05: pct(rbALL, 0.05) }, DD: { med: pct(rbDD, 0.5) } };
OUT.randBan = rb;
L.push("### 對照 C：隨機禁單", "", `BTC>EMA50 的日子共 ${rb.totalDays} 天，主版濾網保留 ${rb.keepDays} 天（${(rb.keepDays / rb.totalDays * 100).toFixed(0)}%）；隨機保留同天數 ${RB_N} 次：樣本內 5 分位／中位／95 分位 ${f3(rb.IS.p05)}／${f3(rb.IS.med)}／${f3(rb.IS.p95)}；樣本外 ${f3(rb.OOS.p05)}／${f3(rb.OOS.med)}／${f3(rb.OOS.p95)}；全期 ${f3(rb.ALL.p05)}／${f3(rb.ALL.med)}／${f3(rb.ALL.p95)}；回撤中位 ${f3(rb.DD.med)}%。**主版：樣本內 ${MAIN.A.IS.avgR}、樣本外 ${MAIN.A.OOS.avgR}、全期 ${MAIN.A.ALL.avgR}、回撤 ${MAIN.A.ALL.dd}%。**`, "");
// 補測：持倉上限 × 排序
L.push("### 補測（不佔名額、只診斷）：持倉上限 × 同根 K 多訊號排序", "", "| 版本 | 上限 | 排序 | 樣本內 平均R（筆） | 樣本外 平均R（筆） | 全期 平均R／回撤／筆數／一年R |", "|---|---|---|---|---|---|");
OUT.caps = {};
for (const k of [K2[0], K2[1]]) for (const mo of [3, 5, 8, Infinity]) for (const od of ["fifo", "liq"]) { const v = segX(RES[k].rawA, mo, od); OUT.caps[`${k}|${mo}|${od}`] = v; L.push(`| ${k.slice(0, 12)} | ${mo === Infinity ? "不限" : mo}${mo === 5 ? "（現行）" : ""} | ${od === "fifo" ? "先到先得（現行）" : "成交額高者優先"} | ${v.IS.avgR}（${v.IS.n}） | ${v.OOS.avgR}（${v.OOS.n}） | ${v.ALL.avgR}／${v.ALL.dd}%／${v.ALL.n}／${v.ALL.perYear}R |`); }
L.push("");
// 判定
function judge2(S, X15, mo) {
  const c = {
    "①兩段各 ≥30 且平均R 都 >0": S.IS.n >= 30 && S.OOS.n >= 30 && S.IS.avgR > 0 && S.OOS.avgR > 0,
    "②回撤 <50%": S.ALL.dd < 50,
    "③成本 ×1.5 兩段仍正": X15.IS.avgR > 0 && X15.OOS.avgR > 0,
    "④樣本外 ≥ 樣本內 50%": S.OOS.avgR >= 0.5 * S.IS.avgR,
    "⑤滾動 12 月正窗 ≥ 一半": mo.rN > 0 && mo.rPos * 2 >= mo.rN,
    "⑥高原 1.02／1.03／1.05 兩段都正": [K2[1], K2[2], K2[3]].every(k => bothPos(RES[k].A)),
    "⑦贏過隨機禁單 95 分位（兩段）": S.IS.avgR > rb.IS.p95 && S.OOS.avgR > rb.OOS.p95,
    "⑧不輸 run89 隨機小池中位（全期／樣本外）且回撤 ≤ 小池中位": S.ALL.avgR >= POOL89.ALL.med && S.OOS.avgR >= POOL89.OOS.med && S.ALL.dd <= POOL89.DD.med + 1e-9,
    "⑨勝率 > P60 前 10 現行": S.ALL.win > TOP10WIN,
  };
  return { c, pass: Object.values(c).every(Boolean) };
}
const jA = judge2(MAIN.A, MAIN.A15, MAIN.mo), jB = judge2(MAIN.B, MAIN.B15, MAIN.moB);
const sameAsB = Math.abs(MAIN.A.ALL.avgR - RES[K2[4]].A.ALL.avgR) < 0.02 && Math.abs(MAIN.A.ALL.n - RES[K2[4]].A.ALL.n) <= 5;
L.push("### 判定：波段A-NT（主版 1.03）", "", ...Object.entries(jA.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jA.pass ? "合格——下一期實作新一組虛擬單「波段A-NT」（規則同波段A、取消排名、BTC 趨勢上才開新單）並列，不刪波段A" : "不合格（只准補測、不准再換門檻）；波段A／B／A-M 維持 run79 分支④「再修、不停單；btcUp 翻正時若無合格版本就停新開單」"}**`, "",
  "### 判定：波段B-NT", "", ...Object.entries(jB.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jB.pass ? "合格——下一期實作「波段B-NT」並列" : "不合格（只准補測）"}**`, "",
  `恐慌排除有沒有額外價值：主版 vs 對照 B（只看 >EMA50×1.03）＝${MAIN.A.ALL.avgR} vs ${RES[K2[4]].A.ALL.avgR}（${MAIN.A.ALL.n} vs ${RES[K2[4]].A.ALL.n} 筆）→ ${sameAsB ? "幾乎一樣＝恐慌排除沒有額外價值" : "有差異，看上表"}。`, "");
OUT.verdict2 = { A: jA, B: jB, sameAsB };
console.log("名額② 完成", elapsed());

// ===== 名額①：C56 量縮 OI 增反彈空 =====
function c56(cn, Q, ctrl = false) {
  const { vol = 0.8, oiUp = 0.01, stopPad = 0.01, hold = 3, tp = 0.04 } = Q; const d = dataL[cn].d, cl = d.map(x => x.c), e50 = ema(cl, 50), OI = oiOf(cn), FR = frOf(cn), out = []; let s = 0;
  const cost = 0.0014; // BTC／ETH／SOL 30 日均成交額都 ≥20 億
  for (let i = 0; i < d.length - 1; i++) {
    s += d[i].q; if (i >= 20) s -= d[i - 20].q; if (i < 50) continue; const avg20 = s / 20; const b = d[i];
    if (!(b.c < e50[i]) || !(b.c > b.o)) continue;
    if (!ctrl) { const o1 = OI.get(dk(b.t)), o0 = OI.get(dk(b.t) - 1); if (!(o1 > 0 && o0 > 0)) continue; if (!(b.q < vol * avg20)) continue; if (!(o1 / o0 - 1 >= oiUp)) continue; }
    const e = d[i + 1].o, st = b.h * (1 + stopPad), r = st - e; if (!(r > 0) || r / e < 0.002) continue;
    const tgt = e * (1 - tp); let x = null, why = "", j = i + 1, fr = 0;
    for (; j <= Math.min(d.length - 1, i + hold); j++) { const k = d[j]; fr += FR.get(dk(k.t)) || 0; if (k.h >= st) { x = Math.max(k.o, st); why = "停損"; break; } if (k.l <= tgt) { x = Math.min(k.o, tgt); why = "停利"; break; } if (j === i + hold) { x = k.c; why = "時間到"; break; } }
    if (x == null) continue;
    const gross = (e - x) / r, costR = cost * e / r, frR = fr / 100 * e / r; // 空單：費率正＝收
    out.push({ cn, t: d[i + 1].t, tx: d[j].t + D1, R: gross - costR + frR, gross: gross + frR, costR, state: stateAt(d[i + 1].t + D1 * 0) , why, fr });
    i = j; // 同幣一次一筆
  }
  return out;
}
// 狀態（1d 長期版，用 BTC 1d 算同一公式）
const lB = dataL.BTC?.d; const stateL = new Map();
if (lB) { const lc = lB.map(x => x.c), le = ema(lc, 50), la = atr(lB, 14); lB.forEach((b, i) => { if (i < 50) return; const r5 = b.c / lB[i - 5].c - 1, ap = la[i] / b.c; stateL.set(dk(b.t), r5 <= -0.08 || ap >= 0.045 ? "恐慌" : b.c > le[i] * 1.03 ? "趨勢上" : b.c < le[i] * 0.97 ? "趨勢下" : "盤整"); }); }
const tagState = tr => tr.map(x => ({ ...x, state: stateL.get(dk(x.t) - 1) || "未知" }));
const lt0 = lB ? lB[50].t : t0, lt1 = lB ? lB.at(-1).t : t1, lcut = lt0 + SPLIT * (lt1 - lt0);
const segL = tr => ({ IS: portfolio(tr, lt0, lcut), OOS: portfolio(tr, lcut, Infinity, 5, lt1), ALL: portfolio(tr, lt0, Infinity, 5, lt1) });
const C_MAIN = { vol: 0.8, oiUp: 0.01, stopPad: 0.01, hold: 3, tp: 0.04 };
const NB = [["量 0.7", { vol: 0.7 }], ["量 0.9", { vol: 0.9 }], ["OI +0.5%", { oiUp: 0.005 }], ["OI +2%", { oiUp: 0.02 }], ["停損 +0.5%", { stopPad: 0.005 }], ["停損 +2%", { stopPad: 0.02 }], ["持 2 日", { hold: 2 }], ["持 5 日", { hold: 5 }]];
const CC = ["BTC", "ETH"].filter(c => dataL[c]);
const runC = (Q, cs = CC, ctrl = false) => tagState(cs.flatMap(cn => c56(cn, Q, ctrl)));
const cRaw = runC(C_MAIN), cMain = segL(cRaw), c15 = segL(costMul(cRaw, 1.5)), c20 = segL(costMul(cRaw, 2)), cMo = monthly(cMain.ALL);
const cD = runC(C_MAIN, CC, true), cDseg = segL(cD);
const cSOL = dataL.SOL ? segL(runC(C_MAIN, ["BTC", "ETH", "SOL"])) : null;
const cNB = NB.map(([lb, q]) => [lb, segL(runC({ ...C_MAIN, ...q }))]);
// 對照 E：隨機日（從對照 D 訊號隨機保留與主版同筆數）
const RE_N = MOCK ? 8 : 200; const reIS = [], reOOS = [], reALL = [];
for (let s = 1; s <= RE_N; s++) { const r = prng(5600 + s); const a = cD.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const v = segL(a.slice(0, cRaw.length)); reIS.push(v.IS.avgR); reOOS.push(v.OOS.avgR); reALL.push(v.ALL.avgR); }
const re = { times: RE_N, keepN: cRaw.length, fromN: cD.length, IS: { med: pct(reIS, 0.5), p95: pct(reIS, 0.95) }, OOS: { med: pct(reOOS, 0.5), p95: pct(reOOS, 0.95) }, ALL: { med: pct(reALL, 0.5), p95: pct(reALL, 0.95) } };
const HDRC = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 | 兩段都正 | 備註 |", "|---|---|---|---|---|---|"];
L.push("## 名額①：C56 量縮 OI 增反彈空（BTC／ETH 1d，空單含費率）", "", `資料：1d 月檔 ${lB ? fmtD(lt0) + "～" + fmtD(lt1) : "無"}（樣本內到 ${fmtD(lcut)}）；OI 日檔 fo-daily 到 ${FO.coins.BTC ? fmtD(Math.max(...Object.keys(FO.coins.BTC.oi).map(Number)) * D1) : "—"}＋本輪補抓（lab/data/oi-ext90.json）；費率日檔到 ${FO.coins.BTC ? fmtD(Math.max(...Object.keys(FO.coins.BTC.fr).map(Number)) * D1) : "—"}（之後的持倉日費率以 0 計）。`, "",
  ...HDRC, rowT("C56 主版（量 0.8／OI +1%／停損 +1%／持 3 日／停利 4%）", cMain, ` ${bothPos(cMain) ? "✓" : "✗"} | 主版 |`), rowT("成本 ×1.5", c15, ` ${bothPos(c15) ? "✓" : "✗"} | 壓力 |`), rowT("成本 ×2", c20, ` ${bothPos(c20) ? "✓" : "✗"} | 壓力 |`), rowT("對照 D：只看收紅 <EMA50（不看量／OI）", cDseg, ` ${bothPos(cDseg) ? "✓" : "✗"} | 對照 |`), ...(cSOL ? [rowT("參考：BTC＋ETH＋SOL", cSOL, ` ${bothPos(cSOL) ? "✓" : "✗"} | 只看 |`)] : []), ...cNB.map(([lb, v]) => rowT("鄰近 " + lb, v, ` ${bothPos(v) ? "✓" : "✗"} | 鄰近 |`)), "",
  `對照 E 隨機日（對照 D ${re.fromN} 筆隨機保留 ${re.keepN} 筆、${RE_N} 次）：樣本內 中位／95 分位 ${f3(re.IS.med)}／${f3(re.IS.p95)}；樣本外 ${f3(re.OOS.med)}／${f3(re.OOS.p95)}；全期 ${f3(re.ALL.med)}／${f3(re.ALL.p95)}。`,
  `主版 按狀態：${fmtM(cMain.ALL.byState)}；出場桶：${fmtM(cMain.ALL.byWhy)}；按月：${cMo.text}；滾動正窗 ${cMo.rPos}/${cMo.rN}。`, "");
const nbPos = cNB.filter(([, v]) => bothPos(v)).length;
const jC = { c: {
  "①兩段各 ≥30 且 >0": cMain.IS.n >= 30 && cMain.OOS.n >= 30 && cMain.IS.avgR > 0 && cMain.OOS.avgR > 0,
  "②回撤 <50%": cMain.ALL.dd < 50,
  "③×1.5 兩段正": c15.IS.avgR > 0 && c15.OOS.avgR > 0,
  "④樣本外 ≥ 樣本內 50%": cMain.OOS.avgR >= 0.5 * cMain.IS.avgR,
  "⑤贏隨機日 95 分位（兩段）": cMain.IS.avgR > re.IS.p95 && cMain.OOS.avgR > re.OOS.p95,
  "⑥平均R 高於對照 D": cMain.ALL.avgR > cDseg.ALL.avgR,
  "⑦鄰近 8 組至少 5 組兩段都正": nbPos >= 5,
} }; jC.pass = Object.values(jC.c).every(Boolean); jC.undecidable = cMain.IS.n < 30 || cMain.OOS.n < 30;
L.push("### 判定：C56", "", ...Object.entries(jC.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${jC.undecidable ? `判不了（樣本內 ${cMain.IS.n}／樣本外 ${cMain.OOS.n} 筆 <30）——不能上線、也不能說它差；只能靠劇本單 P0／P11 空單累積` : jC.pass ? "合格——下一期實作新一組虛擬單「C56 空」並列" : "不合格（沒過的關：" + Object.entries(jC.c).filter(([, v]) => !v).map(([k]) => k).join("、") + "）"}**`, "");
OUT.c56 = { main: cMain, x15: c15, x20: c20, ctrl: cDseg, sol: cSOL, nb: Object.fromEntries(cNB), rand: re, verdict: jC, mo: cMo };
console.log("名額① 完成", elapsed());

L.push("## 結論", "",
  `名額② 波段A-NT 主版 ${MAIN.A.ALL.n} 筆 ${MAIN.A.ALL.win}%／${MAIN.A.ALL.avgR}R／回撤 ${MAIN.A.ALL.dd}%／一年 ${MAIN.A.ALL.perYear}R（不排名原版 ${BASE.A.ALL.avgR}R／${BASE.A.ALL.dd}%；隨機禁單 95 分位 樣本內 ${f3(rb.IS.p95)}／樣本外 ${f3(rb.OOS.p95)}）：${jA.pass ? "合格" : "不合格"}（沒過的關：${Object.entries(jA.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。波段B-NT：${jB.pass ? "合格" : "不合格"}。`,
  `名額① C56 主版 ${cMain.ALL.n} 筆 ${cMain.ALL.win}%／${cMain.ALL.avgR}R／回撤 ${cMain.ALL.dd}%（樣本內 ${cMain.IS.n}、樣本外 ${cMain.OOS.n}）：${jC.undecidable ? "判不了" : jC.pass ? "合格" : "不合格"}；鄰近 8 組兩段都正 ${nbPos}／8；共 ${1 + NB.length + 2} 格（主版＋8 鄰近＋2 對照）。`,
  `名額② 共 5 格（主版＋2 鄰近＋2 對照）＋補測 16 格；對照各 200 次。本輪不改任何機器人參數、不上線、不下線；合格項目下一期會議再實作。`, "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report90.md", L.join("\n"));
await fs.writeFile("lab/results90.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
