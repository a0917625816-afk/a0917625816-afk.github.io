// 策略實驗室 第六十輪（12/19 會議決議）
// 名額①（千元帳戶經理 12/18 登記的 C42「RSI(2) 空頭反彈超買做空」；定義照 queue 原文、會前寫死；4 個參數＋1 個上限）：
//   幣池 BTC、ETH、SOL、XRP、BNB、DOGE 永續日K（UTC，只用已收盤K）；條件＝日收 <SMA200 且 RSI(2)（Wilder，收盤）>90；t+1 開盤空；
//   出場＝日收 <SMA5 → 次日開盤平；硬停損＝進場＋1.5×ATR14（原文無停損，為定義 1R 而加）；最長 10 日收盤到期；同幣持倉中不重複；空單收正費率（日檔）計入。
//   鄰近 7 組（會前寫死）：RSI 85／95、出場 SMA3／SMA7、停損 1.0／2.0×ATR、趨勢濾網改 EMA50。另列：原版口徑（無停損、10 日到期；1R 仍以 1.5×ATR 定義）、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。
//   對照（審查表 B.8）：①同幣同期「日收 <SMA200 的隨機日」做空、同筆數、同停損同出場，200 次取 95 分位（主版要贏過才算 RSI 有資訊）；②R100 原版（本輪重算）列旁。
//   判定：鐵律的「原本」＝波段A（run51 常數；空頭期原本基準待董事長裁示，裁示前照舊）；另報 vs 隨機日 95 分位。
// 名額②（千元帳戶經理 12/19 登記的 C43「MAX 彩券效應週頻橫截面」；定義照 queue 原文、會前寫死；5 個參數）：
//   幣池 list19 四十幣（存活者偏差註明）；每週一 00:00 UTC 用已收盤日K 算 MAX＝過去 28 根日K 最大單日收盤報酬；只用前一日 30 日均成交額 ≥1 億U 的幣；
//   主版＝原文方向：排名前 20% 做多（高 MAX）、後 20% 做空（低 MAX）、等權；週一開盤進場、下週一開盤出場（持 7 天，每週換倉）；每筆災難停損 2×ATR14（1R）；成本分級＋費率日檔。
//   鄰近 6 組：回看 21／35 日、分位 15%／25%、停損 1.5／2.5×ATR。另列：只空腿（空低 MAX）、只多腿（多高 MAX）、反方向（股市版）、隨機選幣 200 次 95 分位、成本 ×1.5／×2、停損滑價 0.3%；與 CSMOM（28 日報酬）選幣重疊率。
//   判定：鐵律原本＝波段A（run51 常數；市場中性原本基準待裁示）；另報 vs 隨機選幣 95 分位。
// 補測（不佔名額；12/18 決議）：S1 C1-S 同口徑「每週換倉全池等權空」對照（判定段同 run59 C1-S，2024-05 起）；S2 R100＋棘輪（run59 主版）的「同幣同期 <EMA50 隨機日做空、同停損同棘輪」200 次 95 分位＝為董事長裁示空頭期原本基準預備。
// 偏誤交代（審查表 B）：B1 只用已收盤日K、次日開盤進出；B2/B3 名額① 固定六大幣、名額② list19（只含 2026-11-10 仍在前 40 的幣）；B4 分級成本（前一日 30 日均成交額）＋資金費率日檔（缺以 0 計並報缺檔數）＋停損滑價另列；B6 每題共試組數寫在報告；B7 65／35、參數全用原文整數或常用值、不在樣本內最佳化；B8 對照組（隨機日／隨機選幣、R100 原版、只多／只空／反方向、全池空）；B9 分狀態／分 BTC 在 EMA50 上下。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr, rsi } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, DMONTHS = process.env.MOCK ? 36 : 84, CMONTHS = process.env.MOCK ? (+process.env.MONTHS || 14) : 32, N_COINS = +(process.env.N_COINS || 40);
const RUNS = process.env.MOCK ? 20 : 200;
const D1 = 864e5;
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
function mock(base, dt, months) { let s = [...base].reduce((x, c) => x + c.charCodeAt(0), 7) * 13 + dt % 97; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const n = Math.floor(months * 30 * D1 / dt), out = []; let p = 100; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; for (let i = 0; i < n; i++) { const sg = 0.004 * Math.sqrt(dt / 9e5), o = p, c = o * (1 + (rnd() - 0.5) * 2 * sg + Math.sin(i / 300 + s % 7) * sg * 0.15); out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.5), l: Math.min(o, c) * (1 - rnd() * sg * 0.5), c, v: 1e7 * (1 + rnd() * (rnd() < 0.03 ? 6 : 1)) }); p = c; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const liqMap = d => { const m = new Map(); let s = 0; const q = d.map(b => b.c * b.v); for (let i = 0; i < d.length; i++) { s += q[i]; if (i >= 30) s -= q[i - 30]; if (i >= 29) m.set(dk(d[i].t), s / 30); } return m; };
const med = arr => { const v = [...arr].sort((a, b) => a - b); return v.length ? +(v[Math.floor(v.length / 2)]).toFixed(3) : null; };
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };

// ===== 資料 =====
const SIX = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE"];
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = (process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK"] : CL.list19).slice(0, N_COINS);
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
const oiAt = (cn, d) => { const v = (FO.coins[cn] || { oi: {} }).oi?.[d]; return v ? v[0] : NaN; };
if (process.env.MOCK) for (const cn of new Set([...SIX, ...LIST19])) { FO.coins[cn] = { fr: {}, oi: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)), r2 = prng(cn.length * 7 + cn.charCodeAt(1)); let x = 1e9; for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) { FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03 + Math.sin(d / 9 + cn.charCodeAt(0)) * 0.01).toFixed(4); x *= 1 + (r2() - 0.5) * 0.06; FO.coins[cn].oi[d] = [Math.round(x), Math.round(x * 1.02)]; } }

