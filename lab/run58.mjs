// 策略實驗室 第五十八輪（12/16 會議決議）
// 名額①（觀察員2 12/16 ＋ 空方辯手 12/16；R100「跌勢硬扛多單」續跌空的出場延伸，R100 本身 run57 已測：六幣 170 筆 +0.189R、對波段A 常數不合格、改 P20 劇本練習）：
//   進場完全同 R100（會前寫死、不動；6 個參數：日收 <EMA50、3 日跌 ≤−5%、費率連 3 日 >0、幣本位 OI 3 日 ≥−3%、停損 1.5×ATR14、t+1 開盤空）。
//   主版 E1（觀察員2 多重出場；4 個出場參數：持有上限 7 日、EMA20、OI 單日 ≤−5% 且量 ≥20 日均量 ×2、費率 ≤0）：持倉中每個 UTC 日收盤後檢查，任一成立就在次日開盤平倉——
//     (a) 當日費率日合計 ≤0；(b) 當日幣本位 OI 較前日 ≤−5% 且當日量 ≥ 20 日均量 ×2（去槓桿洗盤棒）；(c) 日收 > 日線 EMA20；(d) 第 7 日收盤到期。停損 1.5×ATR14 不變（盤中碰到就出）。
//   鄰近 8 組（±20%）：持有 5／9 日、EMA 16／24、OI −4／−6%、量 1.6／2.4 倍。
//   另列：E0 原版 3 日到期（＝R100，對照 A）、E2 純 7 日時間出場（對照 B）、E3 空方版（進場多一條「訊號日 OI 較前日 ≥+2% 且日收 ≤−2%」；出場＝費率 ≤0 次日開盤平或第 5 日收盤；浮盈達 1.5×ATR 停損移到成本）、
//     E4 ATR 棘輪追蹤停損（停損＝進場後最低價＋1.5×ATR14，只降不升；最長 10 日；Sepp & Lucic 2026 arXiv 2607.19497 的 American system 空頭版）、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。
//   判定：鐵律的「原本」＝波段A（run51 常數；12/15 已向董事長提問「空頭期原本基準」，裁示前照舊）；另報「vs R100 原版」（出場研究員判準：平均R 與合計R 都 ≥ 原版、回撤 ≤ 原版 1.2 倍＝贏過原版；只有鐵律合格才能上線）。
// 名額②（多方辯手 12/16；R101「20 日低點量縮回測不破→突破多」，快速否證；家族＝去槓桿接多／空頭期做多（11/19 降級、未結案）；反證 Quantpedia Beluska 2024「買新低 2022–24 失效」）：
//   幣池 BTC／ETH／SOL（Binance 永續 4h 月檔 2020 起，日K 由 4h 聚合）。定義（會前寫死；7 個參數：N=20 日、區間 8%、量 0.6×、費率 ≤0.01%、停損 0.99×L0、停利 1.5R、時間停損 10 日）：
//   L0＝前 20 個 UTC 日（不含當日）最低日低、V0＝創該低那天的日量；日 T：日低 ≥ L0 且 ≤1.08×L0（回測不破）、日量 ≤0.6×V0（量縮）、當日費率日合計 ≤0.01%（多頭不擁擠）→ 自 T+1 起 5 個 UTC 日內，首根 4h 收盤 > T 日最高價 → 下一根 4h 開盤做多；
//   停損＝0.99×L0（1R）；出場＝先到 +1.5R（限價）或進場後 60 根 4h（10 日）收盤；同幣持倉中不重複；多單付正費率計入；最多 3 張。
//   鄰近 6 組：N 16／24、量 0.5／0.7×、停利 1.2／1.8R。另列：不看量、不看費率、隨機對照（同幣同期隨機日、同停損停利，200 次取 95 分位）、只做 BTC、成本 ×1.5／×2；分 BTC 在 EMA50 上／下、分狀態、按年、按月。
//   審查表 C：7 個參數（≥7＝再修等級，列明）；鐵律的原本＝波段A run51 常數。
// 統計欄 S1（不佔名額；出場研究員 12/15）：劇本單倫敦盤「17:30 檢查點」——BTC 1h（2023-01 起）：亞洲時段＝UTC 00–07（台北 08–15）、倫敦＝UTC 07–13；
//   「P2 掃亞洲高後收回」＝倫敦某根 1h 高 > 亞洲高（AH）、之後（含同根）某根 1h 收盤 < AH；成立根收盤時間 ≤ 09:00 UTC（台北 17:00；17:30 檢查點看得到）歸「17:30 可見」，≤ 12:00 UTC（紐約會議 20:50 前）歸「紐約會前可見」；
//   假想空單：成立根的下一根開盤進場、停損＝到成立時為止的倫敦高＋0.1×ATR14(1h)、停利＝亞洲低（AL）；R:R <1.5 不下（只計頻率）；出場＝先碰停損／停利，否則 21:00 UTC（紐約時段末）收盤；成本 BTC 分級 0.14%。鏡像（掃亞洲低收回做多）同法另列。
// 統計欄 S2（不佔名額；CEO 網上研究 12/16：CryptoQuant〈How to Read a Leverage Flush〉2026-11-20，無成本、n=17、閾值事後選）：去槓桿事件研究——BTC／ETH／SOL 幣本位 OI（fo-daily 名目 OI ÷ 日收）日變化 < 過去 365 日均值 −2σ＝flush 日（7 日內只算第一次）；
//   「擁擠多頭」＝事件前 7 日費率日合計平均 >0.03%（≈每 8h 0.01%）。報 10／30 日後報酬中位、平均、上漲比例，對照全日基準；再拆 BTC>EMA50／<EMA50。只是統計、不是策略。
// 偏誤交代（審查表 B）：B1 只用已收盤日K／4h／1h，次日（次根）開盤進場；B2/B3 幣池固定六大幣（存活者偏差註明）；B4 分級成本（前一日 30 日均成交額）＋資金費率日檔（缺以 0 計並報缺檔數）＋停損滑價另列；OI 可信度備註（Giagkiozis & Said 2024）；B6 每題共試組數寫在報告；B7 2020 起 65／35；B8 對照組；B9 分狀態。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查＝主要參數各上下 20% 大部分變體仍合格；損益兩平成本倍數 <1.5 淘汰。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, DMONTHS = process.env.MOCK ? 36 : 84, HMONTHS = process.env.MOCK ? 14 : 48;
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
const med = arr => { const v = [...arr].sort((a, b) => a - b); return v.length ? +(v[Math.floor(v.length / 2)]).toFixed(3) : null; };
const mean = arr => arr.length ? +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) : null;
const pct = (arr, f) => arr.length ? +(arr.filter(f).length / arr.length * 100).toFixed(1) : null;

// ===== 資料 =====
const SIX = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE"], TRI = ["BTC", "ETH", "SOL"];
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = (FO.coins[cn] || { fr: {} }).fr[d]; return v == null ? NaN : v; };
const oiAt = (cn, d) => { const v = (FO.coins[cn] || { oi: {} }).oi?.[d]; return v ? v[0] : NaN; };
if (process.env.MOCK) for (const cn of SIX) { FO.coins[cn] = { fr: {}, oi: {} }; const r = prng(cn.length * 31), r2 = prng(cn.length * 7); let x = 1e9; for (let d = dk(Date.now()) - 2000; d < dk(Date.now()); d++) { FO.coins[cn].fr[d] = +((r() - 0.45) * 0.03).toFixed(4); x *= 1 + (r2() - 0.5) * 0.06; FO.coins[cn].oi[d] = [Math.round(x), Math.round(x * 1.02)]; } }

