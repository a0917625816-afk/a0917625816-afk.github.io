// 策略實驗室 第六十四輪（12/23 會議決議）
// 名額①（千元帳戶經理 12/22 登記的 C47「美國假日前漂移做多」；定義照 queue 原文、會前寫死；3 個參數：假日表、持有 2 日、注意力版 N=10）：
//   幣池＝BTC（原文；2018-01 起：2018-01～2019-08 用 Binance 現貨 BTCUSDT 日K、2019-09 起用 USDT 永續日K，兩段只用收盤／開高低、成本都用最低檔 0.14%）；另列 ETH、SOL（永續日K）與三幣合計（同日高度相關，判讀以 BTC 為主）。
//   假日表＝NYSE 休市日（事先公布、不偷看未來）：元旦、MLK、總統日、耶穌受難日、陣亡將士、六月節（2022 起）、獨立日、勞動節、感恩節、聖誕；週六不補、週日補週一（NYSE 規則）；另加 2025-01-09 卡特國喪休市。
//   主版＝假日 D 當天 UTC 00:00 開盤（＝D−1 收盤）做多、D+1 收盤（＝D+2 00:00）出場；硬停損＝進場 −1.5×日ATR14（ATR 用 D−1 已收盤資料）＝1R（日K 低點觸發、停損價出，跳空以開盤出；停損滑價 +0.5% 另列）。
//   注意力版＝D−1 已收盤日K 收盤 > 前 10 日（D−11～D−2）最高收盤才進，其餘同主版。
//   鄰近 7 組（會前寫死）：持 1 日（D 收盤出）、持 3 日（D+2 收盤出）、停損 ×0.5／×0.75／×1.25／×1.5、提早一天（D−1 開盤進、D+1 收盤出＝持 3 日）；注意力版 N=5／N=20 另列。
//   另列：ETH、SOL、三幣合計、做空鏡像（同日做空）、成本 ×1.5／×2、停損滑價 +0.5%、只 BTC<EMA50／>EMA50、聖誕＋元旦 vs 其他假日、按年／按月／分狀態。
//   對照（審查表 B.8）：①同持有 2 日、同停損、從「非假日」隨機抽同筆數 200 次 95 分位（證明是「假日」有資訊、不是「BTC 長期上漲」）；②全部非假日 2 日持有平均（BTC 單純持有基準）；③做空鏡像。
//   費率：fo-daily（BTC／ETH 2020-01 起、SOL 2020-09 起；之前以 0 計並報缺費率筆數）。
// 補測（不佔名額，統計欄 S1）：「熊市大漲日隔日」統計——BTC／ETH／SOL 日收 <EMA50 且當日漲 ≥+5%（鄰近 +4%／+6%）之後 1 日、3 日報酬分布、以及按當日 OI 日變化（fo-daily）正負分桶；只報數字，不做策略（R52 軋空反彈反手空家族 12/01 已結案；今日 12/22 UTC BTC +6.5% 是即時案例）。
// 偏誤交代（審查表 B）：B1 只用已收盤日K、D 日 00:00 開盤進、收盤或停損價出；B2 單幣大幣無下架問題；B3 不適用（無幣池選擇）；B4 分級成本（BTC／ETH 0.14%、SOL 以當時 30 日均成交額分級）＋逐筆費率＋停損滑價另列；B6 共試組數寫在報告；B7 65／35、參數全用原文（持 2 日、N=10、1.5ATR）不在樣本內最佳化；B8 隨機非假日對照＋做空鏡像＋全日基準；B9 分狀態／分 BTC 在 EMA50 上下／按年／按假日類別。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
//   判定原本＝波段A（run51 常數；事件型／日曆型原本基準待董事長裁示，裁示前照舊）。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, DMONTHS = process.env.MOCK ? +(process.env.MONTHS || 14) : 96, RUNS = process.env.MOCK ? 20 : 200;
const D1 = 864e5;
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
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 10 || isNaN(+x[0])) continue; out.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], q: +x[7], tb: +x[9] }); } return out; };
function ymList(months) { const now = new Date(), out = []; for (let k = months; k >= 1; k--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); return out; }
async function pool(items, fn, conc = 4) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: conc }, w)); }
const BV = "https://data.binance.vision/data";
async function binanceK(sym, iv, yms, market = "futures/um", conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${market}/monthly/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k64-${market.replace("/", "-")}-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", market, sym, iv, ym, e.message); } }, conc); return { k: parts.flatMap(p => p || []), miss }; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, days, drift = 0) { const r = prng(seed); const out = []; let p = 1 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - days * D1; for (let i = 0; i < days; i++) { const o = p; const ch = (r() - 0.5) * 0.08 + drift; const c = o * (1 + ch); const q = 2.5e9 * (0.4 + r() * 1.2); const v = q / o; out.push({ t: t0 + i * D1, o, h: Math.max(o, c) * (1 + r() * 0.03), l: Math.min(o, c) * (1 - r() * 0.03), c, v, q, tb: v * (0.35 + r() * 0.3) }); p = c; } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const median = arr => { const v = [...arr].sort((a, b) => a - b); return v.length ? +(v[Math.floor(v.length / 2)]).toFixed(3) : null; };
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };

// ===== 資料 =====
const COINS = ["BTC", "ETH", "SOL"];
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
const oiAt = (cn, d) => { const v = ((FO.coins[cn] || {}).oi || {})[d]; return v ? v[0] : NaN; };
if (process.env.MOCK) for (const cn of COINS) { FO.coins[cn] = { fr: {}, oi: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)); for (let d = dk(Date.now()) - 3000; d < dk(Date.now()); d++) { FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); FO.coins[cn].oi[d] = [1e9 * (0.8 + r() * 0.4)]; } }
const OD = {};
for (const cn of COINS) {
  try {
    let k, miss = 0;
    if (process.env.MOCK) { k = mock(cn.charCodeAt(0) * 7 + cn.length, DMONTHS * 30, 0.0005); }
    else {
      const yms = ymList(DMONTHS); const fut = await binanceK(cn + "USDT", "1d", yms); k = fut.k; miss = fut.miss;
      if (cn === "BTC") { const firstFut = k.length ? k[0].t : Infinity; const spotYms = yms.filter(ym => Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1) < firstFut); const sp = await binanceK("BTCUSDT", "1d", spotYms, "spot"); const spK = sp.k.filter(x => x.t < firstFut); OD.spotBars = spK.length; k = [...spK, ...k]; }
    }
    k.sort((a, b) => a.t - b.t); const seen = new Set(); k = k.filter(x => { const d = dk(x.t); if (seen.has(d)) return false; seen.add(d); return true; });
    if (k.length < 300) { console.log("日K 太短", cn, k.length); continue; } OD[cn] = { d: k, miss };
  } catch (e) { console.log("日K 失敗", cn, e.message); }
}
const spotBars = OD.spotBars || 0; delete OD.spotBars;
console.log("幣池", Object.entries(OD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), "BTC 現貨補段", spotBars, "根", elapsed());
if (!OD.BTC) throw new Error("沒有 BTC 日K");

// ===== 市場狀態（第十二輪定義）=====
const bD = OD.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14);
const btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const upAt = t => { const u = btcUp.get(dk(t) - 1); return u == null ? "未知" : u ? "BTC>EMA50" : "BTC<EMA50"; };

