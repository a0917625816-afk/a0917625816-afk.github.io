// 策略實驗室 第五十三輪（12/13 會議決議；主題＝市場寬度當狀態變數（名額①）＋波動率目標權重覆蓋層（補測）＋兩條統計欄）
// 名額①（CEO 草案 12/13，研究驗證組預審附條件可排；C37 市場寬度濾網 套波段A／波段B；list19 40 幣 15 分K 30 個月，run44／run51 同引擎；原本＝波段A／波段B 本輪重算）：
//   寬度 B(D)：每個 UTC 日 D 00:00，固定池 list19 中「前一根已收盤 4h K 收盤 > 該幣 4h EMA200」的幣數 ÷ 當日 4h EMA200 已有值的幣數（分母 <20 幣＝無資料、視同原本不濾）。
//   波段A／B 進出場完全不動，只加一條：訊號當根所屬 UTC 日的「前一日」B ≥ 50% 才允許開新單（濾網；既有部位照原規則出場）。1 個參數（50%）；EMA200 與現行波段A 共用。
//   鄰近 2 組：40%／60%（±20%）。另列（不佔名額）：(b) 寬度替代 BTC>EMA50（拿掉 BTC 日線濾網、只留 B≥50%）；(c) 寬度轉強版（B 5 日前 <40% 且當日 ≥50% 之後 10 日內才開單）；(d) 寬度改用 4h EMA50；(e) 固定早期池（樣本起點就有資料的幣）算寬度；(f) 隨機禁單對照（同比例隨機日禁多，審查表 B.8）；成本 ×1.5／×2；按月、分狀態、分寬度桶（濾掉群 vs 留下群）、出場桶（停損／跌破 27 根低）、重疊率（B≥50% 與 BTC>EMA50）。
//   假設：波段A 24% 勝率的病因之一是「BTC 帶頭漲、山寨沒跟」時的突破最容易失敗；新資訊只在「BTC 上、寬度低」那塊。濾網合格判準（審查員 12/13）：(a) 勝率提高 (b) 平均R ≥ 原本 90% (c) 回撤 ≤1.2 倍 (d) 樣本內外各 ≥30 (e) 鄰近過半 (f) 濾掉群平均R ≤0 且比留下群低 ≥0.3R、且贏過隨機禁單 (g) 重疊率：訊號日 B≥50% 與 btcUp 同時成立 >85% 或「BTC 上、B<50%」被砍 <15 筆＝分不出來、判不了；(b) 替代版若跟原本差不多＝換皮，併入 BTC<EMA50 家族結案。
// 補測（不佔名額）C38 波動率目標權重覆蓋層（CEO 網上研究 12/13：Harvey 等 2018《The Impact of Volatility Targeting》；Man Group Goodall & Abou Zeid；Bui & Nguyen 2026 arXiv 2602.11708）：進出場不動，每筆權重 w＝clamp(σ目標 ÷ σ實際, 0.25, 1)，σ實際＝進場前 20 根已收盤日 K 對數報酬標準差 ×√365，σ目標＝該幣過去 365 日 σ實際的中位數（≥60 日才算，否則 w=1）；每筆損益＝w×R。3 個參數（20、365、0.25）；鄰近 16／24、292／438；對照 w≡1（原本）與反向組（高波動加碼 w＝clamp(σ實際÷σ目標,0.25,1)）必須輸給主組。老實交代：w 不改方向、勝率不會變，鐵律「勝率提高」不適用 → 只看平均R／回撤比與損益兩平，資訊用、不上線。
// 統計欄（不佔名額、只算筆數與原始數字）：①「taker 吸收背離」（觀察員2 12/13；BTC／ETH／SOL 日線；taker 買賣比 ≥1.10 且 日 OI ≥+2% 且 |日漲跌| ≤1% → 次日開盤空；taker ≤0.90 且 OI ≥+2% 且 |漲跌| ≤1% → 多；停損當日高／低；持有 2 根日 K；4 個參數）；②「週末反彈週一回填空」（空方辯手 12/13；BTC／ETH／SOL；週五日收 < 日線 EMA50 且 週末高 ≥ 週五收 ×1.02 → 週一 00:00 UTC 開盤空；停損週末高；回到週五收或 48h 平；程式化空單 12/09 決議不佔名額，只記統計）。<30 筆或平均R ≤0 就結案不排。
// 偏誤交代（審查表 B）：幣池固定 list19（存活者偏差：清單是 2026-11-10 的成交額前 40，早期新幣未上市 → 分母用當時有資料的幣數、分母 <20 視同無資料；另列固定早期池對照）；指標只用已收盤 K；寬度用「進場前一 UTC 日」的值；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額）；另列 ×1.5／×2；12 月 15 分K 要等月檔；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在報告（名額① 每部門 基準 1＋鄰近 2＋另列 8）；參數總數：波段A 原有 6（55、200、50、20 日、前 10、2ATR、27 根）＋寬度 1＝7，剛好踩審查表 A 第 9 關，報告列明。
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
  FO.refresh53 = { oiPlanned: jobs2.length, oiOk: okO, oiMiss: missO, frDailyPlanned: jobs.length, frDailyOk: okD };
  console.log("費率／OI 補檔", FO.refresh53, elapsed());
}
await refreshFO();
FO.updated = new Date().toISOString();
{ const s = JSON.stringify(FO); console.log("fo-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (!process.env.MOCK && s.length < 2e6) await fs.writeFile("lab/data/fo-daily.json", s); }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr;
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { fr: {}, oi: {} }; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (const b of data[cn].d) { const d = dk(b.t); FO.coins[cn].fr[d] = +((r() - 0.5) * 0.4).toFixed(4); } } }

