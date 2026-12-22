// 策略實驗室 第六十三輪（12/22 會議決議）
// 名額①（千元帳戶經理 12/21 登記的 C46「無量大漲日隔日反轉空」；定義照 queue 原文、會前寫死；4 個參數：+10%、z≤0、停損 +8%、持 3 日）：
//   幣池＝Binance USDT 永續「全部」合約（data.binance.vision 目錄清單，含之後下架的幣＝B2 已處理；排除交割合約），每日以「前 30 日平均成交額 ≥1 億U」決定當天是否在池（B3 用當時的成交額，不用今天的）；資料段 2023-01 起（跑得完的上限；越早的月份幣少、量門檻多數不過）。
//   訊號（只用已收盤日K，B1）：t 日收盤漲幅 ≥ +10% 且 量衝擊 z＝(ln 成交額t − 前 30 日 ln 成交額均值)／前 30 日標準差 ≤ 0（漲很多、量沒放大）→ t+1 日 00:00 UTC 開盤價做空，同時等額做多 BTC 對沖（主版＝對沖版、市場中性；裸空另列）。
//   停損＝進場價 +8%＝1R（日K 高點觸發、停損價出，跳空以開盤價出；停損滑價 +0.5% 另列）；停利＝−12%（＝1.5R）；或持 3 日收盤平；同一天與停損同時碰到以停損計（保守）。同日多檔取漲幅最大的 3 檔；組合同時持倉上限 9 檔。
//   費率：Binance 月檔 fundingRate 逐筆結算計入（空單收正費率、付負費率；只抓有訊號的幣月，其餘不抓）；BTC 對沖腿費率用 fo-daily（2024-05 起，之前以 0 計並報筆數）。
//   鄰近 9 組（會前寫死）：門檻 8%／12%、z ≤ −0.5、停損 4%／6%／10%／12%（＝×0.5～1.5；停利同步維持 1.5R）、持 2／4 日。
//   另列：裸空（不對沖）、高量版（z>1，原文說應較差）、做多鏡像（跌 ≥10% 且 z≤0 → 多、對沖空 BTC）、只 BTC<EMA50／>EMA50、成本 ×1.5／×2、停損滑價 +0.5%、停利 1.2R／2.0R、按年／按月／分狀態。
//   對照（審查表 B.8）：同進場日隨機空「同門檻（30 日均成交額 ≥1 億U）的任一幣」200 次 95 分位＝證明是「無量大漲」有資訊、不是「做空山寨就賺」。
// 名額②（觀察員2 12/21 登記的「接刀吸收空」，出場照審查員 12/21 修正；5 個參數：EMA50、跌 ≥2%、taker ≥1.00、停損前日高、1.5R／3 日）：
//   BTC 1d（2020-12 起）：t 日收 < 日線 EMA50 且 當日跌 ≥2% 且 當日 taker 買賣比（taker 買量÷taker 賣量，日K 自帶欄位）≥1.00 → t+1 日 00:00 UTC 開盤空；停損＝t 日最高＝1R（開盤已在停損上方的跳過並計數）；出場＝+1.5R 停利、或第 3 根日K 收盤平、或停損，先到者；同日停利停損同碰以停損計。
//   鄰近 6 組：跌 1.5／2.5%、taker 0.95／1.05、持 2／4 日；另列：停利 1.2R／2.0R、ETH／SOL 同規則、成本 ×1.5／×2、按年／按月／分狀態。
//   對照：①同跌幅但 taker <1.00 的日子（反面）；②不看 taker（全部 <EMA50 且跌 ≥2% 日）；③從「不看 taker」的日子隨機抽同筆數 200 次 95 分位。
// 偏誤交代（審查表 B）：B1 只用已收盤日K、次日 00:00 開盤進出；B2 幣池含下架幣（目錄清單）／BTC 單幣無此問題；B3 當時的 30 日均成交額；B4 分級成本（當時 30 日均成交額）＋逐筆費率＋停損滑價另列；B6 共試組數寫在報告；B7 65／35、參數全用原文整數；B8 隨機對照＋鏡像＋反面對照；B9 分狀態／分 BTC／按年。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
//   判定原本＝波段A（run51 常數；事件型／市場中性原本基準待董事長裁示，裁示前照舊）。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, DMONTHS = process.env.MOCK ? +(process.env.MONTHS || 14) : 72, CONC = 12;
const U_FROM = process.env.MOCK ? null : "2023-01"; // 名額① 幣池資料起點
const RUNS = process.env.MOCK ? 20 : 200;
const D1 = 864e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;

