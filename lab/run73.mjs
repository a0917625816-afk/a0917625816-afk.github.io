// 策略實驗室 第七十三輪（12/26 會議決議）
// 背景：12/26 董事長另一個工作階段（插針獵人／v2 線）用 lab.yml 跑了 run67～run72（Yahoo 1h K 730 天、成本一律 0.25% 來回、不計資金費率、每筆 2% 複利），
//   其中 run72「主流幣 突破 55 根＋順 EMA200（可空）＋止損 5%＋TP 1／2／3R 三段」判合格（192 筆 +0.156R、鄰近 8/8）、
//   run71 甲「小幣 突破 55 根＋順 EMA200＋比特幣同向（可空）」判合格（537 筆 +0.096R、鄰近 7/8）。
//   這兩條跟我們現行波段A 是同一家族（4h 55 根突破＋EMA200），差在：可做空、固定 5% 價格停損（不是 2ATR）、三段停利（不是跌破 27 根低）、沒有 BTC>EMA50 與 20 日漲幅前 10 濾網。
//   而 11/06 第十四輪「做空版波段（追空最弱幣跌破新低）」A、B 版全部不合格已結案——兩邊結論衝突，必須用我們自己的資料與成本模型重驗，才能決定要不要收錄。
// 名額①：主流幣 BTC／ETH／SOL 4h（run72 定義照抄、會前寫死）：4h 收盤 > 前 55 根最高 → 下一根 4h 開盤做多；4h 收盤 < 前 55 根最低 → 做空；順勢濾網＝收盤在 4h EMA200 之上才多、之下才空；
//   停損＝進場價 ×5%（＝1R）；TP1＝1R 平 1/3 並把停損移到進場價、TP2＝2R 平 1/3、TP3＝3R 全平；最長持有 45 天；同一幣同時最多 1 筆、全組最多 5 筆；每筆風險 1%。
//   鄰近 8 組（會前寫死）：突破 45／65 根、停損 4%／6%（＝±20%）、EMA 150／250、TP ×0.8／×1.2。另列：只 BTC、只多、只空、不看 EMA200、成本 ×1.5／×2、隨機方向對照（同訊號翻硬幣決定方向 50 次、取平均R 95 分位）。
// 名額②：小幣 list19 去掉 BTC（39 幣）4h（run71 甲定義照抄）：同①，再加「比特幣同向」＝BTC 4h 收盤在 BTC 4h EMA200 之上才多、之下才空。鄰近 8 組同①；另列：不看比特幣、只多、只空、成本 ×1.5／×2、隨機方向對照。
// 兩題差異交代（跟 run71／72 不同之處，報告列明）：資料＝Binance 永續 4h 月檔（list19，32 個月）不是 Yahoo 1h 730 天；進場＝下一根 4h 開盤（run72 是下一根 1h 開盤）；成本＝分級成本（依前一日 30 日均成交額）＋逐筆資金費率（fo-daily 日檔，缺以 0 計並報缺檔日數）；每筆 1% 不複利；同根同時碰停損與停利算停損（同 run72）。
// 偏誤交代（審查表 B）：B1 只用已收盤 4h K、下一根開盤進場；B2 幣池固定 list19（2026-11-10 成交額前 40，含當時存在但後來弱勢的幣；早期未上市的幣自然缺資料）；B3 清單日期如上；B4 分級成本＋費率＋停損成交以停損價或開盤較差者；B5 小幣 <1 億U 成本 0.70%；B6 共試組數寫在報告；B7 樣本內 65%／樣本外 35%、參數照 run71／72 原文、不在樣本內最佳化；B8 隨機方向對照＋波段A 原本基準；B9 分狀態／分多空／按半年／按月。
// 參數數量：55、200、5%、[1,2,3]、45 天（+ 小幣的 BTC 同向）＝5～6 個（審查表 A 第 9 關 <7）。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝鄰近大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。「原本」＝波段A（run51 常數）。12/13 董事長指示：先比「一年預估 R」、再回撤、最後勝率。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 32), RUNS = process.env.MOCK ? 10 : 50;
const H4 = 144e5, D1 = 864e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;

