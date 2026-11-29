// 策略實驗室 第三十九輪（11/29 會議決議）
// 名額①（C24 事件日括號單；CEO 網上研究 11/28、run38 另列變體事後發現 → 本輪會前寫死正式回測）：BTCUSDT 15 分K；FOMC／CPI／非農公布前一根 15 分K 收盤 P0、ATR14（15 分K）；公布那根起 8 根內，先碰到 P0＋1×ATR 做多（停止價或開盤較差者成交）／先碰到 P0−1×ATR 做空；同一根兩邊都碰到則放棄；停損＝另一邊（1R＝2×ATR）；出場＝16 根（4 小時）或先到 +2R；一場事件最多 1 筆；3 個參數（1×ATR、2R、16 根）。判定三版（會前宣告）：BTC 單獨、ETH 單獨、BTC＋ETH 合計（最多 2 張）。鄰近 8 組：±0.8／1.2×ATR、停利 1.6／2.4R、出場 12／20 根、ATR 11／17。另列：停損高原（另一邊外推 ∓25%、∓50%）、成本 ×1.5／×2、事件時刻停損滑價另加 0.3%、進場滑價 0.1%、含 PPI、恐慌期版、成交窗 6／10 根、只做多／只做空（事後切片只看）、隨機方向對照組（同事件、同停損停利、20 個種子平均）、按月、分狀態、分事件、損益兩平、出場三桶。
// 名額②（R15 事件前多頭槓桿堆積去槓桿空；觀察員1 11/11，等最久的待回測題；只做事件前、不賭數據方向）：事件＝CPI／FOMC／非農／PPI；標的 BTC、ETH 與 list19 當時 30 日均成交額前 20。事件前一日 UTC 00:00 評估（只用已收盤日）：(a) 過去 5 日 OI 變化 ≥ +8%；(b) 同 5 日價格變化絕對值 ≤3%；(c) 前一日費率日合計 >0 → 事件時刻 T−24h 的 15 分K 開盤做空；停損＝進場 +1.0×ATR(15m,96)；出場＝T−15 分鐘那根收盤無條件平倉；無停利；最多 5 張。鄰近 8 組：OI 6.4／9.6%、窄幅 2.4／3.6%、ATR 0.8／1.2、提前 19／29h。另列：對照組（同事件前 24h 不過濾全部做空）、對照版（無 OI、2024-05 起：(a) 改為前 3 日費率均值 ≥0.01%／日）、只 BTC／ETH、不含 PPI、成本 ×1.5／×2、按月、分狀態、分事件、損益兩平。
// 偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K、已結算費率（R15 的費率與 OI 用事件前兩日的日末值，評估時刻 00:00 已知）；括號單成交價＝停止價或該根開盤較差者、同根先碰停損算停損；成本分級（BTC／ETH 0.14% 來回）、另列 ×1.5／×2 與事件時刻停損滑價 0.3%；空單費率腿＝跨 00／08／16 結算點時收（付）當日費率 ÷3；美東冬令／夏令照 nthSunday 換算；樣本內 65%／樣本外 35%，參數只在樣本內定、樣本外只看不調；各試組數寫在報告；對照組（隨機方向、不過濾全空）照審查表 B.8 列出。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。原本＝日內（≥1 億U）。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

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

