// 策略實驗室 第六十五輪（12/24 會議決議；董事長 12/24「全部都你決定、目的＝本金變多」）
// 主題 A（不佔名額；千元帳戶經理 C49 全天候三引擎組合，組合層回測）：把五條腿的逐筆 R 按平倉日合併成一條帳戶曲線——
//   引擎① 趨勢（現行）：波段A-M（4h 55 根新高＋4h EMA200＋BTC 日線 >EMA50＋20 日漲幅前 10、停損 2ATR、跌破 27 根低出場、週一 UTC 不開）＋日內C（15m 48h 新高＋量 1.5 倍＋收盤強度 0.6＋成交額 ≥5 億U＋事件前後 4h 不開、停損 6ATR、當日 20:00 UTC 後不進、日終平）；
//   引擎② 空頭／盤整：C1-S 週頻高費率只空腿（run59 原文不改：list19、前 30 日均成交額 ≥1 億U、7 日費率均值最高三分位做空、停損 2×日ATR14、週一換倉）；
//   引擎③ 事件：事件括號單（run39：BTC／ETH 事件前一根 15m 收盤 ±1×ATR 雙向停止單、8 根內成交、+2R 或 16 根平）＋C45 新上永續做空「對沖版」（run62 原文不改：首個完整日成交額 ≥1 億U、第 3 根日K 開盤空、停損 +12%、30 日到期、等額多 BTC 對沖）。
//   組合規則（3 個參數、不最佳化）：每筆風險 1%；同時未平倉風險合計上限 3%（超過不開、先到先得）；帳戶自高點回落 >10% 新單減半、>20% 不開新單（回到 20% 內恢復減半、10% 內恢復全額）。
//   C1-S 兩種記法：(a) 逐檔 1%（同 run59 的 427 筆口徑，受 3% 上限擋）；(b) 週籃子＝一張 1% 平均分給當週 k 檔（run59 的「籃子 R」口徑，小帳戶可行的做法）。主版用 (b)，(a) 另列。
//   對照：現行組合（A-M＋日內C＋事件括號單）同期；另列 只加 C1-S、只加 C45 對沖版、引擎② 恐慌期停開（＋同比例隨機停開週對照 200 次 95 分位，審查表 B.8）、成本 ×1.5（全部腿）、不設 3% 上限。
//   合格標準（千元帳戶經理 12/24 依董事長裁示定案；只適用空頭期／市場中性腿）：單腿 樣本內外平均R 都 >0、成本 ×1.5 仍正、贏過隨機對照 95 分位；加入後組合一年R 增加且最大回撤 ≤ 現行組合 1.2 倍。趨勢類仍照原鐵律。
// 名額①（千元帳戶經理 12/23 登記 C48 Smash Day 失敗突破反轉；定義照 queue 原文、會前寫死；3 個參數 N=3、停利 2R、時間 5 日）：
//   幣池 六大幣（BTC／ETH／SOL／XRP／BNB／DOGE）；另列 list19 40 幣。做多設定＝UTC 日K 收盤 < 前 3 日最低；隔一個 UTC 日內第一根 15 分K 最高 ≥ Smash 日高 → 以 max(觸發價, 該根開盤) 進多，當日沒觸發作廢；做空鏡像；
//   停損＝Smash 日最低（多）／最高（空），距離 >15% 跳過；出場＝+2R、滿 5 根日K 收盤、或出現反向 Smash 訊號（當日收盤平），先到先出；同幣同時 1 筆；費率日檔（持倉日）計入；成本分級。
//   鄰近 6 組：N=5／8、停利 1.5R／3R、時間 3／10 日。另列：只多／只空、list19 40 幣、成本 ×1.5／×2、停損滑價 +0.3%、分狀態。對照：同日隨機方向同停損停利 200 次 95 分位。
//   判定：鐵律原本＝波段A（run51 常數）；因為它不看方向、空頭期也有單，另照 12/24 新基準（樣本內外 >0、×1.5 正、贏隨機 95 分位）報。
// 偏誤交代（審查表 B）：B1 全部只用已收盤 K、次根開盤或觸發價進；B2 list19 存活者偏差註明、C45 用目錄清單含下架幣；B3 無挑幣；B4 分級成本＋費率日檔（缺以 0 計並報缺檔）＋停損滑價另列；B6 共試組數寫在報告；B7 65／35、參數整數；B8 隨機對照；B9 分狀態。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, MONTHS = +(process.env.MONTHS || 32), N_COINS = +(process.env.N_COINS || 40), RUNS = process.env.MOCK ? 20 : 200;
const M15 = 9e5, H4 = 144e5, D1 = 864e5, LMONTHS = 4;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