// 1d（名額①、S2）
const DD = {};
for (const cn of SIX) { try { const r = process.env.MOCK ? { k: mock(cn, D1, DMONTHS), miss: 0 } : await binanceK(cn, "1d", DMONTHS); if (r.k.length < 400) { console.log("日K 太短", cn, r.k.length); continue; } DD[cn] = { d: r.k, miss: r.miss }; } catch (e) { console.log("日K 失敗", cn, e.message); } }
console.log("日K 幣種", Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}`).join("；"), elapsed());
if (!DD.BTC) throw new Error("沒有 BTC 日K");
// 4h（名額②）
const H4D = {};
for (const cn of TRI) { try { const r = process.env.MOCK ? { k: mock(cn + "h", H4, DMONTHS), miss: 0 } : await binanceK(cn, "4h", DMONTHS); if (r.k.length < 2000) { console.log("4h 太短", cn, r.k.length); continue; } H4D[cn] = { h: r.k, d: agg(r.k, D1), miss: r.miss }; } catch (e) { console.log("4h 失敗", cn, e.message); } }
console.log("4h 幣種", Object.entries(H4D).map(([k, v]) => `${k} ${v.h.length} 根自 ${fmtD(v.h[0].t)}`).join("；"), elapsed());
// 1h（S1，只 BTC）
let B1H = null; try { const r = process.env.MOCK ? { k: mock("BTC1", H1, HMONTHS), miss: 0 } : await binanceK("BTC", "1h", HMONTHS); B1H = { h: r.k, miss: r.miss }; } catch (e) { console.log("1h 失敗", e.message); }
console.log("1h BTC", B1H ? B1H.h.length : 0, "根", elapsed());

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
const verdictNote = (j, v) => { const small = v.IS.n < 30 || v.OOS.n < 30; if (j.pass) return ""; const onlySize = j.why.every(w => /筆數/.test(w)); return small ? (onlySize ? "（筆數不足、數字本身過關：判不了，等樣本）" : "（筆數不足且數字也差）") : "（樣本夠，是真的差）"; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", top2: 0 }; const pos = ms.filter(([, v]) => v.avgR > 0).length; const sums = ms.map(([k, v]) => [k, v.avgR * v.n]); const tot = sums.reduce((a, x) => a + x[1], 0); const top2 = sums.map(x => x[1]).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0); return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、") }; }
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const BASE_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231, sumR: 84.1, perYear: 35 } };
const rowT = (label, r) => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR ?? "—"}R、一年 ${r.ALL.perYear ?? "—"}R）|`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 |", "|---|---|---|---|"];
const TD0 = Date.parse("2020-01-01T00:00:00Z"), TD1 = Math.max(...Object.values(DD).map(x => x.d.at(-1).t)) + D1, TCUT = TD0 + SPLIT * (TD1 - TD0);
const segT = (tr, mo = 6) => ({ IS: portfolio(tr, TD0, TCUT, mo, TD1), OOS: portfolio(tr, TCUT, Infinity, mo, TD1), ALL: portfolio(tr, TD0, Infinity, mo, TD1) });
const PRE1 = {}; for (const cn of Object.keys(DD)) { const d = DD[cn].d; const c = d.map(b => b.c); PRE1[cn] = { d, a: atr(d, 14), e50: ema(c, 50), liq: liqMap(d), vs20: sma(d.map(b => b.v), 20), idx: new Map(d.map((b, i) => [dk(b.t), i])) }; }
function auditA(v, v15, be, np, nn, mo, j, extraKill = []) {
  const kill = [...extraKill], fix = []; let res;
  if (v.OOS.n < 30) { res = "判不了"; kill.push(`樣本外 ${v.OOS.n} 筆 <30`); }
  else { if (v.IS.avgR <= 0 || v.OOS.avgR <= 0) kill.push(`樣本內或樣本外平均R ≤0（${v.IS.avgR}／${v.OOS.avgR}）`); if (v.ALL.dd >= 50) kill.push(`回撤 ${v.ALL.dd}% ≥50%`); if (v15 && v15.ALL.avgR <= 0) kill.push(`成本 ×1.5 轉負（${v15.ALL.avgR}R）`); if (be != null && be < 1.5) kill.push(`損益兩平 ${be} <1.5`); if (v.OOS.avgR < 0.5 * v.IS.avgR) fix.push(`樣本外平均R ${v.OOS.avgR} < 樣本內 ${v.IS.avgR} 的 50%`); if (mo.pos * 2 < mo.months) fix.push(`按月正月數 ${mo.pos}/${mo.months} 不到一半`); if (nn && np * 2 < nn) kill.push(`鄰近合格 ${np}/${nn} 不到一半（尖峰）`); if (!j.pass) fix.push("鐵律未過（" + j.why.join("；") + "）"); res = kill.length ? "淘汰" : fix.length ? "再修" : "合格"; }
  return { res, gates: [...kill, ...fix] };
}
const OUT = { created: new Date().toISOString(), coins: Object.fromEntries(Object.entries(DD).map(([k, v]) => [k, { bars: v.d.length, first: fmtD(v.d[0].t), miss: v.miss }])), h4: Object.fromEntries(Object.entries(H4D).map(([k, v]) => [k, { bars: v.h.length, first: fmtD(v.h[0].t) }])), h1: B1H ? B1H.h.length : 0 };
const L = ["# 策略實驗室 第五十八輪：R100 硬扛空 出場延伸（名額①）＋ R101 20 日低量縮回測不破→突破多（名額②）＋ 統計欄「劇本單倫敦 17:30 檢查點」「去槓桿事件研究」", "",
  `產生時間：${OUT.created}；日K：${Object.entries(DD).map(([k, v]) => `${k} ${v.d.length} 根自 ${fmtD(v.d[0].t)}（缺 ${v.miss} 月）`).join("、")}；4h：${Object.entries(H4D).map(([k, v]) => `${k} ${v.h.length} 根自 ${fmtD(v.h[0].t)}`).join("、")}；1h BTC ${B1H ? B1H.h.length + " 根自 " + fmtD(B1H.h[0].t) : "無"}；判定段 ${fmtD(TD0)}～${fmtD(TD1)}，樣本內 ${fmtD(TD0)}～${fmtD(TCUT)}／樣本外 ${fmtD(TCUT)}～${fmtD(TD1)}；成本一律用分級成本（≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）＋資金費率日檔；每筆風險 1%`, "",
  "鐵律：合格＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；過擬合審查＝主要參數各上下 20% 後大部分變體仍合格；損益兩平成本倍數 <1.5 直接淘汰（常設條款）。樣本外 <30 筆＝判不了。沒過就是沒過，不放寬。兩個名額的「原本」＝波段A（run51 常數）；名額① 另報「vs R100 原版」（出場研究員判準）。", "",
  "偏誤交代（審查表 B）：B1 只用已收盤 K、次日／次根開盤進場；B2/B3 幣池固定六大幣（存活者偏差：都活到 2026；高度相關）；B4 分級成本（依前一日 30 日均成交額）＋資金費率日檔（fo-daily.json，缺以 0 計並報缺檔數）＋停損滑價另列；OI 用 fo-daily 名目 OI ÷ 日收換幣本位、可信度有疑（Giagkiozis & Said 2024）；B6 各題共試組數見統計行；B7 2020-01 起 65／35、參數全用整數或常用值；B8 對照組（原版、純時間、隨機）；B9 分狀態／分 BTC 在 EMA50 上下。", ""];