async function fetchText(url) { const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status); return await r.text(); }
async function fetchZipCsv(url, tmp) {
  const r = await fetch(url);
  if (r.status === 404) return null; if (!r.ok) throw new Error("HTTP " + r.status);
  await fs.writeFile(tmp, Buffer.from(await r.arrayBuffer()));
  const s = execFileSync("unzip", ["-p", tmp], { maxBuffer: 1 << 28 }).toString();
  await fs.unlink(tmp).catch(() => {});
  return s;
}
const parseK = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 10 || isNaN(+x[0])) continue; out.push({ t: fixT(+x[0]), o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5], q: +x[7], tb: +x[9] }); } return out; };
const parseF = csv => { const out = []; for (const line of csv.split("\n")) { const x = line.split(","); if (x.length < 2 || isNaN(+x[0])) continue; const t = fixT(+x[0]), f = +x[x.length - 1]; if (isFinite(t) && isFinite(f)) out.push({ t, f }); } return out; };
function ymList(months) { const now = new Date(), out = []; for (let k = months; k >= 1; k--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)).toISOString().slice(0, 7)); return out; }
async function pool(items, fn, conc = CONC) { let i = 0; const w = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }; await Promise.all(Array.from({ length: conc }, w)); }
const BV = "https://data.binance.vision/data/futures/um/monthly";
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/klines/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); return { k: parts.flatMap(p => p || []), miss }; }
async function listPrefixes(prefix) { const out = []; let marker = ""; for (let g = 0; g < 50; g++) { const xml = await fetchText(`https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=${encodeURIComponent(prefix)}&max-keys=1000${marker ? "&marker=" + encodeURIComponent(marker) : ""}`); if (!xml) break; for (const m of xml.matchAll(/<Prefix>([^<]+)<\/Prefix>/g)) if (m[1] !== prefix) out.push(m[1]); const keys = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map(m => m[1]); for (const k of keys) out.push(k); if (!/<IsTruncated>true<\/IsTruncated>/.test(xml)) break; const nm = xml.match(/<NextMarker>([^<]+)<\/NextMarker>/); marker = nm ? nm[1] : out.at(-1); if (!marker) break; } return out; }
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, days, drift = 0, pumpP = 0) { const r = prng(seed); const out = []; let p = 1 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - days * D1; for (let i = 0; i < days; i++) { const o = p; let ch = (r() - 0.5) * 0.08 + drift; const pump = r() < pumpP; if (pump) ch += 0.10 + r() * 0.15; const c = o * (1 + ch); const q = 2.5e8 * (0.4 + r() * 1.2) * (pump && r() < 0.5 ? 0.8 : 1); const v = q / o; out.push({ t: t0 + i * D1, o, h: Math.max(o, c) * (1 + r() * 0.03), l: Math.min(o, c) * (1 - r() * 0.03), c, v, q, tb: v * (0.35 + r() * 0.3) }); p = c; } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const tierOf = v => { if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const qq = (arr, p) => { const v = [...arr].sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(p * v.length))] : null; };

// ===== 資料 =====
const OLD = ["BTC", "ETH", "SOL"];
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
if (process.env.MOCK) for (const cn of OLD) { FO.coins[cn] = { fr: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)); for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); }
const OD = {};
for (const cn of OLD) { try { const r = process.env.MOCK ? { k: mock(cn.charCodeAt(0) * 7 + cn.length, DMONTHS * 30, 0.0005), miss: 0 } : await binanceK(cn + "USDT", "1d", ymList(DMONTHS)); if (r.k.length < 300) { console.log("大幣日K 太短", cn, r.k.length); continue; } OD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("大幣日K 失敗", cn, e.message); } }
console.log("大幣池", Object.entries(OD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), elapsed());
if (!OD.BTC) throw new Error("沒有 BTC 日K");

// 名額① 幣池：全部 USDT 永續（含下架）自 U_FROM 起的 1d
const U = {}; let N_DIR = 0, N_SYM = 0, K_FILES = 0;
if (process.env.MOCK) { for (let i = 0; i < +(process.env.N_COINS || 4) * 10; i++) { const d = mock(500 + i, DMONTHS * 30 - Math.floor(prng(900 + i)() * 200), -0.001, 0.02); U[`ALT${i}USDT`] = { d }; } N_SYM = Object.keys(U).length; }
else {
  const dirs = await listPrefixes("data/futures/um/monthly/klines/"); N_DIR = dirs.length;
  const syms = dirs.map(p => p.split("/").filter(Boolean).at(-1)).filter(s => /USDT$/.test(s) && !s.includes("_")); N_SYM = syms.length;
  console.log("目錄清單", dirs.length, "個；USDT 永續", syms.length, "個", elapsed());
  const lastYm = ymList(1)[0];
  await pool(syms, async sym => { try { const files = await listPrefixes(`data/futures/um/monthly/klines/${sym}/1d/`); const months = files.map(f => (f.match(/-1d-(\d{4}-\d{2})\.zip$/) || [])[1]).filter(Boolean).filter(m => m >= U_FROM && m <= lastYm).sort(); if (months.length < 2) return; const kk = await binanceK(sym, "1d", months, 3); K_FILES += months.length; if (kk.k.length >= 35) U[sym] = { d: kk.k, miss: kk.miss }; } catch (e) { console.log("幣池失敗", sym, e.message); } }, CONC);
  console.log("幣池取得", Object.keys(U).length, "個、月檔", K_FILES, elapsed());
}
const USYMS = Object.keys(U).sort();

// ===== 市場狀態（第十二輪定義）=====
const bD = OD.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), bA = atr(bD, 14);
const bIdx = new Map(bD.map((b, i) => [dk(b.t), i]));
const btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const upAt = t => { const u = btcUp.get(dk(t) - 1); return u == null ? "未知" : u ? "BTC>EMA50" : "BTC<EMA50"; };
const btcAt = t => { const i = bIdx.get(dk(t)); return i == null ? null : bD[i]; };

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
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}