// ===== 名額①：市場寬度序列（每 UTC 日 00:00 用前一根已收盤 4h K）=====
const hIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].h.forEach((b, i) => m.set(b.t, i)); hIdx[cn] = m; }
const E50H = {}; for (const cn of coins) E50H[cn] = ema(data[cn].h.map(x => x.c), 50);
const firstT = {}; for (const cn of coins) firstT[cn] = data[cn].m[0].t;
const tMin = Math.min(...coins.map(cn => data[cn].m[0].t)), tMax = Math.max(...coins.map(cn => data[cn].m.at(-1).t));
const EARLY = coins.filter(cn => firstT[cn] <= tMin + 7 * D1); // 固定早期池：樣本起點就有資料的幣
const MIN_DEN = process.env.MOCK ? 2 : 20, MIN_DEN_E = process.env.MOCK ? 2 : 15;
const BR = new Map(); // day → { n200, m200, p200, n50, p50, nE, mE, pE }
for (let d = dk(tMin) + 1; d <= dk(tMax) + 1; d++) {
  let n200 = 0, m200 = 0, n50 = 0, m50 = 0, nE = 0, mE = 0;
  for (const cn of coins) { const i = hIdx[cn].get(d * D1 - H4); if (i == null) continue; const P = pre[cn].h; const c = P.c[i].c;
    if (!isNaN(P.e200[i])) { m200++; if (c > P.e200[i]) n200++; if (EARLY.includes(cn)) { mE++; if (c > P.e200[i]) nE++; } }
    if (!isNaN(E50H[cn][i])) { m50++; if (c > E50H[cn][i]) n50++; } }
  const pct = (n, m) => m >= MIN_DEN ? +(n / m * 100).toFixed(1) : NaN;
  BR.set(d, { n200, m200, p200: pct(n200, m200), n50, m50, p50: pct(n50, m50), nE, mE, pE: mE >= MIN_DEN_E ? +(nE / mE * 100).toFixed(1) : NaN });
}
const brPrev = t => BR.get(dk(t) - 1) || null;
const bucketOf = t => { const x = brPrev(t); if (!x || isNaN(x.p200)) return "無寬度資料"; return x.p200 >= 50 ? "寬度 ≥50%（留下）" : "寬度 <50%（濾掉）"; };
// 寬度轉強版：B 5 日前 <40% 且當日 ≥50% → 之後 10 日內允許
const TURN = new Set(); for (const d of BR.keys()) { const a = BR.get(d), b = BR.get(d - 5); if (a && b && !isNaN(a.p200) && !isNaN(b.p200) && b.p200 < 40 && a.p200 >= 50) for (let k = 0; k < 10; k++) TURN.add(d + k); }
const validDays = [...BR.values()].filter(x => !isNaN(x.p200)); const lowFrac = validDays.length ? validDays.filter(x => x.p200 < 50).length / validDays.length : 0.3;
const RANDBAN = new Map(); { const r = prng(53); for (const d of BR.keys()) RANDBAN.set(d, r() < lowFrac); }
function banOf(kind, P) { const thr = P.thr ?? 50; return (cn, t) => { const x = brPrev(t); if (!x) return false;
  if (kind === "br") return !isNaN(x.p200) && x.p200 < thr;
  if (kind === "br50") return !isNaN(x.p50) && x.p50 < thr;
  if (kind === "early") return !isNaN(x.pE) && x.pE < thr;
  if (kind === "turn") return !TURN.has(dk(t) - 1);
  if (kind === "rand") return RANDBAN.get(dk(t) - 1) === true;
  return false; }; }