async function fetchZipCsv(url, tmp) {
  const r = await fetch(url);
  if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status);
  await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer()));
  const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString();
  await fs.unlink(tmp).catch(() => {});
  return s;
}
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 8 || isNaN(+x[0])) continue; out.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], q: +x[7] }); } return out; };
function ymList(months) { const now = new Date(), out = []; for (let k = months; k >= 1; k--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); return out; }
async function pool(items, fn, conc = 4) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: conc }, w)); }
const BV = "https://data.binance.vision/data/futures/um/monthly/klines";
async function binanceK(sym, iv, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k73-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, 4); return { k: parts.flatMap(p => p || []), miss }; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, n, dt = H4) { const r = prng(seed); const out = []; let p = 1 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; let drift = 0; for (let i = 0; i < n; i++) { if (i % 300 === 0) drift = (r() - 0.5) * 0.004; const o = p; const ch = (r() - 0.5) * 0.03 + drift; const c = o * (1 + ch); const q = 1.5e9 / 6 * (0.4 + r() * 1.2); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + r() * 0.01), l: Math.min(o, c) * (1 - r() * 0.01), c, v: q / o, q }); p = c; } return out; }
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q; } } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };

// ===== 資料：list19 4h 月檔 =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP", "DOGE", "LINK"].slice(0, N_COINS) : CL.list19.slice(0, N_COINS);
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = ((FO.coins[cn] || {}).fr || {})[d]; return v == null ? NaN : v; }; // 單位：%／日（三次結算合計）
if (process.env.MOCK) for (const cn of LIST19) { FO.coins[cn] = { fr: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)); for (let d = dk(Date.now()) - 1200; d < dk(Date.now()); d++) FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); }
const data = {};
const yms = ymList(MONTHS);
await pool(LIST19, async cn => {
  try {
    let k, miss = 0;
    if (process.env.MOCK) k = mock(cn.charCodeAt(0) * 7 + cn.length, MONTHS * 30 * 6);
    else { const r = await binanceK(cn + "USDT", "4h", yms); k = r.k; miss = r.miss; }
    k.sort((a, b) => a.t - b.t); const seen = new Set(); k = k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; });
    if (k.length < 400) { console.log("4h 太短", cn, k.length); return; }
    data[cn] = { h: k, d: agg(k, D1), miss };
  } catch (e) { console.log("失敗", cn, e.message); }
}, 3);
const coins = LIST19.filter(c => data[c]);
console.log("幣種", coins.length, coins.map(c => `${c}${data[c].miss ? "(缺" + data[c].miss + ")" : ""}`).join(" "), elapsed());
if (!data.BTC) throw new Error("沒有 BTC");