const DD = {};
for (const cn of SIX) { try { const r = process.env.MOCK ? { k: mock(cn, D1, DMONTHS), miss: 0 } : await binanceK(cn, "1d", DMONTHS); if (r.k.length < 400) { console.log("日K 太短", cn, r.k.length); continue; } DD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("日K 失敗", cn, e.message); } }
console.log("日K 六幣", Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), elapsed());
if (!DD.BTC) throw new Error("沒有 BTC 日K");
const CD = {};
for (const cn of LIST19) { if (DD[cn]) { CD[cn] = { d: DD[cn].d.filter(b => b.t >= Date.now() - CMONTHS * 31 * D1), miss: 0 }; continue; } try { const r = process.env.MOCK ? { k: mock(cn + "c", D1, CMONTHS), miss: 0 } : await binanceK(cn, "1d", CMONTHS); if (r.k.length < 60) { console.log("日K 太短", cn, r.k.length); continue; } CD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("日K 失敗", cn, e.message); } }
console.log("list19 可用", Object.keys(CD).length, elapsed());

// ===== 市場狀態（第十二輪定義）=====
const bD = DD.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14);
const btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const upAt = t => { const u = btcUp.get(dk(t) - 1); return u == null ? "未知" : u ? "BTC>EMA50" : "BTC<EMA50"; };

// ===== 共用：組合統計 =====
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byCoin = {}, byMonth = {}, byYear = {}, byUp = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byCoin, x.cn, x.R); const iso = new Date(x.t).toISOString(); acc(byMonth, iso.slice(0, 7), x.R); acc(byYear, iso.slice(0, 4), x.R); if (x.up) acc(byUp, x.up, x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byCoin: fin(byCoin), byMonth: fin(byMonth), byYear: fin(byYear), byUp: fin(byUp) };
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
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const winLoss = tr => { const w = tr.filter(x => x.R > 0).map(x => x.R), l = tr.filter(x => x.R <= 0).map(x => -x.R); return { avgWin: mean(w), avgLoss: mean(l), ratio: w.length && l.length ? +((mean(w) / mean(l))).toFixed(2) : null }; };
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR ?? "—"}R、一年 ${r.ALL.perYear ?? "—"}R）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const TD0 = Date.parse("2020-01-01T00:00:00Z"), TD1 = Math.max(...Object.values(DD).map(x => x.d.at(-1).t)) + D1, TCUT = TD0 + SPLIT * (TD1 - TD0);
const segT = (tr, mo = 6) => ({ IS: portfolio(tr, TD0, TCUT, mo, TD1), OOS: portfolio(tr, TCUT, Infinity, mo, TD1), ALL: portfolio(tr, TD0, Infinity, mo, TD1) });
const PRE1 = {}; for (const cn of Object.keys(DD)) { const d = DD[cn].d; const c = d.map(b => b.c); PRE1[cn] = { d, c, a: atr(d, 14), e50: ema(c, 50), s200: sma(c, 200), rsi2: rsi(c, 2), s3: sma(c, 3), s5: sma(c, 5), s7: sma(c, 7), liq: liqMap(d), idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}
const OUT = { created: new Date().toISOString(), coins: Object.fromEntries(Object.entries(DD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])), list19: Object.keys(CD) };
const L = ["# 策略實驗室 第六十輪：C42 RSI(2) 空頭反彈超買做空（名額①）＋ C43 MAX 彩券效應週頻橫截面（名額②）＋ 補測（C1-S 每週換倉全池空對照、R100＋棘輪 隨機做空對照）", "",
  `產生時間：${OUT.created}；日K：${Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}（缺 ${v.miss} 月）`).join("、")}；list19 日K ${Object.keys(CD).length} 幣（${CMONTHS} 個月）；名額① 判定段 ${fmtD(TD0)}～${fmtD(TD1)}，樣本內 ${fmtD(TD0)}～${fmtD(TCUT)}／樣本外 ${fmtD(TCUT)}～${fmtD(TD1)}；名額② 判定段見該節；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋資金費率日檔；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。兩個名額的「原本」＝波段A（run51 常數；空頭期／市場中性的原本基準仍待董事長裁示，裁示前照舊）；名額① 另報「vs 隨機日 95 分位」、名額② 另報「vs 隨機選幣 95 分位」。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤日K、次日開盤進出；B2/B3 名額① 固定六大幣、名額② list19（只含 2026-11-10 仍在前 40 的幣，下架幣不在內）；B4 分級成本（前一日 30 日均成交額）＋資金費率日檔（缺以 0 計並報缺檔數）＋停損滑價另列；B6 各題共試組數見統計行；B7 65／35、參數全用原文整數或常用值、不在樣本內最佳化；B8 對照組（隨機日／隨機選幣 200 次 95 分位、R100 原版、只多／只空／反方向、全池空）；B9 分狀態／分 BTC 在 EMA50 上下。", ""];
let FR_MISS = 0, OI_MISS = 0;

