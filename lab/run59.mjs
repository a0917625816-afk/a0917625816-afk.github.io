// 策略實驗室 第五十九輪（12/18 會議決議）
// 名額①（12/16 登記的候選「R100＋ATR 棘輪」；會前寫死）：進場完全同 R100（6 參數：日收 <EMA50、3 日跌 ≤−5%、費率連 3 日 >0、幣本位 OI 3 日 ≥−3%、停損 1.5×ATR14、t+1 開盤空）；
//   出場＝ATR 棘輪追蹤停損：停損＝進場後最低價＋1.5×ATR14（訊號日 ATR，只降不升；初始停損＝進場價＋1.5×ATR）、最長 10 日收盤到期；盤中碰到即出。2 個出場參數（棘輪倍數 1.5、上限 10 日）。
//   鄰近 4 組（12/16 會前寫死）：棘輪 1.2／1.8、上限 8／12 日。另列：R100 原版 3 日（對照 A）、純 7 日時間（對照 B）、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。
//   判定：鐵律的「原本」＝波段A（run51 常數；12/15 向董事長提問的「空頭期原本基準」裁示前照舊）；另報「vs R100 原版」（平均R 與合計R 都 ≥ 原版、回撤 ≤ 原版 1.2 倍）。run58 已看過 E4 的全期結果（+0.275R），所以本輪是「鄰近穩不穩」的驗證，不是新發現；就算全過，對波段A 常數仍大概率不合格＝只能登記、不上線。
// 名額②（千元帳戶經理 12/16；C1-S 週頻高費率只空腿，獨立重測；4 個參數：三分位、7 日平均費率、停損 2×日ATR14、成交額 ≥1 億U）：
//   幣池＝list19 四十幣中，每週一 00:00 UTC 時前 30 日日均成交額 ≥1 億U 且過去 7 日費率至少 4 日有值的幣（存活者偏差：list19 只含 2026-11-10 仍在前 40 的幣；費率日檔多數幣 2024-05 起，所以判定段＝2024-05 起）；
//   排序＝過去 7 日費率日合計平均（只用已結算）；做空最高三分位（floor(n/3)、至少 1 檔；可排序幣 <4 檔當週不開）；週一 00:00 UTC 日K 開盤進場、持有到下週一 00:00 換倉（留在名單續抱、離開名單平倉）；停損＝進場價＋2×日ATR14（前一日 ATR；日K 觸及即出，停損後當週不再進）；空單收費率日合計計入；成本分級、進出各一次。
//   鄰近 6 組：分位 20%／40%、排序 3 日／14 日、停損 1.5／2.5×ATR。另列：只做多最低三分位（對照：費率最負的幣沒邊）、多空雙腿（run23 Vine 變體重算）、隨機選幣對照（同週同檔數隨機挑、同停損，200 次取 95 分位）、永遠全池等權空（對照：是不是只要做空就賺）、成本 ×1.5／×2、停損滑價 0.3%。
//   判定：鐵律原本＝波段A（run51 常數；11/13「市場中性原本基準」仍待裁示，本輪照舊並另報 vs 隨機選幣）。另報：每週籃子 R（當週所有空單 R 合計 ÷ 檔數＝總風險 1R 平均分配的口徑）。
// 統計欄 S1（不佔名額；觀察員1 12/18）：季度到期週振幅——BTC 日線：A＝日收 <EMA50、B＝幣本位 OI 創 90 日新高、C＝距季度最後週五 ≤7 日曆日；三者同日成立 → T+1～T+5 日振幅 (h−l)/c 中位數與 T+5 報酬，對照全樣本（2020-10 起、OI 有值的日子）。只是統計。
// 偏誤交代（審查表 B）：B1 只用已收盤日K、次日開盤進場；B2/B3 幣池固定六大幣／list19（存活者偏差註明）；B4 分級成本（前一日 30 日均成交額）＋資金費率日檔（缺以 0 計並報缺檔數）＋停損滑價另列；OI 可信度備註（Giagkiozis & Said 2024）；B6 每題共試組數寫在報告；B7 65／35、參數全用整數或常用值；B8 對照組（原版、純時間、隨機選幣、全池空、只多腿）；B9 分狀態。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, DMONTHS = process.env.MOCK ? 36 : 84, CMONTHS = process.env.MOCK ? (+process.env.MONTHS || 14) : 32, N_COINS = +(process.env.N_COINS || 40);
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
const pct = (arr, f) => arr.length ? +(arr.filter(f).length / arr.length * 100).toFixed(1) : null;

