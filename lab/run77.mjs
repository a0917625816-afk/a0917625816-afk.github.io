// 策略實驗室 第七十七輪（12/28 會議決議）：不開新名額，只做審查表補測＋統計欄
// 補測①（審查表 A 第 8 關「參數高原」，run51 以來一直沒補）：波段A／波段B 的停損與出場參數 ±25～50% 高原
//   波段A（原規則不動）：4h 收盤突破前 55 根最高＋4h EMA200 之上＋BTC 日線 >EMA50＋20 日漲幅前 10 名；停損 2×ATR14(4h)；收盤跌破前 27 根最低出場。
//   波段B＝同進場，1R 先平 1/3、剩下停損移到成本（+0.05R）。
//   高原網格（會前寫死）：停損 ×0.5／0.75／1／1.25／1.5（＝1.0／1.5／2.0／2.5／3.0 ATR）× 出場 27 根 ×0.5／0.75／1／1.25／1.5（＝14／20／27／34／41 根）＝25 格；另列 突破根數 44／66（±20%）、波段B 停利 0.75／0.8／1.2／1.25R、先平 1/4／1/2。
//   判準：主版兩段都正；25 格裡「樣本內與樣本外平均R 都 >0」的格數 ≥ 13（過半）＝高原；<13 ＝尖峰（審查表第 8 關 淘汰級警告）；另看鄰近 8 格（±25%）過鐵律的格數。成本 ×1.5／×2、按月、按狀態都列。
//   資料：list19 40 幣 4h 月檔 30 個月（直接抓 4h，日線由 4h 合成；與 run51 的 15m 合成 4h 等價，但 12 月多了 2 週資料，所以常數會跟 run51 略有不同，報告同時列出 run51 常數）。
// 統計欄（12/27 run74 事後登記，不佔名額）：壓力簇反彈空 紐約腿 × 訊號來源（sr1h 碰 ≥5／sr4h／fib）× 市場狀態（趨勢下／恐慌／盤整／趨勢上）分桶；查 run74 樣本外 76 筆 +0.214R 是哪一桶。
//   若全在單一狀態＝行情段，不開題；若「趨勢下 × sr1h」桶樣本內外各 ≥30 且都 >0，才登記為下一輪候選。引擎、參數照 run74 名額①主版原封不動（M1：簇區 0.3、停損 1.0×atr、R:R 1.5、24 根、碰 ≥5、只紐約盤 13–21 UTC）。
// 偏誤交代（審查表 B）：B1 只用已收盤 K、下一根開盤進場；B2／B3 幣池固定 list19（存活者偏差，註明）；B4 分級成本（依前一日 30 日均成交額）、停損以停損價或開盤較差者；B6 補測①共 25＋2＋6＝33 格、全部列出、不挑；B7 65／35；B8 本輪不是新規則、對照＝主版自身；B9 分狀態／按月。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格。本輪只補關卡、不改機器人參數；就算某格比主版好，也只登記、不換（換參數＝新規則，要另開名額）。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr, prep, levels, fibAt, tIdx } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 30), MONTHS1H = process.env.MOCK ? 14 : 32;
const H1 = 36e5, H4 = 144e5, D1 = 864e5;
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
async function binanceK(sym, iv, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k77-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, 4); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, n, dt) { const r = prng(seed); const out = []; let p = 100 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; let drift = 0; const sg = 0.012 * Math.sqrt(dt / H1); for (let i = 0; i < n; i++) { if (i % 200 === 0) drift = (r() - 0.45) * 0.004 * Math.sqrt(dt / H1); const o = p; const c = o * (1 + (r() - 0.5) * sg + drift); const q = 3e9 / (D1 / dt) * (0.4 + r() * 1.2) * (seed % 5 + 1) / 3; out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + r() * sg * 0.3), l: Math.min(o, c) * (1 - r() * sg * 0.3), c, v: q / o, q }); p = c; } return out; }
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q; } } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];