// ===== 名額①：C42 RSI(2) 空頭反彈超買做空 =====
function c42(cns, P, o = {}) {
  const thr = P.rsi ?? 90, exitN = P.exitN ?? 5, stopK = P.stopK ?? 1.5, hold = P.hold ?? 10, useEma = !!P.ema50, noStop = !!P.noStop, slip = o.stopSlip || 0, pick = o.pick || null; const out = [];
  for (const cn of cns) { const Q = PRE1[cn]; if (!Q) continue; const d = Q.d, MA = useEma ? Q.e50 : Q.s200, EX = exitN === 3 ? Q.s3 : exitN === 7 ? Q.s7 : Q.s5; let busyUntil = -1;
    for (let i = 210; i < d.length - 3; i++) { if (i <= busyUntil) continue; const b = d[i], day = dk(b.t); if (isNaN(MA[i]) || !(b.c < MA[i])) continue;
      if (pick) { if (!pick[cn] || !pick[cn].has(i)) continue; } else if (!(Q.rsi2[i] > thr)) continue;
      const iE = i + 1, e = d[iE].o, atr0 = Q.a[i], r = stopK * atr0; if (!(r > 0) || r / e < 0.002) continue; const st = e + r; let ex = null, tx = null, why = "", legF = 0, jx = iE;
      for (let j = iE; j < d.length; j++) { const bb = d[j]; const f = frAt(cn, dk(bb.t)); if (isNaN(f)) FR_MISS++; else legF += f / 100 * e / r;
        if (!noStop && bb.h >= st) { ex = Math.max(bb.o, st) * (1 + slip); tx = bb.t + D1; why = "停損"; jx = j; break; }
        if (j >= iE + hold - 1) { ex = bb.c; tx = bb.t + D1; why = `${hold} 日到期`; jx = j; break; }
        if (!isNaN(EX[j]) && bb.c < EX[j] && j + 1 < d.length) { ex = d[j + 1].o; tx = d[j + 1].t; why = `收<SMA${exitN} 次日開盤`; jx = j + 1; break; } }
      if (ex == null) continue;
      busyUntil = jx; const legP = (e - ex) / r, costR = tierOf(Q.liq.get(day)) * (o.costMul || 1) * e / r;
      out.push({ cn, t: d[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, i, state: stateAt(d[iE].t), up: upAt(d[iE].t) }); } }
  return out;
}
// R100 原版（run57／run59 口徑，3 日到期；列旁對照）
function r100(cns, P, o = {}) {
  const out = []; const drop = -0.05, oiThr = -0.03, k = 1.5, hold = P.hold ?? 10, rk = P.rk ?? 1.5, mode = P.mode || "ratchet", slip = o.stopSlip || 0, pick = o.pick || null;
  for (const cn of cns) { const Q = PRE1[cn]; if (!Q) continue; const d = Q.d, E = Q.e50; let busyUntil = -1;
    for (let i = 55; i < d.length - hold - 2; i++) { if (i <= busyUntil) continue; const b = d[i], day = dk(b.t);
      if (!(b.c < E[i])) continue;
      if (pick) { if (!pick[cn] || !pick[cn].has(i)) continue; }
      else { if (!(b.c / d[i - 3].c - 1 <= drop)) continue;
        { const f = [0, 1, 2].map(j => frAt(cn, day - j)); if (f.some(x => isNaN(x))) continue; if (!f.every(x => x > 0)) continue; }
        { const a = oiAt(cn, day), z = oiAt(cn, day - 3); if (isNaN(a) || isNaN(z)) { OI_MISS++; continue; } const ac = a / b.c, zc = z / d[i - 3].c; if (!(ac / zc - 1 >= oiThr)) continue; } }
      const iE = i + 1, e = d[iE].o, atr0 = Q.a[i], r = k * atr0; if (!(r > 0) || r / e < 0.002) continue; let st = e + r; let ex = null, tx = null, why = "", legF = 0, lowest = Infinity;
      for (let j = iE; j < iE + hold; j++) { const bb = d[j]; const dj = dk(bb.t); const f = frAt(cn, dj); if (isNaN(f)) FR_MISS++; else legF += f / 100 * e / r;
        if (bb.h >= st) { ex = Math.max(bb.o, st) * (1 + slip); tx = bb.t + D1; why = st < e + r - 1e-9 ? (st <= e ? "棘輪停損（獲利）" : "棘輪停損（縮損）") : "停損"; break; }
        lowest = Math.min(lowest, bb.l);
        if (j === iE + hold - 1) { ex = bb.c; tx = bb.t + D1; why = `${hold} 日到期`; break; }
        if (mode === "ratchet") st = Math.min(st, lowest + rk * atr0); }
      if (ex == null) continue;
      busyUntil = Q.idx.get(dk(tx)) ?? iE + hold; const legP = (e - ex) / r, costR = tierOf(Q.liq.get(day)) * (o.costMul || 1) * e / r;
      out.push({ cn, t: d[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, i, state: stateAt(d[iE].t), up: upAt(d[iE].t) }); } }
  return out;
}
// 隨機日對照：同幣同筆數，從「符合趨勢條件的日子」隨機抽，跑同一套出場
function randomPick(cns, main, eligible, seed) {
  const r = prng(seed), pick = {};
  for (const cn of cns) { const n = main.filter(x => x.cn === cn).length; if (!n) continue; const pool = eligible(cn); const sel = new Set(); let guard = 0; while (sel.size < Math.min(n, pool.length) && guard++ < 1e5) sel.add(pool[Math.floor(r() * pool.length)]); pick[cn] = sel; }
  return pick;
}
function randomCtl(cns, main, eligible, runFn, seedBase, from, to, mo, endT) {
  const avg = [], dds = [], wins = []; for (let s = 0; s < RUNS; s++) { const rr = runFn({ pick: randomPick(cns, main, eligible, seedBase + s) }); const pp = portfolio(rr, from, to, mo, endT); avg.push(pp.avgR); dds.push(pp.dd); wins.push(pp.win); }
  return { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), ddMed: qq(dds, 0.5), dd05: qq(dds, 0.05), winMed: qq(wins, 0.5), win95: qq(wins, 0.95) };
}
{
  const DEFN = "定義（queue 原文 12/18，會前寫死；4 個參數＋1 個上限）：幣池六大幣永續日K；條件＝日收 <SMA200 且 RSI(2)（Wilder）>90 → t+1 開盤空；出場＝日收 <SMA5 → 次日開盤平；硬停損＝進場＋1.5×ATR14（原文無停損，為定義 1R 而加）；最長 10 日收盤到期；同幣持倉中不重複；空單收正費率（日檔）計入。鄰近 7 組：RSI 85／95、出場 SMA3／SMA7、停損 1.0／2.0×ATR、趨勢濾網改 EMA50。另列：原版口徑（無停損、10 日到期）、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。對照：同幣同期「<SMA200 隨機日」做空 200 次 95 分位、R100 原版列旁。判定：鐵律對波段A 常數；另報 vs 隨機日。家族：空頭反彈做空（11/06 第十五輪 4h 版已結案；本題是日K 均值回歸版）。";
  L.push("## 名額①：C42 RSI(2) 空頭反彈超買做空（六幣日K；原本＝波段A run51 常數；另比隨機日 95 分位）", "", DEFN, "");
  const cns = SIX.filter(c => PRE1[c]), P = { rsi: 90, exitN: 5, stopK: 1.5, hold: 10 };
  const raw = c42(cns, P), v = segT(raw), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  const eligible = cn => { const Q = PRE1[cn], out = []; for (let i = 210; i < Q.d.length - 3; i++) if (!isNaN(Q.s200[i]) && Q.d[i].c < Q.s200[i]) out.push(i); return out; };
  const rc = randomCtl(cns, raw, eligible, o => c42(cns, P, o), 6000, TD0, Infinity, 6, TD1); const beatRandom = v.ALL.avgR > rc.avg95;
  const r100o = r100(cns, { mode: "time", hold: 3 }), vo = segT(r100o);
  const o = { res: v, judge: j, be, wl, ctl: rc, r100: vo, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `主版：全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分 BTC：${byU(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}；費率缺檔 ${FR_MISS} 日`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("R100 原版 3 日（列旁對照，本輪重算）", vo), rowT(`主版 RSI(2)>90／SMA200／SMA5 出場／1.5×ATR${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機日）" : "（沒贏過隨機日）"}`, v));
  const NEIGH = [["RSI 85", { rsi: 85 }], ["RSI 95", { rsi: 95 }], ["出場 SMA3", { exitN: 3 }], ["出場 SMA7", { exitN: 7 }], ["停損 1.0×ATR", { stopK: 1.0 }], ["停損 2.0×ATR", { stopK: 2.0 }], ["趨勢濾網 EMA50", { ema50: true }]];
  for (const [nm, q] of NEIGH) { const rr = c42(cns, { ...P, ...q }), vv = segT(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["原版口徑（無停損、10 日到期）", { P: { ...P, noStop: true } }], ["只做 BTC", { cns: ["BTC"] }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = c42(q.cns || cns, q.P || P, q.o || {}), vv = segT(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 1; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組（審查表 B.8）：<SMA200 隨機日同筆數 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}%、最好 5 分位 ${rc.dd05}% → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（RSI(2)>90 有資訊）" : "沒贏過 95 分位 ❌（RSI(2) 沒資訊，賺或虧的只是空頭期做空本身）"}；R100 原版 ${vo.ALL.n} 筆／${vo.ALL.avgR}R／合計 ${vo.ALL.sumR}R（同為空頭期做空家族）；11/06 第十五輪 4h「反彈到壓力再空」已結案（A、B 版都不合格）`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機日對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機日 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C42 RSI(2) 空頭反彈超買做空（90／SMA200／SMA5／1.5×ATR）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；原文（ES 期貨）無成本無樣本外＝可信度低已列明；本題是空頭期策略，「原本＝波段A 常數」的結構性問題同 run59`, "");
  OUT.exp1 = o; console.log("名額① C42", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}

// ===== 名額②：C43 MAX 彩券效應週頻橫截面（list19）=====
const PREC = {}; for (const cn of Object.keys(CD)) { const d = CD[cn].d; PREC[cn] = { d, a: atr(d, 14), liq: liqMap(d), idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
const UC = Object.keys(PREC);
const firstMonday = (need, frReq) => { const d0 = dk(TD0), d1 = dk(TD1); for (let d = d0; d < d1; d++) { if (new Date(d * D1).getUTCDay() !== 1) continue; const k = UC.filter(cn => { const i = PREC[cn].idx.get(d); return i != null && i >= 30 && (!frReq || !isNaN(frAt(cn, d - 1))); }).length; if (k >= Math.min(need, UC.length)) return d; } return dk(TD0); };
const M_START = firstMonday(10, false), F_START = firstMonday(10, true);
const TM0 = M_START * D1, TM1 = TD1, TMC = TM0 + SPLIT * (TM1 - TM0);
const segM = (tr, mo = 40) => ({ IS: portfolio(tr, TM0, TMC, mo, TM1), OOS: portfolio(tr, TMC, Infinity, mo, TM1), ALL: portfolio(tr, TM0, Infinity, mo, TM1) });
// 週頻橫截面引擎：metricFn(cn, d, i) 由小到大排序；mode：雙（多高空低）／空（空低）／多（多高）／反（多低空高）／全空；weeklyReset＝每週一開盤全部平倉再進
function weekly(P, o = {}) {
  const q = P.q ?? 0.20, stopK = P.stopK ?? 2, liqMin = P.liq ?? 100e6, mode = P.mode || "雙", slip = o.stopSlip || 0, rnd = o.rnd || null, start = P.start ?? M_START, metric = P.metric, reset = P.weeklyReset !== false, frReq = !!P.frReq;
  const out = [], pos = {}; let stoppedWeek = new Set(), targets = null; const weeks = []; const picks = [];
  const close = (cn, ex, tx, why) => { const p = pos[cn]; const sgn = p.side === "多" ? 1 : -1; const legP = sgn * (ex - p.e) / p.r, legF = (p.side === "多" ? -1 : 1) * p.fund / 100 * p.e / p.r, costR = p.cost * (o.costMul || 1) * p.e / p.r; const tr = { cn, t: p.t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: p.side, state: p.state, up: p.up, wk: p.wk }; out.push(tr); p.wkRef.R.push(tr.R); delete pos[cn]; };
  const dEnd = dk(TM1);
  for (let d = start; d <= dEnd; d++) {
    const isMon = new Date(d * D1).getUTCDay() === 1;
    if (isMon || targets == null) {
      stoppedWeek = new Set(); const cand = [];
      for (const cn of UC) { const Q = PREC[cn], i = Q.idx.get(d); if (i == null || i < 30) continue; const liq = Q.liq.get(d - 1); if (!(liq >= liqMin)) continue; if (frReq && isNaN(frAt(cn, d - 1))) continue; const m = metric ? metric(cn, d, i) : 0; if (isNaN(m)) continue; if (!(Q.a[i - 1] > 0)) continue; cand.push([cn, m]); }
      cand.sort((a, b) => a[1] - b[1]); targets = {}; const wkRef = { d, k: 0, R: [] }; weeks.push(wkRef);
      if (cand.length >= 5) { const k = Math.max(1, Math.floor(cand.length * q)); wkRef.k = k; const names = cand.map(x => x[0]);
        if (mode === "全空") { for (const cn of names) targets[cn] = "空"; wkRef.k = names.length; }
        else if (rnd) { const pool = [...names]; const take = () => pool.splice(Math.floor(rnd() * pool.length), 1)[0]; const nl = mode === "雙" || mode === "反" || mode === "多" ? k : 0, ns = mode === "雙" || mode === "反" || mode === "空" ? k : 0; for (let j = 0; j < nl && pool.length; j++) targets[take()] = "多"; for (let j = 0; j < ns && pool.length; j++) targets[take()] = "空"; wkRef.k = nl + ns; }
        else { const lo = names.slice(0, k), hi = names.slice(-k); if (mode === "雙") { for (const cn of hi) targets[cn] = "多"; for (const cn of lo) targets[cn] = "空"; wkRef.k = 2 * k; } else if (mode === "空") { for (const cn of lo) targets[cn] = "空"; } else if (mode === "多") { for (const cn of hi) targets[cn] = "多"; } else if (mode === "反") { for (const cn of lo) targets[cn] = "多"; for (const cn of hi) targets[cn] = "空"; wkRef.k = 2 * k; } picks.push({ d, lo, hi, names }); } }
      for (const cn of Object.keys(pos)) { if (reset || targets[cn] !== pos[cn].side) { const i = PREC[cn].idx.get(d); if (i == null) { const dd = PREC[cn].d, last = dd[dd.length - 1]; close(cn, last.c, last.t + D1, "資料結束"); continue; } close(cn, PREC[cn].d[i].o, d * D1, "換倉"); } }
      for (const [cn, sd] of Object.entries(targets)) { if (pos[cn] || stoppedWeek.has(cn)) continue; const Q = PREC[cn], i = Q.idx.get(d); if (i == null || i < 30) continue; const b = Q.d[i], a = Q.a[i - 1]; const r = stopK * a, e = b.o; if (!(r > 0) || r / e < 0.002) continue; pos[cn] = { side: sd, e, r, st: sd === "多" ? e - r : e + r, t: b.t, d, fund: 0, cost: tierOf(Q.liq.get(d - 1)), state: stateAt(b.t), up: upAt(b.t), wk: d, wkRef }; }
    }
    for (const cn of Object.keys(pos)) { const p = pos[cn], Q = PREC[cn], i = Q.idx.get(d); if (i == null) continue; const b = Q.d[i]; const f = frAt(cn, d); if (!isNaN(f)) p.fund += f; else FR_MISS++; if (p.side === "多" ? b.l <= p.st : b.h >= p.st) { const ex0 = p.side === "多" ? Math.min(b.o, p.st) : Math.max(b.o, p.st); const ex = p.side === "多" ? ex0 * (1 - slip) : ex0 * (1 + slip); close(cn, ex, b.t + D1, "停損"); stoppedWeek.add(cn); } }
  }
  for (const cn of Object.keys(pos)) { const dd = PREC[cn].d, last = dd[dd.length - 1]; close(cn, last.c, last.t + D1, "資料結束"); }
  const wk = weeks.filter(w => w.k > 0 && w.R.length); const basket = wk.map(w => w.R.reduce((a, b) => a + b, 0) / w.k); const bw = basket.filter(x => x > 0).length;
  return { raw: out, picks, basket: { weeks: wk.length, avgR: mean(basket), win: wk.length ? +(bw / wk.length * 100).toFixed(1) : null, sumR: +(basket.reduce((a, b) => a + b, 0)).toFixed(2), kAvg: mean(wk.map(w => w.k)) } };
}
const maxMetric = look => (cn, d, i) => { const dd = PREC[cn].d; if (i < look + 1) return NaN; let m = -Infinity; for (let j = i - look; j < i; j++) m = Math.max(m, dd[j].c / dd[j - 1].c - 1); return m; };
const momMetric = look => (cn, d, i) => { const dd = PREC[cn].d; if (i < look + 1) return NaN; return dd[i - 1].c / dd[i - 1 - look].c - 1; };
{
  const DEFN = "定義（queue 原文 12/19，會前寫死；5 個參數：回看 28 日、分位 20%、停損 2×ATR14、成交額 ≥1 億U、週頻）：每週一 00:00 UTC 用已收盤日K 算 MAX＝過去 28 根日K 最大單日收盤報酬；只用前一日 30 日均成交額 ≥1 億U 的幣（可排序 <5 檔當週不開）；主版＝原文方向：排名前 20% 做多（高 MAX）、後 20% 做空（低 MAX）、等權；週一開盤進場、下週一開盤出場（持 7 天、每週換倉、成本每週進出各一次）；每筆災難停損 2×ATR14（前一日 ATR；日K 觸及即出，停損後當週不再進）；費率日合計計入。鄰近 6 組：回看 21／35 日、分位 15%／25%、停損 1.5／2.5×ATR。另列：只空腿（空低 MAX）、只多腿（多高 MAX）、反方向（股市版，只當對照）、隨機選幣（同週同檔數同方向、同停損，200 次 95 分位）、成本 ×1.5／×2、停損滑價 0.3%。另報每週籃子R、與 CSMOM（28 日報酬）選幣重疊率。判定：鐵律對波段A 常數（市場中性原本基準待裁示）；另報 vs 隨機選幣。家族：橫截面週頻（C2／C7／C10／C18 已結案；MAX 若與 CSMOM 重疊率 >0.7 併入動能家族）。";
  L.push(`## 名額②：C43 MAX 彩券效應週頻橫截面（list19 ${UC.length} 幣；判定段 ${fmtD(TM0)}～${fmtD(TM1)}，樣本內 ${fmtD(TM0)}～${fmtD(TMC)}／樣本外 ${fmtD(TMC)}～${fmtD(TM1)}；原本＝波段A run51 常數）`, "", DEFN, "");
  const P = { q: 0.20, stopK: 2, liq: 100e6, mode: "雙", metric: maxMetric(28), look: 28 };
  const main = weekly(P), raw = main.raw, v = segM(raw), j = judge(BASE_A, v), be = breakEven(raw);
  const legs = x => `（費率腿 ${mean(x.map(t => t.legF)) ?? "—"}R、價格腿 ${mean(x.map(t => t.legP)) ?? "—"}R／筆）`;
  const sideStat = x => { const o = {}; for (const s of ["多", "空"]) { const a = x.filter(t => t.side === s); o[s] = a.length ? `${a.length} 筆／${(a.filter(t => t.R > 0).length / a.length * 100).toFixed(0)}%／${mean(a.map(t => t.R))}R` : "0 筆"; } return `多腿 ${o["多"]}、空腿 ${o["空"]}`; };
  const o = { res: v, judge: j, be, basket: main.basket, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；${legs(raw)}；${sideStat(raw)}；每週籃子：${main.basket.weeks} 週、平均每檔 ${main.basket.avgR}R、週勝率 ${main.basket.win}%、合計 ${main.basket.sumR}R、每週平均 ${main.basket.kAvg} 檔；出場桶：${byW(v.ALL)}；分 BTC：${byU(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("主版 多高 MAX／空低 MAX 前後 20%" + (j.pass ? " ✅" : " ❌"), v));
  const NEIGH = [["回看 21 日", { metric: maxMetric(21) }], ["回看 35 日", { metric: maxMetric(35) }], ["分位 15%", { q: 0.15 }], ["分位 25%", { q: 0.25 }], ["停損 1.5×ATR", { stopK: 1.5 }], ["停損 2.5×ATR", { stopK: 2.5 }]];
  for (const [nm, q] of NEIGH) { const rr = weekly({ ...P, ...q }), vv = segM(rr.raw), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), basket: rr.basket }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr.raw)}；籃子每檔 ${rr.basket.avgR}R／週勝率 ${rr.basket.win}%；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["只空腿（空低 MAX）", { P: { ...P, mode: "空" } }], ["只多腿（多高 MAX）", { P: { ...P, mode: "多" } }], ["反方向（多低 MAX／空高 MAX，股市版對照）", { P: { ...P, mode: "反" } }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = weekly(q.P || P, q.o || {}), vv = segM(rr.raw), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), basket: rr.basket }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr.raw)}；${legs(rr.raw)}；${sideStat(rr.raw)}；籃子每檔 ${rr.basket.avgR}R；分 BTC ${byU(vv.ALL)}）`, vv)); }
  // 隨機選幣對照（雙腿同檔數）＋只空腿隨機
  const rndCtl = (mode, seed) => { const avg = [], bsk = []; for (let s = 0; s < RUNS; s++) { const rr = weekly({ ...P, mode }, { rnd: prng(seed + s) }); const pp = portfolio(rr.raw, TM0, Infinity, 40, TM1); avg.push(pp.avgR); bsk.push(rr.basket.avgR ?? 0); } return { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), bskMed: qq(bsk, 0.5), bsk95: qq(bsk, 0.95) }; };
  const rc = rndCtl("雙", 6100), rcS = rndCtl("空", 6300); o.ctl = rc; o.ctlShort = rcS; const beatRandom = v.ALL.avgR > rc.avg95; const vS = o.extra["只空腿（空低 MAX）"].res; const shortBeat = vS.ALL.avgR > rcS.avg95;
  // 與 CSMOM 重疊率
  const mom = weekly({ ...P, metric: momMetric(28) }); const ov = []; const mp = new Map(mom.picks.map(p => [p.d, p])); for (const p of main.picks) { const m = mp.get(p.d); if (!m) continue; const inter = (a, b) => a.filter(x => b.includes(x)).length; const u = p.hi.length + p.lo.length; if (u) ov.push((inter(p.hi, m.hi) + inter(p.lo, m.lo)) / u); } o.momOverlap = mean(ov);
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 2; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom; o.shortBeat = shortBeat;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 2）、鐵律合格 ${npAll} 組；鄰近 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）；費率缺檔累計 ${FR_MISS} 日；與 CSMOM（28 日報酬）選幣重疊率 ${o.momOverlap == null ? "—" : Math.round(o.momOverlap * 100) + "%"}${o.momOverlap > 0.7 ? "（>70%＝併入動能家族、不另上線）" : ""}`);
  L.push(`對照組（審查表 B.8）：隨機選幣（雙腿同檔數）${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05} → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（MAX 排序有資訊）" : "沒贏過 95 分位 ❌（MAX 排序沒資訊）"}；只空腿 ${vS.ALL.n} 筆 ${vS.ALL.avgR}R vs 隨機空 95 分位 ${rcS.avg95}R → ${shortBeat ? "贏過 ✅" : "沒贏過 ❌"}；只多腿 ${o.extra["只多腿（多高 MAX）"].res.ALL.avgR}R；反方向 ${o.extra["反方向（多低 MAX／空高 MAX，股市版對照）"].res.ALL.avgR}R（主版與反方向一正一負才代表方向有資訊）`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機選幣對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）。注意：list19 存活者偏差（只含 2026-11-10 仍在前 40 的幣）＝多腿偏「有利」（歸零幣不在池）、空腿偏「不利」；原文 523 幣含大量小幣、無成本無樣本外，結果要打折看。`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機選幣 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C43 MAX 彩券效應週頻橫截面（28 日／20%／2×ATR／≥1 億U）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；存活者偏差（list19）列明；市場中性「原本」基準待裁示`, "");
  OUT.exp2 = o; console.log("名額② C43", v.ALL.n, verdict, "贏隨機", beatRandom, "只空腿贏隨機", shortBeat, elapsed());
}

// ===== 補測 S1：C1-S 同口徑「每週換倉全池等權空」對照（判定段同 run59 C1-S）=====
{
  const TC0 = F_START * D1, TCC = TC0 + SPLIT * (TM1 - TC0);
  const seg = tr => ({ IS: portfolio(tr, TC0, TCC, 40, TM1), OOS: portfolio(tr, TCC, Infinity, 40, TM1), ALL: portfolio(tr, TC0, Infinity, 40, TM1) });
  const rr = weekly({ q: 0.333, stopK: 2, liq: 100e6, mode: "全空", metric: null, start: F_START, frReq: true, weeklyReset: true }), v = seg(rr.raw);
  const rh = weekly({ q: 0.333, stopK: 2, liq: 100e6, mode: "全空", metric: null, start: F_START, frReq: true, weeklyReset: false }), vh = seg(rh.raw);
  const C1S = { n: 427, avgR: 0.154, dd: 24.2, sumR: 65.55, perYear: 25.5, basket: 0.065 };
  L.push(`## 補測 S1：C1-S 同口徑「每週換倉全池等權空」對照（list19、費率池同 run59、判定段 ${fmtD(TC0)}～${fmtD(TM1)}；不佔名額）`, "",
    "定義：run59 的「全池等權空」是續抱口徑（回撤 48.7%，不能跟週換倉的 C1-S 比）。本輪改成每週一開盤全部平倉再全部重空（成本每週進出各一次）、停損 2×ATR、費率計入；另列續抱版重算。對照意義：C1-S 主版（run59 常數 427 筆 +0.154R／籃子每檔 +0.065R）要贏過「每週換倉全池空」才代表費率排序有加值，不是只要做空就賺。", "",
    ...HDR, rowT("C1-S 主版（run59 常數）", { IS: { win: 52.7, avgR: 0.121, dd: 24.2, n: 300 }, OOS: { win: 55.9, avgR: 0.23, dd: 12.5, n: 127 }, ALL: { win: 53.6, avgR: 0.154, dd: 24.2, n: 427, sumR: 65.55, perYear: 25.5 } }), rowT("每週換倉全池等權空（本輪）", v), rowT("續抱全池等權空（run59 口徑重算）", vh), "",
    `結論（統計）：每週換倉全池空 ${v.ALL.n} 筆／${v.ALL.avgR}R／回撤 ${v.ALL.dd}%／籃子每檔 ${rr.basket.avgR}R、週勝率 ${rr.basket.win}%；C1-S 主版 +0.154R／籃子 +0.065R → C1-S ${0.154 > v.ALL.avgR ? "贏過" : "沒贏過"}同口徑全池空（平均R）${0.065 > (rr.basket.avgR ?? 0) ? "、籃子也贏" : "、籃子沒贏"}；分 BTC：${byU(v.ALL)}；分狀態：${bySt(v.ALL)}。此結果只用來補 run59 C1-S 的 B.8 對照，不改 C1-S 判定（仍是「登記候選、等基準裁示」）。`, "");
  OUT.stat1 = { weekly: v, hold: vh, basket: rr.basket, c1sBeats: 0.154 > v.ALL.avgR };
  console.log("補測 S1 全池空", v.ALL.n, v.ALL.avgR, elapsed());
}

// ===== 補測 S2：R100＋棘輪 隨機做空對照（為董事長裁示預備）=====
{
  const cns = SIX.filter(c => PRE1[c]), P = { mode: "ratchet", hold: 10, rk: 1.5 };
  const main = r100(cns, P), v = segT(main);
  const eligible = cn => { const Q = PRE1[cn], out = []; for (let i = 55; i < Q.d.length - 12; i++) if (!isNaN(Q.e50[i]) && Q.d[i].c < Q.e50[i]) out.push(i); return out; };
  const rc = randomCtl(cns, main, eligible, o => r100(cns, P, o), 6500, TD0, Infinity, 6, TD1); const beat = v.ALL.avgR > rc.avg95;
  const rcOOS = randomCtl(cns, main, eligible, o => r100(cns, P, o), 6700, TCUT, Infinity, 6, TD1); const beatOOS = v.OOS.avgR > rcOOS.avg95;
  L.push("## 補測 S2：R100＋ATR 棘輪（run59 主版）vs 同幣同期「<EMA50 隨機日做空、同停損同棘輪」200 次（為「空頭期原本基準」裁示預備；不佔名額）", "",
    `主版重算：${v.ALL.n} 筆／${v.ALL.win}%／${v.ALL.avgR}R／回撤 ${v.ALL.dd}%（樣本內 ${v.IS.n} 筆 ${v.IS.avgR}R、樣本外 ${v.OOS.n} 筆 ${v.OOS.avgR}R）；OI 缺檔跳過 ${OI_MISS} 次`, "",
    `隨機日對照（全期）${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}%、最好 5 分位 ${rc.dd05}% → 主版 ${v.ALL.avgR}R ${beat ? "贏過 95 分位 ✅" : "沒贏過 95 分位 ❌"}；樣本外段 ${rcOOS.runs} 次：95 分位 ${rcOOS.avg95} → 主版樣本外 ${v.OOS.avgR}R ${beatOOS ? "贏過 ✅" : "沒贏過 ❌"}`, "",
    `結論（統計）：若董事長同意「空頭期原本＝同幣同期隨機進場同停損同持有 95 分位」，R100＋棘輪${beat && beatOOS ? "在全期與樣本外都贏過隨機＝籌碼條件（費率連 3 日 >0、OI 不縮）有資訊" : beat || beatOOS ? "只有一段贏過隨機＝證據不穩" : "連隨機做空都沒贏過＝籌碼條件沒資訊，裁示通過也不該上線"}；此結果只供裁示參考，裁示前維持「登記候選、不上線」。`, "");
  OUT.stat2 = { main: v, ctl: rc, ctlOOS: rcOOS, beat, beatOOS };
  console.log("補測 S2 R100 隨機對照", beat, beatOOS, elapsed());
}

const o1 = OUT.exp1, o2 = OUT.exp2, s1 = OUT.stat1, s2 = OUT.stat2;
L.push(`結論：名額① C42 RSI(2) 空頭反彈做空：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs 隨機日 95 分位 ${o1.ctl.avg95}R ${o1.beatRandom ? "贏過" : "沒贏過"}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R；原版無停損口徑 ${o1.extra["原版口徑（無停損、10 日到期）"].res.ALL.avgR}R；R100 原版 ${o1.r100.ALL.avgR}R）。名額② C43 MAX 週頻橫截面：${o2.verdict}／審查表 ${o2.audit.res}（${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%／合計 ${o2.res.ALL.sumR}R／一年 ${o2.res.ALL.perYear}R；籃子每檔 ${o2.basket.avgR}R；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R、樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；損益兩平 ${o2.be}；鄰近 ${o2.overfit.pass}/${o2.overfit.n}；共試 ${o2.tried} 組合格 ${o2.passed} 組；隨機選幣 95 分位 ${o2.ctl.avg95}R ${o2.beatRandom ? "贏過" : "沒贏過"}；只空腿 ${o2.extra["只空腿（空低 MAX）"].res.ALL.avgR}R（vs 隨機空 ${o2.ctlShort.avg95}R ${o2.shortBeat ? "贏" : "沒贏"}）；只多腿 ${o2.extra["只多腿（多高 MAX）"].res.ALL.avgR}R；反方向 ${o2.extra["反方向（多低 MAX／空高 MAX，股市版對照）"].res.ALL.avgR}R；成本 ×2 ${o2.extra["成本 ×2"].res.ALL.avgR}R；CSMOM 重疊率 ${o2.momOverlap == null ? "—" : Math.round(o2.momOverlap * 100) + "%"}）。補測 S1：每週換倉全池空 ${s1.weekly.ALL.n} 筆 ${s1.weekly.ALL.avgR}R／回撤 ${s1.weekly.ALL.dd}% → C1-S +0.154R ${s1.c1sBeats ? "贏過" : "沒贏過"}同口徑全池空。補測 S2：R100＋棘輪 ${s2.main.ALL.avgR}R vs 隨機日 95 分位 ${s2.ctl.avg95}R（全期${s2.beat ? "贏" : "沒贏"}、樣本外${s2.beatOOS ? "贏" : "沒贏"}）。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report60.md", L.join("\n"));
await fs.writeFile("lab/results60.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