// ===== 指標、成本、狀態 =====
const pre = {};
for (const cn of coins) { const h = data[cn].h, cl = h.map(x => x.c); pre[cn] = { h, e: { 150: ema(cl, 150), 200: ema(cl, 200), 250: ema(cl, 250) }, a: atr(h, 14) }; }
const LIQ = {}; for (const cn of coins) { const d = data[cn].d, m = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) m.set(dk(d[i].t), s / 30); } LIQ[cn] = m; }
function tieredCost(cn, t) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; }
const bD = data.BTC.d, bC = bD.map(x => x.c), bE50 = ema(bC, 50), bA = atr(bD, 14);
const btcUp50 = new Map(); bD.forEach((b, i) => btcUp50.set(dk(b.t), b.c > bE50[i]));
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE50[i] * 1.03) s = "趨勢上"; else if (b.c < bE50[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const upAt = t => { const u = btcUp50.get(dk(t) - 1); return u == null ? "未知" : u ? "BTC>EMA50" : "BTC<EMA50"; };
// BTC 4h 方向（run71 甲「比特幣同向」）：用 BTC 4h 收盤 vs BTC 4h EMA200，查表以 4h 時間
const btcDir = new Map(); { const P = pre.BTC; P.h.forEach((b, i) => btcDir.set(b.t, isNaN(P.e[200][i]) ? null : b.c > P.e[200][i])); }
let frMiss = 0, frHit = 0;
function fundingR(cn, dir, tIn, tOut, r, e) { let s = 0; for (let d = dk(tIn); d < dk(tOut); d++) { const f = frAt(cn, d); if (isNaN(f)) { frMiss++; continue; } frHit++; s += f / 100; } return dir * s * e / r; } // 多單付正費率：R 為負

// ===== 引擎（run72 brk 規則）=====
function brk(cn, Q, o = {}) {
  const N = Q.brk, EMA = Q.trend, SP = Q.stopPct, TPM = Q.tpm, HOLD = 45 * D1, rnd = o.rnd;
  const P = pre[cn], c = P.h, e200 = P.e[EMA], out = []; let pos = null;
  for (let i = 250; i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      const d = pos.dir; let ex = null, why = "";
      if (d > 0 ? b.l <= pos.st : b.h >= pos.st) { ex = d > 0 ? Math.min(b.o, pos.st) : Math.max(b.o, pos.st); why = pos.hit ? "保本停損" : "停損"; }
      else {
        while (pos.hit < 3 && (d > 0 ? b.h >= pos.tp[pos.hit] : b.l <= pos.tp[pos.hit])) { const x = pos.tp[pos.hit]; if (pos.hit < 2) { pos.real += d * (x - pos.e) / pos.r / 3; pos.left -= 1 / 3; pos.hit++; if (pos.hit === 1) pos.st = pos.e; } else { pos.hit = 3; ex = x; why = "TP3"; break; } }
        if (ex == null && b.t + H4 - pos.t >= HOLD) { ex = b.c; why = "時間到"; }
      }
      if (ex != null) { const gross = pos.real + pos.left * pos.dir * (ex - pos.e) / pos.r; const costR = pos.cost * pos.e / pos.r; const fr = fundingR(cn, pos.dir, pos.t, b.t + H4, pos.r, pos.e); out.push({ cn, t: pos.t, tx: b.t + H4, side: d > 0 ? "多" : "空", gross: gross - fr, costR, R: gross - fr - costR, fr, state: pos.state, up: pos.up, why }); pos = null; }
      continue;
    }
    let hi = -Infinity, lo = Infinity; for (let j = i - N; j < i; j++) { hi = Math.max(hi, c[j].h); lo = Math.min(lo, c[j].l); }
    let side = b.c > hi ? 1 : b.c < lo ? -1 : 0; if (!side) continue;
    if (isNaN(e200[i])) continue;
    if (!Q.noTrend) { const up = b.c > e200[i]; if ((side > 0) !== up) continue; }
    if (Q.btcSame) { const u = btcDir.get(b.t); if (u == null || (side > 0) !== u) continue; }
    if (rnd && rnd() < 0.5) side = -side;
    if (Q.sideOnly && side !== Q.sideOnly) continue;
    const t = c[i + 1].t, e = c[i + 1].o, r = e * SP; if (!(e > 0)) continue;
    const st = e - side * r;
    pos = { e, r, dir: side, st, t, tp: TPM.map(m => e + side * m * r), hit: 0, left: 1, real: 0, cost: tieredCost(cn, t), state: stateAt(t), up: upAt(t) };
    // 成交當根就碰停損（同 run72）
    const nb = c[i + 1]; if (side > 0 ? nb.l <= st : nb.h >= st) { const costR = pos.cost * e / r; out.push({ cn, t, tx: nb.t + H4, side: side > 0 ? "多" : "空", gross: -1, costR, R: -1 - costR, fr: 0, state: pos.state, up: pos.up, why: "停損" }); pos = null; i++; }
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byCoin = {}, byMonth = {}, byHalf = {}, byUp = {}, bySide = {}; const kept = [];
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); kept.push(x); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byCoin, x.cn, x.R); acc(bySide, x.side, x.R); const iso = new Date(x.t).toISOString(); acc(byMonth, iso.slice(0, 7), x.R); acc(byHalf, iso.slice(0, 4) + (+iso.slice(5, 7) <= 6 ? "上" : "下"), x.R); if (x.up) acc(byUp, x.up, x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byCoin: fin(byCoin), byMonth: fin(byMonth), byHalf: fin(byHalf), byUp: fin(byUp), bySide: fin(bySide), kept };
}
const t0 = Math.min(...coins.map(cn => data[cn].h[0].t)) + 45 * D1, t1 = Math.max(...coins.map(cn => data[cn].h.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const seg = tr => ({ IS: portfolio(tr, t0, cut), OOS: portfolio(tr, cut, Infinity, 5, t1), ALL: portfolio(tr, t0, Infinity, 5, t1) });
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const bothPos = v => v.IS.n >= 30 && v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0;
const fmtM = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const fmtMs = m => Object.entries(m).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const topC = m => Object.entries(m).sort((a, b) => b[1].n - a[1].n).slice(0, 10).map(([k, v]) => `${k} ${v.n} 筆／${v.avgR}R`).join("；") || "無";
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: null }; const pos = ms.filter(([, v]) => v.sumR > 0).length; const tot = ms.reduce((a, [, v]) => a + v.sumR, 0); const top2 = ms.map(([, v]) => v.sumR).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R、報酬 ${r.ALL.ret}%）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近兩段皆正 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}

