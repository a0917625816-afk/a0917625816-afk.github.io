// 策略實驗室 第四十三輪（12/03 會議決議）
// 名額①（C23 6h 動能＋ATR 移動停損 簡化版；CEO 網上研究 11/25，Nguyen 2026 arXiv:2602.11708 的簡化；原本＝波段A）：U19 全部、各幣獨立；K 線＝6 小時 K（由 15 分K 聚合，UTC 00/06/12/18 對齊）；MOM = c[i]/c[i−L] − 1（L=20）；門檻 θ = k × σ_L，σ_L = 過去 20 根單根 6h 對數報酬標準差 × √L（k=1.0）；MOM 由 ≤θ 轉 >θ → 下一根 6h 開盤市價做多；濾網：前一日 30 日均成交額 ≥1 億U（不看 BTC EMA50，故意不加）；初始停損 = 進場 − α×ATR14(6h)（α=2.5）；之後 Chandelier 移動停損 = 進場後最高 high − α×ATR14（只上不下、每根收盤更新、下一根用）；沒有停利；1R＝初始停損距離；每幣最多 1 張、組合最多 10 張。鄰近 6 組：L=16／24、α=2.0／3.0、k=0.8／1.2。另列：對稱空腿、多空合併、成本 ×1.5／×2、停損滑價 0.3%、分狀態、按月、出場三桶、分幣前 8。
// 名額②（C19 時序動能百分位濾網；CEO 網上研究 11/23，Han/Kang/Ryu；套在波段A 上；原本＝波段A）：市場組合指數 I＝每 UTC 日 U19 各幣日收盤報酬以前一日 30 日均成交額（LIQ）加權平均累乘；ret_N(d) = I(d)/I(d−N) − 1（N=28）；百分位＝ret_N(d) 在自己過去 365 日 ret_N 值中的分位（不足 365 用現有、至少 120 日否則不允許開單）；允許做多＝百分位 ≥ 2/3。變體 A＝把波段A okF 的「BTC 日線 > EMA50」換成「C19 允許」（前 10 名動能選幣保留）；變體 B＝BTC>EMA50 且 C19 允許。鄰近 4 組（只對變體 A）：N=22／34、分位 ≥0.75／≥0.5。另列：成本 ×1.5／×2、按月、分狀態、允許日數佔比與重疊率。
// 補測（不佔名額）：evb 分事件三桶（FOMC／CPI／NFP 各列筆數／勝率／平均R／合計R，樣本內外、按月、成本 ×1.5／×2）；日內B／C／D 按月拆開（B＝≥5 億U、C＝B＋避事件、D＝B＋避趨勢上）。
// 偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K、已結算費率（前一 UTC 日合計）；6h K 由 15 分K 聚合（UTC 00/06/12/18 對齊）、進場用下一根 6h 開盤價；Chandelier 停損用前一根收盤更新、下一根才生效；停損成交價＝停損價或該根開盤較差者、同根先碰停損算停損；C19 指數用前一日 LIQ 加權、無前視；百分位只用過去值（不含當日）；成本分級、另列 ×1.5／×2 與停損滑價 0.3%；費率腿＝跨 00／08／16 結算點時收（付）當日費率 ÷3；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在報告。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr, rsi } from "../scripts/ta-core.mjs";

let SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 30);
const M15 = 9e5, H4 = 144e5, D1 = 864e5, H1 = 36e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";

