// 策略實驗室 第五十六輪（12/14 會議決議；主題＝C39 寬度反向濾網 用「run53 沒碰過的資料」驗證（名額①）＋統計欄「OI 枯竭後首次再加槓桿跟隨」）
// 名額①（12/13 決議收錄、12/14 排程）：C39 寬度反向濾網 套波段A／波段B。
//   背景：run53（12/13，資料 2024-06～2026-12）測 C37「寬度 ≥50% 才開新單」淘汰，但分桶發現方向反了——寬度 <50% 那群 125 筆 +0.666R、≥50% 那群 106 筆 +0.008R。
//   這是事後翻假設＝資料窺探，不能在同一段資料再測。合法測法：拿 run53 完全沒碰過的 2021-01～2024-05（Binance 永續 4h 月檔）當樣本外；寬度門檻 50% 與波段A／B 參數全部不改。
//   寬度 B(D)：每個 UTC 日 D 00:00，固定池 list19 中「前一根已收盤 4h K 收盤 > 該幣 4h EMA200」的幣數 ÷ 當日 EMA200 有值的幣數。早期幣少：分母 <15 視同無資料、不濾（另列分母 <20 的版本）。
//   規則：波段A／B 進出場完全不動，只加「訊號當根所屬 UTC 日的前一日 B < 50% 才允許開新單」（反向濾網；既有部位照原規則出場）。1 個參數（50%）；鄰近 2 組：40%／60%。
//   另列（不佔名額）：(e) 固定早期池算寬度、(f) 隨機禁單對照（同比例隨機日禁多，審查表 B.8）、(g) 分母 ≥20 版、(h) 正向版（C37 原方向，對稱對照）、成本 ×1.5／×2；按月、分狀態、分寬度桶、出場桶（停損／跌破 27 根低、尾巴保留 %）、重疊率。
//   判定（會前寫死）：整段新資料都是樣本外，沒有任何參數可調。仍照慣例拆前 65%／後 35% 兩段，兩段都要過鐵律（勝率提高、平均R ≥ 原本 90%、回撤 ≤1.2 倍、各 ≥30 筆）；加嚴三條：(f) 濾掉群（寬度 ≥50%）平均R ≤0 且比留下群低 ≥0.3R；贏過隨機禁單（平均R 與回撤都不輸）；鄰近 40／60 過半。
//   董事長 12/13「本金變多」：另列「一年合計R（合計R÷年數）」，濾網後一年合計R 必須 ≥ 原本 90%，只升平均R、筆數砍一半不算贏（出場研究員 12/14）。出場桶：尾巴（跌破 27 根低）合計 ≥ 原本 90% 算好。
//   舊段（run53）數字只當參考、不計入判定。若新段不成立＝run53 的分桶只是運氣，C39 結案。
// 統計欄（不佔名額、只算筆數與原始數字）：「OI 枯竭後首次再加槓桿跟隨」（觀察員2 12/14）：BTC／ETH／SOL 日線；日 OI（幣計）落在過去 90 日最低 10% 區間，且當日 OI 較前日 ≥+3%、日收陽、量 ≥20 日均量 1.2 倍 → 隔日開盤多；收陰 → 空；停損訊號日低／高；停利 2R；最長 3 日。
//   歸類：OI 當確認條件撞 12/12「不再給 OI 方向確認」決議，去槓桿家族 R62 已結案 → 只記統計；<30 筆或平均R ≤0 結案不排。資料：fo-daily.json 的 oi（BTC 2020-10 起、ETH／SOL 2021-12 起）＋本輪日 K。
// 偏誤交代（審查表 B）：幣池固定 list19（存活者偏差：清單是 2026-11-10 的成交額前 40，2021 年只有約 20–30 幣有資料、而且是「活到 2026 的幣」→ 早期寬度可能偏高；分母 <15 視同無資料、另列早期池與分母 ≥20 版）；指標只用已收盤 K；寬度用「進場前一 UTC 日」；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額、2021 年成交額普遍較低＝成本層較高）；另列 ×1.5／×2；整段 2021-01～2024-05 皆為樣本外（參數在 run53 舊段固定）；各試組數寫在報告（每部門 基準 1＋鄰近 2＋另列 6）；參數總數：波段A 6＋寬度 1＝7（審查表 A 第 9 關邊界，列明）。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

let SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60);
const FROM = process.env.FROM || "2020-09", TO = process.env.TO || "2024-05"; // 月檔範圍（含暖機 4 個月）
const SEG0 = Date.parse("2021-01-01T00:00:00Z"), SEG1 = Date.parse("2024-06-01T00:00:00Z");
const H4 = 144e5, D1 = 864e5;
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
function monthList(from, to) { const out = []; let [y, m] = from.split("-").map(Number); const [y2, m2] = to.split("-").map(Number); while (y < y2 || (y === y2 && m <= m2)) { out.push(`${y}-${String(m).padStart(2, "0")}`); m++; if (m > 12) { m = 1; y++; } } return out; }
const MONTHS = monthList(FROM, TO);
async function binanceK4h(base) {
  const sym = base + "USDT", out = []; let miss = 0;
  for (const ym of MONTHS) {
    let csv = null; try { csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/4h/${sym}-4h-${ym}.zip`, `/tmp/k4-${sym}-${ym}.zip`); } catch (e) { console.log("K 失敗", sym, ym, e.message); }
    if (csv) out.push(...parseK(csv)); else miss++;
  }
  return { k: out, miss };
}
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; } } return out; }
function mock(base, dt = H4, months = 45) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13 + dt % 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = Math.floor(months * 30 * D1 / dt), out = []; let p = 100; const t0 = Date.parse(FROM + "-01T00:00:00Z"); for (let i = 0; i < n; i++) { const sg = 0.004 * Math.sqrt(dt / 9e5), o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 300 + s % 7) * sg * 0.15); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v: 1e5 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)) }); p = c; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ===== 固定幣清單（list19）與 4h 月檔 =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const data = {}, COV = {};
for (const base of LIST19) {
  if (Object.keys(data).length >= N_COINS) break;
  try { const r = process.env.MOCK ? { k: mock(base), miss: 0 } : await binanceK4h(base); const h = r.k; COV[base] = { bars: h.length, miss: r.miss, first: h.length ? fmtD(h[0].t) : null }; if (h.length < 1500) { console.log("太短", base, h.length); continue; } data[base] = { h, d: agg(h, D1) }; } catch (e) { console.log("失敗", base, e.message); }
}
const coins = Object.keys(data); console.log("幣種", coins.length, "月檔", MONTHS.length, elapsed());
if (!data.BTC) throw new Error("沒有 BTC 資料");
const U19 = LIST19.filter(c => data[c]);

// ===== 濾網（同現行機器人）=====
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const dc = {}; coins.forEach(cn => { const m = new Map(); data[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; });
const rkCache = new Map();
function top(day, U) { const key = U.key + ":" + day; if (rkCache.has(key)) return rkCache.get(key); const sc = []; for (const cn of U.list) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(key, s); return s; }
const btcUpF = day => btcUp.get(day) === true;
const okF = (cn, t, U) => btcUpF(dk(t) - 1) && top(dk(t) - 1, U).has(cn);
const UNI19 = { key: "19", list: U19 };
const bA = atr(bD, 14);
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const pre = {};
for (const cn of coins) { const c = data[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
const LIQ = {}; for (const cn of coins) { const d = data[cn].d, m = new Map(); let s = 0; const q = d.map(b => b.c * b.v); for (let i = 0; i < d.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(d[i].t), s / 30); } LIQ[cn] = m; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
function tieredCost(cn, t) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; }

// ===== 市場寬度序列（每 UTC 日 00:00 用前一根已收盤 4h K）=====
const hIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].h.forEach((b, i) => m.set(b.t, i)); hIdx[cn] = m; }
const firstT = {}; for (const cn of coins) firstT[cn] = data[cn].h[0].t;
const tMin = Math.min(...coins.map(cn => data[cn].h[0].t)), tMax = Math.max(...coins.map(cn => data[cn].h.at(-1).t));
const EARLY = coins.filter(cn => firstT[cn] <= tMin + 7 * D1);
const MIN_DEN = process.env.MOCK ? 2 : 15, MIN_DEN_20 = process.env.MOCK ? 3 : 20, MIN_DEN_E = process.env.MOCK ? 2 : 10;
const BR = new Map();
for (let d = dk(tMin) + 1; d <= dk(tMax) + 1; d++) {
  let n200 = 0, m200 = 0, nE = 0, mE = 0;
  for (const cn of coins) { const i = hIdx[cn].get(d * D1 - H4); if (i == null) continue; const P = pre[cn]; const c = P.c[i].c; if (!isNaN(P.e200[i])) { m200++; if (c > P.e200[i]) n200++; if (EARLY.includes(cn)) { mE++; if (c > P.e200[i]) nE++; } } }
  const pct = (n, m, md) => m >= md ? +(n / m * 100).toFixed(1) : NaN;
  BR.set(d, { n200, m200, p200: pct(n200, m200, MIN_DEN), p20: pct(n200, m200, MIN_DEN_20), nE, mE, pE: pct(nE, mE, MIN_DEN_E) });
}
const brPrev = t => BR.get(dk(t) - 1) || null;
const bucketOf = t => { const x = brPrev(t); if (!x || isNaN(x.p200)) return "無寬度資料"; return x.p200 < 50 ? "寬度 <50%（留下）" : "寬度 ≥50%（濾掉）"; };
const segDays = [...BR.entries()].filter(([d]) => d * D1 >= SEG0 && d * D1 < SEG1);
const validDays = segDays.map(([, x]) => x).filter(x => !isNaN(x.p200)); const hiFrac = validDays.length ? validDays.filter(x => x.p200 >= 50).length / validDays.length : 0.5;
const noDataDays = segDays.length - validDays.length;
const RANDBAN = new Map(); { const r = prng(56); for (const d of BR.keys()) RANDBAN.set(d, r() < hiFrac); }
function banOf(kind, P) { const thr = P.thr ?? 50; return (cn, t) => { const x = brPrev(t); if (!x) return false;
  if (kind === "inv") return !isNaN(x.p200) && x.p200 >= thr;          // C39 反向：寬度 ≥thr 禁多（只在 <thr 開單）
  if (kind === "inv20") return !isNaN(x.p20) && x.p20 >= thr;          // 分母 ≥20 版
  if (kind === "invE") return !isNaN(x.pE) && x.pE >= thr;             // 早期池版
  if (kind === "fwd") return !isNaN(x.p200) && x.p200 < thr;            // C37 正向（對稱對照）
  if (kind === "rand") return RANDBAN.get(dk(t) - 1) === true;
  return false; }; }
const OVL = { days: 0, up: 0, upAndHi: 0, hi: 0, hiAndUp: 0, upLow: 0 }; for (const [d, x] of segDays) { if (isNaN(x.p200) || btcUp.get(d) == null) continue; OVL.days++; const up = btcUp.get(d) === true, hi = x.p200 >= 50; if (up) { OVL.up++; if (hi) OVL.upAndHi++; else OVL.upLow++; } if (hi) { OVL.hi++; if (up) OVL.hiAndUp++; } }
const byYearCov = {}; for (const [d, x] of segDays) { const y = fmtD(d * D1).slice(0, 4); const o = byYearCov[y] ||= { days: 0, valid: 0, denSum: 0, hi: 0 }; o.days++; if (!isNaN(x.p200)) { o.valid++; o.denSum += x.m200; if (x.p200 >= 50) o.hi++; } }
console.log("寬度", BR.size, "日；新段", segDays.length, "日、有值", validDays.length, "日、高寬度比例", (hiFrac * 100).toFixed(1) + "%；早期池", EARLY.length, "幣；重疊", JSON.stringify(OVL), elapsed());
if (!process.env.MOCK) { const o = { created: new Date().toISOString(), note: "run56 早期段市場寬度（2020-09～2024-05 4h 月檔）：list19 中前一根已收盤 4h K 收盤 > 4h EMA200 的幣數／當日有值幣數；day＝UTC 日序號；[n200, m200, p200(分母≥15 否則 null)]；只供研究，不供機器人", early: EARLY, coverage: COV, days: {} }; for (const [d, x] of [...BR.entries()].sort((a, b) => a[0] - b[0])) o.days[d] = [x.n200, x.m200, isNaN(x.p200) ? null : x.p200]; const s = JSON.stringify(o); console.log("breadth-early.json 大小", (s.length / 1e6).toFixed(2), "MB"); if (s.length < 2e6) await fs.writeFile("lab/data/breadth-early.json", s); }

// ===== 波段引擎（run44／run53 同版；o.ban(cn,t) 禁多、o.costMul）=====
function trades(cn, S, U, o = {}) {
  const x = S.x, costMul = o.costMul || 1;
  const P = pre[cn], c = P.c, a = P.a, out = [];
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
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byCoin = {}, byMonth = {}, byBasis = {}, byYear = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byCoin, x.cn, x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); acc(byYear, new Date(x.t).toISOString().slice(0, 4), x.R); if (x.basis) acc(byBasis, x.basis, x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? SEG1 : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), cagr: eq > 0 ? +((Math.pow(eq, 1 / Y) - 1) * 100).toFixed(1) : -100, dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byCoin: fin(byCoin), byMonth: fin(byMonth), byBasis: fin(byBasis), byYear: fin(byYear) };
}
const t0 = SEG0, t1 = SEG1, cut = t0 + SPLIT * (t1 - t0);
const seg = (tr, mo = 5) => ({ IS: portfolio(tr, t0, cut, mo), OOS: portfolio(tr, cut, t1, mo), ALL: portfolio(tr, t0, t1, mo) });
const row = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R）|`;
const HDR = ["| 版本 | 新段前 65% 勝率/平均R/回撤（筆數） | 新段後 35% 勝率/平均R/回撤（筆數） | 新段全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("前段", base.IS, v.IS), ...whySeg("後段", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const bySt = p => Object.entries(p.byState).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byW = p => Object.entries(p.byWhy).map(([k, v]) => `${k} ${v.n} 筆（${v.avgR}R）`).join("、") || "無";
const byC = p => Object.entries(p.byCoin).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${k} ${v.n} 筆／${v.avgR}R`).join("；") || "無";
const byB = p => Object.entries(p.byBasis).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byY = p => Object.entries(p.byYear).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const XA = { tp: 0, f: 0, be: false }, XB = { tp: 1, f: 0.33, be: true };
const DEPTS = [{ key: "A", name: "波段A", x: XA }, { key: "B", name: "波段B（1R先平1/3＋保本）", x: XB }];
const runRaw = (S, o) => U19.flatMap(cn => trades(cn, S, UNI19, o));
const RAW = {}, BASE = {}, BASE15 = {}, BASE2 = {};
for (const S of DEPTS) { RAW[S.key] = runRaw(S); BASE[S.key] = seg(RAW[S.key]); BASE15[S.key] = seg(costMul(RAW[S.key], 1.5)); BASE2[S.key] = seg(costMul(RAW[S.key], 2)); console.log("原本", S.key, BASE[S.key].ALL.n, elapsed()); }

// ===== 報告 =====
const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, early: EARLY, coverage: COV, overlap: OVL, hiFrac, noDataDays, segDays: segDays.length, byYearCov, exp1: {}, extra: {} };
const L = ["# 策略實驗室 第五十六輪：C39 寬度反向濾網 用 run53 沒碰過的 2021-01～2024-05 驗證（名額①）＋ 統計欄「OI 枯竭後首次再加槓桿跟隨」", "",
  `產生時間：${OUT.created}；資料幣種 ${coins.length}／list19 ${LIST19.length}（固定早期池 ${EARLY.length} 幣：${EARLY.join("、")}）；Binance 永續 4h 月檔 ${FROM}～${TO}（暖機 4 個月）；判定段 ${fmtD(t0)}～${fmtD(t1)}，拆 前 65% ${fmtD(t0)}～${fmtD(cut)}／後 35% ${fmtD(cut)}～${fmtD(t1)}（整段都是樣本外：門檻 50% 與波段A／B 參數在 run53 舊段就固定、本輪不調）；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1%；原本＝波段A／波段B（新段重算）；寬度有值 ${validDays.length}/${segDays.length} 日（分母 <15 無值 ${noDataDays} 日）、高寬度（≥50%）日比例 ${(hiFrac * 100).toFixed(1)}%`, "",
  `寬度覆蓋（按年）：${Object.entries(byYearCov).map(([y, o]) => `${y} 有值 ${o.valid}/${o.days} 日、平均分母 ${o.valid ? (o.denSum / o.valid).toFixed(1) : "-"} 幣、高寬度 ${o.valid ? (o.hi / o.valid * 100).toFixed(0) : "-"}%`).join("；")}`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、前段與後段（各 ≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。加嚴（12/13 審查表 B.8＋出場研究員 12/14）：濾掉群平均R ≤0 且比留下群低 ≥0.3R；贏過隨機禁單（平均R 與回撤都不輸）；一年合計R ≥ 原本 90%；尾巴（跌破 27 根低）合計 ≥ 原本 90%。樣本 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  `重疊率（新段、有寬度資料且有 BTC 狀態的日子 ${OVL.days} 天）：btcUp 日 ${OVL.up} 天中 寬度 ≥50% 的佔 ${OVL.up ? (OVL.upAndHi / OVL.up * 100).toFixed(1) : "-"}%、「BTC 上但寬度 <50%」${OVL.upLow} 天；寬度 ≥50% 日 ${OVL.hi} 天中 btcUp 佔 ${OVL.hi ? (OVL.hiAndUp / OVL.hi * 100).toFixed(1) : "-"}%。`, "",
  "偏誤交代（審查表 B）：幣池固定 list19（存活者偏差：清單是 2026-11-10 的成交額前 40、都是「活到 2026 的幣」，2021 年當時有資料的幣較少且偏向後來成功的幣 → 早期寬度可能偏高；分母 <15 視同無資料、另列早期池與分母 ≥20 版）；指標只用已收盤 K；寬度用「進場前一 UTC 日」；進場用下一根開盤價；停損成交＝停損價或該根開盤較差者、同根先碰停損算停損；成本分級（依前一日 30 日均成交額，2021 年成交額普遍較低＝成本層較高）；另列 ×1.5／×2；整段皆為樣本外、本輪無任何參數可調；參數總數 波段A 6＋寬度 1＝7（審查表 A 第 9 關邊界，列明）；各試組數寫在下面。", "",
  `run53 舊段參考（2024-06～2026-12，不計入判定）：波段A 原本 231 筆 22.5%／+0.364R／回撤 23.2%，分桶 寬度 <50% 125 筆 +0.666R、≥50% 106 筆 +0.008R；波段B 276 筆 +0.199R，分桶 136 筆 +0.38R vs 140 筆 +0.024R；隨機禁 35% 127 筆 +0.594R 也「鐵律過」＝小樣本砍單容易矇過鐵律。`, ""];

function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base, bname = opt.bname;
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `新段全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R（一年 ${v.ALL.perYear}R；原本一年 ${base.ALL.perYear}R）；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；分寬度桶：${byB(v.ALL)}；按年：${byY(v.ALL)}；分幣前 8：${byC(v.ALL)}`, "", ...HDR, row(bname, base), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL), month: monthly(vv.ALL) }; nAll++; if (nj.pass) npAll++; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
  o.overfit = { n: nn, pass: np, ok: nn === 0 ? true : np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll;
  o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  L.push("", `基準 分狀態：${bySt(v.ALL)}；按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${extras.length}）、合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；後段${o.oosDecay ? "衰退 ❌" : "沒衰退"}（前段 ${v.IS.avgR}R → 後段 ${v.OOS.avgR}R${o.oosDecay ? "，低於前段 50%" : ""}）`);
  if (opt.ctl) L.push(`對照組（審查表 B.8）：${opt.ctl}`);
  L.push(`判定（鐵律＋鄰近＋損益兩平）：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**"}${opt.tail || ""}`, "");
  return o;
}
function audit(name, o) {
  const v = o.res, v15 = o.extra["成本 ×1.5"]?.res, kill = [], fix = []; let res;
  if (v.OOS.n < 30 || v.IS.n < 30) { res = "判不了"; kill.push(`前段 ${v.IS.n}／後段 ${v.OOS.n} 筆，有一段 <30`); }
  else {
    if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`前段或後段平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`);
    if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`);
    if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`);
    if (o.be != null && o.be < 1.5) kill.push(`損益兩平 ${o.be} <1.5`);
    if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`後段平均R ${v.OOS.avgR} < 前段 ${v.IS.avgR} 的 50%`);
    if (o.month.pos * 2 < o.month.months) fix.push(`按月正月數 ${o.month.pos}/${o.month.months} 不到一半`);
    if (o.overfit.n && o.overfit.pass * 2 < o.overfit.n) kill.push(`鄰近合格 ${o.overfit.pass}/${o.overfit.n} 不到一半（尖峰）`);
    if (!o.judge.pass) fix.push("鐵律未過（" + o.judge.why.join("；") + "）");
    if (o.fOK === false) fix.push("分桶判準 (f) 沒過（濾掉群不是 ≤0 或差距 <0.3R）");
    if (o.randOK === false) fix.push("沒贏過隨機禁單對照");
    if (o.yearOK === false) fix.push("一年合計R 低於原本 90%（本金變多指示）");
    if (o.tailOK === false) fix.push("尾巴合計保留 <90%");
    res = kill.length ? "淘汰" : fix.length ? "再修" : "合格";
  }
  const gates = [...kill, ...fix]; const line = `【審查表】${name}：${res} — 觸發關卡：${gates.length ? gates.join("；") : "無（全過）"}`;
  L.push(line, ""); console.log(line); return { res, gates };
}
const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";