// ===== 名額①：R100 出場延伸 =====
let OI_MISS = 0, FR_MISS = 0;
function r100(cns, P, o = {}) {
  const out = []; const drop = P.drop ?? -0.05, oiThr = P.oi ?? -0.03, k = P.k ?? 1.5, hold = P.hold ?? 7, emaN = P.ema ?? 20, oiDrop = P.oiDrop ?? -0.05, volMul = P.vol ?? 2, mode = P.mode || "multi", slip = o.stopSlip || 0;
  for (const cn of cns) { const Q = PRE1[cn]; if (!Q) continue; const d = Q.d, E = Q.e50, E20 = ema(d.map(b => b.c), emaN); let busyUntil = -1;
    for (let i = 55; i < d.length - hold - 2; i++) { if (i <= busyUntil) continue; const b = d[i], day = dk(b.t);
      if (!(b.c < E[i])) continue; if (!(b.c / d[i - 3].c - 1 <= drop)) continue;
      { const f = [0, 1, 2].map(j => frAt(cn, day - j)); if (f.some(x => isNaN(x))) continue; if (!f.every(x => x > 0)) continue; }
      { const a = oiAt(cn, day), z = oiAt(cn, day - 3); if (isNaN(a) || isNaN(z)) { OI_MISS++; continue; } const ac = a / b.c, zc = z / d[i - 3].c; if (!(ac / zc - 1 >= oiThr)) continue; }
      if (mode === "bear") { const a = oiAt(cn, day), z = oiAt(cn, day - 1); if (isNaN(a) || isNaN(z)) { OI_MISS++; continue; } if (!(a / b.c / (z / d[i - 1].c) - 1 >= 0.02)) continue; if (!(b.c / d[i - 1].c - 1 <= -0.02)) continue; }
      const iE = i + 1, e = d[iE].o, atr0 = Q.a[i], r = k * atr0; if (!(r > 0) || r / e < 0.002) continue; let st = e + r; let ex = null, tx = null, why = "", legF = 0, lowest = Infinity, pendingExit = null;
      for (let j = iE; j < iE + hold; j++) { const bb = d[j]; const dj = dk(bb.t); const f = frAt(cn, dj); if (isNaN(f)) FR_MISS++; else legF += f / 100 * e / r;
        if (pendingExit) { ex = bb.o; tx = bb.t; why = pendingExit; break; }
        if (bb.h >= st) { ex = Math.max(bb.o, st) * (1 + slip); tx = bb.t + D1; why = st <= e + 1e-9 ? (st === e ? "保本停損" : "棘輪停損") : "停損"; break; }
        lowest = Math.min(lowest, bb.l);
        if (j === iE + hold - 1) { ex = bb.c; tx = bb.t + D1; why = `${hold} 日到期`; break; }
        // 收盤後檢查（次日開盤執行）
        if (mode === "multi") { if (!isNaN(f) && f <= 0) pendingExit = "費率≤0 次日平"; else { const a = oiAt(cn, dj), z = oiAt(cn, dj - 1); if (!isNaN(a) && !isNaN(z) && a / bb.c / (z / d[j - 1].c) - 1 <= oiDrop && Q.vs20[j] > 0 && bb.v >= volMul * Q.vs20[j]) pendingExit = "OI 洗盤棒 次日平"; else if (bb.c > E20[j]) pendingExit = "日收>EMA 次日平"; } }
        else if (mode === "bear") { if (!isNaN(f) && f <= 0) pendingExit = "費率≤0 次日平"; if (e - lowest >= 1.5 * atr0 && st > e) st = e; }
        else if (mode === "ratchet") { st = Math.min(st, lowest + k * atr0); }
      }
      if (ex == null) continue;
      busyUntil = Q.idx.get(dk(tx)) ?? iE + hold; const legP = (e - ex) / r, costR = tierOf(Q.liq.get(day)) * (o.costMul || 1) * e / r;
      out.push({ cn, t: d[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, state: stateAt(d[iE].t), up: upAt(d[iE].t), cal: new Date(d[iE].t).toISOString().slice(5, 7) }); } }
  return out;
}
{
  const DEFN = "定義（會前寫死）：進場同 R100（6 參數）；主版 E1 出場（4 參數：持有上限 7 日、EMA20、OI 單日 ≤−5% 且量 ≥20 日均量 ×2、費率 ≤0）：持倉中每個 UTC 日收盤後檢查，任一成立就在次日開盤平倉——(a) 當日費率日合計 ≤0；(b) 當日幣本位 OI 較前日 ≤−5% 且當日量 ≥20 日均量 ×2；(c) 日收 > 日線 EMA20；(d) 第 7 日收盤到期；停損 1.5×ATR14 盤中碰到即出；空單收正費率計入；同幣持倉中不重複。鄰近 8 組（±20%）：持有 5／9 日、EMA 16／24、OI −4／−6%、量 1.6／2.4 倍。另列：E0 原版 3 日到期（＝R100 對照 A）、E2 純 7 日時間出場（對照 B）、E3 空方版（進場加「訊號日 OI 較前日 ≥+2% 且日收 ≤−2%」，出場＝費率 ≤0 次日平或第 5 日收盤，浮盈 ≥1.5×ATR 停損移到成本）、E4 ATR 棘輪追蹤停損（停損＝進場後最低價＋1.5×ATR14 只降不升，最長 10 日）、只做 BTC、成本 ×1.5／×2、停損滑價 0.3%。判定：鐵律對波段A 常數；另報 vs R100 原版（平均R 與合計R 都 ≥ 原版、回撤 ≤ 原版 1.2 倍＝贏過原版）。家族：熊市追空＋籌碼條件（run57 R100）。";
  L.push("## 名額①：R100「跌勢硬扛多單」續跌空 出場延伸（六幣；原本＝波段A run51 常數；另比 R100 原版）", "", DEFN, "");
  const cns = SIX.filter(c => PRE1[c]), P = { mode: "multi", hold: 7, ema: 20, oiDrop: -0.05, vol: 2 };
  const orig = r100(cns, { mode: "time", hold: 3 }), vo = segT(orig);
  const raw = r100(cns, P), v = segT(raw), j = judge(BASE_A, v), be = breakEven(raw);
  const beats = x => x.ALL.avgR >= vo.ALL.avgR && x.ALL.sumR >= vo.ALL.sumR && x.ALL.dd <= 1.2 * vo.ALL.dd + 1e-9;
  const o = { res: v, orig: vo, judge: j, be, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0, nb = 0, nbAll = beats(v) ? 1 : 0;
  L.push("### 基準", "", `R100 原版（3 日到期，本輪重算）：全期 ${vo.ALL.n} 筆／${vo.ALL.win}%／${vo.ALL.avgR}R／回撤 ${vo.ALL.dd}%／合計 ${vo.ALL.sumR}R／一年 ${vo.ALL.perYear}R（樣本內 ${vo.IS.n} 筆 ${vo.IS.avgR}R、樣本外 ${vo.OOS.n} 筆 ${vo.OOS.avgR}R）；出場桶：${byW(vo.ALL)}`, "",
    `主版 E1：全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}；OI 缺檔跳過 ${OI_MISS} 次、費率缺檔 ${FR_MISS} 日`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("R100 原版（對照 A）", vo), rowT(`主版 E1${j.pass ? " ✅" : " ❌"}${beats(v) ? "（贏過原版）" : "（沒贏過原版）"}`, v));
  const NEIGH = [["持有 5 日", { hold: 5 }], ["持有 9 日", { hold: 9 }], ["EMA 16", { ema: 16 }], ["EMA 24", { ema: 24 }], ["OI −4%", { oiDrop: -0.04 }], ["OI −6%", { oiDrop: -0.06 }], ["量 1.6 倍", { vol: 1.6 }], ["量 2.4 倍", { vol: 2.4 }]];
  for (const [nm, q] of NEIGH) { const rr = r100(cns, { ...P, ...q }), vv = segT(rr), nj = judge(BASE_A, vv), bt = beats(vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr), beats: bt }; nn++; nAll++; if (nj.pass) { np++; npAll++; } if (bt) { nb++; nbAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}${bt ? "（贏過原版）" : ""}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["E2 純 7 日時間出場（對照 B）", { P: { mode: "time", hold: 7 } }], ["E3 空方版（加倉條件＋費率≤0／5 日＋保本）", { P: { mode: "bear", hold: 5 } }], ["E4 ATR 棘輪追蹤停損（最長 10 日）", { P: { mode: "ratchet", hold: 10 } }], ["只做 BTC", { cns: ["BTC"] }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = r100(q.cns || cns, q.P || P, q.o || {}), vv = segT(rr), nj = judge(BASE_A, vv), bt = beats(vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr), beats: bt }; nAll++; if (nj.pass) npAll++; if (bt) nbAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}${bt ? "（贏過原版）" : ""}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；狀態 ${bySt(vv.ALL)}）`, vv)); }
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll; o.beatsOrig = beats(v); o.neighBeats = nb; o.beatsAll = nbAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR;
  o.ok = j.pass && o.overfit.ok && o.beOK; o.note = verdictNote(j, v);
  L.push("", `主版 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}）、鐵律合格 ${npAll} 組；鄰近鐵律 ${np}/${nn}；贏過 R100 原版：主版 ${o.beatsOrig ? "是" : "否"}、鄰近 ${nb}/${nn}、全部 ${nbAll}/${nAll}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）`);
  L.push(`對照組（審查表 B.8）：原版 3 日 ${vo.ALL.n} 筆／${vo.ALL.avgR}R／合計 ${vo.ALL.sumR}R／回撤 ${vo.ALL.dd}%；純 7 日時間 ${o.extra["E2 純 7 日時間出場（對照 B）"].res.ALL.n} 筆／${o.extra["E2 純 7 日時間出場（對照 B）"].res.ALL.avgR}R／合計 ${o.extra["E2 純 7 日時間出場（對照 B）"].res.ALL.sumR}R；主版多重出場 ${v.ALL.avgR}R／合計 ${v.ALL.sumR}R → 多重出場${v.ALL.sumR > o.extra["E2 純 7 日時間出場（對照 B）"].res.ALL.sumR ? "有" : "沒有"}加值（對純時間）`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）→ ${verdict}；vs R100 原版：${o.beatsOrig ? "贏過（平均R、合計R 都 ≥ 原版、回撤 ≤1.2 倍）" : "沒贏過"}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j); o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】R100 出場延伸 E1（7 日／EMA20／OI −5%＋量 2×／費率 ≤0）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}；OI 資料可信度備註（Giagkiozis & Said 2024）`, "");
  OUT.exp1 = o; console.log("名額① R100 出場延伸", v.ALL.n, verdict, "贏過原版", o.beatsOrig, elapsed());
}

