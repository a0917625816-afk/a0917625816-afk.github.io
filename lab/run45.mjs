// 策略實驗室 第四十五輪（12/05 會議決議）
// 名額①（R81 FOMC 前漂移多單；觀察員1 12/05；BTC＋ETH；原本＝波段A 判定用、evb 另列參考）：
//   學術依據：Laarits 2020（NYU Stern，美股 1994–2019 FOMC 前漂移約 176bp／年、歸因「公告前風險溢酬」）；加密只有 Interdax 2020 部落格（Bitstamp 1h，2019-01～2020-06，事件前 1 小時 +1.2% 異常報酬、無成本、無樣本外、被 2020-03-03 緊急降息拉動）。
//   定義（會前寫死；5 個參數：lead 18h、exitLead 1h、停損 3%、費率 ≤+0.03%、OI 24h ≥−10%）：排定的 FOMC 決議（美東 14:00）前 18 小時（＝台北前一日 09:00、UTC 01:00 冬令／00:00 夏令）那根 1 小時K 開盤市價做多 BTCUSDT／ETHUSDT 永續；
//   濾網：進場前最近一次結算的 8h 費率 ≤ +0.03%（擁擠不進）；OI 24h 變動 ≥ −10%（去槓桿進行中不進；OI 只有 2025-05 起，所以 OI 濾網只另列、不進基準）；停損＝進場 −3%（1R＝3%）；出場＝決議前 1 小時那根 1h K 收盤市價（原提 15 分鐘，1h 資料做不到、而且更保守避開公布前最後一小時）或先觸停損；
//   對照組＝(a) 非 FOMC 週的週三同時窗同規則（Laarits 的「只有公告前才有溢酬」檢驗）、(b) 隨機日同時窗（×5 筆數、固定種子）、(c) 鏡像空腿、(d) 不加費率濾網。鄰近 6 組：lead 14／22h、停損 2.4／3.6%、exitLead 2h、費率 ≤0.02%。
//   資料：Binance 永續 1h K 2019-12 起（BTC 2019-09 上市、ETH 2019-11；取 84 個月）、fundingRate 月檔逐次結算（費率腿用實際結算值）；排定 FOMC 2020-01～2026-10 共 54 場（不含 2020-03 兩次緊急會議）。
// 名額②（R82 OI 堆積橫盤後跟隨突破；觀察員2 12/05；BTC＋ETH＋SOL；另列全 U19）：
//   定義（會前寫死；5 個參數：OI +3%、橫盤 2%、突破緩衝 0.1%、停損 2%、持有 24h）：D 日（UTC）收盤漲跌幅 |Δ| < 2% 且日末 OI 較前日 ≥ +3%（槓桿在橫盤中堆積）→ D+1 用 15 分K：第一根收盤 > D 最高 ×1.001 做多、< D 最低 ×0.999 做空（下一根開盤進場），一天只做第一次；停損＝進場 ∓2%；出場＝進場後 24 小時收盤平倉或先觸停損。
//   對照組＝(A) 同突破規則不加 OI 條件、(B) 同條件但 OI ≤ −3%（去槓桿橫盤）、(C) 隨機日。鄰近 8 組：OI 2.4／3.6%、橫盤 1.6／2.4%、停損 1.6／2.4%、持有 20／28h。另列：全 U19 幣池、避開事件日 ±4h、成本 ×1.5／×2、停損滑價 0.3%。
// 補測（不佔名額）：①資料工程：12 月 15 分K 用 data.binance.vision 日檔補 BTC／ETH／SOL 12/1～昨天（月檔要 1 月才出）；②evb 12/4 非農實盤重演（bot：BTC −1.068R、ETH −1.092R）看 lab 引擎是否得到同樣結果；③費率／OI 日檔補到昨天。
// 偏誤交代（審查表 B）：只用已收盤 K；費率用「進場前最近一次已結算」；OI 用日末；FOMC 日期表為排定會議（事前已知）；成本分級（依前一日 30 日均成交額）＋費率腿（實際結算）；另列 ×1.5／×2、停損滑價；樣本內 65%／樣本外 35%，參數只在樣本內定；各試組數寫在報告；幣池固定（存活者偏差）。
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
// 補測①：12 月日檔（BTC／ETH／SOL）補到昨天
const today = dk(Date.now()), monthStart = dk(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
const DEC = {};
if (!process.env.MOCK) for (const cn of ["BTC", "ETH", "SOL"]) { if (!data[cn]) continue; const last = data[cn].m.at(-1).t; const d0 = Math.max(dk(last) + 1, monthStart); if (d0 < today) { const add = await binanceDailyK(cn, "15m", d0, today - 1); DEC[cn] = add.length; if (add.length) data[cn].m.push(...add.filter(b => b.t > last)); } }
console.log("12 月日檔補到", JSON.stringify(DEC), elapsed());
for (const cn of coins) { data[cn].h = agg(data[cn].m, H4); data[cn].d = agg(data[cn].m, D1); }
// 1 小時K（R81 用）：BTC／ETH 84 個月
const H = {};
for (const cn of ["BTC", "ETH"]) { try { const k = process.env.MOCK ? mock(cn, H1, MONTHS_H1) : await binanceK(cn, "1h", MONTHS_H1); if (k.length > 5000) H[cn] = { k, d: agg(k, D1) }; console.log("1h", cn, k.length, k.length ? fmtD(k[0].t) : "-", elapsed()); } catch (e) { console.log("1h 失敗", cn, e.message); } }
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
// 補測③：OI／費率日檔補到昨天（run44 寫法、精簡）
async function refreshFO() {
  if (process.env.MOCK) return;
  const jobs2 = []; for (const cn of coins) { const f = FO.coins[cn] ||= { fr: {}, oi: {} }; const have = Object.keys(f.oi).map(Number); const mx = have.length ? Math.max(...have) : today - 30; for (let d = mx + 1; d < today; d++) jobs2.push([cn, d]); }
  const jobs = []; for (const cn of coins) { const f = FO.coins[cn]; for (let d = today - 12; d < today; d++) if (f.fr[d] == null) jobs.push([cn, d]); }
  let i2 = 0, okO = 0, missO = 0, i1 = 0, okD = 0; const budget = Date.now() + 5 * 60000;
  const w2 = async () => { while (i2 < jobs2.length && Date.now() < budget) { const [cn, d] = jobs2[i2++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/metrics/${sym}/${sym}-metrics-${ds}.zip`, `/tmp/oi-${sym}-${ds}.zip`); if (!csv) { missO++; continue; } let last = NaN, mx = 0, lastT = ""; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 4 || x[0] === "create_time") continue; const v = +x[3]; if (!(v > 0)) continue; if (x[0] >= lastT) { lastT = x[0]; last = v; } mx = Math.max(mx, v); } if (last > 0) { FO.coins[cn].oi[d] = [Math.round(last), Math.round(mx)]; okO++; } } catch { missO++; } } };
  const w1 = async () => { while (i1 < jobs.length && Date.now() < budget) { const [cn, d] = jobs[i1++]; const sym = cn + "USDT", ds = fmtD(d * D1); try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/daily/fundingRate/${sym}/${sym}-fundingRate-${ds}.zip`, `/tmp/frd-${sym}-${ds}.zip`); if (!csv) continue; let s = 0, n = 0; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 3 || isNaN(+x[0])) continue; s += (+x[2]) * 100; n++; } if (n) { FO.coins[cn].fr[d] = +s.toFixed(5); okD++; } } catch { } } };
  await Promise.all([...Array.from({ length: 12 }, w2), ...Array.from({ length: 6 }, w1)]);
  FO.refresh45 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh45, elapsed());
}
await refreshFO();
FO.updated = new Date().toISOString();
{ const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (!process.env.MOCK && s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr, OI = cn => (FO.coins[cn] || { oi: {} }).oi;
const oiLast = (cn, d) => { const x = OI(cn)[d]; return x ? x[0] : NaN; };
const oiChg = (cn, d, k = 1) => { const a = oiLast(cn, d), b = oiLast(cn, d - k); return a > 0 && b > 0 ? a / b - 1 : NaN; };
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { fr: {}, oi: {} }; let s = 11 + cn.length; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let o = 1e9; for (const b of data[cn].d) { const d = dk(b.t); o *= 1 + (r() - 0.5) * 0.2; FO.coins[cn].oi[d] = [Math.round(o), Math.round(o * 1.05)]; FO.coins[cn].fr[d] = +((r() - 0.5) * 0.4).toFixed(4); } } for (const cn of HC) { let o = 1e9, s = 3; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (const b of H[cn].d) { const d = dk(b.t); if (OI(cn)[d]) continue; o *= 1 + (r() - 0.5) * 0.2; (FO.coins[cn] ||= { fr: {}, oi: {} }).oi[d] = [Math.round(o), Math.round(o)]; } } }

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
const L = ["# 策略實驗室 第四十五輪：R81 FOMC 前漂移多單（名額①）＋ R82 OI 堆積橫盤後跟隨突破（名額②）＋ 補測（12 月日檔、evb 12/4 非農重演、費率／OI 補檔）", "",
  `產生時間：${OUT.created}；15 分K 幣種 ${coins.length}（list19 ${U19.length} 幣、${MONTHS} 個月＋12 月日檔 ${JSON.stringify(DEC)}）；1 小時K ${HC.map(c => `${c} ${H[c].k.length} 根（${fmtD(H[c].k[0].t)} 起）`).join("、")}；排定 FOMC ${FOMC_DATES.length} 場；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，依前一日 30 日均成交額）＋實際費率腿；每筆風險 1%；原本＝波段A（run44 數字，判定用門檻）、evb 另列參考`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：只用已收盤 K；費率用「進場前最近一次已結算」（R81）或 UTC 日合計（R82）；OI 用日末（2025-05 起，R81 的 OI 濾網只另列）；FOMC 表為排定會議、不含緊急會議；R81 進場＝lead 時刻那根 1h K 開盤、出場＝決議前 1 小時那根 1h K 收盤（避開公布前最後一小時，較原提 15 分鐘保守）；R82 進場＝突破K 下一根 15 分K 開盤；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級＋費率腿；另列 ×1.5／×2 與停損滑價 0.3%；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；幣池固定（存活者偏差）；各試組數寫在下面。", ""];
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base || BASE_A, bname = opt.bname || "原本 波段A（判定用）";
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}）` : ""}、合計 ${v.ALL.sumR}R；${legs(r.raw)}；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "", ...HDR, row(bname, base), ...(opt.ref ? [row(opt.refName, opt.ref)] : []), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL), month: monthly(vv.ALL) }; nAll++; if (nj.pass) npAll++; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}；多空 ${bySd(vv.ALL)}；按年 ${byY(vv.ALL)}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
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

// ===== 名額①：R81 FOMC 前漂移多單（1h 資料；BTC＋ETH）=====
// p：cns、leadH(18)、exitLeadH(1)、stopPct(0.03)、frMax(0.03；null＝不加濾網)、oiMin(null；−0.10 另列)、costK、stopSlip、ctl："wed"（非 FOMC 週的週三同時窗）／"random"（隨機日 ×5）／"mirror"（鏡像空腿）
const hT0 = HC.length ? Math.min(...HC.map(c => H[c].k[0].t)) + 30 * D1 : 0, hT1 = HC.length ? Math.max(...HC.map(c => H[c].k.at(-1).t)) : 0, hCut = hT0 + SPLIT * (hT1 - hT0);
const segH = (tr, mo = 2) => ({ IS: portfolioK(tr, hT0, hCut, mo), OOS: portfolioK(tr, hCut, Infinity, mo), ALL: portfolioK(tr, hT0, Infinity, mo) });
const FOMC_DAYS = new Set(FOMC_T.map(dk));
const isFomcWeek = t => { const d = dk(t); for (let k = -4; k <= 4; k++) if (FOMC_DAYS.has(d + k)) return true; return false; };
function r81(p) {
  const cns = p.cns || HC, leadH = p.leadH ?? 18, exitLeadH = p.exitLeadH ?? 1, stopPct = p.stopPct ?? 0.03, frMax = p.frMax === undefined ? 0.03 : p.frMax, oiMin = p.oiMin ?? null, costK = p.costK || 1, stopSlip = p.stopSlip || 0, ctl = p.ctl || "", out = [];
  let nSig = 0, nEnt = 0; const rnd = prng(81);
  // 事件時刻清單：FOMC 本尊、或對照時刻
  let evs = FOMC_T.slice();
  if (ctl === "wed") { evs = []; const anchor = FOMC_T[0]; for (let t = anchor; t <= hT1; t += 7 * D1) if (!isFomcWeek(t)) evs.push(t); } // 每週同一星期幾（週三）、同鐘點，避開 FOMC 週
  if (ctl === "random") { evs = []; for (let t = hT0 + 2 * D1; t <= hT1; t += D1) if (!isFomcWeek(t) && rnd() < 5 * FOMC_T.length / ((hT1 - hT0) / D1)) evs.push(Math.floor(t / D1) * D1 + (FOMC_T[0] % D1)); }
  const dir = ctl === "mirror" ? -1 : 1;
  for (const cn of cns) {
    if (!H[cn]) continue; const k = H[cn].k, idx = hIdx[cn];
    for (const evT of evs) {
      const tIn = evT - leadH * H1, tOut = evT - exitLeadH * H1; if (tIn < hT0 || tOut > hT1) continue;
      const iE = idx.get(Math.floor(tIn / H1) * H1); if (iE == null || iE < 30) continue;
      nSig++;
      if (frMax != null) { const f = lastSettle(cn, tIn - 1); if (isNaN(f) || f > frMax) continue; }
      if (oiMin != null) { const oc = oiChg(cn, dk(tIn) - 1); if (isNaN(oc) || oc < oiMin) continue; }
      const e = k[iE].o, st = e * (1 - dir * stopPct), r = e * stopPct; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) {
        const b = k[j]; if (j > iE && settleBar(b.t)) { const f2 = lastSettle(cn, b.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / r; }
        if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + H1; why = "停損"; break; }
        if (b.t + H1 >= tOut) { ex = b.c; tx = b.t + H1; why = "決議前平倉"; break; }
      }
      if (ex == null) continue;
      const legP = dir * (ex - e) / r, costR = tieredCost(cn, k[iE].t, LIQH) * costK * e / r;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t, stateH) });
    }
  }
  return { res: segH(out, 2), raw: out, nEv: nSig, nSig: nEnt };
}
if (HC.length) {
  const P = {};
  const NEIGH = [["lead 14h", { leadH: 14 }], ["lead 22h", { leadH: 22 }], ["停損 2.4%", { stopPct: 0.024 }], ["停損 3.6%", { stopPct: 0.036 }], ["出場提前 2h", { exitLeadH: 2 }], ["費率 ≤0.02%", { frMax: 0.02 }]];
  const EXTRA = [["不加費率濾網", { frMax: null }], ["加 OI 24h ≥−10% 濾網（OI 2025-05 起，樣本必少）", { oiMin: -0.10 }], ["只做 BTC", { cns: ["BTC"] }], ["對照：非 FOMC 週的週三同時窗（審查表 B.8）", { ctl: "wed" }], ["對照：隨機日同時窗（×5）", { ctl: "random" }], ["對照：鏡像空腿", { ctl: "mirror" }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：R81 FOMC 前漂移多單（觀察員1 12/05；BTC＋ETH；1h 資料 2020～2026；原本＝波段A 判定用、evb 另列參考）", "定義（會前寫死；5 個參數：lead 18h、exitLead 1h、停損 3%、費率 ≤+0.03%、OI ≥−10%（另列））：排定 FOMC 決議（美東 14:00）前 18 小時那根 1h K 開盤市價做多 BTCUSDT／ETHUSDT 永續；進場前最近一次結算費率 ≤ +0.03% 才進；停損＝進場 −3%（1R＝3%）；出場＝決議前 1 小時那根 1h K 收盤市價或先觸停損；每幣每場 1 筆、最多同時 2 張；成本＝分級＋實際費率腿。鄰近 6 組：lead 14／22h、停損 2.4／3.6%、出場提前 2h、費率 ≤0.02%。對照：非 FOMC 週的週三同時窗（Laarits「只有公告前才有溢酬」檢驗）、隨機日 ×5、鏡像空腿、不加費率濾網。依據：Laarits 2020（美股 FOMC 前漂移約 176bp／年）；Interdax 2020（BTC 事件前 1 小時 +1.2%，無成本、無樣本外）。", P, r81, NEIGH, EXTRA, { evName: "FOMC×幣", sigName: "成交", ref: BASE_EVB, refName: "參考 evb 事件括號單（run39 合計版）", ctl: "週三對照若一樣賺＝不是 FOMC 前溢酬、只是週中做多的 β；隨機日對照若一樣賺＝只是 BTC 長期上漲的 β；鏡像空腿若賺＝方向相反；不加費率濾網版若一樣好＝濾網沒加值", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）；12/10 03:00 FOMC 可由盤前室先以劇本單練習（12/9 09:00 進、12/10 02:00 出）" });
  OUT.exp1.audit = audit("R81 基準（lead 18h、停損 3%、費率 ≤0.03%）", OUT.exp1);
  L.push(`R81 基準逐筆（前 60）：${listTrades(r81({}))}`, "");
  console.log("名額① R81 完成", OUT.exp1.res.ALL.n, elapsed());
} else L.push("## 名額①：R81 — 1h 資料抓不到，本輪未測", "");

// ===== 名額②：R82 OI 堆積橫盤後跟隨突破（15 分K；BTC＋ETH＋SOL；另列全 U19）=====
const t0 = Math.min(...coins.map(cn => data[cn].m[0].t)) + 30 * D1, t1 = Math.max(...coins.map(cn => data[cn].m.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const segK = (tr, mo = 3) => ({ IS: portfolioK(tr, t0, cut, mo), OOS: portfolioK(tr, cut, Infinity, mo), ALL: portfolioK(tr, t0, Infinity, mo) });
const dayBars = (cn, d) => { const i0 = mIdx[cn].get(d * D1); if (i0 == null) return null; const m = data[cn].m; let i1 = i0; while (i1 < m.length && m[i1].t < (d + 1) * D1) i1++; return [i0, i1]; };
// p：cns、oiThr(0.03)、flat(0.02)、buf(0.001)、stopPct(0.02)、holdH(24)、costK、stopSlip、ev(true＝避開事件 ±4h)、ctl："noOI"／"oiNeg"／"random"
function r82(p) {
  const cns = p.cns || ["BTC", "ETH", "SOL"].filter(c => data[c]), oiThr = p.oiThr ?? 0.03, flat = p.flat ?? 0.02, buf = p.buf ?? 0.001, stopPct = p.stopPct ?? 0.02, holdH = p.holdH ?? 24, costK = p.costK || 1, stopSlip = p.stopSlip || 0, ctl = p.ctl || "", out = [];
  let nSig = 0, nEnt = 0; const rnd = prng(82);
  for (const cn of cns) {
    if (!data[cn]) continue; const d = data[cn].d, m = data[cn].m; let busyUntil = 0;
    for (let i = 31; i < d.length - 2; i++) {
      const day = dk(d[i].t), D = d[i], Dm1 = d[i - 1]; if (D.t < t0 || D.t < busyUntil) continue;
      const chg = D.c / Dm1.c - 1; if (!(Math.abs(chg) < flat)) continue;
      let ok;
      if (ctl === "random") ok = rnd() < 0.15;
      else { const oc = oiChg(cn, day); if (ctl === "noOI") ok = true; else { if (isNaN(oc)) continue; ok = ctl === "oiNeg" ? oc <= -oiThr : oc >= oiThr; } }
      if (!ok) continue; nSig++;
      const rb = dayBars(cn, day + 1); if (!rb) continue; const [i0, i1] = rb;
      let iE = -1, dir = 0; for (let j = i0; j < i1 && j + 1 < m.length; j++) { if (m[j].c > D.h * (1 + buf)) { dir = 1; iE = j + 1; break; } if (m[j].c < D.l * (1 - buf)) { dir = -1; iE = j + 1; break; } }
      if (iE < 0 || iE + 2 >= m.length) continue;
      if (p.ev && evBlock(m[iE].t)) continue;
      const e = m[iE].o, st = e * (1 - dir * stopPct), r = e * stopPct, tEnd = m[iE].t + holdH * H1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < m.length; j++) {
        const b = m[j]; if (j > iE && settleBar(b.t)) { const f2 = frAt(cn, dk(b.t)); if (!isNaN(f2)) legF += -dir * f2 / 3 / 100 * e / r; }
        if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + M15; why = "停損"; break; }
        if (b.t + M15 >= tEnd) { ex = b.c; tx = b.t + M15; why = `時間 ${holdH}h`; break; }
      }
      if (ex == null) continue; busyUntil = tx;
      const legP = dir * (ex - e) / r, costR = tieredCost(cn, m[iE].t) * costK * e / r;
      out.push({ cn, k: cn, t: m[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(m[iE].t), day });
    }
  }
  return { res: segK(out, p.maxOpen || (cns.length > 5 ? 10 : 3)), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const P = {};
  const NEIGH = [["OI +2.4%", { oiThr: 0.024 }], ["OI +3.6%", { oiThr: 0.036 }], ["橫盤 <1.6%", { flat: 0.016 }], ["橫盤 <2.4%", { flat: 0.024 }], ["停損 1.6%", { stopPct: 0.016 }], ["停損 2.4%", { stopPct: 0.024 }], ["持有 20h", { holdH: 20 }], ["持有 28h", { holdH: 28 }]];
  const EXTRA = [["全 U19 幣池版（最多 10 張）", { cns: U19 }], ["避開事件 ±4h", { ev: true }], ["對照 A：同突破不加 OI 條件（審查表 B.8）", { ctl: "noOI" }], ["對照 B：OI ≤−3%（去槓桿橫盤）", { ctl: "oiNeg" }], ["對照 C：隨機橫盤日（15%）", { ctl: "random" }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block("## 名額②：R82 OI 堆積橫盤後跟隨突破（觀察員2 12/05；BTC＋ETH＋SOL；OI 2025-05 起；原本＝波段A 判定用）", "定義（會前寫死；5 個參數：OI +3%、橫盤 2%、突破緩衝 0.1%、停損 2%、持有 24h）：D 日（UTC）收盤漲跌幅 |Δ| < 2% 且日末 OI 較前日 ≥ +3% → D+1 用 15 分K：第一根收盤 > D 最高 ×1.001 做多、< D 最低 ×0.999 做空（下一根開盤進場），一天只做第一次；停損＝進場 ∓2%（1R＝2%）；出場＝進場後 24 小時收盤平倉或先觸停損；每幣同時最多 1 張、合計 3 張；成本＝分級＋費率腿。鄰近 8 組：OI 2.4／3.6%、橫盤 1.6／2.4%、停損 1.6／2.4%、持有 20／28h。另列：全 U19、避開事件 ±4h、對照 A（不加 OI）／B（OI ≤−3%）／C（隨機橫盤日）、成本 ×1.5／×2、停損滑價。", P, r82, NEIGH, EXTRA, { evName: "觸發日", sigName: "成交", ctl: "對照 A 若一樣賺＝OI 堆積不是關鍵、只是橫盤突破本身；對照 B 若一樣賺＝OI 方向無關；對照 C 若一樣賺＝只是日內突破的 β", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp2.audit = audit("R82 基準（OI +3%、橫盤 2%、停損 2%、24h）", OUT.exp2);
  L.push(`R82 基準逐筆（前 60）：${listTrades(r82({}))}`, "");
  console.log("名額② R82 完成", OUT.exp2.res.ALL.n, elapsed());
}

// ===== 補測②：evb 12/4 非農實盤重演（bot：BTC −1.068R、ETH −1.092R）=====
const atrCache = {}; const atrN = (cn, n) => (atrCache[cn + ":" + n] ||= atr(data[cn].m, n));
function bracketOne(cn, evT, p = {}) {
  const brK = p.brK ?? 1, tgtR = p.tgtR ?? 2, hold = p.hold ?? 16, win = p.win ?? 8, m = data[cn].m, idx = mIdx[cn], A = atrN(cn, 14);
  const i1 = idx.get(evT); if (i1 == null || i1 < 300) return { note: "無資料" };
  const P0 = m[i1 - 1].c, w = brK * A[i1 - 1], up = P0 + w, dn = P0 - w; let hit = null;
  for (let j = i1; j < Math.min(i1 + win, m.length); j++) { const b = m[j]; const u = b.h >= up, d = b.l <= dn; if (u && d) { hit = "both"; break; } if (u) { hit = { dir: 1, j, e: Math.max(b.o, up) }; break; } if (d) { hit = { dir: -1, j, e: Math.min(b.o, dn) }; break; } }
  if (!hit) return { P0, up, dn, note: "8 根內沒觸發" }; if (hit === "both") return { P0, up, dn, note: "同根雙觸、跳過" };
  const dir = hit.dir, iE = hit.j, e = hit.e, st = dir > 0 ? dn : up, r = Math.abs(e - st), tgt = e + dir * tgtR * r; let ex = null, why = "", tx = null, legF = 0;
  for (let j = iE, nb = 0; j < m.length; j++, nb++) { const b = m[j]; if (j > iE && settleBar(b.t)) { const f2 = frAt(cn, dk(b.t)); if (!isNaN(f2)) legF += -dir * f2 / 3 / 100 * e / r; } if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); why = "停損"; tx = b.t + M15; break; } if (dir > 0 ? b.h >= tgt : b.l <= tgt) { ex = tgt; why = "停利"; tx = b.t + M15; break; } if (nb + 1 >= hold) { ex = b.c; why = "時間平倉"; tx = b.t + M15; break; } }
  if (ex == null) return { P0, up, dn, note: "資料未結束" };
  const legP = dir * (ex - e) / r, costR = tieredCost(cn, m[iE].t) * e / r;
  return { P0: +P0.toFixed(2), up: +up.toFixed(2), dn: +dn.toFixed(2), side: dir > 0 ? "多" : "空", e: +e.toFixed(2), st: +st.toFixed(2), tgt: +tgt.toFixed(2), ex: +ex.toFixed(2), why, R: +(legP + legF - costR).toFixed(3), legF: +legF.toFixed(3), costR: +costR.toFixed(3), tx: tx ? new Date(tx).toISOString() : null };
}
L.push("## 補測②：evb 12/4 非農實盤重演（lab 引擎 vs 機器人）", "");
OUT.extra.nfp1204 = {};
{ const ev = EV.find(e => e.k === "NFP" && fmtD(e.t) === "2026-12-04"); const BOT = { BTC: { up: 51814, dn: 50699, R: -1.068 }, ETH: { up: 1583, dn: 1557, R: -1.092 } };
  for (const cn of ["BTC", "ETH"]) { if (!data[cn] || !ev) { L.push(`- ${cn}：無資料`); continue; } const r = process.env.MOCK ? { note: "MOCK 不重演" } : bracketOne(cn, ev.t); OUT.extra.nfp1204[cn] = r; L.push(`- ${cn}：lab ${r.note ? r.note : `括號 ${r.dn}／${r.up}（P0 ${r.P0}）→ ${r.side} 進 ${r.e}、停損 ${r.st}、${r.why} 出 ${r.ex}、${r.R > 0 ? "+" : ""}${r.R}R（費率腿 ${r.legF}、成本 ${r.costR}R，${r.tx}）`}；機器人 括號 ${BOT[cn].dn}／${BOT[cn].up}、${BOT[cn].R}R`); } }
L.push("", `資料工程：12 月 15 分K 日檔 ${JSON.stringify(DEC)}（月檔 1 月初才出，之後以日檔補）；fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh45 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日、OI ${Object.keys(OI("BTC")).length} 日（最新 OI 日＝${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.max(...k) * D1) : "無"; })()}）；BTC 逐次結算費率 ${(SETTLE.BTC || []).length} 筆（${SETTLE.BTC?.length ? fmtD(SETTLE.BTC[0].t) : "-"} 起）。`, "");
console.log("補測 完成", elapsed());

const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const s1 = OUT.exp1.res ? `名額① R81 ${nmOf(OUT.exp1)}／審查表 ${OUT.exp1.audit.res}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R、合計 ${OUT.exp1.res.ALL.sumR}R、回撤 ${OUT.exp1.res.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}、共試 ${OUT.exp1.tried} 組合格 ${OUT.exp1.passed} 組；對照 週三 ${OUT.exp1.extra["對照：非 FOMC 週的週三同時窗（審查表 B.8）"].res.ALL.avgR}R、隨機 ${OUT.exp1.extra["對照：隨機日同時窗（×5）"].res.ALL.avgR}R、空腿 ${OUT.exp1.extra["對照：鏡像空腿"].res.ALL.avgR}R、不加費率濾網 ${OUT.exp1.extra["不加費率濾網"].res.ALL.avgR}R）` : "名額① R81 未測";
const s2 = `名額② R82 ${nmOf(OUT.exp2)}／審查表 ${OUT.exp2.audit.res}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R、回撤 ${OUT.exp2.res.ALL.dd}%、損益兩平 ${OUT.exp2.be}、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}、共試 ${OUT.exp2.tried} 組合格 ${OUT.exp2.passed} 組；對照 A ${OUT.exp2.extra["對照 A：同突破不加 OI 條件（審查表 B.8）"].res.ALL.avgR}R、B ${OUT.exp2.extra["對照 B：OI ≤−3%（去槓桿橫盤）"].res.ALL.avgR}R、C ${OUT.exp2.extra["對照 C：隨機橫盤日（15%）"].res.ALL.avgR}R；全 U19 ${OUT.exp2.extra["全 U19 幣池版（最多 10 張）"].n} 筆 ${OUT.exp2.extra["全 U19 幣池版（最多 10 張）"].res.ALL.avgR}R）`;
L.push(`結論：${s1}；${s2}；補測 evb 12/4 非農重演：${Object.entries(OUT.extra.nfp1204).map(([k, r]) => `${k} ${r.note || (r.R > 0 ? "+" : "") + r.R + "R（" + r.why + "）"}`).join("、")}。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report45.md", L.join("\n"));
await fs.writeFile("lab/results45.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