// 重疊率（樣本期內有寬度資料的日子）
const OVL = { days: 0, up: 0, upAndHi: 0, hi: 0, hiAndUp: 0, upLow: 0 }; for (const [d, x] of BR) { if (isNaN(x.p200) || btcUp.get(d) == null) continue; OVL.days++; const up = btcUp.get(d) === true, hi = x.p200 >= 50; if (up) { OVL.up++; if (hi) OVL.upAndHi++; else OVL.upLow++; } if (hi) { OVL.hi++; if (up) OVL.hiAndUp++; } }
const lastBR = (() => { let ks = [...BR.keys()].filter(d => !isNaN(BR.get(d).p200)); if (!ks.length) ks = [...BR.keys()]; const d = Math.max(...ks); return { day: fmtD(d * D1), ...BR.get(d) }; })();
console.log("寬度", BR.size, "日；最近", JSON.stringify(lastBR), "；早期池", EARLY.length, "幣；低寬度日比例", (lowFrac * 100).toFixed(1) + "%", "；重疊", JSON.stringify(OVL), elapsed());
if (!process.env.MOCK) { const o = { created: new Date().toISOString(), note: "市場寬度：list19 中前一根已收盤 4h K 收盤 > 4h EMA200（或 EMA50）的幣數／當日有值的幣數；day＝UTC 日序號 floor(t/86400000)；[n200, m200, p200, n50, m50, p50]；分母 <20 → p 為 null；每期 lab 腳本重算覆蓋", early: EARLY, days: {} }; for (const [d, x] of [...BR.entries()].sort((a, b) => a[0] - b[0])) o.days[d] = [x.n200, x.m200, isNaN(x.p200) ? null : x.p200, x.n50, x.m50, isNaN(x.p50) ? null : x.p50]; const s = JSON.stringify(o); console.log("breadth-daily.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (s.length < 2e6) await fs.writeFile("lab/data/breadth-daily.json", s); }

// ===== 補測 C38：波動率目標權重 =====
const VOL = {}; // cn → { days:[day], sig:[σ] }
for (const cn of coins) { const d = data[cn].d, days = [], sig = []; for (let i = 20; i < d.length; i++) { let s = 0, s2 = 0, n = 0; for (let j = i - 19; j <= i; j++) { const r = Math.log(d[j].c / d[j - 1].c); if (!isFinite(r)) continue; s += r; s2 += r * r; n++; } if (n < 15) continue; const v = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) * Math.sqrt(365); days.push(dk(d[i].t)); sig.push(v); } VOL[cn] = { days, sig, idx: new Map(days.map((x, i) => [x, i])) }; }
function volW(cn, t, p) { if (!p) return 1; const win = p.win ?? 20, tw = p.tw ?? 365, floor = 0.25, inv = p.inv; const V = VOL[cn]; const i = V.idx.get(dk(t) - 1); if (i == null) return 1;
  // σ實際：視窗 win（主版 20；鄰近 16／24 用近似：以 20 日序列為底，再乘 win/20 的樣本修正不做，改直接重算）
  const d = data[cn].d, di = d.findIndex(b => dk(b.t) === dk(t) - 1); if (di < win) return 1; let s = 0, s2 = 0, n = 0; for (let j = di - win + 1; j <= di; j++) { const r = Math.log(d[j].c / d[j - 1].c); if (!isFinite(r)) continue; s += r; s2 += r * r; n++; } const sr = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) * Math.sqrt(365);
  const lo = Math.max(0, i - tw); const arr = V.sig.slice(lo, i).filter(x => x > 0).sort((a, b) => a - b); if (arr.length < 60 || !(sr > 0)) return 1; const med = arr[Math.floor(arr.length / 2)]; const w = inv ? sr / med : med / sr; return Math.min(1, Math.max(floor, w)); }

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
    const t = c[i + 1].t; if (!(o.noBtc ? top(dk(t) - 1, U).has(cn) : okF(cn, t, U))) continue;
    if (o.ban && o.ban(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, real: 0, took: false, cost: tieredCost(cn, t), state: stateAt(t), basis: bucketOf(t), w: volW(cn, t, o.volP) };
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
const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, early: EARLY, overlap: OVL, lastBreadth: lastBR, exp1: {}, extra: {} };
const L = ["# 策略實驗室 第五十三輪：市場寬度濾網 套波段A／波段B（名額①）＋ 波動率目標權重覆蓋層（補測 C38）＋ 統計欄（taker 吸收背離、週末反彈週一回填空）＋ breadth-daily.json 存檔", "",
  `產生時間：${OUT.created}；資料幣種 ${coins.length}（固定清單 list19 ${U19.length} 幣；固定早期池 ${EARLY.length} 幣）；Binance 15 分K ${MONTHS} 個月；樣本內 ${fmtD(t0)}～${fmtD(cut)}，樣本外 ${fmtD(cut)}～${fmtD(t1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1%；原本＝波段A／波段B（本輪重算）；寬度序列 ${BR.size} 日、最近 ${lastBR.day} 寬度 ${lastBR.p200}%（${lastBR.n200}/${lastBR.m200}；4h EMA50 版 ${lastBR.p50}%）；低寬度（<50%）日比例 ${(lowFrac * 100).toFixed(1)}%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  `重疊率（審查員 (g)）：有寬度資料且有 BTC 狀態的日子 ${OVL.days} 天；btcUp 日 ${OVL.up} 天中 寬度 ≥50% 的佔 ${OVL.up ? (OVL.upAndHi / OVL.up * 100).toFixed(1) : "-"}%、「BTC 上但寬度 <50%」${OVL.upLow} 天；寬度 ≥50% 日 ${OVL.hi} 天中 btcUp 佔 ${OVL.hi ? (OVL.hiAndUp / OVL.hi * 100).toFixed(1) : "-"}%。`, "",
  "偏誤交代（審查表 B）：幣池固定 list19（存活者偏差：早期新幣未上市，分母用當時有資料的幣數、<20 視同無資料；另列固定早期池）；指標只用已收盤 K；寬度用「進場前一 UTC 日」的值；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額）；另列 ×1.5／×2；12 月 15 分K 要等月檔；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；參數總數 波段A 6＋寬度 1＝7（審查表 A 第 9 關邊界，列明）；各試組數寫在下面。", ""];

function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base, bname = opt.bname;
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}）` : ""}、合計 ${v.ALL.sumR}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}${Object.keys(v.ALL.byEv).length ? `；分事件：${byE(v.ALL)}` : ""}；分寬度桶：${byB(v.ALL)}；分幣前 8：${byC(v.ALL)}`, "", ...HDR, row(bname, base), row("基準" + (j.pass ? " ✅" : " ❌"), v));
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

// ===== 名額①：市場寬度濾網 套波段A／波段B =====
const DEFN1 = "定義（會前寫死；1 個參數：寬度門檻 50%）：寬度 B＝list19 中「前一根已收盤 4h K 收盤 > 4h EMA200」的幣數 ÷ 當日 EMA200 有值的幣數（分母 <20＝無資料、不濾）；訊號當根所屬 UTC 日的前一日 B ≥ 50% 才開新單，其餘同原本。鄰近 2 組：40%／60%。另列：(b) 寬度替代 BTC>EMA50（拿掉 BTC 日線濾網）；(c) 寬度轉強版（5 日前 <40% 且當日 ≥50% 後 10 日內）；(d) 寬度用 4h EMA50；(e) 固定早期池算寬度；(f) 隨機禁單對照（同比例）；成本 ×1.5／×2。合格判準加嚴（審查員 12/13）：濾掉群平均R ≤0 且比留下群低 ≥0.3R、且贏過隨機禁單；BTC 上但寬度低被砍 <15 筆＝判不了。";
const sumW = (p, k) => p.byWhy[k] ? `${p.byWhy[k].n} 筆／${p.byWhy[k].avgR}R／合計 ${(p.byWhy[k].n * p.byWhy[k].avgR).toFixed(1)}R` : "0 筆";
for (const S of DEPTS) {
  const fn = p => { const o = { ban: p.kind ? banOf(p.kind, p) : null, noBtc: !!p.noBtc, costMul: p.costK || 1 }; const raw = runRaw(S, o); return { res: seg(raw), raw }; };
  const P = { kind: "br", thr: 50 };
  const NEIGH = [["門檻 40%", { thr: 40 }], ["門檻 60%", { thr: 60 }]];
  const EXTRA = [["(b) 寬度替代 BTC>EMA50（不看 BTC 日線）", { noBtc: true }], ["(c) 寬度轉強版（5 日前 <40% 且當日 ≥50% 後 10 日內）", { kind: "turn" }], ["(d) 寬度用 4h EMA50", { kind: "br50" }], ["(e) 固定早期池算寬度", { kind: "early" }], ["(f) 對照：隨機禁單（同比例隨機日禁多，審查表 B.8）", { kind: "rand" }], ["成本 ×1.5", { costK: 1.5 }, BASE15[S.key]], ["成本 ×2", { costK: 2 }, BASE2[S.key]]];
  const o = block(`## 名額①${S.key === "A" ? "" : "（同題第二部門）"}：市場寬度濾網 套 ${S.name}（list19 40 幣；原本＝${S.name} 本輪重算）`, DEFN1, P, fn, NEIGH, EXTRA, { base: BASE[S.key], bname: `原本 ${S.name}`, ctl: "隨機禁單若和主版差不多＝濾網只是少開單、不是寬度有資訊；(b) 替代版若跟原本差不多＝換皮（併入 BTC<EMA50 家族結案）；(e) 早期池若結論不同＝存活者偏差在作怪", tail: "；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）" });
  o.audit = audit(`市場寬度 ≥50% 才開新單 套 ${S.name}（50%、4h EMA200）`, o);
  const b = BASE[S.key].ALL, v = o.res.ALL; const keep = b.byBasis["寬度 ≥50%（留下）"], cut_ = b.byBasis["寬度 <50%（濾掉）"], nod = b.byBasis["無寬度資料"];
  const fOK = cut_ && keep && cut_.avgR <= 0 && keep.avgR - cut_.avgR >= 0.3;
  L.push(`原本 ${S.name} 分寬度桶：留下 ${keep ? `${keep.n} 筆／${keep.win}%／${keep.avgR}R` : "0 筆"}；濾掉 ${cut_ ? `${cut_.n} 筆／${cut_.win}%／${cut_.avgR}R` : "0 筆"}；無資料 ${nod ? `${nod.n} 筆／${nod.avgR}R` : "0 筆"} → 判準 (f)（濾掉群 ≤0 且低於留下群 ≥0.3R）：${fOK ? "過 ✅" : "沒過 ❌"}${cut_ && cut_.n < 15 ? "（濾掉 <15 筆＝判不了）" : ""}`);
  L.push(`出場桶（出場研究員判準）：原本 停損 ${sumW(b, "停損")}、跌破 27 根低 ${sumW(b, "跌破27根低")}；濾網後 停損 ${sumW(v, "停損")}、跌破 27 根低 ${sumW(v, "跌破27根低")}${b.byWhy["跌破27根低"] && v.byWhy["跌破27根低"] ? `；尾巴合計保留 ${Math.round((v.byWhy["跌破27根低"].n * v.byWhy["跌破27根低"].avgR) / (b.byWhy["跌破27根低"].n * b.byWhy["跌破27根低"].avgR) * 100)}%` : ""}`, "");
  o.fOK = fOK; OUT.exp1[S.key] = o; console.log("名額①", S.key, o.res.ALL.n, elapsed());
}

