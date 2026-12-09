// 策略實驗室 第四十九輪（12/09 會議決議；名額①＝CEO 網上研究 C31 大幣雙向 4h 通道趨勢跟隨（2020 起）、名額②＝去槓桿橫盤只空腿 長史重測（OI 往前補檔，抓不到 2025 以前就降為補測、不佔名額）；補測＝12 月日檔、費率／OI 補到昨天）
// 名額①（C31；CEO 網上研究 12/09；依據 Zarattini／Pagani／Barbon 2025《Catching Crypto Trends》（Concretum：Donchian 多回看期、加空腿後 Sharpe 反而降）、Putri & Sanjaya 2026（BTC 日線 2013 起、含成本與 2022 起未觸碰測試段：多空版風險調整全輸只多版）、Han／Kang／Ryu（2014–2023 全市場：只空腿 Sharpe −0.05）＝三份都說「熊市保護來自空手不是空單」→ 本題是否證題：只空腿要單獨過 A 表才算新價值）：
//   定義（會前寫死；4 個參數：回看 55 根、EMA200、停損 2×ATR14、出場回看 27 根；全部是波段A／黃金波段觀察組現行數字，不另調）：BTC／ETH／SOL 永續 1h 聚 4h；4h 收盤 > 前 55 根最高（不含本根）且收盤 > EMA200 做多；收盤 < 前 55 根最低且收盤 < EMA200 做空 → 下一根 4h 開盤進；停損＝進場 ∓2×ATR14(4h)（1R）；出場＝4h 收盤反向跌破前 27 根最低（多）／突破前 27 根最高（空）→ 下一根開盤平，或先觸停損；每幣同時 1 張、最多 3 張；成本分級（依前一日 30 日均成交額）＋費率腿（逐次結算，持倉跨 00／08／16 UTC 每次都算）。
//   鄰近 6 組：回看 44／66、出場 22／32、停損 1.6／2.4×。另列：只空腿、只多腿、BTC 日線<EMA50 子集（雙向）、BTC<EMA50 只空腿、不加 EMA200、對照 隨機同方向（同幣同筆數、方向只看 EMA200）、成本 ×1.5／×2、停損滑價 0.3%、按年。原本＝波段A（run44 數字）判定用。
// 名額②（去槓桿橫盤只空腿；R82 對照 B 線索、run46 補測② 41 筆 +0.225R 樣本外 13 筆判不了；12/06 決議「大幣樣本外滿 30 筆再測」→ 本輪先把 Binance metrics 日檔往前探（2021-10～2024-01 逐段試抓），抓到才算佔名額）：
//   定義（照 run46 原文，K 線改 1h；5 個參數：橫盤 2%、OI −3%、刺破 0.1%、停損 2%、持有 24h）：D 日（UTC）|收盤漲跌| < 2% 且 D 日末 OI（美元）較 D−1 日末 ≤ −3% → D+1 日內第一根 1h 收盤 < D 日最低 ×(1−0.1%) → 下一根 1h 開盤空；停損＝進場 +2%（1R）；出場＝持有 24 小時收盤平或先觸停損；每幣 1 張；成本分級＋費率腿（逐次結算）。
//   鄰近 6 組：OI 2.4／3.6%、橫盤 1.6／2.4%、停損 1.6／2.4%。另列：只多腿（鏡像：收盤 > D 高做多）、對照 不看 OI（橫盤後跌破就空）、對照 隨機同方向、BTC<EMA50 子集、成本 ×1.5／×2、停損滑價 0.3%、按年。OI 最早日 ≥2025-01 ＝資料沒補到→本題降為補測、不佔名額（結論照 12/06 決議：等樣本）。
// 偏誤交代（審查表 B）：只用已收盤 K；通道與 EMA 只用前面的 4h 根；進場一律用訊號確認後下一根開盤；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；費率腿用實際逐次結算；成本分級（SOL 2020–21 依當時成交額自動落到較高檔）；另列 ×1.5／×2、停損滑價；樣本內 65%／樣本外 35%（1h 資料 2020-05 起切），參數只在樣本內定；各試組數寫在報告；幣池固定 BTC／ETH／SOL（存活者偏差：三幣都還在，無下架問題）；OI 日界用 UTC。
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
const LIST19 = ["BTC", "ETH", "SOL"]; // 本輪只用大幣（1h 2020 起為主場地；15 分K 只做 12 月補檔與狀態）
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
  FO.refresh49 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh49, elapsed());
}
await refreshFO();
// ===== 名額② 前置：OI 往前補檔（BTC／ETH／SOL；探測 metrics 日檔最早可用月，抓到 2025-04-30；只存 [日末 OI(美元), 日高]；順便存多空比 ls）=====
async function extendOI() {
  if (process.env.MOCK) return;
  const probe = ["2021-10-01", "2021-12-01", "2022-01-01", "2022-07-01", "2023-01-01", "2024-01-01"]; let earliest = null;
  const tryDay = async ds => { try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/BTCUSDT/BTCUSDT-metrics-${ds}.zip`, `/tmp/pr-${ds}.zip`); return !!csv; } catch { return false; } };
  for (const ds of probe) { if (await tryDay(ds)) { earliest = ds; break; } }
  if (earliest) { let [y, mo] = earliest.split("-").map(Number); for (let k = 0; k < 12; k++) { mo--; if (mo < 1) { mo = 12; y--; } const ds = `${y}-${String(mo).padStart(2, "0")}-01`; if (await tryDay(ds)) earliest = ds; else break; } }
  console.log("metrics 最早可用", earliest, elapsed());
  FO.oiExtend49 = { earliest, planned: 0, ok: 0, miss: 0, left: 0 };
  if (!earliest) return;
  const d0 = dk(Date.parse(earliest)), d1 = dk(Date.parse("2025-04-30")), jobs = [];
  for (const cn of ["BTC", "ETH", "SOL"]) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; f.ls ||= {}; for (let d = d0; d <= d1; d++) if (f.oi[d] == null) jobs.push([cn, d]); }
  let i = 0, ok = 0, miss = 0; const budget = Date.now() + 9 * 60000;
  const w = async () => { while (i < jobs.length && Date.now() < budget) { const [cn, d] = jobs[i++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/ox-${sym}-${ds}.zip`); if (!csv) { miss++; continue; } const lines = csv.split("\n"); const hdr = lines[0].split(","); const ci = { oi: hdr.indexOf("sum_open_interest_value"), ct: hdr.indexOf("count_toptrader_long_short_ratio"), st: hdr.indexOf("sum_toptrader_long_short_ratio"), cg: hdr.indexOf("count_long_short_ratio"), tk: hdr.indexOf("sum_taker_long_short_vol_ratio") }; if (ci.oi < 0) ci.oi = 3; let lastT = "", last = null, oiLast = NaN, oiMax = 0, tkS = 0, tkN = 0; for (let j = 1; j < lines.length; j++) { const x = lines[j].split(","); if (x.length < 4) continue; const o = +x[ci.oi]; if (o > 0) oiMax = Math.max(oiMax, o); if (ci.tk >= 0) { const tk = +x[ci.tk]; if (tk > 0) { tkS += tk; tkN++; } } if (x[0] >= lastT) { lastT = x[0]; last = x; if (o > 0) oiLast = o; } } if (!(oiLast > 0)) { miss++; continue; } FO.coins[cn].oi[d] = [Math.round(oiLast), Math.round(oiMax)]; if (ci.st >= 0 && last && FO.coins[cn].ls[d] == null) FO.coins[cn].ls[d] = [+(+last[ci.st]).toFixed(3), +(+last[ci.ct]).toFixed(3), +(+last[ci.cg]).toFixed(3), tkN ? +(tkS / tkN).toFixed(3) : NaN]; ok++; } catch { miss++; } } };
  await Promise.all(Array.from({ length: 16 }, w));
  FO.oiExtend49 = { earliest, planned: jobs.length, ok, miss, left: jobs.length - i };
  console.log("OI 往前補檔", FO.oiExtend49, elapsed());
}
await extendOI();
FO.updated = new Date().toISOString();
{ const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (!process.env.MOCK && s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr, OI = cn => (FO.coins[cn] || { oi: {} }).oi;
const oiLast = (cn, d) => { const x = OI(cn)[d]; return x ? x[0] : NaN; };
const oiChg = (cn, d, k = 1) => { const a = oiLast(cn, d), b = oiLast(cn, d - k); return a > 0 && b > 0 ? a / b - 1 : NaN; };
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { fr: {}, oi: {} }; let s = 11 + cn.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let o = 1e9; for (const b of data[cn].d) { const d = dk(b.t); o *= 1 + (r() - 0.5) * 0.2; FO.coins[cn].oi[d] = [Math.round(o), Math.round(o * 1.05)]; FO.coins[cn].fr[d] = +((r() - 0.5) * 0.4).toFixed(4); } } for (const cn of HC) { let o = 1e9, s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (const b of H[cn].d) { const d = dk(b.t); if (OI(cn)[d]) continue; o *= 1 + (r() - 0.5) * 0.2; (FO.coins[cn] ||= { fr: {}, oi: {} }).oi[d] = [Math.round(o), Math.round(o)]; } } }
const LS = cn => (FO.coins[cn] || { ls: {} }).ls || {};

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
const L = ["# 策略實驗室 第四十九輪：C31 大幣雙向 4h 通道趨勢跟隨 2020 起（名額①）＋ 去槓桿橫盤只空腿 長史重測（名額②，OI 往前補檔）＋ 補測（12 月日檔、費率／OI 補檔）", "",
  `產生時間：${OUT.created}；15 分K 幣種 ${coins.length}（list19 ${U19.length} 幣、${MONTHS} 個月＋12 月日檔 ${JSON.stringify(DEC)}）；1 小時K ${HC.map(c => `${c} ${H[c].k.length} 根（${fmtD(H[c].k[0].t)} 起）`).join("、")}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，依前一日 30 日均成交額）＋實際費率腿；每筆風險 1%；原本＝波段A（run44 數字，判定用門檻）；OI 往前補檔 ${JSON.stringify(FO.oiExtend49 || {})}`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：只用已收盤 K；C31 的通道（前 55 根不含本根）與 EMA200、ATR14 都用 4h 已收盤根，訊號根收盤確認後下一根 4h 開盤進；去槓桿橫盤用 UTC 日末 OI（Binance metrics 檔最後一筆）與 D 日已收盤日線，D+1 的 1h 收盤跌破才進、下一根開盤成交；費率腿用實際逐次結算（持倉跨 00／08／16 UTC 每次都算）；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額，SOL 早期自動落到較高檔）；另列 ×1.5／×2 與停損滑價 0.3%；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；幣池固定 BTC／ETH／SOL；各試組數寫在下面。", ""];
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

// ===== 4h 場地（1h 聚 4h；BTC／ETH／SOL 2020 起）=====
const H4D = {};
for (const cn of HC) { const b4 = agg(H[cn].k, H4), c = b4.map(x => x.c); H4D[cn] = { b: b4, c, e200: ema(c, 200), a14: atr(b4, 14) }; }
const h4Idx = {}; for (const cn of HC) { const m = new Map(); H4D[cn].b.forEach((b, i) => m.set(b.t, i)); h4Idx[cn] = m; }
const settle8 = t => t % (8 * H1) === 0;

// ===== 名額①：C31 大幣雙向 4h 通道趨勢跟隨 =====
// p：N(55)、X(27)、stopK(2)、noEma、sideOnly(±1)、bearOnly、random、costK、stopSlip
function c31(p) {
  const N = p.N ?? 55, X = p.X ?? 27, stopK = p.stopK ?? 2, costK = p.costK || 1, stopSlip = p.stopSlip || 0, out = []; let nSig = 0, nEnt = 0;
  for (const cn of HC) {
    const { b, c, e200, a14 } = H4D[cn]; let busy = 0; const rnd = prng(cn.length * 31 + N + X);
    const sigs = [];
    for (let i = 200; i < b.length - 2; i++) {
      if (b[i].t < hT0) continue;
      let hi = -Infinity, lo = Infinity; for (let j = i - N; j < i; j++) { hi = Math.max(hi, b[j].h); lo = Math.min(lo, b[j].l); }
      let dir = 0; if (c[i] > hi && (p.noEma || c[i] > e200[i])) dir = 1; else if (c[i] < lo && (p.noEma || c[i] < e200[i])) dir = -1;
      if (!dir) continue; if (p.sideOnly && dir !== p.sideOnly) continue; if (p.bearOnly && !btcBear(VH, dk(b[i].t))) continue;
      sigs.push([i, dir]);
    }
    const list = p.random ? sigs.map(() => { let i = 200 + Math.floor(rnd() * (b.length - 203)); while (b[i].t < hT0) i = 200 + Math.floor(rnd() * (b.length - 203)); return [i, c[i] > e200[i] ? 1 : -1]; }).sort((x, y) => x[0] - y[0]) : sigs;
    for (const [i, dir] of list) {
      nSig++; if (b[i + 1].t < busy || !(a14[i] > 0)) continue;
      const iE = i + 1, e = b[iE].o, rr = stopK * a14[i], st = e - dir * rr; nEnt++;
      let ex = null, tx = null, why = "", legF = 0, pend = null;
      for (let j = iE; j < b.length; j++) {
        const bar = b[j];
        if (pend) { ex = bar.o; tx = bar.t; why = pend; break; }
        if (j > iE && settle8(bar.t)) { const f2 = lastSettle(cn, bar.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (dir > 0 ? bar.l <= st : bar.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(bar.o, st) : Math.max(bar.o, st)); ex *= 1 - dir * stopSlip; tx = bar.t + H4; why = "停損"; break; }
        if (j > iE && j >= X) { let hh = -Infinity, ll = Infinity; for (let q = j - X; q < j; q++) { hh = Math.max(hh, b[q].h); ll = Math.min(ll, b[q].l); } if (dir > 0 ? bar.c < ll : bar.c > hh) pend = `反向破 ${X} 根`; }
      }
      if (ex == null) continue; busy = tx;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, b[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: b[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(b[iE].t, stateH) });
    }
  }
  return { res: segH(out, 3), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const P = {};
  const NEIGH = [["回看 44 根", { N: 44 }], ["回看 66 根", { N: 66 }], ["出場 22 根", { X: 22 }], ["出場 32 根", { X: 32 }], ["停損 1.6×ATR", { stopK: 1.6 }], ["停損 2.4×ATR", { stopK: 2.4 }]];
  const EXTRA = [["只空腿", { sideOnly: -1 }], ["只多腿", { sideOnly: 1 }], ["子集：BTC 日線<EMA50（雙向）", { bearOnly: true }], ["子集：BTC<EMA50 只空腿", { bearOnly: true, sideOnly: -1 }], ["不加 EMA200", { noEma: true }], ["對照：隨機同方向（同幣同筆數、方向只看 EMA200，審查表 B.8）", { random: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：C31 大幣雙向 4h 通道趨勢跟隨（CEO 網上研究 12/09；BTC／ETH／SOL 1h 聚 4h、2020 起；原本＝波段A 判定用）", "定義（會前寫死；4 個參數：回看 55、EMA200、停損 2×ATR14、出場 27，全部沿用波段A／黃金波段現行數字）：4h 收盤 > 前 55 根最高且 > EMA200 做多；< 前 55 根最低且 < EMA200 做空 → 下一根 4h 開盤進；停損 ∓2×ATR14(4h)（1R）；出場＝4h 收盤反向破前 27 根低／高→下一根開盤平、或停損；每幣 1 張、最多 3 張；成本分級＋逐次結算費率腿。鄰近 6 組：回看 44／66、出場 22／32、停損 1.6／2.4×。另列：只空腿、只多腿、BTC<EMA50 子集、BTC<EMA50 只空腿、不加 EMA200、隨機同方向對照、成本 ×1.5／×2、滑價。依據：Concretum 2025《Catching Crypto Trends》（加空腿 Sharpe 1.58→1.31）、Putri & Sanjaya 2026（多空版風險調整全輸只多版）、Han／Kang／Ryu（只空腿 Sharpe −0.05）＝預設結論是空腿沒邊；只有「只空腿」或「BTC<EMA50 只空腿」單獨過 A 表（樣本外 ≥30、×1.5 不轉負）才算有新價值，多腿只當波段A 的大幣長史驗證（波段A 已上線，不重複上線）。", P, c31, NEIGH, EXTRA, { evName: "訊號", sigName: "成交", ctl: "隨機同方向若和基準差不多＝突破本身沒加值、只是 EMA200 方向 β；只空腿若 ≤0 或 ×1.5 轉負＝空腿結案；不加 EMA200 若更好＝濾網沒用", tail: "；只空腿單獨合格才以新一組虛擬單上線（先推播、董事長可否決）；多腿合格也不另上線" });
  OUT.exp1.audit = audit("C31 基準（55／EMA200／2×ATR／27，雙向）", OUT.exp1);
  const so = OUT.exp1.extra["只空腿"], sb = OUT.exp1.extra["子集：BTC<EMA50 只空腿"];
  for (const [nm, o] of [["C31 只空腿", so], ["C31 BTC<EMA50 只空腿", sb]]) if (o) { const v = o.res; const gates = []; if (v.OOS.n < 30) gates.push(`樣本外 ${v.OOS.n} 筆 <30`); else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) gates.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) gates.push(`回撤 ${v.ALL.dd}% ≥50%`); if (o.be != null && o.be < 1.5) gates.push(`損益兩平 ${o.be} <1.5`); if (o.month.pos * 2 < o.month.months) gates.push(`按月正月數 ${o.month.pos}/${o.month.months} 不到一半（再修）`); } const res = v.OOS.n < 30 ? "判不了" : gates.some(g => /≤0|≥50|<1.5/.test(g)) ? "淘汰" : gates.length ? "再修" : "合格（鄰近未另測、上線前要補）"; o.audit = { res, gates }; const line = `【審查表】${nm}：${res} — 觸發關卡：${gates.length ? gates.join("；") : "無"}；${nm} 判定：${J(o.judge)}`; L.push(line, ""); console.log(line); }
  L.push(`C31 基準逐筆（前 60）：${listTrades(c31({}))}`, "");
  console.log("名額① C31 完成", OUT.exp1.res.ALL.n, elapsed());
}

// ===== 名額②：去槓桿橫盤只空腿 長史重測（1h；OI 日末；BTC／ETH／SOL）=====
// p：oiThr(0.03)、flat(0.02)、buf(0.001)、stopPct(0.02)、holdH(24)、sideOnly(−1)、noOI、random、bearOnly、costK、stopSlip
function dlv(p) {
  const oiThr = p.oiThr ?? 0.03, flat = p.flat ?? 0.02, buf = p.buf ?? 0.001, stopPct = p.stopPct ?? 0.02, holdH = p.holdH ?? 24, costK = p.costK || 1, stopSlip = p.stopSlip || 0, sideOnly = p.sideOnly ?? -1, out = []; let nSig = 0, nEnt = 0;
  for (const cn of HC) {
    const d = H[cn].d, k = H[cn].k; let busy = 0; const rnd = prng(cn.length * 7 + Math.round(oiThr * 1000));
    const days = [];
    for (let i = 31; i < d.length - 2; i++) {
      const day = dk(d[i].t), D = d[i], Dm1 = d[i - 1]; if ((day + 1) * D1 < hT0) continue;
      if (p.random) { if (!isNaN(oiChg(cn, day)) && rnd() < 0.06) days.push(i); continue; }
      const chg = D.c / Dm1.c - 1; if (!(Math.abs(chg) < flat)) continue;
      if (!p.noOI) { const oc = oiChg(cn, day); if (isNaN(oc) || !(oc <= -oiThr)) continue; } else if (isNaN(oiChg(cn, day))) continue;
      if (p.bearOnly && !btcBear(VH, day)) continue;
      days.push(i);
    }
    for (const i of days) {
      const day = dk(d[i].t), D = d[i]; nSig++;
      const i0 = hIdx[cn].get((day + 1) * D1); if (i0 == null) continue;
      let iE = -1, dir = 0; for (let j = i0; j < k.length - 2 && k[j].t < (day + 2) * D1; j++) { if (k[j].c > D.h * (1 + buf)) { dir = 1; iE = j + 1; break; } if (k[j].c < D.l * (1 - buf)) { dir = -1; iE = j + 1; break; } }
      if (iE < 0 || (sideOnly && dir !== sideOnly) || k[iE].t < busy) continue;
      const e = k[iE].o, st = e * (1 - dir * stopPct), rr = e * stopPct, tEnd = k[iE].t + holdH * H1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) {
        const bar = k[j]; if (j > iE && settle8(bar.t)) { const f2 = lastSettle(cn, bar.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (dir > 0 ? bar.l <= st : bar.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(bar.o, st) : Math.max(bar.o, st)); ex *= 1 - dir * stopSlip; tx = bar.t + H1; why = "停損"; break; }
        if (bar.t + H1 >= tEnd) { ex = bar.c; tx = bar.t + H1; why = `時間 ${holdH}h`; break; }
      }
      if (ex == null) continue; busy = tx;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, k[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t, stateH), day });
    }
  }
  return { res: segH(out, 3), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const oiDays = ["BTC", "ETH", "SOL"].map(cn => { const ks = Object.keys(OI(cn)).map(Number); return `${cn} ${ks.length} 日（${ks.length ? fmtD(Math.min(...ks) * D1) : "無"}～${ks.length ? fmtD(Math.max(...ks) * D1) : "無"}）`; }).join("、");
  const oiEarliest = (() => { const ks = Object.keys(OI("BTC")).map(Number); return ks.length ? Math.min(...ks) * D1 : Infinity; })();
  const asSlot = oiEarliest < Date.parse("2025-01-01");
  const P = {};
  const NEIGH = [["OI ≤−2.4%", { oiThr: 0.024 }], ["OI ≤−3.6%", { oiThr: 0.036 }], ["橫盤 1.6%", { flat: 0.016 }], ["橫盤 2.4%", { flat: 0.024 }], ["停損 1.6%", { stopPct: 0.016 }], ["停損 2.4%", { stopPct: 0.024 }]];
  const EXTRA = [["鏡像：只多腿（收盤 > D 高做多）", { sideOnly: 1 }], ["對照：不看 OI（橫盤後跌破就空，審查表 B.8）", { noOI: true }], ["對照：隨機日 空（有 OI 資料的日子隨機抽，同做法）", { random: true }], ["子集：BTC<EMA50（空頭期）", { bearOnly: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block(`## 名額②：去槓桿橫盤只空腿 長史重測（BTC／ETH／SOL 1h；OI 資料 ${oiDays}；${asSlot ? "OI 已補到 2025 以前＝佔名額、正式判定" : "OI 沒補到 2025 以前＝降為補測、不佔名額、結論照 12/06 決議等樣本"}；原本＝波段A 判定用）`, "定義（照 run46 補測② 原文、K 線改 1h；5 個參數：橫盤 2%、OI −3%、刺破 0.1%、停損 2%、持有 24h）：D 日（UTC）|收盤漲跌| < 2% 且 D 日末 OI（美元）較 D−1 ≤ −3% → D+1 日內第一根 1h 收盤 < D 日最低 ×(1−0.1%) → 下一根 1h 開盤空；停損 +2%（1R）；出場＝24 小時收盤平或停損；每幣 1 張；成本分級＋逐次結算費率腿。鄰近 6 組：OI 2.4／3.6%、橫盤 1.6／2.4%、停損 1.6／2.4%。另列：只多腿鏡像、不看 OI 對照、隨機日對照、BTC<EMA50 子集、成本 ×1.5／×2、滑價。依據：run46 補測②（2025-05 起 41 筆 53.7%／+0.225R／回撤 7.7%、樣本外 13 筆判不了）；CryptoQuant 槓桿沖洗（12/04 備查：OI 日變化 −2σ 後 30 日報酬與基準沒差＝去槓桿本身無方向，所以要配「橫盤後跌破」才有題）。", P, dlv, NEIGH, EXTRA, { evName: "訊號日", sigName: "成交", ctl: "不看 OI 若和基準差不多＝OI 條件沒加值、只是橫盤跌破；隨機日空若差不多＝只是空頭 β；只多腿若也正＝不是方向訊號、是波動", tail: asSlot ? "；合格才以新一組虛擬單上線（先推播、董事長可否決）" : "；本題降為補測，不判上線" });
  OUT.exp2.audit = audit("去槓桿橫盤只空腿（橫盤 2%、OI −3%、停損 2%、24h）", OUT.exp2);
  OUT.exp2.asSlot = asSlot; OUT.exp2.oiDays = oiDays;
  L.push(`去槓桿橫盤只空腿 逐筆（前 60）：${listTrades(dlv({}))}`, "");
  console.log("名額② 去槓桿橫盤 完成", OUT.exp2.res.ALL.n, elapsed());
}

L.push(`資料工程：12 月 15 分K 日檔 ${JSON.stringify(DEC)}；fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh49 || {}) + "；OI 往前補檔 " + JSON.stringify(FO.oiExtend49 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日、OI ${Object.keys(OI("BTC")).length} 日（最早 ${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.min(...k) * D1) : "無"; })()}、最新 ${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.max(...k) * D1) : "無"; })()}）、多空比 ${Object.keys(LS("BTC")).length} 日；BTC 逐次結算費率 ${(SETTLE.BTC || []).length} 筆；1h 日線 ${HC.map(c => `${c} ${H[c].d.length} 日`).join("、")}；4h ${HC.map(c => `${c} ${H4D[c].b.length} 根`).join("、")}。`, "");

const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const ex1 = OUT.exp1.extra || {}, ex2 = OUT.exp2.extra || {};
const f = o => o ? `${o.res.ALL.avgR}R（${o.n} 筆、樣本外 ${o.res.OOS.n} 筆 ${o.res.OOS.avgR}R、損益兩平 ${o.be}${o.audit ? "、審查表 " + o.audit.res : ""}）` : "未測";
const s1 = `名額① C31 雙向基準 ${nmOf(OUT.exp1)}／審查表 ${OUT.exp1.audit.res}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R、合計 ${OUT.exp1.res.ALL.sumR}R、回撤 ${OUT.exp1.res.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}、共試 ${OUT.exp1.tried} 組合格 ${OUT.exp1.passed} 組；只空腿 ${f(ex1["只空腿"])}；只多腿 ${f(ex1["只多腿"])}；BTC<EMA50 雙向 ${f(ex1["子集：BTC 日線<EMA50（雙向）"])}；BTC<EMA50 只空腿 ${f(ex1["子集：BTC<EMA50 只空腿"])}；不加 EMA200 ${ex1["不加 EMA200"]?.res.ALL.avgR}R；隨機同方向 ${ex1["對照：隨機同方向（同幣同筆數、方向只看 EMA200，審查表 B.8）"]?.res.ALL.avgR}R；成本 ×1.5 ${ex1["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex1["成本 ×2"]?.res.ALL.avgR}R）`;
const s2 = `名額② 去槓桿橫盤只空腿 ${OUT.exp2.asSlot ? "" : "（降為補測）"}${nmOf(OUT.exp2)}／審查表 ${OUT.exp2.audit.res}（OI ${OUT.exp2.oiDays}；全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R、合計 ${OUT.exp2.res.ALL.sumR}R、回撤 ${OUT.exp2.res.ALL.dd}%、損益兩平 ${OUT.exp2.be}、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}、共試 ${OUT.exp2.tried} 組合格 ${OUT.exp2.passed} 組；只多腿 ${ex2["鏡像：只多腿（收盤 > D 高做多）"]?.res.ALL.avgR}R（${ex2["鏡像：只多腿（收盤 > D 高做多）"]?.n} 筆）、不看 OI ${ex2["對照：不看 OI（橫盤後跌破就空，審查表 B.8）"]?.res.ALL.avgR}R（${ex2["對照：不看 OI（橫盤後跌破就空，審查表 B.8）"]?.n} 筆）、隨機日空 ${ex2["對照：隨機日 空（有 OI 資料的日子隨機抽，同做法）"]?.res.ALL.avgR}R、BTC<EMA50 ${ex2["子集：BTC<EMA50（空頭期）"]?.res.ALL.avgR}R（${ex2["子集：BTC<EMA50（空頭期）"]?.n} 筆）；成本 ×1.5 ${ex2["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex2["成本 ×2"]?.res.ALL.avgR}R）`;
L.push(`結論：${s1}；${s2}。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report49.md", L.join("\n"));
await fs.writeFile("lab/results49.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