// ===== 資料 =====
const SIX = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE"];
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = (process.env.MOCK ? ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "ADA", "LINK"] : CL.list19).slice(0, N_COINS);
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
const oiAt = (cn, d) => { const v = (FO.coins[cn] || { oi: {} }).oi?.[d]; return v ? v[0] : NaN; };
if (process.env.MOCK) for (const cn of new Set([...SIX, ...LIST19])) { FO.coins[cn] = { fr: {}, oi: {} }; const r = prng(cn.length * 31 + cn.charCodeAt(0)), r2 = prng(cn.length * 7 + cn.charCodeAt(1)); let x = 1e9; for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) { FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03 + Math.sin(d / 9 + cn.charCodeAt(0)) * 0.01).toFixed(4); x *= 1 + (r2() - 0.5) * 0.06; FO.coins[cn].oi[d] = [Math.round(x), Math.round(x * 1.02)]; } }

// 1d 六幣 84 個月（名額①、S1）
const DD = {};
for (const cn of SIX) { try { const r = process.env.MOCK ? { k: mock(cn, D1, DMONTHS), miss: 0 } : await binanceK(cn, "1d", DMONTHS); if (r.k.length < 400) { console.log("日K 太短", cn, r.k.length); continue; } DD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("日K 失敗", cn, e.message); } }
console.log("日K 六幣", Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), elapsed());
if (!DD.BTC) throw new Error("沒有 BTC 日K");
// 1d list19 32 個月（名額②）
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
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR ?? "—"}R、一年 ${r.ALL.perYear ?? "—"}R）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const TD0 = Date.parse("2020-01-01T00:00:00Z"), TD1 = Math.max(...Object.values(DD).map(x => x.d.at(-1).t)) + D1, TCUT = TD0 + SPLIT * (TD1 - TD0);
const segT = (tr, mo = 6) => ({ IS: portfolio(tr, TD0, TCUT, mo, TD1), OOS: portfolio(tr, TCUT, Infinity, mo, TD1), ALL: portfolio(tr, TD0, Infinity, mo, TD1) });
const PRE1 = {}; for (const cn of Object.keys(DD)) { const d = DD[cn].d; const c = d.map(b => b.c); PRE1[cn] = { d, a: atr(d, 14), e50: ema(c, 50), liq: liqMap(d), idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}
const OUT = { created: new Date().toISOString(), coins: Object.fromEntries(Object.entries(DD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])), list19: Object.keys(CD) };
const L = ["# 策略實驗室 第五十九輪：R100＋ATR 棘輪（名額①）＋ C1-S 週頻高費率只空腿（名額②）＋ 統計欄「季度到期週振幅」", "",
  `產生時間：${OUT.created}；日K：${Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}（缺 ${v.miss} 月）`).join("、")}；list19 日K ${Object.keys(CD).length} 幣（${CMONTHS} 個月）；名額① 判定段 ${fmtD(TD0)}～${fmtD(TD1)}，樣本內 ${fmtD(TD0)}～${fmtD(TCUT)}／樣本外 ${fmtD(TCUT)}～${fmtD(TD1)}；名額② 判定段見該節；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋資金費率日檔；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。兩個名額的「原本」＝波段A（run51 常數；空頭期／市場中性的原本基準仍待董事長裁示，裁示前照舊）；名額① 另報「vs R100 原版」、名額② 另報「vs 隨機選幣 95 分位」。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤日K、次日開盤進場；B2/B3 名額① 固定六大幣、名額② list19（只含 2026-11-10 仍在前 40 的幣，下架幣不在內；費率日檔多數幣 2024-05 起）；B4 分級成本（前一日 30 日均成交額）＋資金費率日檔（缺以 0 計並報缺檔數）＋停損滑價另列；OI 可信度備註（Giagkiozis & Said 2024）；B6 各題共試組數見統計行；B7 65／35、參數全用整數或常用值；B8 對照組（原版、純時間、隨機選幣、全池空、只多腿）；B9 分狀態／分 BTC 在 EMA50 上下。", ""];