// ===== 名額①：C39 寬度反向濾網 套波段A／波段B（新段）=====
const DEFN1 = "定義（會前寫死；1 個參數：寬度門檻 50%，run53 固定、本輪不調）：寬度 B＝list19 中「前一根已收盤 4h K 收盤 > 4h EMA200」的幣數 ÷ 當日 EMA200 有值的幣數（分母 <15＝無資料、不濾）；訊號當根所屬 UTC 日的前一日 B < 50% 才開新單（反向：山寨多數還沒站上均線＝早期突破才做），其餘同原本。鄰近 2 組：40%／60%。另列：(e) 固定早期池算寬度；(f) 隨機禁單對照（同比例隨機日禁多）；(g) 分母 ≥20 版；(h) 正向版（C37 原方向，對稱對照）；成本 ×1.5／×2。合格判準加嚴：濾掉群（寬度 ≥50%）平均R ≤0 且比留下群低 ≥0.3R；贏過隨機禁單；一年合計R ≥ 原本 90%；尾巴合計 ≥ 原本 90%。";
const sumW = (p, k) => p.byWhy[k] ? `${p.byWhy[k].n} 筆／${p.byWhy[k].avgR}R／合計 ${p.byWhy[k].sumR}R` : "0 筆";
const RANDKEY = "(f) 對照：隨機禁單（同比例隨機日禁多，審查表 B.8）";
for (const S of DEPTS) {
  const fn = p => { const o = { ban: p.kind ? banOf(p.kind, p) : null, costMul: p.costK || 1 }; const raw = runRaw(S, o); return { res: seg(raw), raw }; };
  const P = { kind: "inv", thr: 50 };
  const NEIGH = [["門檻 40%", { thr: 40 }], ["門檻 60%", { thr: 60 }]];
  const EXTRA = [["(e) 固定早期池算寬度", { kind: "invE" }], [RANDKEY, { kind: "rand" }], ["(g) 分母 ≥20 才算寬度", { kind: "inv20" }], ["(h) 正向版（寬度 ≥50% 才開單，C37 原方向）", { kind: "fwd" }], ["成本 ×1.5", { costK: 1.5 }, BASE15[S.key]], ["成本 ×2", { costK: 2 }, BASE2[S.key]]];
  const o = block(`## 名額①${S.key === "A" ? "" : "（同題第二部門）"}：C39 寬度反向濾網（寬度 <50% 才開新單）套 ${S.name}（新段 2021-01～2024-05；原本＝${S.name} 新段重算）`, DEFN1, P, fn, NEIGH, EXTRA, { base: BASE[S.key], bname: `原本 ${S.name}`, ctl: "隨機禁單若和主版差不多＝濾網只是少開單、不是寬度有資訊；(h) 正向版若也合格＝寬度沒方向資訊；(e) 早期池若結論不同＝存活者偏差在作怪", tail: "；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）" });
  const b = BASE[S.key].ALL, v = o.res.ALL; const keep = b.byBasis["寬度 <50%（留下）"], cut_ = b.byBasis["寬度 ≥50%（濾掉）"], nod = b.byBasis["無寬度資料"];
  o.fOK = !!(cut_ && keep && cut_.n >= 15 && cut_.avgR <= 0 && keep.avgR - cut_.avgR >= 0.3);
  const rnd = o.extra[RANDKEY]?.res; o.randOK = !!(rnd && v.avgR >= rnd.ALL.avgR && v.dd <= rnd.ALL.dd + 1e-9);
  o.yearOK = v.perYear >= 0.9 * b.perYear;
  const tb = b.byWhy["跌破27根低"], tv = v.byWhy["跌破27根低"]; o.tailKeep = tb && tv && tb.sumR > 0 ? +(tv.sumR / tb.sumR).toFixed(2) : null; o.tailOK = o.tailKeep == null ? null : o.tailKeep >= 0.9;
  o.audit = audit(`C39 寬度 <50% 才開新單 套 ${S.name}（50%、4h EMA200；新段 2021-01～2024-05）`, o);
  L.push(`原本 ${S.name} 新段分寬度桶：留下（<50%）${keep ? `${keep.n} 筆／${keep.win}%／${keep.avgR}R` : "0 筆"}；濾掉（≥50%）${cut_ ? `${cut_.n} 筆／${cut_.win}%／${cut_.avgR}R` : "0 筆"}；無資料 ${nod ? `${nod.n} 筆／${nod.avgR}R` : "0 筆"} → 判準 (f)（濾掉群 ≥15 筆且 ≤0 且低於留下群 ≥0.3R）：${o.fOK ? "過 ✅" : "沒過 ❌"}${cut_ && cut_.n < 15 ? "（濾掉 <15 筆＝判不了）" : ""}`);
  L.push(`隨機禁單對照：主版 ${v.avgR}R／回撤 ${v.dd}% vs 隨機 ${rnd ? `${rnd.ALL.avgR}R／${rnd.ALL.dd}%` : "-"} → ${o.randOK ? "贏過 ✅" : "沒贏過 ❌"}；一年合計R：原本 ${b.perYear}R → 濾網後 ${v.perYear}R（${o.yearOK ? "≥90% ✅" : "<90% ❌"}）`);
  L.push(`出場桶（出場研究員判準）：原本 停損 ${sumW(b, "停損")}、跌破 27 根低 ${sumW(b, "跌破27根低")}；濾網後 停損 ${sumW(v, "停損")}、跌破 27 根低 ${sumW(v, "跌破27根低")}${o.tailKeep != null ? `；尾巴合計保留 ${Math.round(o.tailKeep * 100)}%（${o.tailOK ? "≥90% ✅" : "<90% ❌"}）` : ""}`);
  L.push(`新段 vs 舊段：新段留下群 ${keep ? keep.avgR : "-"}R／濾掉群 ${cut_ ? cut_.avgR : "-"}R（舊段 run53：${S.key === "A" ? "+0.666R／+0.008R" : "+0.38R／+0.024R"}）→ ${o.fOK ? "方向在新資料上也成立" : "方向在新資料上不成立＝run53 的分桶是運氣（或只屬於 2024–2026 那段行情）"}`, "");
  OUT.exp1[S.key] = o; console.log("名額①", S.key, o.res.ALL.n, elapsed());
}

