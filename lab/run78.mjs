// 策略實驗室 第七十八輪（12/29 會議決議）：名額①波段B 先平 1/4 變體；名額②現貨主導日多；補測：含下架幣的動態幣池重測波段A／B（不佔名額）＋按季／滾動 12 個月
// 名額①（12/28 run77 事後登記）：進場、停損、出場同波段B（4h 55 根突破＋EMA200 之上＋BTC>EMA50＋20 日漲幅前 10；停損 2 ATR；跌破 27 根低出場；1R 先平、剩下保本 +0.05R），
//   只把 1R 先平比例 1/3 改 1/4。run77 單格 +0.29R／17.3%／一年 31.6R（主版 +0.248R／17.0%／27R），風險＝單格事後挑選，所以本輪看「單調性」：
//   先平比例 0.15／0.2／0.25／0.3／1/3／0.4／0.5 一排，若 0.2～0.3 都 ≥ 主版＝高原；只有 0.25 一格好＝尖峰（不採）。另列 1/4 的鄰近 8 組（停利 0.8／1.2R、停損 1.5／2.5 ATR、出場 20／34 根、先平 0.2／0.3）。
//   判準（會前寫死，照 12/13 董事長「本金變多優先」）：對波段B 主版 ①樣本內與樣本外各 ≥30 筆且平均R 都 >0 且都 ≥ 主版同段；②全期一年R ≥ 主版 1.10 倍；③回撤 ≤ 主版 1.2 倍；④勝率 ≥ 主版 −2 個百分點；⑤先平 0.2 與 0.3 兩格也 ≥ 主版平均R（高原）；⑥成本 ×1.5 仍正；⑦動態幣池（含下架幣）上 1/4 也 ≥ 1/3。七條全過＝合格 → 下一期實作為新一組虛擬單「波段B2」並列（不刪波段B）；少一條＝不合格、結案（不做第二次微調）。
// 名額②（多方辯手 12/25 收錄）：現貨主導日多。BTC／ETH：UTC 日收漲 ≥2% 且 當日資金費率合計 ≤0.03%（＝3 次均值 ≤0.01%）且 OI（USD，日末）日變化 ≤+2%（漲勢由現貨、非槓桿追價）→ 次日開盤多；停損＝訊號日最低；出場＝第 3 根日線收盤或先觸停損；4 個參數（2%、0.03%、2%、3 日）。
//   對照＝同幣隨機日做多、同停損（該日最低）、同持有 3 日，200 次取 95 分位。鄰近 8 組：漲幅 1.5／2.5%、費率 0.015／0.06%、OI 1／3%、持有 2／4 日。分 BTC<EMA50／>EMA50 兩段報。
//   判準（會前寫死）：鐵律對波段A run51 常數（樣本內 20.8%／0.162R／20.2%、樣本外 25.6%／0.729R／16.4%；各 ≥30 筆）＋ 贏過隨機 95 分位（樣本內外都要）＋ 成本 ×1.5 仍正 ＋ 鄰近 8 組過半兩段都正。全過＝合格；沒過＝結案（<EMA50 段若單獨為正只能當組合層候選，不上線）。
// 補測（12/28 登記，不佔名額）：含下架幣的動態幣池——Binance 永續 USDT 全部歷史交易對（含已下架），每天用「前一日 30 日均成交額前 40 名」當幣池、再取 20 日漲幅前 10（解 B2 存活者偏差、B3 幣池選日）；跑波段A／B／B 1/4；另算波段A 按季正季數、滾動 12 個月正窗數（第 7 關補測）。
// 偏誤交代（審查表 B）：B1 只用已收盤 K、下一根開盤進場；B2／B3 list19 固定（註明）＋動態幣池對照；B4 分級成本（前一日 30 日均成交額）、停損以停損價或開盤較差者、名額②另扣資金費率；B6 名額① 7＋8＝15 組、名額② 1＋8＝9 組，全部列出；B7 65／35；B8 名額②隨機對照、名額①對照＝波段B 主版；B9 分狀態／按月／按季。
// 鐵律＝勝率提高、平均R ≥ 原本 90%、回撤 ≤ 原本 1.2 倍、樣本內與樣本外（≥30 筆）都合格；審查表只能更嚴。本輪不改機器人。
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, atr } from "../scripts/ta-core.mjs";

