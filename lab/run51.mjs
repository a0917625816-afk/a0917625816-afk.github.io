// 策略實驗室 第五十一輪（12/11 會議決議；主題＝季度基差當狀態濾網）
// 名額①（12/10 run50 補測① 升級；CEO 網上研究 12/09 BIS WP 1087《Crypto Carry》＋ 12/11 CF Benchmarks 基差報告）：
//   「BTC 季度基差過熱不開新多」濾網，套在波段A 與波段B（list19 40 幣、15 分K 30 個月，與 run44 同引擎）。原本＝波段A／波段B（本輪重算）。
//   定義（會前寫死；2 個參數：分位門檻 80、分位窗 365 日）：BTC 季度交割合約（BTCUSDT_YYMMDD，到期前 ≥10 天用本季、否則下一季）日收 ÷ BTC 永續日收 −1 → 年化基差；
//   取「進場前一 UTC 日（已收盤）」的年化基差在過去 365 日（不含當日）的分位 P；P ≥ 80 → 當日不開新多（既有部位照原規則出場）；BTC 基差套全幣（其他幣沒有交割合約）。
//   鄰近 4 組：分位 70／90、分位窗 180 日、遲滯版（≥80 禁、回到 ≤70 才解禁）。另列：三段式（≥80 禁 ＋ 逆價差 ≤0 禁）、只禁逆價差、隨機禁單對照（同比例的隨機日禁多，審查表 B.8）、成本 ×1.5／×2、按月、基準分基差桶。
// 名額②（觀察員1 12/11；事件型變體＋狀態濾網；原本＝evb 事件括號單，本輪重算）：
//   evb 狀態單邊化。事件前一 UTC 日日收判狀態：BTC 日收 < 日線 EMA50 且 年化基差 < 5% ＝熊態，只掛下方賣單；日收 > EMA50 且 基差 > 10% ＝牛態，只掛上方買單；其他照原 evb 雙向掛。
//   其餘同 evb：公布前一根 15m 收盤 ±1×ATR14 掛單、8 根內未觸發取消、停損另一側、停利 2R、16 根到期；BTC＋ETH；FOMC／CPI／非農。5 個參數：EMA 50、熊態門檻 5%、牛態門檻 10%、ATR 1 倍、停利 2R。
//   鄰近 6 組：EMA 40／60、熊態 4／6%、牛態 8／12%。另列：只看 EMA50（不看基差）、只看基差（不看 EMA）、成本 ×1.5／×2、停損滑價 0.3%、分事件桶、分多空。
// 補測（不佔名額）：①基差序列存 lab/data/basis-daily.json（精簡日資料，<2MB）；②fo-daily.json 費率／OI 補到昨天（40 幣）；③波段A 基準按基差五分位拆開。
// 偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K；基差用前一 UTC 日收盤值、分位不含當日；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額）＋費率腿（evb）；另列 ×1.5／×2；12 月 15 分K 要等月檔、本輪不含 12/10 CPI 那場；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在報告。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

let SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 30);
const M15 = 9e5, H4 = 144e5, D1 = 864e5, H1 = 36e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);