// ===== 統計欄：OI 枯竭後首次再加槓桿跟隨（BTC／ETH／SOL 日線）=====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { oi: {} }; let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let v = 1e5; for (const b of data[cn].d) { v *= 1 + (r() - 0.5) * 0.1; FO.coins[cn].oi[dk(b.t)] = [Math.round(v), Math.round(v * 1.02)]; } } }
function statOI(costK = 1) { const out = []; let nSig = 0, nLowDays = 0; for (const cn of ["BTC", "ETH", "SOL"]) { if (!data[cn] || !FO.coins[cn]) continue; const d = data[cn].d, oi = FO.coins[cn].oi || {}, v20 = sma(d.map(x => x.v), 20); for (let i = 91; i < d.length - 4; i++) { const t = d[i].t; if (t < SEG0 || t >= SEG1) continue; const day = dk(t); const o1 = oi[day], o0 = oi[day - 1]; if (!o1 || !o0 || !(o0[0] > 0)) continue; const hist = []; for (let k = 1; k <= 90; k++) { const h = oi[day - k]; if (h && h[0] > 0) hist.push(h[0]); } if (hist.length < 60) continue; const sorted = [...hist].sort((a, b) => a - b), p10 = sorted[Math.floor(sorted.length * 0.1)]; if (!(o0[0] <= p10)) continue; nLowDays++; const oiChg = o1[0] / o0[0] - 1; if (!(oiChg >= 0.03)) continue; if (!(d[i].v >= 1.2 * v20[i])) continue; const dir = d[i].c > d[i].o ? 1 : d[i].c < d[i].o ? -1 : 0; if (!dir) continue; nSig++; const e = d[i + 1].o, st = dir > 0 ? d[i].l : d[i].h, r = Math.abs(e - st); if (!(r > 0) || r / e < 0.002) continue; const tgt = e + dir * 2 * r; let ex = null, why = ""; for (let j = i + 1; j <= i + 3; j++) { const b = d[j]; const hitS = dir > 0 ? b.l <= st : b.h >= st, hitT = dir > 0 ? b.h >= tgt : b.l <= tgt; if (hitS) { ex = j === i + 1 ? (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)) : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); why = "停損"; break; } if (hitT) { ex = tgt; why = "停利 2R"; break; } if (j === i + 3) { ex = b.c; why = "3 日平倉"; } } if (ex == null) continue; const gross = dir * (ex - e) / r, costR = tieredCost(cn, d[i + 1].t) * costK * e / r; out.push({ cn, t: d[i + 1].t, tx: d[i + 3].t + D1, R: gross - costR, gross, costR, why, side: dir > 0 ? "多" : "空", state: stateAt(d[i + 1].t) }); } } return { res: seg(out, 3), raw: out, nSig, nLowDays }; }
{ const s = statOI(), s15 = statOI(1.5); const v = s.res; const sides = {}; for (const x of s.raw) { const o = sides[x.side] ||= { n: 0, s: 0, w: 0 }; o.n++; o.s += x.R; if (x.R > 0) o.w++; }
  L.push("## 統計欄：OI 枯竭後首次再加槓桿跟隨（觀察員2 12/14；BTC／ETH／SOL 日線；OI 在 90 日最低 10% 區間、日 OI ≥+3%、量 ≥1.2 倍、收陽多／收陰空、停損訊號日低高、2R 或 3 日；5 個參數；不佔名額）", "", `資料：fo-daily.json 日 OI（BTC 2020-10 起、ETH／SOL 2021-12 起）；新段內 OI 低檔日 ${s.nLowDays} 天、觸發 ${s.nSig} 次、成交 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、損益兩平 ${breakEven(s.raw)}；多空：${Object.entries(sides).map(([k, o]) => `${k} ${o.n} 筆／${(o.w / o.n * 100).toFixed(0)}%／${(o.s / o.n).toFixed(3)}R`).join("；") || "無"}；出場桶：${byW(v.ALL)}；狀態：${bySt(v.ALL)}；成本 ×1.5 ${s15.res.ALL.avgR}R`, "", ...HDR, row("OI 枯竭後再加槓桿跟隨", v), "", `判讀：${v.ALL.n < 30 ? "樣本 <30 判不了、結案不排" : v.ALL.avgR <= 0 ? "平均R ≤0、結案不排" : "有正數字；但 OI 當確認條件撞 12/12 決議，要排正式名額須由會議裁決（另跑鄰近與隨機對照）"}`, ""); OUT.extra.oiRelev = { res: v, nSig: s.nSig, nLowDays: s.nLowDays, be: breakEven(s.raw), cost15: s15.res.ALL.avgR, sides }; }

