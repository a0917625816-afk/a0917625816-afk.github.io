// 策略實驗室 第五十二輪（12/12 會議決議；主題＝事件型變體＋長史費率結構，兩題都在 BTC／ETH／SOL 1h 場地）
// 名額①（觀察員2 12/12「事件日 OI 確認突破」雙向；4 個參數：突破 0.3%、OI +1%、確認窗 2 根、持倉 8 根）：
//   事件＝FOMC／CPI／非農（2024-05 起 84 場，含 12/09 FOMC、12/10 CPI）；事件公布所在的 1h K＝事件棒（高 evH／低 evL）；OI0＝事件棒開盤前最後一筆 5 分鐘 sum_open_interest（張數，不用美元值，避免價格推高 OI 值）。
//   事件棒之後 2 根 1h 內：收盤 ≥ evH×(1+0.3%) 且 該根收盤時 OI ≥ OI0×(1+1%) → 下一根開盤做多；收盤 ≤ evL×(1−0.3%) 且 OI 條件 → 做空（先到先做、一場一幣最多 1 筆）。
//   停損＝事件棒另一端（1R＝|進場−另一端|）；出場＝進場後第 8 根 1h 收盤平、或先停損；無停利。幣：BTC／ETH／SOL；最多 3 張；成本分級＋逐次結算費率腿。
//   鄰近 6 組：突破 0.24／0.36%、OI +0.8／+1.2%、持倉 6／10 根。另列：不看 OI（對照，審查表 B.8）、OI 反向（≤ −1%，平倉推動）、2R 停利版、只 BTC、FOMC 擴充 2022-01 起（+18 場）、成本 ×1.5／×2、停損滑價 0.3%；分事件、分多空、分 BTC 日線 EMA50 上下、分狀態、按月。原本＝波段A（run44 數字，判定用；run50 先例：大幣 1h 場地統一用波段A）；另列 evb（run39）當參考列。
// 名額②（CEO 網上研究 12/12：Memon, Anklesaria-Dalal & Mishra 2026《Extreme Perpetual Futures Funding and Subsequent Bitcoin Returns》AIJMR v4i4；原文只是事件研究、無成本；4 個參數：分位 10、窗 180 日、停損 1.5×ATR14(1h)、持有 24h）：
//   D 日（UTC）費率日合計 ≤ 過去 180 日（不含 D）費率的第 10 百分位 → D+1 第一根 1h 開盤做多 BTC；停損 −1.5×ATR14(1h，進場前一根)（1R）；出場＝先到 +2R（限價）、或持有 24 小時收盤平、或停損；同時最多 1 張（連續訊號日不重複開）；成本分級＋逐次結算費率腿（負費率＝多單收費率）。
//   鄰近 6 組：分位 8／12、窗 144／216 日、停損 1.2／1.8×ATR。另列：對照 隨機日多（同比例、同停損停利）、鏡像 ≥90 分位多、不設停利（純 24h）、持有 48h、BTC＋ETH＋SOL 三幣版、BTC<EMA50 子集、BTC>EMA50 子集、成本 ×1.5／×2、停損滑價 0.3%；按年、按月、分狀態。原本＝波段A（判定用）。
// 補測（不佔名額）：①fo-daily.json 瘦身——移除不在 list19 的 21 幣（IMX、PENDLE、TRB、RENDER、STX、TRX、JTO、ENS、BLUR、WIF、ORDI、APE、STRK、IDOL、ONE、ICNT、AIOT、DASH、CYBER、EVAA、HOT；run44 起沒再更新、現行腳本不讀）；②OI 日檔補到昨天（list19 40 幣）；③事件日小時級 OI 存 lab/data/event-oi.json（精簡，<0.2MB）以後重用；④12 月 1h 日檔補到昨天。
// 偏誤交代（審查表 B）：只用已收盤 K；OI 用 create_time 嚴格早於該根收盤時刻的最後一筆 5 分鐘快照（事件棒前＝嚴格早於事件棒開盤）；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；停利限價＝停利價或該根開盤較好者；費率腿逐次結算（跨 00／08／16 UTC 每次都算）；成本分級（依前一日 30 日均成交額）；另列 ×1.5／×2 與停損滑價；美東冬令／夏令照 nthSunday 換算；樣本內 65%／樣本外 35%（名額① 以 2024-05 起切、名額② 以 1h 資料 2020-05 起切），參數只在樣本內定、樣本外只看不調；幣池固定 BTC／ETH／SOL（都還在，無下架問題）；三幣同一場事件同方向不是獨立樣本，有效樣本≈事件數，報告另列「場次數」；各試組數寫在報告。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

