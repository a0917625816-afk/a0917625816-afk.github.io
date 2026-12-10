// 策略實驗室 第五十輪（12/10 會議決議；主題＝OI 長史資料紅利：去槓桿接多家族一次做完；名額①＝R62 費率負＋OI 增 隔日多 長史版、名額②＝R95 費率極低分位＋空頭回補確認多（觀察員2 12/10）；補測＝季度基差資料探測與狀態濾網預覽（CEO 網上研究 12/09 BIS《Crypto Carry》）、R89 BTC 頂級交易員多空比長史統計欄、12 月日檔與費率／OI 補到昨天）
// 名額①（R62；觀察員2 11/30，12/01 run41 統計欄因 OI 只有 2025-05 起「樣本外永遠湊不到 30」結案不排；12/09 run49 OI 已補到 BTC 2020-10／ETH、SOL 2021-12 ＝ 全新資料家族，重開一次、只做一次）：
//   定義（照 queue 原文；3 個參數：OI +1.5%、收盤 ≥ 前 5 日最低收盤 ×1.02、停損 3%／停利 4%／持有 3 日）：D 日（UTC）費率日合計 <0 且 D 日末 OI（美元）較 D−1 ≥ +1.5% 且 D 收盤 ≥ 前 5 日最低收盤 ×1.02 → D+1 第一根 1h 開盤做多；停損 −3%（1R）；出場＝先碰 +4%（限價）、或持有 72 小時收盤平、或停損；每幣 1 張、最多 3 張；成本分級＋逐次結算費率腿。
//   鄰近 6 組：OI 1.2／1.8%、停損 2.4／3.6%、停利 3.2／4.8%。另列：不看 OI、不看費率、對照 隨機日多、BTC<EMA50 子集、BTC>EMA50 子集、成本 ×1.5／×2、停損滑價 0.3%、按年。原本＝波段A（run44 數字，與 run49 一致；queue 原寫「原本＝日內」，大幣 1h 場地統一用波段A）。
// 名額②（R95；觀察員2 12/10；4 個參數：費率分位 10%、OI −3%、停損 2×ATR14(日)、持有 3 日）：D 日費率日合計 ≤ 過去 180 日（不含 D）費率的第 10 百分位 且 D 收盤 > D−1 最高 且 D 日末 OI 較 D−1 ≤ −3%（空頭回補確認）→ D+1 第一根 1h 開盤做多；停損 −2×ATR14(日，D 日值)（1R）；出場＝持有 72 小時收盤平、或停損、或提前出場（某日 UTC 日末：該日費率 ≥ 180 日中位數 且 該日收盤 < 前一日最低 → 下一根 1h 開盤平）。
//   鄰近 6 組：分位 8／12%、OI −2.4／−3.6%、停損 1.6／2.4×。另列：不看 OI、不看費率分位、對照 隨機日多、BTC<EMA50 子集、成本 ×1.5／×2、停損滑價 0.3%、按年。原本＝波段A。
// 補測①（不佔名額；季度基差）：探測 data.binance.vision 的 USDT 交割合約（BTCUSDT_YYMMDD，季末最後一個週五）1d 月檔能否下載；能→算「本季合約收盤÷永續日收盤−1」年化（到期前 ≥10 天用本季、否則下一季）、滾動 365 日分位；把 C31 只多腿（＝波段A 大幣長史版）按基差五分位拆開，並另列「基差 ≥80 分位不開新多」與「逆價差（≤0）子集」；只看數字、不判上線。
// 補測②（不佔名額；R89 BTC 長史統計欄）：BTC 頂級交易員持倉多空比（fo-daily.json ls[0]）> 前 20 日最高 且 收盤 < 日線 EMA50 → D+1 第一根 1h 開盤空；停損 +2×ATR14(日)；持有 72 小時；只報數字（run48 10 幣版已淘汰結案，這裡只看 2020-10 起的 BTC 長史有沒有不同）。
// 偏誤交代（審查表 B）：只用已收盤 K；D 日條件全部用 UTC 日末（OI＝metrics 檔最後一筆、費率＝當日結算合計、多空比＝日末），D+1 第一根 1h 開盤才進；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；停利限價＝停利價或該根開盤較好者；費率腿逐次結算（持倉跨 00／08／16 UTC 每次都算）；成本分級（依前一日 30 日均成交額）；另列 ×1.5／×2 與停損滑價；樣本內 65%／樣本外 35%（1h 資料 2020-05 起切），參數只在樣本內定；幣池固定 BTC／ETH／SOL（都還在，無下架問題）；各試組數寫在報告。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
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
  FO.refresh50 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh50, elapsed());
}
await refreshFO();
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