async function fetchZipCsv(url, tmp) {
  const r = await fetch(url);
  if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status);
  await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer()));
  const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString();
  await fs.unlink(tmp).catch(() => {});
  return s;
}
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 6 || isNaN(+x[0])) continue; out.push({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] }); } return out; };
async function binanceK(base, iv, months) {
  const sym = base + "USDT", out = [], now = new Date();
  for (let k = months; k >= 1; k--) {
    const ym = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
    let csv = null; try { csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k-${sym}-${iv}.zip`); } catch (e) { console.log("K 失敗", sym, iv, ym, e.message); }
    if (csv) out.push(...parseK(csv));
  }
  return out;
}
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; } } return out; }
function mock(base, dt = M15, months = MONTHS) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13 + dt % 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = Math.floor(months * 30 * D1 / dt), out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; for (let i = 0; i < n; i++) { const sg = 0.004 * Math.sqrt(dt / M15), o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 900 + s % 7) * sg * 0.15); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v: 1e7 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)) }); p = c; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ===== 固定幣清單（list19）與 15 分K =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const data = {};
for (const base of LIST19) {
  if (Object.keys(data).length >= N_COINS) break;
  try { const m = process.env.MOCK ? mock(base) : await binanceK(base, "15m", MONTHS); if (m.length < 35000) { console.log("太短", base, m.length); continue; } data[base] = { m, h: agg(m, H4), d: agg(m, D1) }; } catch (e) { console.log("失敗", base, e.message); }
}
const coins = Object.keys(data); console.log("幣種", coins.length, elapsed());
const U19 = LIST19.filter(c => data[c]);
// BTC 永續日K 2020 起（基差分母與分位窗用；72 個月的 1d 月檔很小）
let BTCD = process.env.MOCK ? agg(mock("BTC", H1, 84), D1) : await binanceK("BTC", "1d", 84);
if (!BTCD.length) BTCD = data.BTC.d;
console.log("BTC 日K", BTCD.length, fmtD(BTCD[0].t), elapsed());

// ===== 事件表（evb 用；與 run44 相同）=====
function nthSunday(y, mo, n) { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); }
function etToUtc(dateStr, hm) { const [y, mo, d] = dateStr.split("-").map(Number); const [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const dstStart = nthSunday(y, 2, 2) + 2 * H1, dstEnd = nthSunday(y, 10, 1) + 2 * H1; const off = (local >= dstStart && local < dstEnd) ? 4 : 5; return local + off * H1; }
const EVENTS_LIST = [["2024-05-01","14:00","FOMC"],["2024-05-03","08:30","NFP"],["2024-05-15","08:30","CPI"],["2024-06-07","08:30","NFP"],["2024-06-12","08:30","CPI"],["2024-06-12","14:00","FOMC"],["2024-07-05","08:30","NFP"],["2024-07-11","08:30","CPI"],["2024-07-31","14:00","FOMC"],["2024-08-02","08:30","NFP"],["2024-08-14","08:30","CPI"],["2024-09-06","08:30","NFP"],["2024-09-11","08:30","CPI"],["2024-09-18","14:00","FOMC"],["2024-10-04","08:30","NFP"],["2024-10-10","08:30","CPI"],["2024-11-01","08:30","NFP"],["2024-11-07","14:00","FOMC"],["2024-11-13","08:30","CPI"],["2024-12-06","08:30","NFP"],["2024-12-11","08:30","CPI"],["2024-12-18","14:00","FOMC"],["2025-01-10","08:30","NFP"],["2025-01-15","08:30","CPI"],["2025-01-29","14:00","FOMC"],["2025-02-07","08:30","NFP"],["2025-02-12","08:30","CPI"],["2025-03-07","08:30","NFP"],["2025-03-12","08:30","CPI"],["2025-03-19","14:00","FOMC"],["2025-04-04","08:30","NFP"],["2025-04-10","08:30","CPI"],["2025-05-02","08:30","NFP"],["2025-05-07","14:00","FOMC"],["2025-05-13","08:30","CPI"],["2025-06-06","08:30","NFP"],["2025-06-11","08:30","CPI"],["2025-06-18","14:00","FOMC"],["2025-07-03","08:30","NFP"],["2025-07-15","08:30","CPI"],["2025-07-30","14:00","FOMC"],["2025-08-01","08:30","NFP"],["2025-08-12","08:30","CPI"],["2025-09-05","08:30","NFP"],["2025-09-11","08:30","CPI"],["2025-09-17","14:00","FOMC"],["2025-10-24","08:30","CPI"],["2025-10-29","14:00","FOMC"],["2025-11-20","08:30","NFP"],["2025-12-10","14:00","FOMC"],["2025-12-16","08:30","NFP"],["2025-12-18","08:30","CPI"],["2026-01-09","08:30","NFP"],["2026-01-13","08:30","CPI"],["2026-01-28","14:00","FOMC"],["2026-02-11","08:30","NFP"],["2026-02-13","08:30","CPI"],["2026-03-06","08:30","NFP"],["2026-03-11","08:30","CPI"],["2026-03-18","14:00","FOMC"],["2026-04-03","08:30","NFP"],["2026-04-10","08:30","CPI"],["2026-04-29","14:00","FOMC"],["2026-05-08","08:30","NFP"],["2026-05-12","08:30","CPI"],["2026-06-05","08:30","NFP"],["2026-06-10","08:30","CPI"],["2026-06-17","14:00","FOMC"],["2026-07-02","08:30","NFP"],["2026-07-14","08:30","CPI"],["2026-07-29","14:00","FOMC"],["2026-08-07","08:30","NFP"],["2026-08-12","08:30","CPI"],["2026-09-04","08:30","NFP"],["2026-09-11","08:30","CPI"],["2026-09-16","14:00","FOMC"],["2026-10-02","08:30","NFP"],["2026-10-14","08:30","CPI"],["2026-10-28","14:00","FOMC"],["2026-11-06","08:30","NFP"],["2026-11-10","08:30","CPI"],["2026-12-04","08:30","NFP"]];
const EV = EVENTS_LIST.map(([d, t, k]) => ({ t: etToUtc(d, t), k })).sort((a, b) => a.t - b.t);

// ===== 濾網（同現行機器人）=====
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const dc = {}; coins.forEach(cn => { const m = new Map(); data[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; });
const rkCache = new Map();
function top(day, U) { const key = U.key + ":" + day; if (rkCache.has(key)) return rkCache.get(key); const sc = []; for (const cn of U.list) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(key, s); return s; }
const btcUpF = day => btcUp.get(day) === true;
const okF = (cn, t, U) => btcUpF(dk(t) - 1) && top(dk(t) - 1, U).has(cn);
const UNI19 = { key: "19", list: U19 };
// 市場狀態（第十二輪定義）
const bA = atr(bD, 14);
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
// 指標、成本
const pre = {};
for (const cn of coins) for (const tf of ["h", "m", "d"]) { const c = data[cn][tf]; (pre[cn] ||= {})[tf] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200), v20: sma(c.map(x => x.v), 20) }; }
const LIQ = {}; for (const cn of coins) { const d = data[cn].d, m = new Map(); let s = 0; const q = d.map(b => b.c * b.v); for (let i = 0; i < d.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(d[i].t), s / 30); } LIQ[cn] = m; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
function tieredCost(cn, t) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; }
const mIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].m.forEach((b, i) => m.set(b.t, i)); mIdx[cn] = m; }
const settleBar = t => { const h = new Date(t).getUTCHours(), mi = new Date(t).getUTCMinutes(); return mi === 0 && (h === 0 || h === 8 || h === 16); };

// ===== 補測②：費率／OI 補到昨天 → lab/data/fo-daily.json（run50 寫法）=====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { created: new Date().toISOString(), coins: {} }; }
const today = dk(Date.now());
async function refreshFO() {
  if (process.env.MOCK) return;
  const jobs2 = []; for (const cn of coins) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; const have = Object.keys(f.oi).map(Number); const mx = have.length ? Math.max(...have) : today - 30; for (let d = Math.max(mx + 1, today - 20); d < today; d++) jobs2.push([cn, d]); }
  const jobs = []; for (const cn of coins) { const f = FO.coins[cn]; for (let d = today - 12; d < today; d++) if (f.fr[d] == null) jobs.push([cn, d]); }
  let i2 = 0, okO = 0, missO = 0, i1 = 0, okD = 0; const budget = Date.now() + 5 * 60000;
  const w2 = async () => { while (i2 < jobs2.length && Date.now() < budget) { const [cn, d] = jobs2[i2++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/oi-${sym}-${ds}.zip`); if (!csv) { missO++; continue; } let last = NaN, mx = 0, lastT = ""; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 4 || x[0] === "create_time") continue; const v = +x[3]; if (!(v > 0)) continue; if (x[0] >= lastT) { lastT = x[0]; last = v; } mx = Math.max(mx, v); } if (last > 0) { FO.coins[cn].oi[d] = [Math.round(last), Math.round(mx)]; okO++; } } catch { missO++; } } };
  const w1 = async () => { while (i1 < jobs.length && Date.now() < budget) { const [cn, d] = jobs[i1++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/fundingRate/${sym}/${sym}-fundingRate-${ds}.zip`, `/tmp/frd-${sym}-${ds}.zip`); if (!csv) continue; let s = 0, n = 0; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; s += (+x[2]) * 100; n++; } if (n) { FO.coins[cn].fr[d] = +s.toFixed(5); okD++; } } catch { } } };
  await Promise.all([...Array.from({ length: 12 }, w2), ...Array.from({ length: 6 }, w1)]);
  FO.refresh51 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh51, elapsed());
}
await refreshFO();
FO.updated = new Date().toISOString();
{ const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (!process.env.MOCK && s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr;
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { fr: {}, oi: {} }; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (const b of data[cn].d) { const d = dk(b.t); FO.coins[cn].fr[d] = +((r() - 0.5) * 0.4).toFixed(4); } } }

// ===== 補測①：季度基差（USDT 交割合約 BTCUSDT_YYMMDD 1d 月檔；run50 寫法＋存檔）=====
function lastFriday(y, mo) { const d = new Date(Date.UTC(y, mo + 1, 0)); const back = (d.getUTCDay() - 5 + 7) % 7; return Date.UTC(y, mo, d.getUTCDate() - back); }
const QEXP = []; for (let y = 2020; y <= 2027; y++) for (const mo of [2, 5, 8, 11]) { const t = lastFriday(y, mo) + 8 * H1; if (t >= Date.parse("2020-12-01") && t < Date.now() + 200 * D1) QEXP.push(t); }
const BASIS = { probe: {}, days: 0, contracts: 0, series: new Map() }; // day → { b(年化%), raw, sym, p365, p180 }
const symOf = tExp => `BTCUSDT_${new Date(tExp).toISOString().slice(2, 10).replace(/-/g, "")}`;
async function loadBasis() {
  const closes = {}; let okF = 0, missF = 0; const jobs = [];
  for (const tExp of QEXP) { const ds = new Date(tExp), sym = symOf(tExp); closes[sym] = new Map(); for (let k = 8; k >= 0; k--) { const m = new Date(Date.UTC(ds.getUTCFullYear(), ds.getUTCMonth() - k, 1)); if (m.getTime() > Date.now()) continue; jobs.push([sym, m.toISOString().slice(0, 7)]); } }
  let i = 0; const budget = Date.now() + 5 * 60000;
  const w = async () => { while (i < jobs.length && Date.now() < budget) { const [sym, ym] = jobs[i++]; try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/1d/${sym}-1d-${ym}.zip`, `/tmp/q-${sym}-${ym}.zip`); if (!csv) { missF++; continue; } okF++; for (const b of parseK(csv)) closes[sym].set(dk(b.t), b.c); } catch { missF++; } } };
  if (process.env.MOCK) { let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const bi = new Map(); BTCD.forEach(b => bi.set(dk(b.t), b.c)); for (const tExp of QEXP) { const sym = symOf(tExp); for (let d = dk(tExp) - 180; d < dk(tExp); d++) { const c = bi.get(d); if (c) closes[sym].set(d, c * (1 + (r() - 0.3) * 0.05)); } } okF = jobs.length; }
  else await Promise.all(Array.from({ length: 12 }, w));
  BASIS.probe = { planned: jobs.length, ok: okF, miss: missF, left: jobs.length - i };
  const expOf = {}; for (const tExp of QEXP) expOf[symOf(tExp)] = tExp;
  for (const b of BTCD) { const day = dk(b.t); let pick = null; for (const [sym, tExp] of Object.entries(expOf)) { const dte = (tExp - b.t) / D1; if (dte < 10) continue; const c = closes[sym]?.get(day); if (!(c > 0)) continue; if (!pick || dte < pick.dte) pick = { sym, dte, c }; } if (!pick) continue; const raw = pick.c / b.c - 1, ann = raw * 365 / pick.dte * 100; BASIS.series.set(day, { b: +ann.toFixed(2), raw: +(raw * 100).toFixed(3), sym: pick.sym }); }
  BASIS.days = BASIS.series.size; BASIS.contracts = Object.values(closes).filter(m => m.size).length;
  const days = [...BASIS.series.keys()].sort((a, b) => a - b), vals = days.map(d => BASIS.series.get(d).b);
  const pctW = (i, W) => { const lo = Math.max(0, i - W); let n = 0, below = 0; for (let j = lo; j < i; j++) { n++; if (vals[j] < vals[i]) below++; } return n >= Math.min(180, W) ? +(below / n * 100).toFixed(1) : NaN; };
  for (let i = 0; i < days.length; i++) { const x = BASIS.series.get(days[i]); x.p365 = pctW(i, 365); x.p180 = pctW(i, 180); }
  console.log("季度基差", BASIS.probe, "日數", BASIS.days, "合約", BASIS.contracts, elapsed());
}
await loadBasis();
// 存精簡日資料（day → [年化%, 原始%, 365 日分位, 180 日分位, 合約]）
if (!process.env.MOCK && BASIS.days >= 365) {
  const o = { created: new Date().toISOString(), note: "BTC 季度交割合約年化基差（%）：本季合約（到期前 ≥10 天）或下一季 日收 ÷ 永續日收 −1，×365/剩餘天數；p365／p180＝過去 N 日（不含當日）的分位；day＝UTC 日序號 floor(t/86400000)；每期 lab 腳本重算覆蓋", days: {} };
  for (const [d, x] of [...BASIS.series.entries()].sort((a, b) => a[0] - b[0])) o.days[d] = [x.b, x.raw, isNaN(x.p365) ? null : x.p365, isNaN(x.p180) ? null : x.p180, x.sym.slice(8)];
  const s = JSON.stringify(o); console.log("basis-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (s.length < 2e6) await fs.writeFile("lab/data/basis-daily.json", s);
}
const basisPrev = t => BASIS.series.get(dk(t) - 1) || null; // 進場前一 UTC 日（已收盤）的基差
const bucketOf = t => { const x = basisPrev(t); if (!x) return "無基差資料"; if (x.b <= 0) return "逆價差 ≤0"; if (isNaN(x.p365)) return "分位未滿"; return x.p365 >= 80 ? "≥80 分位（過熱）" : x.p365 >= 60 ? "60–80" : x.p365 >= 40 ? "40–60" : x.p365 >= 20 ? "20–40" : "<20 分位"; };
// 遲滯版狀態（≥80 禁、≤70 解禁）預先算成日序列
const HYST = new Map(); { let ban = false; for (const d of [...BASIS.series.keys()].sort((a, b) => a - b)) { const p = BASIS.series.get(d).p365; if (!isNaN(p)) { if (p >= 80) ban = true; else if (p <= 70) ban = false; } HYST.set(d, ban); } }
// 隨機禁單對照：禁多的日子比例與主版相同（p365 ≥80 的日子比例），seeded
const banDays365 = [...BASIS.series.values()].filter(x => !isNaN(x.p365)); const hotFrac = banDays365.length ? banDays365.filter(x => x.p365 >= 80).length / banDays365.length : 0.2;
const RANDBAN = new Map(); { const r = prng(51); for (const d of BASIS.series.keys()) RANDBAN.set(d, r() < hotFrac); }
function banOf(kind, P) { // 回傳 ban(cn, t)
  const thr = P.thr ?? 80, win = P.win ?? 365;
  return (cn, t) => { const x = basisPrev(t); if (!x) return false; const p = win === 180 ? x.p180 : x.p365;
    if (kind === "pct") return !isNaN(p) && p >= thr;
    if (kind === "hyst") return HYST.get(dk(t) - 1) === true;
    if (kind === "three") return (!isNaN(p) && p >= thr) || x.b <= 0;
    if (kind === "back") return x.b <= 0;
    if (kind === "rand") return RANDBAN.get(dk(t) - 1) === true;
    return false; };
}

// ===== 波段引擎（run44 同版；o.ban(cn,t) 禁多、o.costMul）=====
function trades(cn, S, U, o = {}) {
  const kind = S.kind, x = S.x, costMul = o.costMul || 1;
  const P = pre[cn].h, c = P.c, a = P.a, out = [];
  const N = 55, M = 27, stopK = 2;
  let pos = null;
  for (let i = Math.max(N, 210); i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.l <= pos.st) { ex = Math.min(b.o, pos.st); why = "停損"; }
      else {
        if (x.tp && !pos.took && b.h >= pos.e + x.tp * pos.r) { pos.took = true; pos.real += x.f * x.tp; if (x.be) pos.st = Math.max(pos.st, pos.e + 0.05 * pos.r); }
        let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) { ex = b.c; why = "跌破27根低"; }
      }
      if (ex != null) { const left = pos.took ? 1 - x.f : 1; const gross = pos.real + left * (ex - pos.e) / pos.r, costR = pos.cost * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + H4, R: gross - costMul * costR, gross, costR, state: pos.state, why, basis: pos.basis }); pos = null; }
      continue;
    }
    let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(b.c > hi)) continue;
    if (!(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!okF(cn, t, U)) continue;
    if (o.ban && o.ban(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, real: 0, took: false, cost: tieredCost(cn, t), state: stateAt(t), basis: bucketOf(t) };
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0, lf = 0, lp = 0; const byState = {}, byWhy = {}, bySide = {}, byCoin = {}, byMonth = {}, byEv = {}, byBasis = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); const key = x.k || x.cn; if (open.length >= maxOpen || open.some(o => (o.k || o.cn) === key)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; lf += x.legF || 0; lp += x.legP || 0; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(bySide, x.side || "多", x.R); acc(byCoin, x.cn, x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); if (x.ev) acc(byEv, x.ev, x.R); if (x.basis) acc(byBasis, x.basis, x.R); }
  settle(Infinity); const Y = ((to === Infinity ? Date.now() : to) - from) / (365 * D1);
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), legF: n ? +(lf / n).toFixed(3) : 0, legP: n ? +(lp / n).toFixed(3) : 0, cagr: eq > 0 ? +((Math.pow(eq, 1 / Y) - 1) * 100).toFixed(1) : -100, dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), bySide: fin(bySide), byCoin: fin(byCoin), byMonth: fin(byMonth), byEv: fin(byEv), byBasis: fin(byBasis) };
}
const t0 = Math.min(...coins.map(cn => data[cn].m[0].t)) + 30 * D1, t1 = Math.max(...coins.map(cn => data[cn].m.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const seg = (tr, mo = 5) => ({ IS: portfolio(tr, t0, cut, mo), OOS: portfolio(tr, cut, Infinity, mo), ALL: portfolio(tr, t0, Infinity, mo) });
const row = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n} |`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const bySt = p => Object.entries(p.byState).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byW = p => Object.entries(p.byWhy).map(([k, v]) => `${k} ${v.n} 筆（${v.avgR}R）`).join("、") || "無";
const byC = p => Object.entries(p.byCoin).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${k} ${v.n} 筆／${v.avgR}R`).join("；") || "無";
const bySd = p => Object.entries(p.bySide).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byE = p => Object.entries(p.byEv).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byB = p => Object.entries(p.byBasis).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const XA = { tp: 0, f: 0, be: false }, XB = { tp: 1, f: 0.33, be: true };
const DEPTS = [{ key: "A", name: "波段A", kind: "swing", x: XA }, { key: "B", name: "波段B（1R先平1/3＋保本）", kind: "swing", x: XB }];
const runRaw = (S, o) => U19.flatMap(cn => trades(cn, S, UNI19, o));
const RAW = {}, BASE = {}, BASE15 = {}, BASE2 = {};
for (const S of DEPTS) { RAW[S.key] = runRaw(S); BASE[S.key] = seg(RAW[S.key]); BASE15[S.key] = seg(costMul(RAW[S.key], 1.5)); BASE2[S.key] = seg(costMul(RAW[S.key], 2)); console.log("原本", S.key, BASE[S.key].ALL.n, elapsed()); }