const SPLIT = 0.65, N_COINS = +(process.env.N_COINS || 60), MONTHS = +(process.env.MONTHS || 30), MOCK = !!process.env.MOCK;
const H1 = 36e5, H4 = 144e5, D1 = 864e5;
const T_START = Date.now();
const elapsed = () => ((Date.now() - T_START) / 60000).toFixed(1) + " 分";
const dk = t => Math.floor(t / D1);
const fmtD = t => new Date(t).toISOString().slice(0, 10);
const fixT = t => t > 1e14 ? Math.floor(t / 1000) : t;
const EXCLUDE = new Set("MU MUU SKHYNIX TSM SOXL SNDK SNXX QQQ SPY NVDA TSLA AAPL AMZN META GOOGL MSFT COIN MSTR HOOD XAU XAG WDC AMD INTC CRCL PAXG XAUT USDC FDUSD USDE BUSD TUSD USDP DAI".split(" "));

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
async function binanceK(sym, iv, yms, conc = 4) { const parts = new Array(yms.length).fill(null); let miss = 0; await pool(yms, async (ym, k) => { try { const csv = await fetchZipCsv(`${BV}/${sym}/${iv}/${sym}-${iv}-${ym}.zip`, `/tmp/k78-${sym}-${iv}-${ym}.zip`); if (csv) parts[k] = parseK(csv); else miss++; } catch (e) { miss++; console.log("K 失敗", sym, iv, ym, e.message); } }, conc); const k = parts.flatMap(p => p || []).sort((a, b) => a.t - b.t); const seen = new Set(); return { k: k.filter(x => { if (seen.has(x.t)) return false; seen.add(x.t); return true; }), miss }; }
// 全部歷史交易對（含下架）：S3 目錄列表
async function listAllSymbols() {
  const base = "https://s3-ap-northeast-1.amazonaws.com/data.binance.vision?delimiter=/&prefix=data/futures/um/monthly/klines/";
  const out = []; let marker = "";
  for (let page = 0; page < 20; page++) {
    const r = await fetch(base + (marker ? `&marker=${encodeURIComponent(marker)}` : "")); if (!r.ok) throw new Error("S3 HTTP " + r.status);
    const x = await r.text(); const ps = [...x.matchAll(/<Prefix>data\/futures\/um\/monthly\/klines\/([^<\/]+)\/<\/Prefix>/g)].map(m => m[1]);
    out.push(...ps); const trunc = /<IsTruncated>true<\/IsTruncated>/.test(x); const nm = x.match(/<NextMarker>([^<]+)<\/NextMarker>/);
    if (!trunc) break; marker = nm ? nm[1] : `data/futures/um/monthly/klines/${ps.at(-1)}/`;
  }
  return [...new Set(out)];
}
function prng(seed) { let s = seed * 2654435761 % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function mock(seed, n, dt) { const r = prng(seed); const out = []; let p = 100 + r() * 50; const t0 = Math.floor(Date.now() / D1) * D1 - n * dt; let drift = 0; const sg = 0.012 * Math.sqrt(dt / H1); for (let i = 0; i < n; i++) { if (i % 200 === 0) drift = (r() - 0.45) * 0.004 * Math.sqrt(dt / H1); const o = p; const c = o * (1 + (r() - 0.5) * sg + drift); const q = 3e9 / (D1 / dt) * (0.4 + r() * 1.2) * (seed % 5 + 1) / 3; out.push({ t: t0 + i * dt, o, h: Math.max(o, c) * (1 + r() * sg * 0.3), l: Math.min(o, c) * (1 - r() * sg * 0.3), c, v: q / o, q }); p = c; } return out; }
function agg(m, dt) { const out = []; let cur = null; for (const b of m) { const t = Math.floor(b.t / dt) * dt; if (!cur || cur.t !== t) { cur = { ...b, t }; out.push(cur); } else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; cur.q += b.q; } } return out; }
const TIERS = [[2000e6, 0.0014], [500e6, 0.0025], [100e6, 0.0040], [0, 0.0070]];
const yms = ymList(MONTHS);

// ===== 資料 A：list19 4h（同 run77）=====
const CL = JSON.parse(await fs.readFile("lab/data/coins.json", "utf8"));
const LIST19 = MOCK ? ["BTC", "ETH", "SOL", "XRP"].slice(0, N_COINS) : CL.list19;
const data = {};
await pool(LIST19.slice(0, N_COINS), async cn => {
  try {
    let h, miss = 0;
    if (MOCK) h = mock(cn.charCodeAt(0) * 7 + cn.length, MONTHS * 30 * 6, H4);
    else { const r = await binanceK(cn + "USDT", "4h", yms); h = r.k; miss = r.miss; }
    if (h.length < MONTHS * 30 * 6 * 0.9) { console.log("4h 太短", cn, h.length); return; }
    data[cn] = { h, d: agg(h, D1), miss };
  } catch (e) { console.log("失敗", cn, e.message); }
}, 6);
const coins = LIST19.filter(c => data[c]); console.log("list19 幣種", coins.length, elapsed());
if (!data.BTC) throw new Error("沒有 BTC");

// ===== 資料 B：全部歷史交易對（含下架）4h =====
const dataD = {}; let allSyms = [];
if (MOCK) allSyms = ["BTC", "ETH", "SOL", "XRP", "AAA", "BBB", "CCC", "DDD", "EEE", "FFF"].map(x => x + "USDT");
else { try { allSyms = (await listAllSymbols()).filter(s => s.endsWith("USDT") && !s.includes("_") && !EXCLUDE.has(s.slice(0, -4))); } catch (e) { console.log("S3 列表失敗", e.message); } }
console.log("歷史交易對", allSyms.length, elapsed());
let kFetched = 0;
await pool(allSyms, async sym => {
  const cn = sym.slice(0, -4);
  try {
    let h;
    if (MOCK) { if (data[cn]) h = data[cn].h; else { const n = Math.floor(MONTHS * 30 * 6 * (0.3 + prng(cn.charCodeAt(0))() * 0.7)); const full = mock(cn.charCodeAt(0) * 11 + 3, MONTHS * 30 * 6, H4); h = cn < "DDD" ? full.slice(0, n) : full.slice(-n); } }
    else if (data[cn]) h = data[cn].h;
    else { const r = await binanceK(sym, "4h", yms, 3); h = r.k; }
    kFetched++; if (kFetched % 50 === 0) console.log("已抓", kFetched, elapsed());
    if (h.length < 300) return; // 不到 50 天的直接略過（EMA200＋突破 55 根本來就進不了場）
    dataD[cn] = { h, d: agg(h, D1) };
  } catch (e) { console.log("失敗", sym, e.message); }
}, 10);
const coinsD = Object.keys(dataD); console.log("動態池幣種", coinsD.length, elapsed());