async function fetchZipCsv(url, tmp) {
  const r = await fetch(url);
  if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status);
  await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer()));
  return execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString();
}
async function binance15(base) {
  const sym = base + "USDT", out = [], now = new Date();
  for (let k = MONTHS; k >= 1; k--) {
    const ym = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7);
    const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/15m/${sym}-15m-${ym}.zip`, `/tmp/k-${sym}.zip`);
    if (!csv) continue;
    for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 6 || isNaN(+x[0])) continue; out.push({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] }); }
  }
  return out;
}
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; } } return out; }
function mock(base) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = MONTHS * 30 * 96, out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * M15; for (let i = 0; i < n; i++) { const sg = 0.004, o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 900 + s % 7) * sg * 0.15); out.push({ t: t0 + i * M15, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v: 1e7 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)) }); p = c; } return out; }

// ===== 固定幣清單 =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const want = [...LIST19];
const data = {};
for (const base of want) {
  if (Object.keys(data).length >= N_COINS) break;
  try { const m = process.env.MOCK ? mock(base) : await binance15(base); console.log(base, m.length); if (m.length < 35000) continue; data[base] = { m, h: agg(m, H4), d: agg(m, D1) }; } catch (e) { console.log("失敗", base, e.message); }
}
const EVENTS_LIST = [["2024-05-01","14:00","FOMC"],["2024-05-03","08:30","NFP"],["2024-05-15","08:30","CPI"],["2024-06-07","08:30","NFP"],["2024-06-12","08:30","CPI"],["2024-06-12","14:00","FOMC"],["2024-07-05","08:30","NFP"],["2024-07-11","08:30","CPI"],["2024-07-31","14:00","FOMC"],["2024-08-02","08:30","NFP"],["2024-08-14","08:30","CPI"],["2024-09-06","08:30","NFP"],["2024-09-11","08:30","CPI"],["2024-09-18","14:00","FOMC"],["2024-10-04","08:30","NFP"],["2024-10-10","08:30","CPI"],["2024-11-01","08:30","NFP"],["2024-11-07","14:00","FOMC"],["2024-11-13","08:30","CPI"],["2024-12-06","08:30","NFP"],["2024-12-11","08:30","CPI"],["2024-12-18","14:00","FOMC"],["2025-01-10","08:30","NFP"],["2025-01-15","08:30","CPI"],["2025-01-29","14:00","FOMC"],["2025-02-07","08:30","NFP"],["2025-02-12","08:30","CPI"],["2025-03-07","08:30","NFP"],["2025-03-12","08:30","CPI"],["2025-03-19","14:00","FOMC"],["2025-04-04","08:30","NFP"],["2025-04-10","08:30","CPI"],["2025-05-02","08:30","NFP"],["2025-05-07","14:00","FOMC"],["2025-05-13","08:30","CPI"],["2025-06-06","08:30","NFP"],["2025-06-11","08:30","CPI"],["2025-06-18","14:00","FOMC"],["2025-07-03","08:30","NFP"],["2025-07-15","08:30","CPI"],["2025-07-30","14:00","FOMC"],["2025-08-01","08:30","NFP"],["2025-08-12","08:30","CPI"],["2025-09-05","08:30","NFP"],["2025-09-11","08:30","CPI"],["2025-09-17","14:00","FOMC"],["2025-10-24","08:30","CPI"],["2025-10-29","14:00","FOMC"],["2025-11-20","08:30","NFP"],["2025-12-10","14:00","FOMC"],["2025-12-16","08:30","NFP"],["2025-12-18","08:30","CPI"],["2026-01-09","08:30","NFP"],["2026-01-13","08:30","CPI"],["2026-01-28","14:00","FOMC"],["2026-02-11","08:30","NFP"],["2026-02-13","08:30","CPI"],["2026-03-06","08:30","NFP"],["2026-03-11","08:30","CPI"],["2026-03-18","14:00","FOMC"],["2026-04-03","08:30","NFP"],["2026-04-10","08:30","CPI"],["2026-04-29","14:00","FOMC"],["2026-05-08","08:30","NFP"],["2026-05-12","08:30","CPI"],["2026-06-05","08:30","NFP"],["2026-06-10","08:30","CPI"],["2026-06-17","14:00","FOMC"],["2026-07-02","08:30","NFP"],["2026-07-14","08:30","CPI"],["2026-07-29","14:00","FOMC"],["2026-08-07","08:30","NFP"],["2026-08-12","08:30","CPI"],["2026-09-04","08:30","NFP"],["2026-09-11","08:30","CPI"],["2026-09-16","14:00","FOMC"],["2026-10-02","08:30","NFP"],["2026-10-14","08:30","CPI"],["2026-10-28","14:00","FOMC"],["2026-11-06","08:30","NFP"],["2026-11-10","08:30","CPI"]];
const PPI_LIST = ["2024-05-14","2024-06-13","2024-07-12","2024-08-13","2024-09-12","2024-10-11","2024-11-14","2024-12-12","2025-01-14","2025-02-13","2025-03-13","2025-04-11","2025-05-15","2025-06-12","2025-07-16","2025-08-14","2025-09-10","2025-11-25","2026-01-14","2026-01-30","2026-02-27","2026-03-18","2026-04-14","2026-05-13","2026-06-11","2026-07-15","2026-08-13","2026-09-10","2026-10-15","2026-11-13"].map(d => [d, "08:30", "PPI"]);
const coins = Object.keys(data); console.log("幣種", coins.length, elapsed());
const U19 = LIST19.filter(c => data[c]);
console.log("list19 可用", U19.length);

// ===== 濾網（同現行機器人；排行依清單各算一份）=====
const dk = t => Math.floor(t / D1);
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const dc = {}; coins.forEach(cn => { const m = new Map(); data[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; });
const rkCache = new Map();
function top(day, U) { const key = U.key + ":" + day; if (rkCache.has(key)) return rkCache.get(key); const sc = []; for (const cn of U.list) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(key, s); return s; }
const btcUpF = day => btcUp.get(day) === true; // 預設 BTC 日線 > EMA50（可被 o.filterBTC 取代，見 trades）
const okF = (cn, t, U, bf = btcUpF) => bf(dk(t) - 1) && top(dk(t) - 1, U).has(cn);
const UNI19 = { key: "19", list: U19 };

// ===== 市場狀態（第十二輪定義）、趨勢上（日內 D 用）=====
const bA = atr(bD, 14);
const stateMap = new Map(), trendUp = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); trendUp.set(dk(b.t), !(r5 <= -0.08 || ap >= 0.045) && b.c > bE[i] * 1.03); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const trendBlock = t => trendUp.get(dk(t) - 1) === true;

// ===== 指標、成本 =====
const pre = {};
for (const cn of coins) for (const tf of ["h", "m", "d"]) { const c = data[cn][tf]; (pre[cn] ||= {})[tf] = { c, a: atr(c, 14), e20: ema(c.map(x => x.c), 20), e200: ema(c.map(x => x.c), 200), v20: sma(c.map(x => x.v), 20) }; }
const LIQ = {}; for (const cn of coins) { const d = data[cn].d, m = new Map(); let s = 0; const q = d.map(b => b.c * b.v); for (let i = 0; i < d.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(d[i].t), s / 30); } LIQ[cn] = m; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
function tieredCost(cn, t) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; }
const mIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].m.forEach((b, i) => m.set(b.t, i)); mIdx[cn] = m; }

// ===== 重大事件日曆 =====
function nthSunday(y, mo, n) { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); }
function etToUtc(dateStr, hm) { const [y, mo, d] = dateStr.split("-").map(Number); const [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const dstStart = nthSunday(y, 2, 2) + 2 * H1, dstEnd = nthSunday(y, 10, 1) + 2 * H1; const off = (local >= dstStart && local < dstEnd) ? 4 : 5; return local + off * H1; }
const EV = EVENTS_LIST.map(([d, t, k]) => ({ t: etToUtc(d, t), k })).sort((a, b) => a.t - b.t);
const EVP = [...EVENTS_LIST, ...PPI_LIST].map(([d, t, k]) => ({ t: etToUtc(d, t), k })).sort((a, b) => a.t - b.t);
const evBlock = t => EV.some(e => t >= e.t - 4 * H1 && t < e.t + 4 * H1); // 日內 C：FOMC／CPI／非農 前後 4h
const evNear = (t, before, after) => EVP.some(e => e.t >= t - before && e.t <= t + after);

// ===== 費率／OI（lab/data/fo-daily.json，本輪只讀不補）=====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const FR = cn => (FO.coins[cn] || { fr: {} }).fr, OI = cn => (FO.coins[cn] || { oi: {} }).oi;
const oiLast = (cn, d) => { const x = OI(cn)[d]; return x ? x[0] : NaN; };
const oiChg = (cn, d, k = 1) => { const a = oiLast(cn, d), b = oiLast(cn, d - k); return a > 0 && b > 0 ? a / b - 1 : NaN; };
const frAt = (cn, d) => { const v = FR(cn)[d]; return v == null ? NaN : v; };
if (process.env.MOCK) { for (const cn of coins) { FO.coins[cn] = { fr: {}, oi: {} }; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let o = 1e9; for (const b of data[cn].d) { const d = dk(b.t); o *= 1 + (r() - 0.5) * 0.3; FO.coins[cn].oi[d] = [Math.round(o), Math.round(o * 1.05)]; FO.coins[cn].fr[d] = +((r() - 0.5) * 0.4).toFixed(4); } } }

// ===== 交易引擎（六個部門共用；o.costMul 成本倍數、o.stopMul 停損倍數、o.ban(cn,t) 禁多；o.mid={N,lvl,keep27} 中點移動停損出場；o.filterBTC(day) 取代 okF 的 BTC>EMA50 判斷，預設維持原本）=====
function passF(cn, t, f) { if (f.liq) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= f.liq * 1e6)) return false; } if (f.ev && evBlock(t)) return false; if (f.trend && trendBlock(t)) return false; return true; }
function quality(P, i, q) { const b = P.c[i], rng = b.h - b.l; if (q.vol && !(b.v > q.vol * P.v20[i])) return false; if (q.cs && !(rng > 0 && (b.c - b.l) / rng >= q.cs)) return false; return true; }
function midOf(c, i, N, lvl) { let hi = -Infinity, lo = Infinity; for (let j = i - N + 1; j <= i; j++) { hi = Math.max(hi, c[j].c); lo = Math.min(lo, c[j].c); } return lo + lvl * (hi - lo); }
function trades(cn, S, U, o = {}) {
  const kind = S.kind, x = S.x, f = S.f, q = S.q, stopMul = o.stopMul || 1, costMul = o.costMul || 1, mid = o.mid;
  const tf = kind === "swing" ? "h" : "m", P = pre[cn][tf], c = P.c, a = P.a, out = [];
  const N = kind === "swing" ? 55 : 192, M = 27, stopK = (kind === "swing" ? 2 : 6) * stopMul;
  let pos = null, doneDay = -1;
  for (let i = Math.max(N, 210); i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.l <= pos.st) { ex = Math.min(b.o, pos.st); why = pos.trail ? "中點停損" : "停損"; }
      else {
        if (x.tp && !pos.took && b.h >= pos.e + x.tp * pos.r) { pos.took = true; pos.real += x.f * x.tp; if (x.be) pos.st = Math.max(pos.st, pos.e + 0.05 * pos.r); }
        if (kind === "swing" && (!mid || mid.keep27)) { let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) { ex = b.c; why = "跌破27根低"; } }
        else if (kind !== "swing" && b.t + M15 >= pos.dayEnd) { ex = b.c; why = "收盤"; }
        if (ex == null && mid && kind === "swing") { const m = midOf(c, i, mid.N, mid.lvl); if (m > pos.st) { pos.st = m; pos.trail = true; } if (b.c < pos.st) { ex = c[i + 1].o; why = "收盤跌破中點"; } }
      }
      if (ex != null) { const left = pos.took ? 1 - x.f : 1; const gross = pos.real + left * (ex - pos.e) / pos.r, costR = pos.cost * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + (kind === "swing" ? H4 : M15), R: gross - costMul * costR, gross, costR, state: pos.state, why, bars: i - pos.i }); pos = null; }
      continue;
    }
    if (kind === "intra") { const day = dk(b.t); if (day === doneDay || b.t >= day * D1 + 20 * 36e5) continue; }
    let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(b.c > hi)) continue;
    if (kind === "swing" && !(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!okF(cn, t, U, o.filterBTC || btcUpF)) continue;
    if (kind === "intra") doneDay = dk(b.t);
    if (!quality(P, i, q)) continue;
    if (!passF(cn, t, f)) continue;
    if (o.ban && o.ban(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    let st = e - r; if (mid && kind === "swing") { const m = midOf(c, i, mid.N, mid.lvl); if (m > st && m < e) st = m; }
    pos = { e, r: e - st, st, t, i: i + 1, real: 0, took: false, trail: false, dayEnd: (dk(b.t) + 1) * D1, cost: tieredCost(cn, t), state: stateAt(t) };
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, bySide = {}, byCoin = {}, byMonth = {}; let legF = 0, legP = 0;
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; legF += x.legF || 0; legP += x.legP || 0; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(bySide, x.side || "多", x.R); acc(byCoin, x.cn, x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); }
  settle(Infinity); const Y = ((to === Infinity ? Date.now() : to) - from) / (365 * D1);
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, legF: n ? +(legF / n).toFixed(3) : 0, legP: n ? +(legP / n).toFixed(3) : 0, cagr: eq > 0 ? +((Math.pow(eq, 1 / Y) - 1) * 100).toFixed(1) : -100, dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), bySide: fin(bySide), byCoin: fin(byCoin), byMonth: fin(byMonth) };
}
const t0 = Math.min(...coins.map(cn => data[cn].m[0].t)) + 30 * D1, t1 = Math.max(...coins.map(cn => data[cn].m.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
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
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
// 按月：正月數／總月數、最好與最差月、是否靠 1–2 個月撐（最大兩個月合計R 佔總R 比例）
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const XA = { tp: 0, f: 0, be: false }, XB = { tp: 1, f: 0.33, be: true }, QI = { vol: 1.5, cs: 0.6 };
const DEPTS = [
  { key: "A", name: "波段A", kind: "swing", q: {}, x: XA, f: {} },
  { key: "B", name: "波段B（1R先平1/3＋保本）", kind: "swing", q: {}, x: XB, f: {} },
  { key: "I", name: "日內（≥1 億U）", kind: "intra", q: QI, x: XA, f: { liq: 100 } },
];
const runRaw = (S, U, o) => U.list.flatMap(cn => trades(cn, S, U, o));
const RAW = {}, BASE = {};
for (const S of DEPTS) { RAW[S.key] = runRaw(S, UNI19); BASE[S.key] = seg(RAW[S.key]); console.log("原本", S.key, BASE[S.key].ALL.n, elapsed()); }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const dIdx = {}; for (const cn of coins) { const m = new Map(); data[cn].d.forEach((b, i) => m.set(dk(b.t), i)); dIdx[cn] = m; }
const fundSum = (cn, d0, d1) => { let s = 0, k = 0; for (let d = d0; d < d1; d++) { const f = frAt(cn, d); if (!isNaN(f)) { s += f; k++; } } return { s, k }; };
if (process.env.MOCK) for (const cn of coins) for (const k in FO.coins[cn].fr) FO.coins[cn].fr[k] = +(FO.coins[cn].fr[k] * 0.3 + (cn.charCodeAt(0) % 5) * 0.01 * Math.sin(+k / 9)).toFixed(4);
const BIG3 = new Set(["BTC", "ETH", "SOL"]);
const legs = tr => tr.length ? `價格腿 ${(tr.reduce((a, x) => a + (x.legP || 0), 0) / tr.length).toFixed(3)}R、費率腿 ${(tr.reduce((a, x) => a + (x.legF || 0), 0) / tr.length).toFixed(3)}R／筆` : "—";
function sharpe30(cn, day) { const i = dIdx[cn].get(day); if (i == null || i < 31) return NaN; const d = data[cn].d, rs = []; for (let j = i - 29; j <= i; j++) rs.push(Math.log(d[j].c / d[j - 1].c)); const mu = rs.reduce((a, x) => a + x, 0) / rs.length, sd = Math.sqrt(rs.reduce((a, x) => a + (x - mu) ** 2, 0) / (rs.length - 1)); return sd > 0 ? mu / sd * Math.sqrt(365) : NaN; }
const dayStart = dk(t0), dayEnd = dk(t1);
function portfolioK(ts0, from, to, maxOpen = 16) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0, lf = 0, lp = 0; const byState = {}, byWhy = {}, bySide = {}, byCoin = {}, byMonth = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); const key = x.k || x.cn; if (open.length >= maxOpen || open.some(o => (o.k || o.cn) === key)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; lf += x.legF || 0; lp += x.legP || 0; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(bySide, x.side || "多", x.R); acc(byCoin, x.cn, x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); }
  settle(Infinity); const Y = ((to === Infinity ? Date.now() : to) - from) / (365 * D1);
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, legF: n ? +(lf / n).toFixed(3) : 0, legP: n ? +(lp / n).toFixed(3) : 0, cagr: eq > 0 ? +((Math.pow(eq, 1 / Y) - 1) * 100).toFixed(1) : -100, dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), bySide: fin(bySide), byCoin: fin(byCoin), byMonth: fin(byMonth) };
}
const segK = (tr, mo = 16) => ({ IS: portfolioK(tr, t0, cut, mo), OOS: portfolioK(tr, cut, Infinity, mo), ALL: portfolioK(tr, t0, Infinity, mo) });
const bySd = p => Object.entries(p.bySide).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";


// ===== 共用：日 ATR、R48 濾網、順跌 Sharpe =====
const dATR = (cn, day) => { const i = dIdx[cn].get(day); return i == null ? NaN : pre[cn].d.a[i]; };
const dClose = (cn, day) => { const i = dIdx[cn].get(day); return i == null ? NaN : data[cn].d[i].c; };
// R48（觀察員2 11/26）：BTC 連續 2 個 UTC 日費率日合計 ≤0 且 2 日 OI ≥ +3% 且 2 日跌幅 ≤5% → 當日收盤後觸發；之後 72h（3 個 UTC 日）或遇到費率日合計 >0 的日子結束後解除
const R48 = new Set(), R48trig = [];
{ const d = data.BTC.d; for (let i = 2; i < d.length; i++) { const day = dk(d[i].t); const f0 = frAt("BTC", day), f1 = frAt("BTC", day - 1), oc = oiChg("BTC", day, 2), r2 = d[i].c / d[i - 2].c - 1; if (f0 <= 0 && f1 <= 0 && oc >= 0.03 && r2 >= -0.05) { R48trig.push(day); for (let k = 1; k <= 3; k++) { R48.add(day + k); if (frAt("BTC", day + k) > 0) break; } } } }
const r48Active = day => R48.has(day);
console.log("R48 觸發", R48trig.length, "禁空日", R48.size, elapsed());
const settleBar = t => { const h = new Date(t).getUTCHours(), mi = new Date(t).getUTCMinutes(); return mi === 0 && (h === 0 || h === 8 || h === 16); };

// ===== 共用 =====
const BTC_E50 = new Map(); bD.forEach((b, i) => BTC_E50.set(dk(b.t), bE[i]));
const atrCache = {}; const atrN = (cn, n) => (atrCache[cn + ":" + n] ||= atr(data[cn].m, n));
const panicDay = day => dClose("BTC", day - 1) < BTC_E50.get(day - 1) * 0.92;
function evSplit(raw) { const m = {}; for (const x of raw) { const v = m[x.ev] ||= { n: 0, w: 0, s: 0 }; v.n++; if (x.R > 0) v.w++; v.s += x.R; } return Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${(v.w / v.n * 100).toFixed(0)}%／${(v.s / v.n).toFixed(3)}R`).join("；") || "無"; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }


// ===== 共用：各幣日線 EMA50／EMA20／RSI、4h 索引 =====
const dE50 = {}, dE20 = {}, dRSI = {}, hIdx = {};
for (const cn of coins) { const d = data[cn].d, cl = d.map(x => x.c); dE50[cn] = ema(cl, 50); dE20[cn] = ema(cl, 20); dRSI[cn] = rsi(cl, 14); const m = new Map(); data[cn].h.forEach((b, i) => m.set(b.t, i)); hIdx[cn] = m; }
const belowE50 = (cn, day) => { const i = dIdx[cn].get(day); return i != null && dE50[cn][i] > 0 && data[cn].d[i].c < dE50[cn][i]; };
const aboveE50 = (cn, day) => { const i = dIdx[cn].get(day); return i != null && dE50[cn][i] > 0 && data[cn].d[i].c > dE50[cn][i]; };
const EVDAYS = new Set(EV.map(e => dk(e.t)));


// ===== 共用：evb 事件括號單 bracket（補測①用；每筆記 ev: 事件種類 ev.k）=====
function bracket(p) {
  const cns = p.cns || ["BTC", "ETH"], brK = p.brK ?? 1, tgtR = p.tgtR ?? 2, hold = p.hold ?? 16, an = p.atrN ?? 14, win = p.win ?? 8, costK = p.costK || 1, stopSlip = p.stopSlip || 0, list = p.evs || EV, out = [];
  let nEv = 0, nSig = 0;
  for (const cn of cns) {
    if (!data[cn]) continue; const m = data[cn].m, idx = mIdx[cn], A = atrN(cn, an); const seen = new Set();
    for (const ev of list) {
      if (ev.t < t0 || ev.t > t1 - 2 * D1) continue;
      const i1 = idx.get(ev.t); if (i1 == null || i1 < 300 || i1 + 60 >= m.length) continue;
      if (seen.has(ev.t)) continue; seen.add(ev.t); if (cn === cns[0]) nEv++;
      const P0 = m[i1 - 1].c, w = brK * A[i1 - 1]; if (!(w > 0)) continue;
      const up = P0 + w, dn = P0 - w; let hit = null;
      for (let j = i1; j < i1 + win; j++) { const b = m[j]; const u = b.h >= up, d = b.l <= dn; if (u && d) { hit = "both"; break; } if (u) { hit = { dir: 1, j, e: Math.max(b.o, up) }; break; } if (d) { hit = { dir: -1, j, e: Math.min(b.o, dn) }; break; } }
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
      out.push({ cn, k: cn, t: m[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: dir < 0 ? "空" : "多", state: stateAt(m[iE].t), ev: ev.k });
    }
  }
  return { res: segK(out, p.maxOpen || cns.length), raw: out, nEv, nSig };
}

// ===== 報告 =====
const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, exp1: {}, exp2: {}, extra: {} };
const L = ["# 策略實驗室 第四十三輪：C23 6h 動能＋ATR 移動停損（名額①）＋ C19 時序動能百分位濾網（名額②）＋ 審查表補測（evb 分事件三桶、日內B／C／D 按月拆開）", "",
  `產生時間：${OUT.created}；資料幣種 ${coins.length}（固定清單 list19 ${U19.length} 幣）；Binance 15 分K ${MONTHS} 個月；樣本內 ${fmtD(t0)}～${fmtD(cut)}，樣本外 ${fmtD(cut)}～${fmtD(t1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1%；名額①／② 原本＝波段A（最多 5 張，用 seg(runRaw(波段A)) 算，與 run42 相同）；事件 FOMC／CPI／非農 ${EV.length} 場；費率資料 ${Object.keys(FR("BTC")).length} 日`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K、已結算費率（前一 UTC 日合計）；C23 的 6h K 由 15 分K 聚合（UTC 00/06/12/18 對齊），訊號用已收盤的 6h K、進場用下一根 6h 開盤價；Chandelier 移動停損用前一根收盤更新、下一根才生效（只上不下）；停損成交價＝停損價或該根開盤較差者、同根先碰停損算停損；C19 市場組合指數用前一日的 30 日均成交額（LIQ）加權、無前視；百分位只用過去值（不含當日、最多 365 日、至少 120 日）；波段A 用 okF 的前一日訊號（BTC>EMA50 或 C19 允許）；成本分級、另列 ×1.5／×2 與停損滑價 0.3%；費率腿＝跨 00／08／16 結算點時收（付）當日費率 ÷3；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在下面。", ""];
const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const baseA = BASE.A, base15 = seg(costMul(RAW.A, 1.5)), base2 = seg(costMul(RAW.A, 2));
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base || baseA, bname = opt.bname || "原本 波段A（判定用）";
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0, npAll = j.pass ? 1 : 0, nAll = 1;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}）` : ""}；${r.raw[0]?.legP != null ? legs(r.raw) : "價格腿／費率腿：波段引擎未分腿"}；損益兩平成本倍數 ${be}；出場三桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}${r.raw[0]?.ev ? `；分${opt.evLabel || "幣"}：${evSplit(r.raw)}` : ""}；分幣前 8：${byC(v.ALL)}`, "", ...HDR, row(bname, base), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL), month: monthly(vv.ALL) }; nAll++; if (nj.pass) npAll++; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}；多空 ${bySd(vv.ALL)}${rr.raw[0]?.ev ? `；${evSplit(rr.raw)}` : ""}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
  o.overfit = { n: nn, pass: np, ok: nn === 0 ? true : np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll;
  o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  L.push("", `基準 分狀態：${bySt(v.ALL)}；按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${extras.length}）、合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R${o.oosDecay ? "，低於樣本內 50%" : ""}）`);
  if (opt.ctl) L.push(`對照組（審查表 B.8）：${opt.ctl}`);
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**"}${opt.tail || ""}`, "");
  return o;
}
// 審查表 A 自動列：依數字判 合格／再修／淘汰／判不了
function audit(name, o) {
  const v = o.res, v15 = o.extra["成本 ×1.5"]?.res, kill = [], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else {
    if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`);
    if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`);
    if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`);
    if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`);
    if (o.month.pos * 2 < o.month.months) fix.push(`按月正月數 ${o.month.pos}/${o.month.months} 不到一半`);
    if (o.overfit.n && o.overfit.pass * 2 < o.overfit.n) kill.push(`鄰近合格 ${o.overfit.pass}/${o.overfit.n} 不到一半（尖峰）`);
    res = kill.length ? "淘汰" : fix.length ? "再修" : "合格";
  }
  const gates = [...kill, ...fix]; const line = `【審查表】${name}：${res} — 觸發關卡：${gates.length ? gates.join("；") : "無（全過）"}`;
  L.push(line, ""); console.log(line); return { res, gates };
}