// ===== 報告 =====
const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, basis: BASIS.probe, exp1: {}, exp2: {}, extra: {} };
const L = ["# 策略實驗室 第五十一輪：季度基差過熱濾網 套波段A／波段B（名額①）＋ evb 狀態單邊化（名額②）＋ 補測（basis-daily.json 存檔、費率／OI 補檔、波段A 基準分基差桶）", "",
  `產生時間：${OUT.created}；資料幣種 ${coins.length}（固定清單 list19 ${U19.length} 幣）；Binance 15 分K ${MONTHS} 個月；樣本內 ${fmtD(t0)}～${fmtD(cut)}，樣本外 ${fmtD(cut)}～${fmtD(t1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1%；原本＝波段A／波段B／evb（本輪重算）；季度基差探測 ${JSON.stringify(BASIS.probe)}（基差日數 ${BASIS.days}、合約 ${BASIS.contracts}、BTC 日K ${BTCD.length} 根自 ${fmtD(BTCD[0].t)}）；事件 FOMC／CPI／非農 ${EV.length} 場`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K；基差用「進場前一 UTC 日」收盤值、分位不含當日；BTC 基差套全幣（其他幣沒有交割合約）；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額）、evb 另加費率腿；另列 ×1.5／×2；12 月 15 分K 要等月檔、本輪不含 12/10 CPI；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在下面。", ""];
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base, bname = opt.bname;
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}）` : ""}、合計 ${v.ALL.sumR}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}${Object.keys(v.ALL.byEv).length ? `；分事件：${byE(v.ALL)}` : ""}；分基差桶：${byB(v.ALL)}；分幣前 8：${byC(v.ALL)}`, "", ...HDR, row(bname, base), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL), month: monthly(vv.ALL), nEv: rr.nEv }; nAll++; if (nj.pass) npAll++; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}；多空 ${bySd(vv.ALL)}；狀態 ${bySt(vv.ALL)}${Object.keys(vv.ALL.byEv).length ? `；分事件 ${byE(vv.ALL)}` : ""}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
  o.overfit = { n: nn, pass: np, ok: nn === 0 ? true : np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll;
  o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  L.push("", `基準 分狀態：${bySt(v.ALL)}；按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${extras.length}）、合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R${o.oosDecay ? "，低於樣本內 50%" : ""}）`);
  if (opt.ctl) L.push(`對照組（審查表 B.8）：${opt.ctl}`);
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**"}${opt.tail || ""}`, "");
  return o;
}
function audit(name, o) {
  const v = o.res, v15 = o.extra["成本 ×1.5"]?.res, kill = [], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else {
    if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`);
    if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`);
    if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`);
    if (o.be != null && o.be < 1.5) kill.push(`損益兩平 ${o.be} <1.5`);
    if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`);
    if (o.month.pos * 2 < o.month.months) fix.push(`按月正月數 ${o.month.pos}/${o.month.months} 不到一半`);
    if (o.overfit.n && o.overfit.pass * 2 < o.overfit.n) kill.push(`鄰近合格 ${o.overfit.pass}/${o.overfit.n} 不到一半（尖峰）`);
    if (!o.judge.pass) fix.push("鐵律未過（" + o.judge.why.join("；") + "）");
    res = kill.length ? "淘汰" : fix.length ? "再修" : "合格";
  }
  const gates = [...kill, ...fix]; const line = `【審查表】${name}：${res} — 觸發關卡：${gates.length ? gates.join("；") : "無（全過）"}`;
  L.push(line, ""); console.log(line); return { res, gates };
}
const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";

