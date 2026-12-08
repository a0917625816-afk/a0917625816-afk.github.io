// 策略實驗室 第四十八輪（12/08 會議決議；名額①＝CEO 網上研究 C30 波動壓縮後突破、名額②＝觀察員2 R89 頂級交易員多空比極端反向空；補測＝期權到期週偏多（CEO 研究，不佔名額）、12 月日檔、費率／OI 補檔、metrics 多空比／taker 比補下載）
// 名額①（C30 波動壓縮後突破；CEO 網上研究 12/08；依據 Hudson & Urquhart 2019 AOR、Deprez & Frömmel 2024 IREF（日線通道突破家族扣成本可活、BTC 樣本外弱）、HKUST 2023（低波動本身是壞進場環境、要等擴張）；壓縮濾網本身查無公開回測＝只能自己測，必須和「不加壓縮」對照）：
//   定義（會前寫死；4 個參數：壓縮比 0.7、突破回看 20 日、停損 2×ATR14、持有上限 10 日）：D−1 日收盤 ATR14／ATR100（日線）≤ 0.70（壓縮）；D 日收盤 > 前 20 日最高（不含 D）做多、< 前 20 日最低做空 → D+1 第一根 K 開盤市價進；停損＝進場 ∓2×ATR14(日, D 日)（1R）；出場＝任一日收盤跌破前 10 日最低（多）／突破前 10 日最高（空）→ 隔日第一根開盤平，或持有 10 日無條件平倉，或先觸停損；每幣 1 張、最多 16 張；成本分級＋費率腿。
//   基準＝U19 40 幣 15 分K 聚日線（19 個月）；另列 BTC＋ETH＋SOL 1h 聚日線 2020 起（長期按年、不判定）。鄰近 6 組：壓縮 0.56／0.84、回看 16／24、停損 1.6／2.4×。另列：擴張確認（D 日真實波幅 ≥1.5×ATR14）、對照 不加壓縮（純 20 日突破）、對照 鏡像（壓縮後突破反向做）、子集 BTC<EMA50（空頭期）、只時間出場、BB(20,2) 寬度近 120 日最低 20% 當壓縮、成本 ×1.5／×2、停損滑價。
// 名額②（R89 頂級交易員多空比極端反向空；觀察員2 12/08；資料＝Binance metrics 日檔 sum_toptrader_long_short_ratio 日末值，2025-05 起；10 幣）：
//   定義（會前寫死；4 個參數：回看 20 日、EMA50、停損 2×ATR14、持有 3 日）：D 日日末「頂級交易員持倉多空比」> 前 20 日（不含 D）最高，且 D 日收盤 < 該幣日線 EMA50 → D+1 00:00 UTC 第一根 15 分K 開盤市價空；停損＝進場 +2×ATR14(日)（1R）；出場＝持有 3 日（D+4 00:00 前最後一根收盤）無條件平倉或先觸停損；每幣 1 張；成本分級＋費率腿。
//   鄰近 6 組：回看 16／24、停損 1.6／2.4×、持有 2／4 日。另列：鏡像多腿（多空比 20 日新低且 > EMA50 做多）、對照 同條件隨機日空（<EMA50 日隨機抽同數）、帳戶數比版（count_toptrader）、全體帳戶多空比版、taker 買賣量比日均 20 日新高版、不加 EMA50、改用 BTC<EMA50 當空頭期、成本 ×1.5／×2、停損滑價。
// 補測（不佔名額）：①期權到期週偏多（Plastun 2022 JRFM，到期週＝每月最後週五）：BTC／ETH／SOL 1h 2020 起，到期週週一 00:00 UTC 開盤多、週五 08:00 UTC 收盤平、停損 2×ATR14 日；對照 非到期週同做法；②12 月 15 分K 日檔、費率／OI 補到昨天；③metrics 多空比／taker 比補下載（10 幣）。
// 偏誤交代（審查表 B）：只用已收盤 K；ATR 比、通道、多空比都只用 D 日（已收盤）與之前資料；進場一律用訊號確認後下一根開盤；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；費率腿用實際結算（1h）或 UTC 日合計÷3（15 分K）；成本分級（依前一日 30 日均成交額）；另列 ×1.5／×2、停損滑價；樣本內 65%／樣本外 35%，參數只在樣本內定；各試組數寫在報告；幣池固定（存活者偏差）；多空比只有 2025-05 起＝樣本外可能 <30（判不了風險，會前已預告）。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

let SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 19), MONTHS_H1 = +(process.env.MONTHS_H1 || 84);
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
async function binanceDailyK(base, iv, d0, d1) { // 日檔補月檔還沒出的日子
  const sym = base + "USDT", out = [];
  for (let d = d0; d <= d1; d++) { const ds = fmtD(d * D1); let csv = null; try { csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/klines/${sym}/${iv}/${sym}-${iv}-${ds}.zip`, `/tmp/kd-${sym}-${ds}.zip`); } catch { } if (csv) out.push(...parseK(csv)); }
  return out;
}
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q || 0; } } return out; }
function mock(base, dt, months) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13 + dt % 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = Math.floor(months * 30 * D1 / dt), out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; for (let i = 0; i < n; i++) { const sg = 0.004 * Math.sqrt(dt / M15), o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 900 + s % 7) * sg * 0.15); const v = 1e7 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v, q: v * o }); p = c; } return out; }

// ===== 幣清單與資料 =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const data = {};
for (const base of LIST19) {
  if (Object.keys(data).length >= N_COINS) break;
  try { const m = process.env.MOCK ? mock(base, M15, MONTHS) : await binanceK(base, "15m", MONTHS); if (m.length < 20000) { console.log("太短", base, m.length); continue; } data[base] = { m }; } catch (e) { console.log("失敗", base, e.message); }
}
const coins = Object.keys(data); console.log("15 分K 幣種", coins.length, elapsed());
const U19 = LIST19.filter(c => data[c]);
// 補測：12 月日檔（BTC／ETH／SOL）補到昨天
const today = dk(Date.now()), monthStart = dk(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
const DEC = {};
if (!process.env.MOCK) for (const cn of ["BTC", "ETH", "SOL"]) { if (!data[cn]) continue; const last = data[cn].m.at(-1).t; const d0 = Math.max(dk(last) + 1, monthStart); if (d0 < today) { const add = await binanceDailyK(cn, "15m", d0, today - 1); DEC[cn] = add.length; if (add.length) data[cn].m.push(...add.filter(b => b.t > last)); } }
console.log("12 月日檔補到", JSON.stringify(DEC), elapsed());
for (const cn of coins) { data[cn].h = agg(data[cn].m, H4); data[cn].d = agg(data[cn].m, D1); }
// 1 小時K：BTC／ETH／SOL 84 個月（SOL 永續 2020-09 起，之前月檔 404 自動略過）
const H = {};
for (const cn of ["BTC", "ETH", "SOL"]) { try { const k = process.env.MOCK ? mock(cn, H1, MONTHS_H1) : await binanceK(cn, "1h", MONTHS_H1); if (k.length > 5000) H[cn] = { k, d: agg(k, D1) }; console.log("1h", cn, k.length, k.length ? fmtD(k[0].t) : "-", elapsed()); } catch (e) { console.log("1h 失敗", cn, e.message); } }
const HC = Object.keys(H);

// ===== 事件表 =====
function nthSunday(y, mo, n) { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); }
function etToUtc(dateStr, hm) { const [y, mo, d] = dateStr.split("-").map(Number); const [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const dstStart = nthSunday(y, 2, 2) + 2 * H1, dstEnd = nthSunday(y, 10, 1) + 2 * H1; const off = (local >= dstStart && local < dstEnd) ? 4 : 5; return local + off * H1; }
// 排定 FOMC 決議日（美東 14:00；不含 2020-03-03、2020-03-15 緊急會議；2026-12-09 在資料之後）
const FOMC_DATES = ["2020-01-29","2020-04-29","2020-06-10","2020-07-29","2020-09-16","2020-11-05","2020-12-16","2021-01-27","2021-03-17","2021-04-28","2021-06-16","2021-07-28","2021-09-22","2021-11-03","2021-12-15","2022-01-26","2022-03-16","2022-05-04","2022-06-15","2022-07-27","2022-09-21","2022-11-02","2022-12-14","2023-02-01","2023-03-22","2023-05-03","2023-06-14","2023-07-26","2023-09-20","2023-11-01","2023-12-13","2024-01-31","2024-03-20","2024-05-01","2024-06-12","2024-07-31","2024-09-18","2024-11-07","2024-12-18","2025-01-29","2025-03-19","2025-05-07","2025-06-18","2025-07-30","2025-09-17","2025-10-29","2025-12-10","2026-01-28","2026-03-18","2026-04-29","2026-06-17","2026-07-29","2026-09-16","2026-10-28"];
const FOMC_T = FOMC_DATES.map(d => etToUtc(d, "14:00"));
const EVENTS_LIST = [["2024-05-01","14:00","FOMC"],["2024-05-03","08:30","NFP"],["2024-05-15","08:30","CPI"],["2024-06-07","08:30","NFP"],["2024-06-12","08:30","CPI"],["2024-06-12","14:00","FOMC"],["2024-07-05","08:30","NFP"],["2024-07-11","08:30","CPI"],["2024-07-31","14:00","FOMC"],["2024-08-02","08:30","NFP"],["2024-08-14","08:30","CPI"],["2024-09-06","08:30","NFP"],["2024-09-11","08:30","CPI"],["2024-09-18","14:00","FOMC"],["2024-10-04","08:30","NFP"],["2024-10-10","08:30","CPI"],["2024-11-01","08:30","NFP"],["2024-11-07","14:00","FOMC"],["2024-11-13","08:30","CPI"],["2024-12-06","08:30","NFP"],["2024-12-11","08:30","CPI"],["2024-12-18","14:00","FOMC"],["2025-01-10","08:30","NFP"],["2025-01-15","08:30","CPI"],["2025-01-29","14:00","FOMC"],["2025-02-07","08:30","NFP"],["2025-02-12","08:30","CPI"],["2025-03-07","08:30","NFP"],["2025-03-12","08:30","CPI"],["2025-03-19","14:00","FOMC"],["2025-04-04","08:30","NFP"],["2025-04-10","08:30","CPI"],["2025-05-02","08:30","NFP"],["2025-05-07","14:00","FOMC"],["2025-05-13","08:30","CPI"],["2025-06-06","08:30","NFP"],["2025-06-11","08:30","CPI"],["2025-06-18","14:00","FOMC"],["2025-07-03","08:30","NFP"],["2025-07-15","08:30","CPI"],["2025-07-30","14:00","FOMC"],["2025-08-01","08:30","NFP"],["2025-08-12","08:30","CPI"],["2025-09-05","08:30","NFP"],["2025-09-11","08:30","CPI"],["2025-09-17","14:00","FOMC"],["2025-10-24","08:30","CPI"],["2025-10-29","14:00","FOMC"],["2025-11-20","08:30","NFP"],["2025-12-10","14:00","FOMC"],["2025-12-16","08:30","NFP"],["2025-12-18","08:30","CPI"],["2026-01-09","08:30","NFP"],["2026-01-13","08:30","CPI"],["2026-01-28","14:00","FOMC"],["2026-02-11","08:30","NFP"],["2026-02-13","08:30","CPI"],["2026-03-06","08:30","NFP"],["2026-03-11","08:30","CPI"],["2026-03-18","14:00","FOMC"],["2026-04-03","08:30","NFP"],["2026-04-10","08:30","CPI"],["2026-04-29","14:00","FOMC"],["2026-05-08","08:30","NFP"],["2026-05-12","08:30","CPI"],["2026-06-05","08:30","NFP"],["2026-06-10","08:30","CPI"],["2026-06-17","14:00","FOMC"],["2026-07-02","08:30","NFP"],["2026-07-14","08:30","CPI"],["2026-07-29","14:00","FOMC"],["2026-08-07","08:30","NFP"],["2026-08-12","08:30","CPI"],["2026-09-04","08:30","NFP"],["2026-09-11","08:30","CPI"],["2026-09-16","14:00","FOMC"],["2026-10-02","08:30","NFP"],["2026-10-14","08:30","CPI"],["2026-10-28","14:00","FOMC"],["2026-11-06","08:30","NFP"],["2026-11-10","08:30","CPI"],["2026-12-04","08:30","NFP"]];
const EV = EVENTS_LIST.map(([d, t, k]) => ({ t: etToUtc(d, t), k })).sort((a, b) => a.t - b.t);
const evBlock = t => EV.some(e => t >= e.t - 4 * H1 && t < e.t + 4 * H1);

// ===== 費率／OI：fo-daily.json（日合計／日末）＋ BTC／ETH 逐次結算（R81 用，2019-09 起）=====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { created: new Date().toISOString(), coins: {} }; }
const SETTLE = {}; // cn → [{t, r(%)}] 逐次結算
async function loadSettle(cn, months) {
  const sym = cn + "USDT", now = new Date(), out = [];
  for (let k = months; k >= 0; k--) { const ym = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/fundingRate/${sym}/${sym}-fundingRate-${ym}.zip`, `/tmp/fr-${sym}.zip`); if (!csv) continue; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; out.push({ t: +x[0], r: (+x[2]) * 100 }); } } catch (e) { console.log("費率失敗", sym, ym, e.message); } }
  out.sort((a, b) => a.t - b.t); return out;
}
if (process.env.MOCK) { for (const cn of HC) { let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const k = H[cn].k; SETTLE[cn] = []; for (const b of k) if (b.t % (8 * H1) === 0) SETTLE[cn].push({ t: b.t, r: +((r() - 0.45) * 0.04).toFixed(4) }); } }
else for (const cn of HC) { SETTLE[cn] = await loadSettle(cn, MONTHS_H1); const f = (FO.coins[cn] ||= { fr: {}, oi: {} }).fr; const agg2 = {}; for (const s of SETTLE[cn]) { const d = dk(s.t); agg2[d] = +((agg2[d] || 0) + s.r).toFixed(5); } for (const d in agg2) if (f[d] == null) f[d] = agg2[d]; console.log("逐次結算", cn, SETTLE[cn].length, elapsed()); }
const lastSettle = (cn, t) => { const a = SETTLE[cn] || []; let lo = 0, hi = a.length - 1, ans = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m].t <= t) { ans = a[m]; lo = m + 1; } else hi = m - 1; } return ans ? ans.r : NaN; };
// 補測：OI／費率日檔補到昨天（run44 寫法、精簡）
async function refreshFO() {
  if (process.env.MOCK) return;
  const jobs2 = []; for (const cn of coins) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; const have = Object.keys(f.oi).map(Number); const mx = have.length ? Math.max(...have) : today - 30; for (let d = mx + 1; d < today; d++) jobs2.push([cn, d]); }
  const jobs = []; for (const cn of coins) { const f = FO.coins[cn]; for (let d = today - 12; d < today; d++) if (f.fr[d] == null) jobs.push([cn, d]); }
  let i2 = 0, okO = 0, missO = 0, i1 = 0, okD = 0; const budget = Date.now() + 5 * 60000;
  const w2 = async () => { while (i2 < jobs2.length && Date.now() < budget) { const [cn, d] = jobs2[i2++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/oi-${sym}-${ds}.zip`); if (!csv) { missO++; continue; } let last = NaN, mx = 0, lastT = ""; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 4 || x[0] === "create_time") continue; const v = +x[3]; if (!(v > 0)) continue; if (x[0] >= lastT) { lastT = x[0]; last = v; } mx = Math.max(mx, v); } if (last > 0) { FO.coins[cn].oi[d] = [Math.round(last), Math.round(mx)]; okO++; } } catch { missO++; } } };
  const w1 = async () => { while (i1 < jobs.length && Date.now() < budget) { const [cn, d] = jobs[i1++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/fundingRate/${sym}/${sym}-fundingRate-${ds}.zip`, `/tmp/frd-${sym}-${ds}.zip`); if (!csv) continue; let s = 0, n = 0; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; s += (+x[2]) * 100; n++; } if (n) { FO.coins[cn].fr[d] = +s.toFixed(5); okD++; } } catch { } } };
  await Promise.all([...Array.from({ length: 12 }, w2), ...Array.from({ length: 6 }, w1)]);
  FO.refresh48 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh48, elapsed());
}
await refreshFO();
// 補測③：metrics 多空比／taker 比補下載（10 幣；日末值；fo-daily.json 的 ls[d]＝[頂級持倉多空比, 頂級帳戶多空比, 全體帳戶多空比, taker 買賣量比日均]）
const LS_COINS = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK", "SUI", "AVAX"].filter(c => data[c]);
async function refreshLS() {
  if (process.env.MOCK) return;
  const jobs = []; const d0 = Math.max(today - 600, dk(data.BTC.m[0].t));
  for (const cn of LS_COINS) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; f.ls ||= {}; for (let d = d0; d < today; d++) if (f.ls[d] == null) jobs.push([cn, d]); }
  let i = 0, ok = 0, miss = 0; const budget = Date.now() + 9 * 60000;
  const w = async () => { while (i < jobs.length && Date.now() < budget) { const [cn, d] = jobs[i++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/ls-${sym}-${ds}.zip`); if (!csv) { miss++; continue; } const lines = csv.split("\n"); const hdr = lines[0].split(","); const ci = { oi: hdr.indexOf("sum_open_interest"), ct: hdr.indexOf("count_toptrader_long_short_ratio"), st: hdr.indexOf("sum_toptrader_long_short_ratio"), cg: hdr.indexOf("count_long_short_ratio"), tk: hdr.indexOf("sum_taker_long_short_vol_ratio") }; if (ci.st < 0) { miss++; continue; } let lastT = "", last = null, tkS = 0, tkN = 0, oiLast = NaN, oiMax = 0; for (let j = 1; j < lines.length; j++) { const x = lines[j].split(","); if (x.length < 5) continue; const tk = +x[ci.tk]; if (tk > 0) { tkS += tk; tkN++; } const o = +x[ci.oi]; if (o > 0) { oiMax = Math.max(oiMax, o); } if (x[0] >= lastT) { lastT = x[0]; last = x; if (o > 0) oiLast = o; } } if (!last) { miss++; continue; } FO.coins[cn].ls[d] = [+(+last[ci.st]).toFixed(3), +(+last[ci.ct]).toFixed(3), +(+last[ci.cg]).toFixed(3), tkN ? +(tkS / tkN).toFixed(3) : NaN]; if (FO.coins[cn].oi[d] == null && oiLast > 0) FO.coins[cn].oi[d] = [Math.round(oiLast), Math.round(oiMax)]; ok++; } catch { miss++; } } };
  await Promise.all(Array.from({ length: 16 }, w));
  FO.refreshLS48 = { planned: jobs.length, ok, miss, left: jobs.length - i };
  console.log("多空比補檔", FO.refreshLS48, elapsed());
}
await refreshLS();
function mockLS() { for (const cn of LS_COINS) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; f.ls = {}; let s = 17 + cn.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let v = 1.5; for (const b of data[cn].d) { v = Math.max(0.5, Math.min(3, v * (1 + (r() - 0.5) * 0.1))); f.ls[dk(b.t)] = [+v.toFixed(3), +(v * 0.9).toFixed(3), +(v * 1.2).toFixed(3), +(0.8 + r() * 0.4).toFixed(3)]; } } }
const LS = cn => (FO.coins[cn] || { ls: {} }).ls || {};
FO.updated = new Date().toISOString();
{ const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (!process.env.MOCK && s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr, OI = cn => (FO.coins[cn] || { oi: {} }).oi;
const oiLast = (cn, d) => { const x = OI(cn)[d]; return x ? x[0] : NaN; };
const oiChg = (cn, d, k = 1) => { const a = oiLast(cn, d), b = oiLast(cn, d - k); return a > 0 && b > 0 ? a / b - 1 : NaN; };
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { fr: {}, oi: {} }; let s = 11 + cn.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let o = 1e9; for (const b of data[cn].d) { const d = dk(b.t); o *= 1 + (r() - 0.5) * 0.2; FO.coins[cn].oi[d] = [Math.round(o), Math.round(o * 1.05)]; FO.coins[cn].fr[d] = +((r() - 0.5) * 0.4).toFixed(4); } } for (const cn of HC) { let o = 1e9, s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (const b of H[cn].d) { const d = dk(b.t); if (OI(cn)[d]) continue; o *= 1 + (r() - 0.5) * 0.2; (FO.coins[cn] ||= { fr: {}, oi: {} }).oi[d] = [Math.round(o), Math.round(o)]; } } }
if (process.env.MOCK) mockLS();

// ===== 指標、成本（分級：依前一日 30 日均成交額）=====
const pre = {};
for (const cn of coins) { const c = data[cn].m; pre[cn] = { a: atr(c, 14) }; }
const mkLIQ = (bars) => { const m = new Map(); let s = 0; const q = bars.map(b => b.q || b.c * b.v); for (let i = 0; i < bars.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(bars[i].t), s / 30); } return m; };
const LIQ = {}; for (const cn of coins) LIQ[cn] = mkLIQ(data[cn].d);
const LIQH = {}; for (const cn of HC) LIQH[cn] = mkLIQ(H[cn].d);
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const tieredCost = (cn, t, L = LIQ) => tierOf(L[cn].get(dk(t) - 1));
const mIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].m.forEach((b, i) => m.set(b.t, i)); mIdx[cn] = m; }
const hIdx = {}; for (const cn of HC) { const m = new Map(); H[cn].k.forEach((b, i) => m.set(b.t, i)); hIdx[cn] = m; }
const dIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].d.forEach((b, i) => m.set(dk(b.t), i)); dIdx[cn] = m; }
// 市場狀態（第十二輪定義，BTC 15 分K 聚合日線；1h 資料另算一份給 R81）
function stateMapOf(bD) { const bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14), sm = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; sm.set(dk(b.t), s); }); return sm; }
const stateM = stateMapOf(data.BTC.d), stateH = H.BTC ? stateMapOf(H.BTC.d) : stateM;
const stateAt = (t, sm = stateM) => sm.get(dk(t) - 1) || "未知";
const settleBar = t => { const h = new Date(t).getUTCHours(), mi = new Date(t).getUTCMinutes(); return mi === 0 && (h === 0 || h === 8 || h === 16); };
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ===== 組合統計、判定、報告工具（與 run44 相同）=====
function portfolioK(ts0, from, to, maxOpen = 16) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0, lf = 0, lp = 0; const byState = {}, byWhy = {}, bySide = {}, byCoin = {}, byMonth = {}, byYear = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); const key = x.k || x.cn; if (open.length >= maxOpen || open.some(o => (o.k || o.cn) === key)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; lf += x.legF || 0; lp += x.legP || 0; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(bySide, x.side || "多", x.R); acc(byCoin, x.cn, x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); acc(byYear, new Date(x.t).toISOString().slice(0, 4), x.R); }
  settle(Infinity); const Y = ((to === Infinity ? Date.now() : to) - from) / (365 * D1);
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), legF: n ? +(lf / n).toFixed(3) : 0, legP: n ? +(lp / n).toFixed(3) : 0, cagr: eq > 0 ? +((Math.pow(eq, 1 / Y) - 1) * 100).toFixed(1) : -100, dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), bySide: fin(bySide), byCoin: fin(byCoin), byMonth: fin(byMonth), byYear: fin(byYear) };
}
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const row = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n} |`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const bySt = p => Object.entries(p.byState).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byW = p => Object.entries(p.byWhy).map(([k, v]) => `${k} ${v.n} 筆（${v.avgR}R）`).join("、") || "無";
const byC = p => Object.entries(p.byCoin).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${k} ${v.n} 筆／${v.avgR}R`).join("；") || "無";
const bySd = p => Object.entries(p.bySide).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byY = p => Object.entries(p.byYear).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR > 0 ? "+" : ""}${v.avgR}R`).join("；") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const legs = tr => tr.length ? `價格腿 ${(tr.reduce((a, x) => a + (x.legP || 0), 0) / tr.length).toFixed(3)}R、費率腿 ${(tr.reduce((a, x) => a + (x.legF || 0), 0) / tr.length).toFixed(3)}R／筆` : "—";
const listTrades = r => r.raw.length ? r.raw.slice(0, 60).map(x => `${x.cn} ${fmtD(x.t)} ${x.side} ${x.R > 0 ? "+" : ""}${x.R.toFixed(2)}R（${x.why}）`).join("、") : "無";
// 原本＝波段A（run44 的數字，判定用門檻；本輪不重算 40 幣 30 個月以省時間）
const BASE_A = { IS: { n: 149, win: 20.8, avgR: 0.162, dd: 20.2 }, OOS: { n: 82, win: 25.6, avgR: 0.729, dd: 16.4 }, ALL: { n: 231, win: 22.5, avgR: 0.364, dd: 23.2 } };
const BASE_A15 = { IS: { n: 149, win: 20.8, avgR: 0.126, dd: 21.6 }, OOS: { n: 82, win: 25.6, avgR: 0.682, dd: 17 }, ALL: { n: 231, win: 22.5, avgR: 0.323, dd: 24.3 } };
const BASE_A2 = { IS: { n: 149, win: 20.8, avgR: 0.089, dd: 23 }, OOS: { n: 82, win: 24.4, avgR: 0.635, dd: 17.6 }, ALL: { n: 231, win: 22.1, avgR: 0.283, dd: 25.4 } };
const BASE_EVB = { IS: { n: 65, win: 66.2, avgR: 0.766, dd: 4.5 }, OOS: { n: 36, win: 58.3, avgR: 0.569, dd: 7.5 }, ALL: { n: 101, win: 63.4, avgR: 0.696, dd: 7.5 } }; // run39 合計版，另列參考


const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, h1: Object.fromEntries(HC.map(c => [c, H[c].k.length])), dec: DEC, exp1: {}, exp2: {}, extra: {} };
const L = ["# 策略實驗室 第四十八輪：C30 波動壓縮後突破（名額①）＋ R89 頂級交易員多空比極端反向空（名額②）＋ 補測（期權到期週偏多、12 月日檔、費率／OI／多空比補檔）", "",
  `產生時間：${OUT.created}；15 分K 幣種 ${coins.length}（list19 ${U19.length} 幣、${MONTHS} 個月＋12 月日檔 ${JSON.stringify(DEC)}）；1 小時K ${HC.map(c => `${c} ${H[c].k.length} 根（${fmtD(H[c].k[0].t)} 起）`).join("、")}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，依前一日 30 日均成交額）＋實際費率腿；每筆風險 1%；原本＝波段A（run44 數字，判定用門檻）`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：只用已收盤 K；C30 的壓縮比用 D−1 日收盤、通道用前 20 日（不含 D）、D 日收盤確認、D+1 第一根開盤進；R89 的多空比用 D 日日末值（Binance metrics 檔最後一筆）、前 20 日最高不含 D、D+1 00:00 開盤進；費率腿用實際結算（1h）或 UTC 日合計÷3（15 分K）；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級＋費率腿；另列 ×1.5／×2 與停損滑價 0.3%；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；幣池固定 list19（存活者偏差）；多空比資料 2025-05 起、10 幣（樣本外可能 <30＝判不了，會前已預告）；各試組數寫在下面。", ""];
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base || BASE_A, bname = opt.bname || "原本 波段A（判定用）";
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}）` : ""}、合計 ${v.ALL.sumR}R；${legs(r.raw)}；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "", ...HDR, row(bname, base), ...(opt.ref ? [row(opt.refName, opt.ref)] : []), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL), month: monthly(vv.ALL), nEv: rr.nEv }; nAll++; if (nj.pass) npAll++; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}；多空 ${bySd(vv.ALL)}；狀態 ${bySt(vv.ALL)}；按年 ${byY(vv.ALL)}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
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
    res = kill.length ? "淘汰" : fix.length ? "再修" : "合格";
  }
  const gates = [...kill, ...fix]; const line = `【審查表】${name}：${res} — 觸發關卡：${gates.length ? gates.join("；") : "無（全過）"}`;
  L.push(line, ""); console.log(line); return { res, gates };
}

// ===== 共用：資料切分 =====
const hT0 = HC.length ? Math.min(...HC.map(c => H[c].k[0].t)) + 120 * D1 : 0, hT1 = HC.length ? Math.max(...HC.map(c => H[c].k.at(-1).t)) : 0, hCut = hT0 + SPLIT * (hT1 - hT0);
const segH = (tr, mo = 3) => ({ IS: portfolioK(tr, hT0, hCut, mo), OOS: portfolioK(tr, hCut, Infinity, mo), ALL: portfolioK(tr, hT0, Infinity, mo) });
const t0 = Math.min(...coins.map(cn => data[cn].m[0].t)) + 30 * D1, t1 = Math.max(...coins.map(cn => data[cn].m.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const segK = (tr, mo = 16) => ({ IS: portfolioK(tr, t0, cut, mo), OOS: portfolioK(tr, cut, Infinity, mo), ALL: portfolioK(tr, t0, Infinity, mo) });
const dayBars = (cn, d) => { const i0 = mIdx[cn].get(d * D1); if (i0 == null) return null; const m = data[cn].m; let i1 = i0; while (i1 < m.length && m[i1].t < (d + 1) * D1) i1++; return [i0, i1]; };

// ===== 日線指標（兩個場地：K15＝U19 15 分K 聚日線；H1＝BTC／ETH／SOL 1h 聚日線）=====
function dailyInd(d) {
  const c = d.map(b => b.c), a14 = atr(d, 14), a100 = atr(d, 100), e50 = ema(c, 50), s20 = sma(c, 20);
  const bw = new Array(d.length).fill(NaN); for (let i = 19; i < d.length; i++) { let s2 = 0; for (let j = i - 19; j <= i; j++) s2 += (c[j] - s20[i]) ** 2; const sd = Math.sqrt(s2 / 20); bw[i] = s20[i] > 0 ? 4 * sd / s20[i] : NaN; }
  const bbLow = new Array(d.length).fill(false); for (let i = 139; i < d.length; i++) { let lo = 0, n = 0; for (let j = i - 120; j < i; j++) { if (!isNaN(bw[j])) { n++; if (bw[j] < bw[i]) lo++; } } bbLow[i] = n >= 100 && lo / n <= 0.2; }
  const tr = d.map((b, i) => i ? Math.max(b.h - b.l, Math.abs(b.h - d[i - 1].c), Math.abs(b.l - d[i - 1].c)) : b.h - b.l);
  const idx = new Map(); d.forEach((b, i) => idx.set(dk(b.t), i));
  return { d, c, a14, a100, e50, bw, bbLow, tr, idx };
}
const VK = { name: "K15", dt: M15, cns: coins, seg: segK, ind: {}, bars: cn => data[cn].m, first: (cn, day) => { const r = dayBars(cn, day); return r ? r[0] : null; }, fr: (cn, t) => { const f = frAt(cn, dk(t)); return isNaN(f) ? NaN : f / 3; }, cost: (cn, t) => tieredCost(cn, t), state: t => stateAt(t), tStart: t0 };
for (const cn of coins) VK.ind[cn] = dailyInd(data[cn].d);
const VH = { name: "H1", dt: H1, cns: HC, seg: segH, ind: {}, bars: cn => H[cn].k, first: (cn, day) => { const i = hIdx[cn].get(day * D1); return i == null ? null : i; }, fr: (cn, t) => lastSettle(cn, t), cost: (cn, t) => tieredCost(cn, t, LIQH), state: t => stateAt(t, stateH), tStart: hT0 };
for (const cn of HC) VH.ind[cn] = dailyInd(H[cn].d);
const btcBear = (V, day) => { const I = V.ind.BTC; if (!I) return false; const i = I.idx.get(day); return i != null && I.c[i] < I.e50[i]; };

// ===== 名額①：C30 波動壓縮後突破 =====
// p：ratio(0.7)、N(20)、stopK(2)、hold(10)、expand、noComp、mirror、bearOnly、timeOnly、bbComp、costK、stopSlip
function c30(p, V = VK) {
  const ratio = p.ratio ?? 0.7, N = p.N ?? 20, stopK = p.stopK ?? 2, hold = p.hold ?? 10, costK = p.costK || 1, stopSlip = p.stopSlip || 0, out = []; let nSig = 0, nEnt = 0;
  for (const cn of V.cns) {
    const I = V.ind[cn], { d, a14, a100, tr, bbLow, idx } = I, bars = V.bars(cn); let busy = 0;
    for (let i = Math.max(140, N + 1); i < d.length - 1; i++) {
      const day = dk(d[i].t); if ((day + 1) * D1 < V.tStart || (day + 1) * D1 < busy) continue;
      if (!p.noComp) { const comp = p.bbComp ? bbLow[i - 1] : (a14[i - 1] / a100[i - 1] <= ratio); if (!comp) continue; }
      let hi = -Infinity, lo = Infinity; for (let j = i - N; j < i; j++) { hi = Math.max(hi, d[j].h); lo = Math.min(lo, d[j].l); }
      let dir = d[i].c > hi ? 1 : d[i].c < lo ? -1 : 0; if (!dir) continue;
      if (p.expand && !(tr[i] >= 1.5 * a14[i])) continue;
      if (p.bearOnly && !btcBear(V, day)) continue;
      if (p.mirror) dir = -dir;
      nSig++;
      const iE = V.first(cn, day + 1); if (iE == null || iE + 8 >= bars.length || !(a14[i] > 0)) continue;
      const e = bars[iE].o, rr = stopK * a14[i], st = e - dir * rr, tEnd = (day + 1 + hold) * D1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0, pend = null;
      for (let j = iE; j < bars.length; j++) {
        const b = bars[j];
        if (pend) { ex = b.o; tx = b.t; why = pend; break; }
        if (j > iE && settleBar(b.t)) { const f2 = V.fr(cn, b.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + V.dt; why = "停損"; break; }
        if (b.t + V.dt >= tEnd) { ex = b.c; tx = b.t + V.dt; why = `持有 ${hold} 日`; break; }
        if (!p.timeOnly && b.t + V.dt >= (dk(b.t) + 1) * D1) { const jd = idx.get(dk(b.t)); if (jd != null && jd >= 10) { let hh = -Infinity, ll = Infinity; for (let q = jd - 10; q < jd; q++) { hh = Math.max(hh, d[q].h); ll = Math.min(ll, d[q].l); } if (dir > 0 ? d[jd].c < ll : d[jd].c > hh) pend = "反向破 10 日"; } }
      }
      if (ex == null) continue; busy = tx;
      const legP = dir * (ex - e) / rr, costR = V.cost(cn, bars[iE].t) * costK * e / rr;
      out.push({ cn, k: cn, t: bars[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: V.state(bars[iE].t) });
    }
  }
  return { res: V.seg(out, 16), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const P = {};
  const NEIGH = [["壓縮比 0.56", { ratio: 0.56 }], ["壓縮比 0.84", { ratio: 0.84 }], ["回看 16 日", { N: 16 }], ["回看 24 日", { N: 24 }], ["停損 1.6×ATR", { stopK: 1.6 }], ["停損 2.4×ATR", { stopK: 2.4 }]];
  const EXTRA = [["擴張確認（D 日真實波幅 ≥1.5×ATR14；HKUST 反證）", { expand: true }], ["對照：不加壓縮（純 20 日突破，審查表 B.8）", { noComp: true }], ["對照：鏡像（壓縮後突破反向做）", { mirror: true }], ["子集：BTC<EMA50（空頭期）", { bearOnly: true }], ["只時間出場（不用反向破 10 日）", { timeOnly: true }], ["BB(20,2) 寬度近 120 日最低 20% 當壓縮", { bbComp: true }], ["持有 5 日", { hold: 5 }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：C30 波動壓縮後突破（CEO 網上研究 12/08；U19 40 幣 15 分K 聚日線 19 個月；雙向；原本＝波段A 判定用）", "定義（會前寫死；4 個參數：壓縮比 0.7、回看 20 日、停損 2×ATR14、持有上限 10 日）：D−1 日收盤 ATR14／ATR100 ≤ 0.70；D 日收盤 > 前 20 日最高做多、< 前 20 日最低做空 → D+1 第一根 15 分K 開盤進；停損 ∓2×ATR14(日)（1R）；出場＝日收盤反向破前 10 日低／高→隔日開盤平、或持有 10 日、或停損；每幣 1 張、最多 16 張；成本分級＋費率腿。鄰近 6 組：壓縮 0.56／0.84、回看 16／24、停損 1.6／2.4×。另列：擴張確認、不加壓縮對照、鏡像、BTC<EMA50 子集、只時間出場、BB 寬度壓縮、持 5 日、成本 ×1.5／×2、滑價。依據：Hudson & Urquhart 2019（通道突破損益兩平 BTC 54–61bp）、Deprez & Frömmel 2024（含成本樣本外仍勝買持）、HKUST 2023（低波動期不進場反而好）；壓縮濾網無人公開回測。", P, c30, NEIGH, EXTRA, { evName: "訊號", sigName: "成交", ctl: "「不加壓縮」若和基準一樣（或更好）＝壓縮濾網沒加值、只是 20 日突破；鏡像若賺＝壓縮後突破常是假突破；擴張確認若明顯更好＝HKUST 反證成立", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp1.audit = audit("C30 基準（壓縮 0.7、回看 20、停損 2×ATR、持 10 日）", OUT.exp1);
  L.push(`C30 基準逐筆（前 60）：${listTrades(c30({}))}`, "");
  if (HC.length) {
    L.push("### C30 長期版（BTC＋ETH＋SOL 1h 聚日線 2020 起；同定義；不判定、看按年與樣本外是否衰退）", "", ...HDR);
    OUT.extra.c30h = {};
    for (const [nm, q] of [["基準", {}], ["　擴張確認", { expand: true }], ["　不加壓縮", { noComp: true }], ["　鏡像", { mirror: true }], ["　BTC<EMA50 子集", { bearOnly: true }], ["　成本 ×1.5", { costK: 1.5 }]]) { const r = c30(q, VH), v = r.res; OUT.extra.c30h[nm.trim()] = { res: v, be: breakEven(r.raw), nEv: r.nEv, month: monthly(v.ALL) }; L.push(row(nm + `（訊號 ${r.nEv}、損益兩平 ${breakEven(r.raw)}；${byW(v.ALL)}；多空 ${bySd(v.ALL)}；狀態 ${bySt(v.ALL)}；按年 ${byY(v.ALL)}；按月 ${monthly(v.ALL).pos}/${monthly(v.ALL).months} 正）`, v)); }
    L.push("");
  }
  console.log("名額① C30 完成", OUT.exp1.res.ALL.n, elapsed());
}

// ===== 名額②：R89 頂級交易員多空比極端反向空（10 幣；15 分K 聚日線；多空比 2025-05 起）=====
// 單筆：隔日 00:00 開盤進、停損 k×ATR14(日)、持 holdD 日
function dayHold(cn, i, dir, p) {
  const I = VK.ind[cn], m = data[cn].m, day = dk(I.d[i].t), rb = dayBars(cn, day + 1); if (!rb) return null; const iE = rb[0]; if (iE + 4 >= m.length) return null;
  const A = I.a14[i]; if (!(A > 0)) return null;
  const e = m[iE].o, rr = (p.stopK ?? 2) * A, st = e - dir * rr, holdD = p.holdD ?? 3, tEnd = (day + 1 + holdD) * D1, costK = p.costK || 1, stopSlip = p.stopSlip || 0;
  let ex = null, tx = null, why = "", legF = 0;
  for (let j = iE; j < m.length; j++) {
    const b = m[j]; if (j > iE && settleBar(b.t)) { const f2 = frAt(cn, dk(b.t)); if (!isNaN(f2)) legF += -dir * f2 / 3 / 100 * e / rr; }
    if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + M15; why = "停損"; break; }
    if (b.t + M15 >= tEnd) { ex = b.c; tx = b.t + M15; why = `持有 ${holdD} 日`; break; }
  }
  if (ex == null) return null;
  const legP = dir * (ex - e) / rr, costR = tieredCost(cn, m[iE].t) * costK * e / rr;
  return { cn, k: cn, t: m[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(m[iE].t), day };
}
// p：N(20)、stopK(2)、holdD(3)、field(0 持倉比／1 帳戶比／2 全體／3 taker)、mirror、noEma、btcEma、ctl:"random"（randP）、costK、stopSlip
function r89(p) {
  const N = p.N ?? 20, field = p.field ?? 0, out = []; let nSig = 0, nEnt = 0, nElig = 0; const rnd = prng(89 + field);
  for (const cn of LS_COINS) {
    const I = VK.ind[cn], ls = LS(cn), { d, c, e50 } = I; let busy = 0;
    for (let i = 51; i < d.length - 1; i++) {
      const day = dk(d[i].t); if ((day + 1) * D1 < t0 || (day + 1) * D1 < busy) continue;
      const v = ls[day]?.[field]; if (v == null || isNaN(v)) continue;
      let hi = -Infinity, lo = Infinity, n = 0; for (let q = 1; q <= N; q++) { const x = ls[day - q]?.[field]; if (x == null || isNaN(x)) continue; n++; hi = Math.max(hi, x); lo = Math.min(lo, x); }
      if (n < N * 0.8) continue;
      const bearF = p.btcEma ? btcBear(VK, day) : c[i] < e50[i], bullF = p.btcEma ? !btcBear(VK, day) : c[i] > e50[i];
      let dir = 0;
      if (p.ctl === "random") { if (p.noEma || bearF) { nElig++; if (rnd() < (p.randP || 0)) dir = -1; } }
      else if (p.mirror) { if (v < lo && (p.noEma || bullF)) dir = 1; }
      else { if (v > hi && (p.noEma || bearF)) dir = -1; }
      if (!dir) continue; nSig++;
      const x = dayHold(cn, i, dir, p); if (!x) continue; nEnt++; out.push(x); busy = x.tx;
    }
  }
  return { res: segK(out, 10), raw: out, nEv: nSig, nSig: nEnt, nElig };
}
{
  const lsDays = LS_COINS.map(cn => `${cn} ${Object.keys(LS(cn)).length}`).join("、");
  L.push(`多空比資料：${lsDays} 日（來源 Binance metrics 日檔；MOCK=${!!process.env.MOCK}）`, "");
  const base0 = r89({});
  // 隨機對照：在 <EMA50 的合格日裡隨機抽，抽中率＝基準訊號數／合格日數
  const elig = (() => { let n = 0; for (const cn of LS_COINS) { const I = VK.ind[cn], ls = LS(cn); for (let i = 51; i < I.d.length - 1; i++) { const day = dk(I.d[i].t); if ((day + 1) * D1 < t0) continue; if (ls[day] == null) continue; if (I.c[i] < I.e50[i]) n++; } } return n; })();
  const randP = elig ? Math.min(1, base0.nEv / elig) : 0;
  const P = {};
  const NEIGH = [["回看 16 日", { N: 16 }], ["回看 24 日", { N: 24 }], ["停損 1.6×ATR", { stopK: 1.6 }], ["停損 2.4×ATR", { stopK: 2.4 }], ["持有 2 日", { holdD: 2 }], ["持有 4 日", { holdD: 4 }]];
  const EXTRA = [["鏡像多腿（多空比 20 日新低且 >EMA50 做多）", { mirror: true }], ["對照：<EMA50 日隨機空（同抽中率，審查表 B.8）", { ctl: "random", randP }], ["頂級帳戶數比版", { field: 1 }], ["全體帳戶多空比版", { field: 2 }], ["taker 買賣量比日均 20 日新高版", { field: 3 }], ["不加 EMA50", { noEma: true }], ["改用 BTC<EMA50 當空頭期", { btcEma: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block(`## 名額②：R89 頂級交易員多空比極端反向空（觀察員2 12/08；${LS_COINS.join("／")} 15 分K 聚日線、多空比 2025-05 起；原本＝波段A 判定用）`, `定義（會前寫死；4 個參數：回看 20 日、EMA50、停損 2×ATR14、持有 3 日）：D 日日末 Binance「頂級交易員持倉多空比」> 前 20 日最高（不含 D）且 D 日收盤 < 該幣日線 EMA50 → D+1 00:00 UTC 第一根 15 分K 開盤市價空；停損 +2×ATR14(日)（1R）；出場＝持有 3 日無條件平倉或先觸停損；每幣 1 張、最多 10 張；成本分級＋費率腿。鄰近 6 組：回看 16／24、停損 1.6／2.4×、持有 2／4 日。另列：鏡像多腿、隨機對照（抽中率 ${(randP * 100).toFixed(1)}%、合格日 ${elig}）、帳戶數比、全體多空比、taker 比、不加 EMA50、BTC<EMA50、成本 ×1.5／×2、滑價。依據：觀察員2 12/08（大戶追多被套＝反向）；公開文獻只有 Dunbar & Owusu-Amoako 2023 摘要（散戶淨空頭能預測報酬、方向期限不明）。`, P, r89, NEIGH, EXTRA, { evName: "訊號", sigName: "成交", ctl: "隨機空若一樣＝只是 <EMA50 做空 β；鏡像多腿若也賺＝多空比有雙向訊號；帳戶數／全體／taker 版若方向一致＝訊號穩、不是挑欄位；不加 EMA50 若更差＝空頭期濾網有用", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp2.audit = audit("R89 基準（回看 20、<EMA50、停損 2×ATR、持 3 日）", OUT.exp2);
  OUT.exp2.elig = elig; OUT.exp2.randP = randP;
  L.push(`R89 基準逐筆（前 60）：${listTrades(base0)}`, "");
  console.log("名額② R89 完成", OUT.exp2.res.ALL.n, elapsed());
}

