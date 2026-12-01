// 策略實驗室 第四十一輪（12/01 會議決議）
// 名額①（R64 熊市 4h 量縮反彈到前 5 日高失敗做空；空方辯手 11/30 提出、做空研究員定為「軋空反彈空」家族代表題；原本＝日內（≥1 億U），會前寫死）：BTCUSDT；前一 UTC 日收 <EMA50(日)；某根 4h（已收盤）最高價落在「前 5 日（前 30 根 4h）最高價 ±1%」、該根成交量 < 前 20 根 4h 均量、前一 UTC 日費率日合計 ≥0；下一根 4h 內 15 分K 跌破該根低點 → 以停止單做空（成交價＝停止價或該 15 分K 開盤較差者）；停損＝反彈高（訊號 4h 最高價）+2%（1R＝停損距離）；價格跌破前低（前 5 日最低）後停損移到成本；出場＝前一 UTC 日費率日合計 < −0.03%（≈ 連 3 次結算 <−0.01%，日資料近似）或前一 UTC 日收 >EMA50 → 當日 00:00 UTC 開盤平倉；安全上限 30 日。鄰近 8 組：回看 4／6 日、容差 0.8／1.2%、量門檻 0.8／1.2 倍、停損 1.6／2.4%。另列：順跌 Sharpe ≤−1.7（常設變體；−1.4／−2.0）、對照組 不看量縮、不看費率、不移保本、恐慌期版、4h 收盤確認版、時間停損 10 日、BTC＋ETH＋SOL 各自、list19 全跑（最多 5 張）、成本 ×1.5／×2、停損滑價 0.3%。
// 名額②（C25 恐慌日反彈；CEO 網上研究 12/01，Kellner & Maltritz 2021 JES 短期過度反應，改成滾動門檻；原本＝日內（≥1 億U），會前寫死）：BTC＋ETH；當日（UTC 日線、已收盤）對數報酬 < 前 90 日對數報酬均值 − 2×標準差（不含當日） → 下一根 15 分K（次日 00:00 UTC）開盤做多；停損＝訊號日最低 − 0.5×ATR14(日)（1R＝停損距離）；出場＝次日（進場日）23:45 收盤平倉或先碰停損。鄰近 7 組：k 1.6／2.4、視窗 72／108 日、停損 0.4／0.6 ATR、持有 2 日。另列：連兩日負向異常、不設停損（原文）、只 BTC、只 ETH、list19 全跑（最多 5 張）、熊市版（BTC 日收 <EMA50）、恐慌期版（EMA50×0.92 下）、排除事件日、成本 ×1.5／×2、停損滑價 0.3%。
// 統計欄（不佔名額）：R59、R61、R62（BTC 日線底部確認多家族）只算觸發次數／年與樣本外預估筆數，決定能不能排。
// 偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K、已結算費率（前一 UTC 日合計）與日末 OI；停止單成交價＝停止價或該根開盤較差者、同根先碰停損算停損；成本分級、另列 ×1.5／×2 與停損滑價 0.3%；費率腿＝跨 00／08／16 結算點時收（付）當日費率 ÷3；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在報告；對照組照審查表 B.8（不看量縮版＝濾網加值對照）。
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
const okF = (cn, t, U) => btcUp.get(dk(t) - 1) === true && top(dk(t) - 1, U).has(cn);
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

// ===== 交易引擎（六個部門共用；o.costMul 成本倍數、o.stopMul 停損倍數、o.ban(cn,t) 禁多；o.mid={N,lvl,keep27} 中點移動停損出場）=====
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
    const t = c[i + 1].t; if (!okF(cn, t, U)) continue;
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