// ===== 名額①：季度基差過熱濾網 套波段A／波段B =====
const DEFN1 = "定義（會前寫死；2 個參數：分位門檻 80、分位窗 365 日）：BTC 季度交割合約年化基差，取「進場前一 UTC 日（已收盤）」的值在過去 365 日（不含當日）的分位 P；P ≥ 80 → 當日不開新多（既有部位照原規則出場）；BTC 基差套全幣。進出場其餘同原本。鄰近 4 組：分位 70／90、分位窗 180 日、遲滯版（≥80 禁、回到 ≤70 才解禁）。另列：三段式（≥80 禁＋逆價差 ≤0 禁；CEO 網上研究 12/11 CF Benchmarks）、只禁逆價差、隨機禁單對照（同比例隨機日禁多，審查表 B.8）、成本 ×1.5／×2。依據：12/10 run50 補測①（C31 大幣長史版：過熱桶 41 筆 −0.163R vs 全體 +1.074R、濾網後 +1.24R 樣本內外都提高）；BIS WP 1087《Crypto Carry》高 carry 預告崩跌。";
for (const S of DEPTS) {
  const fn = p => { const o = { ban: p.kind ? banOf(p.kind, p) : null, costMul: p.costK || 1 }; const raw = runRaw(S, o); return { res: seg(raw), raw }; };
  const P = { kind: "pct", thr: 80, win: 365 };
  const NEIGH = [["分位 70", { thr: 70 }], ["分位 90", { thr: 90 }], ["分位窗 180 日", { win: 180 }], ["遲滯版（≥80 禁、≤70 解禁）", { kind: "hyst" }]];
  const EXTRA = [["三段式（≥80 禁＋逆價差 ≤0 禁）", { kind: "three" }], ["只禁逆價差（基差 ≤0 不開多）", { kind: "back" }], ["對照：隨機禁單（同比例隨機日禁多，審查表 B.8）", { kind: "rand" }], ["成本 ×1.5", { costK: 1.5 }, BASE15[S.key]], ["成本 ×2", { costK: 2 }, BASE2[S.key]]];
  const o = block(`## 名額①${S.key === "A" ? "" : "（同題第二部門）"}：季度基差過熱濾網 套 ${S.name}（list19 40 幣；原本＝${S.name} 本輪重算）`, DEFN1, P, fn, NEIGH, EXTRA, { base: BASE[S.key], bname: `原本 ${S.name}`, ctl: "隨機禁單若和主版差不多＝濾網只是少開單、不是基差有資訊；只禁逆價差若單獨合格＝資訊在 backwardation 不在過熱", tail: "；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）" });
  o.audit = audit(`季度基差 ≥80 分位不開新多 套 ${S.name}（80、365 日）`, o);
  const b = BASE[S.key].ALL; L.push(`原本 ${S.name} 分基差桶：${byB(b)}；基準被禁掉的多單＝原本在「≥80 分位」桶的那些：${b.byBasis["≥80 分位（過熱）"] ? `${b.byBasis["≥80 分位（過熱）"].n} 筆／${b.byBasis["≥80 分位（過熱）"].win}%／${b.byBasis["≥80 分位（過熱）"].avgR}R` : "0 筆"}`, "");
  OUT.exp1[S.key] = o; console.log("名額①", S.key, o.res.ALL.n, elapsed());
}