// ===== 名額①：R100＋ATR 棘輪 =====
let OI_MISS = 0, FR_MISS = 0;
function r100(cns, P, o = {}) {
  const out = []; const drop = -0.05, oiThr = -0.03, k = 1.5, hold = P.hold ?? 10, rk = P.rk ?? 1.5, mode = P.mode || "ratchet", slip = o.stopSlip || 0;
  for (const cn of cns) { const Q = PRE1[cn]; if (!Q) continue; const d = Q.d, E = Q.e50; let busyUntil = -1;
    for (let i = 55; i < d.length - hold - 2; i++) { if (i <= busyUntil) continue; const b = d[i], day = dk(b.t);
      if (!(b.c < E[i])) continue; if (!(b.c / d[i - 3].c - 1 <= drop)) continue;
      { const f = [0, 1, 2].map(j => frAt(cn, day - j)); if (f.some(x => isNaN(x))) continue; if (!f.every(x => x > 0)) continue; }
      { const a = oiAt(cn, day), z = oiAt(cn, day - 3); if (isNaN(a) || isNaN(z)) { OI_MISS++; continue; } const ac = a / b.c, zc = z / d[i - 3].c; if (!(ac / zc - 1 >= oiThr)) continue; }
      const iE = i + 1, e = d[iE].o, atr0 = Q.a[i], r = k * atr0; if (!(r > 0) || r / e < 0.002) continue; let st = e + r; let ex = null, tx = null, why = "", legF = 0, lowest = Infinity;
      for (let j = iE; j < iE + hold; j++) { const bb = d[j]; const dj = dk(bb.t); const f = frAt(cn, dj); if (isNaN(f)) FR_MISS++; else legF += f / 100 * e / r;
        if (bb.h >= st) { ex = Math.max(bb.o, st) * (1 + slip); tx = bb.t + D1; why = st < e + r - 1e-9 ? (st <= e ? "棘輪停損（獲利）" : "棘輪停損（縮損）") : "停損"; break; }
        lowest = Math.min(lowest, bb.l);
        if (j === iE + hold - 1) { ex = bb.c; tx = bb.t + D1; why = `${hold} 日到期`; break; }
        if (mode === "ratchet") st = Math.min(st, lowest + rk * atr0);
      }
      if (ex == null) continue;
      busyUntil = Q.idx.get(dk(tx)) ?? iE + hold; const legP = (e - ex) / r, costR = tierOf(Q.liq.get(day)) * (o.costMul || 1) * e / r;
      out.push({ cn, t: d[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, state: stateAt(d[iE].t), up: upAt(d[iE].t) }); } }
  return out;
}
{
  const DEFN = "定義（12/16 會前寫死）：進場同 R100（6 參數：日收 <EMA50、3 日跌 ≤−5%、費率連 3 日 >0、幣本位 OI 3 日 ≥−3%、停損 1.5×ATR14、t+1 開盤空）；出場＝ATR 棘輪追蹤停損（2 參數：棘輪 1.5×ATR14（訊號日 ATR）、最長 10 日）：每日收盤後 停損＝min(目前停損, 進場後最低價＋1.5×ATR)，只降不升；盤中碰到即出（次日開盤跳空用開盤價）；第 10 日收盤到期；空單收正費率計入；同幣持倉中不重複。鄰近 4 組：棘輪 1.2／1.8、上限 8／12 日。另列：R100 原版 3 日（對照 A）、純 7 日時間（對照 B）、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。判定：鐵律對波段A 常數；另報 vs R100 原版。家族：熊市追空＋籌碼條件（run57 R100、run58 E4）。";
  L.push("## 名額①：R100「跌勢硬扛多單」續跌空＋ATR 棘輪追蹤停損（六幣；原本＝波段A run51 常數；另比 R100 原版）", "", DEFN, "");
  const cns = SIX.filter(c => PRE1[c]), P = { mode: "ratchet", hold: 10, rk: 1.5 };
  const orig = r100(cns, { mode: "time", hold: 3 }), vo = segT(orig);
  const raw = r100(cns, P), v = segT(raw), j = judge(BASE_A, v), be = breakEven(raw);
  const beats = x => x.ALL.avgR >= vo.ALL.avgR && x.ALL.sumR >= vo.ALL.sumR && x.ALL.dd <= 1.2 * vo.ALL.dd + 1e-9;
  const o = { res: v, orig: vo, judge: j, be, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0, nb = 0, nbAll = beats(v) ? 1 : 0;
  L.push("### 基準", "", `R100 原版（3 日到期，本輪重算）：全期 ${vo.ALL.n} 筆／${vo.ALL.win}%／${vo.ALL.avgR}R／回撤 ${vo.ALL.dd}%／合計 ${vo.ALL.sumR}R／一年 ${vo.ALL.perYear}R（樣本內 ${vo.IS.n} 筆 ${vo.IS.avgR}R、樣本外 ${vo.OOS.n} 筆 ${vo.OOS.avgR}R）`, "",
    `主版（棘輪 1.5／10 日）：全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}；OI 缺檔跳過 ${OI_MISS} 次、費率缺檔 ${FR_MISS} 日`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("R100 原版（對照 A）", vo), rowT(`主版 棘輪 1.5／10 日${j.pass ? " ✅" : " ❌"}${beats(v) ? "（贏過原版）" : "（沒贏過原版）"}`, v));
  const NEIGH = [["棘輪 1.2", { rk: 1.2 }], ["棘輪 1.8", { rk: 1.8 }], ["上限 8 日", { hold: 8 }], ["上限 12 日", { hold: 12 }]];
  for (const [nm, q] of NEIGH) { const rr = r100(cns, { ...P, ...q }), vv = segT(rr), nj = judge(BASE_A, vv), bt = beats(vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr), beats: bt }; nn++; nAll++; if (nj.pass) { np++; npAll++; } if (bt) { nb++; nbAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}${bt ? "（贏過原版）" : ""}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["純 7 日時間出場（對照 B）", { P: { mode: "time", hold: 7 } }], ["只做 BTC", { cns: ["BTC"] }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = r100(q.cns || cns, q.P || P, q.o || {}), vv = segT(rr), nj = judge(BASE_A, vv), bt = beats(vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr), beats: bt }; nAll++; if (nj.pass) npAll++; if (bt) nbAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}${bt ? "（贏過原版）" : ""}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll; o.beatsOrig = beats(v); o.neighBeats = nb; o.beatsAll = nbAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v);
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}；贏過 R100 原版：主版 ${o.beatsOrig ? "是" : "否"}、鄰近 ${nb}/${nn}、全部 ${nbAll}/${nAll}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組（審查表 B.8）：原版 3 日 ${vo.ALL.n} 筆／${vo.ALL.avgR}R／合計 ${vo.ALL.sumR}R／回撤 ${vo.ALL.dd}%；純 7 日 ${o.extra["純 7 日時間出場（對照 B）"].res.ALL.n} 筆／${o.extra["純 7 日時間出場（對照 B）"].res.ALL.avgR}R／合計 ${o.extra["純 7 日時間出場（對照 B）"].res.ALL.sumR}R；棘輪 ${v.ALL.avgR}R／合計 ${v.ALL.sumR}R → 棘輪對純時間${v.ALL.sumR > o.extra["純 7 日時間出場（對照 B）"].res.ALL.sumR && v.ALL.dd <= o.extra["純 7 日時間出場（對照 B）"].res.ALL.dd ? "有" : "沒有"}加值（合計R 更高且回撤不更大）`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${verdict}；vs R100 原版：${o.beatsOrig ? "贏過（平均R、合計R 都 ≥ 原版、回撤 ≤1.2 倍）" : "沒贏過"}、鄰近贏過原版 ${nb}/${nn}${nb * 2 > nn ? "（棘輪出場穩定優於 3 日到期）" : "（鄰近不穩，棘輪優勢可能是運氣）"}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】R100＋ATR 棘輪（1.5×ATR／10 日）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；OI 資料可信度備註（Giagkiozis & Said 2024）；本輪是 run58 另列 E4 的鄰近驗證（已看過全期結果＝事後挑的風險列明）`, "");
  OUT.exp1 = o; console.log("名額① R100＋棘輪", v.ALL.n, verdict, "贏過原版", o.beatsOrig, "鄰近贏", nb, "/", nn, elapsed());
}