async function fetchText(url) { const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status); return await r.text(); }
async function fetchZipCsv(url, tmp) {
  const r = await fetch(url);
  if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status);
  await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer()));
  const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString();
  await fs.unlink(tmp).catch(() => {});
  return s;
}
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 8 || isNaN(+x[0])) continue; out.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], q: +x[7] }); } return out; };
const parseF = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 2 || isNaN(+x[0])) continue; const t = fixT(+x[0]), f = +x[x.length - 1]; if (isFinite(t) && isFinite(f)) out.push({ t, f }); } return out; };
function ymList(months) { const now = new Date(), out = []; for (let k = months; k >= 1; k--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); return out; }
const ymAdd = (ym, k) => { const [y, m] = ym.split("-").map(Number); return new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7); };
async function pool(items, fn, conc = 4) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: conc }, w)); }
const BV = "https://data.binance.vision/data/futures/um/monthly";
async function binanceK(sym, iv, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, 4); return { k: parts.flatMap(p => p || []), miss }; }
async function binanceF(sym, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/fundingRate/${sym}/${sym}-fundingRate-${ym}.zip`, `/tmp/f-${sym}-${ym}.zip`); if (csv) parts[k] = parseF(csv); else miss++; } catch (e) { miss++; } }, 4); return { f: parts.flatMap(p => p || []), miss }; }
async function listPrefixes(prefix) { const out = []; let marker = ""; for (let g = 0; g < 50; g++) { const xml = await fetchText(`https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=${encodeURIComponent(prefix)}&max-keys=1000${marker ? "&marker=" + encodeURIComponent(marker) : ""}`); if (!xml) break; for (const m of xml.matchAll(/<Prefix>([^<]+)<\/Prefix>/g)) if (m[1] !== prefix) out.push(m[1]); const keys = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m => m[1]); for (const k of keys) out.push(k); if (!/<IsTruncated>true<\/IsTruncated>/.test(xml)) break; const nm = xml.match(/<NextMarker>([^<]+)<\/NextMarker>/); marker = nm ? nm[1] : out.at(-1); if (!marker) break; } return out; }
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q; } } return out; }
function mock15(base) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = MONTHS * 30 * 96, out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * M15; for (let i = 0; i < n; i++) { const sg = 0.004, o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 900 + s % 7) * sg * 0.15); const v = 2e5 * (1 + rnd()); out.push({ t: t0 + i * M15, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v, q: v * c }); p = c; } return out; }
function mockD(seed, days, drift = 0) { const r = prng(seed); const out = []; let p = 1 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - days * D1; for (let i = 0; i < days; i++) { const o = p, c = o * (1 + (r() - 0.5) * 0.12 + drift); out.push({ t: t0 + i * D1, o, h: Math.max(o, c) * (1 + r() * 0.04), l: Math.min(o, c) * (1 - r() * 0.04), c, v: 1e6, q: (i === 1 ? 5e8 : 2e8) * (0.5 + r()) }); p = c; } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };

// ===== 資料：list19 40 幣 15m（32 個月）→ 4h、1d =====
const SIX = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE"];
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = (process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK"] : CL.list19).slice(0, N_COINS);
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
if (process.env.MOCK) for (const cn of LIST19) { FO.coins[cn] = { fr: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)); for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03 + Math.sin(d / 9 + cn.charCodeAt(0)) * 0.01).toFixed(4); }
const data = {};
await pool(LIST19, async cn => { try { const r = process.env.MOCK ? { k: mock15(cn), miss: 0 } : await binanceK(cn + "USDT", "15m", ymList(MONTHS)); if (r.k.length < 20000) { console.log("15m 太短", cn, r.k.length); return; } r.k.sort((a, b) => a.t - b.t); data[cn] = { m: r.k, h: agg(r.k, H4), d: agg(r.k, D1), miss: r.miss }; } catch (e) { console.log("15m 失敗", cn, e.message); } }, 2);
const coins = Object.keys(data); console.log("幣種", coins.length, elapsed());
if (!data.BTC) throw new Error("沒有 BTC");
const T0 = Math.min(...coins.map(cn => data[cn].m[0].t)), T1 = Math.max(...coins.map(cn => data[cn].m.at(-1).t)) + M15;

// 濾網（同 run6／run51）
const bD = data.BTC.d, bE = ema(bD.map(x => x.c), 50), bA = atr(bD, 14), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const upAt = t => { const u = btcUp.get(dk(t) - 1); return u == null ? "未知" : u ? "BTC>EMA50" : "BTC<EMA50"; };
const dc = {}; coins.forEach(cn => { const m = new Map(); data[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; });
const rk = new Map();
function top(day) { if (rk.has(day)) return rk.get(day); const sc = []; for (const cn of coins) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rk.set(day, s); return s; }
const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && top(dk(t) - 1).has(cn);
const pre = {};
for (const cn of coins) for (const tf of ["h", "m"]) { const c = data[cn][tf]; (pre[cn] ||= {})[tf] = { c, a: atr(c, 14), e20: ema(c.map(x => x.c), 20), e200: ema(c.map(x => x.c), 200), v20: sma(c.map(x => x.v), 20) }; }
const LIQ = {}; for (const cn of coins) { const d = data[cn].d, m = new Map(); let s = 0; const q = d.map(b => b.c * b.v); for (let i = 0; i < d.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(d[i].t), s / 30); } LIQ[cn] = m; }
function tieredCost(cn, t) { return tierOf(LIQ[cn].get(dk(t) - 1)); }
// 事件日曆（同 bot.mjs／run6）
const EVENTS = [["2024-05-01","14:00"],["2024-05-03","08:30"],["2024-05-15","08:30"],["2024-06-07","08:30"],["2024-06-12","08:30"],["2024-06-12","14:00"],["2024-07-05","08:30"],["2024-07-11","08:30"],["2024-07-31","14:00"],["2024-08-02","08:30"],["2024-08-14","08:30"],["2024-09-06","08:30"],["2024-09-11","08:30"],["2024-09-18","14:00"],["2024-10-04","08:30"],["2024-10-10","08:30"],["2024-11-01","08:30"],["2024-11-07","14:00"],["2024-11-13","08:30"],["2024-12-06","08:30"],["2024-12-11","08:30"],["2024-12-18","14:00"],["2025-01-10","08:30"],["2025-01-15","08:30"],["2025-01-29","14:00"],["2025-02-07","08:30"],["2025-02-12","08:30"],["2025-03-07","08:30"],["2025-03-12","08:30"],["2025-03-19","14:00"],["2025-04-04","08:30"],["2025-04-10","08:30"],["2025-05-02","08:30"],["2025-05-07","14:00"],["2025-05-13","08:30"],["2025-06-06","08:30"],["2025-06-11","08:30"],["2025-06-18","14:00"],["2025-07-03","08:30"],["2025-07-15","08:30"],["2025-07-30","14:00"],["2025-08-01","08:30"],["2025-08-12","08:30"],["2025-09-05","08:30"],["2025-09-11","08:30"],["2025-09-17","14:00"],["2025-10-24","08:30"],["2025-10-29","14:00"],["2025-11-20","08:30"],["2025-12-10","14:00"],["2025-12-16","08:30"],["2025-12-18","08:30"],["2026-01-09","08:30"],["2026-01-13","08:30"],["2026-01-28","14:00"],["2026-02-11","08:30"],["2026-02-13","08:30"],["2026-03-06","08:30"],["2026-03-11","08:30"],["2026-03-18","14:00"],["2026-04-03","08:30"],["2026-04-10","08:30"],["2026-04-29","14:00"],["2026-05-08","08:30"],["2026-05-12","08:30"],["2026-06-05","08:30"],["2026-06-10","08:30"],["2026-06-17","14:00"],["2026-07-02","08:30"],["2026-07-14","08:30"],["2026-07-29","14:00"],["2026-08-07","08:30"],["2026-08-12","08:30"],["2026-09-04","08:30"],["2026-09-11","08:30"],["2026-09-16","14:00"],["2026-10-02","08:30"],["2026-10-14","08:30"],["2026-10-28","14:00"],["2026-11-06","08:30"],["2026-11-10","08:30"],["2026-12-04","08:30"],["2026-12-09","14:00"],["2026-12-10","08:30"]];
const nthSun = (y, mo, n) => { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); };
const etU = (ds, hm) => { const [y, mo, d] = ds.split("-").map(Number), [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const a = nthSun(y, 2, 2) + 2 * 36e5, b = nthSun(y, 10, 1) + 2 * 36e5; return local + ((local >= a && local < b) ? 4 : 5) * 36e5; };
const EV = EVENTS.map(([d, t]) => etU(d, t));
const evBlock = t => EV.some(e => t >= e - 4 * 36e5 && t < e + 4 * 36e5);

// ===== 引擎①：波段A-M、日內C（同 run6 定義）=====
function trades(cn, kind, q, x, f, costMul = 1) {
  const tf = kind === "swing" ? "h" : "m", P = pre[cn][tf], c = P.c, a = P.a, out = [];
  const N = kind === "swing" ? 55 : 192, M = 27, stopK = kind === "swing" ? 2 : 6;
  let pos = null, doneDay = -1;
  for (let i = Math.max(N, 210); i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      let ex = null; const stop = pos.st;
      if (b.l <= stop) ex = Math.min(b.o, stop);
      else { if (kind === "swing") { let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) ex = b.c; } else if (b.t + M15 >= pos.dayEnd) ex = b.c; }
      if (ex != null) { const gross = (ex - pos.e) / pos.r, costR = pos.cost * costMul * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + (kind === "swing" ? H4 : M15), R: gross - costR, gross, costR, state: stateAt(pos.t), why: b.l <= stop ? "停損" : kind === "swing" ? "跌破通道" : "日終平" }); pos = null; }
      continue;
    }
    if (kind === "intra") { const day = dk(b.t); if (day === doneDay || b.t >= day * D1 + 20 * 36e5) continue; }
    let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(b.c > hi)) continue;
    if (kind === "swing" && !(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!okF(cn, t)) continue;
    if (kind === "intra") doneDay = dk(b.t);
    if (q.vol && !(b.v > q.vol * P.v20[i])) continue; if (q.cs) { const rng = b.h - b.l; if (!(rng > 0 && (b.c - b.l) / rng >= q.cs)) continue; }
    if (f.liq) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= f.liq * 1e6)) continue; }
    if (f.ev && evBlock(t)) continue;
    if (f.mon && new Date(t).getUTCDay() === 1) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, dayEnd: (dk(b.t) + 1) * D1, cost: tieredCost(cn, t) };
  }
  return out;
}
// ===== 引擎③a：事件括號單（run39）=====
function bracket(costMul = 1) {
  const out = [];
  for (const cn of ["BTC", "ETH"]) {
    if (!data[cn]) continue; const m = data[cn].m, A = pre[cn].m.a, idx = new Map(); m.forEach((b, i) => idx.set(b.t, i));
    for (const T of EV) {
      const i1 = idx.get(T); if (i1 == null || i1 < 300 || i1 + 60 >= m.length) continue;
      const P0 = m[i1 - 1].c, w = A[i1 - 1]; if (!(w > 0)) continue; const up = P0 + w, dn = P0 - w; let hit = null;
      for (let j = i1; j < i1 + 8; j++) { const b = m[j]; const u = b.h >= up, d = b.l <= dn; if (u && d) { hit = "both"; break; } if (u) { hit = { dir: 1, j, e: Math.max(b.o, up) }; break; } if (d) { hit = { dir: -1, j, e: Math.min(b.o, dn) }; break; } }
      if (!hit || hit === "both") continue;
      const dir = hit.dir, iE = hit.j, e = hit.e, st = dir > 0 ? dn : up, r = Math.abs(e - st); if (!(r > 0)) continue; const tgt = e + dir * 2 * r; let ex = null, jx = iE;
      for (let j = iE, nb = 0; j < m.length; j++, nb++) { const b = m[j]; jx = j; if (dir > 0 ? b.l <= st : b.h >= st) { ex = j === iE ? st : (dir > 0 ? Math.min(b.o, st) : Math.max(b.o, st)); break; } if (dir > 0 ? b.h >= tgt : b.l <= tgt) { ex = tgt; break; } if (nb + 1 >= 16) { ex = b.c; break; } }
      if (ex == null) continue;
      const gross = dir * (ex - e) / r, costR = tieredCost(cn, m[iE].t) * costMul * e / r;
      out.push({ cn, t: m[iE].t, tx: m[jx].t + M15, R: gross - costR, gross, costR, state: stateAt(m[iE].t) });
    }
  }
  return out;
}
// ===== 引擎②：C1-S（run59 原文）=====
const PREC = {}; for (const cn of coins) { const d = data[cn].d; PREC[cn] = { d, a: atr(d, 14), liq: LIQ[cn], idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
const UC = coins;
let FR_MISS = 0;
let C_START = null; { const d0 = dk(T0) + 35, d1 = dk(T1); for (let d = d0; d < d1; d++) { if (new Date(d * D1).getUTCDay() !== 1) continue; const k = UC.filter(cn => !isNaN(frAt(cn, d - 1)) && PREC[cn].idx.has(d)).length; if (k >= Math.min(10, UC.length)) { C_START = d; break; } } }
if (C_START == null) C_START = dk(T0) + 35;
const TC0 = C_START * D1, TC1 = T1, TCC = TC0 + SPLIT * (TC1 - TC0);
console.log("組合判定段", fmtD(TC0), "～", fmtD(TC1), "切點", fmtD(TCC));
function c1s(P, o = {}) {
  const q = P.q ?? 0.333, avgN = P.avgN ?? 7, stopK = P.stopK ?? 2, liqMin = P.liq ?? 100e6, side = "空", slip = o.stopSlip || 0, rnd = o.rnd || null, costMul = o.costMul || 1, skipWeek = o.skipWeek || null;
  const out = [], pos = {}; let stoppedWeek = new Set(), targets = null; const weeks = [];
  const metric = (cn, d) => { let s = 0, k = 0; for (let j = 1; j <= avgN; j++) { const v = frAt(cn, d - j); if (!isNaN(v)) { s += v; k++; } } return k >= Math.max(2, Math.ceil(avgN * 0.55)) ? s / k : NaN; };
  const close = (cn, ex, tx, why) => { const p = pos[cn]; const legP = -(ex - p.e) / p.r, legF = p.fund / 100 * p.e / p.r, costR = p.cost * costMul * p.e / p.r; const tr = { cn, t: p.t, tx, R: legP + legF - costR, gross: legP + legF, costR, why, state: p.state, wk: p.wk, k: p.wkRef.k }; out.push(tr); p.wkRef.R.push(tr.R); delete pos[cn]; };
  const dEnd = dk(TC1);
  for (let d = C_START; d <= dEnd; d++) {
    const isMon = new Date(d * D1).getUTCDay() === 1;
    if (isMon || targets == null) {
      stoppedWeek = new Set(); const cand = [];
      for (const cn of UC) { const Q = PREC[cn], i = Q.idx.get(d); if (i == null || i < 15) continue; const liq = Q.liq.get(d - 1); if (!(liq >= liqMin)) continue; const f = metric(cn, d); if (isNaN(f)) continue; if (!(Q.a[i - 1] > 0)) continue; cand.push([cn, f]); }
      cand.sort((a, b) => a[1] - b[1]); targets = {}; const wkRef = { d, k: 0, R: [] }; weeks.push(wkRef);
      const blocked = skipWeek ? skipWeek(d) : false;
      if (cand.length >= 4 && !blocked) { const k = Math.max(1, Math.floor(cand.length * q)); wkRef.k = k;
        if (rnd) { const pool = cand.map(x => x[0]); for (let j = 0; j < k && pool.length; j++) { const ix = Math.floor(rnd() * pool.length); targets[pool.splice(ix, 1)[0]] = side; } }
        else { for (let j = cand.length - k; j < cand.length; j++) targets[cand[j][0]] = side; } }
      for (const cn of Object.keys(pos)) { if (targets[cn] !== pos[cn].side) { const i = PREC[cn].idx.get(d); if (i == null) { const dd = PREC[cn].d, last = dd[dd.length - 1]; close(cn, last.c, last.t + D1, "資料結束"); continue; } close(cn, PREC[cn].d[i].o, d * D1, "換倉"); } }
      for (const [cn, sd] of Object.entries(targets)) { if (pos[cn] || stoppedWeek.has(cn)) continue; const Q = PREC[cn], i = Q.idx.get(d); if (i == null || i < 15) continue; const b = Q.d[i], a = Q.a[i - 1]; const r = stopK * a, e = b.o; if (!(r > 0) || r / e < 0.002) continue; pos[cn] = { side: sd, e, r, st: e + r, t: b.t, d, fund: 0, cost: tierOf(Q.liq.get(d - 1)), state: stateAt(b.t), wk: d, wkRef }; }
    }
    for (const cn of Object.keys(pos)) { const p = pos[cn], Q = PREC[cn], i = Q.idx.get(d); if (i == null) continue; const b = Q.d[i]; const f = frAt(cn, d); if (!isNaN(f)) p.fund += f; else FR_MISS++; if (b.h >= p.st) { const ex = Math.max(b.o, p.st) * (1 + slip); close(cn, ex, b.t + D1, "停損"); stoppedWeek.add(cn); } }
  }
  for (const cn of Object.keys(pos)) { const dd = PREC[cn].d, last = dd[dd.length - 1]; close(cn, last.c, last.t + D1, "資料結束"); }
  // 籃子口徑：每週一張 1%，平均分給 k 檔 → 每檔 R/k，合計＝籃子 R；進場＝週一、出場＝該週最後平倉時間
  const basket = weeks.filter(w => w.k > 0 && w.R.length).map(w => { const legs = out.filter(x => x.wk === w.d); return { cn: "籃子" + w.d, t: w.d * D1, tx: Math.max(...legs.map(x => x.tx)), R: legs.reduce((a, x) => a + x.R, 0) / w.k, gross: legs.reduce((a, x) => a + x.gross, 0) / w.k, costR: legs.reduce((a, x) => a + x.costR, 0) / w.k, state: stateAt(w.d * D1), k: w.k }; });
  return { raw: out, basket };
}

// ===== 引擎③b：C45 對沖版（run62 原文）=====
let LIST = [], ND = {};
if (process.env.MOCK) { const r = prng(62); for (let i = 0; i < 70; i++) { const days = 60 + Math.floor(r() * 900); const firstT = Math.floor(Date.now() / D1) * D1 - days * D1; const d = mockD(1000 + i, 95, -0.004).map((b, k) => ({ ...b, t: firstT + k * D1 })); const f = []; for (let k = 0; k < 95 * 3; k++) f.push({ t: firstT + k * 8 * 36e5, f: (r() - 0.6) * 0.002 }); ND[`NEW${i}USDT`] = { d: d.slice(0, 40 + Math.floor(r() * 55)), f, fmiss: 0 }; } }
else {
  try {
    const dirs = await listPrefixes("data/futures/um/monthly/klines/");
    const syms = dirs.map(p => p.split("/").filter(Boolean).at(-1)).filter(s => /USDT$/.test(s) && !s.includes("_"));
    const yms = ymList(MONTHS + 2); const ymSet = new Set(yms);
    await pool(syms, async sym => { try { const files = await listPrefixes(`data/futures/um/monthly/klines/${sym}/1d/`); const months = files.map(f => (f.match(/-1d-(\d{4}-\d{2})\.zip$/) || [])[1]).filter(Boolean).sort(); if (!months.length) return; const ym = months[0]; if (!ymSet.has(ym)) return; LIST.push({ sym, ym, nMonths: months.length }); } catch (e) { console.log("清單失敗", sym, e.message); } }, 8);
    console.log("判定段內新上 USDT 永續", LIST.length, "個", elapsed());
    await pool(LIST, async it => { try { const yms2 = Array.from({ length: LMONTHS }, (_, k) => ymAdd(it.ym, k)).filter(y => y <= ymList(1)[0]); const kk = await binanceK(it.sym, "1d", yms2); if (kk.k.length < 3) return; const ff = await binanceF(it.sym, yms2); ND[it.sym] = { d: kk.k.sort((a, b) => a.t - b.t), f: ff.f, fmiss: ff.miss }; } catch (e) { console.log("新幣資料失敗", it.sym, e.message); } }, 8);
  } catch (e) { console.log("C45 目錄清單失敗", e.message); }
}
const SYMS = Object.keys(ND).sort((a, b) => ND[a].d[0].t - ND[b].d[0].t);
console.log("新幣日K 取得", SYMS.length, "個", elapsed());
const bIdx = new Map(bD.map((b, i) => [dk(b.t), i]));
const btcAt = t => { const i = bIdx.get(dk(t)); return i == null ? null : bD[i]; };
let C45_FMISS = 0;
function c45(P, o = {}) {
  const hold = P.hold ?? 30, stop = P.stop ?? 0.12, wait = P.wait ?? 2, minQ = P.minQ ?? 1e8, hedge = !!P.hedge, slip = o.stopSlip || 0, costMul = o.costMul || 1, rnd = o.rnd || null; const out = []; const r = stop;
  for (const sym of SYMS) {
    const N = ND[sym], d = N.d; if (d.length < wait + 2) continue;
    const q1 = d[1].q; if (!(q1 >= minQ)) continue;
    const ei = wait; if (ei >= d.length) continue;
    const e = d[ei].o; if (!(e > 0)) continue; const st = e * (1 + r); const t0 = d[ei].t;
    let ex = null, tx = null, why = "";
    for (let k = ei; k < d.length; k++) { const b = d[k]; const hit = b.h >= st; if (k === ei) { if (hit) { ex = st * (1 + slip); tx = b.t + D1; why = "停損（進場日）"; break; } continue; } if (k - ei >= hold) { ex = b.o; tx = b.t; why = `${hold} 日到期`; break; } if (hit) { const gap = b.o >= st; ex = (gap ? b.o : st) * (1 + slip); tx = b.t + D1; why = gap ? "停損（跳空）" : "停損"; break; } }
    if (ex == null) { const b = d.at(-1); ex = b.c; tx = b.t + D1; why = "下架／資料結束"; }
    let legP = -(ex - e) / e / r; let legF = 0, nF = 0; for (const x of N.f) { if (x.t >= t0 && x.t < tx) { legF += x.f / r; nF++; } } if (!nF && (tx - t0) > D1) C45_FMISS++;
    let costR = tierOf(q1) * costMul / r; let hedgeR = 0;
    if (hedge) { const b0 = btcAt(t0), b1 = btcAt(tx - D1) || bD.at(-1); if (b0 && b1) { hedgeR = (b1.c / b0.o - 1) / r; let hf = 0; for (let dd = dk(t0); dd < dk(tx); dd++) { const f = frAt("BTC", dd); if (!isNaN(f)) hf += f / 100; } hedgeR -= hf / r; costR += 0.0014 * costMul / r; } }
    if (rnd) { legP = (rnd() < 0.5 ? 1 : -1) * Math.abs(legP); } // 只用於隨機方向對照（同幣同停損同持有，方向擲硬幣）
    out.push({ cn: sym, t: t0, tx, R: legP + legF + hedgeR - costR, gross: legP + legF + hedgeR, costR, why: "空·" + why, state: stateAt(t0) });
  }
  return out;
}

// ===== 組合層：帳戶曲線 =====
// trades: [{cn,t,tx,R,leg}]；rule: {risk:0.01, cap:0.03, ddHalf:0.10, ddStop:0.20, maxOpen}
function account(ts0, from, to, rule = {}) {
  const risk = rule.risk ?? 0.01, cap = rule.cap ?? 0.03, ddHalf = rule.ddHalf ?? 0.10, ddStop = rule.ddStop ?? 0.20;
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t || a.tx - b.tx);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0, blocked = 0, halved = 0, stopped = 0; const byLeg = {}, byMonth = {}, legMonth = {}, curve = [];
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); curve.push([o.tx, eq]); } };
  for (const x of ts) {
    settle(x.t); const cur = 1 - eq / peak; let mul = 1; if (cur > ddStop) { stopped++; continue; } if (cur > ddHalf) { mul = 0.5; halved++; }
    const used = open.reduce((a, o) => a + o.amt / eq, 0); if (cap && used + risk * mul > cap + 1e-9) { blocked++; continue; }
    open.push({ ...x, amt: eq * risk * mul }); n++; if (x.R > 0) w++; s += x.R * mul;
    const m = new Date(x.tx).toISOString().slice(0, 7); byMonth[m] = (byMonth[m] || 0) + x.R * mul; (byLeg[x.leg] ||= { n: 0, s: 0, w: 0 }); byLeg[x.leg].n++; byLeg[x.leg].s += x.R * mul; if (x.R > 0) byLeg[x.leg].w++; (legMonth[x.leg] ||= {})[m] = (legMonth[x.leg][m] || 0) + x.R * mul;
  }
  settle(Infinity); const Y = Math.max(1e-9, (to - from) / (365 * D1));
  const months = []; for (let t = from; t < to; t += 28 * D1) { const m = new Date(t).toISOString().slice(0, 7); if (!months.includes(m)) months.push(m); } const lastM = new Date(to - 1).toISOString().slice(0, 7); if (!months.includes(lastM)) months.push(lastM);
  const pos = months.filter(m => (byMonth[m] || 0) > 0).length, zero = months.filter(m => !(m in byMonth)).length;
  const legs = {}; for (const [k, v] of Object.entries(byLeg)) legs[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2), perYear: +(v.s / Y).toFixed(1) };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), months: months.length, posMonths: pos, zeroMonths: zero, blocked, halved, stopped, legs, legMonth, byMonth, curve };
}
function corr(a, b) { const n = a.length; if (n < 3) return null; const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return saa > 0 && sbb > 0 ? +(sab / Math.sqrt(saa * sbb)).toFixed(2) : null; }
function legCorr(acc, legs) { const ms = Object.keys(acc.byMonth).sort(); const out = []; for (let i = 0; i < legs.length; i++) for (let j = i + 1; j < legs.length; j++) { const A = ms.map(m => acc.legMonth[legs[i]]?.[m] || 0), B = ms.map(m => acc.legMonth[legs[j]]?.[m] || 0); out.push(`${legs[i]}×${legs[j]} ${corr(A, B) ?? "—"}`); } return out.join("、"); }
const segA = (tr, rule) => ({ IS: account(tr, TC0, TCC, rule), OOS: account(tr, TCC, TC1, rule), ALL: account(tr, TC0, TC1, rule) });
const tag = (tr, leg) => tr.map(x => ({ ...x, leg }));
const rowA = (label, r) => `| ${label} | ${r.ALL.n} | ${r.ALL.win}% | ${r.ALL.avgR} | ${r.ALL.sumR} | ${r.ALL.perYear} | ${r.ALL.dd}% | ${r.ALL.ret}% | ${r.ALL.posMonths}/${r.ALL.months}（0 筆 ${r.ALL.zeroMonths}） | ${r.IS.sumR}（${r.IS.n}）/ ${r.OOS.sumR}（${r.OOS.n}） | 擋 ${r.ALL.blocked}／減半 ${r.ALL.halved}／停 ${r.ALL.stopped} |`;
const HDRA = ["| 組合 | 筆數 | 勝率 | 平均R | 合計R | 一年R | 最大回撤 | 總報酬 | 正月數 | 樣本內／外 合計R（筆） | 上限／回撤規則觸發 |", "|---|---|---|---|---|---|---|---|---|---|---|"];
const segLeg = tr => ({ IS: account(tr, TC0, TCC, { cap: 0, ddHalf: 9, ddStop: 9 }), OOS: account(tr, TCC, TC1, { cap: 0, ddHalf: 9, ddStop: 9 }), ALL: account(tr, TC0, TC1, { cap: 0, ddHalf: 9, ddStop: 9 }) });
const rowL = (label, r, extra = "") => `| ${label} | ${r.IS.n}／${r.IS.avgR} | ${r.OOS.n}／${r.OOS.avgR} | ${r.ALL.n}／${r.ALL.win}%／${r.ALL.avgR}／合計 ${r.ALL.sumR}／一年 ${r.ALL.perYear}／回撤 ${r.ALL.dd}% | ${extra} |`;
const HDRL = ["| 腿 | 樣本內 筆／平均R | 樣本外 筆／平均R | 全期 | 備註 |", "|---|---|---|---|---|"];

const OUT = { created: new Date().toISOString(), coins: coins.length, newCoins: SYMS.length, period: [fmtD(TC0), fmtD(TCC), fmtD(TC1)] };
const L = ["# 策略實驗室 第六十五輪：C49 全天候三引擎組合（組合層回測，不佔名額）＋ C48 Smash Day 失敗突破反轉（名額①）", "",
  `產生時間：${OUT.created}；list19 15m ${coins.length} 幣（${MONTHS} 個月，4h／1d 由 15m 合成）；新上永續 ${SYMS.length} 個（目錄清單含下架幣）；判定段 ${fmtD(TC0)}～${fmtD(TC1)}（費率日檔有 ≥10 幣的第一個週一起），樣本內 ${fmtD(TC0)}～${fmtD(TCC)}／樣本外 ${fmtD(TCC)}～${fmtD(TC1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋資金費率日檔（缺以 0 計並報缺檔）；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；沒過就是沒過，不放寬。12/24 新基準（董事長「全部都你決定」→ 千元帳戶經理定案；只適用空頭期／市場中性腿、組合層）：單腿 樣本內外平均R 都 >0、成本 ×1.5 仍正、贏過隨機對照 95 分位；加入後組合一年R 增加且最大回撤 ≤ 現行組合 1.2 倍。趨勢類仍照原鐵律。", "",
  "偏誤交代（審查表 B）：B1 全部只用已收盤 K；B2 list19 只含 2026-11-10 仍在前 40 的幣（存活者偏差：A-M／日內C／C1-S 都受影響，C45 用目錄清單含下架幣）；B3 無挑幣；B4 分級成本＋費率日檔＋C45 逐筆費率＋停損滑價另列；B6 共試組數見各節；B7 65／35、參數整數、組合權重固定不最佳化；B8 隨機對照（C1-S 隨機選幣、C45 隨機方向、恐慌停開 vs 隨機停開週、C48 隨機方向）；B9 分狀態。", ""];

// ===== 主題 A：C49 組合 =====
{
  const AM = tag(coins.flatMap(cn => trades(cn, "swing", {}, {}, { mon: true })), "A-M"), I3 = tag(coins.flatMap(cn => trades(cn, "intra", { vol: 1.5, cs: 0.6 }, {}, { liq: 500, ev: true })), "日內C"), EB = tag(bracket(), "事件括號");
  const AM15 = tag(coins.flatMap(cn => trades(cn, "swing", {}, {}, { mon: true }, 1.5)), "A-M"), I315 = tag(coins.flatMap(cn => trades(cn, "intra", { vol: 1.5, cs: 0.6 }, {}, { liq: 500, ev: true }, 1.5)), "日內C"), EB15 = tag(bracket(1.5), "事件括號");
  const PC = { q: 0.333, avgN: 7, stopK: 2, liq: 100e6 }; const c1 = c1s(PC), c1x = c1s(PC, { costMul: 1.5 });
  const C1B = tag(c1.basket, "C1-S籃"), C1E = tag(c1.raw, "C1-S檔"), C1B15 = tag(c1x.basket, "C1-S籃");
  const P45 = { hold: 30, stop: 0.12, wait: 2, minQ: 1e8, hedge: true }; const C45 = tag(c45(P45), "C45對沖"), C4515 = tag(c45(P45, { costMul: 1.5 }), "C45對沖"), C45N = tag(c45({ ...P45, hedge: false }), "C45裸空");
  console.log("腿筆數", AM.length, I3.length, EB.length, C1E.length, C1B.length, C45.length, elapsed());
  // 單腿（新基準三條）
  L.push("## 主題 A：C49 全天候三引擎組合（組合層回測；千元帳戶經理 12/24；不佔名額）", "", "### A-1 單腿（判定段內、各腿獨立、每筆 1%、無上限）", "", ...HDRL);
  const legs = { "A-M": AM, "日內C": I3, "事件括號": EB, "C1-S籃": C1B, "C1-S檔": C1E, "C45對沖": C45, "C45裸空": C45N }, legs15 = { "A-M": AM15, "日內C": I315, "事件括號": EB15, "C1-S籃": C1B15, "C45對沖": C4515 };
  const legRes = {}; for (const [k, tr] of Object.entries(legs)) { const v = segLeg(tr), v15 = legs15[k] ? segLeg(legs15[k]) : null; legRes[k] = { res: v, c15: v15 ? v15.ALL.avgR : null, byState: {} }; for (const st of ["趨勢上", "趨勢下", "盤整", "恐慌"]) { const x = tr.filter(z => z.state === st); legRes[k].byState[st] = x.length ? { n: x.length, avgR: mean(x.map(z => z.R)) } : null; } L.push(rowL(k, v, `${v15 ? `成本 ×1.5 ${v15.ALL.avgR}R；` : ""}分狀態 ${Object.entries(legRes[k].byState).map(([s, z]) => `${s} ${z ? z.n + " 筆 " + z.avgR + "R" : "—"}`).join("、")}`)); }
  // 隨機對照：C1-S 隨機選幣（籃子口徑）、C45 隨機方向
  const rc1 = [], rc45 = []; for (let s = 0; s < RUNS; s++) { const rr = c1s(PC, { rnd: prng(6500 + s) }); rc1.push(account(tag(rr.basket, "x"), TC0, TC1, { cap: 0, ddHalf: 9, ddStop: 9 }).avgR); rc45.push(account(tag(c45(P45, { rnd: prng(6700 + s) }), "x"), TC0, TC1, { cap: 0, ddHalf: 9, ddStop: 9 }).avgR); }
  const ctl = { c1: { med: qq(rc1, 0.5), p95: qq(rc1, 0.95) }, c45: { med: qq(rc45, 0.5), p95: qq(rc45, 0.95) } };
  const legOK = (k, p95) => { const v = legRes[k].res; const ok = v.IS.avgR > 0 && v.OOS.avgR > 0 && legRes[k].c15 > 0 && v.ALL.avgR > p95 && v.OOS.n >= 30; const why = []; if (!(v.IS.avgR > 0)) why.push("樣本內 ≤0"); if (!(v.OOS.avgR > 0)) why.push("樣本外 ≤0"); if (!(legRes[k].c15 > 0)) why.push("成本 ×1.5 轉負"); if (!(v.ALL.avgR > p95)) why.push(`沒贏過隨機 95 分位 ${p95}`); if (v.OOS.n < 30) why.push(`樣本外 ${v.OOS.n} 筆 <30`); return { ok, why }; };
  const okC1 = legOK("C1-S籃", ctl.c1.p95), okC45 = legOK("C45對沖", ctl.c45.p95);
  L.push("", `隨機對照（${RUNS} 次）：C1-S 籃子 隨機選幣（同週同檔數同停損）每週平均R 中位 ${ctl.c1.med}、95 分位 ${ctl.c1.p95} → 主版 ${legRes["C1-S籃"].res.ALL.avgR}R ${okC1.ok || legRes["C1-S籃"].res.ALL.avgR > ctl.c1.p95 ? "贏過" : "沒贏過"}；C45 對沖版 隨機方向（同幣同停損同持有）平均R 中位 ${ctl.c45.med}、95 分位 ${ctl.c45.p95} → 主版 ${legRes["C45對沖"].res.ALL.avgR}R ${legRes["C45對沖"].res.ALL.avgR > ctl.c45.p95 ? "贏過" : "沒贏過"}`);
  L.push(`單腿新基準：C1-S 籃子 ${okC1.ok ? "✅ 三條都過" : "❌ " + okC1.why.join("；")}；C45 對沖版 ${okC45.ok ? "✅ 三條都過" : "❌ " + okC45.why.join("；")}（趨勢三腿照原鐵律、已上線，不在此重判）`, "");
  // 組合
  const RULE = { risk: 0.01, cap: 0.03, ddHalf: 0.10, ddStop: 0.20 };
  const base = [...AM, ...I3, ...EB];
  const panicWeek = d => stateAt(d * D1) === "恐慌";
  const c1np = c1s(PC, { skipWeek: panicWeek }); const C1BNP = tag(c1np.basket, "C1-S籃");
  const COMBOS = [
    ["現行組合（A-M＋日內C＋事件括號）", base, RULE],
    ["C49 主版：現行＋C1-S 籃子＋C45 對沖版", [...base, ...C1B, ...C45], RULE],
    ["　只加 C1-S 籃子", [...base, ...C1B], RULE],
    ["　只加 C45 對沖版", [...base, ...C45], RULE],
    ["　C1-S 改逐檔 1%（受 3% 上限擋）", [...base, ...C1E, ...C45], RULE],
    ["　引擎② 恐慌期停開（事後假設）", [...base, ...C1BNP, ...C45], RULE],
    ["　不設 3% 上限、不設回撤減半", [...base, ...C1B, ...C45], { risk: 0.01, cap: 0, ddHalf: 9, ddStop: 9 }],
    ["　成本 ×1.5（全部腿）", [...AM15, ...I315, ...EB15, ...C1B15, ...C4515], RULE],
    ["　C45 改裸空（不對沖）", [...base, ...C1B, ...C45N], RULE],
  ];
  L.push("### A-2 組合（同時未平倉風險上限 3%、回撤 >10% 減半、>20% 停開）", "", ...HDRA);
  const cres = {}; for (const [nm, tr, rule] of COMBOS) { const v = segA(tr, rule); cres[nm] = v; L.push(rowA(nm, v)); }
  const cur = cres["現行組合（A-M＋日內C＋事件括號）"].ALL, main = cres["C49 主版：現行＋C1-S 籃子＋C45 對沖版"].ALL;
  const mainLegs = ["A-M", "日內C", "事件括號", "C1-S籃", "C45對沖"];
  L.push("", `主版各腿（組合內、受上限影響後）：${Object.entries(main.legs).map(([k, v]) => `${k} ${v.n} 筆／${v.avgR}R／合計 ${v.sumR}R／一年 ${v.perYear}R`).join("；")}`);
  L.push(`各腿月R 相關係數（主版）：${legCorr(main, mainLegs.filter(k => main.legs[k]))}`);
  L.push(`主版按月：${Object.entries(main.byMonth).sort().map(([k, v]) => `${k.slice(2)} ${v > 0 ? "+" : ""}${v.toFixed(2)}`).join("、")}`);
  L.push(`現行按月：${Object.entries(cur.byMonth).sort().map(([k, v]) => `${k.slice(2)} ${v > 0 ? "+" : ""}${v.toFixed(2)}`).join("、")}`);
  // 恐慌停開 vs 隨機停開週
  const np = cres["　引擎② 恐慌期停開（事後假設）"].ALL; const weeksAll = c1.basket.length, weeksPanic = c1.basket.filter(b => b.state === "恐慌").length; const frac = weeksAll ? weeksPanic / weeksAll : 0;
  const rnp = []; for (let s = 0; s < RUNS; s++) { const rr = prng(6900 + s); const rrr = c1s(PC, { skipWeek: () => rr() < frac }); rnp.push(account([...base, ...tag(rrr.basket, "C1-S籃"), ...C45], TC0, TC1, RULE).perYear); }
  const npCtl = { med: qq(rnp, 0.5), p95: qq(rnp, 0.95) };
  L.push("", `引擎② 恐慌期停開：恐慌週 ${weeksPanic}/${weeksAll}（${Math.round(frac * 100)}%）；停開版一年 ${np.perYear}R／回撤 ${np.dd}% vs 主版 ${main.perYear}R／${main.dd}%；隨機停開同比例週 ${RUNS} 次：一年R 中位 ${npCtl.med}、95 分位 ${npCtl.p95} → ${np.perYear > npCtl.p95 ? "恐慌停開贏過隨機停開 95 分位（有資訊，但仍是事後假設，須等實單驗證）" : "沒贏過隨機停開 95 分位（＝砍單本身的效果，不採用）"}`);
  // 第四條：組合層
  const c4 = main.perYear > cur.perYear && main.dd <= 1.2 * cur.dd + 1e-9;
  const c4is = cres["C49 主版：現行＋C1-S 籃子＋C45 對沖版"].IS, c4oos = cres["C49 主版：現行＋C1-S 籃子＋C45 對沖版"].OOS, curIS = cres["現行組合（A-M＋日內C＋事件括號）"].IS, curOOS = cres["現行組合（A-M＋日內C＋事件括號）"].OOS;
  const c4both = c4is.sumR > curIS.sumR && c4oos.sumR > curOOS.sumR && c4is.dd <= 1.2 * curIS.dd + 1e-9 && c4oos.dd <= 1.2 * curOOS.dd + 1e-9;
  const c4c15 = cres["　成本 ×1.5（全部腿）"].ALL;
  OUT.c49 = { legs: legRes, ctl, okC1, okC45, combos: Object.fromEntries(Object.entries(cres).map(([k, v]) => [k, { IS: { ...v.IS, curve: undefined, legMonth: undefined }, OOS: { ...v.OOS, curve: undefined, legMonth: undefined }, ALL: { ...v.ALL, curve: undefined, legMonth: undefined } }])), npCtl, frac, c4, c4both, verdict: null };
  const onlyC1 = cres["　只加 C1-S 籃子"].ALL, onlyC45 = cres["　只加 C45 對沖版"].ALL;
  const c4c1 = onlyC1.perYear > cur.perYear && onlyC1.dd <= 1.2 * cur.dd + 1e-9, c4c45 = onlyC45.perYear > cur.perYear && onlyC45.dd <= 1.2 * cur.dd + 1e-9;
  const v49 = okC1.ok && okC45.ok && c4 && c4both ? "合格" : (okC1.ok && c4c1) || (okC45.ok && c4c45) ? "部分合格" : "不合格";
  OUT.c49.verdict = v49; OUT.c49.c4c1 = c4c1; OUT.c49.c4c45 = c4c45;
  L.push("", `第四條（組合層）：主版一年 ${main.perYear}R vs 現行 ${cur.perYear}R（${main.perYear > cur.perYear ? "增加 ✅" : "沒增加 ❌"}）、回撤 ${main.dd}% vs 現行 ${cur.dd}%×1.2＝${(cur.dd * 1.2).toFixed(1)}%（${main.dd <= 1.2 * cur.dd + 1e-9 ? "✅" : "❌"}）；樣本內 ${c4is.sumR}R vs ${curIS.sumR}R、樣本外 ${c4oos.sumR}R vs ${curOOS.sumR}R（${c4both ? "兩段都贏且回撤都 ≤1.2 倍 ✅" : "不是兩段都贏 ❌"}）；成本 ×1.5 全腿 一年 ${c4c15.perYear}R；只加 C1-S ${onlyC1.perYear}R／${onlyC1.dd}%（${c4c1 ? "✅" : "❌"}）、只加 C45 ${onlyC45.perYear}R／${onlyC45.dd}%（${c4c45 ? "✅" : "❌"}）`);
  L.push(`判定（12/24 新基準）：C1-S 籃子 ${okC1.ok ? "單腿過" : "單腿不過"}＋組合 ${c4c1 ? "過" : "不過"}；C45 對沖版 ${okC45.ok ? "單腿過" : "單腿不過"}＋組合 ${c4c45 ? "過" : "不過"} → **${v49}**。合格的腿才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）；上線後千元帳戶照固定規則評估跟單。注意：現行三腿在判定段多數時間 BTC<EMA50 空手，所以「一年R 增加」門檻很低——要同時看回撤與月R 相關係數；list19 存活者偏差讓 C1-S 偏有利，結果要打折。`);
  L.push(`【審查表】C49 組合（主版）：${main.n < 60 ? "判不了" : v49 === "合格" ? "合格" : v49 === "部分合格" ? "再修" : "淘汰"} — 觸發關卡：${[okC1.ok ? null : "C1-S " + okC1.why.join("／"), okC45.ok ? null : "C45 " + okC45.why.join("／"), c4 ? null : "組合第四條", c4both ? null : "樣本內外沒都贏"].filter(Boolean).join("；") || "無（全過）"}；下一步：見結論`, "");
  console.log("主題 A", v49, elapsed());
}

// ===== 名額①：C48 Smash Day =====
{
  const PRED = {}; for (const cn of coins) { const d = data[cn].d, m = data[cn].m; const mIdx = new Map(); let j = 0; for (let i = 0; i < d.length; i++) { const day = dk(d[i].t); while (j < m.length && dk(m[j].t) < day) j++; mIdx.set(i, j); } PRED[cn] = { d, m, mIdx, liq: LIQ[cn] }; }
  function smash(cns, P, o = {}) {
    const N = P.N ?? 3, tp = P.tp ?? 2, hold = P.hold ?? 5, side = P.side || "雙", slip = o.stopSlip || 0, costMul = o.costMul || 1, rnd = o.rnd || null; const out = [];
    for (const cn of cns) { const Q = PRED[cn]; if (!Q) continue; const d = Q.d, m = Q.m; let pos = null;
      const setup = i => { if (i < N) return 0; let lo = Infinity, hi = -Infinity; for (let j = i - N; j < i; j++) { lo = Math.min(lo, d[j].l); hi = Math.max(hi, d[j].h); } if (d[i].c < lo) return 1; if (d[i].c > hi) return -1; return 0; };
      for (let i = N + 1; i < d.length - 1; i++) {
        const day = dk(d[i].t);
        if (pos) { // 持倉：逐 15m 看停損／停利；日終看時間與反向訊號
          const j0 = Q.mIdx.get(i) ?? m.length, j1 = Q.mIdx.get(i + 1) ?? m.length; let ex = null, tx = null, why = "";
          for (let j = j0; j < j1; j++) { const b = m[j]; if (pos.dir > 0 ? b.l <= pos.st : b.h >= pos.st) { ex = (pos.dir > 0 ? Math.min(b.o, pos.st) * (1 - slip) : Math.max(b.o, pos.st) * (1 + slip)); tx = b.t + M15; why = "停損"; break; } if (pos.dir > 0 ? b.h >= pos.tg : b.l <= pos.tg) { ex = pos.tg; tx = b.t + M15; why = "停利"; break; } }
          if (ex == null) { pos.days++; const f = frAt(cn, day); if (!isNaN(f)) pos.fund += f; else FR_MISS++; const rev = setup(i); if (rev === -pos.dir) { ex = d[i].c; tx = d[i].t + D1; why = "反向訊號"; } else if (pos.days >= hold) { ex = d[i].c; tx = d[i].t + D1; why = `${hold} 日到期`; } }
          if (ex != null) { const legP = pos.dir * (ex - pos.e) / pos.r, legF = -pos.dir * pos.fund / 100 * pos.e / pos.r, costR = pos.cost * costMul * pos.e / pos.r; out.push({ cn, t: pos.t, tx, R: legP + legF - costR, gross: legP + legF, costR, why, dir: pos.dir, state: pos.state }); pos = null; }
          continue;
        }
        let s = setup(i); if (!s) continue; if (side === "多" && s < 0) continue; if (side === "空" && s > 0) continue;
        if (rnd) s = rnd() < 0.5 ? 1 : -1; // 隨機方向對照：同 Smash 日、方向擲硬幣，觸發價改用該方向的 Smash 日高／低
        const trig = s > 0 ? d[i].h : d[i].l, st = s > 0 ? d[i].l : d[i].h; const j0 = Q.mIdx.get(i + 1) ?? m.length, j1 = Q.mIdx.get(i + 2) ?? m.length; let e = null, te = null;
        for (let j = j0; j < j1; j++) { const b = m[j]; if (s > 0 ? b.h >= trig : b.l <= trig) { e = s > 0 ? Math.max(b.o, trig) : Math.min(b.o, trig); te = b.t; break; } }
        if (e == null) continue; const r = Math.abs(e - st); if (!(r > 0) || r / e > 0.15 || r / e < 0.002) continue;
        pos = { dir: s, e, r, st, tg: e + s * tp * r, t: te, days: 0, fund: 0, cost: tierOf(Q.liq.get(day)), state: stateAt(te) };
        // 進場當日剩餘 15m 也要看停損停利
        { const jE = m.findIndex((b, k) => k >= j0 && b.t === te); let ex = null, tx = null, why = ""; for (let j = jE + 1; j < j1; j++) { const b = m[j]; if (pos.dir > 0 ? b.l <= pos.st : b.h >= pos.st) { ex = (pos.dir > 0 ? Math.min(b.o, pos.st) * (1 - slip) : Math.max(b.o, pos.st) * (1 + slip)); tx = b.t + M15; why = "停損"; break; } if (pos.dir > 0 ? b.h >= pos.tg : b.l <= pos.tg) { ex = pos.tg; tx = b.t + M15; why = "停利"; break; } }
          if (ex != null) { const legP = pos.dir * (ex - pos.e) / pos.r, costR = pos.cost * costMul * pos.e / pos.r; out.push({ cn, t: pos.t, tx, R: legP - costR, gross: legP, costR, why, dir: pos.dir, state: pos.state }); pos = null; } else { const f = frAt(cn, day + 1); if (!isNaN(f)) pos.fund += f; pos.days = 1; } }
        i++; // 進場日（i+1）已處理
      }
    }
    return out;
  }
  const seg = tr => ({ IS: account(tr, TC0, TCC, { cap: 0.05, ddHalf: 9, ddStop: 9 }), OOS: account(tr, TCC, TC1, { cap: 0.05, ddHalf: 9, ddStop: 9 }), ALL: account(tr, TC0, TC1, { cap: 0.05, ddHalf: 9, ddStop: 9 }) });
  const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
  const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
  const judge = v => { const why = []; for (const [nm, b, x] of [["樣本內", BASE_A.IS, v.IS], ["樣本外", BASE_A.OOS, v.OOS]]) { if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍`); } return { pass: okSeg(BASE_A.IS, v.IS) && okSeg(BASE_A.OOS, v.OOS), why }; };
  const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R）|`;
  const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
  const DEFN = "定義（queue 原文 12/23，會前寫死；3 個參數 N=3、停利 2R、時間 5 日）：UTC 日K 收盤 < 前 3 日最低＝做多設定（收盤 > 前 3 日最高＝做空設定）；隔一個 UTC 日第一根 15 分K 最高 ≥ Smash 日高（多）／最低 ≤ Smash 日低（空）→ max(觸發價, 該根開盤) 進，當日沒觸發作廢；停損＝Smash 日最低／最高（距離 >15% 跳過）；出場＝+2R、滿 5 根日K 收盤、或反向 Smash 訊號當日收盤平，先到先出；同幣同時 1 筆；費率日檔計入；成本分級。幣池六大幣；另列 list19 40 幣。鄰近 6 組：N=5／8、停利 1.5R／3R、時間 3／10 日。另列：只多／只空、成本 ×1.5／×2、停損滑價 +0.3%。對照：同 Smash 日隨機方向同停損停利 200 次 95 分位。";
  L.push("## 名額①：C48 Smash Day 失敗突破反轉（六大幣、雙向；原本＝波段A run51 常數；另照 12/24 新基準報）", "", DEFN, "");
  const six = SIX.filter(cn => data[cn]); const P = { N: 3, tp: 2, hold: 5, side: "雙" };
  const raw = smash(six, P), v = seg(raw), j = judge(v);
  const byDir = dir => { const x = raw.filter(z => z.dir === dir); return x.length ? `${x.length} 筆 ${mean(x.map(z => z.R))}R（勝率 ${Math.round(x.filter(z => z.R > 0).length / x.length * 100)}%）` : "0 筆"; };
  const byW = {}; raw.forEach(z => { const w = byW[z.why] ||= { n: 0, s: 0 }; w.n++; w.s += z.R; });
  const byState = {}; raw.forEach(z => { const w = byState[z.state] ||= { n: 0, s: 0 }; w.n++; w.s += z.R; });
  const be = (() => { const g = raw.reduce((a, x) => a + x.gross, 0), c = raw.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; })();
  L.push("### 基準", "", `全期 ${v.ALL.n} 筆（原始 ${raw.length} 筆、組合上限 5 檔）、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；只多 ${byDir(1)}、只空 ${byDir(-1)}；出場桶：${Object.entries(byW).map(([k, w]) => `${k} ${w.n} 筆（${(w.s / w.n).toFixed(3)}R）`).join("、")}；分狀態：${Object.entries(byState).map(([k, w]) => `${k} ${w.n} 筆／${(w.s / w.n).toFixed(3)}R`).join("；")}`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("基準 N=3／2R／5 日 雙向" + (j.pass ? " ✅" : " ❌"), v));
  const o = { res: v, judge: j, be, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  const NEIGH = [["N=5", { N: 5 }], ["N=8", { N: 8 }], ["停利 1.5R", { tp: 1.5 }], ["停利 3R", { tp: 3 }], ["時間 3 日", { hold: 3 }], ["時間 10 日", { hold: 10 }]];
  for (const [nm, q] of NEIGH) { const rr = smash(six, { ...P, ...q }), vv = seg(rr), nj = judge(vv); o.neigh[nm] = { res: vv, judge: nj }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}`, vv)); }
  const EXTRA = [["只做多", { P: { ...P, side: "多" } }], ["只做空", { P: { ...P, side: "空" } }], ["list19 40 幣", { cns: coins }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = smash(q.cns || six, q.P || P, q.o || {}), vv = seg(rr), nj = judge(vv); o.extra[nm] = { res: vv, judge: nj }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}`, vv)); }
  const rc = []; for (let s = 0; s < RUNS; s++) rc.push(seg(smash(six, P, { rnd: prng(6800 + s) })).ALL.avgR); const ctl = { med: qq(rc, 0.5), p95: qq(rc, 0.95) }; const beatRandom = v.ALL.avgR > ctl.p95;
  const months = Object.entries(v.ALL.byMonth).sort(); const posM = months.filter(([, x]) => x > 0).length;
  const c15 = o.extra["成本 ×1.5"].res.ALL.avgR;
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.ctl = ctl; o.beatRandom = beatRandom; o.tried = nAll + 1; o.passed = npAll; o.month = { months: months.length, pos: posM };
  const newStd = v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0 && c15 > 0 && beatRandom; o.newStd = newStd;
  L.push("", `基準 按月合計R：${months.map(([k, x]) => `${k.slice(2)} ${x > 0 ? "+" : ""}${x.toFixed(2)}`).join("、")}；時間穩定：${months.length} 個月中 ${posM} 個月為正`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length}/${nn}；損益兩平 ${be}；成本 ×1.5 ${c15}R、×2 ${o.extra["成本 ×2"].res.ALL.avgR}R；費率缺檔累計 ${FR_MISS} 日`);
  L.push(`對照組（審查表 B.8）：同 Smash 日隨機方向 ${RUNS} 次：平均R 中位 ${ctl.med}、95 分位 ${ctl.p95} → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（失敗突破方向有資訊）" : "沒贏過 95 分位 ❌（方向沒資訊）"}`);
  const verdict = j.pass && o.overfit.ok && beatRandom ? "合格" : (v.OOS.n < 30 || v.IS.n < 30) ? "判不了" : "不合格";
  L.push(`判定：鐵律（對波段A）${j.pass ? "合格" : "不合格" + (j.why.length ? "；原因：" + j.why.join("；") : "")}；12/24 新基準（樣本內外 >0、×1.5 正、贏隨機 95 分位、樣本外 ≥30）${newStd ? "✅ 過" : "❌ 不過"}；鄰近 ${np}/${nn} → **${verdict}**${verdict !== "合格" && newStd ? "（新基準過：可當『不看方向』腿候選進組合層再測第四條，但不直接上線）" : ""}`);
  const gates = []; if (v.OOS.n < 30) gates.push(`樣本外 ${v.OOS.n} 筆 <30`); if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) gates.push("樣本內或樣本外平均R ≤0"); if (c15 <= 0) gates.push("成本 ×1.5 轉負"); if (be != null && be < 1.5) gates.push(`損益兩平 ${be} <1.5`); if (!beatRandom) gates.push("沒贏過隨機方向 95 分位"); if (v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR) gates.push("樣本外衰退"); if (posM * 2 < months.length) gates.push(`正月 ${posM}/${months.length} 不到一半`); if (np * 2 < nn) gates.push(`鄰近 ${np}/${nn} 尖峰`);
  L.push(`【審查表】C48 Smash Day（N=3／2R／5 日）：${v.OOS.n < 30 ? "判不了" : gates.length ? (gates.some(g => /≤0|轉負|損益兩平|隨機|尖峰/.test(g)) ? "淘汰" : "再修") : "合格"} — 觸發關卡：${gates.join("；") || "無（全過）"}；原文無加密、無樣本外、回看天數有挑選已列明`, "");
  OUT.c48 = { ...o, verdict, gates }; console.log("名額① C48", v.ALL.n, verdict, elapsed());
}
const c49 = OUT.c49, c48 = OUT.c48;
L.push(`結論：主題 A C49 組合 ${c49.verdict}（主版一年 ${c49.combos["C49 主版：現行＋C1-S 籃子＋C45 對沖版"].ALL.perYear}R／回撤 ${c49.combos["C49 主版：現行＋C1-S 籃子＋C45 對沖版"].ALL.dd}% vs 現行 ${c49.combos["現行組合（A-M＋日內C＋事件括號）"].ALL.perYear}R／${c49.combos["現行組合（A-M＋日內C＋事件括號）"].ALL.dd}%；C1-S 籃子 ${c49.okC1.ok ? "單腿過" : "單腿不過"}／組合 ${c49.c4c1 ? "過" : "不過"}；C45 對沖版 ${c49.okC45.ok ? "單腿過" : "單腿不過"}／組合 ${c49.c4c45 ? "過" : "不過"}）。名額① C48 Smash Day ${c48.verdict}（${c48.res.ALL.n} 筆 ${c48.res.ALL.win}%／${c48.res.ALL.avgR}R／回撤 ${c48.res.ALL.dd}%／一年 ${c48.res.ALL.perYear}R；樣本內 ${c48.res.IS.n} 筆 ${c48.res.IS.avgR}R、樣本外 ${c48.res.OOS.n} 筆 ${c48.res.OOS.avgR}R；新基準 ${c48.newStd ? "過" : "不過"}；鄰近 ${c48.overfit.pass}/${c48.overfit.n}；共試 ${c48.tried} 組）。費率缺檔 ${FR_MISS} 日、C45 整筆無費率 ${C45_FMISS} 筆。合格才上線；全部虛擬單、不是投資建議。`);
await fs.writeFile("lab/report65.md", L.join("\n"));
await fs.writeFile("lab/results65.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