// ===== 名額②：R101 20 日低量縮回測不破→突破多（4h 引擎）=====
const PRE4 = {}; for (const cn of Object.keys(H4D)) { const { h, d } = H4D[cn]; PRE4[cn] = { h, d, liq: liqMap(d), dIdx: new Map(d.map((b, i) => [dk(b.t), i])), hIdx: new Map(h.map((b, i) => [b.t, i])) }; }
function r101(cns, P, o = {}) {
  const out = []; const N = P.N ?? 20, band = P.band ?? 0.08, volK = P.vol ?? 0.6, frMax = P.fr ?? 0.01, stopK = P.stop ?? 0.99, tp = P.tp ?? 1.5, waitD = P.wait ?? 5, holdBars = P.holdBars ?? 60, slip = o.stopSlip || 0;
  for (const cn of cns) { const Q = PRE4[cn]; if (!Q) continue; const d = Q.d, h = Q.h; let busyUntil = -1;
    for (let T = N + 1; T < d.length - waitD - 1; T++) { if (d[T].t <= busyUntil) continue; const b = d[T]; let L0 = Infinity, iL = -1; for (let q = T - N; q < T; q++) if (d[q].l < L0) { L0 = d[q].l; iL = q; } const V0 = d[iL].v;
      if (!(b.l >= L0 && b.l <= L0 * (1 + band))) continue; if (!o.noVol && !(b.v <= volK * V0)) continue;
      if (!o.noFr) { const f = frAt(cn, dk(b.t)); if (isNaN(f)) { FR_MISS++; continue; } if (!(f <= frMax)) continue; }
      // 自 T+1 起 waitD 日內首根 4h 收 > T 日高
      const h0 = Q.hIdx.get(d[T + 1].t); if (h0 == null) continue; const hEnd = Math.min(h.length - 2, h0 + waitD * 6); let iT = -1; for (let q = h0; q < hEnd; q++) if (h[q].c > b.h) { iT = q; break; } if (iT < 0) continue;
      const iE = iT + 1, e = h[iE].o, st = stopK * L0, r = e - st; if (!(r > 0) || r / e < 0.002) continue; const tgt = e + tp * r; let ex = null, tx = null, why = "", legF = 0, lastDay = -1;
      for (let q = iE; q < Math.min(h.length, iE + holdBars); q++) { const bb = h[q]; const dq = dk(bb.t); if (dq !== lastDay) { lastDay = dq; const f = frAt(cn, dq); if (!isNaN(f)) legF -= f / 100 * e / r; }
        if (bb.l <= st) { ex = Math.min(bb.o, st) * (1 - slip); tx = bb.t + H4; why = "停損"; break; }
        if (bb.h >= tgt) { ex = tgt; tx = bb.t + H4; why = `停利 +${tp}R`; break; }
        if (q === iE + holdBars - 1 || q === h.length - 1) { ex = bb.c; tx = bb.t + H4; why = "10 日時間停損"; break; } }
      if (ex == null) continue; busyUntil = tx; const legP = (ex - e) / r, costR = tierOf(Q.liq.get(dk(h[iE].t) - 1)) * (o.costMul || 1) * e / r;
      out.push({ cn, t: h[iE].t, tx, R: legP + legF - costR, gross: legP + legF, legP, legF, costR, why, state: stateAt(h[iE].t), up: upAt(h[iE].t), cal: new Date(h[iE].t).toISOString().slice(5, 7), sig: d[T].t }); } }
  return out;
}
function randomCtl101(cns, P, nTarget, runs = 200) {
  const avg = []; for (let s = 0; s < runs; s++) { const r = prng(5800 + s), out = []; for (const cn of cns) { const Q = PRE4[cn]; if (!Q) continue; const d = Q.d, h = Q.h; const per = Math.max(1, Math.round(nTarget / cns.length)); let got = 0, guard = 0; while (got < per && guard++ < per * 50) { const T = 21 + Math.floor(r() * (d.length - 30)); let L0 = Infinity; for (let q = T - 20; q < T; q++) L0 = Math.min(L0, d[q].l); const h0 = Q.hIdx.get(d[T + 1].t); if (h0 == null || h0 + 61 >= h.length) continue; const iE = h0, e = h[iE].o, st = 0.99 * L0, rr = e - st; if (!(rr > 0) || rr / e < 0.002) continue; const tgt = e + (P.tp ?? 1.5) * rr; let ex = null, why = ""; for (let q = iE; q < iE + 60; q++) { const bb = h[q]; if (bb.l <= st) { ex = Math.min(bb.o, st); why = "停損"; break; } if (bb.h >= tgt) { ex = tgt; why = "停利"; break; } if (q === iE + 59) { ex = bb.c; why = "時間"; } } if (ex == null) continue; got++; out.push({ cn, t: h[iE].t, tx: h[iE].t + 60 * H4, R: (ex - e) / rr - tierOf(Q.liq.get(dk(h[iE].t) - 1)) * e / rr, why }); } } const p = portfolio(out, TD0, Infinity, 3, TD1); avg.push(p.avgR); }
  avg.sort((a, b) => a - b); const q = p => avg[Math.min(avg.length - 1, Math.floor(p * avg.length))]; return { runs, avgMed: q(0.5), avg95: q(0.95), avg05: q(0.05) };
}
{
  const DEFN = "定義（會前寫死；7 個參數：N=20 日、區間 8%、量 0.6×、費率 ≤0.01%、停損 0.99×L0、停利 1.5R、時間停損 10 日；審查表 C「≥7 個參數＝再修等級」列明）：L0＝前 20 個 UTC 日（不含當日）最低日低、V0＝創該低那天的日量；日 T：日低 ≥L0 且 ≤1.08×L0（回測不破）、日量 ≤0.6×V0（量縮）、當日費率日合計 ≤0.01%（多頭不擁擠）→ 自 T+1 起 5 個 UTC 日內首根 4h 收盤 > T 日最高價 → 下一根 4h 開盤做多；停損＝0.99×L0（1R）；出場＝先到 +1.5R（限價）或進場後 60 根 4h（10 日）收盤；同幣持倉中不重複；多單付正費率計入；最多 3 張。幣池 BTC／ETH／SOL（4h 月檔 2020 起）。鄰近 6 組：N 16／24、量 0.5／0.7×、停利 1.2／1.8R。另列：不看量、不看費率、隨機對照（同幣隨機日、同停損停利、200 次取 95 分位）、只做 BTC、成本 ×1.5／×2。家族：去槓桿接多／空頭期做多（11/19 降級未結案）；反證 Quantpedia Beluska 2024（買 10–50 日新低 2022–24 失效）、Zaremba 2021（大幣日反轉弱）。";
  L.push("## 名額②：R101 20 日低點量縮回測不破→突破多（多方辯手 12/16；BTC／ETH／SOL；原本＝波段A run51 常數）", "", DEFN, "");
  const cns = TRI.filter(c => PRE4[c]), P = { N: 20, band: 0.08, vol: 0.6, fr: 0.01, stop: 0.99, tp: 1.5 };
  const raw = r101(cns, P), v = segT(raw, 3), j = judge(BASE_A, v), be = breakEven(raw);
  const o = { res: v, judge: j, be, neigh: {}, extra: {}, raw: raw.length }; let np = 0, nn = 0, nAll = 1, npAll = j.pass ? 1 : 0;
  L.push("### 基準", "", `全期 ${v.ALL.n} 筆、合計 ${v.ALL.sumR}R、一年 ${v.ALL.perYear}R；損益兩平成本倍數 ${be}；出場桶：${byW(v.ALL)}；分 BTC 狀態：${byU(v.ALL)}；分狀態：${bySt(v.ALL)}；分幣：${byC(v.ALL)}；按年：${byY(v.ALL)}`, "", ...HDR, rowT("原本 波段A（run51 常數）", BASE_A), rowT("基準" + (j.pass ? " ✅" : " ❌"), v));
  const NEIGH = [["N 16", { N: 16 }], ["N 24", { N: 24 }], ["量 0.5×", { vol: 0.5 }], ["量 0.7×", { vol: 0.7 }], ["停利 1.2R", { tp: 1.2 }], ["停利 1.8R", { tp: 1.8 }]];
  for (const [nm, q] of NEIGH) { const rr = r101(cns, { ...P, ...q }), vv = segT(rr, 3), nj = judge(BASE_A, vv); o.neigh[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nn++; nAll++; if (nj.pass) { np++; npAll++; } L.push(rowT(`　${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}）`, vv)); }
  const EXTRA = [["不看量", { o: { noVol: true } }], ["不看費率", { o: { noFr: true } }], ["不看量也不看費率（純回測不破突破）", { o: { noVol: true, noFr: true } }], ["只做 BTC", { cns: ["BTC"] }], ["成本 ×1.5", { o: { costMul: 1.5 } }], ["成本 ×2", { o: { costMul: 2 } }], ["停損滑價 +0.3%", { o: { stopSlip: 0.003 } }]];
  for (const [nm, q] of EXTRA) { const rr = r101(q.cns || cns, P, q.o || {}), vv = segT(rr, 3), nj = judge(BASE_A, vv); o.extra[nm] = { res: vv, judge: nj, be: breakEven(rr) }; nAll++; if (nj.pass) npAll++; L.push(rowT(`　另列：${nm}${nj.pass ? " ✅" : " ❌"}（損益兩平 ${breakEven(rr)}；${byW(vv.ALL)}；分 BTC 狀態 ${byU(vv.ALL)}）`, vv)); }
  const rc = randomCtl101(cns, P, Math.max(30, v.ALL.n)); o.ctl = rc; const beatRandom = v.ALL.avgR > rc.avg95;
  o.overfit = { n: nn, pass: np, ok: np * 2 > nn }; o.beOK = !(be != null && be < 1.5); o.month = monthly(v.ALL); o.tried = nAll; o.passed = npAll; o.oosDecay = v.IS.avgR > 0 && v.OOS.avgR < 0.5 * v.IS.avgR; o.beatRandom = beatRandom;
  o.ok = j.pass && o.overfit.ok && o.beOK && beatRandom; o.note = verdictNote(j, v);
  L.push("", `基準 按月平均R：${o.month.text}；時間穩定：${o.month.months} 個月中 ${o.month.pos} 個月為正${o.month.top2 != null ? `、最好兩個月佔總R ${Math.round(o.month.top2 * 100)}%` : ""}`);
  L.push(`統計：共試 ${nAll} 組（基準 1＋鄰近 ${nn}＋另列 ${EXTRA.length}）、合格 ${npAll} 組；鄰近 ${np}/${nn}；損益兩平倍數 ${be}；樣本外${o.oosDecay ? "衰退 ❌" : "沒衰退"}（樣本內 ${v.IS.avgR}R → 樣本外 ${v.OOS.avgR}R）；費率缺檔跳過累計 ${FR_MISS} 日`);
  L.push(`對照組（審查表 B.8）：隨機進場同停損停利 ${rc.runs} 次：平均R 中位 ${rc.avgMed}、95 分位 ${rc.avg95}、5 分位 ${rc.avg05} → 主版 ${v.ALL.avgR}R ${beatRandom ? "贏過 95 分位 ✅" : "沒贏過 95 分位 ❌"}；不看量 ${o.extra["不看量"].res.ALL.n} 筆 ${o.extra["不看量"].res.ALL.avgR}R、不看費率 ${o.extra["不看費率"].res.ALL.n} 筆 ${o.extra["不看費率"].res.ALL.avgR}R、兩者都不看 ${o.extra["不看量也不看費率（純回測不破突破）"].res.ALL.n} 筆 ${o.extra["不看量也不看費率（純回測不破突破）"].res.ALL.avgR}R`);
  const verdict = o.ok ? "**合格**" : (v.OOS.n < 30 || v.IS.n < 30) ? "**判不了**" : "**不合格**";
  L.push(`判定：${J(j)} ${o.note}；審查：鄰近 ${nn} 組 ${np} 組合格 → ${o.overfit.ok ? "通過" : "未通過"}；損益兩平 ${be}（${o.beOK ? "≥1.5 過" : "<1.5 淘汰"}）；隨機對照 ${beatRandom ? "過" : "沒過"} → ${verdict}；合格才以新一組虛擬單並列上線（不動原本；先推播、董事長可否決）`, "");
  o.audit = auditA(v, o.extra["成本 ×1.5"].res, be, np, nn, o.month, j, []); if (o.audit.res !== "判不了") { o.audit.gates.push("參數 7 個（審查表 A 第 9 關 ≥7＝再修）"); if (o.audit.res === "合格") o.audit.res = "再修"; } o.verdict = verdict.replace(/\*/g, "");
  L.push(`【審查表】R101 20 日低量縮回測不破→突破多（20／8%／0.6×／≤0.01%／0.99×L0／1.5R／10 日）：${o.audit.res} — 觸發關卡：${o.audit.gates.length ? o.audit.gates.join("；") : "無（全過）"}`, "");
  OUT.exp2 = o; console.log("名額② R101", v.ALL.n, verdict, elapsed());
}

// ===== 統計欄 S1：劇本單倫敦盤 17:30 檢查點（BTC 1h）=====
if (B1H && B1H.h.length > 2000) {
  const h = B1H.h, A = atr(h, 14), byDay = new Map(); h.forEach((b, i) => { const d = dk(b.t); if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(i); });
  const cost = 0.0014; const ex1 = (iE, side, st, tgt, endIdx) => { const e = h[iE].o, r = Math.abs(e - st); let ex = null, why = ""; for (let q = iE; q <= endIdx && q < h.length; q++) { const bb = h[q]; if (side === "short") { if (bb.h >= st) { ex = Math.max(bb.o, st); why = "停損"; break; } if (bb.l <= tgt) { ex = tgt; why = "停利"; break; } } else { if (bb.l <= st) { ex = Math.min(bb.o, st); why = "停損"; break; } if (bb.h >= tgt) { ex = tgt; why = "停利"; break; } } if (q === endIdx || q === h.length - 1) { ex = bb.c; why = "21:00 UTC 收盤"; } } if (ex == null) return null; const legP = (side === "short" ? e - ex : ex - e) / r; return { R: legP - cost * e / r, why, rr: Math.abs(tgt - e) / r }; };
  const S = { days: 0, sweepHi: 0, rc17: 0, rc20: 0, sweepLo: 0, rcL17: 0, rcL20: 0, tr: { s17: [], s20: [], l17: [], l20: [] }, rrSkip: { s17: 0, s20: 0, l17: 0, l20: 0 }, byYear: {} };
  for (const [d, idx] of byDay) { if (idx.length < 22) continue; const hr = i => new Date(h[i].t).getUTCHours(); const asia = idx.filter(i => hr(i) < 7), lon = idx.filter(i => hr(i) >= 7 && hr(i) < 12); if (asia.length < 7 || lon.length < 5) continue; S.days++; const y = fmtD(h[idx[0]].t).slice(0, 4); const Y = S.byYear[y] ||= { days: 0, s17: 0, s20: 0, s17R: [], s20R: [] }; Y.days++;
    const AH = Math.max(...asia.map(i => h[i].h)), AL = Math.min(...asia.map(i => h[i].l));
    // 掃亞洲高 → 收回 → 空
    let swept = false, lonHi = -Infinity, done = false; for (const i of lon) { lonHi = Math.max(lonHi, h[i].h); if (h[i].h > AH) swept = true; if (swept && h[i].c < AH && !done) { done = true; const visible17 = hr(i) + 1 <= 9; S.sweepHi++; if (visible17) S.rc17++; S.rc20++; const key = visible17 ? "s17" : "s20"; const st = lonHi + 0.1 * (A[i] || 0), iE = i + 1; if (iE >= h.length) break; const e = h[iE].o, r = st - e; if (!(r > 0)) break; const rr = (e - AL) / r; const endIdx = idx[idx.length - 1] - 2; if (rr < 1.5) { S.rrSkip[key]++; break; } const t = ex1(iE, "short", st, AL, endIdx); if (t) { S.tr[key].push(t); if (visible17) { Y.s17++; Y.s17R.push(t.R); } else { Y.s20++; Y.s20R.push(t.R); } } break; } }
    if (swept && !done) { /* 掃了沒收回 */ }
    // 鏡像：掃亞洲低 → 收回 → 多
    let sweptL = false, lonLo = Infinity, doneL = false; for (const i of lon) { lonLo = Math.min(lonLo, h[i].l); if (h[i].l < AL) sweptL = true; if (sweptL && h[i].c > AL && !doneL) { doneL = true; const visible17 = hr(i) + 1 <= 9; S.sweepLo++; if (visible17) S.rcL17++; S.rcL20++; const key = visible17 ? "l17" : "l20"; const st = lonLo - 0.1 * (A[i] || 0), iE = i + 1; if (iE >= h.length) break; const e = h[iE].o, r = e - st; if (!(r > 0)) break; const rr = (AH - e) / r; const endIdx = idx[idx.length - 1] - 2; if (rr < 1.5) { S.rrSkip[key]++; break; } const t = ex1(iE, "long", st, AH, endIdx); if (t) S.tr[key].push(t); break; } }
  }
  const stat = arr => arr.length ? `${arr.length} 筆／勝率 ${pct(arr.map(x => x.R), r => r > 0)}%／平均 ${mean(arr.map(x => x.R))}R／合計 ${+(arr.reduce((a, x) => a + x.R, 0)).toFixed(2)}R／停利 ${arr.filter(x => x.why === "停利").length}／停損 ${arr.filter(x => x.why === "停損").length}／到時 ${arr.filter(x => x.why.startsWith("21")).length}` : "0 筆";
  const s17 = S.tr.s17, s20 = S.tr.s20, all = [...s17, ...s20];
  L.push("## 統計欄 S1：劇本單倫敦盤「17:30 檢查點」——P2 掃亞洲高後收回（BTC 1h；不佔名額、不改機器人）", "",
    `定義（會前寫死）：亞洲＝UTC 00–07、倫敦＝UTC 07–13；「掃亞洲高後收回」＝倫敦某根 1h 高 > 亞洲高（AH）、之後（含同根）首根 1h 收盤 < AH；成立根收盤 ≤09:00 UTC（台北 17:00）＝「17:30 檢查點看得到」，否則＝「只有紐約會前（20:50）看得到」（成立根收盤 ≤12:00 UTC）。假想空單＝成立根下一根開盤進場、停損＝到成立時為止的倫敦高＋0.1×ATR14(1h)、停利＝亞洲低（AL）；R:R <1.5 不下；出場＝先碰停損／停利，否則當日 21:00 UTC 收盤；成本 0.14%。鏡像（掃亞洲低收回做多）同法。`, "",
    `樣本：${S.days} 個交易日（${fmtD(h[0].t)} 起）。掃亞洲高：${S.sweepHi} 日（${(S.sweepHi / S.days * 100).toFixed(1)}% 的日子）；掃亞洲低：${S.sweepLo} 日，其中成立根 ≤09:00 UTC（17:30 看得到）${S.rc17} 日、≤12:00 UTC 共 ${S.rc20} 日（紐約會前）；R:R <1.5 不下：17:30 組 ${S.rrSkip.s17} 日、紐約組 ${S.rrSkip.s20} 日`, "",
    "| 組別 | 假想空單結果 |", "|---|---|", `| 17:30 檢查點可見（成立根 ≤09:00 UTC） | ${stat(s17)} |`, `| 只有紐約會前可見（成立根 10:00–12:00 UTC） | ${stat(s20)} |`, `| 合計 | ${stat(all)} |`, `| 鏡像：掃亞洲低收回做多（17:30 可見） | ${stat(S.tr.l17)} |`, `| 鏡像：掃亞洲低收回做多（紐約會前可見） | ${stat(S.tr.l20)} |`, "",
    `按年（17:30 組／紐約組）：${Object.entries(S.byYear).sort().map(([y, v]) => `${y}：${v.days} 日，17:30 組 ${v.s17} 筆 ${mean(v.s17R) ?? "—"}R、紐約組 ${v.s20} 筆 ${mean(v.s20R) ?? "—"}R`).join("；")}`, "",
    `結論（統計、不是規則）：${s17.length >= 30 ? (mean(s17.map(x => x.R)) > 0 ? `17:30 可見組 ${s17.length} 筆平均 ${mean(s17.map(x => x.R))}R 為正＝加 17:30 檢查點有素材，交出場研究員寫成劇本口徑（不改機器人）` : `17:30 可見組 ${s17.length} 筆平均 ${mean(s17.map(x => x.R))}R 為負＝加檢查點不會變好`) : `17:30 可見組只有 ${s17.length} 筆 <30，判不了`}；紐約會前組 ${s20.length} 筆平均 ${mean(s20.map(x => x.R)) ?? "—"}R。`, "");
  OUT.stat1 = { days: S.days, sweepHi: S.sweepHi, rc17: S.rc17, rc20: S.rc20, sweepLo: S.sweepLo, rrSkip: S.rrSkip, s17: { n: s17.length, avgR: mean(s17.map(x => x.R)), win: pct(s17.map(x => x.R), r => r > 0) }, s20: { n: s20.length, avgR: mean(s20.map(x => x.R)), win: pct(s20.map(x => x.R), r => r > 0) }, l17: { n: S.tr.l17.length, avgR: mean(S.tr.l17.map(x => x.R)) }, l20: { n: S.tr.l20.length, avgR: mean(S.tr.l20.map(x => x.R)) }, byYear: S.byYear };
  console.log("統計欄 S1", S.days, "日", s17.length, s20.length, elapsed());
} else L.push("## 統計欄 S1：劇本單倫敦盤 17:30 檢查點", "", "1h 資料不足，未取得。", "");

// ===== 統計欄 S2：去槓桿（OI −2σ）事件研究 =====
{
  const rows = [], ALLB = { r10: [], r30: [] }; const EV = [];
  for (const cn of TRI) { const Q = PRE1[cn]; if (!Q) continue; const d = Q.d; const oiC = d.map(b => { const v = oiAt(cn, dk(b.t)); return isNaN(v) ? NaN : v / b.c; }); const ch = oiC.map((x, i) => i && !isNaN(x) && !isNaN(oiC[i - 1]) ? x / oiC[i - 1] - 1 : NaN); let lastEv = -99;
    for (let i = 60; i < d.length - 31; i++) { if (isNaN(ch[i])) continue; const win = []; for (let q = Math.max(1, i - 365); q < i; q++) if (!isNaN(ch[q])) win.push(ch[q]); if (win.length < 180) continue; const m = win.reduce((a, b) => a + b, 0) / win.length, sd = Math.sqrt(win.reduce((a, b) => a + (b - m) ** 2, 0) / win.length); const r10 = d[i + 10].c / d[i + 1].o - 1, r30 = d[i + 30].c / d[i + 1].o - 1; ALLB.r10.push(r10); ALLB.r30.push(r30);
      if (ch[i] < m - 2 * sd && i - lastEv > 7) { lastEv = i; const fr7 = []; for (let q = i - 6; q <= i; q++) { const f = frAt(cn, dk(d[q].t)); if (!isNaN(f)) fr7.push(f); } const crowded = fr7.length ? fr7.reduce((a, b) => a + b, 0) / fr7.length > 0.03 : null; EV.push({ cn, t: d[i].t, ch: ch[i], thr: m - 2 * sd, crowded, up: upAt(d[i + 1].t), state: stateAt(d[i + 1].t), r10, r30 }); } } }
  const grp = (nm, arr) => `| ${nm} | ${arr.length} | ${arr.length ? med(arr.map(x => x.r10 * 100)) + "%／" + mean(arr.map(x => x.r10 * 100)) + "%／" + pct(arr, x => x.r10 > 0) + "%" : "—"} | ${arr.length ? med(arr.map(x => x.r30 * 100)) + "%／" + mean(arr.map(x => x.r30 * 100)) + "%／" + pct(arr, x => x.r30 > 0) + "%" : "—"} |`;
  L.push("## 統計欄 S2：去槓桿（幣本位 OI 日變化 < 365 日均值 −2σ）事件研究（BTC／ETH／SOL；CEO 網上研究 12/16 CryptoQuant〈Leverage Flush〉；不佔名額）", "",
    "定義（會前寫死）：幣本位 OI＝fo-daily 名目 OI ÷ 日收；flush 日＝當日 OI 日變化 < 過去 365 日（至少 180 個有值日）均值 −2σ，7 日內只算第一次；「擁擠多頭」＝事件日含前 6 日費率日合計平均 >0.03%；報酬＝次日開盤到第 10／30 日收盤。只是統計（原文 n=17、無成本、閾值事後選）。", "",
    `事件數 ${EV.length}（${TRI.map(cn => `${cn} ${EV.filter(x => x.cn === cn).length}`).join("、")}）；全日基準 ${ALLB.r10.length} 日`, "",
    "| 分組 | n | 10 日後 中位／平均／上漲% | 30 日後 中位／平均／上漲% |", "|---|---|---|---|",
    grp("全日基準", ALLB.r10.map((r10, i) => ({ r10, r30: ALLB.r30[i] }))), grp("flush 全部", EV), grp("flush＋擁擠多頭", EV.filter(x => x.crowded === true)), grp("flush＋不擁擠", EV.filter(x => x.crowded === false)), grp("flush＋BTC>EMA50", EV.filter(x => x.up === "BTC>EMA50")), grp("flush＋BTC<EMA50", EV.filter(x => x.up === "BTC<EMA50")), grp("flush＋BTC<EMA50＋擁擠", EV.filter(x => x.up === "BTC<EMA50" && x.crowded === true)), grp("flush＋恐慌", EV.filter(x => x.state === "恐慌")), "",
    `事件清單（最近 12 筆）：${EV.slice(-12).map(x => `${x.cn} ${fmtD(x.t)} OI ${(x.ch * 100).toFixed(1)}%（門檻 ${(x.thr * 100).toFixed(1)}%）${x.crowded ? "擁擠" : "不擁擠"} 10日 ${(x.r10 * 100).toFixed(1)}%／30日 ${(x.r30 * 100).toFixed(1)}%`).join("；")}`, "",
    `結論（統計）：${EV.length < 30 ? `事件只有 ${EV.length} 個 <30＝判不了，只記錄` : (() => { const f = EV, b = ALLB; const dm = med(f.map(x => x.r30 * 100)) - med(b.r30.map(x => x * 100)); return `flush 後 30 日中位 ${med(f.map(x => x.r30 * 100))}% vs 基準 ${med(b.r30.map(x => x * 100))}%（差 ${dm.toFixed(1)} 個百分點）、上漲 ${pct(f, x => x.r30 > 0)}% vs ${pct(b.r30, x => x > 0)}%；${Math.abs(dm) >= 3 ? "有差距，可當劇本 P16／P20 的附加參考條件，不程式化" : "差距不到 3 個百分點＝去槓桿本身沒有方向資訊，不排"}`; })()}；OI 可信度備註（Giagkiozis & Said 2024）。`, "");
  OUT.stat2 = { n: EV.length, byCoin: Object.fromEntries(TRI.map(cn => [cn, EV.filter(x => x.cn === cn).length])), all: { r10: med(EV.map(x => x.r10 * 100)), r30: med(EV.map(x => x.r30 * 100)), up30: pct(EV, x => x.r30 > 0) }, base: { r10: med(ALLB.r10.map(x => x * 100)), r30: med(ALLB.r30.map(x => x * 100)), up30: pct(ALLB.r30, x => x > 0) }, crowded: { n: EV.filter(x => x.crowded === true).length, r30: med(EV.filter(x => x.crowded === true).map(x => x.r30 * 100)) }, down: { n: EV.filter(x => x.up === "BTC<EMA50").length, r30: med(EV.filter(x => x.up === "BTC<EMA50").map(x => x.r30 * 100)) } };
  console.log("統計欄 S2", EV.length, "事件", elapsed());
}

const o1 = OUT.exp1, o2 = OUT.exp2, s1 = OUT.stat1, s2 = OUT.stat2;
L.push(`結論：名額① R100 出場延伸 E1：鐵律 ${o1.verdict}／審查表 ${o1.audit.res}／vs R100 原版 ${o1.beatsOrig ? "贏過" : "沒贏過"}（主版 ${o1.res.ALL.n} 筆 ${o1.res.ALL.win}%／${o1.res.ALL.avgR}R／回撤 ${o1.res.ALL.dd}%／合計 ${o1.res.ALL.sumR}R／一年 ${o1.res.ALL.perYear}R；原版 ${o1.orig.ALL.n} 筆 ${o1.orig.ALL.avgR}R／合計 ${o1.orig.ALL.sumR}R／回撤 ${o1.orig.ALL.dd}%；樣本內 ${o1.res.IS.n} 筆 ${o1.res.IS.avgR}R、樣本外 ${o1.res.OOS.n} 筆 ${o1.res.OOS.avgR}R；損益兩平 ${o1.be}；鄰近鐵律 ${o1.overfit.pass}/${o1.overfit.n}、贏過原版 ${o1.neighBeats}/${o1.overfit.n}；共試 ${o1.tried} 組；純 7 日 ${o1.extra["E2 純 7 日時間出場（對照 B）"].res.ALL.avgR}R、空方版 ${o1.extra["E3 空方版（加倉條件＋費率≤0／5 日＋保本）"].res.ALL.n} 筆 ${o1.extra["E3 空方版（加倉條件＋費率≤0／5 日＋保本）"].res.ALL.avgR}R、棘輪 ${o1.extra["E4 ATR 棘輪追蹤停損（最長 10 日）"].res.ALL.avgR}R；成本 ×1.5 ${o1.extra["成本 ×1.5"].res.ALL.avgR}R、×2 ${o1.extra["成本 ×2"].res.ALL.avgR}R）。名額② R101：${o2.verdict}／審查表 ${o2.audit.res}（${o2.res.ALL.n} 筆 ${o2.res.ALL.win}%／${o2.res.ALL.avgR}R／回撤 ${o2.res.ALL.dd}%／一年 ${o2.res.ALL.perYear}R；樣本內 ${o2.res.IS.n} 筆 ${o2.res.IS.avgR}R、樣本外 ${o2.res.OOS.n} 筆 ${o2.res.OOS.avgR}R；損益兩平 ${o2.be}；鄰近 ${o2.overfit.pass}/${o2.overfit.n}；共試 ${o2.tried} 組合格 ${o2.passed} 組；隨機 95 分位 ${o2.ctl.avg95}R ${o2.beatRandom ? "贏過" : "沒贏過"}；不看量 ${o2.extra["不看量"].res.ALL.avgR}R、不看費率 ${o2.extra["不看費率"].res.ALL.avgR}R；成本 ×2 ${o2.extra["成本 ×2"].res.ALL.avgR}R）。統計欄 S1 倫敦 17:30 檢查點：${s1 ? `${s1.days} 日、掃亞洲高 ${s1.sweepHi} 日、17:30 可見 ${s1.rc17} 日；假想空單 17:30 組 ${s1.s17.n} 筆 ${s1.s17.avgR ?? "—"}R、紐約會前組 ${s1.s20.n} 筆 ${s1.s20.avgR ?? "—"}R` : "未取得"}。統計欄 S2 去槓桿事件：${s2.n} 個事件、30 日後中位 ${s2.all.r30 ?? "—"}%（基準 ${s2.base.r30}%）、擁擠多頭 ${s2.crowded.n} 個 ${s2.crowded.r30 ?? "—"}%、BTC<EMA50 ${s2.down.n} 個 ${s2.down.r30 ?? "—"}%。合格的新策略才會以新一組虛擬單上線（先推播、董事長可否決）；判不了＝不能上線、也不能說它差；不合格就是不合格，不放寬標準。`);
await fs.writeFile("lab/report58.md", L.join("\n"));
await fs.writeFile("lab/results58.json", JSON.stringify(OUT));
console.log(L.join("\n"));
console.log("總耗時", elapsed());