// ===== MOCK：1h 場地的費率／多空比補假資料（正式跑不會進來）=====
if (process.env.MOCK) { for (const cn of HC) { let s = 17 + cn.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const f = FO.coins[cn] ||= { fr: {}, oi: {} }; f.ls ||= {}; for (const b of H[cn].d) { const d = dk(b.t); if (f.fr[d] == null) f.fr[d] = +((r() - 0.5) * 0.06).toFixed(4); if (f.ls[d] == null) f.ls[d] = [+(1 + (r() - 0.5) * 0.6).toFixed(3), 1, 1, 1]; } } }

// ===== 補測①：季度基差（USDT 交割合約 BTCUSDT_YYMMDD 1d 月檔探測）=====
function lastFriday(y, mo) { const d = new Date(Date.UTC(y, mo + 1, 0)); const back = (d.getUTCDay() - 5 + 7) % 7; return Date.UTC(y, mo, d.getUTCDate() - back); }
const QEXP = []; for (let y = 2020; y <= 2026; y++) for (const mo of [2, 5, 8, 11]) { const t = lastFriday(y, mo) + 8 * H1; if (t >= Date.parse("2020-12-01")) QEXP.push(t); }
const BASIS = { probe: {}, days: 0, contracts: 0, series: new Map() }; // day → { b(年化%), raw, sym }
async function loadBasis() {
  const closes = {}; // sym → Map(day → close)
  let okF = 0, missF = 0; const jobs = [];
  for (const tExp of QEXP) { const ds = new Date(tExp); const sym = `BTCUSDT_${String(ds.getUTCFullYear()).slice(2)}${String(ds.getUTCMonth() + 1).padStart(2, "0")}${String(ds.getUTCDate()).padStart(2, "0")}`; closes[sym] = new Map(); for (let k = 8; k >= 0; k--) { const m = new Date(Date.UTC(ds.getUTCFullYear(), ds.getUTCMonth() - k, 1)); if (m.getTime() > Date.now()) continue; jobs.push([sym, m.toISOString().slice(0, 7), tExp]); } }
  let i = 0; const budget = Date.now() + 4 * 60000;
  const w = async () => { while (i < jobs.length && Date.now() < budget) { const [sym, ym] = jobs[i++]; try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/1d/${sym}-1d-${ym}.zip`, `/tmp/q-${sym}-${ym}.zip`); if (!csv) { missF++; continue; } okF++; for (const b of parseK(csv)) closes[sym].set(dk(b.t), b.c); } catch { missF++; } } };
  if (process.env.MOCK) { let s = 9; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (const tExp of QEXP) { const sym = "M" + tExp; closes[sym] = new Map(); for (let d = dk(tExp) - 180; d < dk(tExp); d++) { const i = H.BTC && hIdx.BTC.get(d * D1); if (i != null) closes[sym].set(d, H.BTC.k[i].c * (1 + (r() - 0.3) * 0.05)); } } okF = QEXP.length; }
  else await Promise.all(Array.from({ length: 12 }, w));
  BASIS.probe = { planned: jobs.length, ok: okF, miss: missF, left: jobs.length - i };
  const perpD = H.BTC ? H.BTC.d : []; const expOf = {}; for (const tExp of QEXP) expOf[process.env.MOCK ? "M" + tExp : `BTCUSDT_${new Date(tExp).toISOString().slice(2, 10).replace(/-/g, "")}`] = tExp;
  for (const b of perpD) { const day = dk(b.t); let pick = null; for (const [sym, tExp] of Object.entries(expOf)) { const dte = (tExp - b.t) / D1; if (dte < 10) continue; const c = closes[sym]?.get(day); if (!(c > 0)) continue; if (!pick || dte < pick.dte) pick = { sym, dte, c }; } if (!pick) continue; const raw = pick.c / b.c - 1, ann = raw * 365 / pick.dte * 100; BASIS.series.set(day, { b: +ann.toFixed(2), raw: +(raw * 100).toFixed(3), sym: pick.sym }); }
  BASIS.days = BASIS.series.size; BASIS.contracts = Object.values(closes).filter(m => m.size).length;
  // 滾動 365 日分位（不含當日）
  const days = [...BASIS.series.keys()].sort((a, b) => a - b), vals = days.map(d => BASIS.series.get(d).b);
  for (let i = 0; i < days.length; i++) { const lo = Math.max(0, i - 365); let n = 0, below = 0; for (let j = lo; j < i; j++) { n++; if (vals[j] < vals[i]) below++; } BASIS.series.get(days[i]).pct = n >= 180 ? +(below / n * 100).toFixed(1) : NaN; }
  console.log("季度基差", BASIS.probe, "日數", BASIS.days, "合約", BASIS.contracts, elapsed());
}
await loadBasis();
const basisAt = day => BASIS.series.get(day - 1) || null; // 用前一日（已收盤）的基差
const basisBucket = day => { const x = basisAt(day); if (!x) return "無基差資料"; if (x.b <= 0) return "逆價差 ≤0"; if (isNaN(x.pct)) return "分位未滿 180 日"; return x.pct >= 80 ? "≥80 分位（過熱）" : x.pct >= 60 ? "60–80" : x.pct >= 40 ? "40–60" : x.pct >= 20 ? "20–40" : "<20 分位"; };

const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, h1: Object.fromEntries(HC.map(c => [c, H[c].k.length])), dec: DEC, exp1: {}, exp2: {}, extra: {}, basis: BASIS.probe };
const L = ["# 策略實驗室 第五十輪：R62 費率負＋OI 增 隔日多 長史版（名額①）＋ R95 費率極低分位＋空頭回補確認多（名額②）＋ 補測（季度基差資料探測與濾網預覽、R89 BTC 多空比長史統計欄、12 月日檔與費率／OI 補檔）", "",
  `產生時間：${OUT.created}；15 分K 幣種 ${coins.length}（list19 ${U19.length} 幣、${MONTHS} 個月＋12 月日檔 ${JSON.stringify(DEC)}）；1 小時K ${HC.map(c => `${c} ${H[c].k.length} 根（${fmtD(H[c].k[0].t)} 起）`).join("、")}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，依前一日 30 日均成交額）＋實際費率腿；每筆風險 1%；原本＝波段A（run44 數字，判定用門檻）；OI 日數 ${["BTC", "ETH", "SOL"].map(cn => `${cn} ${Object.keys(OI(cn)).length}`).join("、")}；季度基差探測 ${JSON.stringify(BASIS.probe)}（基差日數 ${BASIS.days}、合約 ${BASIS.contracts}）`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：只用已收盤 K；D 日條件全部用 UTC 日末（OI＝metrics 檔最後一筆、費率＝當日結算合計、多空比＝日末），D+1 第一根 1h 開盤才進；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；停利限價＝停利價或該根開盤較好者；費率腿逐次結算；成本分級；另列 ×1.5／×2 與停損滑價 0.3%；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；幣池固定 BTC／ETH／SOL；季度基差用前一日（已收盤）的值；各試組數寫在下面。", ""];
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


// ===== 共用：日線訊號引擎（D 日 UTC 日末條件 → D+1 第一根 1h 開盤進；BTC／ETH／SOL 1h 場地）=====
// cfg：sig(cn, i, day, I) → bool；dir ±1；stopPct 或 stopK(×ATR14 日)；tpPct（限價，可無）；holdH；early(cn, dayIdx, I) → bool（UTC 日末檢查、下一根 1h 開盤平）
// p：random（隨機日對照，抽中率 pRand）、bearOnly／bullOnly（BTC 日線 EMA50 子集）、costK、stopSlip、sideLabel
function dayEngine(p, cfg) {
  const costK = p.costK || 1, stopSlip = p.stopSlip || 0, dir = cfg.dir, out = []; let nSig = 0, nEnt = 0;
  for (const cn of HC) {
    const d = H[cn].d, k = H[cn].k, I = VH.ind[cn]; let busy = 0; const rnd = prng(cn.length * 13 + (cfg.seed || 1));
    for (let i = 200; i < d.length - 2; i++) {
      const day = dk(d[i].t); if ((day + 1) * D1 < hT0) continue;
      if (isNaN(oiChg(cn, day)) || isNaN(frAt(cn, day))) continue; // 只在有 OI 與費率資料的日子評估（對照組同條件）
      if (p.random ? !(rnd() < (p.pRand || 0.04)) : !cfg.sig(cn, i, day, I, p)) continue;
      if (p.bearOnly && !btcBear(VH, day)) continue; if (p.bullOnly && btcBear(VH, day)) continue;
      nSig++;
      const iE = hIdx[cn].get((day + 1) * D1); if (iE == null || iE >= k.length - 2 || k[iE].t < busy) continue;
      const e = k[iE].o, rr = cfg.stopK ? (p.stopK ?? cfg.stopK) * I.a14[i] : e * (p.stopPct ?? cfg.stopPct); if (!(rr > 0)) continue;
      const st = e - dir * rr, tpP = p.tpPct ?? cfg.tpPct, tp = tpP ? e * (1 + dir * tpP) : null, holdH = p.holdH ?? cfg.holdH, tEnd = k[iE].t + holdH * H1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) {
        const bar = k[j];
        if (j > iE && bar.t % D1 === 0 && cfg.early && !p.noEarly) { const pd = dk(bar.t) - 1, pi = I.idx.get(pd); if (pi != null && cfg.early(cn, pi, I, p)) { ex = bar.o; tx = bar.t; why = "提前出場"; break; } }
        if (j > iE && settle8(bar.t)) { const f2 = lastSettle(cn, bar.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (dir > 0 ? bar.l <= st : bar.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(bar.o, st) : Math.max(bar.o, st)); ex *= 1 - dir * stopSlip; tx = bar.t + H1; why = "停損"; break; }
        if (tp != null && (dir > 0 ? bar.h >= tp : bar.l <= tp)) { ex = j === iE ? tp : (dir > 0 ? Math.max(bar.o, tp) : Math.min(bar.o, tp)); tx = bar.t + H1; why = `停利 ${(tpP * 100).toFixed(1)}%`; break; }
        if (bar.t + H1 >= tEnd) { ex = bar.c; tx = bar.t + H1; why = `時間 ${holdH}h`; break; }
      }
      if (ex == null) continue; busy = tx;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, k[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t, stateH), day, basis: basisBucket(day + 1) });
    }
  }
  return { res: segH(out, 3), raw: out, nEv: nSig, nSig: nEnt };
}
const lo5 = (I, i) => { let m = Infinity; for (let j = i - 5; j < i; j++) m = Math.min(m, I.c[j]); return m; };
// 費率 180 日分位（不含 D）與中位數
const frPctCache = {};
function frPct(cn, day) { const key = cn + ":" + day; if (frPctCache[key]) return frPctCache[key]; const v = frAt(cn, day); const a = []; for (let d = day - 180; d < day; d++) { const x = frAt(cn, d); if (!isNaN(x)) a.push(x); } if (a.length < 120) return frPctCache[key] = { pct: NaN, med: NaN }; a.sort((x, y) => x - y); let below = 0; for (const x of a) if (x < v) below++; return frPctCache[key] = { pct: below / a.length * 100, med: a[Math.floor(a.length / 2)] }; }

// ===== 名額①：R62 費率負＋OI 增 隔日多 長史版 =====
const R62 = { dir: 1, stopPct: 0.03, tpPct: 0.04, holdH: 72, seed: 62, sig: (cn, i, day, I, p) => (p.noFr || frAt(cn, day) < 0) && (p.noOI || oiChg(cn, day) >= (p.oiThr ?? 0.015)) && I.c[i] >= lo5(I, i) * 1.02 };
{
  const fn = p => dayEngine(p, R62);
  const NEIGH = [["OI ≥+1.2%", { oiThr: 0.012 }], ["OI ≥+1.8%", { oiThr: 0.018 }], ["停損 2.4%", { stopPct: 0.024 }], ["停損 3.6%", { stopPct: 0.036 }], ["停利 3.2%", { tpPct: 0.032 }], ["停利 4.8%", { tpPct: 0.048 }]];
  const EXTRA = [["對照：不看 OI（費率負＋收盤條件，審查表 B.8）", { noOI: true }], ["對照：不看費率（OI 增＋收盤條件）", { noFr: true }], ["對照：隨機日 多（有 OI／費率資料的日子隨機抽 4%、同停損停利）", { random: true }], ["子集：BTC<EMA50（空頭期）", { bearOnly: true }], ["子集：BTC>EMA50（多頭期）", { bullOnly: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：R62 費率負＋OI 增 隔日多 長史版（觀察員2 11/30；BTC／ETH／SOL 1h 場地、OI 2020-10／2021-12 起；原本＝波段A 判定用）", "定義（照 queue 原文；3 個參數：OI +1.5%、收盤 ≥ 前 5 日最低收盤 ×1.02、停損 3%／停利 4%／持有 3 日）：D 日費率日合計 <0 且 D 日末 OI 較 D−1 ≥ +1.5% 且 D 收盤 ≥ 前 5 日最低收盤 ×1.02 → D+1 第一根 1h 開盤做多；停損 −3%（1R）；出場＝先碰 +4%（限價）、或持有 72 小時收盤平、或停損；每幣 1 張、最多 3 張；成本分級＋逐次結算費率腿。鄰近 6 組：OI 1.2／1.8%、停損 2.4／3.6%、停利 3.2／4.8%。另列：不看 OI、不看費率、隨機日對照、BTC<EMA50／>EMA50 子集、成本 ×1.5／×2、滑價。依據：12/01 run41 統計欄（2025-05 起 22 次、樣本外湊不到 30 結案）；12/09 run49 OI 補到 2020-10 後重開一次、只做一次（去槓桿接多家族 11/19 降級維持，本題是家族的「有資料版」否證）。", {}, fn, NEIGH, EXTRA, { evName: "訊號日", sigName: "成交", ctl: "不看 OI／不看費率若和基準差不多＝該條件沒加值；隨機日多若差不多＝只是多頭 β；BTC<EMA50 子集單獨正才對現況有用", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp1.audit = audit("R62 費率負＋OI 增 隔日多（OI +1.5%、×1.02、停損 3%、停利 4%、72h）", OUT.exp1);
  L.push(`R62 逐筆（前 60）：${listTrades(fn({}))}`, "");
  console.log("名額① R62 完成", OUT.exp1.res.ALL.n, elapsed());
}

// ===== 名額②：R95 費率極低分位＋空頭回補確認多（觀察員2 12/10）=====
const R95 = { dir: 1, stopK: 2, holdH: 72, seed: 95, sig: (cn, i, day, I, p) => { if (!(I.c[i] > I.d[i - 1].h)) return false; if (!p.noOI && !(oiChg(cn, day) <= -(p.oiThr ?? 0.03))) return false; if (p.noFr) return true; const q = frPct(cn, day); return !isNaN(q.pct) && q.pct <= (p.frQ ?? 10); }, early: (cn, pi, I) => { const day = dk(I.d[pi].t), q = frPct(cn, day); return !isNaN(q.med) && frAt(cn, day) >= q.med && I.c[pi] < I.d[pi - 1].l; } };
{
  const fn = p => dayEngine(p, R95);
  const NEIGH = [["分位 8%", { frQ: 8 }], ["分位 12%", { frQ: 12 }], ["OI ≤−2.4%", { oiThr: 0.024 }], ["OI ≤−3.6%", { oiThr: 0.036 }], ["停損 1.6×ATR", { stopK: 1.6 }], ["停損 2.4×ATR", { stopK: 2.4 }]];
  const EXTRA = [["對照：不看 OI（費率分位＋收盤>前日高，審查表 B.8）", { noOI: true }], ["對照：不看費率分位（OI 降＋收盤>前日高）", { noFr: true }], ["對照：隨機日 多（有 OI／費率資料的日子隨機抽 4%、同停損）", { random: true }], ["不用提前出場（純 72h）", { noEarly: true }], ["子集：BTC<EMA50（空頭期）", { bearOnly: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block("## 名額②：R95 費率極低分位＋空頭回補確認多（觀察員2 12/10；BTC／ETH／SOL 1h 場地；原本＝波段A 判定用）", "定義（會前寫死；4 個參數：費率分位 10%、OI −3%、停損 2×ATR14(日)、持有 3 日）：D 日費率日合計 ≤ 過去 180 日（不含 D）的第 10 百分位 且 D 收盤 > D−1 最高 且 D 日末 OI 較 D−1 ≤ −3% → D+1 第一根 1h 開盤做多；停損 −2×ATR14(日)（1R）；出場＝持有 72 小時收盤平、或停損、或提前出場（某日日末：費率 ≥ 180 日中位數 且 收盤 < 前一日最低 → 下一根 1h 開盤平）。鄰近 6 組：分位 8／12%、OI −2.4／−3.6%、停損 1.6／2.4×。另列：不看 OI、不看費率分位、隨機日對照、不用提前出場、BTC<EMA50 子集、成本 ×1.5／×2、滑價。依據：觀察員2 12/10（BTC 幣安費率 12/7 創六個月最負、空頭擁擠＝反彈燃料；Santiment／Coin Edition 2026-12）；與 R83 費率翻負擠空多家族同向、本題多了「OI 降＝空頭回補確認」。", {}, fn, NEIGH, EXTRA, { evName: "訊號日", sigName: "成交", ctl: "不看 OI 若差不多＝OI 降沒加值；不看費率分位若差不多＝只是突破前日高；隨機日多若差不多＝只是多頭 β", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp2.audit = audit("R95 費率 ≤10 分位＋收盤>前日高＋OI −3%（2×ATR、72h）", OUT.exp2);
  L.push(`R95 逐筆（前 60）：${listTrades(fn({}))}`, "");
  console.log("名額② R95 完成", OUT.exp2.res.ALL.n, elapsed());
}

// ===== 補測①：季度基差狀態濾網預覽（套 C31 只多腿＝波段A 大幣長史版；只看數字不判上線）=====
function c31(p) {
  const N = 55, X = 27, stopK = 2, costK = p.costK || 1, out = []; let nSig = 0, nEnt = 0;
  for (const cn of HC) {
    const { b, c, e200, a14 } = H4D[cn]; let busy = 0;
    for (let i = 200; i < b.length - 2; i++) {
      if (b[i].t < hT0) continue;
      let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, b[j].h);
      if (!(c[i] > hi && c[i] > e200[i])) continue; nSig++;
      const day = dk(b[i].t), bk = basisBucket(day + 1);
      if (p.noHot && bk === "≥80 分位（過熱）") continue; if (p.onlyBack && bk !== "逆價差 ≤0") continue;
      if (b[i + 1].t < busy || !(a14[i] > 0)) continue;
      const iE = i + 1, e = b[iE].o, rr = stopK * a14[i], st = e - rr; nEnt++;
      let ex = null, tx = null, why = "", legF = 0, pend = null;
      for (let j = iE; j < b.length; j++) {
        const bar = b[j]; if (pend) { ex = bar.o; tx = bar.t; why = pend; break; }
        if (j > iE && settle8(bar.t)) { const f2 = lastSettle(cn, bar.t); if (!isNaN(f2)) legF += -f2 / 100 * e / rr; }
        if (bar.l <= st) { ex = j === iE ? st : Math.min(bar.o, st); tx = bar.t + H4; why = "停損"; break; }
        if (j > iE && j >= X) { let ll = Infinity; for (let q = j - X; q < j; q++) ll = Math.min(ll, b[q].l); if (bar.c < ll) pend = `反向破 ${X} 根`; }
      }
      if (ex == null) continue; busy = tx;
      const legP = (ex - e) / rr, costR = tieredCost(cn, b[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: b[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: "多", state: stateAt(b[iE].t, stateH), basis: bk });
    }
  }
  return { res: segH(out, 3), raw: out, nEv: nSig, nSig: nEnt };
}
{
  L.push("## 補測①：季度基差狀態濾網預覽（CEO 網上研究 12/09，BIS WP 1087《Crypto Carry》；不佔名額、只看數字）", "", `資料探測：USDT 交割合約 1d 月檔 ${JSON.stringify(BASIS.probe)}；基差日數 ${BASIS.days}、合約數 ${BASIS.contracts}${BASIS.days ? `；最近一日 ${(() => { const ks = [...BASIS.series.keys()]; const d = Math.max(...ks); const x = BASIS.series.get(d); return `${fmtD(d * D1)} 年化 ${x.b}%（原始 ${x.raw}%、${x.sym}、分位 ${x.pct}）`; })()}` : "；抓不到＝本題停在資料工程，下期不再排"}`, "");
  if (BASIS.days >= 365) {
    const base = c31({}), hot = c31({ noHot: true }), back = c31({ onlyBack: true });
    const bucket = {}; for (const x of base.raw) { const v = bucket[x.basis] ||= { n: 0, w: 0, s: 0 }; v.n++; if (x.R > 0) v.w++; v.s += x.R; }
    L.push(`C31 只多腿（波段A 大幣長史版）基準：全期 ${base.res.ALL.n} 筆、勝率 ${base.res.ALL.win}%、平均 ${base.res.ALL.avgR}R、回撤 ${base.res.ALL.dd}%（樣本內 ${base.res.IS.n} 筆 ${base.res.IS.avgR}R／樣本外 ${base.res.OOS.n} 筆 ${base.res.OOS.avgR}R）`, `按基差桶（前一日年化基差的滾動 365 日分位）：${Object.entries(bucket).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} 筆／${(v.w / v.n * 100).toFixed(1)}%／${(v.s / v.n).toFixed(3)}R`).join("；")}`, `濾網「基差 ≥80 分位不開新多」：全期 ${hot.res.ALL.n} 筆、勝率 ${hot.res.ALL.win}%、平均 ${hot.res.ALL.avgR}R、回撤 ${hot.res.ALL.dd}%（樣本內 ${hot.res.IS.win}%／${hot.res.IS.avgR}R／${hot.res.IS.dd}%、樣本外 ${hot.res.OOS.win}%／${hot.res.OOS.avgR}R／${hot.res.OOS.dd}%）；對基準判定：${J(judge(base.res, hot.res))}`, `子集「逆價差（基差 ≤0）才開多」：全期 ${back.res.ALL.n} 筆、勝率 ${back.res.ALL.win}%、平均 ${back.res.ALL.avgR}R、回撤 ${back.res.ALL.dd}%（樣本外 ${back.res.OOS.n} 筆 ${back.res.OOS.avgR}R）`, "判讀：濾網要同時過鐵律（相對 C31 只多腿基準）且過熱桶單獨明顯差，才值得下期對波段A 40 幣正式回測（佔名額）；否則結案。", "");
    OUT.extra.basis = { base: base.res, hot: hot.res, back: back.res, bucket };
  } else L.push("基差日數不足 365（或抓不到），不做濾網預覽。", "");
  console.log("補測① 季度基差 完成", elapsed());
}