// ===== 名額①：C24 事件日括號單 =====
function bracket(p) {
  const cns = p.cns || ["BTC"], brK = p.brK ?? 1, tgtR = p.tgtR ?? 2, hold = p.hold ?? 16, an = p.atrN ?? 14, win = p.win ?? 8, costK = p.costK || 1, stopSlip = p.stopSlip || 0, entSlip = p.entSlip || 0, stopMul = p.stopMul ?? 1, list = p.evs || EV, out = [];
  let nEv = 0, nSig = 0;
  for (const cn of cns) {
    if (!data[cn]) continue;
    const m = data[cn].m, idx = mIdx[cn], A = atrN(cn, an); const seen = new Set();
    for (const ev of list) {
      if (ev.t < t0 || ev.t > t1 - 2 * D1) continue;
      const i1 = idx.get(ev.t); if (i1 == null || i1 < 300 || i1 + 60 >= m.length) continue;
      if (seen.has(ev.t)) continue; seen.add(ev.t); if (cn === cns[0]) nEv++;
      if (p.panic && !panicDay(dk(ev.t))) continue;
      const P0 = m[i1 - 1].c, w = brK * A[i1 - 1]; if (!(w > 0)) continue;
      const up = P0 + w, dn = P0 - w; let hit = null;
      for (let j = i1; j < i1 + win; j++) { const b = m[j]; const u = b.h >= up, d = b.l <= dn; if (u && d) { hit = "both"; break; } if (u) { hit = { dir: 1, j, e: Math.max(b.o, up) }; break; } if (d) { hit = { dir: -1, j, e: Math.min(b.o, dn) }; break; } }
      if (!hit || hit === "both") continue;
      if (cn === cns[0]) nSig++;
      const dir = hit.dir, iE = hit.j; let e = hit.e * (1 + dir * entSlip); const st0 = dir > 0 ? dn : up; const st = e - dir * Math.abs(e - st0) * stopMul;
      if (p.onlyDir && dir !== p.onlyDir) continue;
      const r = Math.abs(e - st); if (!(r > 0) || r / e < 0.001) continue;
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
// 隨機方向對照：同事件、事件K 開盤進場、停損 1×ATR、2R／16 根
function randomCtl(cns, seeds = 20) {
  const acc = { n: 0, s: 0, w: 0 };
  for (let sd = 1; sd <= seeds; sd++) {
    const rnd = prng(sd);
    for (const cn of cns) { const m = data[cn].m, idx = mIdx[cn], A = atrN(cn, 14);
      for (const ev of EV) { if (ev.t < t0 || ev.t > t1 - 2 * D1) continue; const i1 = idx.get(ev.t); if (i1 == null || i1 < 300 || i1 + 60 >= m.length) continue; const dir = rnd() < 0.5 ? 1 : -1, e = m[i1].o, r = A[i1 - 1]; if (!(r > 0)) continue; const st = e - dir * r, tgt = e + dir * 2 * r; let ex = null;
        for (let j = i1, nb = 0; j < m.length; j++, nb++) { const b = m[j]; if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === i1 ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); break; } if (dir > 0 ? b.h >= tgt : b.l <= tgt) { ex = tgt; break; } if (nb + 1 >= 16) { ex = b.c; break; } }
        if (ex == null) continue; const R = dir * (ex - e) / r - tieredCost(cn, m[i1].t) * e / r; acc.n++; acc.s += R; if (R > 0) acc.w++; } }
  }
  return acc.n ? `每種子約 ${Math.round(acc.n / seeds)} 筆、平均 ${(acc.s / acc.n).toFixed(3)}R、勝率 ${(acc.w / acc.n * 100).toFixed(1)}%` : "無";
}

// ===== 名額②：R15 事件前多頭槓桿堆積去槓桿空 =====
function top20(day) { const sc = []; for (const cn of U19) { if (cn === "BTC" || cn === "ETH") continue; const v = LIQ[cn].get(day); if (v >= 0) sc.push([cn, v]); } sc.sort((a, b) => b[1] - a[1]); return sc.slice(0, 20).map(x => x[0]); }
function r15(p) {
  const oiThr = p.oiThr ?? 0.08, rngThr = p.rngThr ?? 0.03, atrK = p.atrK ?? 1, lead = p.lead ?? 24, costK = p.costK || 1, list = p.evs || EVP, mode = p.mode || "oi", out = []; let nEv = 0, nCand = 0;
  for (const ev of list) {
    if (ev.t < t0 || ev.t > t1 - 2 * D1) continue; nEv++;
    const dayE = dk(ev.t), evalDay = dayE - 1, dLast = evalDay - 1; // 評估時刻 evalDay 00:00，最後已收盤日＝dLast
    if (mode === "oi" && isNaN(oiLast("BTC", dLast))) continue; // OI 資料起點之前不評估
    const tE = ev.t - lead * H1; if (tE < evalDay * D1) continue;
    const cands = p.cns || ["BTC", "ETH", ...top20(dLast)];
    for (const cn of cands) {
      if (!data[cn]) continue; const m = data[cn].m, idx = mIdx[cn];
      const c0 = dClose(cn, dLast), c5 = dClose(cn, dLast - 5); if (!(c0 > 0 && c5 > 0)) continue;
      let ok = false;
      if (mode === "all") ok = true;
      else if (mode === "oi") { const oc = oiChg(cn, dLast, 5), f = frAt(cn, dLast); nCand++; ok = oc >= oiThr && Math.abs(c0 / c5 - 1) <= rngThr && f > 0; }
      else { const fs = fundSum(cn, dLast - 2, dLast + 1); nCand++; ok = fs.k === 3 && fs.s / 3 >= 0.01 && Math.abs(c0 / c5 - 1) <= rngThr; }
      if (!ok) continue;
      const iE = idx.get(tE); if (iE == null || iE < 100) continue; const A96 = atrN(cn, 96); const e = m[iE].o, r = atrK * A96[iE - 1]; if (!(r > 0) || r / e < 0.001) continue;
      const st = e + r, iX = idx.get(ev.t - M15); if (iX == null) continue; let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j <= iX; j++) { const b = m[j]; if (j > iE && settleBar(b.t)) { const f2 = frAt(cn, dk(b.t)); if (!isNaN(f2)) legF += f2 / 3 / 100 * e / r; } if (b.h >= st) { ex = j === iE ? st : Math.max(b.o, st); tx = b.t + M15; why = "停損"; break; } if (j === iX) { ex = b.c; tx = b.t + M15; why = "事件前平倉"; break; } }
      if (ex == null) continue;
      const legP = -(ex - e) / r, costR = tieredCost(cn, tE) * costK * e / r;
      out.push({ cn, k: cn, t: tE, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: "空", state: stateAt(tE), ev: ev.k });
    }
  }
  return { res: segK(out, p.maxOpen || 5), raw: out, nEv, nSig: nCand };
}