// ===== 名額①：C23 6h 動能＋ATR 移動停損（簡化版；U19 各幣獨立；原本＝波段A）=====
const H6 = 6 * H1;
const k6 = {}; for (const cn of U19) { const c = agg(data[cn].m, H6); k6[cn] = { c, a: atr(c, 14), lr: c.map((b, i) => i ? Math.log(b.c / c[i - 1].c) : NaN) }; }
// 一根 dt 長的 K 內的結算點（00／08／16 UTC）；進場那根不算 K 開盤當下的結算點（同 run42 settleBar 寫法）
const settlesIn = (t, dt, isEntry) => { const out = [], d0 = Math.floor(t / D1); for (let d = d0; d * D1 < t + dt; d++) for (const h of [0, 8, 16]) { const s = d * D1 + h * H1; if (s >= t && s < t + dt && !(isEntry && s === t)) out.push(s); } return out; };
function c23(p) {
  const Lm = p.L ?? 20, alpha = p.alpha ?? 2.5, kk = p.k ?? 1, W = 20, liq = p.liq ?? 100e6, costK = p.costK || 1, stopSlip = p.stopSlip || 0, side = p.side ?? 1, cns = p.cns || U19, out = [];
  let nSig = 0, nEnt = 0;
  for (const cn of cns) {
    const K = k6[cn]; if (!K) continue; const c = K.c, A = K.a, lr = K.lr;
    // σ_L＝過去 W=20 根單根 6h 對數報酬的樣本標準差 × √L；θ＝k×σ_L；sig[i]＝+1（MOM>θ）／−1（MOM<−θ）／0
    const sig = new Array(c.length).fill(0);
    for (let i = Math.max(Lm, W); i < c.length; i++) { let mu = 0; for (let j = i - W + 1; j <= i; j++) mu += lr[j]; mu /= W; let vv = 0; for (let j = i - W + 1; j <= i; j++) vv += (lr[j] - mu) ** 2; const th = kk * Math.sqrt(vv / (W - 1)) * Math.sqrt(Lm); if (!(th > 0)) continue; const mom = c[i].c / c[i - Lm].c - 1; sig[i] = mom > th ? 1 : mom < -th ? -1 : 0; }
    let pos = null; // 每幣同時最多 1 張
    for (let i = Math.max(Lm, W) + 1; i < c.length - 1; i++) {
      const b = c[i];
      if (pos) {
        const dir = pos.dir;
        for (const s of settlesIn(b.t, H6, i === pos.i)) { const f2 = frAt(cn, dk(s)); if (!isNaN(f2)) pos.legF += -dir * f2 / 3 / 100 * pos.e / pos.r; }
        let ex = null, why = "";
        if (dir > 0 ? b.l <= pos.st : b.h >= pos.st) { ex = i === pos.i ? pos.st : (dir > 0 ? Math.min(b.o, pos.st) : Math.max(b.o, pos.st)); ex *= 1 - dir * stopSlip; why = !pos.trail ? "停損" : (dir > 0 ? pos.st > pos.e : pos.st < pos.e) ? "移動停損（保本以上）" : "移動停損（進場價下）"; }
        if (ex != null) { const legP = dir * (ex - pos.e) / pos.r, costR = pos.cost * costK * pos.e / pos.r; out.push({ cn, k: cn, t: pos.t, tx: b.t + H6, R: legP + pos.legF - costR, gross: legP + pos.legF, legP, legF: pos.legF, costR, why, side: dir < 0 ? "空" : "多", state: pos.state, bars: i - pos.i + 1 }); pos = null; continue; }
        // Chandelier：用這根收盤後的最高 high（多）／最低 low（空）與 ATR14 更新，下一根才用；只上不下
        if (dir > 0) { pos.ext = Math.max(pos.ext, b.h); const ns = pos.ext - alpha * A[i]; if (ns > pos.st) { pos.st = ns; pos.trail = true; } }
        else { pos.ext = Math.min(pos.ext, b.l); const ns = pos.ext + alpha * A[i]; if (ns < pos.st) { pos.st = ns; pos.trail = true; } }
        continue;
      }
      const s1 = sig[i], s0 = sig[i - 1]; let dir = 0;
      if (side >= 0 && s1 === 1 && s0 !== 1) dir = 1; else if (side <= 0 && s1 === -1 && s0 !== -1) dir = -1;
      if (!dir) continue; nSig++;
      const t = c[i + 1].t; const lv = LIQ[cn].get(dk(t) - 1); if (!(lv >= liq)) continue;
      const e = c[i + 1].o, r = alpha * A[i]; if (!(r > 0) || r / e < 0.002) continue; nEnt++;
      pos = { dir, e, r, st: e - dir * r, t, i: i + 1, ext: dir > 0 ? -Infinity : Infinity, trail: false, legF: 0, cost: tieredCost(cn, t), state: stateAt(t) };
    }
  }
  return { res: segK(out, p.maxOpen || 10), raw: out, nEv: nSig, nSig: nEnt };
}
{
  const P = {};
  const NEIGH = [["L=16", { L: 16 }], ["L=24", { L: 24 }], ["α=2.0", { alpha: 2 }], ["α=3.0", { alpha: 3 }], ["k=0.8", { k: 0.8 }], ["k=1.2", { k: 1.2 }]];
  const EXTRA = [["對稱空腿（MOM 由 ≥−θ 轉 <−θ 做空，鏡像出場）", { side: -1 }], ["多空合併", { side: 0 }], ["成本 ×1.5", { costK: 1.5 }, base15], ["成本 ×2", { costK: 2 }, base2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：C23 6h 動能＋ATR 移動停損（簡化版；U19 各幣獨立；原本＝波段A）", "定義（會前寫死，Nguyen 2026 arXiv:2602.11708 簡化；4 個參數 L、k、α，ATR 期數固定 14）：U19 全部、各幣獨立；K 線＝6 小時 K（15 分K 聚合、UTC 00/06/12/18 對齊）；MOM = c[i]/c[i−L] − 1（L=20）；θ = k × σ_L，σ_L = 過去 20 根單根 6h 對數報酬的樣本標準差 × √L（k=1.0）；MOM 由 ≤θ 轉 >θ（上一根不成立、這一根成立）→ 下一根 6h 開盤市價做多；濾網：前一日 30 日均成交額 ≥1 億U；不看 BTC EMA50（與波段A 的差別，故意不加）；初始停損 = 進場 − α×ATR14(6h)（α=2.5）；Chandelier 移動停損 = 進場後最高 high − α×ATR14（只上不下、每根收盤更新、下一根用）；碰停損以停損價或該根開盤較差者成交、同根先碰停損算停損；沒有停利；1R＝初始停損距離；成本＝分級＋費率腿（跨 00/08/16 結算點付當日費率 ÷3）；每幣最多 1 張、組合最多 10 張。鄰近 6 組：L=16／24、α=2.0／3.0、k=0.8／1.2（各只改一個參數）。另列（不判上線）：對稱空腿（加列損益兩平倍數）、多空合併、成本 ×1.5／×2、停損滑價 0.3%、分狀態、按月、出場三桶（停損＝初始停損未移動；移動停損分「進場價下」與「保本以上」）、分幣前 8。", P, c23, NEIGH, EXTRA, { evName: "訊號", sigName: "進場", ctl: "對稱空腿＝同一訊號鏡像做空；若空腿也賺＝動能雙向、若只有多腿賺＝多頭偏誤（和幣圈 β 有關）", tail: "；原本＝波段A（最多 5 張），C23 最多 10 張，回撤比較時要記得張數不同；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  OUT.exp1.audit = audit("C23 基準（L=20、k=1.0、α=2.5）", OUT.exp1);
  console.log("名額① 完成", OUT.exp1.res.ALL.n, elapsed());
}

// ===== 名額②：C19 時序動能百分位濾網（市場組合指數；套在波段A 上；原本＝波段A）=====
function marketIndex() { const I = new Map(); let v = 1; for (let d = dayStart; d <= dayEnd; d++) { let sw = 0, sr = 0; for (const cn of U19) { const a = dClose(cn, d), b = dClose(cn, d - 1), w = LIQ[cn].get(d - 1); if (!(a > 0 && b > 0 && w > 0)) continue; sw += w; sr += w * (a / b - 1); } if (sw > 0) v *= 1 + sr / sw; I.set(d, v); } return I; }
const MIDX = marketIndex();
// 百分位＝ret_N(d) 在「過去（不含當日）最多 365 個、至少 120 個」ret_N 值中 ≤ 自己的比例；不足 120 個＝不允許
function c19Allow(N, thr, minH = 120, maxH = 365) { const allow = new Map(), hist = []; let nAllow = 0, nEval = 0; for (let d = dayStart; d <= dayEnd; d++) { const a = MIDX.get(d), b = MIDX.get(d - N); if (!(a > 0 && b > 0)) continue; const r = a / b - 1; const past = hist.length > maxH ? hist.slice(-maxH) : hist; if (past.length >= minH) { let le = 0; for (const x of past) if (x <= r) le++; const ok = le / past.length >= thr; allow.set(d, ok); nEval++; if (ok) nAllow++; } else allow.set(d, false); hist.push(r); } return { allow, nAllow, nEval }; }
function allowStats(allow) { let n = 0, a = 0, b = 0, both = 0; for (let d = dayStart; d <= dayEnd; d++) { n++; const x = allow.get(d) === true, y = btcUp.get(d) === true; if (x) a++; if (y) b++; if (x && y) both++; } const pc = v => (v / n * 100).toFixed(1) + "%"; return { n, c19: a, btc: b, both, text: `${n} 日中 C19 允許 ${a} 日（${pc(a)}）、BTC>EMA50 允許 ${b} 日（${pc(b)}）、同時允許 ${both} 日（${pc(both)}；佔 C19 允許日 ${a ? (both / a * 100).toFixed(1) : 0}%、佔 BTC 允許日 ${b ? (both / b * 100).toFixed(1) : 0}%、Jaccard ${(a + b - both) ? (both / (a + b - both) * 100).toFixed(1) : 0}%）` }; }
const c19Cache = new Map();
function c19(p) {
  const N = p.N ?? 28, thr = p.thr ?? 2 / 3, and = !!p.and, costK = p.costK || 1, key = N + ":" + thr;
  if (!c19Cache.has(key)) c19Cache.set(key, c19Allow(N, thr)); const { allow, nAllow, nEval } = c19Cache.get(key);
  const fb = and ? (d => btcUp.get(d) === true && allow.get(d) === true) : (d => allow.get(d) === true);
  const raw = runRaw(DEPTS[0], UNI19, { filterBTC: fb, costMul: costK });
  return { res: seg(raw), raw, nEv: nAllow, nSig: raw.length, nEval, allow };
}
{
  const P = {};
  const NEIGH = [["N=22", { N: 22 }], ["N=34", { N: 34 }], ["分位 ≥0.75（前 1/4）", { thr: 0.75 }], ["分位 ≥0.5（前 1/2）", { thr: 0.5 }]];
  const EXTRA = [["變體 B：BTC>EMA50 且 C19 允許（AND）", { and: true }], ["成本 ×1.5", { costK: 1.5 }, base15], ["成本 ×2", { costK: 2 }, base2]];
  const st = allowStats(c19Allow(28, 2 / 3).allow);
  OUT.exp2 = block("## 名額②：C19 時序動能百分位濾網（市場組合指數；套在波段A 上；原本＝波段A）", `定義（會前寫死，Han/Kang/Ryu）：市場組合指數 I＝每個 UTC 日用 U19 各幣日收盤報酬，以前一日的 30 日均成交額（LIQ）加權平均（沒有 LIQ 的幣權重 0）累乘；ret_N(d) = I(d)/I(d−N) − 1（N=28）；百分位＝ret_N(d) 在自己過去 365 日 ret_N 值中的分位（不足 365 用現有值、至少 120 日否則不允許開單）；允許做多＝百分位 ≥ 2/3。變體 A（替代濾網）＝波段A 進出場完全不變，只把 okF 的「BTC 日線 > EMA50」換成「C19 允許做多」（前 10 名動能選幣保留）；變體 B（疊加）＝BTC>EMA50 且 C19 允許。鄰近 4 組（只對變體 A）：N=22／34、分位 ≥0.75／≥0.5。另列：變體 B、成本 ×1.5／×2、按月、分狀態。允許日佔比：${st.text}。`, P, c19, NEIGH, EXTRA, { evName: "C19 允許日", sigName: "原始筆數", ctl: "變體 B（AND）若比變體 A 和原本都差＝兩個濾網互相砍單；變體 A 若和原本差不多＝C19 只是 BTC>EMA50 的另一種說法（看重疊率）", tail: "；合格才換掉波段A 的濾網（先推播、董事長可否決）" });
  OUT.exp2.allowStats = st; OUT.exp2.audit = audit("C19 變體 A（N=28、分位 ≥2/3，替代 BTC>EMA50）", OUT.exp2);
  console.log("名額② 完成", OUT.exp2.res.ALL.n, "C19 允許日", st.c19, "/", st.n, "BTC>EMA50", st.btc, elapsed());
}

// ===== 補測①：evb 分事件三桶（bracket 預設參數；不佔名額）=====
const EVB = bracket({}), EVB15 = bracket({ costK: 1.5 }), EVB2 = bracket({ costK: 2 });
const stat = xs => { const n = xs.length, w = xs.filter(x => x.R > 0).length, s = xs.reduce((a, x) => a + x.R, 0); return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2) }; };
const sTxt = s => `${s.n} 筆／${s.win}%／${s.avgR}R／合計 ${s.sumR}R`;
const byMonthOf = xs => { const m = {}; for (const x of xs) { const v = m[new Date(x.t).toISOString().slice(0, 7)] ||= { n: 0, w: 0, s: 0 }; v.n++; if (x.R > 0) v.w++; v.s += x.R; } const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3) }; return o; };
L.push("## 補測①：evb 分事件三桶（bracket 預設：BTC＋ETH、brK 1、tgtR 2、hold 16、atrN 14、win 8；原始筆數不套組合張數上限；不佔名額）", "", `全期 ${EVB.raw.length} 筆（事件 ${EVB.nEv} 場、觸發 ${EVB.nSig}）；整體 ${sTxt(stat(EVB.raw))}；樣本內 ${sTxt(stat(EVB.raw.filter(x => x.t < cut)))}；樣本外 ${sTxt(stat(EVB.raw.filter(x => x.t >= cut)))}`, "", "| 事件 | 全期 筆數／勝率／平均R／合計R | 樣本內 | 樣本外 | 成本 ×1.5 平均R | 成本 ×2 平均R |", "|---|---|---|---|---|---|");
OUT.extra.evb = { all: stat(EVB.raw), buckets: {} };
const evbMonthLines = [];
for (const k of ["FOMC", "CPI", "NFP"]) {
  const xs = EVB.raw.filter(x => x.ev === k), is = stat(xs.filter(x => x.t < cut)), oos = stat(xs.filter(x => x.t >= cut)), al = stat(xs), s15 = stat(EVB15.raw.filter(x => x.ev === k)), s2 = stat(EVB2.raw.filter(x => x.ev === k)), mo = monthly({ byMonth: byMonthOf(xs) });
  OUT.extra.evb.buckets[k] = { all: al, IS: is, OOS: oos, cost15: s15.avgR, cost2: s2.avgR, month: mo };
  L.push(`| ${k} | ${sTxt(al)} | ${sTxt(is)} | ${sTxt(oos)} | ${s15.avgR}R | ${s2.avgR}R |`);
  evbMonthLines.push(`${k} 按月：${mo.months} 個月中 ${mo.pos} 個月為正${mo.top2 != null ? `、最好兩個月佔總R ${Math.round(mo.top2 * 100)}%` : ""}；${mo.text}`);
}
L.push("", ...evbMonthLines, "");
console.log("evb 三桶 完成", EVB.raw.length, elapsed());

