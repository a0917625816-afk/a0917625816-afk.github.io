// 策略實驗室 第六十一輪（12/20 會議決議）
// 名額①（千元帳戶經理 12/15 登記的「ETH／BTC 比值趨勢」；定義照 queue 原文、會前寫死；3 個參數）：
//   比值＝ETHUSDT 永續日收盤÷BTCUSDT 永續日收盤（UTC，只用已收盤日K）；比值收在自身 SMA20 之上 → 隔日開盤 多 ETH＋等額空 BTC，收在 SMA20 之下 → 反過來；只在比值「穿越」SMA20 時換邊（停損反手制）；
//   停損＝比值對進場不利 2×ATR14（ATR＝比值日對數變化絕對值 14 日均）＝1R，以日收盤判定、次日開盤出場；無停利；停損後要等下一次穿越才再進（主版）；另列「停損後次日仍同側即重進」。
//   成本：兩腿各算分級成本（BTC／ETH 都 ≥20 億U＝0.14% 來回，一組 0.28%）＋兩腿資金費率淨額（fo-daily.json 日檔）＋停損滑價另列。
//   鄰近 6 組（會前寫死）：SMA 15／18／25／27、停損 1.5／2.5×ATR。另列：反方向（逆勢）、停損後同側重進、成本 ×1.5／×2、停損滑價 0.3%、只做「多 ETH 空 BTC」腿、只做「空 ETH 多 BTC」腿。
//   對照（審查表 B.8）：同進出日、方向隨機（擲硬幣）200 次取 95 分位＝比值趨勢方向有沒有資訊；鐵律的「原本」＝波段A（run51 常數；市場中性原本基準待董事長裁示，裁示前照舊）。
// 名額②（CEO 網上研究 12/19 登記的 C44「日K 窄實體突破」；Andrea Unger 2026；定義照 queue 原文改成我們的口徑、會前寫死；3 個參數＋1 停損）：
//   幣池 BTC／ETH／SOL 永續（日K 判訊號、4h K 執行，解決同日停損／成交先後）；訊號日 D：|收−開| < 0.75×(高−低)；
//   多版＝D+1 於「D 收盤＋D 振幅」掛買停；空版＝D+1 於「D 收盤−D 振幅」掛賣停；成交後停損 1.5×ATR14(日)＝1R（原文固定 3,000 美元／10 萬部位≈3%）；D+1 最後一根 4h 收盤平倉（當日沖銷）；同一根 4h 內同時碰到成交與停損＝算停損（保守）。
//   主版＝雙向（多版＋空版都掛，哪邊先成交做哪邊、一天最多一筆）；另列：只多、只空、BTC>EMA50 只多／<EMA50 只空（狀態版）。
//   鄰近 6 組（會前寫死）：實體比 0.6／0.9、觸發距離 0.8／1.2×振幅、停損 1.0／2.0×ATR。另列：成本 ×1.5／×2、停損滑價 0.3%、持到 D+2 收盤。
//   對照（審查表 B.8）：同幣同筆數「非窄實體日」隨機抽、同掛法同出場 200 次 95 分位＝窄實體條件有沒有資訊。鐵律原本＝波段A（run51 常數）。
// 偏誤交代（審查表 B）：B1 只用已收盤日K／4h K、次日開盤或掛單成交進場；B2/B3 固定大幣、無幣池選擇；B4 分級成本（前一日 30 日均成交額）＋資金費率日檔（缺以 0 計並報缺檔數）＋停損滑價另列；B6 每題共試組數寫在報告；B7 65／35、參數全用原文整數或常用值、不在樣本內最佳化；B8 對照組（隨機方向／隨機日 200 次 95 分位、反方向、只多／只空）；B9 分狀態／分 BTC 在 EMA50 上下。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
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
const SIX = ["BTC", "ETH", "SOL"];
const H4 = 4 * 36e5;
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
/*for (const cn of LIST19) { if (DD[cn]) { CD[cn] = { d: DD[cn].d.filter(b => b.t >= Date.now() - CMONTHS * 31 * D1), miss: 0 }; continue; } try { const r = process.env.MOCK ? { k: mock(cn + "c", D1, CMONTHS), miss: 0 } : await binanceK(cn, "1d", CMONTHS); if (r.k.length < 60) { console.log("日K 太短", cn, r.k.length); continue; } CD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("日K 失敗", cn, e.message); } }
*/
// 4h 三幣（名額② 執行用）
const H4D = {};
for (const cn of SIX) { try { const r = process.env.MOCK ? { k: mock(cn + "h", H4, DMONTHS), miss: 0 } : await binanceK(cn, "4h", DMONTHS); if (r.k.length < 2000) { console.log("4h 太短", cn, r.k.length); continue; } H4D[cn] = { h: r.k, miss: r.miss }; } catch (e) { console.log("4h 失敗", cn, e.message); } }
console.log("4h 三幣", Object.entries(H4D).map(([k, v]) => `${k} ${v.h.length} 根`).join("；"), elapsed());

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
const OUT = { created: new Date().toISOString(), coins: Object.fromEntries(Object.entries(DD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])), h4: Object.fromEntries(Object.entries(H4D).map(([k, v]) => [k, v.h.length])) };
const L = ["# 策略實驗室 第六十一輪：ETH／BTC 比值趨勢（名額①，市場中性）＋ C44 日K 窄實體突破（名額②，BTC／ETH／SOL 日K 判訊號、4h 執行）", "",
  `產生時間：${OUT.created}；日K：${Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}（缺 ${v.miss} 月）`).join("、")}；4h：${Object.entries(H4D).map(([k, v]) => `${k} ${v.h.length} 根`).join("、")}；判定段 ${fmtD(TD0)}～${fmtD(TD1)}，樣本內 ${fmtD(TD0)}～${fmtD(TCUT)}／樣本外 ${fmtD(TCUT)}～${fmtD(TD1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋資金費率日檔；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。兩個名額的「原本」＝波段A（run51 常數；市場中性原本基準仍待董事長裁示，裁示前照舊）；名額① 另報「vs 隨機方向 95 分位」、名額② 另報「vs 隨機日 95 分位」。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤日K／4h K、次日開盤或掛單成交進場；B2/B3 固定大幣（BTC／ETH／SOL），無幣池選擇；B4 分級成本（前一日 30 日均成交額；比值題兩腿各算）＋資金費率日檔（比值題算兩腿淨額；缺以 0 計並報缺檔數）＋停損滑價另列；B6 各題共試組數見統計行；B7 65／35、參數全用原文整數或常用值、不在樣本內最佳化；B8 對照組（隨機方向／隨機日 200 次 95 分位、反方向、只多／只空）；B9 分狀態／分 BTC 在 EMA50 上下。", ""];
let FR_MISS = 0;

// ===== 名額①：ETH／BTC 比值趨勢 =====
function ratioTrend(P, o = {}) {
  const n = P.sma ?? 20, k = P.stopK ?? 2, an = 14, rev = !!P.reverse, reenter = !!P.reenter, slip = o.stopSlip || 0, costMul = o.costMul || 1, onlySide = P.onlySide || 0, signFn = o.signFn || null;
  const B = PRE1.BTC, E = PRE1.ETH; if (!B || !E) return [];
  // 對齊日期
  const days = []; for (const [d, i] of B.idx) { const j = E.idx.get(d); if (j != null) days.push({ d, i, j }); } days.sort((a, b) => a.d - b.d);
  const lr = days.map(x => Math.log(E.d[x.j].c / B.d[x.i].c)), ratio = lr.map(Math.exp);
  const S = sma(ratio, n); const dlr = lr.map((x, i) => i ? Math.abs(x - lr[i - 1]) : NaN); const A = sma(dlr.map(x => isNaN(x) ? 0 : x), an);
  const out = []; let pos = 0, entK = -1, ent = 0, r = 0, legF = 0, tradeNo = 0, stoppedSide = 0;
  const close = (kx, exLr, why) => { const x = days[kx]; const legP = pos * (exLr - ent) / r; const costR = (tierOf(B.liq.get(days[entK].d)) + tierOf(E.liq.get(days[entK].d))) * costMul / r; const t0 = E.d[days[entK].j].t;
    out.push({ cn: pos > 0 ? "多ETH空BTC" : "空ETH多BTC", t: t0, tx: x ? E.d[x.j].t : TD1, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, state: stateAt(t0), up: upAt(t0) }); pos = 0; };
  for (let kx = Math.max(n, an) + 1; kx < days.length - 1; kx++) {
    const x = days[kx]; if (isNaN(S[kx]) || !(A[kx] > 0)) continue;
    const above = ratio[kx] > S[kx], prevAbove = ratio[kx - 1] > S[kx - 1]; const cross = above !== prevAbove;
    let side = above ? 1 : -1; if (rev) side = -side;
    // 持倉中：每日累費率、檢查停損（日收判定）、檢查反向穿越
    if (pos !== 0) { const fE = frAt("ETH", x.d), fB = frAt("BTC", x.d); if (isNaN(fE) || isNaN(fB)) FR_MISS++; else legF += (pos > 0 ? (fB - fE) : (fE - fB)) / 100 / r;
      const adverse = pos * (lr[kx] - ent) <= -r; const flip = cross && (signFn ? true : side !== pos); // 隨機方向對照：同樣在每次穿越換手，只是方向擲硬幣
      if (adverse) { const nx = days[kx + 1]; const exLr = Math.log(E.d[nx.j].o / B.d[nx.i].o) - pos * slip; stoppedSide = pos; close(kx + 1, exLr, "停損（日收判定、次日開盤出）"); tradeNo++; }
      else if (flip) { const nx = days[kx + 1]; const exLr = Math.log(E.d[nx.j].o / B.d[nx.i].o); close(kx + 1, exLr, "穿越反手"); tradeNo++; stoppedSide = 0; }
      else continue; }
    if (pos !== 0) continue;
    // 空手：穿越才進；停損後同側要等下一次穿越（主版）或次日重進（reenter）
    let go = 0; if (cross) go = side; else if (reenter && stoppedSide !== 0 && !signFn) go = side;
    if (go && signFn) go = signFn() < 0.5 ? 1 : -1; // 主版：停損後等下一次穿越；reenter 版：停損後次日即重進
    if (!go) continue; if (onlySide && go !== onlySide) continue;
    const nx = days[kx + 1]; r = k * A[kx]; if (!(r > 0.002)) continue; ent = Math.log(E.d[nx.j].o / B.d[nx.i].o); entK = kx + 1; pos = go; legF = 0; stoppedSide = 0;
  }
  if (pos !== 0) { const kx = days.length - 1; close(kx, lr[kx], "判定段結束未平"); }
  return out;
}
{
  const DEFN = "定義（queue 原文 12/15，會前寫死；3 個參數）：比值＝ETHUSDT 永續日收盤÷BTCUSDT 永續日收盤（UTC 已收盤日K）；比值收在自身 SMA20 之上 → 隔日開盤 多 ETH＋等額空 BTC；收在 SMA20 之下 → 空 ETH＋多 BTC；只在比值穿越 SMA20 時換邊（停損反手制）；停損＝比值對進場不利 2×ATR14（ATR＝比值日對數變化絕對值 14 日均）＝1R，以日收盤判定、次日開盤出場；無停利；停損後要等下一次穿越才再進（主版）。成本：兩腿各算分級成本＋兩腿費率淨額（日檔）＋停損滑價另列。鄰近 6 組：SMA 15／18／25／27、停損 1.5／2.5×ATR。另列：反方向（逆勢）、停損後次日仍同側即重進、只做多 ETH 腿、只做空 ETH 腿、成本 ×1.5／×2、停損滑價 0.3%。對照：同進出日、方向擲硬幣 200 次 95 分位。判定：鐵律對波段A 常數；另報 vs 隨機方向。家族：市場中性（相對強弱趨勢），之前沒測過。";
  L.push("## 名額①：ETH／BTC 比值趨勢（市場中性；原本＝波段A run51 常數；另比隨機方向 95 分位）", "", DEFN, "");
  const P = { sma: 20, stopK: 2 };
  const raw = ratioTrend(P), v = segT(raw, 3), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  // 隨機方向對照：同進出時點（用主版的穿越日）、方向擲硬幣
  const avg = [], dds = [], wins = []; for (let s = 0; s < RUNS; s++) { const rr = prng(7100 + s); const rrw = ratioTrend(P, { signFn: rr }); const pp = portfolio(rrw, TD0, Infinity, 3, TD1); avg.push(pp.avgR); dds.push(pp.dd); wins.push(pp.win); }
  const rc = { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), ddMed: qq(dds, 0.5), dd05: qq(dds, 0.05), winMed: qq(wins, 0.5), win95: qq(wins, 0.95) }; const beatRandom = v.ALL.avgR > rc.avg95;
  const hold = raw.length ? +(raw.reduce((a, x) => a + (x.tx - x.t) / D1, 0) / raw.length).toFixed(1) : 0;
  const o = { res: v, judge: j, be, wl, ctl: rc, neigh: {}, extra: {}, raw: raw.length, holdDays: hold }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `主版：全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；平均持有 ${hold} 天；損益兩平成本倍數 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分 BTC：${byU(v.ALL)}；分腿：${byC(v.ALL)}；按年：${byY(v.ALL)}；費率缺檔 ${FR_MISS} 日`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT(`主版 SMA20／2×ATR14 停損反手${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機方向）" : "（沒贏過隨機方向）"}`, v));
  const NEIGH = [["SMA 15", { sma: 15 }], ["SMA 18", { sma: 18 }], ["SMA 25", { sma: 25 }], ["SMA 27", { sma: 27 }], ["停損 1.5×ATR", { stopK: 1.5 }], ["停損 2.5×ATR", { stopK: 2.5 }]];
  for (const [nm, q] of NEIGH) { const rr = ratioTrend({ ...P, ...q }), vv = segT(rr, 3), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["反方向（逆勢）", { P: { ...P, reverse: true } }], ["停損後次日仍同側即重進", { P: { ...P, reenter: true } }], ["只做 多ETH空BTC 腿", { P: { ...P, onlySide: 1 } }], ["只做 空ETH多BTC 腿", { P: { ...P, onlySide: -1 } }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = ratioTrend(q.P || P, q.o || {}), vv = segT(rr, 3), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 1; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組（審查表 B.8）：同進出日方向擲硬幣 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}%、最好 5 分位 ${rc.dd05}% → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（比值趨勢方向有資訊）" : "沒贏過 95 分位 ❌（方向沒資訊；賺或虧的只是費率差與成本）"}；反方向（逆勢）${o.extra["反方向（逆勢）"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機方向對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機方向 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】ETH／BTC 比值趨勢（SMA20／2×ATR14）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；市場中性題用波段A 當原本是結構性不公平（同 run59／run60），裁示後重判`, "");
  OUT.exp1 = o; console.log("名額① 比值趨勢", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}

// ===== 名額②：C44 日K 窄實體突破（日K 判訊號、4h 執行）=====
const H4I = {}; for (const cn of Object.keys(H4D)) { const m = new Map(); H4D[cn].h.forEach((b, i) => { const d = dk(b.t); if (!m.has(d)) m.set(d, []); m.get(d).push(i); }); H4I[cn] = { h: H4D[cn].h, byDay: m }; }
function c44(cns, P, o = {}) {
  const body = P.body ?? 0.75, mult = P.mult ?? 1, stopK = P.stopK ?? 1.5, mode = P.mode || "both", hold2 = !!P.hold2, slip = o.stopSlip || 0, costMul = o.costMul || 1, pick = o.pick || null; const out = [];
  for (const cn of cns) { const Q = PRE1[cn], H = H4I[cn]; if (!Q || !H) continue; const d = Q.d;
    for (let i = 20; i < d.length - 2; i++) { const b = d[i], day = dk(b.t), rng = b.h - b.l; if (!(rng > 0) || isNaN(Q.a[i])) continue;
      if (pick) { if (!pick[cn] || !pick[cn].has(i)) continue; } else if (!(Math.abs(b.c - b.o) < body * rng)) continue;
      const bars = H.byDay.get(day + 1); if (!bars || bars.length < 5) continue; const bars2 = hold2 ? (H.byDay.get(day + 2) || []) : []; const seq = [...bars, ...bars2];
      const up = upAt(d[i + 1].t); let allow = mode === "both" ? 0 : mode === "long" ? 1 : mode === "short" ? -1 : /*state*/ (up === "BTC>EMA50" ? 1 : -1);
      const trigL = b.c + mult * rng, trigS = b.c - mult * rng, r = stopK * Q.a[i]; if (!(r > 0) || r / b.c < 0.002) continue;
      let side = 0, e = 0, ex = null, tx = null, why = "", tFill = 0;
      for (let q = 0; q < seq.length; q++) { const hb = H.h[seq[q]];
        if (!side) { const hitL = allow >= 0 && hb.h >= trigL, hitS = allow <= 0 && hb.l <= trigS; if (hitL && hitS) { side = hb.o >= b.c ? 1 : -1; } else if (hitL) side = 1; else if (hitS) side = -1; if (!side) continue;
          e = side > 0 ? Math.max(hb.o, trigL) : Math.min(hb.o, trigS); tFill = hb.t; const st = side > 0 ? e - r : e + r;
          if ((side > 0 && hb.l <= st) || (side < 0 && hb.h >= st)) { ex = st * (1 - side * slip); tx = hb.t + H4; why = "停損（同根）"; break; }
          if (q === seq.length - 1) { ex = hb.c; tx = hb.t + H4; why = hold2 ? "D+2 收盤" : "D+1 收盤"; break; } continue; }
        const st = side > 0 ? e - r : e + r;
        if ((side > 0 && hb.l <= st) || (side < 0 && hb.h >= st)) { ex = (side > 0 ? Math.min(hb.o, st) : Math.max(hb.o, st)) * (1 - side * slip); tx = hb.t + H4; why = "停損"; break; }
        if (q === seq.length - 1) { ex = hb.c; tx = hb.t + H4; why = hold2 ? "D+2 收盤" : "D+1 收盤"; break; } }
      if (!side || ex == null) continue;
      const legP = side * (ex - e) / r, costR = tierOf(Q.liq.get(day)) * costMul * e / r; const f = frAt(cn, day + 1); let legF = 0; if (isNaN(f)) FR_MISS++; else legF = -side * f / 100 * e / r * (hold2 ? 2 : 1);
      out.push({ cn, t: tFill, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why: (side > 0 ? "多·" : "空·") + why, i, state: stateAt(d[i + 1].t), up }); } }
  return out;
}
function randomPick(cns, main, eligible, seed) { const r = prng(seed), pick = {}; for (const cn of cns) { const n = main.filter(x => x.cn === cn).length; if (!n) continue; const pool = eligible(cn); const sel = new Set(); let guard = 0; while (sel.size < Math.min(n, pool.length) && guard++ < 1e5) sel.add(pool[Math.floor(r() * pool.length)]); pick[cn] = sel; } return pick; }
function randomCtl(cns, main, eligible, runFn, seedBase, from, to, mo, endT) { const avg = [], dds = [], wins = []; for (let s = 0; s < RUNS; s++) { const rr = runFn({ pick: randomPick(cns, main, eligible, seedBase + s) }); const pp = portfolio(rr, from, to, mo, endT); avg.push(pp.avgR); dds.push(pp.dd); wins.push(pp.win); } return { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), ddMed: qq(dds, 0.5), dd05: qq(dds, 0.05), winMed: qq(wins, 0.5), win95: qq(wins, 0.95) }; }
{
  const DEFN = "定義（queue 原文 12/19 改成我們口徑，會前寫死；3 個參數＋1 停損）：BTC／ETH／SOL 永續，日K 判訊號、4h K 執行；訊號日 D：|收−開| < 0.75×(高−低)；D+1 多版於「D 收盤＋D 振幅」掛買停、空版於「D 收盤−D 振幅」掛賣停，主版雙向（哪邊先碰做哪邊、一天一筆）；成交後停損 1.5×ATR14(日)＝1R；D+1 最後一根 4h 收盤平倉；同根 4h 同時碰成交與停損＝算停損（保守）。鄰近 6 組：實體比 0.6／0.9、觸發距離 0.8／1.2×振幅、停損 1.0／2.0×ATR。另列：只多、只空、狀態版（BTC>EMA50 只多／<EMA50 只空）、持到 D+2 收盤、成本 ×1.5／×2、停損滑價 0.3%。對照：同幣同筆數「非窄實體日」隨機抽、同掛法 200 次 95 分位。原文：Unger 2026 BTC 2017–2026 530 筆、每筆 454 美元、無成本無樣本外、作者自承難覆蓋費用＝可信度低。";
  L.push("## 名額②：C44 日K 窄實體突破（BTC／ETH／SOL；原本＝波段A run51 常數；另比隨機日 95 分位）", "", DEFN, "");
  const cns = SIX.filter(c => PRE1[c] && H4I[c]), P = { body: 0.75, mult: 1, stopK: 1.5, mode: "both" };
  const raw = c44(cns, P), v = segT(raw, 3), j = judge(BASE_A, v), be = breakEven(raw), wl = winLoss(raw);
  // 對照 A：全部日子隨機抽同筆數（窄實體日約佔多數，抽「非窄實體日」會不夠筆數，所以用全部日子）；對照 B：非窄實體日全部（確定性互補集）
  const eligible = cn => { const Q = PRE1[cn], out = []; for (let i = 20; i < Q.d.length - 2; i++) { const b = Q.d[i]; if (b.h - b.l > 0) out.push(i); } return out; };
  const rc = randomCtl(cns, raw, eligible, o => c44(cns, P, o), 7300, TD0, Infinity, 3, TD1); const beatRandom = v.ALL.avgR > rc.avg95;
  const compPick = {}; for (const cn of cns) { const Q = PRE1[cn]; compPick[cn] = new Set(); for (let i = 20; i < Q.d.length - 2; i++) { const b = Q.d[i]; if (b.h - b.l > 0 && !(Math.abs(b.c - b.o) < 0.75 * (b.h - b.l))) compPick[cn].add(i); } }
  const compRaw = c44(cns, P, { pick: compPick }), vComp = segT(compRaw, 3); const narrowShare = raw.length + compRaw.length ? +(raw.length / (raw.length + compRaw.length) * 100).toFixed(0) : null;
  const o = { res: v, judge: j, be, wl, ctl: rc, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `主版：全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；平均贏 ${wl.avgWin}R／平均輸 ${wl.avgLoss}R（比 ${wl.ratio}）；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分 BTC：${byU(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "",
    ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT(`主版 雙向 0.75／1.0×振幅／1.5×ATR${j.pass ? " ✅" : " ❌"}${beatRandom ? "（贏過隨機日）" : "（沒贏過隨機日）"}`, v));
  const NEIGH = [["實體比 0.6", { body: 0.6 }], ["實體比 0.9", { body: 0.9 }], ["觸發 0.8×振幅", { mult: 0.8 }], ["觸發 1.2×振幅", { mult: 1.2 }], ["停損 1.0×ATR", { stopK: 1.0 }], ["停損 2.0×ATR", { stopK: 2.0 }]];
  for (const [nm, q] of NEIGH) { const rr = c44(cns, { ...P, ...q }), vv = segT(rr, 3), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["只多", { P: { ...P, mode: "long" } }], ["只空", { P: { ...P, mode: "short" } }], ["狀態版（>EMA50 只多／<EMA50 只空）", { P: { ...P, mode: "state" } }], ["持到 D+2 收盤", { P: { ...P, hold2: true } }], ["只做 BTC", { cns: ["BTC"] }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = c44(q.cns || cns, q.P || P, q.o || {}), vv = segT(rr, 3), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；分 BTC ${byU(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 1; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  const posN = NEIGH.filter(([nm]) => o.neigh[nm].res.ALL.avgR > 0).length;
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}、鄰近平均R 為正 ${posN}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組（審查表 B.8）：全部日子隨機同筆數 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}；勝率中位 ${rc.winMed}%、95 分位 ${rc.win95}%；回撤中位 ${rc.ddMed}%、最好 5 分位 ${rc.dd05}% → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（窄實體條件有資訊）" : "沒贏過 95 分位 ❌（窄實體沒資訊，賺或虧的只是「振幅突破當沖」本身）"}；互補集「非窄實體日全部」${vComp.ALL.n} 筆／${vComp.ALL.win}%／${vComp.ALL.avgR}R／合計 ${vComp.ALL.sumR}R（窄實體日佔 ${narrowShare}%）`);
  o.comp = vComp; o.narrowShare = narrowShare;
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機日對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機日 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C44 日K 窄實體突破（0.75／1.0×振幅／1.5×ATR／當沖）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；原文無成本無樣本外已列明`, "");
  OUT.exp2 = o; console.log("名額② C44", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}

const o1 = OUT.exp1, o2 = OUT.exp2;
L.push(`結論：名額① ETH／BTC 比值趨勢：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs 隨機方向 95 分位 ${o1.ctl.avg95}R ${o1.beatRandom ? "贏過" : "沒贏過"}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組合格 ${o1.passed} 組；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R；反方向 ${o1.extra["反方向（逆勢）"].res.ALL.avgR}R；按月正月 ${o1.month.pos}/${o1.month.months}）。名額② C44 窄實體突破：鐵律 ${o2.verdict}／審查表 ${o2.audit.res}／vs 隨機日 95 分位 ${o2.ctl.avg95}R ${o2.beatRandom ? "贏過" : "沒贏過"}（主版 ${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%／合計 ${o2.res.ALL.sumR}R／一年 ${o2.res.ALL.perYear}R；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R、樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；損益兩平 ${o2.be}；鄰近鐵律 ${o2.overfit.pass}/${o2.overfit.n}；共試 ${o2.tried} 組合格 ${o2.passed} 組；只多 ${o2.extra["只多"].res.ALL.avgR}R、只空 ${o2.extra["只空"].res.ALL.avgR}R、狀態版 ${o2.extra["狀態版（>EMA50 只多／<EMA50 只空）"].res.ALL.avgR}R；成本 ×1.5 ${o2.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o2.extra["成本 ×2"].res.ALL.avgR}R；按月正月 ${o2.month.pos}/${o2.month.months}）。費率缺檔合計 ${FR_MISS}。合格才上線；全部虛擬單、不是投資建議。`);
await fs.writeFile("lab/report61.md", L.join("\n"));
await fs.writeFile("lab/results61.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
