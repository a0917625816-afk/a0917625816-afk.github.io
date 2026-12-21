// 策略實驗室 第六十二輪（12/21 會議決議）
// 名額①（千元帳戶經理 12/20 登記的 C45「新上永續合約做空」；定義照 queue 原文、會前寫死；4 個參數）：
//   幣池＝2021-01 起 Binance USDT 永續「所有」新上合約（用 data.binance.vision 的目錄清單盤點，含之後下架的幣＝B2 存活者偏差已處理；排除交割合約 _YYMMDD）；
//   過濾：上市後首個完整 UTC 日（第 2 根日K）成交額 ≥1 億U（同時決定成本分級 B4）；
//   進場：上市滿 24 小時後的第一個 UTC 00:00 開盤做空（＝第 3 根日K 開盤，不碰上市首日；B1 上市時點當時已知）；
//   停損：進場價 +12%＝1R（日K 高點 ≥ 停損價＝觸發，當日以停損價出；停損滑價 +0.5% 另列）；
//   出場：持有 30 日到期的 00:00 開盤平，或停損，或資料結束（下架強制結算＝最後一根收盤）；無停利；同時持倉上限 5 檔（組合器照時間先後，超過的不進）。
//   費率：Binance 月檔 fundingRate 逐筆結算計入（空單收正費率、付負費率）；缺檔以 0 計並報缺檔數。
//   鄰近 8 組（會前寫死）：持有 14／60 日、停損 8%／16%、等待 0／3 日、成交額門檻 0.5／2 億U。
//   另列：對沖版（同時等額做多 BTC，市場中性）、只看 BTC<EMA50 時段、只看 BTC>EMA50 時段、做多鏡像、成本 ×1.5／×2、停損滑價 +0.5%、按年拆。
//   對照（審查表 B.8）：同進場日隨機空「上市滿 1 年的舊幣」（固定 14 檔大幣池）、同停損同持有 200 次 95 分位＝證明是「新上」有資訊、不是「做空就賺」。
// 偏誤交代（審查表 B）：B1 只用已收盤日K、次日 00:00 開盤進出；B2 幣池含下架幣（目錄清單）；B3 無幣池挑選（全收）；B4 分級成本（以首個完整日成交額分級）＋逐筆費率＋停損滑價另列；B6 共試組數寫在報告；B7 65／35、參數全用原文整數；B8 隨機舊幣 200 次 95 分位＋做多鏡像＋對沖版；B9 分狀態／分 BTC 在 EMA50 上下／按年。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
//   判定：鐵律原本＝波段A（run51 常數；事件型／市場中性原本基準待董事長裁示，裁示前照舊）；另報 vs 隨機舊幣 95 分位。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, DMONTHS = process.env.MOCK ? 36 : 72, N_COINS = +(process.env.N_COINS || 14);
const RUNS = process.env.MOCK ? 20 : 200, CONC = 8, LMONTHS = 4;
const D1 = 864e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t; // 微秒檔保險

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
async function pool(items, fn, conc = CONC) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: conc }, w)); }
const BV = "https://data.binance.vision/data/futures/um/monthly";
async function binanceK(sym, iv, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, 4); return { k: parts.flatMap(p => p || []), miss }; }
async function binanceF(sym, yms) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/fundingRate/${sym}/${sym}-fundingRate-${ym}.zip`, `/tmp/f-${sym}-${ym}.zip`); if (csv) parts[k] = parseF(csv); else miss++; } catch (e) { miss++; } }, 4); return { f: parts.flatMap(p => p || []), miss }; }
// S3 目錄清單（含下架幣）
async function listPrefixes(prefix) { const out = []; let marker = ""; for (let g = 0; g < 50; g++) { const xml = await fetchText(`https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=${encodeURIComponent(prefix)}&max-keys=1000${marker ? "&marker=" + encodeURIComponent(marker) : ""}`); if (!xml) break; for (const m of xml.matchAll(/<Prefix>([^<]+)<\/Prefix>/g)) if (m[1] !== prefix) out.push(m[1]); const keys = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m => m[1]); for (const k of keys) out.push(k); if (!/<IsTruncated>true<\/IsTruncated>/.test(xml)) break; const nm = xml.match(/<NextMarker>([^<]+)<\/NextMarker>/); marker = nm ? nm[1] : out.at(-1); if (!marker) break; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, days, drift = 0) { const r = prng(seed); const out = []; let p = 1 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - days * D1; for (let i = 0; i < days; i++) { const o = p, c = o * (1 + (r() - 0.5) * 0.12 + drift); out.push({ t: t0 + i * D1, o, h: Math.max(o, c) * (1 + r() * 0.04), l: Math.min(o, c) * (1 - r() * 0.04), c, v: 1e6, q: (i === 1 ? 5e8 : 2e8) * (0.5 + r()) }); p = c; } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };

// ===== 資料 =====
const T_POOL0 = Date.parse("2021-01-01T00:00:00Z");
const OLD = (process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE"] : ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK", "AVAX", "DOT", "LTC", "BCH", "ETC", "TRX"]).slice(0, N_COINS);
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
if (process.env.MOCK) for (const cn of OLD) { FO.coins[cn] = { fr: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)); for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); }

// 舊幣池日K（對照組＋BTC 狀態）
const OD = {};
for (const cn of OLD) { try { const r = process.env.MOCK ? { k: mock(cn.charCodeAt(0) * 7 + cn.length, DMONTHS * 30, 0.001), miss: 0 } : await binanceK(cn + "USDT", "1d", ymList(DMONTHS)); if (r.k.length < 300) { console.log("舊幣日K 太短", cn, r.k.length); continue; } OD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("舊幣日K 失敗", cn, e.message); } }
console.log("舊幣池", Object.entries(OD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), elapsed());
if (!OD.BTC) throw new Error("沒有 BTC 日K");

// 新上合約盤點
let LIST = []; // {sym, ym}
if (process.env.MOCK) { const r = prng(62); for (let i = 0; i < 70; i++) { const days = 120 + Math.floor(r() * 1900); LIST.push({ sym: `NEW${i}USDT`, firstT: Math.floor(Date.now() / D1) * D1 - days * D1, mockSeed: 1000 + i }); } }
else {
  const dirs = await listPrefixes("data/futures/um/monthly/klines/");
  const syms = dirs.map(p => p.split("/").filter(Boolean).at(-1)).filter(s => /USDT$/.test(s) && !s.includes("_"));
  console.log("目錄清單", dirs.length, "個；USDT 永續", syms.length, "個", elapsed());
  const yms = ymList(DMONTHS); const ymSet = new Set(yms);
  await pool(syms, async sym => { try { const files = await listPrefixes(`data/futures/um/monthly/klines/${sym}/1d/`); const months = files.map(f => (f.match(/-1d-(\d{4}-\d{2})\.zip$/) || [])[1]).filter(Boolean).sort(); if (!months.length) return; const ym = months[0]; if (ym < "2021-01" || !ymSet.has(ym)) { if (ym >= "2021-01") console.log("跳過（清單外月份）", sym, ym); return; } LIST.push({ sym, ym, nMonths: months.length }); } catch (e) { console.log("清單失敗", sym, e.message); } });
  console.log("2021-01 起新上 USDT 永續", LIST.length, "個", elapsed());
}
const ND = {}; // sym -> {d, f, first}
await pool(LIST, async it => {
  try {
    if (process.env.MOCK) { const r = prng(it.mockSeed); const d = mock(it.mockSeed, 95, -0.004).map((b, i) => ({ ...b, t: it.firstT + i * D1 })); const f = []; for (let i = 0; i < 95 * 3; i++) f.push({ t: it.firstT + i * 8 * 36e5, f: (r() - 0.6) * 0.002 }); ND[it.sym] = { d: d.slice(0, 40 + Math.floor(r() * 55)), f, fmiss: 0 }; return; }
    const yms = Array.from({ length: LMONTHS }, (_, k) => ymAdd(it.ym, k)).filter(y => y < ymList(1)[0] || y === ymList(1)[0]);
    const kk = await binanceK(it.sym, "1d", yms); if (kk.k.length < 3) return; const ff = await binanceF(it.sym, yms);
    ND[it.sym] = { d: kk.k, f: ff.f, fmiss: ff.miss, kmiss: kk.miss };
  } catch (e) { console.log("新幣資料失敗", it.sym, e.message); }
});
const SYMS = Object.keys(ND).sort((a, b) => ND[a].d[0].t - ND[b].d[0].t);
console.log("新幣日K 取得", SYMS.length, "個；費率缺月合計", SYMS.reduce((a, s) => a + ND[s].fmiss, 0), elapsed());

// ===== 市場狀態（第十二輪定義）=====
const bD = OD.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14);
const bIdx = new Map(bD.map((b, i) => [dk(b.t), i]));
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
const byY = p => Object.entries(p.byYear).sort().map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const byU = p => Object.entries(p.byUp).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R`).join("；") || "無";
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const winLoss = tr => { const w = tr.filter(x => x.R > 0).map(x => x.R), l = tr.filter(x => x.R <= 0).map(x => -x.R); return { avgWin: mean(w), avgLoss: mean(l), ratio: w.length && l.length ? +((mean(w) / mean(l))).toFixed(2) : null }; };
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR ?? "—"}R、一年 ${r.ALL.perYear ?? "—"}R）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const TD0 = T_POOL0, TD1 = bD.at(-1).t + D1, TCUT = TD0 + SPLIT * (TD1 - TD0);
const segT = (tr, mo = 5) => ({ IS: portfolio(tr, TD0, TCUT, mo, TD1), OOS: portfolio(tr, TCUT, Infinity, mo, TD1), ALL: portfolio(tr, TD0, Infinity, mo, TD1) });
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}
// 舊幣預計算（對照組用）
const PRE = {}; for (const cn of Object.keys(OD)) { const d = OD[cn].d; let s = 0; const liq = new Map(); for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) liq.set(dk(d[i].t), s / 30); } PRE[cn] = { d, liq, idx: new Map(d.map((b, i) => [dk(b.t), i])), first: d[0].t }; }
const btcAt = t => { const i = bIdx.get(dk(t)); return i == null ? null : bD[i]; };