// ===== NYSE 休市日（事先規則）=====
const EASTER = { 2017: "04-16", 2018: "04-01", 2019: "04-21", 2020: "04-12", 2021: "04-04", 2022: "04-17", 2023: "04-09", 2024: "03-31", 2025: "04-20", 2026: "04-05", 2027: "03-28" };
const nthDow = (y, m, dow, n) => { const d = new Date(Date.UTC(y, m, 1)); const first = (dow - d.getUTCDay() + 7) % 7; return Date.UTC(y, m, 1 + first + 7 * (n - 1)); };
const lastDow = (y, m, dow) => { const d = new Date(Date.UTC(y, m + 1, 0)); const back = (d.getUTCDay() - dow + 7) % 7; return Date.UTC(y, m, d.getUTCDate() - back); };
const observed = (y, m, dd) => { const t = Date.UTC(y, m, dd), w = new Date(t).getUTCDay(); if (w === 6) return null; if (w === 0) return t + D1; return t; }; // NYSE：週六不補（元旦週六整年不休），週日補週一
function nyseHolidays(y) {
  const H = [];
  const ny = observed(y, 0, 1); if (ny) H.push([ny, "元旦"]);
  H.push([nthDow(y, 0, 1, 3), "MLK"], [nthDow(y, 1, 1, 3), "總統日"]);
  const e = EASTER[y]; if (e) H.push([Date.UTC(y, +e.slice(0, 2) - 1, +e.slice(3)) - 2 * D1, "受難日"]);
  H.push([lastDow(y, 4, 1), "陣亡將士"]);
  if (y >= 2022) { const j = observed(y, 5, 19); if (j) H.push([j, "六月節"]); else H.push([Date.UTC(y, 5, 18), "六月節"]); }
  { const t = Date.UTC(y, 6, 4), w = new Date(t).getUTCDay(); H.push([w === 6 ? t - D1 : w === 0 ? t + D1 : t, "獨立日"]); }
  H.push([nthDow(y, 8, 1, 1), "勞動節"], [nthDow(y, 10, 4, 4), "感恩節"]);
  { const t = Date.UTC(y, 11, 25), w = new Date(t).getUTCDay(); H.push([w === 6 ? t - D1 : w === 0 ? t + D1 : t, "聖誕"]); }
  if (y === 2025) H.push([Date.UTC(2025, 0, 9), "國喪（卡特）"]);
  if (y === 2018) H.push([Date.UTC(2018, 11, 5), "國喪（老布希）"]);
  return H;
}
const HOL = new Map(); for (let y = 2017; y <= 2027; y++) for (const [t, nm] of nyseHolidays(y)) HOL.set(dk(t), nm);
const isXmasNY = nm => nm === "聖誕" || nm === "元旦";

// ===== 共用：組合統計／判定 =====
function portfolio(ts0, from, to, maxOpen = 3, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byCoin = {}, byMonth = {}, byYear = {}, byUp = {}, byHol = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byCoin, x.cn, x.R); const iso = new Date(x.t).toISOString(); acc(byMonth, iso.slice(0, 7), x.R); acc(byYear, iso.slice(0, 4), x.R); if (x.up) acc(byUp, x.up, x.R); if (x.hol) acc(byHol, x.hol, x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), years: +Y.toFixed(2), dd: +(dd * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byCoin: fin(byCoin), byMonth: fin(byMonth), byYear: fin(byYear), byUp: fin(byUp), byHol: fin(byHol) };
}
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
function whySeg(nm, b, x) { const why = []; if (x.n < 30) why.push(`${nm}筆數 ${x.n} < 30`); if (!(x.win > b.win)) why.push(`${nm}勝率沒提高（${b.win}→${x.win}）`); if (!(x.avgR >= 0.9 * b.avgR && x.avgR > 0)) why.push(`${nm}平均R 低於 90%（${b.avgR}→${x.avgR}）`); if (!(x.dd <= 1.2 * b.dd + 1e-9)) why.push(`${nm}回撤超過 1.2 倍（${b.dd}%→${x.dd}%）`); return why; }
function judge(base, v) { const why = [...whySeg("樣本內", base.IS, v.IS), ...whySeg("樣本外", base.OOS, v.OOS)]; return { pass: okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS), why }; }
const J = j => `${j.pass ? "**合格**" : "**不合格**"}${j.why.length ? "；原因：" + j.why.join("；") : ""}`;
const bySt = p => Object.entries(p.byState).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byW = p => Object.entries(p.byWhy).map(([k, v]) => `${k} ${v.n} 筆（${v.avgR}R／合計 ${v.sumR}R）`).join("、") || "無";
const byY = p => Object.entries(p.byYear).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const byU = p => Object.entries(p.byUp).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const byH = p => Object.entries(p.byHol).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const winLoss = tr => { const w = tr.filter(x => x.R > 0).map(x => x.R), l = tr.filter(x => x.R <= 0).map(x => -x.R); return { avgWin: mean(w), avgLoss: mean(l), ratio: w.length && l.length ? +((mean(w) / mean(l))).toFixed(2) : null }; };
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR ?? "—"}R、一年 ${r.ALL.perYear ?? "—"}R）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}