// ===== 補測①：期權到期週偏多（Plastun、Khomutenko、Bashlai 2022 JRFM；BTC／ETH／SOL 1h 2020 起；不佔名額、不判定）=====
function lastFriday(y, mo) { const d = new Date(Date.UTC(y, mo + 1, 0)); const back = (d.getUTCDay() - 5 + 7) % 7; return Date.UTC(y, mo + 1, 0) - back * D1; }
function expiryWeek(p) {
  const out = []; let nSig = 0, nEnt = 0; const stopK = p.stopK ?? 2, costK = p.costK || 1, dir = p.mirror ? -1 : 1;
  for (const cn of HC) {
    const I = VH.ind[cn], k = H[cn].k, kx = hIdx[cn];
    const fridays = new Set(); for (let y = 2020; y <= 2026; y++) for (let mo = 0; mo < 12; mo++) fridays.add(dk(lastFriday(y, mo)));
    for (let dm = dk(k[0].t) + 20; dm < dk(k.at(-1).t) - 5; dm++) {
      if (dow(dm) !== 1) continue; const dFri = dm + 4, isExp = fridays.has(dFri); if (p.ctl === "nonExp" ? isExp : !isExp) continue;
      if (dm * D1 < hT0) continue;
      const iE = kx.get(dm * D1); if (iE == null) continue; const iD = I.idx.get(dm - 1); if (iD == null || !(I.a14[iD] > 0)) continue; nSig++;
      const e = k[iE].o, rr = stopK * I.a14[iD], st = e - dir * rr, tEnd = dFri * D1 + 8 * H1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) { const b = k[j]; if (j > iE && settleBar(b.t)) { const f2 = lastSettle(cn, b.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; } if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); tx = b.t + H1; why = "停損"; break; } if (b.t + H1 >= tEnd) { ex = b.c; tx = b.t + H1; why = "週五 08:00 平倉"; break; } }
      if (ex == null) continue;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, k[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t, stateH) });
    }
  }
  return { res: segH(out, 3), raw: out, nEv: nSig, nSig: nEnt };
}
const dow = d => (d + 4) % 7;
if (HC.length) {
  L.push("## 補測①：期權到期週偏多（Plastun 2022 JRFM：BTC 衍生品到期週週初買、週末平；原文 2018–2021 日線 48 筆 65%／+2.78%、無成本、無樣本外；BTC／ETH／SOL 1h 2020 起；到期週＝每月最後週五；週一 00:00 UTC 開盤多、週五 08:00 UTC 收盤平、停損 2×ATR14 日；不佔名額、不判定）", "", ...HDR);
  OUT.extra.expiry = {};
  for (const [nm, q] of [["到期週 多", {}], ["　對照：非到期週 多（同做法）", { ctl: "nonExp" }], ["　到期週 鏡像空", { mirror: true }], ["　到期週 成本 ×1.5", { costK: 1.5 }]]) { const r = expiryWeek(q), v = r.res; OUT.extra.expiry[nm.trim()] = { res: v, be: breakEven(r.raw), nEv: r.nEv, month: monthly(v.ALL) }; L.push(row(nm + `（週數 ${r.nEv}、損益兩平 ${breakEven(r.raw)}；${byW(v.ALL)}；分幣 ${byC(v.ALL)}；狀態 ${bySt(v.ALL)}；按年 ${byY(v.ALL)}）`, v)); }
  L.push("", "判讀：到期週與非到期週若平均R 差不多＝沒有到期週效應（只是 BTC 週內漂移）；到期週為正且 2022 後按年仍正、非到期週不正才值得寫成劇本型態（一年只 12 次，永遠進不了正式名額）。", "");
  console.log("補測① 期權到期週完成", elapsed());
}