// ===== 報告 =====
const OUT = { created: new Date().toISOString(), coins: coins.length, list19: U19, exp1: {}, exp1eth: {}, exp1pool: {}, exp2: {} };
const L = ["# 策略實驗室 第三十九輪：C24 事件日括號單（BTC／ETH／合計三版判定）＋R15 事件前多頭槓桿堆積去槓桿空", "",
  `產生時間：${OUT.created}；資料幣種 ${coins.length}（固定清單 list19 ${U19.length} 幣）；Binance 15 分K ${MONTHS} 個月；樣本內 ${fmtD(t0)}～${fmtD(cut)}，樣本外 ${fmtD(cut)}～${fmtD(t1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1%；原本＝日內（≥1 億U）最多 5 張；事件 FOMC／CPI／非農 ${EV.length} 場、含 PPI ${EVP.length} 場；OI 資料 2025-05-08 起`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。「原本」會前寫死（11/29 會議）：兩題都對日內（≥1 億U）。C24 三個判定版本（BTC、ETH、BTC＋ETH 合計）會前宣告。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。", "",
  "偏誤交代（審查表 B）：幣池固定 list19（存活者偏差）；指標只用已收盤 K、已結算費率與日末 OI（R15 用事件前兩日的日末值）；括號單成交價＝停止價或開盤較差者、同根先碰停損算停損；成本分級、另列 ×1.5／×2 與事件時刻停損滑價 0.3%、進場滑價 0.1%；費率腿＝跨結算點時收（付）當日費率 ÷3；美東冬令／夏令照換算；樣本內 65%／樣本外 35%，參數只在樣本內定；對照組（隨機方向、不過濾全空）照審查表 B.8；各試組數寫在下面。", ""];