const OUT = { created: new Date().toISOString(), spotBars, coins: Object.fromEntries(Object.entries(OD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])), holidays: [...HOL.entries()].filter(([d]) => d >= dk(bD[0].t)).map(([d, nm]) => fmtD(d * D1) + " " + nm) };
const L = ["# 策略實驗室 第六十四輪：C47 美國假日前漂移做多（名額①，日曆／事件型）＋ 補測 S1 熊市大漲日隔日統計", "",
  `產生時間：${OUT.created}；幣池：${Object.entries(OD).map(([k, v]) => `${k} 自 ${fmtD(v.d[0].t)}（${v.d.length} 根）`).join("、")}（BTC 2019-09 前用 Binance 現貨日K 補 ${spotBars} 根）；成本分級（BTC／ETH 0.14%、SOL 以當時 30 日均成交額分級）＋逐筆資金費率（fo-daily，缺的以 0 計並報筆數）；每筆風險 1%；NYSE 休市日 ${OUT.holidays.length} 個（${OUT.holidays[0]}～${OUT.holidays.at(-1)}）`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。「原本」＝波段A（run51 常數；事件型／日曆型原本基準仍待董事長裁示，裁示前照舊）。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤日K、D 日 00:00 UTC 開盤進場（＝D−1 收盤）、D+1 收盤或停損價出；B2 單幣大幣、無下架問題，BTC 2019-09 前以現貨日K 補段（只用開高低收）；B3 不適用；B4 分級成本＋逐筆費率＋停損滑價 +0.5% 另列；B6 共試組數見統計行；B7 65／35、參數全用原文（持 2 日、N=10、1.5×ATR14）不在樣本內最佳化；B8 對照＝隨機非假日同持有同停損 200 次 95 分位＋全部非假日 2 日持有基準＋做空鏡像；B9 分狀態／分 BTC 在 EMA50 上下／按年／按假日類別。", ""];

// ===== 名額①：C47 假日前漂移做多 =====
// P: cn、hold（出場在 D+hold−1 收盤；hold=2 ＝ D+1 收盤）、stopMul（×ATR14）、side（1 多／−1 空）、attn（0＝主版；N＝注意力版 N 日最高收盤）、pre（1＝提早一天：D−1 開盤進）
function c47(P, o = {}) {
  const cn = P.cn || "BTC", hold = P.hold ?? 2, stopMul = P.stopMul ?? 1.5, side = P.side ?? 1, attn = P.attn ?? 0, pre = P.pre ?? 0; const costMul = o.costMul || 1, stopSlip = o.stopSlip || 0, pickDays = o.pickDays || null;
  const dat = OD[cn]; if (!dat) return []; const d = dat.d, A = atr(d, 14); const idx = new Map(d.map((b, i) => [dk(b.t), i])); const out = [];
  const days = pickDays ? [...pickDays] : [...HOL.keys()].filter(k => idx.has(k));
  for (const hd of days) {
    const i0 = idx.get(hd - pre); if (i0 == null || i0 < 30) continue; // 進場日（D 或 D−1）
    const ip = i0 - 1; // 訊號日＝進場日前一根（已收盤）
    if (attn) { let mx = -Infinity; for (let k = ip - attn; k < ip; k++) if (k >= 0) mx = Math.max(mx, d[k].c); if (!(d[ip].c > mx)) continue; }
    const e = d[i0].o, r = stopMul * A[ip] / e; if (!(r > 0)) continue; const st = side > 0 ? e * (1 - r) : e * (1 + r); const lastK = i0 + hold - 1 + pre;
    let ex = null, tx = null, why = ""; const t0 = d[i0].t;
    for (let k = i0; k < d.length && k <= lastK; k++) { const x = d[k]; const hit = side > 0 ? x.l <= st : x.h >= st; if (hit) { const gap = side > 0 ? x.o <= st : x.o >= st; ex = gap ? x.o : st * (1 - side * stopSlip); tx = x.t + D1; why = k === i0 ? "停損（進場日）" : gap ? "停損（跳空）" : "停損"; break; } if (k === lastK) { ex = x.c; tx = x.t + D1; why = `D+${hold - 1} 收盤`; break; } }
    if (ex == null) { const x = d.at(-1); ex = x.c; tx = x.t + D1; why = "資料結束"; }
    const legP = side * (ex - e) / e / r; let legF = 0, nF = 0; for (let dd = dk(t0); dd < dk(tx); dd++) { const f = frAt(cn, dd); if (isNaN(f)) continue; legF += -side * f / 100 / r; nF++; } if (!nF) FR_MISS++;
    let liq = 0, nq = 0; for (let k = ip - 30; k < ip; k++) if (k >= 0) { liq += d[k].q; nq++; } liq = nq ? liq / nq : 0; const fee = cn === "BTC" || cn === "ETH" ? 0.0014 : tierOf(liq);
    const costR = fee * costMul / r;
    out.push({ cn, t: t0, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why: (side > 0 ? "多·" : "空·") + why, state: stateAt(t0), up: upAt(t0), hol: HOL.get(hd) || "非假日", rPct: +(r * 100).toFixed(2), holdDays: Math.round((tx - t0) / D1) });
  }
  return out;
}
let FR_MISS = 0;
const T1_0 = bD[30].t, T1_1 = bD.at(-1).t + D1, T1_CUT = T1_0 + SPLIT * (T1_1 - T1_0);
const seg1 = (tr, mo = 3) => ({ IS: portfolio(tr, T1_0, T1_CUT, mo, T1_1), OOS: portfolio(tr, T1_CUT, Infinity, mo, T1_1), ALL: portfolio(tr, T1_0, Infinity, mo, T1_1) });
const NONHOL = []; { const d = bD; for (let i = 31; i + 2 < d.length; i++) { const k = dk(d[i].t); if (!HOL.has(k) && !HOL.has(k - 1) && !HOL.has(k + 1)) NONHOL.push(k); } }
function randomCtl(P, want, seedBase) {
  const avg = [], dds = [], wins = [];
  for (let s = 0; s < RUNS; s++) { const rr = prng(seedBase + s); const pick = new Set(); const cand = [...NONHOL]; const w = Math.min(want, cand.length); while (pick.size < w && cand.length) { const k = Math.floor(rr() * cand.length); pick.add(cand[k]); cand.splice(k, 1); } const tr = c47(P, { pickDays: pick }); const pp = portfolio(tr, T1_0, Infinity, 3, T1_1); avg.push(pp.avgR); dds.push(pp.dd); wins.push(pp.win); }
  return { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), ddMed: qq(dds, 0.5), dd05: qq(dds, 0.05), winMed: qq(wins, 0.5), win95: qq(wins, 0.95) };
}
{
  const DEFN = "定義（queue 原文 12/22，會前寫死；3 個參數：假日表、持有 2 日、注意力版 N=10）：BTC 日線（2018-01 起）；假日＝NYSE 休市日（事先公布）；主版＝假日 D 當天 00:00 UTC 開盤（＝D−1 收盤）做多、D+1 收盤（D+2 00:00）出場；硬停損 1.5×日ATR14（D−1 算）＝1R；注意力版＝D−1 收盤 > 前 10 日最高收盤才進。鄰近 7 組：持 1 日、持 3 日、停損 ×0.5／×0.75／×1.25／×1.5、提早一天（D−1 開盤進）。另列：注意力 N=5／N=20、ETH、SOL、三幣合計、做空鏡像、成本 ×1.5／×2、停損滑價 +0.5%、只 BTC<EMA50／>EMA50、聖誕＋元旦 vs 其他。對照：隨機非假日同持有同停損 200 次 95 分位、全部非假日 2 日持有基準、做空鏡像。來源：Quantpedia〈Surprisingly Profitable Pre-Holiday Drift Signal for Bitcoin〉（Cyril Dujava 2025-09-08；BITO／期貨 2018–2025；宣稱 Sharpe >0.6、Calmar >0.7，無樣本外、無成本、無筆數）；旁證 Financial Innovation 2024（中國法定假日期間加密幣報酬較高，只有迴歸）。";
  L.push(`## 名額①：C47 美國假日前漂移做多（BTC 日線；原本＝波段A run51 常數；另比隨機非假日 95 分位）`, "", DEFN, "", `判定段 ${fmtD(T1_0)}～${fmtD(T1_1)}，樣本內 ${fmtD(T1_0)}～${fmtD(T1_CUT)}／樣本外 ${fmtD(T1_CUT)}～${fmtD(T1_1)}；假日表（判定段內）：${OUT.holidays.join("、")}`, "");
  const P = { cn: "BTC", hold: 2, stopMul: 1.5, side: 1, attn: 0 };
  const raw = c47(P), v = seg1(raw), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  const rc = randomCtl(P, raw.length, 6400); const beatRandom = v.ALL.avgR > rc.avg95;
  const allNon = c47(P, { pickDays: new Set(NONHOL) }), vNon = seg1(allNon, 1e9); // 全部非假日 2 日持有基準（不限同時持倉）
  const attnRaw = c47({ ...P, attn: 10 }), vAttn = seg1(attnRaw), jAttn = judge(BASE_A, vAttn);
  const fSum = +raw.reduce((a, x) => a + x.legF, 0).toFixed(2), pSum = +raw.reduce((a, x) => a + x.legP, 0).toFixed(2), cSum = +raw.reduce((a, x) => a + x.costR, 0).toFixed(2);
  const o = { res: v, judge: j, be, wl, ctl: rc, nonHol: vNon, attn: { res: vAttn, judge: jAttn, be: breakEven(attnRaw) }, neigh: {}, extra: {}, raw: raw.length, legs: { price: pSum, funding: fSum, cost: cSum } }; let np = 0, nn = 0, nAll = 2, npAll = (j.pass ? 1 : 0) + (jAttn.pass ? 1 : 0);
  L.push("### 基準", "", `主版：假日 ${raw.length} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；平均停損距離 ${mean(raw.map(x => x.rPct))}%；三腿：價格 ${pSum}R、費率 ${fSum}R、成本 −${cSum}R；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分 BTC：${byU(v.ALL)}；按年：${byY(v.ALL)}；按假日：${byH(v.ALL)}`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT(`主版 假日 D 開盤多、D+1 收盤出（停損 1.5ATR）${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機非假日）" : "（沒贏過隨機非假日）"}`, v),
    rowT(`　注意力版 N=10（D−1 收盤創 10 日最高收盤才進）${jAttn.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(attnRaw)}；${byW(vAttn.ALL)}）`, vAttn),
    rowT(`　對照：全部非假日同規則（2 日持有、1.5ATR 停損；BTC 單純持有基準；${vNon.ALL.n} 筆）`, vNon));
  const NEIGH = [["持 1 日（D 收盤出）", { hold: 1 }], ["持 3 日（D+2 收盤出）", { hold: 3 }], ["停損 ×0.5（0.75ATR）", { stopMul: 0.75 }], ["停損 ×0.75（1.125ATR）", { stopMul: 1.125 }], ["停損 ×1.25（1.875ATR）", { stopMul: 1.875 }], ["停損 ×1.5（2.25ATR）", { stopMul: 2.25 }], ["提早一天（D−1 開盤進、D+1 收盤出）", { pre: 1 }]];
  for (const [nm, q] of NEIGH) { const rr = c47({ ...P, ...q }), vv = seg1(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const three = () => [...c47(P), ...c47({ ...P, cn: "ETH" }), ...c47({ ...P, cn: "SOL" })];
  const EXTRA = [["注意力 N=5", { P: { ...P, attn: 5 } }], ["注意力 N=20", { P: { ...P, attn: 20 } }], ["ETH 同規則", { P: { ...P, cn: "ETH" } }], ["SOL 同規則", { P: { ...P, cn: "SOL" } }], ["三幣合計（同日相關、同時持倉上限 3）", { fn: three }], ["做空鏡像（同日做空）", { P: { ...P, side: -1 } }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.5%", { o: { stopSlip: 0.005 } }], ["只 BTC<EMA50 時段", { filt: tr => tr.filter(x => x.up === "BTC<EMA50") }], ["只 BTC>EMA50 時段", { filt: tr => tr.filter(x => x.up === "BTC>EMA50") }], ["只聖誕＋元旦", { filt: tr => tr.filter(x => isXmasNY(x.hol)) }], ["其他假日（不含聖誕／元旦）", { filt: tr => tr.filter(x => !isXmasNY(x.hol)) }]];
  for (const [nm, q] of EXTRA) { let rr = q.fn ? q.fn() : c47(q.P || P, q.o || {}); if (q.filt) rr = q.filt(rr); const vv = seg1(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 2; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom; o.beatNon = v.ALL.avgR > vNon.ALL.avgR;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋注意力版 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋對照 2）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）；整筆無費率 ${FR_MISS} 筆（含各變體累計；2020 前無費率資料）`);
  L.push(`對照組（審查表 B.8）：隨機非假日同持有同停損 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}% → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（「假日」有資訊）" : "沒贏過 95 分位 ❌（假日沒資訊，差別只是 BTC 本身的漂移）"}；全部非假日 2 日持有 ${vNon.ALL.n} 筆 ${vNon.ALL.avgR}R（主版 ${o.beatNon ? "較好" : "沒較好"}）；做空鏡像 ${o.extra["做空鏡像（同日做空）"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機非假日 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C47 美國假日前漂移做多（BTC；D 開盤多／D+1 收盤出／1.5ATR）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；BTC 單幣一年約 10 次＝審查表 C「一年機會 <30 次」警告已預告；日曆型題用波段A 當原本是結構性不公平（同 run59～run63），裁示後重判；原文無樣本外、無成本、無筆數已列明`, "");
  const tx = o.extra["三幣合計（同日相關、同時持倉上限 3）"].res;
  L.push(`三幣合計補充（同日高度相關，只當方向參考）：${tx.ALL.n} 筆 ${tx.ALL.win}%／${tx.ALL.avgR}R／回撤 ${tx.ALL.dd}%；樣本內 ${tx.IS.n} 筆 ${tx.IS.avgR}R、樣本外 ${tx.OOS.n} 筆 ${tx.OOS.avgR}R；按幣：${Object.entries(tx.ALL.byCoin).map(([k, x]) => `${k} ${x.n} 筆／${x.avgR}R`).join("、")}`, "");
  OUT.exp1 = o; console.log("名額① C47", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}

// ===== 補測 S1：熊市大漲日隔日統計（不佔名額）=====
{
  L.push("## 補測 S1（不佔名額）：熊市大漲日隔日統計（BTC／ETH／SOL 日線；只報數字、不做策略）", "", "定義：t 日收 < 日線 EMA50（各幣自身）且當日漲幅 ≥ +5%（鄰近 +4%／+6%）；統計 t+1 日報酬（t+1 收÷t 收 −1）與 t+3 日報酬（t+3 收÷t 收 −1）的平均／中位／為負比例（＝隔日空單「方向對」的比例，未扣成本）；按 t 日 OI 日變化（fo-daily，t 對 t−1）正負分桶；家族說明：R52 軋空反彈反手空（12/01 結案）、觀察員1／觀察員2 12/23 兩條規則同家族，本表只當存檔，不重排。", "",
    "| 幣 | 門檻 | n | t+1 平均% | t+1 中位% | t+1 為負% | t+3 平均% | t+3 中位% | t+3 為負% | OI 降桶 n／t+3 平均% | OI 升桶 n／t+3 平均% | 樣本外（後 35%）n／t+3 平均% |", "|---|---|---|---|---|---|---|---|---|---|---|---|");
  const S = {};
  for (const cn of COINS) {
    const dat = OD[cn]; if (!dat) continue; const d = dat.d, E = ema(d.map(x => x.c), 50); const cut = d[Math.floor(d.length * SPLIT)].t;
    for (const thr of [0.04, 0.05, 0.06]) {
      const rows = [];
      for (let i = 50; i + 3 < d.length; i++) { const b = d[i]; if (!(b.c < E[i])) continue; const ret = b.c / d[i - 1].c - 1; if (!(ret >= thr)) continue; const r1 = d[i + 1].c / b.c - 1, r3 = d[i + 3].c / b.c - 1; const o0 = oiAt(cn, dk(b.t)), o1 = oiAt(cn, dk(b.t) - 1); const doi = isFinite(o0) && isFinite(o1) && o1 > 0 ? o0 / o1 - 1 : NaN; rows.push({ t: b.t, r1, r3, doi, oos: b.t >= cut }); }
      const pct = a => a.length ? +(100 * a.filter(x => x < 0).length / a.length).toFixed(0) : null; const m = a => a.length ? +(100 * a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) : null; const md = a => a.length ? +(100 * median(a)).toFixed(2) : null;
      const dn = rows.filter(x => x.doi <= 0), up = rows.filter(x => x.doi > 0), oos = rows.filter(x => x.oos);
      S[`${cn}@${thr}`] = { n: rows.length, r1: m(rows.map(x => x.r1)), r3: m(rows.map(x => x.r3)), neg1: pct(rows.map(x => x.r1)), neg3: pct(rows.map(x => x.r3)), oiDown: { n: dn.length, r3: m(dn.map(x => x.r3)) }, oiUp: { n: up.length, r3: m(up.map(x => x.r3)) }, oos: { n: oos.length, r3: m(oos.map(x => x.r3)) }, last: rows.length ? fmtD(rows.at(-1).t) : null };
      L.push(`| ${cn} | ≥+${Math.round(thr * 100)}% | ${rows.length} | ${m(rows.map(x => x.r1))} | ${md(rows.map(x => x.r1))} | ${pct(rows.map(x => x.r1))} | ${m(rows.map(x => x.r3))} | ${md(rows.map(x => x.r3))} | ${pct(rows.map(x => x.r3))} | ${dn.length}／${m(dn.map(x => x.r3))} | ${up.length}／${m(up.map(x => x.r3))} | ${oos.length}／${m(oos.map(x => x.r3))} |`);
    }
  }
  const b5 = S["BTC@0.05"] || {};
  L.push("", `判讀：BTC ≥+5% 熊市大漲日 ${b5.n ?? 0} 次（最近一次 ${b5.last ?? "無"}），t+3 平均 ${b5.r3 ?? "—"}%、為負比例 ${b5.neg3 ?? "—"}%；隔日空單只有在「為負比例明顯 >50% 且平均為負」時才有方向資訊，而且還沒扣成本與停損滑價（R52 家族實測停損桶 −1.1R）。OI 降桶（空頭回補）vs OI 升桶（新多）若差距不大＝觀察員「OI 條件」沒資訊。本表只存檔，不重排回測。`, "");
  OUT.s1 = S; console.log("補測 S1 完成", elapsed());
}

const o1 = OUT.exp1;
L.push(`結論：名額① C47 美國假日前漂移做多（BTC）：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs 隨機非假日 95 分位 ${o1.ctl.avg95}R ${o1.beatRandom ? "贏過" : "沒贏過"}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；注意力版 N=10 ${o1.attn.res.ALL.n} 筆 ${o1.attn.res.ALL.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R；做空鏡像 ${o1.extra["做空鏡像（同日做空）"].res.ALL.avgR}R；只聖誕＋元旦 ${o1.extra["只聖誕＋元旦"].res.ALL.n} 筆 ${o1.extra["只聖誕＋元旦"].res.ALL.avgR}R；只 BTC<EMA50 ${o1.extra["只 BTC<EMA50 時段"].res.ALL.n} 筆 ${o1.extra["只 BTC<EMA50 時段"].res.ALL.avgR}R；全部非假日基準 ${o1.nonHol.ALL.avgR}R；按月正月 ${o1.month.pos}/${o1.month.months}）。補測 S1 見表。合格才上線；全部虛擬單、不是投資建議。`);
await fs.writeFile("lab/report64.md", L.join("\n"));
await fs.writeFile("lab/results64.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