L.push(`資料工程：4h 月檔 ${MONTHS.length} 個月 × list19 ${LIST19.length} 幣；有資料 ${coins.length} 幣（${coins.map(cn => `${cn} ${COV[cn].first}`).join("、")}）；缺檔（404）合計 ${Object.values(COV).reduce((a, x) => a + x.miss, 0)} 檔；breadth-early.json ${BR.size} 日已存（只供研究）。`, "");
const g = (o, k) => o.extra[k] ? `${o.extra[k].res.ALL.avgR}R（${o.extra[k].n} 筆、後段 ${o.extra[k].res.OOS.n} 筆 ${o.extra[k].res.OOS.avgR}R${o.extra[k].judge.pass ? "、鐵律過" : ""}）` : "未測";
const s1 = ["A", "B"].map(k => { const o = OUT.exp1[k], S = DEPTS.find(s => s.key === k); const b = o.base.ALL; return `${S.name} ${nmOf(o)}／審查表 ${o.audit.res}／分桶 (f) ${o.fOK ? "過" : "沒過"}／隨機 ${o.randOK ? "贏" : "沒贏"}／一年合計R ${o.yearOK ? "過" : "沒過"}（原本新段 ${b.n} 筆 ${b.win}%／${b.avgR}R／${b.dd}%、一年 ${b.perYear}R；濾網後 ${o.res.ALL.n} 筆 ${o.res.ALL.win}%／${o.res.ALL.avgR}R／${o.res.ALL.dd}%、一年 ${o.res.ALL.perYear}R、前段 ${o.res.IS.avgR}R／後段 ${o.res.OOS.n} 筆 ${o.res.OOS.avgR}R、損益兩平 ${o.be}、鄰近 ${o.overfit.pass}/${o.overfit.n}、共試 ${o.tried} 組合格 ${o.passed} 組；留下群 ${b.byBasis["寬度 <50%（留下）"] ? `${b.byBasis["寬度 <50%（留下）"].n} 筆 ${b.byBasis["寬度 <50%（留下）"].avgR}R` : "0 筆"} vs 濾掉群 ${b.byBasis["寬度 ≥50%（濾掉）"] ? `${b.byBasis["寬度 ≥50%（濾掉）"].n} 筆 ${b.byBasis["寬度 ≥50%（濾掉）"].avgR}R` : "0 筆"}；早期池 ${g(o, "(e) 固定早期池算寬度")}、隨機禁單 ${g(o, RANDKEY)}、分母≥20 ${g(o, "(g) 分母 ≥20 才算寬度")}、正向版 ${g(o, "(h) 正向版（寬度 ≥50% 才開單，C37 原方向）")}；成本 ×1.5 ${o.extra["成本 ×1.5"]?.res.ALL.avgR}R、×2 ${o.extra["成本 ×2"]?.res.ALL.avgR}R；尾巴保留 ${o.tailKeep != null ? Math.round(o.tailKeep * 100) + "%" : "-"}）`; }).join("；");
L.push(`結論：名額① C39 寬度反向濾網（新段 2021-01～2024-05）：${s1}；重疊率：btcUp 日中寬度 ≥50% 佔 ${OVL.up ? (OVL.upAndHi / OVL.up * 100).toFixed(1) : "-"}%、「BTC 上但寬度低」${OVL.upLow} 天；寬度有值 ${validDays.length}/${segDays.length} 日。統計欄：OI 枯竭後再加槓桿 ${OUT.extra.oiRelev.res.ALL.n} 筆 ${OUT.extra.oiRelev.res.ALL.avgR}R。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report56.md", L.join("\n"));
await fs.writeFile("lab/results56.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