// ===== 名額①：R64 熊市 4h 量縮反彈到前 5 日高失敗做空 =====
function r64(p) {
  const look = p.look ?? 5, tol = p.tol ?? 0.01, vMul = p.vMul ?? 1, stopPct = p.stopPct ?? 0.02, costK = p.costK || 1, stopSlip = p.stopSlip || 0, cns = p.cns || ["BTC"], out = [];
  const useVol = p.vol !== false, useFr = p.fr !== false, useBE = p.be !== false, maxHold = p.maxHold ?? 30, exitFr = p.exitFr ?? -0.03, shLim = p.sharpe ?? null;
  let nSig = 0, nEnt = 0;
  for (const cn of cns) {
    if (!data[cn]) continue; const h = data[cn].h, m = data[cn].m, idx = mIdx[cn], v20 = pre[cn].h.v20; const N = look * 6;
    let busyUntil = -Infinity;
    for (let i = N + 1; i < h.length - 2; i++) {
      const b = h[i]; if (b.t < t0 || b.t < busyUntil) continue;
      const day = dk(b.t); if (!belowE50(cn, day - 1)) continue;
      if (useFr && !(frAt(cn, day - 1) >= 0)) continue;
      let H5 = -Infinity, L5 = Infinity; for (let j = i - N; j < i; j++) { H5 = Math.max(H5, h[j].h); L5 = Math.min(L5, h[j].l); }
      if (!(b.h >= H5 * (1 - tol) && b.h <= H5 * (1 + tol))) continue;
      if (useVol && !(b.v < vMul * v20[i - 1])) continue;
      if (p.panic && !panicDay(day)) continue;
      if (shLim != null) { const s = sharpe30(cn, day - 1); if (!(s <= shLim)) continue; }
      nSig++;
      const sigLow = b.l, sigHigh = b.h; let iE = null, e = null;
      if (p.confirm) { const nb = h[i + 1]; if (!(nb.c < sigLow)) continue; iE = idx.get(nb.t + H4); if (iE == null) continue; e = m[iE].o; }
      else { const j0 = idx.get(b.t + H4); if (j0 == null) continue; for (let j = j0; j < j0 + 16 && j < m.length; j++) { if (m[j].l <= sigLow) { iE = j; e = Math.min(m[j].o, sigLow); break; } } if (iE == null) continue; }
      nEnt++;
      let st = sigHigh * (1 + stopPct); const r = st - e; if (!(r > 0) || r / e < 0.002) continue;
      let ex = null, tx = null, why = "", legF = 0, be = false; const tE = m[iE].t, entDay = dk(tE); let curDay = entDay;
      for (let j = iE; j < m.length; j++) {
        const b2 = m[j]; const d2 = dk(b2.t);
        if (d2 !== curDay) { curDay = d2; const f = frAt(cn, d2 - 1); if (f < exitFr) { ex = b2.o; tx = b2.t; why = "費率翻負出場"; break; } if (aboveE50(cn, d2 - 1)) { ex = b2.o; tx = b2.t; why = "收回EMA50出場"; break; } if (d2 - entDay >= maxHold) { ex = b2.o; tx = b2.t; why = "時間平倉"; break; } }
        if (j > iE && settleBar(b2.t)) { const f2 = frAt(cn, d2); if (!isNaN(f2)) legF += f2 / 3 / 100 * e / r; }
        if (b2.h >= st) { ex = (j === iE ? st : Math.max(b2.o, st)) * (1 + stopSlip); tx = b2.t + M15; why = be ? "保本停損" : "停損"; break; }
        if (useBE && !be && b2.l <= L5) { be = true; st = Math.min(st, e); }
      }
      if (ex == null) continue;
      busyUntil = tx;
      const legP = -(ex - e) / r, costR = tieredCost(cn, tE) * costK * e / r;
      out.push({ cn, k: cn, t: tE, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: "空", state: stateAt(tE), ev: cn });
    }
  }
  return { res: segK(out, p.maxOpen || cns.length), raw: out, nEv: nSig, nSig: nEnt };
}