// ===== 補測 C38：波動率目標權重覆蓋層（資訊用、不上線）=====
L.push("## 補測 C38：波動率目標權重覆蓋層 套波段A／波段B（CEO 網上研究 12/13；進出場不動、只改每筆權重；勝率不變、不適用鐵律、資訊用）", "", "定義：w＝clamp(σ目標÷σ實際, 0.25, 1)，σ實際＝進場前 20 根已收盤日K 對數報酬標準差×√365，σ目標＝該幣過去 365 日 σ實際中位數（≥60 日才算、否則 w=1）；每筆損益＝w×R。鄰近：視窗 16／24、目標窗 292／438。對照：反向組（高波動加碼）。看的是 平均R／回撤 比與合計R 有沒有比原本好、反向組要輸。", "");
const wApply = (tr, p) => tr.map(x => { const w = volW(x.cn, x.t, p); return { ...x, R: w * x.R, gross: w * x.gross, costR: w * x.costR, w }; });
for (const S of DEPTS) {
  const b = BASE[S.key]; L.push(`### ${S.name}`, "", ...HDR, row("原本（w≡1）", b));
  const rows = [["主版（20、365、0.25）", {}], ["視窗 16", { win: 16 }], ["視窗 24", { win: 24 }], ["目標窗 292", { tw: 292 }], ["目標窗 438", { tw: 438 }], ["反向組（高波動加碼）", { inv: true }]];
  const resC = {};
  for (const [nm, p] of rows) { const tr = wApply(RAW[S.key], { win: 20, tw: 365, ...p }); const r = seg(tr); const ws = tr.map(x => x.w); const wAvg = ws.length ? ws.reduce((a, x) => a + x, 0) / ws.length : 1; resC[nm] = { res: r, wAvg: +wAvg.toFixed(3), be: breakEven(tr) }; L.push(row(`　${nm}（平均 w ${wAvg.toFixed(2)}、合計 ${r.ALL.sumR}R、損益兩平 ${breakEven(tr)}）`, r)); }
  const m = resC["主版（20、365、0.25）"].res, inv = resC["反向組（高波動加碼）"].res; const ratio = (x) => x.ALL.dd > 0 ? +(x.ALL.avgR / x.ALL.dd * 100).toFixed(3) : null;
  const good = ratio(m) != null && ratio(b) != null && ratio(m) > ratio(b) && m.ALL.dd < b.ALL.dd && inv.ALL.avgR / Math.max(inv.ALL.dd, 1) < m.ALL.avgR / Math.max(m.ALL.dd, 1);
  L.push("", `判讀：平均R／回撤 原本 ${ratio(b)} → 主版 ${ratio(m)}（反向組 ${ratio(inv)}）；回撤 ${b.ALL.dd}% → ${m.ALL.dd}%；樣本外 ${b.OOS.avgR}R → ${m.OOS.avgR}R → ${good ? "覆蓋層有資訊（回撤降、比值升、反向組輸）；但勝率不變、不符上線標準，只能當部位管理建議報董事長" : "覆蓋層沒加值或反向組沒輸，結案不排"}`, "");
  OUT.extra["volTarget" + S.key] = { rows: resC, good };
}