// ===== 補測① 資料：list19 4h =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const data = {}, yms = ymList(MONTHS);
await pool(LIST19.slice(0, N_COINS), async cn => {
  try {
    let h, miss = 0;
    if (process.env.MOCK) h = mock(cn.charCodeAt(0) * 7 + cn.length, MONTHS * 30 * 6, H4);
    else { const r = await binanceK(cn + "USDT", "4h", yms); h = r.k; miss = r.miss; }
    if (h.length < MONTHS * 30 * 6 * 0.9) { console.log("4h 太短", cn, h.length); return; }
    data[cn] = { h, d: agg(h, D1), miss };
  } catch (e) { console.log("失敗", cn, e.message); }
}, 6);
const coins = LIST19.filter(c => data[c]); console.log("幣種", coins.length, elapsed());
if (!data.BTC) throw new Error("沒有 BTC");

// 濾網（同現行機器人；同 run51）
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const dc = {}; coins.forEach(cn => { const m = new Map(); data[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; });
const rkCache = new Map();
function top(day) { if (rkCache.has(day)) return rkCache.get(day); const sc = []; for (const cn of coins) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(day, s); return s; }
const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && top(dk(t) - 1).has(cn);
const bA = atr(bD, 14);
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const pre = {};
for (const cn of coins) { const c = data[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
const LIQ = {}; for (const cn of coins) { const d = data[cn].d, m = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) m.set(dk(d[i].t), s / 30); } LIQ[cn] = m; }
function tieredCost(cn, t) { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; }

// ===== 波段引擎（run51 trades() 同版，參數化 N／M／stopK／tp／f／be）=====
function swing(cn, Q) {
  const { N, M, stopK, tp, f, be } = Q, P = pre[cn], c = P.c, a = P.a, out = [];
  let pos = null;
  for (let i = Math.max(N, 210); i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.l <= pos.st) { ex = Math.min(b.o, pos.st); why = "停損"; }
      else {
        if (tp && !pos.took && b.h >= pos.e + tp * pos.r) { pos.took = true; pos.real += f * tp; if (be) pos.st = Math.max(pos.st, pos.e + 0.05 * pos.r); }
        let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) { ex = b.c; why = "跌破低點"; }
      }
      if (ex != null) { const left = pos.took ? 1 - f : 1; const gross = pos.real + left * (ex - pos.e) / pos.r, costR = pos.cost * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + H4, R: gross - costR, gross, costR, state: pos.state, why }); pos = null; }
      continue;
    }
    let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(b.c > hi)) continue;
    if (!(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!okF(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, real: 0, took: false, cost: tieredCost(cn, t), state: stateAt(t) };
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byMonth = {}, bySes = {}, bySrc = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); acc(bySes, x.ses || "", x.R); acc(bySrc, x.src || "", x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byMonth: fin(byMonth), bySes: fin(bySes), bySrc: fin(bySrc) };
}
const t0 = Math.min(...coins.map(cn => data[cn].h[0].t)) + 45 * D1, t1 = Math.max(...coins.map(cn => data[cn].h.at(-1).t)), cut = t0 + SPLIT * (t1 - t0);
const seg = tr => ({ IS: portfolio(tr, t0, cut), OOS: portfolio(tr, cut, Infinity, 5, t1), ALL: portfolio(tr, t0, Infinity, 5, t1) });
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
const bothPos = v => v.IS.n >= 30 && v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0;
const ironPass = (base, v) => okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS);
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無" }; const pos = ms.filter(([, v]) => v.sumR > 0).length; const tot = ms.reduce((a, [, v]) => a + v.sumR, 0); const top2 = ms.map(([, v]) => v.sumR).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const fmtM = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const rowT = (label, r, extra = "") => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R）|${extra}`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 | 兩段都正 | 鐵律（對主版） |", "|---|---|---|---|---|---|"];
const RUN51_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231 } };