// ===== 補測②：日內B／C／D 按月拆開（不佔名額）=====
const IDEPTS = [["日內B（≥5 億U）", { key: "IB", kind: "intra", q: QI, x: XA, f: { liq: 500 } }], ["日內C（≥5 億U＋避事件前後 4h）", { key: "IC", kind: "intra", q: QI, x: XA, f: { liq: 500, ev: true } }], ["日內D（≥5 億U＋避趨勢上）", { key: "ID", kind: "intra", q: QI, x: XA, f: { liq: 500, trend: true } }]];
L.push("## 補測②：日內B／C／D 按月拆開（最多 5 張；不佔名額）", "", "定義：日內B = { kind:intra, q:QI, x:XA, f:{liq:500} }；日內C = 日內B＋避 FOMC／CPI／非農 前後 4h；日內D = 日內B＋避「趨勢上」狀態日。", "", ...HDR);
OUT.extra.intra = {};
const intraLines = [];
for (const [nm, S] of IDEPTS) {
  const raw = runRaw(S, UNI19), v = seg(raw), v15 = seg(costMul(raw, 1.5)), v2 = seg(costMul(raw, 2)), mo = monthly(v.ALL);
  OUT.extra.intra[nm] = { res: v, cost15: v15.ALL.avgR, cost2: v2.ALL.avgR, month: mo, be: breakEven(raw) };
  L.push(row(nm + `（損益兩平 ${breakEven(raw)}；成本 ×1.5 ${v15.ALL.avgR}R、×2 ${v2.ALL.avgR}R）`, v));
  intraLines.push(`${nm} 按月：${mo.months} 個月中 ${mo.pos} 個月為正${mo.top2 != null ? `、最好兩個月佔總R ${Math.round(mo.top2 * 100)}%` : ""}；${mo.text}；分狀態：${bySt(v.ALL)}`);
  console.log("日內", nm, v.ALL.n, elapsed());
}
L.push("", ...intraLines, "");