// ===== 補測②：R89 BTC 頂級交易員多空比長史統計欄（只報數字）=====
{
  const lsAt = (cn, d) => { const x = LS(cn)[d]; return x ? x[0] : NaN; };
  const R89 = { dir: -1, stopK: 2, holdH: 72, seed: 89, sig: (cn, i, day, I) => { if (cn !== "BTC") return false; const v = lsAt(cn, day); if (!(v > 0) || !(I.c[i] < I.e50[i])) return false; let mx = -Infinity, n = 0; for (let d = day - 20; d < day; d++) { const x = lsAt(cn, d); if (x > 0) { n++; mx = Math.max(mx, x); } } return n >= 15 && v > mx; } };
  const r = dayEngine({}, R89), v = r.res, m = monthly(v.ALL);
  L.push("## 補測②：R89 BTC 頂級交易員多空比 20 日新高＋<EMA50 → 隔日空（長史統計欄；run48 10 幣版已淘汰結案，不佔名額）", "", `多空比日數 BTC ${Object.keys(LS("BTC")).length}；訊號日 ${r.nEv}、成交 ${r.nSig}；全期 ${v.ALL.n} 筆、勝率 ${v.ALL.win}%、平均 ${v.ALL.avgR}R、合計 ${v.ALL.sumR}R、回撤 ${v.ALL.dd}%；樣本內 ${v.IS.n} 筆 ${v.IS.win}%／${v.IS.avgR}R、樣本外 ${v.OOS.n} 筆 ${v.OOS.win}%／${v.OOS.avgR}R；損益兩平 ${breakEven(r.raw)}；出場桶 ${byW(v.ALL)}；按年 ${byY(v.ALL)}；分狀態 ${bySt(v.ALL)}；${m.months} 個月中 ${m.pos} 個月為正`, "判讀：只有「樣本外 ≥30 且平均R >0 且損益兩平 ≥1.5」才值得重開（run48 結論是邊太薄 +0.06R）；否則維持結案。", "");
  OUT.extra.r89 = { res: v, be: breakEven(r.raw) };
  console.log("補測② R89 完成", v.ALL.n, elapsed());
}