// ===== 名額②：C1-S 週頻高費率只空腿 =====
const PREC = {}; for (const cn of Object.keys(CD)) { const d = CD[cn].d; PREC[cn] = { d, a: atr(d, 14), liq: liqMap(d), idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
const UC = Object.keys(PREC);
// 判定段：費率日檔有 ≥10 幣的第一個週一起
let C_START = null; { const d0 = dk(TD0), d1 = dk(TD1); for (let d = d0; d < d1; d++) { if (new Date(d * D1).getUTCDay() !== 1) continue; const k = UC.filter(cn => !isNaN(frAt(cn, d - 1)) && PREC[cn].idx.has(d)).length; if (k >= Math.min(10, UC.length)) { C_START = d; break; } } }
if (C_START == null) C_START = dk(TD0);
const TC0 = C_START * D1, TC1 = TD1, TCC = TC0 + SPLIT * (TC1 - TC0);
const segC = (tr, mo = 40) => ({ IS: portfolio(tr, TC0, TCC, mo, TC1), OOS: portfolio(tr, TCC, Infinity, mo, TC1), ALL: portfolio(tr, TC0, Infinity, mo, TC1) });
function c1s(P, o = {}) {
  const q = P.q ?? 0.333, avgN = P.avgN ?? 7, stopK = P.stopK ?? 2, liqMin = P.liq ?? 100e6, side = P.side || "空", slip = o.stopSlip || 0, rnd = o.rnd || null;
  const out = [], pos = {}; let stoppedWeek = new Set(), targets = null; const weeks = [];
  const metric = (cn, d) => { let s = 0, k = 0; for (let j = 1; j <= avgN; j++) { const v = frAt(cn, d - j); if (!isNaN(v)) { s += v; k++; } } return k >= Math.max(2, Math.ceil(avgN * 0.55)) ? s / k : NaN; };
  const close = (cn, ex, tx, why, d) => { const p = pos[cn]; const sgn = p.side === "多" ? 1 : -1; const legP = sgn * (ex - p.e) / p.r, legF = (p.side === "多" ? -1 : 1) * p.fund / 100 * p.e / p.r, costR = p.cost * (o.costMul || 1) * p.e / p.r; const tr = { cn, t: p.t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, side: p.side, state: p.state, up: p.up, wk: p.wk }; out.push(tr); p.wkRef.R.push(tr.R); delete pos[cn]; };
  const dEnd = dk(TC1);
  for (let d = C_START; d <= dEnd; d++) {
    const isMon = new Date(d * D1).getUTCDay() === 1;
    if (isMon || targets == null) {
      stoppedWeek = new Set(); const cand = [];
      for (const cn of UC) { const Q = PREC[cn], i = Q.idx.get(d); if (i == null || i < 15) continue; const liq = Q.liq.get(d - 1); if (!(liq >= liqMin)) continue; const f = metric(cn, d); if (isNaN(f)) continue; if (!(Q.a[i - 1] > 0)) continue; cand.push([cn, f]); }
      cand.sort((a, b) => a[1] - b[1]); targets = {}; const wkRef = { d, k: 0, R: [] }; weeks.push(wkRef);
      if (cand.length >= 4) { const k = Math.max(1, Math.floor(cand.length * q)); wkRef.k = k;
        if (P.allShort) { for (const [cn] of cand) targets[cn] = "空"; wkRef.k = cand.length; }
        else if (rnd) { const pool = cand.map(x => x[0]); for (let j = 0; j < k && pool.length; j++) { const ix = Math.floor(rnd() * pool.length); targets[pool.splice(ix, 1)[0]] = side; } }
        else if (side === "多") { for (let j = 0; j < k; j++) targets[cand[j][0]] = "多"; }
        else if (side === "雙") { for (let j = 0; j < k; j++) targets[cand[j][0]] = "多"; for (let j = cand.length - k; j < cand.length; j++) targets[cand[j][0]] = "空"; }
        else { for (let j = cand.length - k; j < cand.length; j++) targets[cand[j][0]] = "空"; } }
      // 離開名單或換邊 → 當日開盤平倉
      for (const cn of Object.keys(pos)) { if (targets[cn] !== pos[cn].side) { const i = PREC[cn].idx.get(d); if (i == null) { const dd = PREC[cn].d, last = dd[dd.length - 1]; close(cn, last.c, last.t + D1, "資料結束", d); continue; } close(cn, PREC[cn].d[i].o, d * D1, "換倉", d); } }
      // 新進名單 → 當日開盤進場
      for (const [cn, sd] of Object.entries(targets)) { if (pos[cn] || stoppedWeek.has(cn)) continue; const Q = PREC[cn], i = Q.idx.get(d); if (i == null || i < 15) continue; const b = Q.d[i], a = Q.a[i - 1]; const r = stopK * a, e = b.o; if (!(r > 0) || r / e < 0.002) continue; pos[cn] = { side: sd, e, r, st: sd === "多" ? e - r : e + r, t: b.t, d, fund: 0, cost: tierOf(Q.liq.get(d - 1)), state: stateAt(b.t), up: upAt(b.t), wk: d, wkRef }; }
    }
    // 跑完當日 K：費率、停損
    for (const cn of Object.keys(pos)) { const p = pos[cn], Q = PREC[cn], i = Q.idx.get(d); if (i == null) continue; const b = Q.d[i]; const f = frAt(cn, d); if (!isNaN(f)) p.fund += f; else FR_MISS++; if (p.side === "多" ? b.l <= p.st : b.h >= p.st) { const ex0 = p.side === "多" ? Math.min(b.o, p.st) : Math.max(b.o, p.st); const ex = p.side === "多" ? ex0 * (1 - slip) : ex0 * (1 + slip); close(cn, ex, b.t + D1, "停損", d + 1); stoppedWeek.add(cn); } }
  }
  for (const cn of Object.keys(pos)) { const dd = PREC[cn].d, last = dd[dd.length - 1]; close(cn, last.c, last.t + D1, "資料結束", dEnd + 1); }
  const wk = weeks.filter(w => w.k > 0 && w.R.length); const basket = wk.map(w => w.R.reduce((a, b) => a + b, 0) / w.k); const bw = basket.filter(x => x > 0).length;
  return { raw: out, basket: { weeks: wk.length, avgR: mean(basket), win: wk.length ? +(bw / wk.length * 100).toFixed(1) : null, sumR: +(basket.reduce((a, b) => a + b, 0)).toFixed(2), kAvg: mean(wk.map(w => w.k)) } };
}
{
  const DEFN = "定義（12/16 會前寫死；4 個參數：三分位、7 日平均費率、停損 2×日ATR14、成交額 ≥1 億U）：每週一 00:00 UTC，list19 中前一日 30 日日均成交額 ≥1 億U、過去 7 日費率至少 4 日有值的幣，依過去 7 日費率日合計平均由低到高排序；做空最高三分位（floor(n/3)、至少 1 檔；可排序 <4 檔當週不開）；週一日K 開盤進場、持有到下週一 00:00 換倉（留在名單續抱、離開名單當日開盤平倉）；停損＝進場價＋2×日ATR14（前一日 ATR；日K 觸及即出，停損後當週不再進）；空單收費率日合計計入；成本分級、進出各一次；最多 40 張（橫截面組合）。鄰近 6 組：分位 20%／40%、排序 3 日／14 日、停損 1.5／2.5×ATR。另列：只做多最低三分位（對照）、多空雙腿（Vine 變體重算）、隨機選幣（同週同檔數、同停損，200 次取 95 分位）、全池等權空（對照：是不是只要做空就賺）、成本 ×1.5／×2、停損滑價 0.3%。另報每週籃子R（當週所有空單 R 合計 ÷ 檔數）。判定：鐵律對波段A 常數（市場中性原本基準待裁示）；另報 vs 隨機選幣 95 分位。家族：費率橫截面 carry（run23 C1；C2／C10／C18 日頻橫截面已結案）。";
  L.push(`## 名額②：C1-S 週頻高費率只空腿（list19 ${UC.length} 幣；判定段 ${fmtD(TC0)}～${fmtD(TC1)}，樣本內 ${fmtD(TC0)}～${fmtD(TCC)}／樣本外 ${fmtD(TCC)}～${fmtD(TC1)}；原本＝波段A run51 常數）`, "", DEFN, "");
  const P = { q: 0.333, avgN: 7, stopK: 2, liq: 100e6, side: "空" };
  const main = c1s(P), raw = main.raw, v = segC(raw), j = judge(BASE_A, v), be = breakEven(raw);
  const legs = x => `（費率腿 ${mean(x.map(t => t.legF)) ?? "—"}R、價格腿 ${mean(x.map(t => t.legP)) ?? "—"}R／筆）`;
  const o = { res: v, judge: j, be, basket: main.basket, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；${legs(raw)}；每週籃子：${main.basket.weeks} 週、平均每檔 ${main.basket.avgR}R、週勝率 ${main.basket.win}%、合計 ${main.basket.sumR}R、每週平均 ${main.basket.kAvg} 檔；出場桶：${byW(v.ALL)}；分 BTC 狀態：${byU(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("基準 只空最高三分位" + (j.pass ? " ✅" : " ❌"), v));
  const NEIGH = [["分位 20%", { q: 0.20 }], ["分位 40%", { q: 0.40 }], ["排序 3 日", { avgN: 3 }], ["排序 14 日", { avgN: 14 }], ["停損 1.5×ATR", { stopK: 1.5 }], ["停損 2.5×ATR", { stopK: 2.5 }]];
  for (const [nm, q] of NEIGH) { const rr = c1s({ ...P, ...q }), vv = segC(rr.raw), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), basket: rr.basket }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr.raw)}；籃子每檔 ${rr.basket.avgR}R／週勝率 ${rr.basket.win}%；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["只做多最低三分位（對照）", { P: { ...P, side: "多" } }], ["多空雙腿（Vine 變體重算）", { P: { ...P, side: "雙" } }], ["全池等權空（對照）", { P: { ...P, allShort: true } }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = c1s(q.P || P, q.o || {}), vv = segC(rr.raw), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr.raw), basket: rr.basket }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr.raw)}；${legs(rr.raw)}；籃子每檔 ${rr.basket.avgR}R；${byW(vv.ALL)}）`, vv)); }
  // 隨機選幣對照
  const RUNS = process.env.MOCK ? 20 : 200; const avg = [], bsk = []; for (let s = 0; s < RUNS; s++) { const rr = c1s(P, { rnd: prng(5900 + s) }); const pp = portfolio(rr.raw, TC0, Infinity, 40, TC1); avg.push(pp.avgR); bsk.push(rr.basket.avgR ?? 0); } avg.sort((a, b) => a - b); bsk.sort((a, b) => a - b); const qq = (arr, p) => arr[Math.min(arr.length - 1, Math.floor(p * arr.length))]; const rc = { runs: RUNS, avgMed: qq(avg, 0.5), avg95: qq(avg, 0.95), avg05: qq(avg, 0.05), bskMed: qq(bsk, 0.5), bsk95: qq(bsk, 0.95) }; o.ctl = rc; const beatRandom = v.ALL.avgR > rc.avg95;
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll + 1; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  const allShort = o.extra["全池等權空（對照）"].res.ALL; o.beatsAllShort = v.ALL.avgR > allShort.avgR;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  L.push("", `基準 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${o.tried} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}＋隨機對照 1）、鐵律合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）；費率缺檔累計 ${FR_MISS} 日`);
  L.push(`對照組（審查表 B.8）：隨機選幣同週同檔數 ${rc.runs} 次：每筆平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05}（籃子每檔 中位 ${rc.bskMed}、95 分位 ${rc.bsk95}）→ 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅（費率排序有資訊）" : "沒贏過 95 分位 ❌（費率排序沒資訊，賺的只是做空本身）"}；全池等權空 ${allShort.n} 筆 ${allShort.avgR}R → 主版${o.beatsAllShort ? "贏過" : "沒贏過"}全池空；只做多最低三分位 ${o.extra["只做多最低三分位（對照）"].res.ALL.n} 筆 ${o.extra["只做多最低三分位（對照）"].res.ALL.avgR}R；雙腿 ${o.extra["多空雙腿（Vine 變體重算）"].res.ALL.n} 筆 ${o.extra["多空雙腿（Vine 變體重算）"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機選幣對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）。注意：判定段只有 ${fmtD(TC0)} 起（費率日檔限制），且 list19 存活者偏差＝做空腿偏「有利」（下架歸零的幣不在池裡反而少賺、但拉高出貨的幣也不在池裡）——結果要打折看。`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, beatRandom ? [] : ["沒贏過隨機選幣 95 分位（審查表 B.8 對照）"]); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】C1-S 週頻高費率只空腿（三分位／7 日／2×ATR／≥1 億U）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；存活者偏差（list19）與判定段短（${fmtD(TC0)} 起）列明`, "");
  OUT.exp2 = o; console.log("名額② C1-S", v.ALL.n, verdict, "贏隨機", beatRandom, elapsed());
}