// ===== 名額②：C25 恐慌日反彈（Kellner & Maltritz 2021，滾動門檻版）=====
function c25(p) {
  const k = p.k ?? 2, win = p.win ?? 90, stopA = p.stopA ?? 0.5, hold = p.hold ?? 1, costK = p.costK || 1, stopSlip = p.stopSlip || 0, cns = p.cns || ["BTC", "ETH"], out = [];
  let nSig = 0, nEnt = 0;
  for (const cn of cns) {
    if (!data[cn]) continue; const d = data[cn].d, m = data[cn].m, idx = mIdx[cn], A = pre[cn].d.a; const lr = d.map((x, i) => i ? Math.log(x.c / d[i - 1].c) : 0);
    let busyUntil = -Infinity;
    for (let i = win + 2; i < d.length - 2; i++) {
      const b = d[i]; if (b.t < t0 || b.t < busyUntil) continue;
      let s = 0; for (let j = i - win; j < i; j++) s += lr[j]; const mu = s / win; let v = 0; for (let j = i - win; j < i; j++) v += (lr[j] - mu) ** 2; const sd = Math.sqrt(v / (win - 1)); if (!(sd > 0)) continue;
      if (!(lr[i] < mu - k * sd)) continue;
      if (p.two && !(lr[i - 1] < mu - k * sd)) continue;
      const day = dk(b.t);
      if (p.bear && !belowE50("BTC", day)) continue; if (p.panic && !panicDay(day + 1)) continue; if (p.noEv && (EVDAYS.has(day) || EVDAYS.has(day + 1))) continue;
      nSig++;
      const iE = idx.get((day + 1) * D1); if (iE == null || !(A[i] > 0)) continue; nEnt++;
      const e = m[iE].o; let st = p.noStop ? -Infinity : b.l - stopA * A[i]; const r = p.noStop ? stopA * A[i] + (e - b.l) : e - st; if (!(r > 0) || r / e < 0.002) continue;
      const exitT = (day + 1 + hold) * D1; let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < m.length; j++) { const b2 = m[j]; if (j > iE && settleBar(b2.t)) { const f2 = frAt(cn, dk(b2.t)); if (!isNaN(f2)) legF += -f2 / 3 / 100 * e / r; }
        if (b2.l <= st) { ex = (j === iE ? st : Math.min(b2.o, st)) * (1 - stopSlip); tx = b2.t + M15; why = "停損"; break; }
        if (b2.t + M15 >= exitT) { ex = b2.c; tx = b2.t + M15; why = "收盤平倉"; break; } }
      if (ex == null) continue; busyUntil = tx;
      const legP = (ex - e) / r, costR = tieredCost(cn, m[iE].t) * costK * e / r;
      out.push({ cn, k: cn, t: m[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: "多", state: stateAt(m[iE].t), ev: cn });
    }
  }
  return { res: segK(out, p.maxOpen || cns.length), raw: out, nEv: nSig, nSig: nEnt };
}

// ===== 統計欄：R59／R61／R62 觸發次數（BTC 日線；不佔名額）=====
function countBottom() {
  const d = data.BTC.d, cl = d.map(x => x.c), e50 = dE50.BTC, e20 = dE20.BTC, R = dRSI.BTC, v20 = pre.BTC.d.v20;
  const e12 = ema(cl, 12), e26 = ema(cl, 26), macd = cl.map((_, i) => e12[i] - e26[i]), sig = ema(macd.map(x => isNaN(x) ? 0 : x), 9), hist = macd.map((x, i) => x - sig[i]);
  const c = { R59: [], R61: [], R62: [] };
  for (let i = 60; i < d.length; i++) {
    const day = dk(d[i].t); if (d[i].t < t0) continue;
    const f3 = (frAt("BTC", day) + frAt("BTC", day - 1) + frAt("BTC", day - 2)) / 3;
    if (hist[i - 1] <= 0 && hist[i] > 0 && macd[i] < 0 && R[i] < 35 && f3 <= 0) c.R59.push(day);
    if (d[i].c < e50[i] && R[i] < 30 && frAt("BTC", day - 1) <= 0 && d[i].c > d[i - 1].h && d[i].v >= 1.2 * v20[i - 1]) c.R61.push(day);
    let lo5 = Infinity; for (let j = i - 5; j < i; j++) lo5 = Math.min(lo5, d[j].c);
    if (frAt("BTC", day) < 0 && oiChg("BTC", day, 1) >= 0.015 && d[i].c >= lo5 * 1.02) c.R62.push(day);
  }
  const yrs = (t1 - t0) / (365 * D1), cutD = dk(cut);
  return Object.entries(c).map(([k, v]) => `${k}：全期 ${v.length} 次（約 ${(v.length / yrs).toFixed(1)} 次／年；樣本內 ${v.filter(x => x < cutD).length}、樣本外 ${v.filter(x => x >= cutD).length}${k === "R62" ? "，OI 自 2025-05 起" : ""}）`).join("；");
}

