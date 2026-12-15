// 策略實驗室 第五十七輪（12/15 會議決議）
// 名額①（千元帳戶經理 12/14 網上研究 C40；Vasileiou 2023 IJBAF 13(3) 月底月初效應）：
//   C40 月底月初（Turn-of-the-Month，TOM）做多。幣池 BTC、ETH（原文）＋另列 SOL／XRP／BNB／DOGE 加驗；Binance 永續 1d 月檔 2020-01 起。
//   定義（會前寫死；3 個參數：窗口 −1～+3、ATR 倍數 2、ATR 期數 14）：進場＝每月最後一個 UTC 日 00:00 開盤價做多（日期事前已知、不看任何價格條件）；
//   出場＝次月第 3 個 UTC 日收盤平倉（窗口 −1～+3 共 4 根日K，照文獻慣例固定、不最佳化）；停損＝進場 −2×ATR14（日K，只用進場前已收盤K）；1R＝停損距離；無停利。
//   鄰近 4 組：窗口 −2～+2、0～+4；ATR 1.5／2.5。另列：只做 BTC、六幣合併、成本 ×1.5／×2、停損滑價 0.3%；分 BTC 在 EMA50 上／下、分狀態、按年、按月曆月。
//   對照（審查表 B.8）：①每月隨機 4 天窗口（不與 TOM 重疊）同停損，跑 200 次取平均R 分布，主版要贏過 95 分位才算有效應；②非 TOM 期全部 4 天窗口（起日 5／9／13／17／21）同做法；③BTC 單純持有同期報酬。
//   鐵律的「原本」＝波段A（run51 重算數字當常數：樣本內 20.8%／0.162R／20.2%、樣本外 25.6%／0.729R／16.4%、全期 22.5%／0.364R／23.2%／231 筆）——與 C12 同一做法；另加審查表 A 逐關。
// 名額②（觀察員2 12/15）：「跌勢硬扛多單」續跌空——日收 <EMA50 且 3 日跌 ≤−5% 且 費率連 3 日 >0 且 幣本位 OI 3 日變化 ≥−3% → 次日開盤空、1.5ATR 停損、持 3 日；對照＝拿掉費率／OI 條件（籌碼條件要有加值才算）。
// 統計欄（不佔名額；出場研究員 12/14）：波段A 停損桶時間停損——「進場後 N 根 4h 內沒到 +0.5R 就收盤平倉」，只動停損桶、不碰尾巴。
//   資料＝list19 40 幣 4h 月檔 2024-05～2026-11（run56 同引擎，日 K 由 4h 聚合；原本＝波段A 本輪重算，與 run51 15 分引擎略有差異、報告註明）。
//   N＝18 根（3 天，會前寫死）、鄰近 14／22（±20%）；先驗證尾巴（跌破 27 根低出場）有 ≥90% 在 N 根內曾到 +0.5R，否則就是砍尾巴；合格判準＝尾巴合計 ≥ 原本 90%、全期合計R ≥ 原本 90%、回撤不升；另列 N＝6／12／24／36 只看不挑。
// 偏誤交代（審查表 B）：B1 只用已收盤 ATR、開盤價進場；B2/B3 幣池固定六大幣（存活者偏差註明；六幣高度相關、另報 BTC 單獨）；B4 分級成本（依前一日 30 日均成交額）＋資金費率日檔（fo-daily.json，缺檔以 0 計並報缺檔數）＋停損滑價另列；B6 主版 1 組、鄰近 4 組、另列只看不挑，報告寫共 N 組；B7 2020-01 起樣本內 65%／外 35%；B8 三種對照；B9 分狀態。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 31), DMONTHS = process.env.MOCK ? 36 : 84;
const H4 = 144e5, D1 = 864e5, H1 = 36e5;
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
function ymList(months) { const now = new Date(), out = []; for (let k = months; k >= 1; k--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); return out; }
async function binanceK(base, iv, months) {
  const sym = base + "USDT", parts = new Array(months).fill(null), yms = ymList(months); let i = 0, miss = 0;
  const w = async () => { while (i < yms.length) { const k = i++, ym = yms[k]; try { const csv = await fetchZipCsv(`https://data.binance.vision/data/futures/um/monthly/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } } };
  await Promise.all(Array.from({ length: 4 }, w));
  return { k: parts.flatMap(p => p || []), miss };
}
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; } } return out; }
function mock(base, dt, months) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13 + dt % 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = Math.floor(months * 30 * D1 / dt), out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; for (let i = 0; i < n; i++) { const sg = 0.004 * Math.sqrt(dt / 9e5), o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 300 + s % 7) * sg * 0.15); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v: 1e7 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)) }); p = c; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const liqMap = d => { const m = new Map(); let s = 0; const q = d.map(b => b.c * b.v); for (let i = 0; i < d.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(d[i].t), s / 30); } return m; };

// ===== 資料 =====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const TOM_COINS = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE"];
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
if (process.env.MOCK) for (const cn of TOM_COINS) { FO.coins[cn] = { fr: {} }; const r = prng(cn.length * 31); for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); }

// 1d（C40 用）
const DD = {};
for (const cn of TOM_COINS) { try { const r = process.env.MOCK ? { k: mock(cn, D1, DMONTHS), miss: 0 } : await binanceK(cn, "1d", DMONTHS); if (r.k.length < 400) { console.log("日K 太短", cn, r.k.length); continue; } DD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("日K 失敗", cn, e.message); } }
console.log("日K 幣種", Object.keys(DD).join(","), Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), elapsed());
if (!DD.BTC) throw new Error("沒有 BTC 日K");
// 4h（波段A 統計欄用）
const data = {}, COV = {};
for (const base of LIST19) {
  if (Object.keys(data).length >= N_COINS) break;
  try { const r = process.env.MOCK ? { k: mock(base, H4, MONTHS), miss: 0 } : await binanceK(base, "4h", MONTHS); const h = r.k; COV[base] = { bars: h.length, miss: r.miss }; if (h.length < 1500) { console.log("4h 太短", base, h.length); continue; } data[base] = { h, d: agg(h, D1) }; } catch (e) { console.log("4h 失敗", base, e.message); }
}
const coins = Object.keys(data); console.log("4h 幣種", coins.length, elapsed());
if (!data.BTC) throw new Error("沒有 BTC 4h");

// ===== 市場狀態（第十二輪定義；用 BTC 長史日K）=====
const bD = DD.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14);
const btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const upAt = t => { const u = btcUp.get(dk(t) - 1); return u == null ? "未知" : u ? "BTC>EMA50" : "BTC<EMA50"; };

// ===== 共用：組合統計 =====
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byCoin = {}, byMonth = {}, byYear = {}, byUp = {}, byCal = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byCoin, x.cn, x.R); const iso = new Date(x.t).toISOString(); acc(byMonth, iso.slice(0, 7), x.R); acc(byYear, iso.slice(0, 4), x.R); acc(byCal, x.cal || iso.slice(5, 7), x.R); if (x.up) acc(byUp, x.up, x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byCoin: fin(byCoin), byMonth: fin(byMonth), byYear: fin(byYear), byUp: fin(byUp), byCal: fin(byCal) };
}
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const bySt = p => Object.entries(p.byState).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byW = p => Object.entries(p.byWhy).map(([k, v]) => `${k} ${v.n} 筆（${v.avgR}R／合計 ${v.sumR}R）`).join("、") || "無";
const byC = p => Object.entries(p.byCoin).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byY = p => Object.entries(p.byYear).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const byU = p => Object.entries(p.byUp).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byCl = p => Object.entries(p.byCal).sort().map(([k, v]) => `${k}月 ${v.n} 筆／${v.avgR}R`).join("、") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const nmOf = (ok, v) => ok ? "合格" : (v.OOS.n < 30 || v.IS.n < 30) ? "判不了" : "不合格";

// ===== 名額①：C40 TOM 做多（日K 引擎）=====
const TD0 = Date.parse("2020-01-01T00:00:00Z"), TD1 = Math.max(...Object.values(DD).map(x => x.d.at(-1).t)) + D1, TCUT = TD0 + SPLIT * (TD1 - TD0);
const dayOfMonth = t => new Date(t).getUTCDate();
const lastDayOfMonth = t => { const d = new Date(t); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };
const PRE1 = {}; for (const cn of Object.keys(DD)) { const d = DD[cn].d; PRE1[cn] = { d, a: atr(d, 14), liq: liqMap(d), idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
let FR_MISS = 0, FR_HIT = 0;
// 一筆：從日索引 iE 開盤進場、持有 hold 根（含進場根），停損 k×ATR14（iE−1）
function tomTrade(cn, iE, hold, k, o = {}) {
  const P = PRE1[cn], d = P.d; if (iE < 20 || iE + hold > d.length) return null;
  const e = d[iE].o, r = k * P.a[iE - 1]; if (!(r > 0) || r / e < 0.002) return null;
  const st = e - r, slip = o.stopSlip || 0; let ex = null, tx = null, why = "", legF = 0, held = 0;
  for (let j = iE; j < iE + hold; j++) { const b = d[j]; held++; const f = frAt(cn, dk(b.t)); if (isNaN(f)) FR_MISS++; else { FR_HIT++; legF += -f / 100 * e / r; }
    if (b.l <= st) { ex = Math.min(b.o, st) * (1 - slip); tx = b.t + D1; why = "停損"; break; }
    if (j === iE + hold - 1) { ex = b.c; tx = b.t + D1; why = "窗口到期"; } }
  const legP = (ex - e) / r, costR = tierOf(P.liq.get(dk(d[iE].t) - 1)) * (o.costMul || 1) * e / r;
  return { cn, t: d[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, held, state: stateAt(d[iE].t), up: upAt(d[iE].t), cal: new Date(d[iE].t).toISOString().slice(5, 7) };
}
// 主版：窗口 [from,to]，from 相對月底（−1＝最後一日、−2＝倒數第二日、0＝次月 1 日）
function tomRaw(cns, win = [-1, 3], k = 2, o = {}) {
  const out = []; const [wf, wt] = win, hold = wt - wf + 1;
  for (const cn of cns) { const P = PRE1[cn]; if (!P) continue; const d = P.d;
    for (let i = 20; i < d.length; i++) { const b = d[i], dom = dayOfMonth(b.t), ldm = lastDayOfMonth(b.t); let isStart = false;
      if (wf < 0) isStart = dom === ldm + 1 + wf; else isStart = dom === wf + 1 && dom === 1; // wf=0 → 次月 1 日
      if (!isStart) continue; const tr = tomTrade(cn, i, hold, k, o); if (tr) out.push(tr); } }
  return out;
}
const segT = (tr, mo = 6) => ({ IS: portfolio(tr, TD0, TCUT, mo, TD1), OOS: portfolio(tr, TCUT, Infinity, mo, TD1), ALL: portfolio(tr, TD0, Infinity, mo, TD1) });
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR ?? "—"}R、一年 ${r.ALL.perYear ?? "—"}R）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const MAIN = ["BTC", "ETH"].filter(c => PRE1[c]), SIX = TOM_COINS.filter(c => PRE1[c]);
const OUT = { created: new Date().toISOString(), tomCoins: Object.fromEntries(Object.entries(DD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])), coins4h: coins.length, cov4h: COV, exp1: {}, stat: {} };
const L = ["# 策略實驗室 第五十七輪：C40 月底月初效應（TOM）做多（名額①）＋ 觀察員2「跌勢硬扛多單」續跌空（名額②）＋ 統計欄「波段A 停損桶時間停損」", "",
  `產生時間：${OUT.created}；C40 日K：${Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}${v.miss ? `（缺 ${v.miss} 月）` : ""}`).join("、")}；判定段 ${fmtD(TD0)}～${fmtD(TD1)}，樣本內 ${fmtD(TD0)}～${fmtD(TCUT)}／樣本外 ${fmtD(TCUT)}～${fmtD(TD1)}；統計欄 4h：list19 ${coins.length} 幣、${MONTHS} 個月檔；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋資金費率日檔；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。C40 的「原本」＝波段A（run51 常數，與 C12 同一做法）；另加對照：隨機 4 天窗口 95 分位、非 TOM 期同做法、BTC 持有。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤 ATR14（進場前一根）、進場用當日開盤價、出場用窗口末日收盤；B2/B3 幣池固定 BTC／ETH（原文）＋SOL／XRP／BNB／DOGE 加驗（存活者偏差：六幣都活到 2026；六幣高度相關，另報 BTC 單獨）；B4 分級成本（依前一日 30 日均成交額）＋資金費率日檔（fo-daily.json；缺檔以 0 計、報缺檔數）＋停損滑價 0.3% 另列；B6 主版 1 組、鄰近 4 組、另列只看不挑；B7 參數全用文獻慣例值、沒有樣本內最佳化；B8 三種對照；B9 分狀態／分 BTC 在 EMA50 上下。", ""];

function block1(title, defn, cns, main, neigh, extras, note) {
  L.push(title, "", defn, "");
  const raw = tomRaw(cns, main.win, main.k), v = segT(raw), j = judge(BASE_A, v), be = breakEven(raw);
  const o = { res: v, judge: j, be, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；分 BTC 狀態：${byU(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}；按月曆月：${byCl(v.ALL)}`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("基準" + (j.pass ? " ✅" : " ❌"), v));
  for (const [nm, q] of neigh) { const rr = tomRaw(cns, q.win || main.win, q.k || main.k), vv = segT(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  for (const [nm, q] of extras) { const rr = tomRaw(q.cns || cns, main.win, main.k, q), vv = segT(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；分 BTC 狀態 ${byU(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: nn === 0 ? true : np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v);
  L.push("", `基準 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${extras.length}）、合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  if (note) L.push(note);
  return o;
}
// 對照①：隨機 4 天窗口（每月一次、起日 5～24、不與 TOM 重疊），200 次
function randomCtl(cns, hold, k, runs = 200) {
  const avg = [], sums = []; for (let s = 0; s < runs; s++) { const r = prng(5700 + s), out = []; for (const cn of cns) { const P = PRE1[cn]; if (!P) continue; const d = P.d; let curM = ""; for (let i = 20; i < d.length; i++) { const iso = new Date(d[i].t).toISOString().slice(0, 7); if (iso === curM) continue; const dom = dayOfMonth(d[i].t); if (dom !== 1) continue; curM = iso; const start = 5 + Math.floor(r() * 20); const iE = i + start - 1; if (iE + hold > d.length || dayOfMonth(d[iE]?.t ?? 0) !== start) continue; const tr = tomTrade(cn, iE, hold, k); if (tr) out.push(tr); } } const p = portfolio(out, TD0, Infinity, 6, TD1); avg.push(p.avgR); sums.push(p.sumR); }
  avg.sort((a, b) => a - b); sums.sort((a, b) => a - b); const q = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))];
  return { runs, avgMed: q(avg, 0.5), avg95: q(avg, 0.95), avg05: q(avg, 0.05), sumMed: q(sums, 0.5), sum95: q(sums, 0.95) };
}
// 對照②：非 TOM 期固定起日 5／9／13／17／21 的 4 天窗口
function nonTomCtl(cns, hold, k) { const out = []; for (const cn of cns) { const P = PRE1[cn]; if (!P) continue; const d = P.d; for (let i = 20; i < d.length; i++) { const dom = dayOfMonth(d[i].t); if (![5, 9, 13, 17, 21].includes(dom)) continue; const tr = tomTrade(cn, i, hold, k); if (tr) out.push({ ...tr, cn: cn + "@" + dom }); } } return portfolio(out, TD0, Infinity, 30, TD1); }
// 對照③：BTC 持有
const bhBTC = (() => { const d = PRE1.BTC.d, a = d.find(b => b.t >= TD0), z = d.at(-1); return a ? +((z.c / a.o - 1) * 100).toFixed(1) : null; })();
{
  const DEFN = "定義（會前寫死；3 個參數：窗口 −1～+3、ATR 倍數 2、ATR 期數 14）：每月最後一個 UTC 日 00:00 開盤價做多 BTC／ETH（各自一筆、每筆 1%）；次月第 3 個 UTC 日收盤平倉（共 4 根日K）；停損＝進場 −2×ATR14（進場前已收盤日K）；1R＝停損距離；無停利；持倉期間資金費率日合計照 fo-daily.json 計入（多單付正費率）。鄰近 4 組：窗口 −2～+2、0～+4；ATR 1.5／2.5。另列：只做 BTC、六幣合併（BTC／ETH／SOL／XRP／BNB／DOGE）、成本 ×1.5／×2、停損滑價 0.3%。來源：Vasileiou 2023 IJBAF 13(3)；反證：Kinateder & Papavassiliou 2019、Ossola 2022。";
  const main = { win: [-1, 3], k: 2 };
  const NEIGH = [["窗口 −2～+2", { win: [-2, 2] }], ["窗口 0～+4", { win: [0, 4] }], ["ATR 1.5 倍", { k: 1.5 }], ["ATR 2.5 倍", { k: 2.5 }]];
  const EXTRA = [["只做 BTC", { cns: ["BTC"] }], ["六幣合併", { cns: SIX }], ["成本 ×1.5", { costMul: 1.5 }], ["成本 ×2", { costMul: 2 }], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  const o = block1("## 名額①：C40 月底月初效應（TOM）做多（BTC＋ETH；原本＝波段A run51 常數）", DEFN, MAIN, main, NEIGH, EXTRA, null);
  const rc = randomCtl(MAIN, 4, 2), nt = nonTomCtl(MAIN, 4, 2); o.ctl = { random: rc, nonTom: { n: nt.n, win: nt.win, avgR: nt.avgR, sumR: nt.sumR }, bhBTC };
  const beatRandom = o.res.ALL.avgR > rc.avg95, beatNonTom = o.res.ALL.avgR > nt.avgR;
  L.push(`對照組（審查表 B.8）：①隨機 4 天窗口 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}（合計R 中位 ${rc.sumMed}、95 分位 ${rc.sum95}）→ 主版 ${o.res.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅" : "沒贏過 95 分位 ❌（＝日期沒有資訊）"}；②非 TOM 期（起日 5／9／13／17／21）同做法 ${nt.n} 筆／${nt.win}%／${nt.avgR}R／合計 ${nt.sumR}R → 主版 ${beatNonTom ? "較好" : "沒比較好 ❌"}；③BTC 單純持有 ${fmtD(TD0)}～${fmtD(TD1)} ${bhBTC}%（TOM 只參與每月 4 天）`);
  L.push(`資金費率：日檔命中 ${FR_HIT} 日、缺 ${FR_MISS} 日（缺以 0 計）`);
  const verdict = o.ok && beatRandom ? "**合格**" : (o.res.OOS.n < 30 || o.res.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(o.judge)} ${o.note}；審查：鄰近 ${o.overfit.n} 組 ${o.overfit.pass} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${o.be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  // 審查表 A
  const v = o.res, v15 = o.extra["成本 ×1.5"].res, kill = [], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (o.be != null && o.be < 1.5) kill.push(`損益兩平 ${o.be} <1.5`); if (!beatRandom) kill.push("沒贏過隨機窗口 95 分位（B.8）"); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (o.month.pos * 2 < o.month.months) fix.push(`按月正月數 ${o.month.pos}/${o.month.months} 不到一半`); if (o.overfit.n && o.overfit.pass * 2 < o.overfit.n) kill.push(`鄰近合格 ${o.overfit.pass}/${o.overfit.n} 不到一半（尖峰）`); if (!o.judge.pass) fix.push("鐵律未過（" + o.judge.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  o.audit = { res, gates: [...kill, ...fix] }; o.verdict = verdict.replace(/\*/g, ""); o.beatRandom = beatRandom;
  L.push(`【審查表】C40 月底月初做多（BTC＋ETH；−1～+3、2×ATR14）：${res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}`, "");
  OUT.exp1 = o; console.log("名額① C40", v.ALL.n, verdict, elapsed());
}

// ===== 名額②：觀察員2 12/15「跌勢硬扛多單」續跌空（日K 引擎；OI 用 fo-daily.json 的名目 OI ÷ 當日收盤換成幣本位）=====
const oiAt = (cn, d) => { const v = (FO.coins[cn] || { oi: {} }).oi?.[d]; return v ? v[0] : NaN; };
if (process.env.MOCK) for (const cn of TOM_COINS) { FO.coins[cn].oi = {}; const r = prng(cn.length * 7); let x = 1e9; for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) { x *= 1 + (r() - 0.5) * 0.06; FO.coins[cn].oi[d] = [Math.round(x), Math.round(x * 1.02)]; } }
let OI_MISS = 0;
function hardShortRaw(cns, P, o = {}) {
  const out = []; const drop = P.drop ?? -0.05, oiThr = P.oi ?? -0.03, k = P.k ?? 1.5, hold = 3, slip = o.stopSlip || 0;
  for (const cn of cns) { const Q = PRE1[cn]; if (!Q) continue; const d = Q.d, E = ema(d.map(b => b.c), 50); let busyUntil = -1;
    for (let i = 55; i < d.length - hold; i++) { if (i <= busyUntil) continue; const b = d[i], day = dk(b.t);
      if (!(b.c < E[i])) continue; if (!(b.c / d[i - 3].c - 1 <= drop)) continue;
      if (!o.noFr) { const f = [0, 1, 2].map(j => frAt(cn, day - j)); if (f.some(x => isNaN(x))) continue; if (!f.every(x => x > 0)) continue; }
      if (!o.noOi) { const a = oiAt(cn, day), z = oiAt(cn, day - 3); if (isNaN(a) || isNaN(z)) { OI_MISS++; continue; } const ac = a / b.c, zc = z / d[i - 3].c; if (!(ac / zc - 1 >= oiThr)) continue; }
      const iE = i + 1, e = d[iE].o, r = k * Q.a[i]; if (!(r > 0) || r / e < 0.002) continue; const st = e + r; let ex = null, tx = null, why = "", legF = 0;
      for (let j = iE; j < iE + hold; j++) { const bb = d[j]; const f = frAt(cn, dk(bb.t)); if (!isNaN(f)) legF += f / 100 * e / r;
        if (bb.h >= st) { ex = Math.max(bb.o, st) * (1 + slip); tx = bb.t + D1; why = "停損"; break; }
        if (o.frExit && j > iE && !isNaN(frAt(cn, dk(bb.t) - 1)) && frAt(cn, dk(bb.t) - 1) < 0) { ex = bb.o; tx = bb.t; why = "費率轉負提前平"; break; }
        if (j === iE + hold - 1) { ex = bb.c; tx = bb.t + D1; why = "3 日到期"; } }
      busyUntil = iE + hold - 1; const legP = (e - ex) / r, costR = tierOf(Q.liq.get(day)) * (o.costMul || 1) * e / r;
      out.push({ cn, t: d[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, state: stateAt(d[iE].t), up: upAt(d[iE].t), cal: new Date(d[iE].t).toISOString().slice(5, 7) }); } }
  return out;
}
{
  const DEFN = "定義（會前寫死；6 個參數：EMA 50、3 日跌幅 −5%、費率連 3 日 >0、幣本位 OI 3 日變化 ≥ −3%、停損 1.5×ATR14、持有 3 日）：日 t 收盤同時成立——①該幣日收 < 自身日線 EMA50；②close_t／close_{t−3} −1 ≤ −5%；③t、t−1、t−2 三日的資金費率日合計皆 >0（多頭仍付費）；④幣本位 OI（名目 OI ÷ 當日收盤）t 對 t−3 變化 ≥ −3%（沒去槓桿）→ t+1 開盤做空；停損＝進場 +1.5×ATR14（t 已收盤）；持有 3 日、第 3 日收盤平倉；空單收正費率計入；同幣持倉中不重複進場。幣池 BTC（OI 2020-10 起）、ETH／SOL（2021-12 起）、XRP／BNB／DOGE（2025-05 起）。鄰近 6 組：跌幅 −4／−6%、OI −2.5／−3.5%、ATR 1.2／1.8。另列（觀察員2 要求的對照）：拿掉費率條件、拿掉 OI 條件、兩者都拿掉（純 3 日跌 −5% 追空）、費率轉負提前平倉版、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。審查員備註：OI 資料可信度有疑（Giagkiozis & Said 2024，12/14 決議所有 OI 規則報告都要註明）。家族查核：與「崩跌日半幅回補失敗空」（R76／run44）、「做空版波段追空新低」（11/06 結案）、C31 只空腿（run49）同屬熊市追空，差別是加了「多頭沒投降」兩個籌碼條件；若拿掉條件③④的對照一樣好＝籌碼條件沒加值、家族結案。";
  L.push("## 名額②：觀察員2 12/15「跌勢硬扛多單」續跌空（六幣；原本＝波段A run51 常數）", "", DEFN, "");
  const P = { drop: -0.05, oi: -0.03, k: 1.5 }, cns = SIX;
  const raw = hardShortRaw(cns, P), v = segT(raw), j = judge(BASE_A, v), be = breakEven(raw);
  const o = { res: v, judge: j, be, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}；OI 缺檔跳過 ${OI_MISS} 次`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("基準" + (j.pass ? " ✅" : " ❌"), v));
  const NEIGH = [["跌幅 −4%", { drop: -0.04 }], ["跌幅 −6%", { drop: -0.06 }], ["OI −2.5%", { oi: -0.025 }], ["OI −3.5%", { oi: -0.035 }], ["ATR 1.2 倍", { k: 1.2 }], ["ATR 1.8 倍", { k: 1.8 }]];
  for (const [nm, q] of NEIGH) { const rr = hardShortRaw(cns, { ...P, ...q }), vv = segT(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["拿掉費率條件", { noFr: true }], ["拿掉 OI 條件", { noOi: true }], ["對照：純 3 日跌 −5% 追空（兩者都拿掉）", { noFr: true, noOi: true }], ["費率轉負提前平倉版", { frExit: true }], ["只做 BTC", { cns: ["BTC"] }], ["成本 ×1.5", { costMul: 1.5 }], ["成本 ×2", { costMul: 2 }], ["停損滑價 +0.3%", { stopSlip: 0.003 }]];
  for (const [nm, q] of EXTRA) { const rr = hardShortRaw(q.cns || cns, P, q), vv = segT(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  const pure = o.extra["對照：純 3 日跌 −5% 追空（兩者都拿掉）"].res.ALL, addVal = v.ALL.avgR > pure.avgR + 0.1; o.addVal = addVal;
  o.ok = j.pass && o.overfit.ok && o.beOK && addVal; o.note = verdictNote(j, v);
  L.push("", `基準 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}）、合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組（審查表 B.8）：純追空（拿掉費率＋OI）${pure.n} 筆／${pure.win}%／${pure.avgR}R vs 主版 ${v.ALL.avgR}R → 籌碼條件${addVal ? "有加值（≥ +0.1R）✅" : "沒加值 ❌（＝家族結案）"}；拿掉費率 ${o.extra["拿掉費率條件"].res.ALL.n} 筆 ${o.extra["拿掉費率條件"].res.ALL.avgR}R、拿掉 OI ${o.extra["拿掉 OI 條件"].res.ALL.n} 筆 ${o.extra["拿掉 OI 條件"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；籌碼加值 ${addVal ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  const v15 = o.extra["成本 ×1.5"].res, kill = [], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (!addVal) kill.push("籌碼條件沒贏過純追空對照（B.8）"); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (o.month.pos * 2 < o.month.months) fix.push(`按月正月數 ${o.month.pos}/${o.month.months} 不到一半`); if (np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  o.audit = { res, gates: [...kill, ...fix] }; o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】跌勢硬扛多單續跌空（EMA50、−5%/3 日、費率 >0×3、OI ≥−3%、1.5ATR、持 3 日）：${res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；OI 資料可信度備註（Giagkiozis & Said 2024）`, "");
  OUT.exp2 = o; console.log("名額② 硬扛空", v.ALL.n, verdict, elapsed());
}

// ===== 統計欄：波段A 停損桶時間停損（4h 引擎，run56 同版）=====
const U19 = LIST19.filter(c => data[c]), UNI19 = { key: "19", list: U19 };
const bD4 = data.BTC.d, bE4 = ema(bD4.map(x => x.c), 50), btcUp4 = new Map(); bD4.forEach((b, i) => btcUp4.set(dk(b.t), b.c > bE4[i]));
const dc = {}; coins.forEach(cn => { const m = new Map(); data[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; });
const rkCache = new Map();
function top(day, U) { const key = U.key + ":" + day; if (rkCache.has(key)) return rkCache.get(key); const sc = []; for (const cn of U.list) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(key, s); return s; }
const okF = (cn, t, U) => btcUp4.get(dk(t) - 1) === true && top(dk(t) - 1, U).has(cn);
const pre = {}; for (const cn of coins) { const c = data[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
const LIQ = {}; for (const cn of coins) LIQ[cn] = liqMap(data[cn].d);
const tieredCost = (cn, t) => tierOf(LIQ[cn].get(dk(t) - 1));
function tradesA(cn, o = {}) {
  const P = pre[cn], c = P.c, a = P.a, out = []; const N = 55, M = 27, stopK = 2, tsN = o.tsN || 0, tsR = 0.5;
  let pos = null;
  for (let i = Math.max(N, 210); i < c.length - 1; i++) {
    const b = c[i];
    if (pos) {
      let ex = null, why = ""; pos.bars++;
      const mfe = (b.h - pos.e) / pos.r; if (mfe > pos.mfe) pos.mfe = mfe; if (pos.first05 == null && mfe >= tsR) pos.first05 = pos.bars; if (pos.first1 == null && mfe >= 1) pos.first1 = pos.bars;
      if (b.l <= pos.st) { ex = Math.min(b.o, pos.st); why = "停損"; }
      else { let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) { ex = b.c; why = "跌破27根低"; } else if (tsN && pos.bars >= tsN && pos.mfe < tsR) { ex = b.c; why = "時間停損"; } }
      if (ex != null) { const gross = (ex - pos.e) / pos.r, costR = pos.cost * pos.e / pos.r; out.push({ cn, t: pos.t, tx: b.t + H4, R: gross - costR, gross, costR, state: stateAt(pos.t), why, bars: pos.bars, mfe: +pos.mfe.toFixed(2), first05: pos.first05, first1: pos.first1 }); pos = null; }
      continue;
    }
    let hi = -Infinity; for (let j = i - N; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(b.c > hi)) continue; if (!(b.c > P.e200[i])) continue;
    const t = c[i + 1].t; if (!okF(cn, t, UNI19)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, cost: tieredCost(cn, t), bars: 0, mfe: -Infinity, first05: null, first1: null };
  }
  return out;
}
const A0 = Math.min(...coins.map(cn => data[cn].h[0].t)) + 60 * D1, A1 = Math.max(...coins.map(cn => data[cn].h.at(-1).t)), ACUT = A0 + SPLIT * (A1 - A0);
const segA = tr => ({ IS: portfolio(tr, A0, ACUT, 5, A1), OOS: portfolio(tr, ACUT, Infinity, 5, A1), ALL: portfolio(tr, A0, Infinity, 5, A1) });
{
  const base = U19.flatMap(cn => tradesA(cn)), vb = segA(base);
  // 先驗證：尾巴（跌破 27 根低）與停損桶在 N 根內曾到 +0.5R 的比例
  const inAll = base.filter(x => x.t >= A0);
  const tail = inAll.filter(x => x.why === "跌破27根低"), stops = inAll.filter(x => x.why === "停損");
  const frac = (arr, N) => arr.length ? +(arr.filter(x => x.first05 != null && x.first05 <= N).length / arr.length * 100).toFixed(1) : null;
  const Ns = [6, 12, 14, 18, 22, 24, 36];
  const pre05 = Object.fromEntries(Ns.map(N => [N, { tail: frac(tail, N), stop: frac(stops, N) }]));
  const medBars = arr => { const v = arr.map(x => x.bars).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  L.push("## 統計欄：波段A 停損桶時間停損（不佔名額；出場研究員 12/14）", "",
    `定義（會前寫死）：波段A 進場後第 N 根 4h 收盤時，若至今最高價都沒碰到 +0.5R，就以該根收盤平倉；碰過 +0.5R 的單照原規則（2ATR 停損／跌破 27 根低）走。N＝18（3 天），鄰近 14／22；另列 6／12／24／36 只看不挑。判準：先驗證尾巴（跌破 27 根低出場）≥90% 在 N 根內曾到 +0.5R；合格＝尾巴合計 ≥ 原本 90%、全期合計R ≥ 原本 90%、回撤不升；過不了就結案。資料：4h 月檔引擎（run56 同版），原本＝波段A 本輪重算，數字與 run51 15 分引擎略有差異。`, "",
    `原本 波段A（4h 引擎重算）：全期 ${vb.ALL.n} 筆／${vb.ALL.win}%／${vb.ALL.avgR}R／回撤 ${vb.ALL.dd}%／合計 ${vb.ALL.sumR}R／一年 ${vb.ALL.perYear}R（樣本內 ${vb.IS.n} 筆 ${vb.IS.avgR}R、樣本外 ${vb.OOS.n} 筆 ${vb.OOS.avgR}R）；出場桶：${byW(vb.ALL)}；持倉中位：尾巴 ${medBars(tail)} 根、停損 ${medBars(stops)} 根`, "",
    `先驗證（曾到 +0.5R 的比例，進場後 N 根內）：${Ns.map(N => `N=${N}：尾巴 ${pre05[N].tail}%／停損桶 ${pre05[N].stop}%`).join("；")}`, "",
    "| 版本 | 筆數 | 勝率 | 平均R | 合計R | 一年R | 回撤 | 停損桶 筆／合計R | 時間停損桶 筆／合計R | 尾巴 筆／合計R（保留%） | 判定 |", "|---|---|---|---|---|---|---|---|---|---|---|");
  const tailSum0 = vb.ALL.byWhy["跌破27根低"]?.sumR ?? 0;
  const rowS = (nm, v, N) => { const st = v.ALL.byWhy["停損"] || { n: 0, sumR: 0 }, ts = v.ALL.byWhy["時間停損"] || { n: 0, sumR: 0 }, tl = v.ALL.byWhy["跌破27根低"] || { n: 0, sumR: 0 }; const keep = tailSum0 > 0 ? +(tl.sumR / tailSum0 * 100).toFixed(0) : null; const ok = N ? (pre05[N]?.tail ?? 0) >= 90 && keep >= 90 && v.ALL.sumR >= 0.9 * vb.ALL.sumR && v.ALL.dd <= vb.ALL.dd + 1e-9 : null; return { line: `| ${nm} | ${v.ALL.n} | ${v.ALL.win}% | ${v.ALL.avgR} | ${v.ALL.sumR} | ${v.ALL.perYear} | ${v.ALL.dd}% | ${st.n}／${st.sumR} | ${ts.n}／${ts.sumR} | ${tl.n}／${tl.sumR}（${keep ?? "—"}%） | ${N ? (ok ? "✅" : "❌") : "原本"} |`, ok, keep }; };
  L.push(rowS("原本", vb, 0).line);
  const res = {}; for (const N of Ns) { const v = segA(U19.flatMap(cn => tradesA(cn, { tsN: N }))); const r = rowS(`N=${N}${N === 18 ? "（主）" : [14, 22].includes(N) ? "（鄰近）" : "（另列）"}`, v, N); L.push(r.line); res[N] = { n: v.ALL.n, win: v.ALL.win, avgR: v.ALL.avgR, sumR: v.ALL.sumR, dd: v.ALL.dd, keep: r.keep, ok: r.ok, IS: v.IS.avgR, OOS: v.OOS.avgR }; }
  const main = res[18], pass = main.ok && (res[14].ok || res[22].ok);
  const why = []; if ((pre05[18].tail ?? 0) < 90) why.push(`尾巴只有 ${pre05[18].tail}% 在 18 根內到過 +0.5R（<90%＝會砍尾巴）`); if ((main.keep ?? 0) < 90) why.push(`尾巴合計只保留 ${main.keep}%`); if (main.sumR < 0.9 * vb.ALL.sumR) why.push(`合計R ${main.sumR} < 原本 ${vb.ALL.sumR} 的 90%`); if (main.dd > vb.ALL.dd) why.push(`回撤 ${main.dd}% > 原本 ${vb.ALL.dd}%`); if (!(res[14].ok || res[22].ok)) why.push("鄰近 14／22 都不過");
  L.push("", `判定：${pass ? "**合格**（可進下一輪名額做完整鐵律＋審查）" : "**結案**"}${why.length ? "；原因：" + why.join("；") : ""}；N=18 樣本內 ${main.IS}R／樣本外 ${main.OOS}R（原本 ${vb.IS.avgR}R／${vb.OOS.avgR}R）`, "",
    `【審查表】波段A 停損桶時間停損（N=18、+0.5R）：${pass ? "再修（統計欄過關、要進名額做完整鐵律）" : "淘汰（統計欄）"} — 觸發關卡：${why.length ? why.join("；") : "無"}`, "");
  OUT.stat = { base: { n: vb.ALL.n, win: vb.ALL.win, avgR: vb.ALL.avgR, sumR: vb.ALL.sumR, dd: vb.ALL.dd, tailSum: tailSum0 }, pre05, res, pass, why };
  console.log("統計欄 時間停損", vb.ALL.n, pass ? "過" : "結案", elapsed());
}

const o1 = OUT.exp1, o2 = OUT.exp2;
L.push(`結論：名額① C40 月底月初做多（BTC＋ETH）：${o1.verdict}／審查表 ${o1.audit.res}（全期 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／一年 ${o1.res.ALL.perYear}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；隨機窗口 95 分位 ${o1.ctl.random.avg95}R、非 TOM ${o1.ctl.nonTom.avgR}R；只做 BTC ${o1.extra["只做 BTC"].res.ALL.n} 筆 ${o1.extra["只做 BTC"].res.ALL.avgR}R、六幣 ${o1.extra["六幣合併"].res.ALL.n} 筆 ${o1.extra["六幣合併"].res.ALL.avgR}R；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R）。名額② 跌勢硬扛多單續跌空：${o2.verdict}／審查表 ${o2.audit.res}（全期 ${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%／一年 ${o2.res.ALL.perYear}R；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R、樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；損益兩平 ${o2.be}；鄰近 ${o2.overfit.pass}/${o2.overfit.n}；共試 ${o2.tried} 組合格 ${o2.passed} 組；純追空對照 ${o2.extra["對照：純 3 日跌 −5% 追空（兩者都拿掉）"].res.ALL.n} 筆 ${o2.extra["對照：純 3 日跌 −5% 追空（兩者都拿掉）"].res.ALL.avgR}R、籌碼加值 ${o2.addVal ? "有" : "無"}；只做 BTC ${o2.extra["只做 BTC"].res.ALL.n} 筆 ${o2.extra["只做 BTC"].res.ALL.avgR}R；成本 ×1.5 ${o2.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o2.extra["成本 ×2"].res.ALL.avgR}R）。統計欄 波段A 時間停損 N=18：${OUT.stat.pass ? "過關、進下一輪名額" : "結案"}（${OUT.stat.why.join("；") || "全過"}）。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report57.md", L.join("\n"));
await fs.writeFile("lab/results57.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