// ===== 統計欄 ①：taker 吸收背離（BTC／ETH／SOL 日線）=====
function statTaker(costK = 1) { const out = []; let nSig = 0; for (const cn of ["BTC", "ETH", "SOL"]) { if (!data[cn] || !FO.coins[cn]) continue; const d = data[cn].d, ls = FO.coins[cn].ls || {}, oi = FO.coins[cn].oi || {}; for (let i = 1; i < d.length - 2; i++) { const day = dk(d[i].t); const L1 = ls[day], o1 = oi[day], o0 = oi[day - 1]; if (!L1 || !o1 || !o0 || !(o0[0] > 0)) continue; const tk = L1[3], oiChg = o1[0] / o0[0] - 1, chg = d[i].c / d[i].o - 1; if (!(oiChg >= 0.02) || Math.abs(chg) > 0.01) continue; let dir = 0; if (tk >= 1.10) dir = -1; else if (tk <= 0.90) dir = 1; if (!dir) continue; nSig++; const e = d[i + 1].o, st = dir < 0 ? d[i].h : d[i].l, r = Math.abs(e - st); if (!(r > 0) || r / e < 0.002) continue; let ex = null, why = ""; for (let j = i + 1; j <= i + 2; j++) { const b = d[j]; if (dir < 0 ? b.h >= st : b.l <= st) { ex = j === i + 1 ? st : (dir < 0 ? Math.max(b.o, st) : Math.min(b.o, st)); why = "停損"; break; } if (j === i + 2) { ex = b.c; why = "2 日平倉"; } } if (ex == null) continue; const gross = dir * (ex - e) / r, costR = tieredCost(cn, d[i + 1].t) * costK * e / r; out.push({ cn, t: d[i + 1].t, tx: d[i + 2].t + D1, R: gross - costR, gross, costR, why, side: dir < 0 ? "空" : "多", state: stateAt(d[i + 1].t) }); } } return { res: seg(out, 3), raw: out, nSig }; }
{ const s = statTaker(), s15 = statTaker(1.5); const v = s.res; L.push("## 統計欄 ①：taker 吸收背離（觀察員2 12/13；BTC／ETH／SOL 日線；taker ≥1.10／≤0.90、OI ≥+2%、|漲跌| ≤1%、持 2 日；不佔名額）", "", `觸發 ${s.nSig} 次、成交 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、損益兩平 ${breakEven(s.raw)}；多空：${bySd(v.ALL)}；出場桶：${byW(v.ALL)}；狀態：${bySt(v.ALL)}；成本 ×1.5 ${s15.res.ALL.avgR}R`, "", ...HDR, row("taker 吸收背離", v), "", `判讀：${v.ALL.n < 30 ? "樣本 <30 判不了、結案不排" : v.ALL.avgR <= 0 ? "平均R ≤0、結案不排" : "有正數字，可排下一輪正式名額（要另跑鄰近與對照）"}`, ""); OUT.extra.taker = { res: v, nSig: s.nSig, be: breakEven(s.raw), cost15: s15.res.ALL.avgR }; }