// ===== 名額②：evb 狀態單邊化（原本＝evb 本輪重算）=====
const BTC_E = {}; { const bi = new Map(); BTCD.forEach(b => bi.set(dk(b.t), b.c)); for (const n of [40, 50, 60]) { const e = ema(BTCD.map(b => b.c), n), m = new Map(); BTCD.forEach((b, i) => m.set(dk(b.t), b.c > e[i])); BTC_E[n] = m; } }
function sidesOf(ev, p) { // 事件前一 UTC 日日收判狀態 → 允許的方向集合
  if (!p.state) return { up: true, dn: true };
  const d = dk(ev.t) - 1, x = BASIS.series.get(d), up50 = BTC_E[p.emaN ?? 50]?.get(d);
  if (up50 == null && !p.noEma) return { up: true, dn: true };
  const b = x ? x.b : NaN;
  const bear = (p.noEma || up50 === false) && (p.noBasis || (!isNaN(b) && b < (p.bearThr ?? 5)));
  const bull = (p.noEma || up50 === true) && (p.noBasis || (!isNaN(b) && b > (p.bullThr ?? 10)));
  if (bear && !bull) return { up: false, dn: true }; if (bull && !bear) return { up: true, dn: false }; return { up: true, dn: true };
}
const atrCache = {}; const atrN = (cn, n) => (atrCache[cn + ":" + n] ||= atr(data[cn].m, n));
function bracket(p) {
  const cns = ["BTC", "ETH"], brK = 1, tgtR = 2, hold = 16, win = 8, costK = p.costK || 1, stopSlip = p.stopSlip || 0, out = [];
  let nEv = 0, nSig = 0;
  for (const cn of cns) {
    if (!data[cn]) continue; const m = data[cn].m, idx = mIdx[cn], A = atrN(cn, 14);
    for (const ev of EV) {
      if (ev.t < t0 || ev.t > t1 - 2 * D1) continue;
      const i1 = idx.get(ev.t); if (i1 == null || i1 < 300 || i1 + 60 >= m.length) continue;
      if (cn === cns[0]) nEv++;
      const sd = sidesOf(ev, p), stTag = !sd.up ? "熊態只空" : !sd.dn ? "牛態只多" : "雙向";
      const P0 = m[i1 - 1].c, w = brK * A[i1 - 1]; if (!(w > 0)) continue;
      const up = P0 + w, dn = P0 - w; let hit = null;
      for (let j = i1; j < i1 + win; j++) { const b = m[j]; const u = sd.up && b.h >= up, d = sd.dn && b.l <= dn; if (u && d) { hit = "both"; break; } if (u) { hit = { dir: 1, j, e: Math.max(b.o, up) }; break; } if (d) { hit = { dir: -1, j, e: Math.min(b.o, dn) }; break; } }
      if (!hit || hit === "both") continue;
      if (cn === cns[0]) nSig++;
      const dir = hit.dir, iE = hit.j, e = hit.e, st = dir > 0 ? dn : up, r = Math.abs(e - st); if (!(r > 0) || r / e < 0.001) continue;
      const tgt = e + dir * tgtR * r; let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE, nb = 0; j < m.length; j++, nb++) {
        const b = m[j]; if (j > iE && settleBar(b.t)) { const f2 = frAt(cn, dk(b.t)); if (!isNaN(f2)) legF += -dir * f2 / 3 / 100 * e / r; }
        if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + M15; why = "停損"; break; }
        if (dir > 0 ? b.h >= tgt : b.l <= tgt) { ex = tgt; tx = b.t + M15; why = "停利"; break; }
        if (nb + 1 >= hold) { ex = b.c; tx = b.t + M15; why = "時間平倉"; break; }
      }
      if (ex == null) continue;
      const legP = dir * (ex - e) / r, costR = tieredCost(cn, m[iE].t) * costK * e / r;
      out.push({ cn, k: cn, t: m[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir < 0 ? "空" : "多", state: stateAt(m[iE].t), ev: ev.k, basis: stTag });
    }
  }
  return { res: seg(out, 2), raw: out, nEv, nSig };
}
{
  const BASE_EVB = bracket({}).res, BASE_EVB15 = bracket({ costK: 1.5 }).res, BASE_EVB2 = bracket({ costK: 2 }).res;
  const fn = p => bracket({ state: true, ...p });
  const P = { emaN: 50, bearThr: 5, bullThr: 10 };
  const NEIGH = [["EMA 40", { emaN: 40 }], ["EMA 60", { emaN: 60 }], ["熊態基差 <4%", { bearThr: 4 }], ["熊態基差 <6%", { bearThr: 6 }], ["牛態基差 >8%", { bullThr: 8 }], ["牛態基差 >12%", { bullThr: 12 }]];
  const EXTRA = [["只看 EMA50（不看基差；<EMA50 只空、>EMA50 只多）", { noBasis: true }], ["只看基差（不看 EMA；<5% 只空、>10% 只多）", { noEma: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_EVB15], ["成本 ×2", { costK: 2 }, BASE_EVB2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block("## 名額②：evb 狀態單邊化（觀察員1 12/11；事件型變體＋狀態濾網；BTC＋ETH；原本＝evb 事件括號單 本輪重算）", "定義（會前寫死；5 個參數：EMA 50、熊態門檻 5%、牛態門檻 10%、ATR 1 倍、停利 2R）：事件（FOMC／CPI／非農）前一 UTC 日日收判狀態——BTC 日收 < 日線 EMA50 且 季度年化基差 < 5% ＝熊態，只掛下方賣單；日收 > EMA50 且 基差 > 10% ＝牛態，只掛上方買單；其他照原 evb 雙向掛。其餘同 evb：公布前一根 15m 收盤 ±1×ATR14 掛單、8 根內未觸發取消、停損另一側（2×ATR）、停利 2R、16 根到期市價平；單邊時另一側不存在，所以「同根兩邊都碰到」只會發生在雙向。鄰近 6 組：EMA 40／60、熊態 4／6%、牛態 8／12%。另列：只看 EMA50、只看基差、成本 ×1.5／×2、停損滑價 0.3%；分事件桶、分多空、分狀態標籤寫在基準行。", P, fn, NEIGH, EXTRA, { base: BASE_EVB, bname: "原本 evb（本輪重算）", evName: "事件", sigName: "成交", ctl: "只看 EMA50 若一樣好＝基差沒加值；只看基差若一樣好＝EMA 沒加值；單邊化若筆數掉太多（樣本外 <30）＝判不了，不能上線", tail: "；合格才以新一組虛擬單並列上線（evb 不動；先推播、董事長可否決）" });
  OUT.exp2.audit = audit("evb 狀態單邊化（EMA50、熊 <5%、牛 >10%）", OUT.exp2);
  OUT.extra.evbBase = BASE_EVB;
  console.log("名額② evb 單邊化", OUT.exp2.res.ALL.n, elapsed());
}

L.push(`資料工程：fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh51 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日；季度基差 ${JSON.stringify(BASIS.probe)}、基差日數 ${BASIS.days}、合約 ${BASIS.contracts}${BASIS.days ? `、最近一日 ${(() => { const ks = [...BASIS.series.keys()]; const d = Math.max(...ks); const x = BASIS.series.get(d); return `${fmtD(d * D1)} 年化 ${x.b}%（${x.sym}、365 日分位 ${x.p365}、180 日分位 ${x.p180}）`; })()}` : ""}；過熱日比例（p365 ≥80）${(hotFrac * 100).toFixed(1)}%；${process.env.MOCK ? "" : "basis-daily.json 已存 lab/data/"}。`, "");

const g = (o, k) => o.extra[k] ? `${o.extra[k].res.ALL.avgR}R（${o.extra[k].n} 筆、樣本外 ${o.extra[k].res.OOS.n} 筆 ${o.extra[k].res.OOS.avgR}R）` : "未測";
const s1 = ["A", "B"].map(k => { const o = OUT.exp1[k], S = DEPTS.find(s => s.key === k); return `${S.name} ${nmOf(o)}／審查表 ${o.audit.res}（原本 ${o.base.ALL.n} 筆 ${o.base.ALL.win}%／${o.base.ALL.avgR}R／${o.base.ALL.dd}%；濾網後 ${o.res.ALL.n} 筆 ${o.res.ALL.win}%／${o.res.ALL.avgR}R／${o.res.ALL.dd}%、樣本內 ${o.res.IS.avgR}R／樣本外 ${o.res.OOS.n} 筆 ${o.res.OOS.avgR}R、損益兩平 ${o.be}、鄰近 ${o.overfit.pass}/${o.overfit.n}、共試 ${o.tried} 組合格 ${o.passed} 組；三段式 ${g(o, "三段式（≥80 禁＋逆價差 ≤0 禁）")}、只禁逆價差 ${g(o, "只禁逆價差（基差 ≤0 不開多）")}、隨機禁單 ${g(o, "對照：隨機禁單（同比例隨機日禁多，審查表 B.8）")}；成本 ×1.5 ${o.extra["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${o.extra["成本 ×2"]?.res.ALL.avgR}R）`; }).join("；");
const o2 = OUT.exp2;
const s2 = `名額② evb 單邊化 ${nmOf(o2)}／審查表 ${o2.audit.res}（原本 evb ${o2.base.ALL.n} 筆 ${o2.base.ALL.win}%／${o2.base.ALL.avgR}R／${o2.base.ALL.dd}%；單邊化 ${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／${o2.res.ALL.dd}%、樣本內 ${o2.res.IS.avgR}R／樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R、損益兩平 ${o2.be}、鄰近 ${o2.overfit.pass}/${o2.overfit.n}、共試 ${o2.tried} 組合格 ${o2.passed} 組；只看 EMA ${g(o2, "只看 EMA50（不看基差；<EMA50 只空、>EMA50 只多）")}、只看基差 ${g(o2, "只看基差（不看 EMA；<5% 只空、>10% 只多）")}；成本 ×1.5 ${o2.extra["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${o2.extra["成本 ×2"]?.res.ALL.avgR}R）`;
L.push(`結論：名額① 季度基差過熱濾網：${s1}；${s2}。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report51.md", L.join("\n"));
await fs.writeFile("lab/results51.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