let SPLIT = 0.65, MONTHS_H1 = +(process.env.MONTHS_H1 || process.env.MONTHS || 84);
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
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 6 || isNaN(+x[0])) continue; out.push({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], q: +x[7] || 0 }); } return out; };
async function binanceK(base, iv, months) {
  const sym = base + "USDT", out = [], now = new Date();
  for (let k = months; k >= 1; k--) {
    const ym = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
    let csv = null; try { csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k-${sym}-${iv}.zip`); } catch (e) { console.log("K 失敗", sym, iv, ym, e.message); }
    if (csv) out.push(...parseK(csv));
  }
  return out;
}
async function binanceDailyK(base, iv, d0, d1) {
  const sym = base + "USDT", out = [];
  for (let d = d0; d <= d1; d++) { const ds = fmtD(d * D1); let csv = null; try { csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/klines/${sym}/${iv}/${sym}-${iv}-${ds}.zip`, `/tmp/kd-${sym}-${ds}.zip`); } catch { } if (csv) out.push(...parseK(csv)); }
  return out;
}
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q || 0; } } return out; }
function mock(base, dt, months) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13 + dt % 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = Math.floor(months * 30 * D1 / dt), out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; for (let i = 0; i < n; i++) { const sg = 0.004 * Math.sqrt(dt / M15), o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 900 + s % 7) * sg * 0.15); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v: 1e7 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)), q: 1e9 }); p = c; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ===== 1 小時K：BTC／ETH／SOL 84 個月 ＋ 12 月日檔 =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const today = dk(Date.now()), monthStart = dk(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
const H = {}, DEC = {};
for (const cn of ["BTC", "ETH", "SOL"]) {
  try {
    const k = process.env.MOCK ? mock(cn, H1, MONTHS_H1) : await binanceK(cn, "1h", MONTHS_H1);
    if (!process.env.MOCK && k.length) { const last = k.at(-1).t, d0 = Math.max(dk(last) + 1, monthStart); if (d0 < today) { const add = await binanceDailyK(cn, "1h", d0, today - 1); DEC[cn] = add.length; k.push(...add.filter(b => b.t > last)); } }
    if (k.length > 5000) H[cn] = { k, d: agg(k, D1) };
    console.log("1h", cn, k.length, k.length ? fmtD(k[0].t) : "-", "12 月日檔", DEC[cn] || 0, elapsed());
  } catch (e) { console.log("1h 失敗", cn, e.message); }
}
const HC = Object.keys(H);
if (!HC.length) throw new Error("沒有 1h 資料");

// ===== 事件表 =====
function nthSunday(y, mo, n) { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); }
function etToUtc(dateStr, hm) { const [y, mo, d] = dateStr.split("-").map(Number); const [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const dstStart = nthSunday(y, 2, 2) + 2 * H1, dstEnd = nthSunday(y, 10, 1) + 2 * H1; const off = (local >= dstStart && local < dstEnd) ? 4 : 5; return local + off * H1; }
const EVENTS_LIST = [["2024-05-01","14:00","FOMC"],["2024-05-03","08:30","NFP"],["2024-05-15","08:30","CPI"],["2024-06-07","08:30","NFP"],["2024-06-12","08:30","CPI"],["2024-06-12","14:00","FOMC"],["2024-07-05","08:30","NFP"],["2024-07-11","08:30","CPI"],["2024-07-31","14:00","FOMC"],["2024-08-02","08:30","NFP"],["2024-08-14","08:30","CPI"],["2024-09-06","08:30","NFP"],["2024-09-11","08:30","CPI"],["2024-09-18","14:00","FOMC"],["2024-10-04","08:30","NFP"],["2024-10-10","08:30","CPI"],["2024-11-01","08:30","NFP"],["2024-11-07","14:00","FOMC"],["2024-11-13","08:30","CPI"],["2024-12-06","08:30","NFP"],["2024-12-11","08:30","CPI"],["2024-12-18","14:00","FOMC"],["2025-01-10","08:30","NFP"],["2025-01-15","08:30","CPI"],["2025-01-29","14:00","FOMC"],["2025-02-07","08:30","NFP"],["2025-02-12","08:30","CPI"],["2025-03-07","08:30","NFP"],["2025-03-12","08:30","CPI"],["2025-03-19","14:00","FOMC"],["2025-04-04","08:30","NFP"],["2025-04-10","08:30","CPI"],["2025-05-02","08:30","NFP"],["2025-05-07","14:00","FOMC"],["2025-05-13","08:30","CPI"],["2025-06-06","08:30","NFP"],["2025-06-11","08:30","CPI"],["2025-06-18","14:00","FOMC"],["2025-07-03","08:30","NFP"],["2025-07-15","08:30","CPI"],["2025-07-30","14:00","FOMC"],["2025-08-01","08:30","NFP"],["2025-08-12","08:30","CPI"],["2025-09-05","08:30","NFP"],["2025-09-11","08:30","CPI"],["2025-09-17","14:00","FOMC"],["2025-10-24","08:30","CPI"],["2025-10-29","14:00","FOMC"],["2025-11-20","08:30","NFP"],["2025-12-10","14:00","FOMC"],["2025-12-16","08:30","NFP"],["2025-12-18","08:30","CPI"],["2026-01-09","08:30","NFP"],["2026-01-13","08:30","CPI"],["2026-01-28","14:00","FOMC"],["2026-02-11","08:30","NFP"],["2026-02-13","08:30","CPI"],["2026-03-06","08:30","NFP"],["2026-03-11","08:30","CPI"],["2026-03-18","14:00","FOMC"],["2026-04-03","08:30","NFP"],["2026-04-10","08:30","CPI"],["2026-04-29","14:00","FOMC"],["2026-05-08","08:30","NFP"],["2026-05-12","08:30","CPI"],["2026-06-05","08:30","NFP"],["2026-06-10","08:30","CPI"],["2026-06-17","14:00","FOMC"],["2026-07-02","08:30","NFP"],["2026-07-14","08:30","CPI"],["2026-07-29","14:00","FOMC"],["2026-08-07","08:30","NFP"],["2026-08-12","08:30","CPI"],["2026-09-04","08:30","NFP"],["2026-09-11","08:30","CPI"],["2026-09-16","14:00","FOMC"],["2026-10-02","08:30","NFP"],["2026-10-14","08:30","CPI"],["2026-10-28","14:00","FOMC"],["2026-11-06","08:30","NFP"],["2026-11-10","08:30","CPI"],["2026-12-04","08:30","NFP"],["2026-12-09","14:00","FOMC"],["2026-12-10","08:30","CPI"]];
// FOMC 擴充（2022-01～2024-04，另列用；美東 14:00）
const FOMC_EXT = ["2022-01-26","2022-03-16","2022-05-04","2022-06-15","2022-07-27","2022-09-21","2022-11-02","2022-12-14","2023-02-01","2023-03-22","2023-05-03","2023-06-14","2023-07-26","2023-09-20","2023-11-01","2023-12-13","2024-01-31","2024-03-20"];
let EV = EVENTS_LIST.map(([d, t, k]) => ({ t: etToUtc(d, t), k })).sort((a, b) => a.t - b.t);
let EV_ALL = [...EV, ...FOMC_EXT.map(d => ({ t: etToUtc(d, "14:00"), k: "FOMC" }))].sort((a, b) => a.t - b.t);
if (process.env.MOCK) { // 假事件：資料範圍內每 10 天一場
  const k0 = H.BTC.k[0].t, k1 = H.BTC.k.at(-1).t; EV = []; const ks = ["FOMC", "CPI", "NFP"]; let i = 0; for (let t = k0 + 150 * D1; t < k1 - 2 * D1; t += 10 * D1) EV.push({ t: Math.floor(t / H1) * H1 + 13 * H1 + 30 * 60000, k: ks[i++ % 3] }); EV_ALL = EV;
}

// ===== 費率：逐次結算月檔（BTC／ETH／SOL）→ SETTLE；日合計補進 fo-daily =====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { created: new Date().toISOString(), coins: {} }; }
// 補測①：瘦身——移除不在 list19 的幣
{ const rm = Object.keys(FO.coins).filter(c => !CL.list19.includes(c)); for (const c of rm) delete FO.coins[c]; FO.slim52 = { removed: rm, at: new Date().toISOString() }; console.log("瘦身移除", rm.length, "幣：", rm.join(",")); }
const SETTLE = {};
async function loadSettle(cn, months) {
  const sym = cn + "USDT", now = new Date(), out = [];
  for (let k = months; k >= 0; k--) { const ym = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/fundingRate/${sym}/${sym}-fundingRate-${ym}.zip`, `/tmp/fr-${sym}.zip`); if (!csv) continue; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; out.push({ t: +x[0], r: (+x[2]) * 100 }); } } catch (e) { console.log("費率失敗", sym, ym, e.message); } }
  out.sort((a, b) => a.t - b.t); return out;
}
if (process.env.MOCK) { for (const cn of HC) { let s = 5 + cn.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; SETTLE[cn] = []; const f = (FO.coins[cn] ||= { fr: {}, oi: {} }); for (const b of H[cn].k) if (b.t % (8 * H1) === 0) { const v = +((r() - 0.5) * 0.04).toFixed(4); SETTLE[cn].push({ t: b.t, r: v }); const d = dk(b.t); f.fr[d] = +((f.fr[d] || 0) + v).toFixed(5); } } }
else for (const cn of HC) { SETTLE[cn] = await loadSettle(cn, MONTHS_H1); const f = (FO.coins[cn] ||= { fr: {}, oi: {} }).fr; const agg2 = {}; for (const s of SETTLE[cn]) { const d = dk(s.t); agg2[d] = +((agg2[d] || 0) + s.r).toFixed(5); } for (const d in agg2) if (f[d] == null) f[d] = agg2[d]; console.log("逐次結算", cn, SETTLE[cn].length, elapsed()); }
const lastSettle = (cn, t) => { const a = SETTLE[cn] || []; let lo = 0, hi = a.length - 1, ans = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m].t <= t) { ans = a[m]; lo = m + 1; } else hi = m - 1; } return ans ? ans.r : NaN; };
// 補測②：OI 日檔補到昨天（list19 40 幣）
async function refreshFO() {
  if (process.env.MOCK) return;
  const jobs2 = []; for (const cn of CL.list19) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; const have = Object.keys(f.oi).map(Number); const mx = have.length ? Math.max(...have) : today - 30; for (let d = Math.max(mx + 1, today - 20); d < today; d++) jobs2.push([cn, d]); }
  let i2 = 0, okO = 0, missO = 0; const budget = Date.now() + 4 * 60000;
  const w2 = async () => { while (i2 < jobs2.length && Date.now() < budget) { const [cn, d] = jobs2[i2++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/oi-${sym}-${ds}.zip`); if (!csv) { missO++; continue; } let last = NaN, mx = 0, lastT = ""; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 4 || x[0] === "create_time") continue; const v = +x[3]; if (!(v > 0)) continue; if (x[0] >= lastT) { lastT = x[0]; last = v; } mx = Math.max(mx, v); } if (last > 0) { FO.coins[cn].oi[d] = [Math.round(last), Math.round(mx)]; okO++; } } catch { missO++; } } };
  await Promise.all(Array.from({ length: 12 }, w2));
  FO.refresh52 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO };
  console.log("OI 補檔", FO.refresh52, elapsed());
}
await refreshFO();
FO.updated = new Date().toISOString();
{ const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (!process.env.MOCK && s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr;
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };

// ===== 補測③：事件日小時級 OI（metrics 5 分鐘檔 → 每小時「嚴格早於整點」的最後一筆 sum_open_interest 張數）=====
let EVOI; try { EVOI = JSON.parse(await fs.readFile("lab/data/event-oi.json", "utf8")); } catch { EVOI = { created: new Date().toISOString(), note: "coins[cn][YYYY-MM-DD]＝該 UTC 日 24 個整點的 OI（張數）：第 h 個＝create_time 嚴格早於 (h+1):00 的最後一筆 5 分鐘 sum_open_interest；事件棒前 OI＝事件棒開盤那個整點的前一個；缺值為 null", coins: {} }; }
EVOI.coins ||= {};
async function loadEventOI() {
  const jobs = []; for (const cn of HC) { const c = EVOI.coins[cn] ||= {}; const days = new Set(EV_ALL.map(ev => fmtD(Math.floor(ev.t / H1) * H1))); for (const ds of days) if (!c[ds]) jobs.push([cn, ds]); }
  let i = 0, ok = 0, miss = 0; const budget = Date.now() + 5 * 60000;
  const w = async () => { while (i < jobs.length && Date.now() < budget) { const [cn, ds] = jobs[i++]; const sym = cn + "USDT"; try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/eo-${sym}-${ds}.zip`); if (!csv) { miss++; EVOI.coins[cn][ds] = null; continue; } const arr = new Array(24).fill(null); const recs = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 4 || x[0] === "create_time") continue; const v = +x[2]; if (!(v > 0)) continue; const hh = +x[0].slice(11, 13), mm = +x[0].slice(14, 16), ss = +x[0].slice(17, 19); recs.push([hh * 3600 + mm * 60 + ss, v]); } recs.sort((a, b) => a[0] - b[0]); let last = null, ri = 0; for (let h = 0; h < 24; h++) { const lim = (h + 1) * 3600; while (ri < recs.length && recs[ri][0] < lim) { last = recs[ri][1]; ri++; } arr[h] = last; } EVOI.coins[cn][ds] = arr; ok++; } catch { miss++; } } };
  if (process.env.MOCK) { for (const cn of HC) for (const ev of EV_ALL) { const ds = fmtD(Math.floor(ev.t / H1) * H1); const r = prng(cn.length * 7 + dk(ev.t)); let v = 1e5; EVOI.coins[cn][ds] = Array.from({ length: 24 }, () => { v *= 1 + (r() - 0.5) * 0.06; return Math.round(v); }); } ok = jobs.length; i = jobs.length; }
  else await Promise.all(Array.from({ length: 12 }, w));
  EVOI.probe52 = { planned: jobs.length, ok, miss, left: jobs.length - i }; EVOI.updated = new Date().toISOString();
  console.log("事件日 OI", EVOI.probe52, elapsed());
  if (!process.env.MOCK) { const s = JSON.stringify(EVOI); console.log("event-oi.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (s.length < 2e6) await fs.writeFile("lab/data/event-oi.json", s); }
}
await loadEventOI();
// OI 於某整點 t（毫秒、整點）之前（嚴格）的最後一筆：取該日 arr[h-1]（h＝0 時取前一日 arr[23]）
const oiBefore = (cn, t) => { const d = new Date(t); const h = d.getUTCHours(); if (h === 0) { const ds = fmtD(t - D1); const a = EVOI.coins[cn]?.[ds]; return a && a[23] != null ? a[23] : NaN; } const a = EVOI.coins[cn]?.[fmtD(t)]; return a && a[h - 1] != null ? a[h - 1] : NaN; };

// ===== 指標、成本（分級：依前一日 30 日均成交額）=====
const mkLIQ = (bars) => { const m = new Map(); let s = 0; const q = bars.map(b => b.q || b.c * b.v); for (let i = 0; i < bars.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(bars[i].t), s / 30); } return m; };
const LIQH = {}; for (const cn of HC) LIQH[cn] = mkLIQ(H[cn].d);
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const tieredCost = (cn, t) => tierOf(LIQH[cn].get(dk(t) - 1));
const hIdx = {}; for (const cn of HC) { const m = new Map(); H[cn].k.forEach((b, i) => m.set(b.t, i)); hIdx[cn] = m; }
const A1H = {}; for (const cn of HC) A1H[cn] = atr(H[cn].k, 14);
function stateMapOf(bD) { const bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14), sm = new Map(), em = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; sm.set(dk(b.t), s); em.set(dk(b.t), b.c > bE[i]); }); return { sm, em }; }
const { sm: stateH, em: btcAbove } = stateMapOf(H.BTC.d);
const stateAt = t => stateH.get(dk(t) - 1) || "未知";
const regimeAt = t => { const v = btcAbove.get(dk(t) - 1); return v == null ? "EMA50 未知" : v ? ">EMA50" : "<EMA50"; };
const settle8 = t => t % (8 * H1) === 0;

// ===== 組合統計、判定、報告工具（run50 同版＋分事件／分桶）=====
function portfolioK(ts0, from, to, maxOpen = 3) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0, lf = 0, lp = 0; const byState = {}, byWhy = {}, bySide = {}, byCoin = {}, byMonth = {}, byYear = {}, byEv = {}, byBk = {}; const evSet = new Set();
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); const key = x.k || x.cn; if (open.length >= maxOpen || open.some(o => (o.k || o.cn) === key)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; lf += x.legF || 0; lp += x.legP || 0; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(bySide, x.side || "多", x.R); acc(byCoin, x.cn, x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); acc(byYear, new Date(x.t).toISOString().slice(0, 4), x.R); if (x.ev) acc(byEv, x.ev, x.R); if (x.bk) acc(byBk, x.bk, x.R); if (x.evT) evSet.add(x.evT); }
  settle(Infinity); const Y = ((to === Infinity ? Date.now() : to) - from) / (365 * D1);
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3) }; return o; };
  return { n, nEvents: evSet.size, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), legF: n ? +(lf / n).toFixed(3) : 0, legP: n ? +(lp / n).toFixed(3) : 0, cagr: eq > 0 ? +((Math.pow(eq, 1 / Y) - 1) * 100).toFixed(1) : -100, dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), bySide: fin(bySide), byCoin: fin(byCoin), byMonth: fin(byMonth), byYear: fin(byYear), byEv: fin(byEv), byBk: fin(byBk) };
}
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const row = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n} |`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const fmtB = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const bySt = p => fmtB(p.byState), bySd = p => fmtB(p.bySide), byE = p => fmtB(p.byEv), byBk = p => fmtB(p.byBk);
const byW = p => Object.entries(p.byWhy).map(([k, v]) => `${k} ${v.n} 筆（${v.avgR}R）`).join("、") || "無";
const byC = p => Object.entries(p.byCoin).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${k} ${v.n} 筆／${v.avgR}R`).join("；") || "無";
const byY = p => Object.entries(p.byYear).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR > 0 ? "+" : ""}${v.avgR}R`).join("；") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const legs = tr => tr.length ? `價格腿 ${(tr.reduce((a, x) => a + (x.legP || 0), 0) / tr.length).toFixed(3)}R、費率腿 ${(tr.reduce((a, x) => a + (x.legF || 0), 0) / tr.length).toFixed(3)}R／筆` : "—";
const listTrades = r => r.raw.length ? r.raw.slice(0, 60).map(x => `${x.cn} ${fmtD(x.t)} ${x.side} ${x.R > 0 ? "+" : ""}${x.R.toFixed(2)}R（${x.why}）`).join("、") : "無";
// 原本＝波段A（run44 數字，判定用門檻；run50 先例）
const BASE_A = { IS: { n: 149, win: 20.8, avgR: 0.162, dd: 20.2 }, OOS: { n: 82, win: 25.6, avgR: 0.729, dd: 16.4 }, ALL: { n: 231, win: 22.5, avgR: 0.364, dd: 23.2 } };
const BASE_A15 = { IS: { n: 149, win: 20.8, avgR: 0.126, dd: 21.6 }, OOS: { n: 82, win: 25.6, avgR: 0.682, dd: 17 }, ALL: { n: 231, win: 22.5, avgR: 0.323, dd: 24.3 } };
const BASE_A2 = { IS: { n: 149, win: 20.8, avgR: 0.089, dd: 23 }, OOS: { n: 82, win: 24.4, avgR: 0.635, dd: 17.6 }, ALL: { n: 231, win: 22.1, avgR: 0.283, dd: 25.4 } };
const BASE_EVB = { IS: { n: 65, win: 66.2, avgR: 0.766, dd: 4.5 }, OOS: { n: 36, win: 58.3, avgR: 0.569, dd: 7.5 }, ALL: { n: 101, win: 63.4, avgR: 0.696, dd: 7.5 } }; // run39 合計版，參考列

const OUT = { created: new Date().toISOString(), h1: Object.fromEntries(HC.map(c => [c, H[c].k.length])), dec: DEC, events: EV.length, eventsExt: EV_ALL.length, evoi: EVOI.probe52, slim: FO.slim52, exp1: {}, exp2: {}, extra: {} };
const L = ["# 策略實驗室 第五十二輪：事件日 OI 確認突破 雙向（名額①）＋ 極端負費率後 24h 做多（名額②）＋ 補測（fo-daily 瘦身、OI 補檔、事件日小時級 OI 存檔、12 月 1h 日檔）", "",
  `產生時間：${OUT.created}；1 小時K ${HC.map(c => `${c} ${H[c].k.length} 根（${fmtD(H[c].k[0].t)} 起）`).join("、")}＋12 月日檔 ${JSON.stringify(DEC)}；事件 FOMC／CPI／非農 ${EV.length} 場（2024-05 起，含 12/09 FOMC、12/10 CPI）、FOMC 擴充後 ${EV_ALL.length} 場（2022-01 起）；事件日 OI 探測 ${JSON.stringify(EVOI.probe52)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，依前一日 30 日均成交額）＋逐次結算費率腿；每筆風險 1%；原本＝波段A（run44 數字，判定用門檻；run50 先例：大幣 1h 場地統一用波段A）；費率日數 ${HC.map(cn => `${cn} ${Object.keys(FR(cn)).length}`).join("、")}；fo-daily 瘦身移除 ${FO.slim52.removed.length} 幣`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：只用已收盤 K；OI 用 create_time 嚴格早於該整點的最後一筆 5 分鐘快照、張數不用美元值；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；停利限價＝停利價或該根開盤較好者；費率腿逐次結算；成本分級；另列 ×1.5／×2 與停損滑價 0.3%；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；幣池固定 BTC／ETH／SOL；三幣同一場事件不是獨立樣本，表內另列「場次數」；各試組數寫在下面。", ""];
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base || BASE_A, bname = opt.bname || "原本 波段A（判定用）";
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}${v.ALL.nEvents ? `、場次 ${v.ALL.nEvents}（樣本內 ${v.IS.nEvents}／樣本外 ${v.OOS.nEvents}）` : ""}）、合計 ${v.ALL.sumR}R；${legs(r.raw)}；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}${Object.keys(v.ALL.byEv).length ? `；分事件：${byE(v.ALL)}` : ""}${Object.keys(v.ALL.byBk).length ? `；分桶：${byBk(v.ALL)}` : ""}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "", ...HDR, row(bname, base), ...(opt.ref ? [row(opt.refName, opt.ref)] : []), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL), month: monthly(vv.ALL), nEv: rr.nEv }; nAll++; if (nj.pass) npAll++; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}；多空 ${bySd(vv.ALL)}；狀態 ${bySt(vv.ALL)}${Object.keys(vv.ALL.byEv).length ? `；分事件 ${byE(vv.ALL)}` : ""}${Object.keys(vv.ALL.byBk).length ? `；分桶 ${byBk(vv.ALL)}` : ""}；按年 ${byY(vv.ALL)}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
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

