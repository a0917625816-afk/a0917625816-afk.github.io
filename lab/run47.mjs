// 策略實驗室 第四十七輪（12/07 會議決議；名額①＝觀察員2 R85、名額②＝CEO 網上研究 C29；補測＝C28 固定池、12 月日檔、費率／OI 補檔）
// 名額①（R85 週末量縮軋空反彈、週一空；觀察員2 12/06；BTC＋ETH；1h 84 個月聚日線、2020～2026）：
//   定義（會前寫死；3 個參數：量比 0.40、漲幅 3%、停損緩衝 1%）：週六＋週日合計成交額 < 週四＋週五合計 ×0.40 且 週五收→週日收 ≥ +3% → 週一 00:00 UTC 那根 1h 開盤市價空；停損＝週末最高 ×1.01（1R）；出場＝先回到週五收盤價（停利）或週一 23:00 UTC 那根收盤（＝週二 00:00 UTC）無條件平倉；每幣 1 張；成本＝分級＋實際結算費率腿。
//   鄰近 6 組：量比 0.32／0.48、漲幅 2.4／3.6%、停損緩衝 0.8／1.2%。另列：持有到週二收盤、不設停利只時間出場、只做 BTC、量比放寬 ≤0.6（看樣本）、對照 同漲幅但週末量 ≥60%、對照 同漲幅不看量、對照 鏡像多腿、對照 隨機週一（每週擲硬幣空）、子集 前一週跌 ≤−8%、子集 週末 OI 增 >2%（2025-05 起）、子集 費率由負轉正（週六平均 <0 且週日最後一次結算 ≥0）、成本 ×1.5／×2、停損滑價 0.3%。
//   依據：觀察員2 12/06（週末反彈＝軋空＋新槓桿、不是現貨買盤）；R86（觀察員1）併入費率子集。
// 名額②（C29 異常量能（分歧度）做空；CEO 網上研究 12/07；Garfinkel、Hsiao & Hu 2025《Disagreement and returns: The case of cryptocurrencies》Financial Management；Binance 356 現貨對 2018-08～2021-12；DISAGREE＝(當日換手率−前 30 日均)／前 30 日標準差，每日依前一日 DISAGREE 分五組、空最高組多最低組、持 1 日；高減低 −0.50%／日 t −7.2；無成本、無樣本外）：
//   定義（會前寫死；3 個參數：窗 30 日、前 20%（U19 40 幣＝每日最高 8 檔）、停損 1×ATR14 日）：每日 UTC 收盤，對每個幣算 z＝(ln 當日成交額 − 前 30 日 ln 成交額平均)／前 30 日標準差（不含當日）；取 z 最高的前 20% 幣 → 隔日 00:00 UTC 那根 15 分K 開盤市價空；停損＝進場 +1×ATR14（日）（1R）；出場＝隔日 23:45 那根收盤（持 1 日）無條件平倉或先觸停損；每幣 1 張、最多 16 張同時；成本分級＋費率腿（日合計÷3 逐結算）；幣池固定 list19（存活者偏差已註明）。
//   鄰近 6 組：窗 24／36 日、前 15%／25%（6／10 檔）、停損 0.8／1.2×ATR。另列：持有 2 日、對照 多腿（z 最低 20% 做多）、對照 隨機 8 檔空、無成本版（訊號存在性）、時間序列版 BTC＋ETH 2020 起（自己 z ≥ 1.5 空、鄰近 1.2／1.8）、時間序列鏡像多腿、成本 ×1.5／×2、停損滑價 0.3%。
// 補測（不佔名額）：①C28 低量濾網反轉（Bianchi 2022）固定池版：只在量能 z<0 的幣中，日報酬最低 5 檔多、最高 5 檔空、持 1 日、停損 1×ATR20 日；有成本與無成本各跑一次（訊號存在性）；②12 月 15 分K 日檔、費率／OI 補到昨天。
// 偏誤交代（審查表 B）：只用已收盤 K；z 與量比只用過去與當日已收盤資料；進場一律用訊號確認後下一根開盤；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；費率腿用實際結算（1h）或 UTC 日合計÷3（15 分K）；成本分級（依前一日 30 日均成交額）；另列 ×1.5／×2、停損滑價；樣本內 65%／樣本外 35%，參數只在樣本內定；各試組數寫在報告；幣池固定（存活者偏差）。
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
  FO.refresh47 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh47, elapsed());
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
const L = ["# 策略實驗室 第四十七輪：R85 週末量縮軋空反彈週一空（名額①）＋ C29 異常量能（分歧度）做空（名額②）＋ 補測（C28 低量反轉固定池、12 月日檔、費率／OI 補檔）", "",
  `產生時間：${OUT.created}；15 分K 幣種 ${coins.length}（list19 ${U19.length} 幣、${MONTHS} 個月＋12 月日檔 ${JSON.stringify(DEC)}）；1 小時K ${HC.map(c => `${c} ${H[c].k.length} 根（${fmtD(H[c].k[0].t)} 起）`).join("、")}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，依前一日 30 日均成交額）＋實際費率腿；每筆風險 1%；原本＝波段A（run44 數字，判定用門檻）`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：只用已收盤 K；R85 的週末量比與漲幅在週日收盤後才算、週一 00:00 開盤進；C29／C28 的 z 只用當日（已收盤）與之前 30 日、隔日 00:00 開盤進；費率腿用實際結算（1h）或 UTC 日合計÷3（15 分K）；OI 用日末（2025-05 起）；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級＋費率腿；另列 ×1.5／×2 與停損滑價 0.3%；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；幣池固定 list19（存活者偏差：C29／C28 用的是今天還在的幣，論文用當時全部幣）；各試組數寫在下面。", ""];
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


// ===== 共用：1h 資料切分 =====
const hT0 = HC.length ? Math.min(...HC.map(c => H[c].k[0].t)) + 30 * D1 : 0, hT1 = HC.length ? Math.max(...HC.map(c => H[c].k.at(-1).t)) : 0, hCut = hT0 + SPLIT * (hT1 - hT0);
const segH = (tr, mo = 2) => ({ IS: portfolioK(tr, hT0, hCut, mo), OOS: portfolioK(tr, hCut, Infinity, mo), ALL: portfolioK(tr, hT0, Infinity, mo) });
const t0 = Math.min(...coins.map(cn => data[cn].m[0].t)) + 30 * D1, t1 = Math.max(...coins.map(cn => data[cn].m.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const segK = (tr, mo = 3) => ({ IS: portfolioK(tr, t0, cut, mo), OOS: portfolioK(tr, cut, Infinity, mo), ALL: portfolioK(tr, t0, Infinity, mo) });
const dayBars = (cn, d) => { const i0 = mIdx[cn].get(d * D1); if (i0 == null) return null; const m = data[cn].m; let i1 = i0; while (i1 < m.length && m[i1].t < (d + 1) * D1) i1++; return [i0, i1]; };

// ===== 名額①：R85 週末量縮軋空反彈、週一空（1h 聚日線；BTC＋ETH）=====
const HD = {}; for (const cn of HC) { const d = H[cn].d, m = new Map(); d.forEach((b, i) => m.set(dk(b.t), i)); HD[cn] = { d, idx: m }; }
const dow = d => (d + 4) % 7; // dk → 0=週日 … 1=週一（1970-01-01 是週四）
const satFr = (cn, dSat) => { const a = SETTLE[cn] || []; const t0s = dSat * D1, t1s = (dSat + 2) * D1; const s = a.filter(x => x.t >= t0s && x.t < t0s + D1); const last = a.filter(x => x.t >= t0s + D1 && x.t < t1s).at(-1); return { satMean: s.length ? s.reduce((p, c) => p + c.r, 0) / s.length : NaN, sunLast: last ? last.r : NaN }; };
// p：cns、ratio(0.40)、gain(0.03)、buf(0.01)、holdD(1)、noTarget、costK、stopSlip、ctl："hiVol"（量 ≥0.6）／"anyVol"／"mirror"／"random"、sub："wkDown"／"oiUp"／"frFlip"
function r85(p) {
  const cns = p.cns || HC, ratio = p.ratio ?? 0.40, gain = p.gain ?? 0.03, buf = p.buf ?? 0.01, holdD = p.holdD ?? 1, costK = p.costK || 1, stopSlip = p.stopSlip || 0, ctl = p.ctl || "", sub = p.sub || "", out = [];
  let nSig = 0, nEnt = 0; const rnd = prng(85);
  for (const cn of cns) {
    const { d, idx } = HD[cn], k = H[cn].k, kx = hIdx[cn];
    for (let dm = dk(d[0].t) + 14; dm <= dk(d.at(-1).t); dm++) {
      if (dow(dm) !== 1) continue; // 週一
      const iThu = idx.get(dm - 4), iFri = idx.get(dm - 3), iSat = idx.get(dm - 2), iSun = idx.get(dm - 1); if ([iThu, iFri, iSat, iSun].some(x => x == null)) continue;
      const Thu = d[iThu], Fri = d[iFri], Sat = d[iSat], Sun = d[iSun]; if (dm * D1 < hT0) continue;
      const qv = b => b.q || b.c * b.v; const vr = (qv(Sat) + qv(Sun)) / (qv(Thu) + qv(Fri)), g = Sun.c / Fri.c - 1;
      if (!(g >= gain)) continue;
      if (ctl === "hiVol") { if (!(vr >= 0.6)) continue; } else if (ctl === "anyVol") { } else if (ctl === "random") { if (rnd() < 0.5) continue; } else { if (!(vr < ratio)) continue; }
      if (sub === "wkDown") { const iMonP = idx.get(dm - 7), iFriP = idx.get(dm - 10); if (iMonP == null || iFriP == null || !(Fri.c / d[iFriP].c - 1 <= -0.08)) continue; }
      if (sub === "oiUp") { const oc = oiLast(cn, dm - 1) / oiLast(cn, dm - 3) - 1; if (!(oc > 0.02)) continue; }
      if (sub === "frFlip") { const f = satFr(cn, dm - 2); if (!(f.satMean < 0 && f.sunLast >= 0)) continue; }
      nSig++;
      const iE = kx.get(dm * D1); if (iE == null || iE + 24 >= k.length) continue;
      let dir = -1; if (ctl === "mirror") dir = 1;
      const e = k[iE].o, wkHi = Math.max(Sat.h, Sun.h), wkLo = Math.min(Sat.l, Sun.l);
      const st = dir < 0 ? wkHi * (1 + buf) : wkLo * (1 - buf), rr = Math.abs(st - e); if (!(rr > 0)) continue;
      const tgt = p.noTarget ? null : (dir < 0 ? Fri.c : e + (e - Fri.c)); const tEnd = (dm + holdD) * D1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) {
        const b = k[j]; if (j > iE && settleBar(b.t)) { const f2 = lastSettle(cn, b.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; }
        if (dir < 0 ? b.h >= st : b.l <= st) { ex = j === iE ? st : (dir < 0 ? Math.max(b.o, st) : Math.min(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + H1; why = "停損"; break; }
        if (tgt != null && (dir < 0 ? b.l <= tgt : b.h >= tgt)) { ex = tgt; tx = b.t + H1; why = "回到週五收"; break; }
        if (b.t + H1 >= tEnd) { ex = b.c; tx = b.t + H1; why = `持有 ${holdD} 日`; break; }
      }
      if (ex == null) continue;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, k[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t, stateH), vr: +vr.toFixed(2), g: +(g * 100).toFixed(1) });
    }
  }
  return { res: segH(out, 2), raw: out, nEv: nSig, nSig: nEnt };
}
if (HC.length) {
  const P = {};
  const NEIGH = [["量比 0.32", { ratio: 0.32 }], ["量比 0.48", { ratio: 0.48 }], ["漲幅 2.4%", { gain: 0.024 }], ["漲幅 3.6%", { gain: 0.036 }], ["停損緩衝 0.8%", { buf: 0.008 }], ["停損緩衝 1.2%", { buf: 0.012 }]];
  const EXTRA = [["持有到週二收盤（2 日）", { holdD: 2 }], ["不設停利、只時間出場", { noTarget: true }], ["只做 BTC", { cns: ["BTC"] }], ["量比放寬 ≤0.6（看樣本）", { ratio: 0.6 }], ["對照：同漲幅但週末量 ≥60%（審查表 B.8）", { ctl: "hiVol" }], ["對照：同漲幅不看量", { ctl: "anyVol" }], ["對照：鏡像多腿", { ctl: "mirror" }], ["對照：同漲幅擲硬幣（隨機一半週一）", { ctl: "random" }], ["子集：前一週（週一→週五）跌 ≤−8%", { sub: "wkDown" }], ["子集：週末 OI 增 >2%（2025-05 起）", { sub: "oiUp" }], ["子集：費率由負轉正（R86 線索）", { sub: "frFlip" }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：R85 週末量縮軋空反彈、週一空（觀察員2 12/06；BTC＋ETH；1h 聚日線 2020～2026；原本＝波段A 判定用）", "定義（會前寫死；3 個參數：量比 0.40、漲幅 3%、停損緩衝 1%）：週六＋週日合計成交額 < 週四＋週五合計 ×0.40 且 週五收→週日收 ≥ +3% → 週一 00:00 UTC 那根 1h 開盤市價空；停損＝週末最高 ×1.01（1R）；出場＝先回到週五收盤價（停利）或週一最後一根 1h 收盤（＝週二 00:00 UTC）無條件平倉；每幣 1 張；成本＝分級＋實際結算費率腿。鄰近 6 組：量比 0.32／0.48、漲幅 2.4／3.6%、停損緩衝 0.8／1.2%。另列：持 2 日、不設停利、只做 BTC、量比放寬、對照 高量／不看量／鏡像多腿／隨機、子集 前週跌／週末 OI 增／費率轉正、成本 ×1.5／×2、停損滑價。依據：觀察員2 12/06（週末反彈＝軋空＋新槓桿）。", P, r85, NEIGH, EXTRA, { evName: "觸發", sigName: "成交", ctl: "「同漲幅但週末量 ≥60%」與「同漲幅不看量」若一樣賺＝量縮濾網沒加值、只是週一回吐；鏡像多腿若賺＝方向相反；隨機一半若一樣＝只是週一效應", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp1.audit = audit("R85 基準（量比 0.40、漲幅 3%、停損緩衝 1%、持 1 日）", OUT.exp1);
  { const raw = r85({}).raw; const byVr = {}; for (const x of raw) { const b = x.vr < 0.25 ? "<0.25" : x.vr < 0.33 ? "0.25–0.33" : "0.33–0.40"; const v = byVr[b] ||= { n: 0, w: 0, s: 0 }; v.n++; if (x.R > 0) v.w++; v.s += x.R; } L.push(`R85 基準 分量比：${Object.entries(byVr).map(([k, v]) => `${k} ${v.n} 筆／${(v.w / v.n * 100).toFixed(0)}%／${(v.s / v.n).toFixed(3)}R`).join("；") || "無"}`, `R85 基準逐筆（前 60）：${listTrades({ raw })}`, ""); }
  console.log("名額① R85 完成", OUT.exp1.res.ALL.n, elapsed());
} else L.push("## 名額①：R85 — 1h 資料抓不到，本輪未測", "");

// ===== 名額②：C29 異常量能（分歧度）做空（橫截面，U19 固定池；15 分K 聚日線）=====
const DQ = {}; // cn → { d(日線), idx, z: Map(day→z), ret: Map(day→日報酬), atr14, atr20 }
for (const cn of coins) {
  const d = data[cn].d, idx = dIdx[cn], lq = d.map(b => Math.log(Math.max(1, b.q || b.c * b.v))), z = new Map(), z24 = new Map(), z36 = new Map(), ret = new Map();
  const zAt = (i, W) => { if (i < W) return NaN; let s1 = 0, s2 = 0; for (let j = i - W; j < i; j++) { s1 += lq[j]; s2 += lq[j] ** 2; } const mu = s1 / W, sd = Math.sqrt(Math.max(s2 / W - mu * mu, 1e-12)); return (lq[i] - mu) / sd; };
  d.forEach((b, i) => { const day = dk(b.t); z.set(day, zAt(i, 30)); z24.set(day, zAt(i, 24)); z36.set(day, zAt(i, 36)); ret.set(day, i ? b.c / d[i - 1].c - 1 : NaN); });
  DQ[cn] = { d, idx, z: { 30: z, 24: z24, 36: z36 }, ret, a14: atr(d, 14), a20: atr(d, 20) };
}
const ALLDAYS = [...new Set(coins.flatMap(cn => [...DQ[cn].z[30].keys()]))].sort((a, b) => a - b);
// 單筆：隔日 00:00 開盤進、停損 k×ATR(日)、持 holdD 日
function dayTrade(cn, day, dir, p) {
  const { a14, a20, idx } = DQ[cn], m = data[cn].m, iD = idx.get(day); if (iD == null || iD < 31) return null;
  const rb = dayBars(cn, day + 1); if (!rb) return null; const iE = rb[0]; if (iE + 4 >= m.length) return null;
  const A = (p.atrN === 20 ? a20 : a14)[iD]; if (!(A > 0)) return null;
  const e = m[iE].o, rr = (p.stopK ?? 1) * A, st = e - dir * rr, tEnd = (day + 1 + (p.holdD ?? 1)) * D1, costK = p.costK || 1, stopSlip = p.stopSlip || 0;
  let ex = null, tx = null, why = "", legF = 0;
  for (let j = iE; j < m.length; j++) {
    const b = m[j]; if (j > iE && settleBar(b.t)) { const f2 = frAt(cn, dk(b.t)); if (!isNaN(f2)) legF += -dir * f2 / 3 / 100 * e / rr; }
    if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); ex *= 1 - dir * stopSlip; tx = b.t + M15; why = "停損"; break; }
    if (b.t + M15 >= tEnd) { ex = b.c; tx = b.t + M15; why = `持有 ${p.holdD ?? 1} 日`; break; }
  }
  if (ex == null) return null;
  const legP = dir * (ex - e) / rr, costR = p.noCost ? 0 : tieredCost(cn, m[iE].t) * costK * e / rr;
  return { cn, k: cn, t: m[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(m[iE].t), day };
}
// p：W(30)、frac(0.20)、stopK(1)、holdD(1)、costK、stopSlip、noCost、ctl："long"（最低 z 做多）／"both"／"random"
function c29(p) {
  const W = p.W ?? 30, frac = p.frac ?? 0.20, ctl = p.ctl || "", out = []; let nSig = 0, nEnt = 0; const rnd = prng(29);
  for (const day of ALLDAYS) {
    if ((day + 1) * D1 < t0) continue;
    const rows = []; for (const cn of coins) { const z = DQ[cn].z[W]?.get(day); if (z != null && !isNaN(z)) rows.push({ cn, z }); }
    if (rows.length < Math.min(10, coins.length)) continue; rows.sort((a, b) => b.z - a.z); const n = Math.max(1, Math.round(rows.length * frac));
    let picks = [];
    if (ctl === "random") { const sh = rows.slice(); for (let i = sh.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [sh[i], sh[j]] = [sh[j], sh[i]]; } picks = sh.slice(0, n).map(r => ({ cn: r.cn, dir: -1 })); }
    else if (ctl === "long") picks = rows.slice(-n).map(r => ({ cn: r.cn, dir: 1 }));
    else if (ctl === "both") picks = [...rows.slice(0, n).map(r => ({ cn: r.cn, dir: -1 })), ...rows.slice(-n).map(r => ({ cn: r.cn, dir: 1 }))];
    else picks = rows.slice(0, n).map(r => ({ cn: r.cn, dir: -1 }));
    for (const { cn, dir } of picks) { nSig++; const x = dayTrade(cn, day, dir, p); if (x) { nEnt++; out.push(x); } }
  }
  return { res: segK(out, 16), raw: out, nEv: nSig, nSig: nEnt };
}
// 時間序列版（BTC＋ETH 2020 起，1h 聚日線）：自己 z ≥ thr 做空（或鏡像做多）
function c29ts(p) {
  const thr = p.thr ?? 1.5, W = 30, dir0 = p.mirror ? 1 : -1, holdD = p.holdD ?? 1, stopK = p.stopK ?? 1, costK = p.costK || 1, out = []; let nSig = 0, nEnt = 0;
  for (const cn of HC) {
    const { d, idx } = HD[cn], k = H[cn].k, kx = hIdx[cn], A = atr(d, 14), lq = d.map(b => Math.log(Math.max(1, b.q || b.c * b.v))); let busy = 0;
    for (let i = W + 1; i < d.length - 2; i++) {
      const day = dk(d[i].t); if ((day + 1) * D1 < hT0 || (day + 1) * D1 < busy) continue;
      let s1 = 0, s2 = 0; for (let j = i - W; j < i; j++) { s1 += lq[j]; s2 += lq[j] ** 2; } const mu = s1 / W, sd = Math.sqrt(Math.max(s2 / W - mu * mu, 1e-12)), z = (lq[i] - mu) / sd;
      if (!(z >= thr)) continue; nSig++;
      const iE = kx.get((day + 1) * D1); if (iE == null || iE + 24 >= k.length || !(A[i] > 0)) continue;
      const dir = dir0, e = k[iE].o, rr = stopK * A[i], st = e - dir * rr, tEnd = (day + 1 + holdD) * D1; nEnt++;
      let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < k.length; j++) { const b = k[j]; if (j > iE && settleBar(b.t)) { const f2 = lastSettle(cn, b.t); if (!isNaN(f2)) legF += -dir * f2 / 100 * e / rr; } if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); tx = b.t + H1; why = "停損"; break; } if (b.t + H1 >= tEnd) { ex = b.c; tx = b.t + H1; why = `持有 ${holdD} 日`; break; } }
      if (ex == null) continue; busy = tx;
      const legP = dir * (ex - e) / rr, costR = tieredCost(cn, k[iE].t, LIQH) * costK * e / rr;
      out.push({ cn, k: cn, t: k[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(k[iE].t, stateH) });
    }
  }
  return { res: segH(out, 2), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const P = {};
  const NEIGH = [["窗 24 日", { W: 24 }], ["窗 36 日", { W: 36 }], ["前 15%（6 檔）", { frac: 0.15 }], ["前 25%（10 檔）", { frac: 0.25 }], ["停損 0.8×ATR", { stopK: 0.8 }], ["停損 1.2×ATR", { stopK: 1.2 }]];
  const EXTRA = [["持有 2 日", { holdD: 2 }], ["對照：z 最低 20% 做多（多腿）", { ctl: "long" }], ["對照：多空雙邊（論文原版）", { ctl: "both" }], ["對照：隨機 8 檔空（審查表 B.8）", { ctl: "random" }], ["無成本版（訊號存在性）", { noCost: true }], ["成本 ×1.5", { costK: 1.5 }, BASE_A15], ["成本 ×2", { costK: 2 }, BASE_A2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block("## 名額②：C29 異常量能（分歧度）做空（CEO 網上研究 12/07；Garfinkel、Hsiao & Hu 2025 Financial Management；U19 固定池 40 幣、15 分K 聚日線 19 個月；原本＝波段A 判定用）", "定義（會前寫死；3 個參數：窗 30 日、前 20%、停損 1×ATR14 日）：每日 UTC 收盤算 z＝(ln 當日成交額 − 前 30 日 ln 成交額平均)／前 30 日標準差（不含當日）；z 最高的前 20% 幣（約 8 檔）→ 隔日 00:00 UTC 開盤市價空；停損＝進場 +1×ATR14（日）（1R）；出場＝隔日收盤（持 1 日）無條件平倉或先觸停損；最多 16 張；成本分級＋費率腿。鄰近 6 組：窗 24／36、前 15／25%、停損 0.8／1.2×ATR。另列：持 2 日、多腿、多空雙邊、隨機 8 檔、無成本、成本 ×1.5／×2、停損滑價。依據：論文高減低 −0.50%／日（t −7.2）、2018-08～2021-12 現貨、無成本、無樣本外。", P, c29, NEIGH, EXTRA, { evName: "選出", sigName: "成交", ctl: "隨機 8 檔若一樣＝只是做空 β（恐慌期）；多腿若也賺＝不是分歧度而是波動；無成本版若為負＝訊號本身不存在、不是成本問題", tail: "；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp2.audit = audit("C29 基準（窗 30、前 20%、停損 1×ATR、持 1 日）", OUT.exp2);
  L.push(`C29 基準逐筆（前 60）：${listTrades(c29({}))}`, "");
  if (HC.length) {
    L.push("### C29 時間序列版（BTC＋ETH 2020 起；自己的 z ≥ 1.5 做空；不判定、只看訊號是否存在）", "", ...HDR);
    OUT.extra.c29ts = {};
    for (const [nm, q] of [["z ≥ 1.5 空", {}], ["　z ≥ 1.2", { thr: 1.2 }], ["　z ≥ 1.8", { thr: 1.8 }], ["　持 2 日", { holdD: 2 }], ["　鏡像多腿", { mirror: true }], ["　成本 ×1.5", { costK: 1.5 }]]) { const r = c29ts(q), v = r.res; OUT.extra.c29ts[nm.trim()] = { res: v, be: breakEven(r.raw), nEv: r.nEv }; L.push(row(nm + `（觸發 ${r.nEv}、損益兩平 ${breakEven(r.raw)}；${byW(v.ALL)}；狀態 ${bySt(v.ALL)}；按年 ${byY(v.ALL)}）`, v)); }
    L.push("");
  }
  console.log("名額② C29 完成", OUT.exp2.res.ALL.n, elapsed());
}

// ===== 補測①：C28 低量濾網反轉（Bianchi 2022）固定池版（不佔名額、不判定上線）=====
function c28(p) {
  const n = Math.min(p.n ?? 5, Math.max(1, Math.floor(coins.length / 4))), out = []; let nSig = 0, nEnt = 0;
  for (const day of ALLDAYS) {
    if ((day + 1) * D1 < t0) continue;
    const rows = []; for (const cn of coins) { const z = DQ[cn].z[30].get(day), r = DQ[cn].ret.get(day); if (z != null && r != null && !isNaN(z) && !isNaN(r) && (p.noFilter || z < 0)) rows.push({ cn, r }); }
    if (rows.length < 2 * n) continue; rows.sort((a, b) => a.r - b.r);
    const picks = [...rows.slice(0, n).map(r => ({ cn: r.cn, dir: 1 })), ...rows.slice(-n).map(r => ({ cn: r.cn, dir: -1 }))];
    for (const { cn, dir } of picks) { nSig++; const x = dayTrade(cn, day, dir, { ...p, atrN: 20 }); if (x) { nEnt++; out.push(x); } }
  }
  return { res: segK(out, 16), raw: out, nEv: nSig, nSig: nEnt };
}
L.push("## 補測①：C28 低量濾網反轉（Bianchi、Babiak、Dickerson 2022）固定池版（12/06 排後題；U19 40 幣；只在量能 z<0 的幣中，日報酬最低 5 檔多、最高 5 檔空、持 1 日、停損 1×ATR20；不佔名額、不判定上線）", "", ...HDR);
OUT.extra.c28 = {};
for (const [nm, q] of [["有成本（分級）", {}], ["無成本（訊號存在性）", { noCost: true }], ["不加量能濾網（純反轉）有成本", { noFilter: true }], ["不加量能濾網 無成本", { noFilter: true, noCost: true }], ["只空腿（最高 5 檔）有成本", { longOff: true }]]) {
  const r = (q.longOff ? (() => { const rr = c28({ ...q }); rr.raw = rr.raw.filter(x => x.side === "空"); rr.res = segK(rr.raw, 16); return rr; })() : c28(q)), v = r.res; OUT.extra.c28[nm] = { res: v, be: breakEven(r.raw), nEv: r.nEv };
  L.push(row(nm + `（選出 ${r.nEv}、損益兩平 ${breakEven(r.raw)}；${byW(v.ALL)}；多空 ${bySd(v.ALL)}；狀態 ${bySt(v.ALL)}；按月 ${monthly(v.ALL).pos}/${monthly(v.ALL).months} 正）`, v));
}
L.push("", "判讀：無成本版平均R ≤0＝固定池上訊號不存在、C28 結案不用等幣池；無成本為正但有成本為負＝「有訊號沒邊」、同 C27 結案；兩者都正且損益兩平 ≥1.5 才排正式名額（屆時仍須處理存活者偏差）。", "");
console.log("補測① C28 完成", elapsed());

L.push(`資料工程：12 月 15 分K 日檔 ${JSON.stringify(DEC)}；fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh47 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日、OI ${Object.keys(OI("BTC")).length} 日（最新 OI 日＝${(() => { const k = Object.keys(OI("BTC")).map(Number); return k.length ? fmtD(Math.max(...k) * D1) : "無"; })()}）；BTC 逐次結算費率 ${(SETTLE.BTC || []).length} 筆；1h 日線 ${HC.map(c => `${c} ${HD[c].d.length} 日`).join("、")}；橫截面可用日 ${ALLDAYS.length}。`, "");

const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const ex1 = OUT.exp1.extra || {};
const s1 = OUT.exp1.res ? `名額① R85 ${nmOf(OUT.exp1)}／審查表 ${OUT.exp1.audit.res}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R、合計 ${OUT.exp1.res.ALL.sumR}R、回撤 ${OUT.exp1.res.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}、共試 ${OUT.exp1.tried} 組合格 ${OUT.exp1.passed} 組；對照 高量 ${ex1["對照：同漲幅但週末量 ≥60%（審查表 B.8）"]?.res.ALL.avgR}R（${ex1["對照：同漲幅但週末量 ≥60%（審查表 B.8）"]?.n} 筆）、不看量 ${ex1["對照：同漲幅不看量"]?.res.ALL.avgR}R（${ex1["對照：同漲幅不看量"]?.n} 筆）、鏡像多腿 ${ex1["對照：鏡像多腿"]?.res.ALL.avgR}R；量比放寬 ≤0.6 ${ex1["量比放寬 ≤0.6（看樣本）"]?.res.ALL.avgR}R（${ex1["量比放寬 ≤0.6（看樣本）"]?.n} 筆）；費率轉正子集 ${ex1["子集：費率由負轉正（R86 線索）"]?.res.ALL.avgR}R（${ex1["子集：費率由負轉正（R86 線索）"]?.n} 筆）；成本 ×1.5 ${ex1["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex1["成本 ×2"]?.res.ALL.avgR}R）` : "名額① R85 未測";
const ex2 = OUT.exp2.extra || {};
const s2 = `名額② C29 ${nmOf(OUT.exp2)}／審查表 ${OUT.exp2.audit.res}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R、合計 ${OUT.exp2.res.ALL.sumR}R、回撤 ${OUT.exp2.res.ALL.dd}%、損益兩平 ${OUT.exp2.be}、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}、共試 ${OUT.exp2.tried} 組合格 ${OUT.exp2.passed} 組；對照 隨機 ${ex2["對照：隨機 8 檔空（審查表 B.8）"]?.res.ALL.avgR}R、多腿 ${ex2["對照：z 最低 20% 做多（多腿）"]?.res.ALL.avgR}R、雙邊 ${ex2["對照：多空雙邊（論文原版）"]?.res.ALL.avgR}R、無成本 ${ex2["無成本版（訊號存在性）"]?.res.ALL.avgR}R；時間序列 BTC＋ETH z≥1.5 ${OUT.extra.c29ts?.["z ≥ 1.5 空"]?.res.ALL.avgR ?? "未測"}R（${OUT.extra.c29ts?.["z ≥ 1.5 空"]?.res.ALL.n ?? 0} 筆）；成本 ×1.5 ${ex2["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${ex2["成本 ×2"]?.res.ALL.avgR}R）`;
const c28s = OUT.extra.c28;
L.push(`結論：${s1}；${s2}；補測① C28 固定池 有成本 ${c28s["有成本（分級）"].res.ALL.n} 筆 ${c28s["有成本（分級）"].res.ALL.avgR}R、無成本 ${c28s["無成本（訊號存在性）"].res.ALL.avgR}R、純反轉無成本 ${c28s["不加量能濾網 無成本"].res.ALL.avgR}R。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report47.md", L.join("\n"));
await fs.writeFile("lab/results47.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