L.push(`資料工程：12 月 15 分K 日檔 ${JSON.stringify(DEC)}；fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh50 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日、OI ${Object.keys(OI("BTC")).length} 日（最早 ${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.min(...k) * D1) : "無"; })()}、最新 ${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.max(...k) * D1) : "無"; })()}）、多空比 ${Object.keys(LS("BTC")).length} 日；BTC 逐次結算費率 ${(SETTLE.BTC || []).length} 筆；1h 日線 ${HC.map(c => `${c} ${H[c].d.length} 日`).join("、")}；季度基差 ${JSON.stringify(BASIS.probe)}。`, "");

const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const ex1 = OUT.exp1.extra || {}, ex2 = OUT.exp2.extra || {};
const g = o => o ? `${o.res.ALL.avgR}R（${o.n} 筆、樣本外 ${o.res.OOS.n} 筆 ${o.res.OOS.avgR}R）` : "未測";
const s1 = `名額① R62 ${nmOf(OUT.exp1)}／審查表 ${OUT.exp1.audit.res}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R、合計 ${OUT.exp1.res.ALL.sumR}R、回撤 ${OUT.exp1.res.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}、共試 ${OUT.exp1.tried} 組合格 ${OUT.exp1.passed} 組；不看 OI ${g(ex1["對照：不看 OI（費率負＋收盤條件，審查表 B.8）"])}、不看費率 ${g(ex1["對照：不看費率（OI 增＋收盤條件）"])}、隨機日多 ${g(ex1["對照：隨機日 多（有 OI／費率資料的日子隨機抽 4%、同停損停利）"])}、BTC<EMA50 ${g(ex1["子集：BTC<EMA50（空頭期）"])}、BTC>EMA50 ${g(ex1["子集：BTC>EMA50（多頭期）"])}；成本 ×1.5 ${ex1["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex1["成本 ×2"]?.res.ALL.avgR}R）`;
const s2 = `名額② R95 ${nmOf(OUT.exp2)}／審查表 ${OUT.exp2.audit.res}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R、合計 ${OUT.exp2.res.ALL.sumR}R、回撤 ${OUT.exp2.res.ALL.dd}%、損益兩平 ${OUT.exp2.be}、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}、共試 ${OUT.exp2.tried} 組合格 ${OUT.exp2.passed} 組；不看 OI ${g(ex2["對照：不看 OI（費率分位＋收盤>前日高，審查表 B.8）"])}、不看費率分位 ${g(ex2["對照：不看費率分位（OI 降＋收盤>前日高）"])}、隨機日多 ${g(ex2["對照：隨機日 多（有 OI／費率資料的日子隨機抽 4%、同停損）"])}、不提前出場 ${g(ex2["不用提前出場（純 72h）"])}、BTC<EMA50 ${g(ex2["子集：BTC<EMA50（空頭期）"])}；成本 ×1.5 ${ex2["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex2["成本 ×2"]?.res.ALL.avgR}R）`;
const s3 = OUT.extra.basis ? `補測① 季度基差：C31 只多腿基準 ${OUT.extra.basis.base.ALL.avgR}R（${OUT.extra.basis.base.ALL.n} 筆）、過熱不開多 ${OUT.extra.basis.hot.ALL.avgR}R（${OUT.extra.basis.hot.ALL.n} 筆）、逆價差子集 ${OUT.extra.basis.back.ALL.avgR}R（${OUT.extra.basis.back.ALL.n} 筆）` : `補測① 季度基差：資料 ${JSON.stringify(BASIS.probe)}、基差日數 ${BASIS.days}（不足、未做濾網預覽）`;
const s4 = `補測② R89 BTC 長史：${OUT.extra.r89.res.ALL.n} 筆、${OUT.extra.r89.res.ALL.win}%／${OUT.extra.r89.res.ALL.avgR}R、樣本外 ${OUT.extra.r89.res.OOS.n} 筆 ${OUT.extra.r89.res.OOS.avgR}R、損益兩平 ${OUT.extra.r89.be}`;
L.push(`結論：${s1}；${s2}；${s3}；${s4}。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report50.md", L.join("\n"));
await fs.writeFile("lab/results50.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