// ===== 資料切分 =====
const hT0 = Math.min(...HC.map(c => H[c].k[0].t)) + 120 * D1, hT1 = Math.max(...HC.map(c => H[c].k.at(-1).t)), hCut = hT0 + SPLIT * (hT1 - hT0);
const segOf = (from, to) => { const cut = from + SPLIT * (to - from); return (tr, mo = 3) => ({ IS: portfolioK(tr, from, cut, mo), OOS: portfolioK(tr, cut, Infinity, mo), ALL: portfolioK(tr, from, Infinity, mo), cut }); };
const evT0 = Math.max(hT0, EV[0].t - D1), evT1 = hT1; const segEV = segOf(evT0, evT1);
const evxT0 = Math.max(hT0, EV_ALL[0].t - D1); const segEVX = segOf(evxT0, evT1);
const segH = segOf(hT0, hT1);

// ===== 名額①：事件日 OI 確認突破 雙向 =====
function evBreak(p) {
  const brk = p.brk ?? 0.003, oiThr = p.oiThr ?? 0.01, win = p.win ?? 2, hold = p.hold ?? 8, costK = p.costK || 1, stopSlip = p.stopSlip || 0, tpR = p.tpR || 0, cns = p.cns || HC, EVS = p.ext ? EV_ALL : EV, out = []; let nEv = 0, nSig = 0, noOI = 0;
  for (const cn of cns) {
    if (!H[cn]) continue; const k = H[cn].k, idx = hIdx[cn];
    for (const ev of EVS) {
      const tb = Math.floor(ev.t / H1) * H1, i0 = idx.get(tb); if (i0 == null || i0 < 300 || i0 + win + hold + 2 >= k.length) continue;
      const oi0 = oiBefore(cn, tb); if (!p.noOI && !(oi0 > 0)) { noOI++; continue; }
      nEv++;
      const evH = k[i0].h, evL = k[i0].l; let dir = 0, j = 0, chg = NaN;
      for (j = 1; j <= win; j++) { const b = k[i0 + j]; const oiJ = oiBefore(cn, b.t + H1); chg = oi0 > 0 && oiJ > 0 ? oiJ / oi0 - 1 : NaN; const okOI = p.noOI ? true : p.oiRev ? chg <= -oiThr : chg >= oiThr; if (b.c >= evH * (1 + brk) && okOI) { dir = 1; break; } if (b.c <= evL * (1 - brk) && okOI) { dir = -1; break; } }
      if (!dir) continue;
      const iE = i0 + j + 1, e = k[iE].o, st = dir > 0 ? evL : evH, rr = Math.abs(e - st); if (!(rr > 0) || rr / e < 0.001 || (dir > 0 ? e <= st : e >= st)) continue;
      nSig++;
      const tgt = tpR ? e + dir * tpR * rr : null; let ex = null, tx = null, why = "", legF = 0;
      for (let q = iE, nb = 0; q < k.length; q++, nb++) {
        const b = k[q]; if (q > iE && settle8(b.t)) { const f2 = lastSettle(cn, b.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (dir > 0 ? b.l <= st : b.h >= st) { ex = q === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + H1; why = "停損"; break; }
        if (tgt != null && (dir > 0 ? b.h >= tgt : b.l <= tgt)) { ex = q === iE ? tgt : (dir > 0 ? Math.max(b.o, tgt) : Math.min(b.o, tgt)); tx = b.t + H1; why = `停利 ${tpR}R`; break; }
        if (nb + 1 >= hold) { ex = b.c; tx = b.t + H1; why = `時間 ${hold} 根`; break; }
      }
      if (ex == null) continue;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, k[iE].t) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t), ev: ev.k, evT: ev.t, bk: (dir > 0 ? "多" : "空") + regimeAt(k[iE].t), oiChg: +(chg * 100).toFixed(2) });
    }
  }
  const sg = p.ext ? segEVX : segEV; return { res: sg(out, 3), raw: out, nEv, nSig, noOI };
}
{
  const fn = p => evBreak(p);
  const NEIGH = [["突破 0.24%", { brk: 0.0024 }], ["突破 0.36%", { brk: 0.0036 }], ["OI +0.8%", { oiThr: 0.008 }], ["OI +1.2%", { oiThr: 0.012 }], ["持倉 6 根", { hold: 6 }], ["持倉 10 根", { hold: 10 }]];
  const EXTRA = [["對照：不看 OI（只看突破，審查表 B.8）", { noOI: true }], ["對照：OI 反向（≤ −1%，平倉推動的突破）", { oiRev: true }], ["2R 停利版", { tpR: 2 }], ["只 BTC", { cns: ["BTC"] }], ["FOMC 擴充 2022-01 起（+18 場、重切樣本）", { ext: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：事件日 OI 確認突破 雙向（觀察員2 12/12；BTC／ETH／SOL 1h 場地；原本＝波段A 判定用、evb 參考）", "定義（會前寫死；4 個參數：突破 0.3%、OI +1%、確認窗 2 根、持倉 8 根）：FOMC／CPI／非農公布所在的 1h K＝事件棒；OI0＝事件棒開盤前最後一筆 5 分鐘 OI（張數）。事件棒之後 2 根 1h 內，收盤 ≥ 事件棒高 ×(1+0.3%) 且 該根收盤時 OI ≥ OI0×(1+1%) → 下一根開盤做多；收盤 ≤ 事件棒低 ×(1−0.3%) 且 OI 條件 → 做空；一場一幣最多 1 筆。停損＝事件棒另一端（1R）；出場＝進場後第 8 根 1h 收盤平、或先停損；無停利；最多 3 張；成本分級＋逐次結算費率腿。鄰近 6 組：突破 0.24／0.36%、OI +0.8／+1.2%、持倉 6／10 根。另列：不看 OI、OI 反向、2R 停利、只 BTC、FOMC 擴充 2022 起、成本 ×1.5／×2、滑價；分事件、分多空、分 BTC EMA50 上下（分桶）、分狀態、按月、場次數。依據：觀察員2 12/12（12/11 OI +9% 後回吐、事件棒後 OI 增＝新倉推動）；run51 反證熊態事件日空單 −0.70R，本題空腿 <EMA50 桶若又負＝第三次驗證。", {}, fn, NEIGH, EXTRA, { ref: BASE_EVB, refName: "參考 evb（run39 合計版）", evName: "有 OI 的事件×幣", sigName: "成交", ctl: "不看 OI 若和基準差不多＝OI 沒加值；OI 反向若一樣好＝OI 方向沒資訊；只 BTC 看三幣是不是同一筆；FOMC 擴充看樣本數；分桶「空<EMA50」若負＝熊市事件日空單第三次被軋", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp1.audit = audit("事件日 OI 確認突破（0.3%、+1%、2 根、8 根；BTC／ETH／SOL）", OUT.exp1);
  const r0 = fn({}); L.push(`名額① 逐筆（前 60）：${listTrades(r0)}；缺 OI 跳過 ${r0.noOI} 場×幣；基準 OI 變化中位數 ${(() => { const a = r0.raw.map(x => x.oiChg).filter(x => !isNaN(x)).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] + "%" : "—"; })()}`, "");
  console.log("名額① 完成", OUT.exp1.res.ALL.n, elapsed());
}

// ===== 名額②：極端負費率後 24h 做多（BTC；CEO 網上研究 12/12）=====
const frPctCache = {};
function frPct(cn, day, win = 180) { const key = cn + ":" + day + ":" + win; if (frPctCache[key]) return frPctCache[key]; const v = frAt(cn, day); if (isNaN(v)) return frPctCache[key] = { pct: NaN }; const a = []; for (let d = day - win; d < day; d++) { const x = frAt(cn, d); if (!isNaN(x)) a.push(x); } if (a.length < win * 2 / 3) return frPctCache[key] = { pct: NaN }; let below = 0; for (const x of a) if (x < v) below++; return frPctCache[key] = { pct: below / a.length * 100 }; }
function frLong(p) {
  const q = p.q ?? 10, win = p.win ?? 180, stopK = p.stopK ?? 1.5, holdH = p.holdH ?? 24, tpR = p.noTP ? 0 : (p.tpR ?? 2), costK = p.costK || 1, stopSlip = p.stopSlip || 0, cns = p.cns || ["BTC"], dir = 1, out = []; let nSig = 0, nEnt = 0;
  for (const cn of cns) {
    if (!H[cn]) continue; const d = H[cn].d, k = H[cn].k, A = A1H[cn]; let busy = 0; const rnd = prng(cn.length * 31 + 52);
    // 隨機對照抽中率＝基準訊號日比例（同比例）
    let pRand = p.pRand; if (p.random && pRand == null) { let n = 0, s = 0; for (let i = 200; i < d.length - 2; i++) { const day = dk(d[i].t); if ((day + 1) * D1 < hT0) continue; const x = frPct(cn, day, win); if (isNaN(x.pct)) continue; n++; if (x.pct <= q) s++; } pRand = n ? s / n : 0.1; }
    for (let i = 200; i < d.length - 2; i++) {
      const day = dk(d[i].t); if ((day + 1) * D1 < hT0) continue;
      const x = frPct(cn, day, win); if (isNaN(x.pct)) continue;
      const sig = p.random ? rnd() < pRand : p.mirror ? x.pct >= 100 - q : x.pct <= q; if (!sig) continue;
      if (p.bearOnly && btcAbove.get(day) !== false) continue; if (p.bullOnly && btcAbove.get(day) !== true) continue;
      nSig++;
      const iE = hIdx[cn].get((day + 1) * D1); if (iE == null || iE < 20 || iE >= k.length - 2 || k[iE].t < busy) continue;
      const e = k[iE].o, rr = stopK * A[iE - 1]; if (!(rr > 0) || rr / e < 0.001) continue;
      const st = e - rr, tp = tpR ? e + tpR * rr : null, tEnd = k[iE].t + holdH * H1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) {
        const bar = k[j]; if (j > iE && settle8(bar.t)) { const f2 = lastSettle(cn, bar.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (bar.l <= st) { ex = j === iE ? st : Math.min(bar.o, st); ex *= 1 - stopSlip; tx = bar.t + H1; why = "停損"; break; }
        if (tp != null && bar.h >= tp) { ex = j === iE ? tp : Math.max(bar.o, tp); tx = bar.t + H1; why = `停利 ${tpR}R`; break; }
        if (bar.t + H1 >= tEnd) { ex = bar.c; tx = bar.t + H1; why = `時間 ${holdH}h`; break; }
      }
      if (ex == null) continue; busy = tx;
      const legP = (ex - e) / rr, costR = tieredCost(cn, k[iE].t) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: "多", state: stateAt(k[iE].t), bk: "多" + regimeAt(k[iE].t), day });
    }
  }
  return { res: segH(out, 3), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const fn = p => frLong(p);
  const NEIGH = [["分位 8", { q: 8 }], ["分位 12", { q: 12 }], ["窗 144 日", { win: 144 }], ["窗 216 日", { win: 216 }], ["停損 1.2×ATR", { stopK: 1.2 }], ["停損 1.8×ATR", { stopK: 1.8 }]];
  const EXTRA = [["對照：隨機日 多（同比例、同停損停利，審查表 B.8）", { random: true }], ["鏡像：≥90 分位（極端正費率）後做多", { mirror: true }], ["不設停利（純 24h）", { noTP: true }], ["持有 48h", { holdH: 48 }], ["BTC＋ETH＋SOL 三幣版", { cns: HC }], ["子集：BTC<EMA50（空頭期）", { bearOnly: true }], ["子集：BTC>EMA50（多頭期）", { bullOnly: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block("## 名額②：極端負費率後 24h 做多 BTC（CEO 網上研究 12/12：Memon 等 2026 AIJMR；BTC 1h 場地 2020 起；原本＝波段A 判定用）", "定義（會前寫死；4 個參數：分位 10、窗 180 日、停損 1.5×ATR14(1h)、持有 24h）：D 日（UTC）費率日合計 ≤ 過去 180 日（不含 D、至少 120 個有效日）的第 10 百分位 → D+1 第一根 1h 開盤做多；停損 −1.5×ATR14(1h，進場前一根)（1R）；出場＝先到 +2R（限價）、或持有 24 小時收盤平、或停損；同時最多 1 張（連續訊號日不重複開）；成本分級＋逐次結算費率腿（負費率＝多單收費率）。鄰近 6 組：分位 8／12、窗 144／216 日、停損 1.2／1.8×ATR。另列：隨機日對照（同比例）、鏡像 ≥90 分位多、純 24h、持 48h、三幣版、BTC<EMA50／>EMA50 子集、成本 ×1.5／×2、滑價；按年、按月、分狀態。依據：原文（8h 費率 2019-09～2026-08、180 日分位、≤10% 為極端負）24h 平均 +0.506%、中位 +0.219%、勝率 55.1%，無成本、無交易模擬、期刊等級低；本題用日合計費率（fo-daily，BTC 2020-01 起）照做並扣成本。", {}, fn, NEIGH, EXTRA, { evName: "訊號日", sigName: "成交", ctl: "隨機日多若差不多＝只是多頭 β；鏡像 ≥90 分位若一樣好＝費率分位沒資訊、只是波動；BTC<EMA50 子集單獨正才對現況有用；純 24h 版對照 2R 停利是不是靠少數大漲日", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp2.audit = audit("極端負費率後 24h 做多 BTC（分位 10、180 日、1.5×ATR、24h、2R）", OUT.exp2);
  L.push(`名額② 逐筆（前 60）：${listTrades(fn({}))}`, "");
  console.log("名額② 完成", OUT.exp2.res.ALL.n, elapsed());
}

L.push(`資料工程：fo-daily.json 瘦身移除 ${FO.slim52.removed.length} 幣（${FO.slim52.removed.join("、")}）、OI 補檔 ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh52 || {})}；事件日 OI ${JSON.stringify(EVOI.probe52)}（已存 lab/data/event-oi.json）；12 月 1h 日檔 ${JSON.stringify(DEC)}；費率逐次結算 ${HC.map(cn => `${cn} ${(SETTLE[cn] || []).length} 筆`).join("、")}。`, "");

const o1 = OUT.exp1, o2 = OUT.exp2;
const g = (o, k) => o.extra[k] ? `${o.extra[k].res.ALL.avgR}R（${o.extra[k].n} 筆、樣本外 ${o.extra[k].res.OOS.n} 筆 ${o.extra[k].res.OOS.avgR}R）` : "未測";
const s1 = `名額① 事件日 OI 確認突破 ${nmOf(o1)}／審查表 ${o1.audit.res}（${o1.res.ALL.n} 筆、場次 ${o1.res.ALL.nEvents}；${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R／樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；多空 ${bySd(o1.res.ALL)}；分桶 ${byBk(o1.res.ALL)}；分事件 ${byE(o1.res.ALL)}；不看 OI ${g(o1, "對照：不看 OI（只看突破，審查表 B.8）")}、OI 反向 ${g(o1, "對照：OI 反向（≤ −1%，平倉推動的突破）")}、2R 停利 ${g(o1, "2R 停利版")}、FOMC 擴充 ${g(o1, "FOMC 擴充 2022-01 起（+18 場、重切樣本）")}；成本 ×1.5 ${o1.extra["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"]?.res.ALL.avgR}R）`;
const s2 = `名額② 極端負費率後 24h 多 ${nmOf(o2)}／審查表 ${o2.audit.res}（${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R／樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；損益兩平 ${o2.be}；鄰近 ${o2.overfit.pass}/${o2.overfit.n}；共試 ${o2.tried} 組合格 ${o2.passed} 組；按年 ${byY(o2.res.ALL)}；隨機日 ${g(o2, "對照：隨機日 多（同比例、同停損停利，審查表 B.8）")}、鏡像 ${g(o2, "鏡像：≥90 分位（極端正費率）後做多")}、純 24h ${g(o2, "不設停利（純 24h）")}、<EMA50 ${g(o2, "子集：BTC<EMA50（空頭期）")}；成本 ×1.5 ${o2.extra["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${o2.extra["成本 ×2"]?.res.ALL.avgR}R）`;
L.push(`結論：${s1}；${s2}。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report52.md", L.join("\n"));
await fs.writeFile("lab/results52.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