// ===== 共用：濾網、狀態、成本 =====
const bD = data.BTC.d, bC = bD.map(x => x.c), bE = ema(bC, 50), btcUp = new Map(); bD.forEach((b, i) => btcUp.set(dk(b.t), b.c > bE[i]));
const bA = atr(bD, 14);
const stateMap = new Map(); bD.forEach((b, i) => { if (i < 50) return; const r5 = i >= 5 ? b.c / bD[i - 5].c - 1 : 0, ap = bA[i] / b.c; let s; if (r5 <= -0.08 || ap >= 0.045) s = "恐慌"; else if (b.c > bE[i] * 1.03) s = "趨勢上"; else if (b.c < bE[i] * 0.97) s = "趨勢下"; else s = "盤整"; stateMap.set(dk(b.t), s); });
const stateAt = t => stateMap.get(dk(t) - 1) || "未知";
const belowE50 = t => { const v = btcUp.get(dk(t) - 1); return v == null ? null : !v; };
function buildCtx(D, cs, dynamicPool) {
  const dc = {}, LIQ = {}, pre = {};
  for (const cn of cs) { const m = new Map(); D[cn].d.forEach(b => m.set(dk(b.t), b.c)); dc[cn] = m; const d = D[cn].d, lm = new Map(); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i].q; if (i >= 30) s -= d[i - 30].q; if (i >= 29) lm.set(dk(d[i].t), s / 30); } LIQ[cn] = lm; const c = D[cn].h; pre[cn] = { c, a: atr(c, 14), e200: ema(c.map(x => x.c), 200) }; }
  const poolCache = new Map();
  const poolAt = day => { if (!dynamicPool) return cs; if (poolCache.has(day)) return poolCache.get(day); const sc = []; for (const cn of cs) { const v = LIQ[cn].get(day); if (v > 0) sc.push([cn, v]); } sc.sort((x, y) => y[1] - x[1]); const p = sc.slice(0, 40).map(x => x[0]); poolCache.set(day, p); return p; };
  const rkCache = new Map();
  const top = day => { if (rkCache.has(day)) return rkCache.get(day); const sc = []; for (const cn of poolAt(day)) { const a = dc[cn].get(day), b = dc[cn].get(day - 20); if (a && b) sc.push([cn, a / b - 1]); } sc.sort((x, y) => y[1] - x[1]); const s = new Set(sc.slice(0, 10).filter(x => x[1] > 0).map(x => x[0])); rkCache.set(day, s); return s; };
  const okF = (cn, t) => btcUp.get(dk(t) - 1) === true && top(dk(t) - 1).has(cn);
  const tieredCost = (cn, t) => { const v = LIQ[cn].get(dk(t) - 1); if (!(v >= 0)) return 0.0040; for (const [th, c] of TIERS) if (v >= th) return c; return 0.0070; };
  return { pre, okF, tieredCost, cs, poolAt };
}
const CTX = buildCtx(data, coins, false), CTXD = buildCtx(dataD, coinsD, true);