// ===== 統計欄 S1：季度到期週振幅（BTC；觀察員1 12/18）=====
{
  const Q = PRE1.BTC, d = Q.d; const lastFri = (y, m) => { const dt = new Date(Date.UTC(y, m + 1, 0)); const off = (dt.getUTCDay() - 5 + 7) % 7; return Date.UTC(y, m, dt.getUTCDate() - off); };
  const expiries = []; for (let y = 2020; y <= 2027; y++) for (const m of [2, 5, 8, 11]) expiries.push(lastFri(y, m));
  const daysTo = t => { let best = Infinity; for (const e of expiries) { const x = (e - t) / D1; if (x >= 0 && x < best) best = x; } return best; };
  const oiC = d.map(b => { const v = oiAt("BTC", dk(b.t)); return isNaN(v) ? NaN : v / b.c; });
  const allAmp = [], allRet = [], sig = [], aOnly = [], cOnly = [], acOnly = [];
  for (let i = 90; i < d.length - 6; i++) { if (isNaN(oiC[i])) continue; const amp = []; for (let j = 1; j <= 5; j++) amp.push((d[i + j].h - d[i + j].l) / d[i + j].c * 100); const a5 = med(amp), r5 = (d[i + 5].c / d[i + 1].o - 1) * 100; allAmp.push(a5); allRet.push(r5);
    const A = d[i].c < Q.e50[i]; let B = true; for (let q = i - 90; q < i; q++) if (!isNaN(oiC[q]) && oiC[q] >= oiC[i]) { B = false; break; } const C = daysTo(d[i].t) <= 7; const rec = { t: d[i].t, a5, r5 };
    if (A && B && C) sig.push(rec); if (A) aOnly.push(rec); if (C) cOnly.push(rec); if (A && C) acOnly.push(rec); }
  const row = (nm, arr) => `| ${nm} | ${arr.length} | ${arr.length ? med(arr.map(x => x.a5)) + "%" : "—"} | ${arr.length ? mean(arr.map(x => x.a5)) + "%" : "—"} | ${arr.length ? med(arr.map(x => x.r5)) + "%" : "—"} | ${arr.length ? pct(arr, x => x.r5 > 0) + "%" : "—"} |`;
  const baseMed = med(allAmp), sigMed = sig.length ? med(sig.map(x => x.a5)) : null;
  L.push("## 統計欄 S1：季度到期週振幅（BTC 日線；觀察員1 12/18；不佔名額、不改機器人）", "",
    "定義（會前寫死）：A＝日收 <EMA50；B＝幣本位 OI（fo-daily 名目 OI ÷ 日收）創 90 日新高；C＝距季度最後週五（3／6／9／12 月）≤7 日曆日。訊號日 T → T+1～T+5 日振幅 (h−l)/c 的中位數，與 T+5 收盤對 T+1 開盤報酬；對照全樣本（OI 有值的日子）。原提案判準：訊號組振幅中位 ≥ 全樣本 1.5 倍才有「到期週倉位減半」素材。", "",
    "| 分組 | n | T+1～5 振幅中位 | 振幅平均 | T+5 報酬中位 | 上漲% |", "|---|---|---|---|---|---|", row("全樣本", allAmp.map((a5, i) => ({ a5, r5: allRet[i] }))), row("A＋B＋C（三條齊）", sig), row("只 A（<EMA50）", aOnly), row("只 C（到期週）", cOnly), row("A＋C", acOnly), "",
    `結論（統計）：${sig.length < 10 ? `三條齊只有 ${sig.length} 日 <10＝判不了` : `三條齊 ${sig.length} 日振幅中位 ${sigMed}% vs 全樣本 ${baseMed}%（${(sigMed / baseMed).toFixed(2)} 倍）→ ${sigMed >= 1.5 * baseMed ? "達 1.5 倍，到期週減倉有素材（但需先回測「減倉 vs 不減」且符合鐵律）" : "不到 1.5 倍＝到期週本身沒有特別大的振幅，不加規則"}`}；到期週（只 C）${cOnly.length} 日振幅中位 ${cOnly.length ? med(cOnly.map(x => x.a5)) : "—"}%。`, "");
  OUT.stat1 = { base: { n: allAmp.length, ampMed: baseMed, retMed: med(allRet) }, sig: { n: sig.length, ampMed: sigMed, retMed: sig.length ? med(sig.map(x => x.r5)) : null }, cOnly: { n: cOnly.length, ampMed: cOnly.length ? med(cOnly.map(x => x.a5)) : null }, acOnly: { n: acOnly.length, ampMed: acOnly.length ? med(acOnly.map(x => x.a5)) : null } };
  console.log("統計欄 S1", sig.length, "訊號日", elapsed());
}