const nmOf = x => x.ok ? "合格" : (x.res.OOS.n < 30 || x.res.IS.n < 30) ? "判不了" : "不合格";
const base = BASE.I, base15 = seg(runRaw(DEPTS[2], UNI19, { costMul: 1.5 })), base2 = seg(runRaw(DEPTS[2], UNI19, { costMul: 2 }));
function block(title, defn, P, fn, neigh, extras, opt = {}) {
  L.push(title, "", defn, "");
  const r = fn(P), v = r.res, j = judge(base, v), be = breakEven(r.raw);
  const o = { base, res: v, judge: j, neigh: {}, extra: {}, be, nEv: r.nEv, nSig: r.nSig }; let np = 0, nn = 0;
  L.push(`### 基準`, "", `全期 ${v.ALL.n} 筆${r.nEv != null ? `（事件 ${r.nEv} 場、${opt.sigName || "觸發"} ${r.nSig}）` : ""}；${legs(r.raw)}；損益兩平成本倍數 ${be}；出場三桶：${byW(v.ALL)}；多空：${bySd(v.ALL)}${r.raw[0]?.ev ? `；分事件：${evSplit(r.raw)}` : ""}；分幣：${byC(v.ALL)}`, "", ...HDR, row("原本 日內（≥1 億U）（判定用）", base), row("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(base, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw) }; nn++; if (nj.pass) np++; L.push(row("　" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}）`, vv)); }
  for (const [nm, q] of extras) { const b2 = q.costK === 1.5 ? base15 : q.costK === 2 ? base2 : base; const rr = fn({ ...P, ...q }), vv = rr.res, nj = judge(b2, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), n: vv.ALL.n, why: byW(vv.ALL) }; L.push(row("　另列：" + nm + (nj.pass ? " ✅" : " ❌") + `（${vv.ALL.n} 筆，損益兩平 ${breakEven(rr.raw)}；${byW(vv.ALL)}${rr.raw[0]?.ev ? `；${evSplit(rr.raw)}` : ""}）`, vv)); if (/×/.test(nm)) L.push(row(`　　（原本 ${nm}）`, b2)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v); o.month = monthly(v.ALL);
  L.push("", `基準 分狀態：${bySt(v.ALL)}；按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  if (opt.ctl) L.push(`對照組（審查表 B.8）：${opt.ctl}`);
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**"}${opt.tail || ""}`, "");
  return o;
}
const NEIGH1 = [["±0.8×ATR", { brK: 0.8 }], ["±1.2×ATR", { brK: 1.2 }], ["停利 1.6R", { tgtR: 1.6 }], ["停利 2.4R", { tgtR: 2.4 }], ["出場 12 根", { hold: 12 }], ["出場 20 根", { hold: 20 }], ["ATR 11", { atrN: 11 }], ["ATR 17", { atrN: 17 }]];
const EXTRA1 = [["停損外推 25%（×1.25）", { stopMul: 1.25 }], ["停損內縮 25%（×0.75）", { stopMul: 0.75 }], ["停損 ×1.5", { stopMul: 1.5 }], ["停損 ×0.5", { stopMul: 0.5 }], ["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }], ["停損滑價 +0.3%", { stopSlip: 0.003 }], ["停損滑價 0.3%＋進場滑價 0.1%＋成本 ×1.5", { stopSlip: 0.003, entSlip: 0.001, costK: 1.5 }], ["含 PPI（4 類事件）", { evs: EVP }], ["恐慌期版（EMA50×0.92 下）", { panic: true }], ["成交窗 6 根", { win: 6 }], ["成交窗 10 根", { win: 10 }], ["只做多（事後切片、只看）", { onlyDir: 1 }], ["只做空（事後切片、只看）", { onlyDir: -1 }]];
const DEF1 = "定義（會前寫死，照 queue C24 原文）：公布前一根 15 分K 收盤 P0、ATR14（15 分K）；公布那根起 8 根內先碰到 P0±1×ATR 那邊成交（停止價或開盤較差者）、同根兩邊都碰到放棄；停損＝另一邊（1R＝2×ATR）；出場＝16 根（4h）或先到 +2R；一場事件最多 1 筆。鄰近 8 組：±0.8／1.2×ATR、停利 1.6／2.4R、出場 12／20 根、ATR 11／17。另列：停損高原、成本 ×1.5／×2、停損滑價 0.3%、進場滑價、含 PPI、恐慌期版、成交窗 6／10、只做多／只做空切片。";
{
  const P = { cns: ["BTC"], evs: EV };
  OUT.exp1 = block("## 名額①-A：C24 事件日括號單 BTC 單獨（原本＝日內（≥1 億U））", DEF1, P, bracket, NEIGH1, EXTRA1, { ctl: `隨機方向（BTC，同事件、事件K 開盤進場、停損 1×ATR、2R／16 根）：${randomCtl(["BTC"])}`, tail: "；事件型一年約 36 場，BTC 單獨樣本外 <30 幾乎確定＝判不了，本版主要看參數高原與滑價壓力" });
  console.log("名額①-A 完成", OUT.exp1.res.ALL.n, elapsed());
}
{
  const P = { cns: ["ETH"], evs: EV };
  OUT.exp1eth = block("## 名額①-B：C24 事件日括號單 ETH 單獨（原本＝日內（≥1 億U））", "同 C24 定義，標的換 ETHUSDT。", P, bracket, NEIGH1, [["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }], ["停損滑價 +0.3%", { stopSlip: 0.003 }], ["停損外推 25%（×1.25）", { stopMul: 1.25 }], ["停損內縮 25%（×0.75）", { stopMul: 0.75 }], ["含 PPI（4 類事件）", { evs: EVP }]], { ctl: `隨機方向（ETH）：${randomCtl(["ETH"])}` });
  console.log("名額①-B 完成", OUT.exp1eth.res.ALL.n, elapsed());
}
{
  const P = { cns: ["BTC", "ETH"], evs: EV, maxOpen: 2 };
  OUT.exp1pool = block("## 名額①-C：C24 事件日括號單 BTC＋ETH 合計（最多 2 張；會前宣告的第三個判定版本；原本＝日內（≥1 億U））", "同 C24 定義，BTC 與 ETH 各自獨立掛括號單、同時最多 2 張、各 1% 風險。", P, bracket, NEIGH1, [["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }], ["停損滑價 +0.3%", { stopSlip: 0.003 }], ["停損滑價 0.3%＋進場滑價 0.1%＋成本 ×1.5", { stopSlip: 0.003, entSlip: 0.001, costK: 1.5 }], ["停損外推 25%（×1.25）", { stopMul: 1.25 }], ["停損內縮 25%（×0.75）", { stopMul: 0.75 }], ["含 PPI（4 類事件）", { evs: EVP }], ["恐慌期版（EMA50×0.92 下）", { panic: true }], ["只做多（事後切片、只看）", { onlyDir: 1 }], ["只做空（事後切片、只看）", { onlyDir: -1 }]], { ctl: `隨機方向（BTC＋ETH）：${randomCtl(["BTC", "ETH"])}`, tail: "；合計版樣本外若 ≥30 筆才有資格過關卡 1；三版任一不合格即整題不合格（以較嚴者為準）" });
  console.log("名額①-C 完成", OUT.exp1pool.res.ALL.n, elapsed());
}
{
  const P = { evs: EVP };
  OUT.exp2 = block("## 名額②：R15 事件前多頭槓桿堆積去槓桿空（觀察員1 11/11；原本＝日內（≥1 億U））",
    "定義（照 queue R15 原文）：事件＝CPI／FOMC／非農／PPI；標的 BTC、ETH 與 list19 當時 30 日均成交額前 20；事件前一日 00:00 UTC 評估：過去 5 日 OI ≥ +8%、同 5 日價格變化絕對值 ≤3%、前一日費率日合計 >0 → T−24h 的 15 分K 開盤做空；停損＝進場 +1×ATR(15m,96)；出場＝T−15 分鐘那根收盤；無停利；最多 5 張。鄰近 8 組：OI 6.4／9.6%、窄幅 2.4／3.6%、ATR 0.8／1.2、提前 19／29h。另列：對照組（不過濾全空）、對照版（無 OI、2024-05 起、前 3 日費率均值 ≥0.01%／日）、只 BTC／ETH、不含 PPI、成本 ×1.5／×2。",
    P, r15,
    [["OI 6.4%", { oiThr: 0.064 }], ["OI 9.6%", { oiThr: 0.096 }], ["窄幅 2.4%", { rngThr: 0.024 }], ["窄幅 3.6%", { rngThr: 0.036 }], ["ATR 0.8", { atrK: 0.8 }], ["ATR 1.2", { atrK: 1.2 }], ["提前 19h", { lead: 19 }], ["提前 29h", { lead: 29 }]],
    [["對照組：同事件前 24h 不過濾全部做空（OI 期間）", { mode: "all" }], ["對照版：無 OI、2024-05 起、前 3 日費率均值 ≥0.01%／日", { mode: "fr" }], ["只 BTC／ETH", { cns: ["BTC", "ETH"], maxOpen: 2 }], ["不含 PPI（3 類事件）", { evs: EV }], ["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }]],
    { sigName: "幣×事件候選", tail: "；OI 自 2025-05 起約 18 個月，過濾後樣本外 <30 可能＝判不了；對照組若與基準差不多＝濾網沒有加值" });
  console.log("名額② 完成", OUT.exp2.res.ALL.n, elapsed());
}
L.push(`結論：名額① C24 括號單 BTC ${nmOf(OUT.exp1)}（全期 ${OUT.exp1.res.ALL.n} 筆、樣本外 ${OUT.exp1.res.OOS.n} 筆、損益兩平 ${OUT.exp1.be}、鄰近 ${OUT.exp1.overfit.pass}/${OUT.exp1.overfit.n}）、ETH ${nmOf(OUT.exp1eth)}（全期 ${OUT.exp1eth.res.ALL.n} 筆、樣本外 ${OUT.exp1eth.res.OOS.n} 筆、鄰近 ${OUT.exp1eth.overfit.pass}/${OUT.exp1eth.overfit.n}）、合計 ${nmOf(OUT.exp1pool)}（全期 ${OUT.exp1pool.res.ALL.n} 筆、樣本外 ${OUT.exp1pool.res.OOS.n} 筆、損益兩平 ${OUT.exp1pool.be}、鄰近 ${OUT.exp1pool.overfit.pass}/${OUT.exp1pool.overfit.n}）；名額② R15 ${nmOf(OUT.exp2)}（全期 ${OUT.exp2.res.ALL.n} 筆、樣本外 ${OUT.exp2.res.OOS.n} 筆、損益兩平 ${OUT.exp2.be}）。合格才會以新一組虛擬單上線，與現有各組並列，不動既有規則；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report39.md", L.join("\n"));
await fs.writeFile("lab/results39.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