const OUT = { created: new Date().toISOString(), newCoins: SYMS.length, listed: LIST.length, old: Object.fromEntries(Object.entries(OD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])) };
const L = ["# 策略實驗室 第六十二輪：C45 新上永續合約做空（名額①，事件型；Binance USDT 永續 2021-01 起全部新上合約，含下架幣）", "",
  `產生時間：${OUT.created}；新上合約盤點 ${LIST.length} 個（2021-01 起、USDT 永續、排除交割合約）、取得日K ${SYMS.length} 個；舊幣對照池 ${Object.keys(OD).length} 檔（${Object.entries(OD).map(([k, v]) => `${k} 自 ${fmtD(v.d[0].t)}`).join("、")}）；判定段 ${fmtD(TD0)}～${fmtD(TD1)}，樣本內 ${fmtD(TD0)}～${fmtD(TCUT)}／樣本外 ${fmtD(TCUT)}～${fmtD(TD1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%；新幣以首個完整日成交額分級）＋逐筆資金費率；每筆風險 1%；同時持倉上限 5 檔`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。「原本」＝波段A（run51 常數；事件型／市場中性原本基準仍待董事長裁示，裁示前照舊）；另報「vs 隨機舊幣 95 分位」與「做多鏡像」。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤日K、第 3 根日K 00:00 開盤進場、出場都在 00:00 開盤或停損價；B2 幣池用 data.binance.vision 目錄清單＝含之後下架的幣；B3 無幣池挑選；B4 分級成本（首個完整日成交額）＋逐筆費率（缺月以 0 計並報缺月數）＋停損滑價 +0.5% 另列；B6 共試組數見統計行；B7 65／35、參數全用原文整數、不在樣本內最佳化；B8 對照＝同進場日隨機空上市滿 1 年舊幣 200 次 95 分位、做多鏡像、對沖版；B9 分狀態／分 BTC 在 EMA50 上下／按年。", ""];
let FR_MISS = 0;

// ===== 名額①：C45 =====
// P: hold(日)、stop(比例)、wait(第幾根日K 開盤進；原文 2)、minQ(首個完整日成交額門檻)、side(-1 空／1 多)、hedge(對沖 BTC)
function c45(P, o = {}) {
  const hold = P.hold ?? 30, stop = P.stop ?? 0.12, wait = P.wait ?? 2, minQ = P.minQ ?? 1e8, side = P.side ?? -1, hedge = !!P.hedge, slip = o.stopSlip || 0, costMul = o.costMul || 1, pickFn = o.pickFn || null; const out = [];
  const r = stop; // 1R＝停損比例
  for (const sym of SYMS) {
    const N = ND[sym], d = N.d; if (d.length < wait + 2) continue;
    const q1 = d[1].q; if (!(q1 >= minQ)) continue; // 首個完整日成交額門檻
    const ei = wait; if (ei >= d.length) continue;
    let cn = sym, D = d, e0 = D[ei].o, liq = q1, fArr = N.f, frOld = null;
    if (pickFn) { // 對照：同進場日改空隨機舊幣
      const pk = pickFn(d[ei].t, sym); if (!pk) continue; cn = pk.cn; const Q = PRE[cn]; const j = Q.idx.get(dk(d[ei].t)); if (j == null || j + 1 >= Q.d.length) continue; D = Q.d.slice(j); e0 = D[0].o; liq = Q.liq.get(dk(D[0].t)); fArr = null; frOld = cn; }
    const e = e0; if (!(e > 0)) continue; const st = side < 0 ? e * (1 + r) : e * (1 - r);
    let ex = null, tx = null, why = "", k = 0; const t0 = D[pickFn ? 0 : ei].t;
    for (k = (pickFn ? 0 : ei); k < D.length; k++) {
      const b = D[k]; const hit = side < 0 ? b.h >= st : b.l <= st;
      if (k === (pickFn ? 0 : ei)) { if (hit) { ex = st * (1 + (side < 0 ? slip : -slip)); tx = b.t + D1; why = "停損（進場日）"; break; } continue; }
      if (k - (pickFn ? 0 : ei) >= hold) { ex = b.o; tx = b.t; why = `${hold} 日到期`; break; }
      if (hit) { const gap = side < 0 ? b.o >= st : b.o <= st; ex = (gap ? b.o : st) * (1 + (side < 0 ? slip : -slip)); tx = b.t + D1; why = gap ? "停損（跳空）" : "停損"; break; }
    }
    if (ex == null) { const b = D.at(-1); ex = b.c; tx = b.t + D1; why = pickFn ? "資料結束" : "下架／資料結束"; }
    const legP = side * (ex - e) / e / r;
    // 費率：空單收 +f、付 −f（f 為每次結算比例）
    let legF = 0, nF = 0; if (fArr) { for (const x of fArr) { if (x.t >= t0 && x.t < tx) { legF += -side * x.f / r; nF++; } } if (!nF && (tx - t0) > D1) FR_MISS++; }
    else if (frOld) { for (let dd = dk(t0); dd < dk(tx); dd++) { const f = frAt(frOld, dd); if (isNaN(f)) { FR_MISS++; continue; } legF += -side * f / 100 / r; } }
    let costR = tierOf(liq) * costMul / r;
    let hedgeR = 0; if (hedge) { const b0 = btcAt(t0), b1 = btcAt(tx - D1) || bD.at(-1); if (b0 && b1) { hedgeR = -side * (b1.c / b0.o - 1) / r; let hf = 0; for (let dd = dk(t0); dd < dk(tx); dd++) { const f = frAt("BTC", dd); if (!isNaN(f)) hf += f / 100; } hedgeR += side * hf / r; costR += 0.0014 * costMul / r; } }
    out.push({ cn, t: t0, tx, R: legP + legF + hedgeR - costR, gross: legP + legF + hedgeR, legP, legF, hedgeR, costR, why: (side < 0 ? "空·" : "多·") + why, state: stateAt(t0), up: upAt(t0), sym, holdDays: Math.round((tx - t0) / D1) });
  }
  return out;
}
function randomCtl(P, seedBase) {
  const avg = [], dds = [], wins = []; const oldList = Object.keys(PRE);
  for (let s = 0; s < RUNS; s++) { const rr = prng(seedBase + s); const pickFn = (t) => { const ok = oldList.filter(cn => PRE[cn].first <= t - 365 * D1 && PRE[cn].idx.has(dk(t))); if (!ok.length) return null; return { cn: ok[Math.floor(rr() * ok.length)] }; }; const tr = c45(P, { pickFn }); const pp = portfolio(tr, TD0, Infinity, 5, TD1); avg.push(pp.avgR); dds.push(pp.dd); wins.push(pp.win); }
  return { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), ddMed: qq(dds, 0.5), dd05: qq(dds, 0.05), winMed: qq(wins, 0.5), win95: qq(wins, 0.95) };
}
{
  const DEFN = "定義（queue 原文 12/20，會前寫死；4 個參數）：幣池＝2021-01 起所有 Binance USDT 永續新上合約（含下架）；過濾＝上市後首個完整 UTC 日成交額 ≥1 億U；進場＝上市滿 24 小時後的第一個 UTC 00:00 開盤做空（第 3 根日K 開盤）；停損＝進場價 +12%＝1R（日K 高點觸發、停損價出，跳空以開盤出）；出場＝持有 30 日到期 00:00 開盤平／停損／下架強制結算（最後一根收盤）；無停利；同時持倉上限 5 檔。費率逐筆結算計入。鄰近 8 組：持有 14／60 日、停損 8%／16%、等待 0／3 日（＝第 2／第 5 根日K 開盤）、成交額門檻 0.5／2 億U。另列：對沖版（等額多 BTC）、只 BTC<EMA50、只 BTC>EMA50、做多鏡像、成本 ×1.5／×2、停損滑價 +0.5%。對照：同進場日隨機空上市滿 1 年舊幣（14 檔大幣池）200 次 95 分位。來源：Asalio123 binance-listing-study（470 次上幣、+30 日中位 −21.5%、無成本）、FMZ 2023（86 個新永續 150 天續跌、無成本）、robot james 2026（付費牆、旁證）。";
  L.push("## 名額①：C45 新上永續合約做空（原本＝波段A run51 常數；另比隨機舊幣 95 分位與做多鏡像）", "", DEFN, "");
  const P = { hold: 30, stop: 0.12, wait: 2, minQ: 1e8, side: -1 };
  const raw = c45(P), v = segT(raw), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  const rc = randomCtl(P, 6200); const beatRandom = v.ALL.avgR > rc.avg95;
  const allRaw = c45({ ...P, minQ: 0 }); const nFiltered = SYMS.length - raw.length;
  const fSum = +raw.reduce((a, x) => a + x.legF, 0).toFixed(1), pSum = +raw.reduce((a, x) => a + x.legP, 0).toFixed(1), cSum = +raw.reduce((a, x) => a + x.costR, 0).toFixed(1);
  const hold = raw.length ? +(raw.reduce((a, x) => a + x.holdDays, 0) / raw.length).toFixed(1) : 0;
  const o = { res: v, judge: j, be, wl, ctl: rc, neigh: {}, extra: {}, raw: raw.length, allRaw: allRaw.length, holdDays: hold, legs: { price: pSum, funding: fSum, cost: cSum } }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  const med30 = (() => { const xs = SYMS.map(s => { const d = ND[s].d; if (d.length < 33) return null; return d[32].o / d[2].o - 1; }).filter(x => x != null).sort((a, b) => a - b); return xs.length ? { n: xs.length, med: +(xs[Math.floor(xs.length / 2)] * 100).toFixed(1), pos: +(xs.filter(x => x > 0).length / xs.length * 100).toFixed(0) } : null; })();
  L.push("### 基準", "", `主版：全期 ${v.ALL.n} 筆（符合門檻的新幣 ${raw.length} 個／全部 ${SYMS.length} 個，門檻擋掉 ${nFiltered} 個；組合上限 5 檔再擋掉 ${raw.length - v.ALL.n} 個）、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；平均持有 ${hold} 天；損益兩平成本倍數 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；三腿合計（未扣組合上限）：價格 ${pSum}R、費率 ${fSum}R、成本 −${cSum}R；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分 BTC：${byU(v.ALL)}；按年：${byY(v.ALL)}${med30 ? `；原始事件統計（不計成本、第 3 根開盤→第 33 根開盤）：${med30.n} 個新幣 30 日報酬中位 ${med30.med}%、上漲比例 ${med30.pos}%（對照原文 +30 日中位 −21.5%、29% 上漲）` : ""}`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT(`主版 空／停損 12%／持 30 日／門檻 1 億U${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機舊幣）" : "（沒贏過隨機舊幣）"}`, v));
  const NEIGH = [["持有 14 日", { hold: 14 }], ["持有 60 日", { hold: 60 }], ["停損 8%", { stop: 0.08 }], ["停損 16%", { stop: 0.16 }], ["等待 0 日（第 2 根開盤）", { wait: 1 }], ["等待 3 日（第 5 根開盤）", { wait: 4 }], ["門檻 0.5 億U", { minQ: 5e7 }], ["門檻 2 億U", { minQ: 2e8 }]];
  for (const [nm, q] of NEIGH) { const rr = c45({ ...P, ...q }), vv = segT(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const onlyUp = (tr, u) => tr.filter(x => x.up === u);
  const EXTRA = [["對沖版（等額多 BTC，市場中性）", { P: { ...P, hedge: true } }], ["只 BTC<EMA50 時段", { filt: tr => onlyUp(tr, "BTC<EMA50") }], ["只 BTC>EMA50 時段", { filt: tr => onlyUp(tr, "BTC>EMA50") }], ["做多鏡像（停損 −12%）", { P: { ...P, side: 1 } }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.5%", { o: { stopSlip: 0.005 } }], ["無成交額門檻（全部新幣）", { P: { ...P, minQ: 0 } }]];
  for (const [nm, q] of EXTRA) { let rr = c45(q.P || P, q.o || {}); if (q.filt) rr = q.filt(rr); const vv = segT(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 1; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）；費率缺檔（整筆無費率）${FR_MISS} 筆`);
  L.push(`對照組（審查表 B.8）：同進場日隨機空上市滿 1 年舊幣 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}%、最好 5 分位 ${rc.dd05}% → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（「新上」有資訊）" : "沒贏過 95 分位 ❌（新上沒資訊，賺或虧的只是同期做空舊幣本身）"}；做多鏡像 ${o.extra["做多鏡像（停損 −12%）"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機舊幣對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機舊幣 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C45 新上永續合約做空（12%／30 日／1 億U）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；事件型題用波段A 當原本是結構性不公平（同 run59／run60／run61），裁示後重判；原文無成本無費率已列明`, "");
  // 逐年＋逐幣前後
  const byCoin = Object.entries(v.ALL.byCoin).sort((a, b) => a[1].sumR - b[1].sumR);
  L.push(`最差 5 檔：${byCoin.slice(0, 5).map(([k, x]) => `${k} ${x.avgR}R`).join("、")}；最好 5 檔：${byCoin.slice(-5).reverse().map(([k, x]) => `${k} ${x.avgR}R`).join("、")}；費率腿佔毛利 ${pSum + fSum !== 0 ? Math.round(fSum / (pSum + fSum) * 100) : 0}%`, "");
  OUT.exp1 = o; console.log("名額① C45", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}
const o1 = OUT.exp1;
L.push(`結論：名額① C45 新上永續合約做空：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs 隨機舊幣 95 分位 ${o1.ctl.avg95}R ${o1.beatRandom ? "贏過" : "沒贏過"}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R；對沖版 ${o1.extra["對沖版（等額多 BTC，市場中性）"].res.ALL.avgR}R；做多鏡像 ${o1.extra["做多鏡像（停損 −12%）"].res.ALL.avgR}R；價格腿 ${o1.legs.price}R／費率腿 ${o1.legs.funding}R／成本 −${o1.legs.cost}R；按月正月 ${o1.month.pos}/${o1.month.months}）。名額② 本輪空缺（佇列無其他可測題）。費率缺檔 ${FR_MISS} 筆。合格才上線；全部虛擬單、不是投資建議。`);
await fs.writeFile("lab/report62.md", L.join("\n"));
await fs.writeFile("lab/results62.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