// ===== 報告 =====
const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, exp1: {}, exp2: {} };
const L = ["# 策略實驗室 第四十一輪：R64 熊市 4h 量縮反彈到前 5 日高失敗做空＋C25 恐慌日反彈（BTC＋ETH）", "",
  `產生時間：${OUT.created}；資料幣種 ${coins.length}（固定清單 list19 ${U19.length} 幣）；Binance 15 分K ${MONTHS} 個月；樣本內 ${fmtD(t0)}～${fmtD(cut)}，樣本外 ${fmtD(cut)}～${fmtD(t1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1%；兩個名額的原本都＝日內（≥1 億U）最多 5 張（會前寫死）；事件 FOMC／CPI／非農 ${EV.length} 場；費率資料 ${Object.keys(FR("BTC")).length} 日、OI 資料 2025-05-08 起`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。「原本」會前寫死（12/01 會議）：兩題都對日內（≥1 億U）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K、已結算費率（前一 UTC 日合計）與日末 OI；R64 的「費率 <−0.01% 連 3 次」用日合計 <−0.03% 近似（只有日資料）；停止單成交價＝停止價或該根開盤較差者、同根先碰停損算停損；C25 原文「事件日收盤買進」改成次日 00:00 UTC 開盤（我們只能在收盤後下單）；成本分級、另列 ×1.5／×2 與停損滑價 0.3%；費率腿＝跨結算點時收（付）當日費率 ÷3；樣本內 65%／樣本外 35%，參數只在樣本內定；對照組照審查表 B.8；各試組數寫在下面。", ""];
const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const baseI = BASE.I, base15 = seg(runRaw(DEPTS[2], UNI19, { costMul: 1.5 })), base2 = seg(runRaw(DEPTS[2], UNI19, { costMul: 2 }));
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const base = opt.base || baseI, bname = opt.bname || "原本 日內（≥1 億U）（判定用）";
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（${opt.evName || "訊號"} ${r.nEv} 次、${opt.sigName || "成交"} ${r.nSig}）` : ""}；${legs(r.raw)}；損益兩平成本倍數 ${be}；出場三桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}${r.raw[0]?.ev ? `；分${opt.evLabel || "幣"}：${evSplit(r.raw)}` : ""}；分幣：${byC(v.ALL)}`, "", ...HDR, row(bname, base), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; if (nj.pass) np++; L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q, b2] of extras) { const bb = b2 || base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(bb, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL) }; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}${rr.raw[0]?.ev ? `；${evSplit(rr.raw)}` : ""}）`, vv)); if (b2) L.push(row(`　　（原本 ${nm}）`, b2)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v); o.month = monthly(v.ALL);
  L.push("", `基準 分狀態：${bySt(v.ALL)}；按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  if (opt.ctl) L.push(`對照組（審查表 B.8）：${opt.ctl}`);
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**"}${opt.tail || ""}`, "");
  return o;
}
{
  const P = {};
  const NEIGH = [["回看 4 日", { look: 4 }], ["回看 6 日", { look: 6 }], ["容差 0.8%", { tol: 0.008 }], ["容差 1.2%", { tol: 0.012 }], ["量門檻 0.8 倍", { vMul: 0.8 }], ["量門檻 1.2 倍", { vMul: 1.2 }], ["停損 1.6%", { stopPct: 0.016 }], ["停損 2.4%", { stopPct: 0.024 }]];
  const EXTRA = [["順跌 Sharpe ≤−1.7（常設變體）", { sharpe: -1.7 }], ["順跌 Sharpe ≤−1.4", { sharpe: -1.4 }], ["順跌 Sharpe ≤−2.0", { sharpe: -2.0 }], ["對照組：不看量縮", { vol: false }], ["不看費率", { fr: false }], ["不移保本", { be: false }], ["恐慌期版（EMA50×0.92 下）", { panic: true }], ["4h 收盤確認版（下一根 4h 收 <訊號低、再下一根開盤進）", { confirm: true }], ["時間停損 10 日", { maxHold: 10 }], ["BTC＋ETH＋SOL 各自", { cns: ["BTC", "ETH", "SOL"], maxOpen: 3 }], ["list19 全跑（最多 5 張）", { cns: U19, maxOpen: 5 }], ["成本 ×1.5", { costK: 1.5 }, base15], ["成本 ×2", { costK: 2 }, base2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp1 = block("## 名額①：R64 熊市 4h 量縮反彈到前 5 日高失敗做空（BTC；原本＝日內（≥1 億U））", "定義（會前寫死，照 queue R64 原文）：BTCUSDT；前一 UTC 日收 <EMA50；某根 4h 最高價落在前 5 日（前 30 根 4h）最高 ±1%、該根量 < 前 20 根均量、前一日費率日合計 ≥0；下一根 4h 內跌破該根低點 → 停止單做空；停損＝反彈高 +2%；跌破前 5 日低後停損移到成本；出場＝前一日費率合計 <−0.03%（≈連 3 次 <−0.01%）或前一日收 >EMA50 → 00:00 UTC 開盤平倉；安全上限 30 日。鄰近 8 組：回看 4／6 日、容差 0.8／1.2%、量門檻 0.8／1.2 倍、停損 1.6／2.4%。另列見下表。", P, r64, NEIGH, EXTRA, { evName: "訊號", sigName: "成交", evLabel: "幣", ctl: "「不看量縮」版＝同進場不加量縮濾網；若與基準差不多＝量縮沒加值", tail: "；BTC 單幣 30 個月樣本可能 <30＝判不了，另列 list19 版看家族方向；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  console.log("名額① 完成", OUT.exp1.res.ALL.n, elapsed());
}
{
  const P = {};
  const NEIGH = [["k 1.6", { k: 1.6 }], ["k 2.4", { k: 2.4 }], ["視窗 72 日", { win: 72 }], ["視窗 108 日", { win: 108 }], ["停損 0.4 ATR", { stopA: 0.4 }], ["停損 0.6 ATR", { stopA: 0.6 }], ["持有 2 日", { hold: 2 }]];
  const EXTRA = [["連兩日負向異常才進", { two: true }], ["不設停損（原文）", { noStop: true }], ["只 BTC", { cns: ["BTC"], maxOpen: 1 }], ["只 ETH", { cns: ["ETH"], maxOpen: 1 }], ["list19 全跑（最多 5 張）", { cns: U19, maxOpen: 5 }], ["熊市版（BTC 日收 <EMA50）", { bear: true }], ["恐慌期版（EMA50×0.92 下）", { panic: true }], ["排除事件日（訊號日或進場日有 FOMC／CPI／非農）", { noEv: true }], ["成本 ×1.5", { costK: 1.5 }, base15], ["成本 ×2", { costK: 2 }, base2], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  OUT.exp2 = block("## 名額②：C25 恐慌日反彈（BTC＋ETH；CEO 網上研究 12/01，Kellner & Maltritz 2021；原本＝日內（≥1 億U））", "定義（會前寫死）：BTC＋ETH 日線（UTC）；當日對數報酬 < 前 90 日均值 − 2×標準差（不含當日）→ 次日 00:00 UTC 開盤做多；停損＝訊號日最低 − 0.5×ATR14(日)；出場＝進場日 23:45 收盤平倉或先碰停損；最多 2 張。鄰近 7 組：k 1.6／2.4、視窗 72／108 日、停損 0.4／0.6 ATR、持有 2 日。另列見下表。", P, c25, NEIGH, EXTRA, { evName: "訊號", sigName: "成交", evLabel: "幣", ctl: "原文無停損＝另列「不設停損」；「排除事件日」看反彈是不是事件造成", tail: "；原文無成本、無樣本外、門檻用全樣本（前視），本輪改滾動 90 日；合格才以新一組虛擬單上線（先推播、董事長可否決）" });
  console.log("名額② 完成", OUT.exp2.res.ALL.n, elapsed());
}
const cnt = countBottom(); OUT.count = cnt;
L.push("## 統計欄：BTC 日線底部確認多家族觸發次數（R59／R61／R62；不佔名額）", "", cnt, "", "判讀：樣本外 <30 次＝排進去也判不了；全期 <30 次＝等資料也等不到。", "");
L.push(`結論：名額① R64 ${nmOf(OUT.exp1)}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、勝率 ${OUT.exp1.res.ALL.win}% vs 原本 ${baseI.ALL.win}%、平均 ${OUT.exp1.res.ALL.avgR}R vs 原本 ${baseI.ALL.avgR}R、回撤 ${OUT.exp1.res.ALL.dd}% vs ${baseI.ALL.dd}%、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}）；名額② C25 ${nmOf(OUT.exp2)}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、勝率 ${OUT.exp2.res.ALL.win}%、平均 ${OUT.exp2.res.ALL.avgR}R、回撤 ${OUT.exp2.res.ALL.dd}%、損益兩平 ${OUT.exp2.be}、鄰近 ${OUT.exp2.overfit.pass}/${OUT.exp2.overfit.n}）。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report41.md", L.join("\n"));
await fs.writeFile("lab/results41.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