const OUT = { created: new Date().toISOString(), coins: coins.length, period: [fmtD(t0), fmtD(cut), fmtD(t1)], exps: {} };
const L = ["# 策略實驗室 第七十三輪：主流幣／小幣「55 根突破順勢可空＋5% 停損＋三段停利」用我們的資料重驗（run71 甲、run72 定義照抄）", "",
  `產生時間：${OUT.created}；幣池 list19 ${coins.length} 幣、Binance 永續 4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}）；成本分級（依前一日 30 日均成交額：≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋逐筆資金費率（fo-daily 日檔，缺以 0 計）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "為什麼測：12/26 董事長另一條工作線（插針獵人 v2）用 Yahoo 1h K 730 天、成本一律 0.25%、不計費率跑出 run72（主流幣）與 run71 甲（小幣）合格；而我們 11/06 第十四輪「做空版波段」全部不合格。同家族兩種結論，用我們的資料、成本模型與鐵律重驗一次，決定要不要收錄為新部門。", "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；鄰近（突破 45／65、停損 4%／6%、EMA 150／250、TP ×0.8／×1.2）大部分兩段都正且過半仍合格；損益兩平成本倍數 <1.5 淘汰；樣本外 <30 筆判不了。「原本」＝波段A（run51 常數：樣本內 20.8%／0.162R／20.2%、樣本外 25.6%／0.729R／16.4%、一年約 35R）。12/13 董事長指示：排名先比一年預估 R、再回撤、最後勝率。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤 4h K、下一根 4h 開盤進場（run72 是下一根 1h 開盤，差一點）；B2／B3 幣池固定 list19（2026-11-10 成交額前 40；早期未上市的幣缺資料＝自然少筆）；B4 分級成本＋逐筆費率、停損以停損價或開盤較差者、同根停損與停利同碰算停損；B5 <1 億U 0.70%；B6 共試組數見各題統計行；B7 65／35、參數照原文不在樣本內調；B8 隨機方向對照（同訊號翻硬幣 " + RUNS + " 次取平均R 95 分位）＋波段A 原本基準；B9 分狀態／分多空／按半年／按月。", ""];

const MAIN = { brk: 55, trend: 200, stopPct: 0.05, tpm: [1, 2, 3] };
const NEI = [["突破 45 根", { brk: 45 }], ["突破 65 根", { brk: 65 }], ["停損 4%", { stopPct: 0.04 }], ["停損 6%", { stopPct: 0.06 }], ["EMA 150", { trend: 150 }], ["EMA 250", { trend: 250 }], ["TP ×0.8（0.8／1.6／2.4R）", { tpm: [0.8, 1.6, 2.4] }], ["TP ×1.2（1.2／2.4／3.6R）", { tpm: [1.2, 2.4, 3.6] }]];

function runExp(key, title, U, baseQ, extras) {
  const raw = Q => (Q.only ? U.filter(c => Q.only.includes(c)) : U).flatMap(cn => brk(cn, { ...MAIN, ...baseQ, ...Q }));
  const main = raw({}), v = seg(main), j = judge(BASE_A, v);
  const v15 = seg(costMul(main, 1.5)), v2 = seg(costMul(main, 2)), be = breakEven(v.ALL.kept), mo = monthly(v.ALL);
  const rows = [rowT(`**主版**（${title}）`, v)];
  let np = 0, nq = 0; for (const [nm, q] of NEI) { const vv = seg(raw(q)); const jj = judge(BASE_A, vv); if (bothPos(vv)) np++; if (jj.pass) nq++; rows.push(rowT(`　鄰近：${nm}${bothPos(vv) ? " ✓兩段正" : ""}${jj.pass ? " ✓鐵律" : ""}`, vv)); }
  for (const [nm, q] of extras) { const vv = seg(raw(q)); rows.push(rowT(`　另列：${nm}`, vv)); OUT.exps[key + ":" + nm] = { n: vv.ALL.n, avgR: vv.ALL.avgR, dd: vv.ALL.dd, perYear: vv.ALL.perYear, IS: vv.IS.avgR, OOS: vv.OOS.avgR }; }
  rows.push(rowT("　成本 ×1.5", v15), rowT("　成本 ×2", v2));
  // 隨機方向對照
  const rs = []; for (let k = 0; k < RUNS; k++) { const rnd = prng(1000 + k * 7 + key.length); const tr = U.flatMap(cn => brk(cn, { ...MAIN, ...baseQ }, { rnd })); rs.push(seg(tr).ALL); }
  const r95 = qq(rs.map(x => x.avgR), 0.95), rMed = qq(rs.map(x => x.avgR), 0.5), rPy95 = qq(rs.map(x => x.perYear), 0.95);
  const beatRnd = v.ALL.avgR > r95 && v.ALL.perYear > rPy95;
  const A = auditA(v, v15, be, np, NEI.length, mo, j, beatRnd ? [] : [`沒贏過隨機方向 95 分位（主版 ${v.ALL.avgR}R／一年 ${v.ALL.perYear}R vs 隨機 ${r95}R／${rPy95}R）`]);
  L.push(`## ${title}`, "", ...HDR, ...rows, "",
    `多空：${fmtM(v.ALL.bySide)}`, `分狀態：${fmtM(v.ALL.byState)}`, `BTC 日線上下：${fmtM(v.ALL.byUp)}`, `出場桶：${fmtM(v.ALL.byWhy)}`, `各幣（前 10）：${topC(v.ALL.byCoin)}`, `按半年：${fmtMs(v.ALL.byHalf)}`,
    `按月：${mo.text}（正月 ${mo.pos}/${mo.months}；最大兩個月佔總 R ${mo.top2 ?? "—"}）`,
    `損益兩平成本倍數：${be ?? "—"}；平均費率 R：${mean(v.ALL.kept.map(x => x.fr)) ?? 0}；隨機方向對照 ${RUNS} 次：平均R 中位 ${rMed}、95 分位 ${r95}（一年 R 95 分位 ${rPy95}）→ ${beatRnd ? "主版贏過" : "主版沒贏過"}`,
    `鄰近 ${NEI.length} 組：兩段都正 ${np}/${NEI.length}、鐵律合格 ${nq}/${NEI.length}。共試 ${1 + NEI.length + extras.length + 2} 組（另加隨機 ${RUNS} 次）。`, "",
    `鐵律判定（對波段A 原本）：${J(j)}`, "", `**【審查表】${title}：${A.res}**${A.gates.length ? " — 觸發關卡：" + A.gates.join("；") : " — 全關通過"}`, "");
  OUT.exps[key] = { n: v.ALL.n, win: v.ALL.win, avgR: v.ALL.avgR, sumR: v.ALL.sumR, perYear: v.ALL.perYear, dd: v.ALL.dd, IS: v.IS, OOS: v.OOS, be, nei: { bothPos: np, pass: nq, total: NEI.length }, cost15: v15.ALL.avgR, cost2: v2.ALL.avgR, rnd95: r95, audit: A, law: j, monthly: mo };
  console.log(key, "done", v.ALL.n, v.ALL.avgR, A.res, elapsed());
  return { v, A, j };
}