const OUT = { created: new Date().toISOString(), coins, period: [fmtD(t0), fmtD(cut), fmtD(t1)], grid: {}, b: {}, cluster: {} };
const L = ["# 策略實驗室 第七十七輪：審查表補測（波段A／B 停損與出場高原）＋壓力簇反彈空紐約腿分桶統計", "",
  `產生時間：${OUT.created}；幣池 list19 ${coins.length} 幣（固定清單、有存活者偏差）、Binance 永續 4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}；日線由 4h 合成）；成本分級（依前一日 30 日均成交額：≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "為什麼測：審查表 A 第 8 關要求「停損 ×0.5／0.75／1.25／1.5、停利 ×0.8～1.2 都要測；只在單一數值賺＝尖峰＝淘汰」。波段A 自 run51 起的常數一直沒補這關（12/27 run74 裁決登記）。本輪不開新名額、不改機器人：只把 25 格高原攤開看，順帶補成本 ×1.5／×2 與按月。", "",
  "判準（會前寫死）：主版兩段都正；25 格裡「樣本內與樣本外平均R 都 >0 且各 ≥30 筆」的格數 ≥13＝高原；<13＝尖峰；鄰近 8 格（停損 ×0.75／1.25 × 出場 ×0.75／1.25 的九宮格去掉中心）另算過鐵律格數。就算某格比主版好也不換參數（換參數＝新規則、要另開名額）。", ""];

// ===== 補測①：波段A 25 格 =====
const A0 = { N: 55, M: 27, stopK: 2, tp: 0, f: 0, be: false };
const STOPS = [1.0, 1.5, 2.0, 2.5, 3.0], EXITS = [14, 20, 27, 34, 41];
const cache = new Map();
const rawOf = Q => { const key = JSON.stringify(Q); if (!cache.has(key)) cache.set(key, coins.flatMap(cn => swing(cn, Q))); return cache.get(key); };
const mainA_raw = rawOf(A0), mainA = seg(mainA_raw);
console.log("波段A 主版", mainA.ALL.n, mainA.ALL.avgR, elapsed());
L.push("## 補測①：波段A 停損 × 出場 25 格高原", "", `波段A 主版（本輪重算）：${rowT("主版 2.0 ATR × 27 根", mainA)} ${bothPos(mainA) ? "✓" : "✗"} | — |`, `run51 常數（12/11，15m 合成）：樣本內 ${RUN51_A.IS.win}%／${RUN51_A.IS.avgR}R／${RUN51_A.IS.dd}%（${RUN51_A.IS.n}）、樣本外 ${RUN51_A.OOS.win}%／${RUN51_A.OOS.avgR}R／${RUN51_A.OOS.dd}%（${RUN51_A.OOS.n}）、全期 ${RUN51_A.ALL.avgR}R／${RUN51_A.ALL.dd}%／${RUN51_A.ALL.n} 筆。`, "");
L.push("### 全期平均R（格內：平均R／筆數；★＝樣本內外都 >0 且各 ≥30 筆；◎＝過鐵律對主版）", "", "| 停損＼出場 | " + EXITS.map(m => `${m} 根${m === 27 ? "（主）" : ""}`).join(" | ") + " |", "|---|" + EXITS.map(() => "---").join("|") + "|");
let plateau = 0, neiIron = 0, neiPos = 0, gridN = 0;
for (const sk of STOPS) {
  const cells = [];
  for (const m of EXITS) {
    const Q = { ...A0, stopK: sk, M: m }, v = seg(rawOf(Q)); gridN++;
    const bp = bothPos(v), ir = ironPass(mainA, v); if (bp) plateau++;
    const nei = Math.abs(sk - 2) <= 0.5 + 1e-9 && Math.abs(m - 27) <= 7 && !(sk === 2 && m === 27); if (nei) { if (bp) neiPos++; if (ir) neiIron++; }
    OUT.grid[`${sk}x${m}`] = { IS: v.IS, OOS: v.OOS, ALL: v.ALL, bothPos: bp, iron: ir, nei };
    cells.push(`${v.ALL.avgR}／${v.ALL.n}${bp ? "★" : ""}${ir ? "◎" : ""}${sk === 2 && m === 27 ? "（主）" : ""}`);
  }
  L.push(`| ${sk} ATR${sk === 2 ? "（主）" : ""} | ${cells.join(" | ")} |`);
}
L.push("", "### 樣本內／樣本外平均R（格內：樣本內／樣本外）", "", "| 停損＼出場 | " + EXITS.join(" 根 | ") + " 根 |", "|---|" + EXITS.map(() => "---").join("|") + "|");
for (const sk of STOPS) L.push(`| ${sk} ATR | ${EXITS.map(m => { const g = OUT.grid[`${sk}x${m}`]; return `${g.IS.avgR}（${g.IS.n}）／${g.OOS.avgR}（${g.OOS.n}）`; }).join(" | ")} |`);
L.push("", "### 回撤%（全期）", "", "| 停損＼出場 | " + EXITS.join(" 根 | ") + " 根 |", "|---|" + EXITS.map(() => "---").join("|") + "|");
for (const sk of STOPS) L.push(`| ${sk} ATR | ${EXITS.map(m => OUT.grid[`${sk}x${m}`].ALL.dd + "%").join(" | ")} |`);
const plateauRes = !bothPos(mainA) ? "主版本身兩段不都正" : plateau >= 13 ? "高原" : "尖峰";
L.push("", `**高原統計**：25 格裡兩段都正 ${plateau}/25（門檻 13）→ **${plateauRes}**；鄰近 8 格兩段都正 ${neiPos}/8、過鐵律 ${neiIron}/8。`, "");
// 另列：突破根數、成本、按月、按狀態
L.push("### 另列（波段A）", "", ...HDR);
const extrasA = [["突破 44 根（−20%）", { ...A0, N: 44 }], ["突破 66 根（+20%）", { ...A0, N: 66 }]];
for (const [lb, Q] of extrasA) { const v = seg(rawOf(Q)); L.push(rowT(lb, v, ` ${bothPos(v) ? "✓" : "✗"} | ${ironPass(mainA, v) ? "過" : "沒過"} |`)); OUT.grid[lb] = { IS: v.IS, OOS: v.OOS, ALL: v.ALL }; }
const a15 = seg(costMul(mainA_raw, 1.5)), a20 = seg(costMul(mainA_raw, 2));
L.push(rowT("主版 成本 ×1.5", a15, ` ${bothPos(a15) ? "✓" : "✗"} | — |`), rowT("主版 成本 ×2", a20, ` ${bothPos(a20) ? "✓" : "✗"} | — |`));
const moA = monthly(mainA.ALL), beA = breakEven(mainA_raw);
L.push("", `主版損益兩平成本倍數 ${beA}；按月（平均R(筆數)）：正月 ${moA.pos}/${moA.months}，最賺 2 個月佔合計 ${moA.top2 == null ? "—" : Math.round(moA.top2 * 100) + "%"}：${moA.text}`, `主版按狀態：${fmtM(mainA.ALL.byState)}`, `主版出場桶：${fmtM(mainA.ALL.byWhy)}`, "");
OUT.a = { main: mainA, c15: a15, c20: a20, plateau, neiPos, neiIron, plateauRes, be: beA, monthly: moA };

// ===== 補測①：波段B =====
const B0 = { ...A0, tp: 1, f: 1 / 3, be: true };
const mainB_raw = rawOf(B0), mainB = seg(mainB_raw);
L.push("## 補測①：波段B（1R 先平 1/3、剩下保本）停利與停損高原", "", ...HDR, rowT("主版 停利 1R／平 1/3／停損 2 ATR", mainB, ` ${bothPos(mainB) ? "✓" : "✗"} | — |`));
const bVars = [["停利 0.75R", { tp: 0.75 }], ["停利 0.8R", { tp: 0.8 }], ["停利 1.2R", { tp: 1.2 }], ["停利 1.25R", { tp: 1.25 }], ["先平 1/4", { f: 0.25 }], ["先平 1/2", { f: 0.5 }], ["停損 1.5 ATR", { stopK: 1.5 }], ["停損 2.5 ATR", { stopK: 2.5 }], ["出場 20 根", { M: 20 }], ["出場 34 根", { M: 34 }]];
let bPos = 0, bIron = 0;
for (const [lb, q] of bVars) { const v = seg(rawOf({ ...B0, ...q })); const bp = bothPos(v), ir = ironPass(mainB, v); if (bp) bPos++; if (ir) bIron++; OUT.b[lb] = { IS: v.IS, OOS: v.OOS, ALL: v.ALL, bothPos: bp, iron: ir }; L.push(rowT(lb, v, ` ${bp ? "✓" : "✗"} | ${ir ? "過" : "沒過"} |`)); }
const b15 = seg(costMul(mainB_raw, 1.5)), b20 = seg(costMul(mainB_raw, 2)), moB = monthly(mainB.ALL), beB = breakEven(mainB_raw);
L.push(rowT("主版 成本 ×1.5", b15, ` ${bothPos(b15) ? "✓" : "✗"} | — |`), rowT("主版 成本 ×2", b20, ` ${bothPos(b20) ? "✓" : "✗"} | — |`), "",
  `波段B 鄰近 ${bVars.length} 組：兩段都正 ${bPos}/${bVars.length}、過鐵律（對波段B 主版）${bIron}/${bVars.length} → ${!bothPos(mainB) ? "主版本身兩段不都正" : bPos * 2 >= bVars.length ? "高原" : "尖峰"}；損益兩平 ${beB}；按月正月 ${moB.pos}/${moB.months}：${moB.text}`, `波段B 按狀態：${fmtM(mainB.ALL.byState)}`, "");
OUT.b.main = mainB; OUT.b.c15 = b15; OUT.b.c20 = b20; OUT.b.pos = bPos; OUT.b.iron = bIron; OUT.b.be = beB; OUT.b.monthly = moB;
console.log("補測① 完成", elapsed());

// ===== 統計欄：壓力簇反彈空 紐約腿 × 來源 × 狀態（引擎照 run74 名額①主版）=====
const COINS1 = ["BTC", "ETH"];
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = ((FO.coins[cn] || {}).fr || {})[d]; return v == null ? NaN : v; };
const d1 = {}, yms1 = ymList(MONTHS1H);
await pool(COINS1, async cn => {
  try {
    let k, miss = 0;
    if (process.env.MOCK) k = mock(cn.charCodeAt(0) * 7 + cn.length, MONTHS1H * 30 * 24, H1);
    else { const r = await binanceK(cn + "USDT", "1h", yms1); k = r.k; miss = r.miss; }
    if (k.length < 3000) { console.log("1h 太短", cn, k.length); return; }
    d1[cn] = { h1: k, h4: agg(k, H4), d: agg(k, D1), miss };
  } catch (e) { console.log("失敗", cn, e.message); }
}, 2);
const coins1 = COINS1.filter(c => d1[c]);
const pre1 = {};
for (const cn of coins1) {
  const { h1, h4, d } = d1[cn];
  const P1 = prep(h1, H1), P4 = prep(h4, H4);
  const dcs = d.map(x => x.c), dE50 = ema(dcs, 50);
  const below = new Map(); d.forEach((b, i) => below.set(dk(b.t), isNaN(dE50[i]) ? null : b.c < dE50[i]));
  const pdl = new Map(); d.forEach(b => pdl.set(dk(b.t), b.l));
  const liq = new Map(); { let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) liq.set(dk(d[i].t), s / 30); } }
  pre1[cn] = { P1, P4, d, below, pdl, liq, lv4: new Map() };
}
const cost1 = (cn, t) => { const v = pre1[cn].liq.get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const belowAt = (cn, t) => pre1[cn].below.get(dk(t) - 1);
let state1 = stateAt;
if (d1.BTC) { const bd = d1.BTC.d, bc = bd.map(x => x.c), be50 = ema(bc, 50), ba = atr(bd, 14), sm = new Map(); bd.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bd[i - 5].c - 1 : 0, ap = ba[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > be50[i] * 1.03) s = "趨勢上"; else if (b.c < be50[i] * 0.97) s = "趨勢下"; else s = "盤整"; sm.set(dk(b.t), s); }); state1 = t => sm.get(dk(t) - 1) || "未知"; }
let frMiss = 0, frHit = 0;
function fundingR(cn, dir, tIn, tOut, r, e) { let s = 0; for (let d = dk(tIn); d < dk(tOut); d++) { const f = frAt(cn, d); if (isNaN(f)) { frMiss++; continue; } frHit++; s += f / 100; } return dir * s * e / r; }
const sesOf = t => { const h = new Date(t).getUTCHours(); return h >= 13 && h < 21 ? "紐約" : h >= 7 ? "倫敦" : "亞洲"; };
const mkTrade = (cn, pos, ex, tx, why) => { const gross = -(ex - pos.e) / pos.r; const costR = pos.cost * pos.e / pos.r; const fr = fundingR(cn, -1, pos.t, tx, pos.r, pos.e); return { cn, t: pos.t, tx, gross: gross - fr, costR, R: gross - fr - costR, state: pos.state, ses: pos.ses, why, src: pos.src }; };
function lv4At(cn, j) { const m = pre1[cn].lv4; if (!m.has(j)) { const P4 = pre1[cn].P4; const sr = levels(P4, j, 200).map(x => ({ p: x.price, src: "sr4h" })); let fb = []; try { const f = fibAt(P4, j, -1, 80); if (f.range > 0) fb = [0.382, 0.5, 0.618].map(x => ({ p: f.lvl(x), src: "fib" })); } catch { } m.set(j, [...sr, ...fb]); } return m.get(j); }
function cluster(cn, Q) {
  const Z = Q.zone, SL = Q.sl, RRm = Q.rr, HOLD = Q.hold, TOUCH = Q.touch;
  const { P1, P4, pdl } = pre1[cn], c = P1.c, A = P1.atr, out = []; let pos = null;
  for (let i = 400; i < c.length - 2; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = "";
      if (b.h >= pos.st) { ex = Math.max(b.o, pos.st); why = "停損"; }
      else if (b.l <= pos.tp) { ex = Math.min(b.o, pos.tp); why = "停利"; }
      else if (i - pos.i >= HOLD) { ex = b.c; why = "時間到"; }
      if (ex != null) { out.push(mkTrade(cn, pos, ex, b.t + H1, why)); pos = null; }
      continue;
    }
    if (!(A[i] > 0)) continue;
    if (belowAt(cn, b.t) !== true) continue;
    const a = A[i], prevC = c[i - 1].c;
    const cand = levels(P1, i, 200).filter(x => x.touches >= TOUCH).map(x => ({ p: x.price, src: "sr1h", touches: x.touches }));
    const j4 = tIdx(P4, b.t); if (j4 >= 250) cand.push(...lv4At(cn, j4));
    let best = null; for (const x of cand) { if (!(x.p > prevC) || x.p - prevC > 4 * a) continue; if (b.h >= x.p - Z * a && b.c < x.p - Z * a && b.h < x.p + 2 * a) { if (!best || x.p < best.p) best = x; } }
    if (!best) continue; const Lv = best.p, src = best.src;
    const nb = c[i + 1], e = nb.o, t = nb.t; if (!(e > 0)) continue;
    const st = Lv + SL * a, r = st - e; if (!(r > 0)) continue;
    let tp = -Infinity; for (const x of levels(P1, i, 200)) if (x.touches >= 2 && x.price < e - 0.3 * a) tp = Math.max(tp, x.price); const pl = pdl.get(dk(b.t) - 1); if (pl != null && pl < e - 0.3 * a) tp = Math.max(tp, pl);
    if (!isFinite(tp)) continue;
    const rr = (e - tp) / r; if (rr < RRm) continue;
    if (Q.nyOnly && sesOf(t) !== "紐約") continue;
    pos = { st, tp, cost: cost1(cn, t), state: state1(t), ses: sesOf(t), src, e, r, i: i + 1, t };
    if (nb.h >= st) { out.push(mkTrade(cn, pos, Math.max(nb.o, st), nb.t + H1, "停損")); pos = null; }
  }
  return out;
}
L.push("## 統計欄（不佔名額）：壓力簇反彈空 紐約腿 × 訊號來源 × 市場狀態", "");
if (coins1.length) {
  const M1 = { zone: 0.3, sl: 1.0, rr: 1.5, hold: 24, touch: 5 };
  const t0c = Math.min(...coins1.map(cn => d1[cn].h1[0].t)) + 45 * D1, t1c = Math.max(...coins1.map(cn => d1[cn].h1.at(-1).t)), cutc = t0c + SPLIT * (t1c - t0c);
  const segC = tr => ({ IS: portfolio(tr, t0c, cutc), OOS: portfolio(tr, cutc, Infinity, 5, t1c), ALL: portfolio(tr, t0c, Infinity, 5, t1c) });
  const allTr = coins1.flatMap(cn => cluster(cn, M1)), nyTr = coins1.flatMap(cn => cluster(cn, { ...M1, nyOnly: true }));
  const vAll = segC(allTr), vNy = segC(nyTr);
  L.push(`資料：${coins1.join("／")} 1h ${MONTHS1H} 個月（${fmtD(t0c)}～${fmtD(t1c)}，樣本內到 ${fmtD(cutc)}）；引擎與 run74 名額①主版相同（簇區 0.3、停損簇 +1.0×atr、R:R ≥1.5、最長 24 根、sr1h 碰 ≥5）。`, "",
    `全時段：${vAll.ALL.n} 筆 ${vAll.ALL.win}%／${vAll.ALL.avgR}R（樣本內 ${vAll.IS.n} 筆 ${vAll.IS.avgR}R、樣本外 ${vAll.OOS.n} 筆 ${vAll.OOS.avgR}R）；紐約腿：${vNy.ALL.n} 筆 ${vNy.ALL.win}%／${vNy.ALL.avgR}R（樣本內 ${vNy.IS.n} 筆 ${vNy.IS.avgR}R、樣本外 ${vNy.OOS.n} 筆 ${vNy.OOS.avgR}R）。`, "");
  const bucket = (tr, from, to) => { const m = {}; for (const x of tr) { if (x.t < from || x.t >= to) continue; const k = `${x.src}｜${x.state}`; const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (x.R > 0) v.w++; v.s += x.R; } return m; };
  const bIS = bucket(nyTr, t0c, cutc), bOOS = bucket(nyTr, cutc, Infinity), bALL = bucket(nyTr, t0c, Infinity);
  const keys = [...new Set([...Object.keys(bALL)])].sort();
  const f = v => v ? `${v.n} 筆／${Math.round(v.w / v.n * 100)}%／${(v.s / v.n).toFixed(3)}R` : "0 筆";
  L.push("### 紐約腿分桶（未套同幣 1 筆／最多 5 筆的組合限制，是逐筆訊號統計）", "", "| 來源｜狀態 | 樣本內 | 樣本外 | 全期 |", "|---|---|---|---|");
  for (const k of keys) L.push(`| ${k} | ${f(bIS[k])} | ${f(bOOS[k])} | ${f(bALL[k])} |`);
  const bySrcNy = bucket(nyTr.map(x => ({ ...x, state: "全部" })), t0c, Infinity), byStNy = bucket(nyTr.map(x => ({ ...x, src: "全部" })), t0c, Infinity);
  L.push("", `紐約腿按來源：${Object.entries(bySrcNy).map(([k, v]) => `${k.split("｜")[0]} ${f(v)}`).join("；")}`, `紐約腿按狀態：${Object.entries(byStNy).map(([k, v]) => `${k.split("｜")[1]} ${f(v)}`).join("；")}`);
  const td = bALL["sr1h｜趨勢下"], tdI = bIS["sr1h｜趨勢下"], tdO = bOOS["sr1h｜趨勢下"];
  const cand = tdI && tdO && tdI.n >= 30 && tdO.n >= 30 && tdI.s > 0 && tdO.s > 0;
  const oosKeys = Object.entries(bOOS).sort((a, b) => b[1].s - a[1].s);
  const oosTot = oosKeys.reduce((a, [, v]) => a + v.s, 0), oosTop = oosKeys[0];
  const single = oosTop && oosTot > 0 && oosTop[1].s / oosTot >= 0.8;
  L.push("", `**判讀**：樣本外合計 ${oosTot.toFixed(2)}R，最大桶 ${oosTop ? `${oosTop[0]} ${f(oosTop[1])}（佔 ${oosTot > 0 ? Math.round(oosTop[1].s / oosTot * 100) + "%" : "—"}）` : "無"} → ${single ? "八成以上集中在單一桶＝行情段，不開題" : "沒有集中在單一桶"}；「sr1h × 趨勢下」桶 ${td ? f(td) : "0 筆"}（樣本內 ${tdI ? f(tdI) : "0 筆"}、樣本外 ${tdO ? f(tdO) : "0 筆"}）→ ${cand ? "樣本內外各 ≥30 且都 >0，可登記為下一輪候選" : "未達「樣本內外各 ≥30 且都 >0」，不登記候選"}。`, `費率：有檔 ${frHit} 日、缺檔 ${frMiss} 日（以 0 計）。`, "");
  OUT.cluster = { all: vAll, ny: vNy, bIS, bOOS, bALL, cand: !!cand, single: !!single };
} else L.push("1h 資料抓不到，本欄未跑。", "");
console.log("統計欄 完成", elapsed());

// ===== 結論 =====
L.push("## 結論", "",
  `【審查表】波段A 第 8 關（參數高原）：${plateauRes}（25 格兩段都正 ${plateau}/25、鄰近 8 格兩段都正 ${neiPos}/8、過鐵律 ${neiIron}/8）；成本 ×1.5 全期 ${a15.ALL.avgR}R、×2 ${a20.ALL.avgR}R；按月正月 ${moA.pos}/${moA.months}；損益兩平 ${beA}。${plateauRes === "高原" ? "第 4、7、8 關補齊，波段A 常數維持「合格」。" : plateauRes === "尖峰" ? "第 8 關觸發：波段A 常數改列「再修」，下一輪會議決定是否重測（不自動停單，因為目前空手）。" : "主版本身兩段不都正，先查資料再說。"}`,
  `【審查表】波段B 第 8 關：${!bothPos(mainB) ? "主版兩段不都正" : bPos * 2 >= bVars.length ? "高原" : "尖峰"}（${bVars.length} 組兩段都正 ${bPos}、過鐵律 ${bIron}）；成本 ×1.5 ${b15.ALL.avgR}R、×2 ${b20.ALL.avgR}R；按月正月 ${moB.pos}/${moB.months}。`,
  "統計欄結論見上段判讀。本輪不改任何機器人參數、不上線、不下線。", "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report77.md", L.join("\n"));
await fs.writeFile("lab/results77.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