// ===== 波段引擎（run51／run77 同版）=====
function swing(ctx, cn, Q) {
  const { N, M, stopK, tp, f, be } = Q, P = ctx.pre[cn], c = P.c, a = P.a, out = [];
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
    const t = c[i + 1].t; if (!ctx.okF(cn, t)) continue;
    const e = c[i + 1].o, r = stopK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    pos = { e, r, st: e - r, t, real: 0, took: false, cost: ctx.tieredCost(cn, t), state: stateAt(t) };
  }
  return out;
}
function portfolio(ts0, from, to, maxOpen = 5, endT = Infinity) {
  const ts = ts0.filter(x => x.t >= from && x.t < to).sort((a, b) => a.t - b.t);
  let eq = 1, peak = 1, dd = 0, open = [], n = 0, w = 0, s = 0; const byState = {}, byWhy = {}, byMonth = {}, byReg = {};
  const settle = u => { open.sort((a, b) => a.tx - b.tx); while (open.length && open[0].tx <= u) { const o = open.shift(); eq += o.amt * o.R; peak = Math.max(peak, eq); dd = Math.max(dd, 1 - eq / peak); } };
  const acc = (m, k, R) => { const v = m[k] ||= { n: 0, w: 0, s: 0 }; v.n++; if (R > 0) v.w++; v.s += R; };
  for (const x of ts) { settle(x.t); if (open.length >= maxOpen || open.some(o => o.cn === x.cn)) continue; open.push({ ...x, amt: eq * 0.01 }); n++; if (x.R > 0) w++; s += x.R; acc(byState, x.state || "未知", x.R); acc(byWhy, x.why || "", x.R); acc(byMonth, new Date(x.t).toISOString().slice(0, 7), x.R); acc(byReg, x.reg || "", x.R); }
  settle(Infinity); const Y = Math.max(1e-9, ((to === Infinity ? endT : to) - from) / (365 * D1));
  const fin = m => { const o = {}; for (const [k, v] of Object.entries(m)) o[k] = { n: v.n, win: +(v.w / v.n * 100).toFixed(1), avgR: +(v.s / v.n).toFixed(3), sumR: +v.s.toFixed(2) }; return o; };
  return { n, win: n ? +(w / n * 100).toFixed(1) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(2), perYear: +(s / Y).toFixed(1), dd: +(dd * 100).toFixed(1), ret: +((eq - 1) * 100).toFixed(1), byState: fin(byState), byWhy: fin(byWhy), byMonth: fin(byMonth), byReg: fin(byReg) };
}
const t0 = data.BTC.h[0].t + 45 * D1, t1 = data.BTC.h.at(-1).t, cut = t0 + SPLIT * (t1 - t0);
const seg = tr => ({ IS: portfolio(tr, t0, cut), OOS: portfolio(tr, cut, Infinity, 5, t1), ALL: portfolio(tr, t0, Infinity, 5, t1) });
const okSeg = (b, x) => x.n >= 30 && x.win > b.win && x.avgR >= 0.9 * b.avgR && x.avgR > 0 && x.dd <= 1.2 * b.dd + 1e-9;
const bothPos = v => v.IS.n >= 30 && v.OOS.n >= 30 && v.IS.avgR > 0 && v.OOS.avgR > 0;
const ironPass = (base, v) => okSeg(base.IS, v.IS) && okSeg(base.OOS, v.OOS);
const costMul = (tr, k) => tr.map(x => ({ ...x, R: x.gross - k * x.costR }));
const breakEven = tr => { const g = tr.reduce((a, x) => a + x.gross, 0), c = tr.reduce((a, x) => a + x.costR, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
function monthly(p) { const ms = Object.entries(p.byMonth).sort(); if (!ms.length) return { months: 0, pos: 0, text: "無", q: "無", roll: "無" }; const pos = ms.filter(([, v]) => v.sumR > 0).length; const tot = ms.reduce((a, [, v]) => a + v.sumR, 0); const top2 = ms.map(([, v]) => v.sumR).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b, 0);
  // 按季（含 0 筆月＝0）與滾動 12 個月
  const first = ms[0][0], last = ms.at(-1)[0]; const all = []; for (let y = +first.slice(0, 4), m = +first.slice(5); `${y}-${String(m).padStart(2, "0")}` <= last;) { const k = `${y}-${String(m).padStart(2, "0")}`; all.push([k, p.byMonth[k] ? p.byMonth[k].sumR : 0]); m++; if (m > 12) { m = 1; y++; } }
  const qs = {}; for (const [k, v] of all) { const qk = `${k.slice(0, 4)}Q${Math.ceil(+k.slice(5) / 3)}`; qs[qk] = (qs[qk] || 0) + v; } const qe = Object.entries(qs); const qPos = qe.filter(([, v]) => v > 0).length;
  const rolls = []; for (let i = 11; i < all.length; i++) rolls.push(all.slice(i - 11, i + 1).reduce((a, [, v]) => a + v, 0)); const rPos = rolls.filter(v => v > 0).length;
  return { months: ms.length, pos, top2: tot > 0 ? +(top2 / tot).toFixed(2) : null, text: ms.map(([k, v]) => `${k.slice(2)} ${v.avgR > 0 ? "+" : ""}${v.avgR}(${v.n})`).join("、"), qPos, qN: qe.length, q: qe.map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v.toFixed(1)}`).join("、"), rPos, rN: rolls.length, rollMin: rolls.length ? +Math.min(...rolls).toFixed(1) : null }; }
const fmtM = m => Object.entries(m).map(([k, v]) => `${k} ${v.n} 筆／${v.win}%／${v.avgR}R／合計 ${v.sumR}R`).join("；") || "無";
const rowT = (label, r, extra = "") => `| ${label} | ${r.IS.win}%/${r.IS.avgR}/${r.IS.dd}%（${r.IS.n}）| ${r.OOS.win}%/${r.OOS.avgR}/${r.OOS.dd}%（${r.OOS.n}）| ${r.ALL.win}%/${r.ALL.avgR}/${r.ALL.dd}%/${r.ALL.n}（合計 ${r.ALL.sumR}R、一年 ${r.ALL.perYear}R）|${extra}`;
const HDR = ["| 版本 | 樣本內 勝率/平均R/回撤（筆數） | 樣本外 勝率/平均R/回撤（筆數） | 全期 勝率/平均R/回撤/筆數 | 兩段都正 | 鐵律（對基準） |", "|---|---|---|---|---|---|"];
const RUN51_A = { IS: { win: 20.8, avgR: 0.162, dd: 20.2, n: 149 }, OOS: { win: 25.6, avgR: 0.729, dd: 16.4, n: 82 }, ALL: { win: 22.5, avgR: 0.364, dd: 23.2, n: 231 } };
const A0 = { N: 55, M: 27, stopK: 2, tp: 0, f: 0, be: false }, B0 = { ...A0, tp: 1, f: 1 / 3, be: true }, B4 = { ...B0, f: 0.25 };
const cache = new Map();
const rawOf = (ctx, Q) => { const key = (ctx === CTXD ? "D" : "L") + JSON.stringify(Q); if (!cache.has(key)) cache.set(key, ctx.cs.flatMap(cn => swing(ctx, cn, Q))); return cache.get(key); };

const OUT = { created: new Date().toISOString(), coins, coinsD: coinsD.length, period: [fmtD(t0), fmtD(cut), fmtD(t1)], s1: {}, s2: {}, dyn: {} };
const L = ["# 策略實驗室 第七十八輪：波段B 先平 1/4（名額①）＋現貨主導日多（名額②）＋含下架幣動態幣池補測", "",
  `產生時間：${OUT.created}；list19 ${coins.length} 幣（固定清單、有存活者偏差）＋ 動態幣池 ${coinsD.length} 個歷史交易對（Binance 永續 USDT 全部、含已下架，每天取前一日 30 日均成交額前 40 名）；Binance 永續 4h 月檔 ${MONTHS} 個月（${fmtD(t0)}～${fmtD(t1)}，樣本內到 ${fmtD(cut)}；日線由 4h 合成）；成本分級（依前一日 30 日均成交額：≥20 億U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%）；每筆風險 1% 不複利；同幣 1 筆、全組最多 5 筆。`, "",
  "判準全部會前寫死（見 lab/run78.mjs 檔頭）。本輪不改任何機器人參數。", ""];

// ===== 名額①：波段B 先平 1/4 =====
const mainA = seg(rawOf(CTX, A0)), mainB = seg(rawOf(CTX, B0)), v4 = seg(rawOf(CTX, B4));
console.log("list19 主版", mainA.ALL.n, mainB.ALL.n, v4.ALL.n, elapsed());
L.push("## 名額①：波段B 先平 1/4", "", "### 先平比例一排（其餘同波段B；基準＝波段B 主版 1/3）", "", ...HDR, rowT("波段A（參考）", mainA, ` ${bothPos(mainA) ? "✓" : "✗"} | — |`), rowT("波段B 主版 先平 1/3（基準）", mainB, ` ${bothPos(mainB) ? "✓" : "✗"} | — |`));
const FS = [0.15, 0.2, 0.25, 0.3, 0.4, 0.5]; const fRow = {};
for (const f of FS) { const v = f === 0.25 ? v4 : seg(rawOf(CTX, { ...B0, f })); fRow[f] = v; OUT.s1[`f${f}`] = { IS: v.IS, OOS: v.OOS, ALL: v.ALL }; L.push(rowT(`先平 ${f}${f === 0.25 ? "（名額①主版）" : ""}`, v, ` ${bothPos(v) ? "✓" : "✗"} | ${ironPass(mainB, v) ? "過" : "沒過"} |`)); }
const v4c15 = seg(costMul(rawOf(CTX, B4), 1.5)), v4c20 = seg(costMul(rawOf(CTX, B4), 2));
L.push(rowT("先平 1/4 成本 ×1.5", v4c15, ` ${bothPos(v4c15) ? "✓" : "✗"} | — |`), rowT("先平 1/4 成本 ×2", v4c20, ` ${bothPos(v4c20) ? "✓" : "✗"} | — |`), "");
L.push("### 先平 1/4 的鄰近 8 組", "", ...HDR);
const nei4 = [["停利 0.8R", { tp: 0.8 }], ["停利 1.2R", { tp: 1.2 }], ["停損 1.5 ATR", { stopK: 1.5 }], ["停損 2.5 ATR", { stopK: 2.5 }], ["出場 20 根", { M: 20 }], ["出場 34 根", { M: 34 }], ["先平 0.2", { f: 0.2 }], ["先平 0.3", { f: 0.3 }]];
let n4pos = 0; for (const [lb, q] of nei4) { const v = seg(rawOf(CTX, { ...B4, ...q })); if (bothPos(v)) n4pos++; OUT.s1["nei " + lb] = { IS: v.IS, OOS: v.OOS, ALL: v.ALL }; L.push(rowT(lb, v, ` ${bothPos(v) ? "✓" : "✗"} | ${ironPass(mainB, v) ? "過" : "沒過"} |`)); }
const mo4 = monthly(v4.ALL), moB = monthly(mainB.ALL), be4 = breakEven(rawOf(CTX, B4));
L.push("", `先平 1/4 損益兩平 ${be4}；按月正月 ${mo4.pos}/${mo4.months}（主版 ${moB.pos}/${moB.months}）：${mo4.text}`, `先平 1/4 按狀態：${fmtM(v4.ALL.byState)}`, `先平 1/4 出場桶：${fmtM(v4.ALL.byWhy)}`, "");

// ===== 補測：動態幣池（含下架幣）=====
L.push("## 補測（不佔名額）：含下架幣的動態幣池重測波段A／B／B 先平 1/4", "");
let dynA = null, dynB = null, dyn4 = null;
if (coinsD.length >= 10) {
  dynA = seg(rawOf(CTXD, A0)); dynB = seg(rawOf(CTXD, B0)); dyn4 = seg(rawOf(CTXD, B4));
  const sample = CTXD.poolAt(dk(cut)); const delisted = coinsD.filter(cn => dataD[cn].h.at(-1).t < t1 - 20 * D1).length;
  L.push(`動態池：${coinsD.length} 個交易對有 ≥50 天資料，其中 ${delisted} 個在期末前 20 天以上就沒資料（已下架／停牌）；樣本內切點那天的前 40 名例：${sample.slice(0, 12).join("、")}…`, "", ...HDR,
    rowT("波段A（動態池）", dynA, ` ${bothPos(dynA) ? "✓" : "✗"} | ${ironPass(RUN51_A, dynA) ? "過" : "沒過"}（對 run51） |`), rowT("波段B 先平 1/3（動態池）", dynB, ` ${bothPos(dynB) ? "✓" : "✗"} | — |`), rowT("波段B 先平 1/4（動態池）", dyn4, ` ${bothPos(dyn4) ? "✓" : "✗"} | ${ironPass(dynB, dyn4) ? "過" : "沒過"}（對動態 B） |`));
  const dA15 = seg(costMul(rawOf(CTXD, A0), 1.5)); const moDA = monthly(dynA.ALL), moA = monthly(mainA.ALL);
  L.push(rowT("波段A（動態池）成本 ×1.5", dA15, ` ${bothPos(dA15) ? "✓" : "✗"} | — |`), "",
    `波段A 第 7 關補測——list19：正月 ${moA.pos}/${moA.months}、正季 ${moA.qPos}/${moA.qN}、滾動 12 個月正窗 ${moA.rPos}/${moA.rN}（最差窗 ${moA.rollMin}R）；按季：${moA.q}`,
    `波段A 第 7 關補測——動態池：正月 ${moDA.pos}/${moDA.months}、正季 ${moDA.qPos}/${moDA.qN}、滾動 12 個月正窗 ${moDA.rPos}/${moDA.rN}（最差窗 ${moDA.rollMin}R）；按季：${moDA.q}`,
    `波段A（動態池）按狀態：${fmtM(dynA.ALL.byState)}；出場桶：${fmtM(dynA.ALL.byWhy)}`, "");
  OUT.dyn = { A: dynA, B: dynB, B4: dyn4, A15: dA15, delisted, n: coinsD.length, moA, moDA };
} else L.push("動態池抓不到足夠交易對，本欄未跑。", "");
console.log("名額①＋補測 完成", elapsed());

// 名額① 判定
const r1 = (() => {
  const B = mainB, V = v4; const segOk = (b, x) => x.n >= 30 && x.avgR > 0 && x.avgR >= b.avgR;
  const c = {
    "①兩段各 ≥30、都正、都 ≥ 主版同段": segOk(B.IS, V.IS) && segOk(B.OOS, V.OOS),
    "②一年R ≥ 主版 1.10 倍": V.ALL.perYear >= 1.1 * B.ALL.perYear,
    "③回撤 ≤ 主版 1.2 倍": V.ALL.dd <= 1.2 * B.ALL.dd + 1e-9,
    "④勝率 ≥ 主版 −2 點": V.ALL.win >= B.ALL.win - 2,
    "⑤先平 0.2 與 0.3 也 ≥ 主版（高原）": fRow[0.2].ALL.avgR >= B.ALL.avgR && fRow[0.3].ALL.avgR >= B.ALL.avgR,
    "⑥成本 ×1.5 仍正": v4c15.ALL.avgR > 0 && v4c15.IS.avgR > 0 && v4c15.OOS.avgR > 0,
    "⑦動態池 1/4 ≥ 1/3": dyn4 && dynB ? dyn4.ALL.avgR >= dynB.ALL.avgR && dyn4.ALL.perYear >= dynB.ALL.perYear : false,
  };
  const pass = Object.values(c).every(Boolean); return { c, pass };
})();
L.push("### 名額① 判定", "", ...Object.entries(r1.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${r1.pass ? "合格——下一期實作為新一組虛擬單「波段B2（先平 1/4）」並列，不刪波段B；上線前再過審查表 A 逐關" : "不合格、結案（不做第二次微調）"}**`, "");
OUT.s1.verdict = r1; OUT.s1.main = v4; OUT.s1.base = mainB; OUT.s1.A = mainA;

// ===== 名額②：現貨主導日多（BTC／ETH 日線＋費率＋OI）=====
let FO; try { FO = JSON.parse(await fs.readFile("lab/data/fo-daily.json", "utf8")); } catch { FO = { coins: {} }; }
const frAt = (cn, d) => { const v = ((FO.coins[cn] || {}).fr || {})[d]; return v == null ? NaN : v; };
const oiAt = (cn, d) => { const v = ((FO.coins[cn] || {}).oi || {})[d]; return v == null ? NaN : v[0]; };
const C2 = ["BTC", "ETH"].filter(c => data[c]);
if (MOCK) { for (const cn of C2) { FO.coins[cn] = FO.coins[cn] || { fr: {}, oi: {} }; const r = prng(cn.length * 13); data[cn].d.forEach(b => { const d = dk(b.t); if (FO.coins[cn].fr[d] == null) FO.coins[cn].fr[d] = (r() - 0.4) * 0.06; if (FO.coins[cn].oi[d] == null) FO.coins[cn].oi[d] = [1e9 * (1 + (r() - 0.5) * 0.1), 1e9]; }); } }
function spotLong(cn, Q, randomDays = null) {
  const { up, frMax, oiMax, hold } = Q, d = data[cn].d, out = []; const liq = CTX.tieredCost;
  const missing = { fr: 0, oi: 0 };
  for (let i = 60; i < d.length - hold - 1; i++) {
    const b = d[i], day = dk(b.t);
    let sig;
    if (randomDays) sig = randomDays.has(i);
    else {
      const chg = b.c / d[i - 1].c - 1; if (!(chg >= up)) continue;
      const fr = frAt(cn, day), oiN = oiAt(cn, day), oiP = oiAt(cn, day - 1);
      if (isNaN(fr)) { missing.fr++; continue; } if (isNaN(oiN) || isNaN(oiP)) { missing.oi++; continue; }
      sig = fr <= frMax && oiN / oiP - 1 <= oiMax;
    }
    if (!sig) continue;
    const e = d[i + 1].o, st = b.l, r = e - st; if (!(r > 0) || r / e < 0.002) continue;
    let ex = null, why = "", tx = 0, j;
    for (j = i + 1; j <= i + hold; j++) { const x = d[j]; if (x.l <= st) { ex = Math.min(x.o, st); why = "停損"; tx = x.t + D1; break; } if (j === i + hold) { ex = x.c; why = `第 ${hold} 日收盤`; tx = x.t + D1; } }
    let frs = 0; for (let q = day + 1; q < dk(tx); q++) { const f = frAt(cn, q); if (!isNaN(f)) frs += f / 100; }
    const gross = (ex - e) / r - frs * e / r, costR = liq(cn, d[i + 1].t) * e / r;
    out.push({ cn, t: d[i + 1].t, tx, R: gross - costR, gross, costR, state: stateAt(d[i + 1].t), why, reg: belowE50(d[i + 1].t) ? "BTC<EMA50" : "BTC>EMA50" });
  }
  out.missing = missing; return out;
}
const Q2 = { up: 0.02, frMax: 0.03, oiMax: 0.02, hold: 3 };
const s2raw = C2.flatMap(cn => spotLong(cn, Q2)), s2 = seg(s2raw);
const missFr = C2.reduce((a, cn) => a + spotLong(cn, Q2).missing.fr, 0);
console.log("名額②", s2.ALL.n, s2.ALL.avgR, elapsed());
L.push("## 名額②：現貨主導日多（BTC／ETH）", "", `資料：BTC／ETH 日線（4h 合成）＋ fo-daily 資金費率日合計與 OI 日末（USD）；訊號日缺費率／OI 的跳過（缺 ${missFr} 天）。多單扣持倉期間費率。`, "", ...HDR,
  rowT("主版 漲 ≥2%／費率 ≤0.03%／OI ≤+2%／持 3 日", s2, ` ${bothPos(s2) ? "✓" : "✗"} | ${ironPass(RUN51_A, s2) ? "過" : "沒過"}（對波段A run51） |`));
const nei2 = [["漲 ≥1.5%", { up: 0.015 }], ["漲 ≥2.5%", { up: 0.025 }], ["費率 ≤0.015%", { frMax: 0.015 }], ["費率 ≤0.06%", { frMax: 0.06 }], ["OI ≤+1%", { oiMax: 0.01 }], ["OI ≤+3%", { oiMax: 0.03 }], ["持 2 日", { hold: 2 }], ["持 4 日", { hold: 4 }]];
let n2pos = 0; for (const [lb, q] of nei2) { const v = seg(C2.flatMap(cn => spotLong(cn, { ...Q2, ...q }))); if (bothPos(v)) n2pos++; OUT.s2["nei " + lb] = { IS: v.IS, OOS: v.OOS, ALL: v.ALL }; L.push(rowT(lb, v, ` ${bothPos(v) ? "✓" : "✗"} | ${ironPass(RUN51_A, v) ? "過" : "沒過"} |`)); }
const s2c15 = seg(costMul(s2raw, 1.5)), s2c20 = seg(costMul(s2raw, 2));
L.push(rowT("主版 成本 ×1.5", s2c15, ` ${bothPos(s2c15) ? "✓" : "✗"} | — |`), rowT("主版 成本 ×2", s2c20, ` ${bothPos(s2c20) ? "✓" : "✗"} | — |`));
// 對照：無濾網（只看漲 ≥2%）＋ 隨機日 200 次
const s2nf = seg(C2.flatMap(cn => spotLong(cn, { ...Q2, frMax: Infinity, oiMax: Infinity })));
L.push(rowT("對照：只看漲 ≥2%（不看費率／OI）", s2nf, ` ${bothPos(s2nf) ? "✓" : "✗"} | — |`));
const rawMean = (tr, from, to) => { const x = tr.filter(z => z.t >= from && z.t < to); return x.length ? x.reduce((a, z) => a + z.R, 0) / x.length : NaN; };
const segsR = { IS: [t0, cut], OOS: [cut, Infinity], ALL: [t0, Infinity] };
const rnd = prng(78); const randStats = {};
for (const [k, [a, b]] of Object.entries(segsR)) {
  const nSig = {}; for (const cn of C2) nSig[cn] = s2raw.filter(x => x.cn === cn && x.t >= a && x.t < b).length;
  const means = [];
  for (let it = 0; it < 200; it++) {
    const trs = [];
    for (const cn of C2) { const d = data[cn].d; const idx = []; for (let i = 60; i < d.length - 5; i++) if (d[i + 1].t >= a && d[i + 1].t < b) idx.push(i); const pick = new Set(); while (pick.size < Math.min(nSig[cn], idx.length)) pick.add(idx[Math.floor(rnd() * idx.length)]); trs.push(...spotLong(cn, Q2, pick)); }
    means.push(trs.length ? trs.reduce((x, y) => x + y.R, 0) / trs.length : NaN);
  }
  const ms = means.filter(x => !isNaN(x)).sort((x, y) => x - y); randStats[k] = { p50: ms.length ? +ms[Math.floor(ms.length * 0.5)].toFixed(3) : null, p95: ms.length ? +ms[Math.floor(ms.length * 0.95)].toFixed(3) : null, main: +rawMean(s2raw, a, b).toFixed(3) };
}
L.push("", `隨機日對照（同幣同筆數、同停損＝該日最低、同持有 3 日、200 次；逐筆平均R，不套組合限制）：樣本內 主版 ${randStats.IS.main}R vs 隨機中位 ${randStats.IS.p50}／95 分位 ${randStats.IS.p95}；樣本外 ${randStats.OOS.main}R vs ${randStats.OOS.p50}／${randStats.OOS.p95}；全期 ${randStats.ALL.main}R vs ${randStats.ALL.p50}／${randStats.ALL.p95}。`,
  `主版按 BTC 位置：${fmtM(s2.ALL.byReg)}`, `主版按狀態：${fmtM(s2.ALL.byState)}`, `主版出場桶：${fmtM(s2.ALL.byWhy)}`, `主版損益兩平 ${breakEven(s2raw)}；按月正月 ${monthly(s2.ALL).pos}/${monthly(s2.ALL).months}`, "");
const r2 = (() => {
  const c = {
    "①鐵律對波段A run51（兩段各 ≥30）": ironPass(RUN51_A, s2),
    "②贏過隨機 95 分位（樣本內與樣本外）": randStats.IS.p95 != null && randStats.OOS.p95 != null && randStats.IS.main > randStats.IS.p95 && randStats.OOS.main > randStats.OOS.p95,
    "③成本 ×1.5 仍正": s2c15.IS.avgR > 0 && s2c15.OOS.avgR > 0,
    "④鄰近 8 組過半兩段都正": n2pos >= 5,
  };
  return { c, pass: Object.values(c).every(Boolean), n2pos };
})();
const reg = s2.ALL.byReg["BTC<EMA50"];
L.push("### 名額② 判定", "", ...Object.entries(r2.c).map(([k, v]) => `- ${k}：${v ? "過" : "沒過"}`), "", `**結論：${r2.pass ? "合格——下一期實作為新一組虛擬單並列；上線前再過審查表 A" : (!bothPos(s2) && (s2.IS.n < 30 || s2.OOS.n < 30)) ? "判不了（樣本不足）、結案不再排" : "不合格、結案"}**；BTC<EMA50 段 ${reg ? `${reg.n} 筆／${reg.win}%／${reg.avgR}R` : "0 筆"}${reg && reg.n >= 30 && reg.avgR > 0 ? "（≥30 且 >0，只能當組合層候選、不上線）" : ""}。`, "");
OUT.s2.verdict = r2; OUT.s2.main = s2; OUT.s2.rand = randStats; OUT.s2.c15 = s2c15; OUT.s2.nf = s2nf;

// ===== 結論 =====
L.push("## 結論", "",
  `名額① 波段B 先平 1/4：${r1.pass ? "合格" : "不合格、結案"}（沒過的關：${Object.entries(r1.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。list19 全期 ${v4.ALL.avgR}R／${v4.ALL.dd}%／一年 ${v4.ALL.perYear}R vs 主版 ${mainB.ALL.avgR}R／${mainB.ALL.dd}%／${mainB.ALL.perYear}R；動態池 ${dyn4 ? `${dyn4.ALL.avgR}R vs ${dynB.ALL.avgR}R` : "未跑"}。`,
  `名額② 現貨主導日多：${r2.pass ? "合格" : "不合格／判不了、結案"}（沒過的關：${Object.entries(r2.c).filter(([, v]) => !v).map(([k]) => k).join("、") || "無"}）。全期 ${s2.ALL.n} 筆 ${s2.ALL.win}%／${s2.ALL.avgR}R／回撤 ${s2.ALL.dd}%／一年 ${s2.ALL.perYear}R。`,
  `補測 含下架幣動態池：波段A ${dynA ? `${dynA.ALL.n} 筆 ${dynA.ALL.win}%／${dynA.ALL.avgR}R／回撤 ${dynA.ALL.dd}%／一年 ${dynA.ALL.perYear}R（樣本內 ${dynA.IS.avgR}R、樣本外 ${dynA.OOS.avgR}R；對 run51 鐵律 ${ironPass(RUN51_A, dynA) ? "過" : "沒過"}）` : "未跑"}；list19 ${mainA.ALL.avgR}R／${mainA.ALL.dd}%／一年 ${mainA.ALL.perYear}R。審查表第 7 關：list19 正季 ${monthly(mainA.ALL).qPos}/${monthly(mainA.ALL).qN}、滾動 12 月正窗 ${monthly(mainA.ALL).rPos}/${monthly(mainA.ALL).rN}${dynA ? `；動態池 正季 ${OUT.dyn.moDA.qPos}/${OUT.dyn.moDA.qN}、滾動 12 月正窗 ${OUT.dyn.moDA.rPos}/${OUT.dyn.moDA.rN}` : ""}。`,
  "本輪不改任何機器人參數、不上線、不下線；合格項目下一期會議再實作。", "", "全部虛擬單、不是投資建議。");
await fs.writeFile("lab/report78.md", L.join("\n"));
await fs.writeFile("lab/results78.json", JSON.stringify(OUT, null, 1));
console.log("完成", elapsed());