const evbSum = Object.entries(OUT.extra.evb.buckets).map(([k, b]) => `${k} ${b.all.n} 筆／${b.all.win}%／${b.all.avgR}R（樣本外 ${b.OOS.n} 筆／${b.OOS.avgR}R）`).join("、");
const intraSum = Object.entries(OUT.extra.intra).map(([k, o]) => `${k} ${o.res.ALL.n} 筆／${o.res.ALL.win}%／${o.res.ALL.avgR}R、${o.month.pos}/${o.month.months} 月為正`).join("；");
L.push(`結論：名額① C23 ${nmOf(OUT.exp1)}／審查表 ${OUT.exp1.audit.res}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}% vs 原本 ${baseA.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R vs 原本 ${baseA.ALL.avgR}R、回撤 ${OUT.exp1.res.ALL.dd}% vs ${baseA.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}、共試 ${OUT.exp1.tried} 組合格 ${OUT.exp1.passed} 組）；名額② C19 變體 A ${nmOf(OUT.exp2)}／審查表 ${OUT.exp2.audit.res}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}% vs 原本 ${baseA.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R vs ${baseA.ALL.avgR}R、回撤 ${OUT.exp2.res.ALL.dd}% vs ${baseA.ALL.dd}%、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}；變體 B ${OUT.exp2.extra["變體 B：BTC>EMA50 且 C19 允許（AND）"].n} 筆 ${OUT.exp2.extra["變體 B：BTC>EMA50 且 C19 允許（AND）"].judge.pass ? "合格" : "不合格"}；${OUT.exp2.allowStats.text}）；補測 evb 三桶：${evbSum}；日內：${intraSum}。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report43.md", L.join("\n"));
await fs.writeFile("lab/results43.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