// ===== 統計欄 ②：週末反彈週一回填空（BTC／ETH／SOL）=====
function statWeekend(costK = 1) { const out = []; let nSig = 0; for (const cn of ["BTC", "ETH", "SOL"]) { if (!data[cn]) continue; const d = data[cn].d, e50 = ema(d.map(x => x.c), 50); for (let i = 50; i < d.length - 4; i++) { if (new Date(d[i].t).getUTCDay() !== 5) continue; if (!(d[i].c < e50[i])) continue; const sat = d[i + 1], sun = d[i + 2], mon = d[i + 3], tue = d[i + 4]; if (dk(sat.t) !== dk(d[i].t) + 1 || dk(mon.t) !== dk(d[i].t) + 3) continue; const wkHi = Math.max(sat.h, sun.h); if (!(wkHi >= d[i].c * 1.02)) continue; nSig++; const e = mon.o, st = wkHi, tgt = d[i].c, r = st - e; if (!(r > 0) || r / e < 0.002) continue; let ex = null, why = ""; for (const b of [mon, tue]) { if (b.h >= st) { ex = b === mon ? st : Math.max(b.o, st); why = "停損"; break; } if (b.l <= tgt) { ex = tgt; why = "回填"; break; } } if (ex == null) { ex = tue.c; why = "48h 平倉"; } const gross = (e - ex) / r, costR = tieredCost(cn, mon.t) * costK * e / r; out.push({ cn, t: mon.t, tx: tue.t + D1, R: gross - costR, gross, costR, why, side: "空", state: stateAt(mon.t) }); } } return { res: seg(out, 3), raw: out, nSig }; }
{ const s = statWeekend(), s15 = statWeekend(1.5); const v = s.res; L.push("## 統計欄 ②：週末反彈週一回填空（空方辯手 12/13；BTC／ETH／SOL；週五收 <EMA50 且週末高 ≥ 週五收 +2% → 週一開盤空、停損週末高、回填或 48h；不佔名額）", "", `觸發 ${s.nSig} 次、成交 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、損益兩平 ${breakEven(s.raw)}；出場桶：${byW(v.ALL)}；狀態：${bySt(v.ALL)}；成本 ×1.5 ${s15.res.ALL.avgR}R`, "", ...HDR, row("週末反彈週一回填空", v), "", `判讀：${v.ALL.n < 30 ? "樣本 <30 判不了、結案不排" : v.ALL.avgR <= 0 ? "平均R ≤0、結案不排（程式化空單第 N 次）" : "有正數字；但 12/09 決議 BTC<EMA50 期間程式化空單不佔名額，只記錄"}`, ""); OUT.extra.weekend = { res: v, nSig: s.nSig, be: breakEven(s.raw), cost15: s15.res.ALL.avgR }; }