const OUT = { created: new Date().toISOString(), dirs: N_DIR, usdtSyms: N_SYM, poolSyms: USYMS.length, kFiles: K_FILES, old: Object.fromEntries(Object.entries(OD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])) };
const L = ["# 策略實驗室 第六十三輪：C46 無量大漲日隔日反轉空（名額①，市場中性）＋ 接刀吸收空（名額②，BTC 日線）", "",
  `產生時間：${OUT.created}；名額① 幣池：目錄清單 ${N_DIR} 個、USDT 永續 ${N_SYM} 個、自 ${U_FROM || "mock"} 起有 ≥35 根日K 的 ${USYMS.length} 個（含下架幣；月檔 ${K_FILES} 個）；大幣池 ${Object.entries(OD).map(([k, v]) => `${k} 自 ${fmtD(v.d[0].t)}`).join("、")}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%；以訊號日前 30 日平均成交額分級）＋逐筆資金費率；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。「原本」＝波段A（run51 常數；事件型／市場中性原本基準仍待董事長裁示，裁示前照舊）。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤日K、t+1 日 00:00 開盤進場、出場在停損／停利價或收盤；B2 名額① 幣池用 data.binance.vision 目錄清單＝含之後下架的幣，名額② 單幣 BTC；B3 每日用「當時」前 30 日均成交額決定在不在池；B4 分級成本＋逐筆費率（只抓有訊號的幣月；對照組隨機幣以 0 計並報筆數）＋停損滑價 +0.5% 另列；B6 共試組數見統計行；B7 65／35、參數全用原文整數、不在樣本內最佳化；B8 名額① 對照＝同日隨機空同門檻幣 200 次 95 分位＋做多鏡像＋裸空 vs 對沖，名額② 對照＝taker <1 反面＋不看 taker＋隨機抽同筆數 200 次 95 分位；B9 分狀態／分 BTC 在 EMA50 上下／按年。", ""];

// ===== 名額①：C46 =====
// 每幣預算：30 日均成交額 liq[i]、ln q 的 30 日均值與標準差
const PRE = {};
for (const sym of USYMS) {
  const d = U[sym].d; const n = d.length; const liq = new Float64Array(n), mu = new Float64Array(n), sd = new Float64Array(n); const lq = d.map(b => Math.log(Math.max(b.q, 1)));
  let s = 0, s1 = 0, s2 = 0;
  for (let i = 0; i < n; i++) { s += d[i].q; s1 += lq[i]; s2 += lq[i] * lq[i]; if (i >= 30) { s -= d[i - 30].q; s1 -= lq[i - 30]; s2 -= lq[i - 30] * lq[i - 30]; } if (i >= 30) { liq[i] = s / 30; const m = s1 / 30; mu[i] = m; sd[i] = Math.sqrt(Math.max(1e-12, s2 / 30 - m * m)); } else { liq[i] = NaN; mu[i] = NaN; sd[i] = NaN; } }
  // 注意：liq/mu/sd 在索引 i 是「前 30 日（i−30..i−1）」：上面 s 累加到 i 後才減 i−30，等於 i−29..i；改為前一日取值
  PRE[sym] = { d, liq, mu, sd, lq, idx: new Map(d.map((b, i) => [dk(b.t), i])) };
}
const prev30 = (P, i) => i >= 31 ? { liq: P.liq[i - 1], mu: P.mu[i - 1], sd: P.sd[i - 1] } : null; // 用 i−1 的 30 日窗（i−30..i−1）
// 當日合格幣池（供隨機對照）：dayKey -> [{sym,i}]
const ELIG = new Map();
for (const sym of USYMS) { const P = PRE[sym]; for (let i = 31; i + 1 < P.d.length; i++) { const w = prev30(P, i); if (!(w.liq >= 1e8)) continue; const k = dk(P.d[i].t); let a = ELIG.get(k); if (!a) ELIG.set(k, a = []); a.push({ sym, i }); } }
// 費率：只抓訊號超集（|漲跌| ≥8%、任一 z）會用到的幣月
const FR = {}; let FR_FILES = 0, FR_MISS_FILES = 0;
{
  const need = new Set();
  for (const sym of USYMS) { const P = PRE[sym]; for (let i = 31; i + 1 < P.d.length; i++) { const w = prev30(P, i); if (!(w.liq >= 1e8)) continue; const r = P.d[i].c / P.d[i - 1].c - 1; if (Math.abs(r) < 0.08) continue; for (let k = i; k <= Math.min(P.d.length - 1, i + 5); k++) need.add(sym + "|" + new Date(P.d[k].t).toISOString().slice(0, 7)); } }
  const items = [...need].map(x => x.split("|"));
  if (process.env.MOCK) { for (const [sym] of items) { FR[sym] ||= []; } for (const sym of Object.keys(FR)) { const r = prng(sym.length * 13 + sym.charCodeAt(3)); const d = U[sym].d; for (let i = 0; i < d.length * 3; i++) FR[sym].push({ t: d[0].t + i * 8 * 36e5, f: (r() - 0.55) * 0.002 }); } }
  else await pool(items, async ([sym, ym]) => { try { const csv = await fetchZipCsv(`${BV}/fundingRate/${sym}/${sym}-fundingRate-${ym}.zip`, `/tmp/f-${sym}-${ym}.zip`); FR_FILES++; if (!csv) { FR_MISS_FILES++; return; } (FR[sym] ||= []).push(...parseF(csv)); } catch (e) { FR_MISS_FILES++; } }, CONC);
  for (const sym of Object.keys(FR)) FR[sym].sort((a, b) => a.t - b.t);
  console.log("費率幣月", items.length, "缺", FR_MISS_FILES, elapsed());
}
let FR_MISS_TR = 0, HF_MISS = 0; const SIG_CACHE = new Map();
// P: thr、zmax（z ≤ zmax）、zmin（z > zmin，高量版）、stop、tgtR、hold、topN、side、hedge、minLiq；o: costMul、stopSlip、pickFn（隨機對照）
function c46(P, o = {}) {
  const thr = P.thr ?? 0.10, zmax = P.zmax ?? 0, zmin = P.zmin ?? -Infinity, stop = P.stop ?? 0.08, tgtR = P.tgtR ?? 1.5, hold = P.hold ?? 3, topN = P.topN ?? 3, side = P.side ?? -1, hedge = P.hedge ?? true, minLiq = P.minLiq ?? 1e8;
  const slip = o.stopSlip || 0, costMul = o.costMul || 1, pickFn = o.pickFn || null; const r = stop;
  // 1) 訊號（同參數快取，隨機對照 200 次不重算）
  const sigKey = [thr, zmax, zmin, side, minLiq].join("|"); let byDay = SIG_CACHE.get(sigKey);
  if (!byDay) { byDay = new Map(); for (const sym of USYMS) { const P0 = PRE[sym]; const d = P0.d; for (let i = 31; i + 1 < d.length; i++) { const w = prev30(P0, i); if (!(w.liq >= minLiq)) continue; const ret = d[i].c / d[i - 1].c - 1; if (side < 0 ? ret < thr : ret > -thr) continue; const z = (P0.lq[i] - w.mu) / w.sd; if (!(z <= zmax && z > zmin)) continue; const k = dk(d[i].t); let a = byDay.get(k); if (!a) byDay.set(k, a = []); a.push({ sym, i, ret, z, liq: w.liq }); } } SIG_CACHE.set(sigKey, byDay); }
  const out = [];
  for (const [k, arr] of byDay) {
    arr.sort((a, b) => Math.abs(b.ret) - Math.abs(a.ret));
    for (const sg of arr.slice(0, topN)) {
      let sym = sg.sym, i = sg.i, liq = sg.liq;
      if (pickFn) { const pk = pickFn(k, sg.sym); if (!pk) continue; sym = pk.sym; i = pk.i; liq = prev30(PRE[sym], i).liq; }
      const D = PRE[sym].d; const e = D[i + 1].o; if (!(e > 0)) continue;
      const st = side < 0 ? e * (1 + r) : e * (1 - r), tg = side < 0 ? e * (1 - r * tgtR) : e * (1 + r * tgtR);
      let ex = null, tx = null, why = ""; const t0 = D[i + 1].t;
      for (let kk = i + 1; kk < D.length && kk <= i + hold; kk++) {
        const b = D[kk]; const hitS = side < 0 ? b.h >= st : b.l <= st, hitT = side < 0 ? b.l <= tg : b.h >= tg;
        if (hitS) { const gap = side < 0 ? b.o >= st : b.o <= st; ex = (gap ? b.o : st) * (1 + (side < 0 ? slip : -slip)); tx = b.t + D1; why = kk === i + 1 ? (gap ? "停損（進場日跳空）" : "停損（進場日）") : (gap ? "停損（跳空）" : "停損"); break; }
        if (hitT) { const gap = side < 0 ? b.o <= tg : b.o >= tg; ex = gap ? b.o : tg; tx = b.t + D1; why = "停利 " + tgtR + "R"; break; }
        if (kk === i + hold) { ex = b.c; tx = b.t + D1; why = `${hold} 日收盤`; break; }
      }
      if (ex == null) { const b = D.at(-1); ex = b.c; tx = b.t + D1; why = "下架／資料結束"; }
      const legP = side * (ex - e) / e / r;
      let legF = 0, nF = 0; const fa = FR[sym]; if (fa) { for (const x of fa) { if (x.t >= t0 && x.t < tx) { legF += -side * x.f / r; nF++; } } } if (!nF) FR_MISS_TR++;
      let costR = tierOf(liq) * costMul / r;
      let hedgeR = 0; if (hedge) { const b0 = btcAt(t0), b1 = btcAt(tx - D1) || bD.at(-1); if (b0 && b1) { hedgeR = -side * (b1.c / b0.o - 1) / r; let hf = 0; for (let dd = dk(t0); dd < dk(tx); dd++) { const f = frAt("BTC", dd); if (isNaN(f)) { HF_MISS++; continue; } hf += f / 100; } hedgeR += side * hf / r; costR += 0.0014 * costMul / r; } }
      out.push({ cn: sym, t: t0, tx, R: legP + legF + hedgeR - costR, gross: legP + legF + hedgeR, legP, legF, hedgeR, costR, why: (side < 0 ? "空·" : "多·") + why, state: stateAt(t0), up: upAt(t0), ret: sg.ret, z: sg.z, holdDays: Math.round((tx - t0) / D1) });
    }
  }
  return out;
}
const T1_0 = USYMS.length ? Math.min(...USYMS.map(s => U[s].d[0].t)) + 31 * D1 : bD[0].t, T1_1 = bD.at(-1).t + D1, T1_CUT = T1_0 + SPLIT * (T1_1 - T1_0);
const seg1 = (tr, mo = 9) => ({ IS: portfolio(tr, T1_0, T1_CUT, mo, T1_1), OOS: portfolio(tr, T1_CUT, Infinity, mo, T1_1), ALL: portfolio(tr, T1_0, Infinity, mo, T1_1) });
function randomCtl1(P, seedBase) {
  const avg = [], dds = [], wins = [];
  for (let s = 0; s < RUNS; s++) { const rr = prng(seedBase + s); const pickFn = (k, sym) => { const a = ELIG.get(k); if (!a || !a.length) return null; const c = a.filter(x => x.sym !== sym); if (!c.length) return null; return c[Math.floor(rr() * c.length)]; }; const tr = c46(P, { pickFn }); const pp = portfolio(tr, T1_0, Infinity, 9, T1_1); avg.push(pp.avgR); dds.push(pp.dd); wins.push(pp.win); }
  return { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), ddMed: qq(dds, 0.5), dd05: qq(dds, 0.05), winMed: qq(wins, 0.5), win95: qq(wins, 0.95) };
}
{
  const DEFN = "定義（queue 原文 12/21，會前寫死；4 個參數）：幣池＝每日前 30 日均成交額 ≥1 億U 的 Binance USDT 永續（目錄清單含下架幣）；訊號＝t 日收盤漲 ≥+10% 且 量衝擊 z＝(ln 成交額t − 前 30 日 ln 均值)／前 30 日標準差 ≤0 → t+1 日 00:00 UTC 開盤空＋等額多 BTC 對沖；停損＝+8%＝1R（日K 高點觸發；跳空以開盤出）；停利 −12%（1.5R）或持 3 日收盤平；同日取漲幅最大 3 檔；組合上限 9 檔；費率逐筆、BTC 腿費率 fo-daily。鄰近 9 組：門檻 8%／12%、z≤−0.5、停損 4／6／10／12%、持 2／4 日。另列：裸空、高量版 z>1、做多鏡像、只 BTC<EMA50／>EMA50、成本 ×1.5／×2、滑價 +0.5%、停利 1.2R／2R。對照：同日隨機空同門檻任一幣 200 次 95 分位。來源：Bianchi、Babiak & Dickerson 2022 Riksbank WP 413（每日 3×3 雙重排序、低量組做多輸家空贏家；等權毛 1.22%／日、Binance USDT 扣成本後作者自己算轉負；無樣本外）。";
  L.push(`## 名額①：C46 無量大漲日隔日反轉空（市場中性；原本＝波段A run51 常數；另比隨機同門檻幣 95 分位）`, "", DEFN, "", `判定段 ${fmtD(T1_0)}～${fmtD(T1_1)}，樣本內 ${fmtD(T1_0)}～${fmtD(T1_CUT)}／樣本外 ${fmtD(T1_CUT)}～${fmtD(T1_1)}`, "");
  const P = { thr: 0.10, zmax: 0, stop: 0.08, tgtR: 1.5, hold: 3, topN: 3, side: -1, hedge: true, minLiq: 1e8 };
  const raw = c46(P), v = seg1(raw), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  const rc = randomCtl1(P, 6300); const beatRandom = v.ALL.avgR > rc.avg95;
  const fSum = +raw.reduce((a, x) => a + x.legF, 0).toFixed(1), pSum = +raw.reduce((a, x) => a + x.legP, 0).toFixed(1), cSum = +raw.reduce((a, x) => a + x.costR, 0).toFixed(1), hSum = +raw.reduce((a, x) => a + x.hedgeR, 0).toFixed(1);
  const nDays = new Set(raw.map(x => dk(x.t))).size;
  const o = { res: v, judge: j, be, wl, ctl: rc, neigh: {}, extra: {}, raw: raw.length, days: nDays, legs: { price: pSum, funding: fSum, hedge: hSum, cost: cSum } }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `主版：訊號 ${raw.length} 筆（${nDays} 個訊號日）、組合上限後 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；四腿合計（未扣組合上限）：價格 ${pSum}R、費率 ${fSum}R、BTC 對沖 ${hSum}R、成本 −${cSum}R；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分 BTC：${byU(v.ALL)}；按年：${byY(v.ALL)}`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT(`主版 無量大漲空＋對沖 BTC（10%／z≤0／8%／1.5R／3 日）${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機同門檻幣）" : "（沒贏過隨機同門檻幣）"}`, v));
  const NEIGH = [["門檻 8%", { thr: 0.08 }], ["門檻 12%", { thr: 0.12 }], ["z ≤ −0.5", { zmax: -0.5 }], ["停損 4%（×0.5）", { stop: 0.04 }], ["停損 6%（×0.75）", { stop: 0.06 }], ["停損 10%（×1.25）", { stop: 0.10 }], ["停損 12%（×1.5）", { stop: 0.12 }], ["持 2 日", { hold: 2 }], ["持 4 日", { hold: 4 }]];
  for (const [nm, q] of NEIGH) { const rr = c46({ ...P, ...q }), vv = seg1(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const onlyUp = (tr, u) => tr.filter(x => x.up === u);
  const EXTRA = [["裸空（不對沖）", { P: { ...P, hedge: false } }], ["高量版（z>1，原文說應較差）", { P: { ...P, zmax: Infinity, zmin: 1 } }], ["做多鏡像（跌 ≥10% 且 z≤0 → 多、對沖空 BTC）", { P: { ...P, side: 1 } }], ["只 BTC<EMA50 時段", { filt: tr => onlyUp(tr, "BTC<EMA50") }], ["只 BTC>EMA50 時段", { filt: tr => onlyUp(tr, "BTC>EMA50") }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.5%", { o: { stopSlip: 0.005 } }], ["停利 1.2R", { P: { ...P, tgtR: 1.2 } }], ["停利 2.0R", { P: { ...P, tgtR: 2.0 } }], ["同日只取 1 檔", { P: { ...P, topN: 1 } }]];
  for (const [nm, q] of EXTRA) { let rr = c46(q.P || P, q.o || {}); if (q.filt) rr = q.filt(rr); const vv = seg1(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 1; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）；整筆無費率 ${FR_MISS_TR} 筆（含各變體累計）、BTC 腿缺費率日 ${HF_MISS}`);
  L.push(`對照組（審查表 B.8）：同日隨機空同門檻任一幣 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}%、最好 5 分位 ${rc.dd05}% → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（「無量大漲」有資訊）" : "沒贏過 95 分位 ❌（無量大漲沒資訊，差別只是同期做空山寨本身）"}；高量版 ${o.extra["高量版（z>1，原文說應較差）"].res.ALL.avgR}R（原文預期應比低量差）；做多鏡像 ${o.extra["做多鏡像（跌 ≥10% 且 z≤0 → 多、對沖空 BTC）"].res.ALL.avgR}R；裸空 ${o.extra["裸空（不對沖）"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機同門檻幣 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C46 無量大漲日隔日反轉空（10%／z≤0／8%／1.5R／3 日、對沖）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；市場中性題用波段A 當原本是結構性不公平（同 run59～run62），裁示後重判；原文無樣本外、Binance 扣成本已轉負已列明`, "");
  const byCoin = Object.entries(v.ALL.byCoin).sort((a, b) => a[1].sumR - b[1].sumR);
  L.push(`最差 5 檔：${byCoin.slice(0, 5).map(([k, x]) => `${k} ${x.sumR}R（${x.n} 筆）`).join("、")}；最好 5 檔：${byCoin.slice(-5).reverse().map(([k, x]) => `${k} ${x.sumR}R（${x.n} 筆）`).join("、")}；費率腿佔毛利 ${pSum + fSum + hSum !== 0 ? Math.round(fSum / (pSum + fSum + hSum) * 100) : 0}%、對沖腿 ${pSum + fSum + hSum !== 0 ? Math.round(hSum / (pSum + fSum + hSum) * 100) : 0}%`, "");
  OUT.exp1 = o; console.log("名額① C46", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}

// ===== 名額②：接刀吸收空（BTC 1d）=====
// P: drop、tk、tgtR、hold、tkMax（反面對照用：taker < tkMax）、useTk（false＝不看 taker）、cn
function knife(P, o = {}) {
  const drop = P.drop ?? 0.02, tk = P.tk ?? 1.0, tgtR = P.tgtR ?? 1.5, hold = P.hold ?? 3, tkMax = P.tkMax ?? Infinity, useTk = P.useTk ?? true, cn = P.cn || "BTC"; const costMul = o.costMul || 1, pickSet = o.pickSet || null;
  const d = (OD[cn] || {}).d; if (!d) return { tr: [], skipGap: 0, sig: 0 }; const E = cn === "BTC" ? bE : ema(d.map(x => x.c), 50); const out = []; let skipGap = 0, sig = 0;
  const fee = cn === "BTC" || cn === "ETH" ? 0.0014 : 0.0025;
  for (let i = 50; i + 1 < d.length; i++) {
    const b = d[i]; if (!(b.c < E[i])) continue; const ret = b.c / d[i - 1].c - 1; if (!(ret <= -drop)) continue;
    const taker = b.v - b.tb > 0 ? b.tb / (b.v - b.tb) : NaN; if (useTk && !(taker >= tk && taker < tkMax)) continue; if (pickSet && !pickSet.has(i)) continue;
    sig++;
    const e = d[i + 1].o, st = b.h; if (!(st > e)) { skipGap++; continue; } const r = (st - e) / e, tg = e * (1 - r * tgtR);
    let ex = null, tx = null, why = ""; const t0 = d[i + 1].t;
    for (let k = i + 1; k < d.length && k <= i + hold; k++) { const x = d[k]; if (x.h >= st) { const gap = x.o >= st; ex = gap ? x.o : st; tx = x.t + D1; why = k === i + 1 ? "停損（進場日）" : gap ? "停損（跳空）" : "停損"; break; } if (x.l <= tg) { ex = x.o <= tg ? x.o : tg; tx = x.t + D1; why = "停利 " + tgtR + "R"; break; } if (k === i + hold) { ex = x.c; tx = x.t + D1; why = `${hold} 日收盤`; break; } }
    if (ex == null) { const x = d.at(-1); ex = x.c; tx = x.t + D1; why = "資料結束"; }
    const legP = -(ex - e) / e / r; let legF = 0; for (let dd = dk(t0); dd < dk(tx); dd++) { const f = frAt(cn, dd); if (isNaN(f)) continue; legF += f / 100 / r; }
    const costR = fee * costMul / r;
    out.push({ cn, t: t0, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why: "空·" + why, state: stateAt(t0), up: upAt(t0), taker: +taker.toFixed(3), ret, rPct: +(r * 100).toFixed(2), holdDays: Math.round((tx - t0) / D1) });
  }
  return { tr: out, skipGap, sig };
}
const T2_0 = bD[50].t, T2_1 = bD.at(-1).t + D1, T2_CUT = T2_0 + SPLIT * (T2_1 - T2_0);
const seg2 = tr => ({ IS: portfolio(tr, T2_0, T2_CUT, 1, T2_1), OOS: portfolio(tr, T2_CUT, Infinity, 1, T2_1), ALL: portfolio(tr, T2_0, Infinity, 1, T2_1) });
{
  const DEFN = "定義（觀察員2 12/21 原文＋審查員 12/21 出場修正，會前寫死；5 個參數）：BTC 日線（2020-12 起）：t 日收 < 日線 EMA50 且 當日跌 ≥2% 且 當日 taker 買賣比（taker 買量÷taker 賣量，Binance 日K 自帶欄位）≥1.00 → t+1 日 00:00 UTC 開盤空；停損＝t 日最高＝1R（開盤已高於 t 日高的跳過並計數）；出場＝+1.5R 停利／第 3 根日K 收盤／停損，先到者（同日同碰以停損計）。鄰近 6 組：跌 1.5／2.5%、taker 0.95／1.05、持 2／4 日。另列：停利 1.2R／2R、ETH／SOL、成本 ×1.5／×2。對照：taker <1.00 反面、不看 taker、從不看 taker 的日子隨機抽同筆數 200 次 95 分位。費率用 fo-daily（2024-05 起；之前以 0 計）。";
  L.push("## 名額②：接刀吸收空（BTC 日線；原本＝波段A run51 常數；另比反面對照與隨機抽樣 95 分位）", "", DEFN, "", `判定段 ${fmtD(T2_0)}～${fmtD(T2_1)}，樣本內 ${fmtD(T2_0)}～${fmtD(T2_CUT)}／樣本外 ${fmtD(T2_CUT)}～${fmtD(T2_1)}`, "");
  const P = { drop: 0.02, tk: 1.0, tgtR: 1.5, hold: 3, cn: "BTC" };
  const m = knife(P), raw = m.tr, v = seg2(raw), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  const neg = knife({ ...P, tk: -Infinity, tkMax: 1.0 }), all = knife({ ...P, useTk: false });
  const vNeg = seg2(neg.tr), vAll = seg2(all.tr);
  // 隨機抽同筆數
  const allIdx = []; { const d = bD; for (let i = 50; i + 1 < d.length; i++) { if (d[i].c < bE[i] && d[i].c / d[i - 1].c - 1 <= -P.drop) allIdx.push(i); } }
  const avgs = [], wins = [], dds = []; for (let s = 0; s < RUNS; s++) { const rr = prng(6400 + s); const pick = new Set(); const cand = [...allIdx]; const want = Math.min(raw.length, cand.length); while (pick.size < want && cand.length) { const k = Math.floor(rr() * cand.length); pick.add(cand[k]); cand.splice(k, 1); } const t = knife({ ...P, useTk: false }, { pickSet: pick }); const pp = portfolio(t.tr, T2_0, Infinity, 1, T2_1); avgs.push(pp.avgR); wins.push(pp.win); dds.push(pp.dd); }
  const rc = { runs: RUNS, avgMed: qq(avgs, 0.5), avg95: qq(avgs, 0.95), avg05: qq(avgs, 0.05), winMed: qq(wins, 0.5), ddMed: qq(dds, 0.5) }; const beatRandom = v.ALL.avgR > rc.avg95;
  const o = { res: v, judge: j, be, wl, ctl: rc, neg: vNeg, all: vAll, skipGap: m.skipGap, sig: m.sig, neigh: {}, extra: {} }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  const tkMean = raw.length ? mean(raw.map(x => x.taker)) : null, rMean = raw.length ? mean(raw.map(x => x.rPct)) : null;
  L.push("### 基準", "", `主版：訊號日 ${m.sig}、跳過（開盤已在前日高之上）${m.skipGap}、成交 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；平均 taker ${tkMean}、平均停損距離 ${rMean}%；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；按年：${byY(v.ALL)}`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT(`主版 接刀吸收空（<EMA50／跌 2%／taker ≥1.00／前日高／1.5R／3 日）${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機抽樣）" : "（沒贏過隨機抽樣）"}`, v),
    rowT(`　對照：同跌幅但 taker <1.00（反面；${byW(vNeg.ALL)}）`, vNeg), rowT(`　對照：不看 taker（全部 <EMA50 且跌 ≥2% 日；${byW(vAll.ALL)}）`, vAll));
  const NEIGH = [["跌 1.5%", { drop: 0.015 }], ["跌 2.5%", { drop: 0.025 }], ["taker 0.95", { tk: 0.95 }], ["taker 1.05", { tk: 1.05 }], ["持 2 日", { hold: 2 }], ["持 4 日", { hold: 4 }]];
  for (const [nm, q] of NEIGH) { const rr = knife({ ...P, ...q }).tr, vv = seg2(rr), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["停利 1.2R", { P: { ...P, tgtR: 1.2 } }], ["停利 2.0R", { P: { ...P, tgtR: 2.0 } }], ["ETH 同規則", { P: { ...P, cn: "ETH" } }], ["SOL 同規則", { P: { ...P, cn: "SOL" } }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }]];
  for (const [nm, q] of EXTRA) { const rr = knife(q.P || P, q.o || {}).tr, vv = seg2(rr), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 3; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom; o.beatNeg = v.ALL.avgR > vNeg.ALL.avgR;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom && o.beatNeg; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋對照 3）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組：taker <1.00 反面 ${vNeg.ALL.n} 筆 ${vNeg.ALL.avgR}R（主版 ${v.ALL.avgR}R ${o.beatNeg ? "較好 ✅＝taker 條件有資訊" : "沒較好 ❌＝taker 條件沒資訊"}）；不看 taker ${vAll.ALL.n} 筆 ${vAll.ALL.avgR}R；隨機抽同筆數 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05} → 主版 ${beatRandom ? "贏過 95 分位 ✅" : "沒贏過 95 分位 ❌"}`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；對照 ${beatRandom && o.beatNeg ? "都過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, [...(beatRandom ? [] : ["沒贏過隨機抽樣 95 分位"]), ...(o.beatNeg ? [] : ["沒贏過 taker <1 反面對照（條件無資訊）"])]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】接刀吸收空（BTC；<EMA50／跌 2%／taker ≥1／前日高／1.5R／3 日）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；BTC 單幣程式化空單用波段A 當原本（12/09 決議 BTC<EMA50 期間程式化空單不佔名額，本題因「taker 吸收」是新角度由 12/21 會議特准排一次）`, "");
  OUT.exp2 = o; console.log("名額② 接刀吸收空", v.ALL.n, verdict, "贏隨機", beatRandom, "贏反面", o.beatNeg, elapsed());
}
const o1 = OUT.exp1, o2 = OUT.exp2;
L.push(`結論：名額① C46 無量大漲日隔日反轉空（對沖）：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs 隨機同門檻幣 95 分位 ${o1.ctl.avg95}R ${o1.beatRandom ? "贏過" : "沒贏過"}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R；裸空 ${o1.extra["裸空（不對沖）"].res.ALL.avgR}R；高量版 ${o1.extra["高量版（z>1，原文說應較差）"].res.ALL.avgR}R；做多鏡像 ${o1.extra["做多鏡像（跌 ≥10% 且 z≤0 → 多、對沖空 BTC）"].res.ALL.avgR}R；價格腿 ${o1.legs.price}R／費率腿 ${o1.legs.funding}R／對沖腿 ${o1.legs.hedge}R／成本 −${o1.legs.cost}R；按月正月 ${o1.month.pos}/${o1.month.months}）。名額② 接刀吸收空（BTC）：鐵律 ${o2.verdict}／審查表 ${o2.audit.res}（主版 ${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%／合計 ${o2.res.ALL.sumR}R／一年 ${o2.res.ALL.perYear}R；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R、樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；反面 taker<1 ${o2.neg.ALL.n} 筆 ${o2.neg.ALL.avgR}R；不看 taker ${o2.all.ALL.n} 筆 ${o2.all.ALL.avgR}R；隨機 95 分位 ${o2.ctl.avg95}R；鄰近鐵律 ${o2.overfit.pass}/${o2.overfit.n}；成本 ×1.5 ${o2.extra["成本 ×1.5"].res.ALL.avgR}R；ETH ${o2.extra["ETH 同規則"].res.ALL.n} 筆 ${o2.extra["ETH 同規則"].res.ALL.avgR}R、SOL ${o2.extra["SOL 同規則"].res.ALL.n} 筆 ${o2.extra["SOL 同規則"].res.ALL.avgR}R；按月正月 ${o2.month.pos}/${o2.month.months}）。合格才上線；全部虛擬單、不是投資建議。`);
await fs.writeFile("lab/report63.md", L.join("\n"));
await fs.writeFile("lab/results63.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