// 名額①：主流幣
const MAJ = ["BTC", "ETH", "SOL"].filter(c => data[c]);
const E1 = runExp("major", "名額①：主流幣 BTC／ETH／SOL 55 根突破＋順 4h EMA200（可空）＋5% 停損＋TP 1／2／3R", MAJ, {}, [["只 BTC", { only: ["BTC"] }], ["只做多", { sideOnly: 1 }], ["只做空", { sideOnly: -1 }], ["不看 EMA200", { noTrend: true }]]);
// 名額②：小幣（list19 去 BTC）＋比特幣同向
const ALT = coins.filter(c => c !== "BTC");
const E2 = runExp("alt", `名額②：小幣 ${ALT.length} 幣 55 根突破＋順 4h EMA200＋比特幣同向（可空）＋5% 停損＋TP 1／2／3R`, ALT, { btcSame: true }, [["不看比特幣", { btcSame: false }], ["只做多", { sideOnly: 1 }], ["只做空", { sideOnly: -1 }], ["不看 EMA200", { noTrend: true }]]);

// 對照：現行波段A 同期（參考，用 run51 常數即可，不重算）
L.push("## 跟 run71／72 的差異與結論", "",
  `run72 主流幣（Yahoo 1h、0.25%、2 年）：192 筆 57%／+0.156R、回撤 24.2%、鄰近 8/8。本輪同規則我們資料：${E1.v.ALL.n} 筆 ${E1.v.ALL.win}%／${E1.v.ALL.avgR}R、回撤 ${E1.v.ALL.dd}%、一年 ${E1.v.ALL.perYear}R、鄰近兩段正 ${OUT.exps.major.nei.bothPos}/8 → 審查表 ${E1.A.res}。`,
  `run71 甲小幣（21 幣）：537 筆 54%／+0.096R、回撤 42.8%、鄰近 7/8。本輪同規則 list19 ${ALT.length} 幣：${E2.v.ALL.n} 筆 ${E2.v.ALL.win}%／${E2.v.ALL.avgR}R、回撤 ${E2.v.ALL.dd}%、一年 ${E2.v.ALL.perYear}R、鄰近兩段正 ${OUT.exps.alt.nei.bothPos}/8 → 審查表 ${E2.A.res}。`,
  `波段A 原本（run51）：一年約 35R、回撤 23.2%、22.5%。上線規則：鐵律＋審查表都過才以「新增一組虛擬單並列」上線；判不了＝等樣本；再修＝回佇列；淘汰＝結案。`,
  `費率：有檔 ${frHit} 日、缺檔 ${frMiss} 日（以 0 計）。`, "",
  "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report73.md", L.join("\n"));
await fs.writeFile("lab/results73.json", JSON.stringify(OUT, (k, v) => k === "kept" ? undefined : v, 1));
console.log("完成", elapsed());