const o1 = OUT.exp1, o2 = OUT.exp2, s1 = OUT.stat1;
L.push(`結論：名額① R100＋ATR 棘輪：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs R100 原版 ${o1.beatsOrig ? "贏過" : "沒贏過"}、鄰近贏過原版 ${o1.neighBeats}/${o1.overfit.n}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；原版 ${o1.orig.ALL.n} 筆 ${o1.orig.ALL.avgR}R／合計 ${o1.orig.ALL.sumR}R；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}；共試 ${o1.tried} 組；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R）。名額② C1-S 週頻只空腿：${o2.verdict}／審查表 ${o2.audit.res}（${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%／合計 ${o2.res.ALL.sumR}R／一年 ${o2.res.ALL.perYear}R；籃子每檔 ${o2.basket.avgR}R、週勝率 ${o2.basket.win}%；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R、樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；損益兩平 ${o2.be}；鄰近 ${o2.overfit.pass}/${o2.overfit.n}；共試 ${o2.tried} 組合格 ${o2.passed} 組；隨機選幣 95 分位 ${o2.ctl.avg95}R ${o2.beatRandom ? "贏過" : "沒贏過"}；全池空 ${o2.extra["全池等權空（對照）"].res.ALL.avgR}R；只多腿 ${o2.extra["只做多最低三分位（對照）"].res.ALL.avgR}R；成本 ×2 ${o2.extra["成本 ×2"].res.ALL.avgR}R）。統計欄 S1 到期週振幅：三條齊 ${s1.sig.n} 日振幅中位 ${s1.sig.ampMed ?? "—"}% vs 全樣本 ${s1.base.ampMed}%、只到期週 ${s1.cOnly.n} 日 ${s1.cOnly.ampMed ?? "—"}%。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report59.md", L.join("\n"));
await fs.writeFile("lab/results59.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