L.push(`資料工程：fo-daily.json ${process.env.MOCK ? "MOCK 不抓" : JSON.stringify(FO.refresh53 || {})}；BTC 費率 ${Object.keys(FR("BTC")).length} 日；breadth-daily.json ${BR.size} 日（早期池 ${EARLY.join("、")}）；最近寬度 ${lastBR.day} ${lastBR.p200}%（${lastBR.n200}/${lastBR.m200}）。`, "");
const g = (o, k) => o.extra[k] ? `${o.extra[k].res.ALL.avgR}R（${o.extra[k].n} 筆、樣本外 ${o.extra[k].res.OOS.n} 筆 ${o.extra[k].res.OOS.avgR}R${o.extra[k].judge.pass ? "、鐵律過" : ""}）` : "未測";
const s1 = ["A", "B"].map(k => { const o = OUT.exp1[k], S = DEPTS.find(s => s.key === k); const b = o.base.ALL; return `${S.name} ${nmOf(o)}／審查表 ${o.audit.res}／判準 (f) ${o.fOK ? "過" : "沒過"}（原本 ${b.n} 筆 ${b.win}%／${b.avgR}R／${b.dd}%；濾網後 ${o.res.ALL.n} 筆 ${o.res.ALL.win}%／${o.res.ALL.avgR}R／${o.res.ALL.dd}%、樣本內 ${o.res.IS.avgR}R／樣本外 ${o.res.OOS.n} 筆 ${o.res.OOS.avgR}R、損益兩平 ${o.be}、鄰近 ${o.overfit.pass}/${o.overfit.n}、共試 ${o.tried} 組合格 ${o.passed} 組；濾掉群 ${b.byBasis["寬度 <50%（濾掉）"] ? `${b.byBasis["寬度 <50%（濾掉）"].n} 筆 ${b.byBasis["寬度 <50%（濾掉）"].avgR}R` : "0 筆"} vs 留下群 ${b.byBasis["寬度 ≥50%（留下）"] ? `${b.byBasis["寬度 ≥50%（留下）"].n} 筆 ${b.byBasis["寬度 ≥50%（留下）"].avgR}R` : "0 筆"}；替代 BTC ${g(o, "(b) 寬度替代 BTC>EMA50（不看 BTC 日線）")}、轉強版 ${g(o, "(c) 寬度轉強版（5 日前 <40% 且當日 ≥50% 後 10 日內）")}、EMA50 版 ${g(o, "(d) 寬度用 4h EMA50")}、早期池 ${g(o, "(e) 固定早期池算寬度")}、隨機禁單 ${g(o, "(f) 對照：隨機禁單（同比例隨機日禁多，審查表 B.8）")}；成本 ×1.5 ${o.extra["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${o.extra["成本 ×2"]?.res.ALL.avgR}R）`; }).join("；");
L.push(`結論：名額① 市場寬度濾網：${s1}；重疊率：btcUp 日中寬度 ≥50% 佔 ${OVL.up ? (OVL.upAndHi / OVL.up * 100).toFixed(1) : "-"}%、「BTC 上但寬度低」${OVL.upLow} 天。補測 C38 波動率目標：波段A ${OUT.extra.volTargetA.good ? "有資訊" : "沒加值"}、波段B ${OUT.extra.volTargetB.good ? "有資訊" : "沒加值"}（勝率不變、不上線）。統計欄：taker 吸收背離 ${OUT.extra.taker.res.ALL.n} 筆 ${OUT.extra.taker.res.ALL.avgR}R；週末反彈週一回填空 ${OUT.extra.weekend.res.ALL.n} 筆 ${OUT.extra.weekend.res.ALL.avgR}R。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report53.md", L.join("\n"));
await fs.writeFile("lab/results53.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