L.push(`資料工程：12 月 15 分K 日檔 ${JSON.stringify(DEC)}；fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh48 || {}) + "；多空比 " + JSON.stringify(FO.refreshLS48 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日、OI ${Object.keys(OI("BTC")).length} 日（最新 OI 日＝${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.max(...k) * D1) : "無"; })()}）、多空比 ${Object.keys(LS("BTC")).length} 日；BTC 逐次結算費率 ${(SETTLE.BTC || []).length} 筆；1h 日線 ${HC.map(c => `${c} ${H[c].d.length} 日`).join("、")}。`, "");

const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const ex1 = OUT.exp1.extra || {}, ex2 = OUT.exp2.extra || {};
const s1 = `名額① C30 ${nmOf(OUT.exp1)}／審查表 ${OUT.exp1.audit.res}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R、合計 ${OUT.exp1.res.ALL.sumR}R、回撤 ${OUT.exp1.res.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}、共試 ${OUT.exp1.tried} 組合格 ${OUT.exp1.passed} 組；對照 不加壓縮 ${ex1["對照：不加壓縮（純 20 日突破，審查表 B.8）"]?.res.ALL.avgR}R（${ex1["對照：不加壓縮（純 20 日突破，審查表 B.8）"]?.n} 筆）、鏡像 ${ex1["對照：鏡像（壓縮後突破反向做）"]?.res.ALL.avgR}R、擴張確認 ${ex1["擴張確認（D 日真實波幅 ≥1.5×ATR14；HKUST 反證）"]?.res.ALL.avgR}R（${ex1["擴張確認（D 日真實波幅 ≥1.5×ATR14；HKUST 反證）"]?.n} 筆）、BTC<EMA50 子集 ${ex1["子集：BTC<EMA50（空頭期）"]?.res.ALL.avgR}R（${ex1["子集：BTC<EMA50（空頭期）"]?.n} 筆）；長期版 BTC＋ETH＋SOL 2020 起 ${OUT.extra.c30h?.["基準"]?.res.ALL.avgR ?? "未測"}R（${OUT.extra.c30h?.["基準"]?.res.ALL.n ?? 0} 筆、樣本外 ${OUT.extra.c30h?.["基準"]?.res.OOS.avgR ?? "-"}R）；成本 ×1.5 ${ex1["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex1["成本 ×2"]?.res.ALL.avgR}R）`;
const s2 = `名額② R89 ${nmOf(OUT.exp2)}／審查表 ${OUT.exp2.audit.res}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R、合計 ${OUT.exp2.res.ALL.sumR}R、回撤 ${OUT.exp2.res.ALL.dd}%、損益兩平 ${OUT.exp2.be}、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}、共試 ${OUT.exp2.tried} 組合格 ${OUT.exp2.passed} 組；對照 隨機空 ${ex2["對照：<EMA50 日隨機空（同抽中率，審查表 B.8）"]?.res.ALL.avgR}R（${ex2["對照：<EMA50 日隨機空（同抽中率，審查表 B.8）"]?.n} 筆）、鏡像多腿 ${ex2["鏡像多腿（多空比 20 日新低且 >EMA50 做多）"]?.res.ALL.avgR}R（${ex2["鏡像多腿（多空比 20 日新低且 >EMA50 做多）"]?.n} 筆）、帳戶數比 ${ex2["頂級帳戶數比版"]?.res.ALL.avgR}R、全體 ${ex2["全體帳戶多空比版"]?.res.ALL.avgR}R、taker ${ex2["taker 買賣量比日均 20 日新高版"]?.res.ALL.avgR}R、不加 EMA50 ${ex2["不加 EMA50"]?.res.ALL.avgR}R；成本 ×1.5 ${ex2["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex2["成本 ×2"]?.res.ALL.avgR}R）`;
const xp = OUT.extra.expiry || {};
L.push(`結論：${s1}；${s2}；補測① 期權到期週 多 ${xp["到期週 多"]?.res.ALL.n ?? 0} 筆 ${xp["到期週 多"]?.res.ALL.avgR ?? "-"}R（非到期週 ${xp["對照：非到期週 多（同做法）"]?.res.ALL.avgR ?? "-"}R、鏡像空 ${xp["到期週 鏡像空"]?.res.ALL.avgR ?? "-"}R）。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report48.md", L.join("\n"));
await fs.writeFile("lab/results48.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
