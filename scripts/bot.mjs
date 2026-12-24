// 主力策略機器人（虛擬單，24 小時在 GitHub 上跑，不需開電腦）
// 策略：4h 通道突破（55 根新高）＋ 4h EMA200 之上 ＋ BTC 日線站上 EMA50 ＋ 20 日漲幅前 10 名
// 停損 2×ATR14，收盤跌破前 27 根最低點出場；同時最多 5 張；每筆風險 1%
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { ema, sma, atr, prep, levels as srLevels, fibAt } from "./ta-core.mjs";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = { "User-Agent": "Mozilla/5.0 (radar-bot)", "Accept": "application/json" };
const H4 = 144e5, D1 = 864e5, COST = 0.0014, N = 55, M = 27, K = 2, MAXPOS = 5, RISK = 0.01, UNIV = 40, TOPK = 10, LB = 20;
const EXCLUDE = new Set("MU MUU SKHYNIX TSM SOXL SNDK SNXX QQQ SPY NVDA TSLA AAPL AMZN META GOOGL MSFT COIN MSTR HOOD XAU XAG WDC AMD INTC CRCL PAXG XAUT USDC FDUSD USDE".split(" "));
const FILE = "bot.json";

async function getJSON(url) { for (let t = 0; t < 4; t++) { try { const r = await fetch(url, { headers: UA }); if (r.status === 429) { await sleep(3000 * (t + 1)); continue; } if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); } catch (e) { if (t === 3) throw e; await sleep(1500 * (t + 1)); } } }
async function kl(base, iv, limit) {
  const j = await getJSON(`https://open-api.bingx.com/openApi/swap/v3/quote/klines?symbol=${base}-USDT&interval=${iv}&limit=${limit}`);
  if (j.code !== 0 || !Array.isArray(j.data)) throw new Error("bad data");
  return j.data.map(x => ({ t: +x.time, o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume })).sort((a, b) => a.t - b.t);
}

let st = { equity: 1, open: [], closed: [], lastBar: 0, created: Date.now() };
try { st = Object.assign(st, JSON.parse(await fs.readFile(FILE, "utf8"))); } catch {}

const bx = JSON.parse(await fs.readFile("bingx.json", "utf8"));
const univ = ["BTC", ...bx.symbols.filter(x => x.base !== "BTC" && !EXCLUDE.has(x.base) && !/NCCO|USD$|^\d/.test(x.base)).sort((a, b) => b.qv - a.qv).map(x => x.base)];
const need = new Set([...univ.slice(0, UNIV + 10), ...st.open.map(p => p.base), ...((st.b || {}).open || []).map(p => p.base), ...((st.am || {}).open || []).map(p => p.base)]);
const D = {};
for (const b of need) { try { const d = await kl(b, "1d", 260), h = await kl(b, "4h", 320); if (d.length >= 60 && h.length >= 260) D[b] = { d, h }; } catch (e) { console.log("略過", b, e.message); } await sleep(80); }
const coins = univ.filter(b => D[b]).slice(0, UNIV);
const now = Date.now();
const closedBars = c => c.filter(x => x.t + H4 <= now);

// 大盤與強勢排名（用前一天已收盤日K）
const lastDayClosed = c => c.filter(x => x.t + D1 <= now);
const bD = lastDayClosed(D.BTC.d), bE = ema(bD.map(x => x.c), 50), bI = bD.length - 1;
const btcUp = bD[bI].c > bE[bI];
// 市場狀態（第十二／十六／十七輪定義，日內 D 用）：恐慌＝BTC 5 日報酬 ≤ −8% 或 ATR14/收盤 ≥ 4.5%；趨勢上＝非恐慌且收盤 > EMA50×1.03
const bATR = atr(bD, 14), btcR5 = bI >= 5 ? bD[bI].c / bD[bI - 5].c - 1 : 0, btcAP = bATR[bI] / bD[bI].c;
const btcPanic = btcR5 <= -0.08 || btcAP >= 0.045, btcTrendUp = !btcPanic && bD[bI].c > bE[bI] * 1.03;
const mom = coins.map(b => { const d = lastDayClosed(D[b].d); return d.length > LB ? [b, d.at(-1).c / d.at(-1 - LB).c - 1] : [b, -9]; }).sort((x, y) => y[1] - x[1]);
const top = new Set(mom.slice(0, TOPK).filter(x => x[1] > 0).map(x => x[0]));

// 1) 管理持倉：逐根處理上次之後收盤的 4h K
// A 版＝原版；B 版＝漲到 1R 先平 1/3、剩下停損移到成本（10/24 起兩版並行比較）
const B = st.b = Object.assign({ equity: 1, open: [], closed: [] }, st.b || {});
// 波段A-M（11/17 第二十七輪 run27 合格、11/18 會議實作，事後假設）：規則同波段A，但進場 K（下一根開盤那根）落在「週一 00:00 UTC 起 24 小時」內不開新單；出場不變。
// 回測（分級成本，對波段A）：樣本內 23.1%→24.4%／+0.246→+0.305R／回撤 20.2→17.7%；樣本外 22.8%→25%／+0.536→+0.626R／22.4→21.4%；成本 ×1.5／×2 仍優於原本；鄰近 4 組 3 組過。
// 這是看完 run26 分桶才想到的事後假設：只新增虛擬單並列、不動波段A，用 2026-11 之後的新資料看樣本外。董事長可否決（刪掉這組即可）。
const AM = st.am = Object.assign({ equity: 1, open: [], closed: [], created: now }, st.am || {});
const monBlock = t => new Date(t).getUTCDay() === 1; // 進場時刻（UTC）是週一
function manageSwing(S, partial) {
  for (const p of [...S.open]) {
    const c = D[p.base] ? closedBars(D[p.base].h) : null; if (!c) continue;
    p.real ||= 0;
    for (let i = M; i < c.length; i++) {
      const b = c[i]; if (b.t <= p.lastBar) continue;
      let x = null, why = "";
      if (b.l <= p.stop) { x = Math.min(b.o, p.stop); why = p.took ? "保本出場" : "停損"; }
      else {
        if (partial && !p.took && b.h >= p.e + p.r) { p.took = true; p.real += 1 / 3; p.stop = Math.max(p.stop, p.e + 0.05 * p.r); }
        let lo = Infinity; for (let j = i - M; j < i; j++) lo = Math.min(lo, c[j].l); if (b.c < lo) { x = b.c; why = "跌破通道出場"; }
      }
      p.lastBar = b.t; p.last = b.c; p.hi = Math.max(p.hi || p.e, b.h);
      if (x != null) {
        const left = p.took ? 2 / 3 : 1, R = p.real + left * (x - p.e) / p.r - COST * p.e / p.r;
        S.equity += p.amt * R;
        S.closed.unshift({ ...p, x, R: +R.toFixed(3), why, tx: b.t + H4 });
        S.open = S.open.filter(q => q !== p); break;
      }
    }
    if (S.open.includes(p)) { const live = D[p.base].h.at(-1).c; p.cur = live; p.curR = +((p.real || 0) + (p.took ? 2 / 3 : 1) * (live - p.e) / p.r).toFixed(2); }
  }
}
manageSwing(st, false); manageSwing(B, true); manageSwing(AM, false);

// 2) 新訊號：最近收盤的 4h K（以及上次執行後漏掉的）
const watch = [];
for (const b of coins) {
  const all = D[b].h, c = closedBars(all), a = atr(c, 14), e2 = ema(c.map(x => x.c), 200), i = c.length - 1;
  let hi = -Infinity; for (let j = i - N + 1; j <= i; j++) hi = Math.max(hi, c[j].h); // 含最新一根，作為「下一個突破價」
  let hiPrev = -Infinity; for (let j = i - N; j < i; j++) hiPrev = Math.max(hiPrev, c[j].h);
  const cur = all.at(-1).c, okTrend = c[i].c > e2[i], okTop = top.has(b);
  watch.push({ base: b, cur, brk: hi, dist: +((hi / cur - 1) * 100).toFixed(2), ema200: c[i].c > e2[i], top: okTop, mom: +(((mom.find(x => x[0] === b) || [0, 0])[1]) * 100).toFixed(1), stopIf: +(hi - K * a[i]).toPrecision(6) });
  if (!(c[i].t > st.lastBar)) continue;
  const sig = c[i].c > hiPrev && okTrend;
  if (!sig || !btcUp || !okTop) continue;
  const nxt = all.find(x => x.t === c[i].t + H4); const e = nxt ? nxt.o : c[i].c, r = K * a[i];
  for (const S of [st, B, AM]) {
    if (S.open.length >= MAXPOS || S.open.some(p => p.base === b)) continue;
    if (S === AM && monBlock(c[i].t + H4)) { console.log("波段A-M 略過（週一 UTC 不開新單）", b); continue; }
    S.open.push({ base: b, t: c[i].t + H4, e, r, stop: e - r, amt: S.equity * RISK, lastBar: c[i].t, cur, curR: +((cur - e) / r).toFixed(2), real: 0, took: false, mom: +(((mom.find(x => x[0] === b) || [0, 0])[1]) * 100).toFixed(1) });
  }
}
st.lastBar = Math.max(st.lastBar, closedBars(D.BTC.h).at(-1).t);

// ===== 日內策略：15 分K 突破過去 48 小時高點（192 根），同樣的 BTC＋強勢濾網，只做多 =====
// 進場品質：突破 K 量 >1.5 倍均量、收在上方 40%（10/24 第四輪回測加入）；近 30 天日均成交額 ≥ 1 億 U（10/29 第五輪加入）
// 停損 = 進場 − 6×ATR14(15m)；每幣每天最多 1 筆；只在 UTC 20:00（台灣 04:00）前進場；UTC 24:00（台灣 08:00）強制平倉
const M15 = 9e5, IN = 192, IK = 6, LIQ_MIN = 100e6;
// 第五輪回測合格（10/29）：近 30 天 Binance 合約日均成交額 ≥ 1 億 U 才做日內（Binance 沒上這個合約＝不做）
// 回測：勝率 43.7%→46.2%、平均 +0.059R→+0.080R、最大回撤 23.4%→17.2%（樣本內外都合格）
// 資料來自 data.binance.vision 公開日K檔，每天每幣只抓一次並存在 bot.json 的 liq
const LQ = st.liq = (st.liq && st.liq.day === Math.floor(now / D1)) ? st.liq : { day: Math.floor(now / D1), v: {} };
async function liqOf(b) {
  if (b in LQ.v) return LQ.v[b];
  const sym = b + "USDT"; let sum = 0, n = 0, miss404 = 0, err = 0;
  for (let k = 1; k <= 30; k++) {
    const ds = new Date((LQ.day - k) * D1).toISOString().slice(0, 10);
    try {
      const r = await fetch(`https://data.binance.vision/data/futures/um/daily/klines/${sym}/1d/${sym}-1d-${ds}.zip`);
      if (r.status === 404) { miss404++; continue; } if (!r.ok) { err++; continue; }
      const f = `/tmp/liq-${sym}.zip`; await fs.writeFile(f, Buffer.from(await r.arrayBuffer()));
      for (const line of execFileSync("unzip", ["-p", f]).toString().split("\n")) { const x = line.split(","); if (x.length < 6 || isNaN(+x[0])) continue; sum += +x[4] * +x[5]; n++; }
    } catch (e) { err++; }
  }
  if (err > 5) return null; // 網路有問題：這次先不進場，也不記下來
  const v = n >= 20 ? sum / n : 0; LQ.v[b] = Math.round(v); return v;
}
// 第八輪回測合格（10/31）：新增「日內B」＝同樣規則但成交額門檻拉到 ≥5 億 U，獨立一組並列比較，不動原日內組
// 回測（分級成本）：勝率 44.7%→48.0%（樣本外 46.1%→51.2%）、平均 +0.029R→+0.088R（樣本外 +0.176→+0.314）、回撤 19.3%→13%（樣本外 10.2%→2%）
const LIQ_MIN2 = 500e6;
// 第十二、十三輪回測合格（11/03）：新增「日內 C」＝日內B＋重大總經事件（FOMC 決議、CPI、非農）公布前 4 小時～後 4 小時不開新單（已持倉不受影響）
// 回測（分級成本，與日內B 比）：勝率 48.4%→48.8%（樣本外 51.4%→54.3%）、平均 +0.104R→+0.113R（樣本外 +0.365→+0.401）、回撤 12.1%→11.0%；窗口 ±20% 四個變體全部合格
// 事件日曆（美東時間；來源 bls.gov 發布時程、federalreserve.gov FOMC 日曆；2027 FOMC 為暫定）
const EVENTS_ET = [
  ["2026-11-06","08:30"],["2026-11-10","08:30"],["2026-12-04","08:30"],["2026-12-09","14:00"],["2026-12-10","08:30"],
  ["2027-01-08","08:30"],["2027-01-13","08:30"],["2027-01-27","14:00"],["2027-02-05","08:30"],["2027-02-11","08:30"],["2027-03-05","08:30"],["2027-03-10","08:30"],["2027-03-17","14:00"],
  ["2027-04-02","08:30"],["2027-04-13","08:30"],["2027-04-28","14:00"],["2027-05-07","08:30"],["2027-05-12","08:30"],["2027-06-04","08:30"],["2027-06-09","14:00"],["2027-06-10","08:30"],
  ["2027-07-02","08:30"],["2027-07-14","08:30"],["2027-07-28","14:00"],["2027-08-06","08:30"],["2027-08-11","08:30"],["2027-09-03","08:30"],["2027-09-14","08:30"],["2027-09-15","14:00"],
  ["2027-10-08","08:30"],["2027-10-14","08:30"],["2027-10-27","14:00"],["2027-11-05","08:30"],["2027-11-10","08:30"],["2027-12-03","08:30"],["2027-12-08","14:00"],["2027-12-10","08:30"],
];
const nthSunday = (y, mo, n) => { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); };
const etToUtc = (ds, hm) => { const [y, mo, d] = ds.split("-").map(Number), [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const dstS = nthSunday(y, 2, 2) + 2 * 36e5, dstE = nthSunday(y, 10, 1) + 2 * 36e5; return local + ((local >= dstS && local < dstE) ? 4 : 5) * 36e5; };
const EV_T = EVENTS_ET.map(([d, t]) => etToUtc(d, t));
const EV_WIN = 4 * 36e5, evBlock = t => EV_T.some(e => t >= e - EV_WIN && t < e + EV_WIN);
const I = st.intra = Object.assign({ equity: 1, open: [], closed: [], lastBar: 0, done: {} }, st.intra || {});
const I2 = st.intra2 = Object.assign({ equity: 1, open: [], closed: [], lastBar: 0, done: {}, created: now }, st.intra2 || {});
const I3 = st.intra3 = Object.assign({ equity: 1, open: [], closed: [], lastBar: 0, done: {}, created: now }, st.intra3 || {});
// 日內 D（11/08 第十七輪審查通過）：同日內（成交額 ≥1 億U），但前一天 BTC 收盤「趨勢上」（高於日線 EMA50 達 3%、非恐慌）不開新單
const I4 = st.intra4 = Object.assign({ equity: 1, open: [], closed: [], lastBar: 0, done: {}, created: now }, st.intra4 || {});
const trendBlk = () => btcTrendUp;
// 11/11 第二十輪審查表補測：日內（≥1 億U）成本 ×1.5 後樣本內外平均R 都轉負（+0.035→+0.001／+0.020→−0.009）＝邊太薄，依審查表「視同淘汰」停止新開單；紀錄與模擬器分頁保留，日內B／C／D 不受影響。董事長可否決（把 paused 改回 false 即恢復）。
I.paused = true; I.pausedAt = I.pausedAt || now; I.pausedWhy = "11/11 審查表：成本 ×1.5 轉負（邊太薄），停止新開單、保留紀錄";
const IGROUPS = [[I, LIQ_MIN, null, "日內", true], [I2, LIQ_MIN2, null, "日內B"], [I3, LIQ_MIN2, evBlock, "日內C"], [I4, LIQ_MIN, trendBlk, "日內D"]];
for (const [S] of IGROUPS) if (!S.lastBar) S.lastBar = Math.floor(now / M15) * M15 - 2 * M15; // 第一次執行不回補舊訊號
const iNeed = new Set([...top, ...I.open.map(p => p.base), ...I2.open.map(p => p.base), ...I3.open.map(p => p.base), ...I4.open.map(p => p.base)]);
for (const b of iNeed) {
  let c; try { c = (await kl(b, "15m", 400)).filter(x => x.t + M15 <= now); } catch (e) { continue; } await sleep(80);
  if (c.length < IN + 20) continue; const a = atr(c, 14), v20 = sma(c.map(x => x.v), 20);
  for (const [S, lmin, blk, nm, paused] of IGROUPS) for (let i = IN; i < c.length; i++) {
    const bar = c[i], day = Math.floor(bar.t / D1), dayEnd = (day + 1) * D1;
    const p = S.open.find(q => q.base === b);
    if (p) {
      if (bar.t <= p.lastBar) continue;
      let x = null, why = "";
      if (bar.l <= p.stop) { x = Math.min(bar.o, p.stop); why = "停損"; }
      else if (bar.t + M15 >= p.dayEnd) { x = bar.c; why = "收盤平倉（08:00）"; }
      p.lastBar = bar.t; p.cur = bar.c; p.curR = +((bar.c - p.e) / p.r).toFixed(2);
      if (x != null) { const R = (x - p.e) / p.r - COST * p.e / p.r; S.equity += p.amt * R; S.closed.unshift({ ...p, x, R: +R.toFixed(3), why, tx: bar.t + M15 }); S.open = S.open.filter(q => q !== p); }
      continue;
    }
    if (bar.t <= S.lastBar) continue;
    if (paused) continue; // 停止新開單（既有持倉照常管理）
    if (bar.t >= day * D1 + 20 * 36e5 || S.done[b] === day || !btcUp || !top.has(b) || S.open.length >= MAXPOS) continue;
    let hi = -Infinity; for (let j = i - IN; j < i; j++) hi = Math.max(hi, c[j].h);
    if (!(bar.c > hi)) continue;
    S.done[b] = day; // 每天只看當天第一次突破（跟回測一致）
    // 第四輪回測合格的品質濾網：突破那根量 > 前 20 根平均 1.5 倍，且收在 K 棒上方 40% 以內
    const rng = bar.h - bar.l; if (!(bar.v > 1.5 * v20[i]) || !(rng > 0 && (bar.c - bar.l) / rng >= 0.6)) continue;
    if (blk && blk(bar.t + M15)) { console.log(`${nm}略過（${S === I4 ? "BTC 趨勢上不開單" : "重大事件前後 4 小時"}）`, b); continue; }
    const lv = await liqOf(b); if (!(lv >= lmin)) { console.log(`${nm}略過（成交額不足）`, b, lv); continue; }
    const e = i + 1 < c.length ? c[i + 1].o : bar.c, r = IK * a[i]; if (!(r > 0) || r / e < 0.002) continue;
    S.open.push({ base: b, t: bar.t + M15, e, r, stop: e - r, amt: S.equity * RISK, lastBar: bar.t, dayEnd, cur: bar.c, curR: 0 });
  }
}
for (const [S] of IGROUPS) {
  S.lastBar = Math.floor(now / M15) * M15 - M15; // 已檢查到最近收盤的那根
  for (const k of Object.keys(S.done)) if (S.done[k] < Math.floor(now / D1) - 1) delete S.done[k];
  S.closed = S.closed.slice(0, 300);
  const c2 = S.closed, w = c2.filter(x => x.R > 0).length; S.stats = { n: c2.length, win: c2.length ? Math.round(w / c2.length * 100) : 0, sumR: +c2.reduce((s, x) => s + x.R, 0).toFixed(2), ret: +((S.equity - 1) * 100).toFixed(1) };
}
st.closed = st.closed.slice(0, 300);
const cl = st.closed, wins = cl.filter(x => x.R > 0).length;
st.stats = { n: cl.length, win: cl.length ? Math.round(wins / cl.length * 100) : 0, avgR: cl.length ? +(cl.reduce((s, x) => s + x.R, 0) / cl.length).toFixed(2) : 0, sumR: +cl.reduce((s, x) => s + x.R, 0).toFixed(2), ret: +((st.equity - 1) * 100).toFixed(1) };
B.closed = B.closed.slice(0, 300);
{ const c2 = B.closed, w = c2.filter(x => x.R > 0).length; B.stats = { n: c2.length, win: c2.length ? Math.round(w / c2.length * 100) : 0, sumR: +c2.reduce((s, x) => s + x.R, 0).toFixed(2), ret: +((B.equity - 1) * 100).toFixed(1) }; }
AM.closed = AM.closed.slice(0, 300);
{ const c2 = AM.closed, w = c2.filter(x => x.R > 0).length; AM.stats = { n: c2.length, win: c2.length ? Math.round(w / c2.length * 100) : 0, avgR: c2.length ? +(c2.reduce((s, x) => s + x.R, 0) / c2.length).toFixed(2) : 0, sumR: +c2.reduce((s, x) => s + x.R, 0).toFixed(2), ret: +((AM.equity - 1) * 100).toFixed(1) }; }
// 5) 綜合決策員的手動模擬單（intel.json 的 manualVirtual）：只做多、限價進場、獨立紀錄，不影響 A/B/日內
try {
  const MN = st.manual = Object.assign({ equity: 1, open: [], closed: [], waiting: {}, done: {} }, st.manual || {});
  let mv = []; try { mv = JSON.parse(await fs.readFile("intel.json", "utf8")).manualVirtual || []; } catch (e) {}
  const EXPIRE = 48 * 36e5, MAXHOLD = 72 * 36e5, MAXMAN = 3;
  const valid = o => o && o.id && o.base && o.side === "long" && o.entry > 0 && o.stop > 0 && o.target > 0 && o.stop < o.entry && o.entry < o.target && !MN.done[o.id];
  const orders = mv.filter(valid);
  for (const o of orders) if (!MN.waiting[o.id] && !MN.open.find(q => q.id === o.id)) MN.waiting[o.id] = { ...o, t0: now };
  for (const id of Object.keys(MN.waiting)) {
    const w = MN.waiting[id];
    if (!orders.find(o => o.id === id)) { delete MN.waiting[id]; continue; }
    if (now - w.t0 > EXPIRE) { MN.done[id] = 1; delete MN.waiting[id]; MN.closed.unshift({ id, base: w.base, side: "做多", e: w.entry, x: null, R: 0, why: "未成交過期", reason: w.reason || "", t: w.t0, tx: now, amt: 0 }); continue; }
    if (MN.open.length >= MAXMAN) continue;
    let c; try { c = (await kl(w.base, "15m", 400)).filter(x => x.t + M15 <= now); } catch (e) { continue; } await sleep(80);
    const hit = c.find(x => x.t + M15 > w.t0 && x.l <= w.entry);
    if (!hit) continue;
    const e = Math.min(hit.o, w.entry), r = w.entry - w.stop;
    MN.open.push({ id, base: w.base, e, r, stop: w.stop, target: w.target, reason: w.reason || "", t: hit.t + M15, lastBar: hit.t, amt: MN.equity * RISK, cur: hit.c, curR: 0 });
    delete MN.waiting[id];
  }
  for (const p of [...MN.open]) {
    let c; try { c = (await kl(p.base, "15m", 400)).filter(x => x.t + M15 <= now); } catch (e) { continue; } await sleep(80);
    for (const b of c) {
      if (b.t <= p.lastBar) continue;
      let x = null, why = "";
      if (b.l <= p.stop) { x = Math.min(b.o, p.stop); why = "停損"; }
      else if (b.h >= p.target) { x = Math.max(b.o, p.target); why = "停利"; }
      else if (b.t - p.t >= MAXHOLD) { x = b.c; why = "超時平倉"; }
      p.lastBar = b.t; p.cur = b.c; p.curR = +((b.c - p.e) / p.r).toFixed(2);
      if (x != null) {
        const R = (x - p.e) / p.r - COST * p.e / p.r;
        MN.equity += p.amt * R;
        MN.closed.unshift({ id: p.id, base: p.base, side: "做多", e: p.e, x, R: +R.toFixed(3), why, reason: p.reason, t: p.t, tx: b.t + M15, amt: p.amt });
        MN.done[p.id] = 1; MN.open = MN.open.filter(q => q !== p); break;
      }
    }
  }
  MN.closed = MN.closed.slice(0, 300);
  { const c2 = MN.closed.filter(x => x.R !== undefined && x.amt), w = c2.filter(x => x.R > 0).length; MN.stats = { n: c2.length, win: c2.length ? Math.round(w / c2.length * 100) : 0, sumR: +c2.reduce((q, x) => q + x.R, 0).toFixed(2), ret: +((MN.equity - 1) * 100).toFixed(1) }; }
} catch (e) { console.log("手動模擬單略過（錯誤）", e.message); }

// ===== 6) 盤前資料快照（給劇本員用，10/31 新增）：BTC、ETH、SOL＋強勢前 3 名的關鍵價位，全部來自交易所 K 線，不靠猜 =====
const H1 = 36e5, PX = v => (v == null || !isFinite(v)) ? null : +(+v).toPrecision(6);
const LV = { updated: new Date().toISOString(), coins: {} };
const lvSyms = [...new Set(["BTC", "ETH", "SOL", ...[...top].slice(0, 3)])];
const LVprev = (st.levels && st.levels.coins) || {}, LVprevAt = st.levels && Date.parse(st.levels.updated) || 0;
for (const b of lvSyms) for (let att = 0; att < 2 && !LV.coins[b]; att++) {
  // 11/12：交易所偶爾回傳失敗，造成某幣整份快照消失（11/11 紐約盤因此 ETH 沒下單）→ 重試一次；仍失敗就沿用上一份（2 小時內）並標記 stale
  if (att) await sleep(1500);
  try {
    const h1 = (await kl(b, "1h", 400)).filter(x => x.t + H1 <= now); await sleep(80);
    const h4 = D[b] ? closedBars(D[b].h) : (await kl(b, "4h", 320)).filter(x => x.t + H4 <= now);
    const d1 = D[b] ? D[b].d : await kl(b, "1d", 60);
    if (h1.length < 220 || h4.length < 220) continue;
    const P1 = prep(h1, H1), P4 = prep(h4, H4), i1 = h1.length - 1, i4 = h4.length - 1, last = (await kl(b, "15m", 2)).at(-1)?.c ?? h1[i1].c;
    const day0 = Math.floor(now / D1) * D1, yd = d1.filter(x => x.t === day0 - D1)[0];
    const rng = (from, to) => { const xs = h1.filter(x => x.t >= from && x.t < to); return xs.length ? { hi: PX(Math.max(...xs.map(x => x.h))), lo: PX(Math.min(...xs.map(x => x.l))) } : null; };
    // 時段（UTC）：亞洲 00–07、倫敦 07–13、紐約 13–21
    const ses = d => ({ asia: rng(d, d + 7 * H1), london: rng(d + 7 * H1, d + 13 * H1), ny: rng(d + 13 * H1, d + 21 * H1) });
    const sr = (P, i) => srLevels(P, i).map(x => ({ p: PX(x.price), n: x.touches })).filter(x => Math.abs(x.p / last - 1) < 0.15);
    const fu = fibAt(P4, i4, 1), fd = fibAt(P4, i4, -1), fib = f => ({ hi: PX(f.hi), lo: PX(f.lo), r382: PX(f.lvl(0.382)), r5: PX(f.lvl(0.5)), r618: PX(f.lvl(0.618)), r786: PX(f.lvl(0.786)) });
    LV.coins[b] = {
      last: PX(last), pdh: PX(yd?.h), pdl: PX(yd?.l), pdc: PX(yd?.c),
      h24: PX(Math.max(...h1.slice(-24).map(x => x.h))), l24: PX(Math.min(...h1.slice(-24).map(x => x.l))),
      ema1h: { e20: PX(P1.e20[i1]), e50: PX(P1.e50[i1]), e200: PX(P1.e200[i1]) },
      ema4h: { e20: PX(P4.e20[i4]), e50: PX(P4.e50[i4]), e200: PX(P4.e200[i4]) },
      atr1h: PX(P1.atr[i1]), atr4h: PX(P4.atr[i4]), rsi1h: +(P1.rsi[i1] || 0).toFixed(1), rsi4h: +(P4.rsi[i4] || 0).toFixed(1),
      sr1h: sr(P1, i1).slice(-12), sr4h: sr(P4, i4).slice(-12),
      fibUp4h: fib(fu), fibDown4h: fib(fd),
      sesToday: ses(day0), sesYday: ses(day0 - D1),
    };
  } catch (e) { console.log("快照略過", b, "第", att + 1, "次", e.message); }
}
for (const b of lvSyms) if (!LV.coins[b] && LVprev[b] && now - (LVprev[b].staleSince || LVprevAt) < 2 * H1) LV.coins[b] = { ...LVprev[b], stale: true, staleSince: LVprev[b].staleSince || LVprevAt };
st.levels = LV;

// ===== 8) 戰情室資料（11/1 新增）：BTC 近 72 根 1h K、成交額前 20 大的幣掃描（劇本型態候選＋跟 BTC 的連動）=====
// 這裡只是「候選清單」給人看，不會自動下單；型態定義與 intel.json 的 patterns 一致
try {
  const corr = (a, b) => { const n = Math.min(a.length, b.length); if (n < 30) return null; a = a.slice(-n); b = b.slice(-n); const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { const da = a[i] - ma, db = b[i] - mb; sab += da * db; sa += da * da; sb += db * db; } return sa && sb ? sab / Math.sqrt(sa * sb) : null; };
  const H1c = {};
  const get1h = async b => { if (H1c[b]) return H1c[b]; const c = (await kl(b, "1h", 400)).filter(x => x.t + H1 <= now); await sleep(80); H1c[b] = c; return c; };
  const btc1 = await get1h("BTC"), btcRet = new Map(); for (let i = 1; i < btc1.length; i++) btcRet.set(btc1[i].t, btc1[i].c / btc1[i - 1].c - 1);
  const btcChg24 = btc1.length > 24 ? btc1.at(-1).c / btc1.at(-25).c - 1 : 0;
  LV.btcSpark = btc1.slice(-72).map(x => [x.t, PX(x.o), PX(x.h), PX(x.l), PX(x.c)]);
  LV.btcChg24 = +(btcChg24 * 100).toFixed(2);
  // 週劇本用：BTC 週線（週一 00:00 UTC 起算）、日線、最近的攻擊K（實體 ≥0.7×ATR14 且收在 K 線最高或最低 1/4）
  const bdAll = D.BTC.d.filter(x => x.t + D1 <= now), wk = [];
  for (const b of bdAll) { const ws = b.t - ((Math.floor(b.t / D1) + 3) % 7) * D1; const last = wk[wk.length - 1]; if (!last || last.t !== ws) wk.push({ t: ws, o: b.o, h: b.h, l: b.l, c: b.c }); else { last.h = Math.max(last.h, b.h); last.l = Math.min(last.l, b.l); last.c = b.c; } }
  const wa = atr(wk, 14), da = atr(bdAll, 14);
  LV.btcWeekly = wk.slice(-12).map(x => [x.t, PX(x.o), PX(x.h), PX(x.l), PX(x.c)]);
  LV.btcWeekAtr = PX(wa.at(-1)); LV.btcDayAtr = PX(da.at(-1));
  LV.btcDaily = bdAll.slice(-30).map(x => [x.t, PX(x.o), PX(x.h), PX(x.l), PX(x.c)]);
  const attack = (c, a, tf, from) => { const out = []; for (let i = Math.max(15, from); i < c.length; i++) { const b = c[i], rng = b.h - b.l, body = Math.abs(b.c - b.o); if (!(a[i] > 0) || rng <= 0 || body < 0.7 * a[i]) continue; const up = b.c > b.o && (b.c - b.l) / rng >= 0.75, dn = b.c < b.o && (b.h - b.c) / rng >= 0.75; if (up || dn) out.push({ tf, t: b.t, dir: up ? "up" : "down", o: PX(b.o), h: PX(b.h), l: PX(b.l), c: PX(b.c), mid: PX((b.o + b.c) / 2), bodyAtr: +(body / a[i]).toFixed(2) }); } return out; };
  const b4 = closedBars(D.BTC.h), a4 = atr(b4, 14);
  LV.btcAttack = [...attack(bdAll, da, "1d", bdAll.length - 30), ...attack(b4, a4, "4h", b4.length - 84)].sort((x, y) => y.t - x.t).slice(0, 12);
  const scanSyms = [...new Set([...coins.slice(0, 20), ...top])].filter(b => b !== "BTC");
  const out = [];
  for (const b of scanSyms) {
    try {
      const h1 = await get1h(b); const h4 = D[b] ? closedBars(D[b].h) : null; const d1 = D[b] ? D[b].d : null;
      if (!h4 || h1.length < 220 || h4.length < 220) continue;
      const P1 = prep(h1, H1), P4 = prep(h4, H4), i1 = h1.length - 1, i4 = h4.length - 1, last = h1[i1].c, a1 = P1.atr[i1];
      const day0 = Math.floor(now / D1) * D1, yd = d1.find(x => x.t === day0 - D1);
      const t4 = last > P4.e50[i4] && P4.e50[i4] > P4.e200[i4] ? 1 : last < P4.e50[i4] && P4.e50[i4] < P4.e200[i4] ? -1 : 0;
      const t1 = P1.e20[i1] > P1.e50[i1] ? 1 : -1;
      const prev = h1.slice(-27, -3), h24 = Math.max(...prev.map(x => x.h)), l24 = Math.min(...prev.map(x => x.l));
      const S = [], near = (L, k) => L != null && Math.abs(last - L) <= k * a1;
      const add = (pattern, side, level, label) => S.push({ pattern, side, level: PX(level), dist: +((level / last - 1) * 100).toFixed(2), label });
      if (yd) { if (near(yd.h, 0.5)) add("P1", last >= yd.h ? "long" : "short", yd.h, last >= yd.h ? "站上前日高後回踩" : "頂到前日高"); if (near(yd.l, 0.5)) add("P1", last >= yd.l ? "long" : "short", yd.l, last >= yd.l ? "回踩前日低支撐" : "跌破前日低後反抽"); }
      const r3 = h1.slice(-3);
      if (r3.some(x => x.l < l24) && last > l24) add("P2", "long", l24, "掃掉近 24h 低點後收回");
      if (r3.some(x => x.h > h24) && last < h24) add("P2", "short", h24, "掃掉近 24h 高點後收回");
      if (yd && t4 > 0 && last < yd.h && near(yd.h, 0.4)) add("P3", "long", yd.h, "多頭排列、貼近前日高，可等突破");
      if (yd && t4 < 0 && last > yd.l && near(yd.l, 0.4)) add("P3", "short", yd.l, "空頭排列、貼近前日低，可等跌破");
      const sr = srLevels(P4, i4).filter(x => x.touches >= 2).sort((x, y) => Math.abs(x.price - last) - Math.abs(y.price - last))[0];
      if (sr && near(sr.price, 0.5)) add("P4", last >= sr.price ? "long" : "short", sr.price, `4h ${last >= sr.price ? "支撐" : "壓力"}（碰 ${sr.touches} 次）`);
      if (t4 !== 0) { const f = fibAt(P4, i4, t4), lo = Math.min(f.lvl(0.5), f.lvl(0.618)), hi = Math.max(f.lvl(0.5), f.lvl(0.618)); if (last >= lo && last <= hi) add("P5", t4 > 0 ? "long" : "short", f.lvl(0.618), "回到 4h 波段 0.5～0.618"); }
      if (t1 > 0 && t4 >= 0 && (near(P1.e20[i1], 0.3) || near(P1.e50[i1], 0.3)) && last > P1.e50[i1]) add("P6", "long", P1.e20[i1], "1h 多頭回踩均線");
      if (t1 < 0 && t4 <= 0 && (near(P1.e20[i1], 0.3) || near(P1.e50[i1], 0.3)) && last < P1.e50[i1]) add("P6", "short", P1.e20[i1], "1h 空頭反彈到均線");
      if (t4 === 0 && near(h24, 0.3)) add("P7", "short", h24, "區間上緣");
      if (t4 === 0 && near(l24, 0.3)) add("P7", "long", l24, "區間下緣");
      const ret = []; const bret = []; for (let i = Math.max(1, h1.length - 168); i < h1.length; i++) { const br = btcRet.get(h1[i].t); if (br == null) continue; ret.push(h1[i].c / h1[i - 1].c - 1); bret.push(br); }
      const c7 = corr(ret, bret), chg24 = h1.length > 24 ? last / h1.at(-25).c - 1 : 0;
      const w = watch.find(x => x.base === b);
      out.push({ base: b, last: PX(last), chg24: +(chg24 * 100).toFixed(2), rel24: +((chg24 - btcChg24) * 100).toFixed(2), corr7: c7 == null ? null : +c7.toFixed(2), t4, t1, top: top.has(b), ema200: w ? w.ema200 : null, brkDist: w ? w.dist : null, setups: S });
    } catch (e) { console.log("掃描略過", b, e.message); }
  }
  st.scan = { updated: new Date().toISOString(), btcChg24: LV.btcChg24, coins: out };
} catch (e) { console.log("戰情室資料略過（錯誤）", e.message); }

// ===== 7) 劇本單（下單員依劇本員的劇本下的虛擬單，可做多做空，10/31 新增）=====
// 來源：intel.json 的 scenarioVirtual。每筆固定風險本金 1%；槓桿不設上限，但若「爆倉價在停損之前」就拒單。
// 成交規則（保守）：limit＝回調掛單、stop＝突破追單；成交那根 K 若也碰到停損，算停損。停損與停利同一根都碰到，算停損。
try {
  const SC = st.scen = Object.assign({ equity: 1, open: [], closed: [], waiting: {}, done: {} }, st.scen || {});
  let sv = []; try { sv = JSON.parse(await fs.readFile("intel.json", "utf8")).scenarioVirtual || []; } catch (e) {}
  const MAXOPEN = 20, MAXWAIT = 30, MMR = 0.005; // 11/1 使用者決定取消劇本單的筆數門檻，只留系統負荷上限
  const okSide = o => o.side === "long" ? (o.stop < o.entry && o.entry < o.target) : o.side === "short" ? (o.target < o.entry && o.entry < o.stop) : false;
  const valid = o => o && o.id && o.base && o.entry > 0 && o.stop > 0 && o.target > 0 && okSide(o) && !SC.done[o.id];
  const orders = sv.filter(valid);
  const tierCost = v => v == null ? 0.004 : v >= 2000e6 ? 0.0014 : v >= 500e6 ? 0.0025 : v >= 100e6 ? 0.004 : 0.007;
  // 時光機（11/11 董事長同意）：掛單一出現就用「這個幣最近約 10 天的 15 分K」做區塊重抽（一次抽 16 根＝4 小時，保留波動群聚），
  // 模擬 2000 條未來路徑，估計：有效時間內成交機率、成交後先到停利／先到停損／到期平倉的機率、每張單的期望R（未成交算 0）。
  // 判定規則跟實盤虛擬單一樣保守：成交那根若碰到停損算停損；同一根停損停利都碰到算停損。事件保護不模擬。
  // 只是機率估計，不改變下單；之後用實際結果比對「預估準不準」（stats.tm）。
  const timeMachine = (o, bars, cost, elapsed) => {
    const B = bars.filter(x => x.o > 0 && x.c > 0); if (B.length < 200) return null;
    const rel = []; for (let i = 1; i < B.length; i++) { const pc = B[i - 1].c; rel.push([B[i].h / pc, B[i].l / pc, B[i].c / pc, B[i].o / pc]); }
    const N = 2000, BL = 16, L = o.side === "long", lim = (o.type || "limit") === "limit", r = Math.abs(o.entry - o.stop);
    const fillN = Math.max(1, Math.round((Math.min(72, o.expireH || 8) * H1 - elapsed) / M15)), holdN = Math.round(Math.min(168, o.maxHoldH || 48) * H1 / M15);
    let seed = 0; for (const ch of String(o.id)) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let fill = 0, tgt = 0, stp = 0, tim = 0, sumR = 0;
    for (let k = 0; k < N; k++) {
      let px = B[B.length - 1].c, j = 0, left = 0, filled = false, e = 0, done = false;
      const next = () => { if (left <= 0) { j = Math.floor(rnd() * (rel.length - BL)); left = BL; } const q = rel[j++]; left--; const pc = px; px = pc * q[2]; return { o: pc * q[3], h: pc * q[0], l: pc * q[1], c: px }; };
      for (let i = 0; i < fillN && !filled; i++) {
        const b = next();
        if (lim ? (L ? b.l <= o.entry : b.h >= o.entry) : (L ? b.h >= o.entry : b.l <= o.entry)) {
          filled = true; e = lim ? (L ? Math.min(b.o, o.entry) : Math.max(b.o, o.entry)) : (L ? Math.max(b.o, o.entry) : Math.min(b.o, o.entry));
          if (L ? (e <= o.stop || b.l <= o.stop) : (e >= o.stop || b.h >= o.stop)) { const x = (L ? e <= o.stop : e >= o.stop) ? e : o.stop; stp++; sumR += (L ? 1 : -1) * (x - e) / r - cost * e / r; done = true; }
        }
      }
      if (!filled) continue; fill++; if (done) continue;
      for (let i = 0; i < holdN; i++) {
        const b = next();
        if (L ? b.l <= o.stop : b.h >= o.stop) { const x = L ? Math.min(b.o, o.stop) : Math.max(b.o, o.stop); stp++; sumR += (L ? 1 : -1) * (x - e) / r - cost * e / r; done = true; break; }
        if (L ? b.h >= o.target : b.l <= o.target) { const x = L ? Math.max(b.o, o.target) : Math.min(b.o, o.target); tgt++; sumR += (L ? 1 : -1) * (x - e) / r - cost * e / r; done = true; break; }
      }
      if (!done) { tim++; sumR += (L ? 1 : -1) * (px - e) / r - cost * e / r; }
    }
    const pc = v => Math.round(v / N * 100);
    return { at: now, paths: N, days: +(B.length * 15 / 1440).toFixed(1), pFill: pc(fill), pTarget: pc(tgt), pStop: pc(stp), pTime: pc(tim), evR: +(sumR / N).toFixed(2), evRFilled: fill ? +(sumR / fill).toFixed(2) : null };
  };
  for (const o of orders) if (!SC.waiting[o.id] && !SC.open.find(q => q.id === o.id) && Object.keys(SC.waiting).length < MAXWAIT) SC.waiting[o.id] = { ...o, t0: now };
  const close = (p, x, why, tx) => {
    const dir = p.side === "long" ? 1 : -1, left = p.left ?? 1, Rraw = (p.real || 0) + left * dir * (x - p.e) / p.r - p.cost * p.e / p.r, mul = p.riskMul || 1, R = Rraw * mul; // R 一律換算成「本金 1% 風險」單位：兩段掛的半段 +1R 記成 +0.5R
    SC.equity += p.amt * Rraw; SC.done[p.id] = 1; SC.open = SC.open.filter(q => q !== p);
    SC.closed.unshift({ id: p.id, base: p.base, side: p.side, type: p.type, session: p.session, scenario: p.scenario, pattern: p.pattern, e: p.e, stop: p.stop, target: p.target, x, R: +R.toFixed(3), why, reason: p.reason, lev: p.lev, levNeeded: p.levNeeded, t: p.t, tx, amt: p.amt, tm: p.tm || null, riskMul: mul, Rraw: +Rraw.toFixed(3), group: p.group || null });
  };
  for (const id of Object.keys(SC.waiting)) {
    const w = SC.waiting[id];
    if (!orders.find(o => o.id === id)) { delete SC.waiting[id]; continue; }
    const exp = Math.min(72, w.expireH || 8) * H1;
    if (now - w.t0 > exp) { SC.done[id] = 1; delete SC.waiting[id]; SC.closed.unshift({ id, base: w.base, side: w.side, session: w.session, scenario: w.scenario, e: w.entry, x: null, R: 0, why: "未成交過期", reason: w.reason || "", t: w.t0, tx: now, amt: 0, stop: w.stop, target: w.target, type: w.type || "limit", pattern: w.pattern || "P0", tm: w.tm || null, riskMul: Math.min(1, Math.max(0.1, +w.risk || 1)), group: w.group || null }); continue; }
    if (!w.tm) { try { const tmBars = await kl(w.base, "15m", 1000); await sleep(80); w.tm = timeMachine(w, tmBars.filter(x => x.t + M15 <= now), tierCost(await liqOf(w.base)), now - w.t0) || { err: "資料不足" }; } catch (e) { w.tm = { err: "抓不到K線" }; } }
    if (SC.open.length >= MAXOPEN) continue;
    let c; try { c = (await kl(w.base, "15m", 400)).filter(x => x.t + M15 <= now); } catch (e) { continue; } await sleep(80);
    const lim = (w.type || "limit") === "limit", L = w.side === "long";
    const hit = c.find(x => x.t + M15 > w.t0 && (lim ? (L ? x.l <= w.entry : x.h >= w.entry) : (L ? x.h >= w.entry : x.l <= w.entry)));
    if (!hit) continue;
    const e = lim ? (L ? Math.min(hit.o, w.entry) : Math.max(hit.o, w.entry)) : (L ? Math.max(hit.o, w.entry) : Math.min(hit.o, w.entry));
    // 部位大小以「計畫進場價到停損」計算（跟真實下單一樣）；R 也用計畫距離算，成交價比較好或比較差都會反映在 R 上
    const r = Math.abs(w.entry - w.stop), dist = Math.abs(e - w.stop); delete SC.waiting[id];
    const levNeeded = +(RISK * e / r).toFixed(2); // 用全部本金當保證金時需要的槓桿
    if (w.lev && !(L ? e <= w.stop : e >= w.stop) && (1 / w.lev - MMR) <= dist / e) { SC.done[id] = 1; SC.closed.unshift({ id, base: w.base, side: w.side, session: w.session, e, x: null, R: 0, why: `槓桿 ${w.lev} 倍太高：停損前會先爆倉，拒單`, reason: w.reason || "", t: hit.t, tx: now, amt: 0 }); continue; }
    const lv = await liqOf(w.base);
    const p = { id, base: w.base, side: w.side, type: w.type || "limit", session: w.session || "", scenario: w.scenario || "", pattern: w.pattern || "P0", e, r, plannedE: w.entry, stop: w.stop, target: w.target, reason: w.reason || "", lev: w.lev || null, levNeeded, cost: tierCost(lv), t: hit.t + M15, lastBar: hit.t, riskMul: Math.min(1, Math.max(0.1, +w.risk || 1)), group: w.group || null, amt: SC.equity * RISK * Math.min(1, Math.max(0.1, +w.risk || 1)), maxHold: Math.min(168, w.maxHoldH || 48) * H1, cur: hit.c, curR: 0, protectAt: w.protectAt ? Date.parse(w.protectAt) || null : null, left: 1, real: 0, tm: w.tm || null };
    SC.open.push(p);
    // 跳空越過停損：成交後停損立刻觸發，以成交價出場（只賠成本）；成交當根又碰到停損：算停損
    if (L ? e <= p.stop : e >= p.stop) close(p, e, "跳空越過停損，成交即出場", hit.t + M15);
    else if (L ? hit.l <= p.stop : hit.h >= p.stop) close(p, p.stop, "停損（成交當根）", hit.t + M15);
  }
  for (const p of [...SC.open]) {
    let c; try { c = (await kl(p.base, "15m", 400)).filter(x => x.t + M15 <= now); } catch (e) { continue; } await sleep(80);
    const L = p.side === "long";
    for (const b of c) {
      if (b.t <= p.lastBar) continue;
      p.lastBar = b.t; p.cur = b.c; p.curR = +(((p.real || 0) + (p.left ?? 1) * (L ? 1 : -1) * (b.c - p.e) / p.r) * (p.riskMul || 1)).toFixed(2);
      if (L ? b.l <= p.stop : b.h >= p.stop) { close(p, L ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop), p.protected === "be" || p.protected === "half" ? "保本出場（事件保護後）" : "停損", b.t + M15); break; }
      if (L ? b.h >= p.target : b.l <= p.target) { close(p, L ? Math.max(b.o, p.target) : Math.min(b.o, p.target), "停利", b.t + M15); break; }
      if (b.t + M15 - p.t >= p.maxHold) { close(p, b.c, "超時平倉", b.t + M15); break; }
      // 事件保護（11/10 董事長要求，取代「數據前強制平倉」）：到 protectAt（通常是重大數據前 30 分鐘）那根 K 收盤時——
      //   浮盈 ≥0.5R：先平一半鎖住獲利，剩下一半停損移到保本（+0.05R），讓它抱過數據；
      //   浮盈 0～0.5R：不減碼，停損移到保本；
      //   虧損中：直接平倉，不帶著虧損單賭數據。
      // 不用「反向開一張對沖單」：在同一個商品上等量對沖＝把淨部位歸零，效果跟平倉一樣，卻要多付一次手續費和資金費率。
      if (p.protectAt && !p.protected && b.t + M15 >= p.protectAt) {
        const R0 = (L ? 1 : -1) * (b.c - p.e) / p.r;
        if (R0 >= 0.5) { p.real = 0.5 * R0; /* 成本在最後平倉時一次扣（整筆一個來回） */ p.left = 0.5; p.stop = p.e + (L ? 1 : -1) * 0.05 * p.r; p.protected = "half"; }
        else if (R0 > 0) { p.stop = p.e + (L ? 1 : -1) * 0.05 * p.r; p.protected = "be"; }
        else { p.protected = "cut"; close(p, b.c, "事件前保護：虧損中先平倉", b.t + M15); break; }
      }
    }
  }
  SC.closed = SC.closed.slice(0, 500);
  // 兩段掛（同一個 group 的兩段）在統計裡合併成「一張劇本單」，R 相加（已換算成 1% 風險單位），避免筆數灌水
  const mergeG = xs => { const m = new Map(), out = []; for (const x of xs) { if (!x.group) { out.push(x); continue; } const g = m.get(x.group); if (!g) { const y = { ...x, legs: 1 }; m.set(x.group, y); out.push(y); } else { g.R = +(g.R + x.R).toFixed(3); g.legs++; g.tx = Math.max(g.tx, x.tx); g.why = g.why + "／" + x.why; } } return out; };
  const real = mergeG(SC.closed.filter(x => x.amt)), agg = xs => { const w = xs.filter(x => x.R > 0).length; return { n: xs.length, win: xs.length ? Math.round(w / xs.length * 100) : 0, sumR: +xs.reduce((q, x) => q + x.R, 0).toFixed(2), avgR: xs.length ? +(xs.reduce((q, x) => q + x.R, 0) / xs.length).toFixed(2) : 0 }; };
  SC.stats = { ...agg(real), ret: +((SC.equity - 1) * 100).toFixed(1), bySession: Object.fromEntries(["tokyo", "london", "ny"].map(k => [k, agg(real.filter(x => x.session === k))])), bySide: { long: agg(real.filter(x => x.side === "long")), short: agg(real.filter(x => x.side === "short")) }, byType: { limit: agg(real.filter(x => (x.type || "limit") === "limit")), stop: agg(real.filter(x => x.type === "stop")) }, expired: SC.closed.filter(x => !x.amt).length };
  // 時光機準不準：拿有預估的單，比「預估平均」跟「實際比例」
  { const T = SC.closed.filter(x => x.tm && x.tm.pFill != null && !/拒單/.test(x.why || "")), F = T.filter(x => x.amt), avg = (a, f) => a.length ? +(a.reduce((q, x) => q + f(x), 0) / a.length).toFixed(2) : null;
    SC.stats.tm = { n: T.length, filledN: F.length, predFill: avg(T, x => x.tm.pFill), realFill: T.length ? Math.round(F.length / T.length * 100) : null,
      predTarget: avg(F, x => x.tm.evRFilled == null ? 0 : x.tm.pTarget / Math.max(1, x.tm.pFill) * 100), realTarget: F.length ? Math.round(F.filter(x => x.why === "停利").length / F.length * 100) : null,
      predStop: avg(F, x => x.tm.pStop / Math.max(1, x.tm.pFill) * 100), realStop: F.length ? Math.round(F.filter(x => /停損/.test(x.why || "")).length / F.length * 100) : null,
      predEvR: avg(T, x => x.tm.evR), realAvgR: avg(T, x => +x.R || 0) }; }
  // 按型態＋方向統計；early＝較舊的一半、late＝較新的一半（用來驗證：只有前後兩半都賺的型態才算真的有效）
  const keys = [...new Set(real.map(x => (x.pattern || "P0") + "|" + x.side))];
  SC.stats.byPattern = Object.fromEntries(keys.map(k => { const [pt, sd] = k.split("|"); const xs = real.filter(x => (x.pattern || "P0") === pt && x.side === sd).sort((a, b) => a.tx - b.tx), h = Math.floor(xs.length / 2); return [k, { pattern: pt, side: sd, ...agg(xs), early: agg(xs.slice(0, h)), late: agg(xs.slice(h)) }]; }));
} catch (e) { console.log("劇本單略過（錯誤）", e.message); }
// ===== 7.5) 事件括號單（第三十九輪 run39 合格、11/29 上線；bot.json 的 evb）=====
// 規則（C24，會前寫死）：BTC、ETH 各自；FOMC 決議／CPI／非農公布前一根 15 分K 收盤 P0、ATR14（15 分K）；
//   公布那根起 8 根（2 小時）內，先碰到 P0＋1×ATR 做多、先碰到 P0−1×ATR 做空（停止價或該根開盤較差者成交）；同一根兩邊都碰到＝放棄；
//   停損＝另一邊（1R＝2×ATR）；出場＝先到 +2R，或成交後 16 根（4 小時）收盤平倉；每場事件每個幣最多 1 筆；同時最多 2 張；每筆風險 1%。
// 回測（run39，30 個月、分級成本 0.14%）：BTC＋ETH 合計 101 筆、勝率 63.4%、平均 +0.696R、回撤 7.5%（樣本內 66.2%／+0.766R、樣本外 36 筆 58.3%／+0.569R）；
//   鄰近 8 組 8/8 合格、成本 ×2 仍 +0.491R、停損滑價 0.3% 仍 +0.565R、28 個月中 21 個月為正、隨機方向對照 −0.573R。
//   BTC 單獨 51 筆 +0.619R、ETH 單獨 50 筆 +0.775R（各自樣本外 18 筆＝判不了，合計版過關）。停損不能內縮（×0.75 樣本外轉負）。
try {
  const EB = st.evb = Object.assign({ equity: 1, open: [], closed: [], done: {}, created: now }, st.evb || {});
  const EBS = ["BTC", "ETH"], EBK = 1, EBR = 2, EBH = 16, EBW = 8, EBMAX = 2, EBCOST = 0.0014;
  const plan = [], cache = {};
  const k15 = async b => { if (cache[b]) return cache[b]; const c = (await kl(b, "15m", 400)).filter(x => x.t + M15 <= now); await sleep(80); cache[b] = c; return c; };
  // 管理持倉
  for (const p of [...EB.open]) {
    let c; try { c = await k15(p.base); } catch (e) { continue; }
    const d = p.dir;
    for (const b of c) {
      if (b.t <= p.lastBar) continue;
      p.lastBar = b.t; p.cur = b.c; p.curR = +(d * (b.c - p.e) / p.r).toFixed(2);
      let x = null, why = "";
      if (d > 0 ? b.l <= p.stop : b.h >= p.stop) { x = d > 0 ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop); why = "停損（括號另一邊）"; }
      else if (d > 0 ? b.h >= p.target : b.l <= p.target) { x = p.target; why = "停利（+2R）"; }
      else if (b.t + M15 >= p.endT) { x = b.c; why = "4 小時到期平倉"; }
      if (x != null) { const R = d * (x - p.e) / p.r - EBCOST * p.e / p.r; EB.equity += p.amt * R; EB.closed.unshift({ ...p, x, R: +R.toFixed(3), why, tx: b.t + M15 }); EB.open = EB.open.filter(q => q !== p); break; }
    }
  }
  // 新事件：最近 2 天到未來 1 天的事件
  for (const T of EV_T) {
    if (T < now - 2 * D1 || T > now + D1) continue;
    if (T < EB.created) continue; // 上線前的事件不回補
    for (const b of EBS) {
      const id = `${b}|${T}`; if (EB.done[id] || EB.open.some(p => p.id === id)) continue;
      let c; try { c = await k15(b); } catch (e) { continue; }
      if (c.length < 40) continue;
      const a = atr(c, 14);
      if (T > now || !c.find(x => x.t === T)) { // 公布前（或公布那根還沒收盤）：先算目前的括號給人看
        const i0 = c.length - 1, P0 = c[i0].c, w = EBK * a[i0];
        if (T - now < 36 * 36e5 && w > 0) plan.push({ sym: b, T, P0, up: +(P0 + w).toPrecision(7), dn: +(P0 - w).toPrecision(7), atr: +w.toPrecision(6), building: true });
        continue;
      }
      const i1 = c.findIndex(x => x.t === T); if (i1 < 20) { EB.done[id] = 1; continue; }
      const P0 = c[i1 - 1].c, w = EBK * a[i1 - 1]; if (!(w > 0)) { EB.done[id] = 1; continue; }
      const up = P0 + w, dn = P0 - w; let hit = null, scanned = 0;
      for (let j = i1; j < Math.min(c.length, i1 + EBW); j++) { const x = c[j]; scanned++; const u = x.h >= up, dd = x.l <= dn; if (u && dd) { hit = "both"; break; } if (u) { hit = { dir: 1, j, e: Math.max(x.o, up) }; break; } if (dd) { hit = { dir: -1, j, e: Math.min(x.o, dn) }; break; } }
      if (hit === "both") { EB.done[id] = 1; EB.closed.unshift({ id, base: b, side: "both", e: P0, x: null, R: 0, why: "同一根兩邊都碰到，放棄", t: T, tx: now, amt: 0, up, dn }); continue; }
      if (!hit) { if (scanned >= EBW) { EB.done[id] = 1; EB.closed.unshift({ id, base: b, side: "none", e: P0, x: null, R: 0, why: "2 小時內沒碰到括號，不進場", t: T, tx: now, amt: 0, up, dn }); } else plan.push({ sym: b, T, P0, up: +up.toPrecision(7), dn: +dn.toPrecision(7), atr: +w.toPrecision(6), armed: true, scanned }); continue; }
      if (EB.open.length >= EBMAX) { EB.done[id] = 1; continue; }
      const dir = hit.dir, e = hit.e, stop = dir > 0 ? dn : up, r = Math.abs(e - stop); if (!(r > 0)) { EB.done[id] = 1; continue; }
      const eb = c[hit.j];
      const p = { id, base: b, dir, side: dir > 0 ? "long" : "short", e, r, stop, target: e + dir * EBR * r, P0, up, dn, evT: T, t: eb.t + M15, lastBar: eb.t, endT: eb.t + EBH * M15, amt: EB.equity * RISK, cur: eb.c, curR: +(dir * (eb.c - e) / r).toFixed(2) };
      EB.done[id] = 1; EB.open.push(p);
      // 成交當根就碰到另一邊＝停損（保守）
      if (dir > 0 ? eb.l <= stop : eb.h >= stop) { const R = dir * (stop - e) / r - EBCOST * e / r; EB.equity += p.amt * R; EB.closed.unshift({ ...p, x: stop, R: +R.toFixed(3), why: "停損（成交當根碰到另一邊）", tx: eb.t + M15 }); EB.open = EB.open.filter(q => q !== p); }
      else if (dir > 0 ? eb.h >= p.target : eb.l <= p.target) { const R = dir * (p.target - e) / r - EBCOST * e / r; EB.equity += p.amt * R; EB.closed.unshift({ ...p, x: p.target, R: +R.toFixed(3), why: "停利（+2R，成交當根）", tx: eb.t + M15 }); EB.open = EB.open.filter(q => q !== p); }
    }
  }
  for (const k of Object.keys(EB.done)) if (+k.split("|")[1] < now - 7 * D1) delete EB.done[k];
  EB.plan = plan.sort((a, b) => a.T - b.T); EB.closed = EB.closed.slice(0, 300);
  const ag = xs => { const w = xs.filter(x => x.R > 0).length; return { n: xs.length, win: xs.length ? Math.round(w / xs.length * 100) : 0, sumR: +xs.reduce((q, x) => q + x.R, 0).toFixed(2), avgR: xs.length ? +(xs.reduce((q, x) => q + x.R, 0) / xs.length).toFixed(3) : 0 }; };
  const real = EB.closed.filter(x => x.amt);
  EB.stats = { ...ag(real), ret: +((EB.equity - 1) * 100).toFixed(1), skipped: EB.closed.length - real.length, bySym: Object.fromEntries(EBS.map(k => [k, ag(real.filter(x => x.base === k))])), bySide: { long: ag(real.filter(x => x.side === "long")), short: ag(real.filter(x => x.side === "short")) } };
} catch (e) { console.log("事件括號單略過（錯誤）", e.message); }
// ===== 8) 斐波下單員（11/01 使用者影片招數：黃金、那指；實驗性虛擬單）=====
// 每天東京（台灣 08:00）、倫敦（台灣 15:00/16:00）、紐約（台灣 21:30/22:30）開盤：
//   區間＝開盤前 2 小時（8 根 15 分K）的高低點；開盤後 4 小時內第一次跌破低點→在「低點 − 0.5×區間」掛多單，
//   停損「低點 − 1.0×區間」，目標回到低點（0 線）；突破高點則對稱做空。每個開盤每個商品最多 1 筆，最多持有 4 小時。
// 第九輪回測（lab/report9.md）：扣成本後沒有任何一組參數穩定賺錢，所以這裡只是「實驗觀察」，不併入主策略；成本 0.10%。
try {
  const FB = st.fib = Object.assign({ equity: 1, closed: [], done: {}, created: Date.now() }, st.fib || {});
  const SYMS = [["NCCOGOLD2USD", "黃金"], ["NCSINASDAQ1002USD", "那指"]], FCOST = 0.001, PRE = 2 * 36e5, WIN = 4 * 36e5;
  const dayOf = t => Math.floor(t / D1);
  const nthSun = (y, m, k) => { const f = new Date(Date.UTC(y, m, 1)); return dayOf(f.getTime()) + ((7 - f.getUTCDay()) % 7) + 7 * (k - 1); };
  const lastSun = (y, m) => { const f = new Date(Date.UTC(y, m + 1, 1)); const d = dayOf(f.getTime()) - 1; return d - new Date(d * D1).getUTCDay(); };
  const opens = day => { const y = new Date(day * D1).getUTCFullYear(), us = day >= nthSun(y, 2, 2) && day < nthSun(y, 10, 1), uk = day >= lastSun(y, 2) && day < lastSun(y, 9);
    return [["tokyo", "東京", day * D1], ["london", "倫敦", day * D1 + (uk ? 7 : 8) * 36e5], ["ny", "紐約", day * D1 + (us ? 13.5 : 14.5) * 36e5]]; };
  const live = [], plan = [];
  // 11/11：累積 30 筆、平均 −0.69R（第十一輪回測也扣成本不賺），依 10/31 規則停止新開單；紀錄保留、模擬器分頁照舊。董事長可否決（paused 改回 false 即恢復）。
  FB.paused = true; FB.pausedAt = FB.pausedAt || now; FB.pausedWhy = "11/11 滿 30 筆平均 −0.69R，依 10/31 規則停止新開單、保留紀錄";
  for (const [sym, name] of (FB.paused ? [] : SYMS)) {
    let c; try { c = (await kl(sym, "15m", 300)).filter(x => x.t + M15 <= now); } catch (e) { console.log("斐波下單員略過", sym, e.message); continue; } await sleep(80);
    if (c.length < 40) continue; const a = atr(c, 14), cur = c.at(-1).c;
    const first = t => { let lo = 0, hi = c.length; while (lo < hi) { const m = (lo + hi) >> 1; if (c[m].t < t) lo = m + 1; else hi = m; } return lo; };
    const today = dayOf(now);
    for (const day of [today - 1, today, today + 1]) for (const [sk, sn, T] of opens(day)) {
      const id = `${sym}|${sk}|${day}`; if (FB.done[id]) continue;
      if (T < FB.created - PRE) continue; // 上線前的開盤不回補
      { const wd = new Date(T).getUTCDay(); if (wd === 0 || wd === 6) continue; } // 週末黃金、那指休市（BingX 照常報價但沒量），不做
      if (T - PRE > now) continue;
      const i0 = first(T - PRE), i1 = first(T);
      if (T > now || i1 >= c.length) { // 盤前：先算出目前的區間，給使用者看預計掛單價
        if (T - now < 3 * 36e5 && i1 - i0 >= 2) { let H = -Infinity, L = Infinity; for (let j = i0; j < c.length; j++) { H = Math.max(H, c[j].h); L = Math.min(L, c[j].l); } const R = H - L; plan.push({ sym: name, session: sn, T, H, L, longE: L - 0.5 * R, longS: L - R, shortE: H + 0.5 * R, shortS: H + R, building: true }); }
        continue;
      }
      if (i1 - i0 < 6) { FB.done[id] = 1; continue; }
      let H = -Infinity, L = Infinity; for (let j = i0; j < i1; j++) { H = Math.max(H, c[j].h); L = Math.min(L, c[j].l); }
      const R = H - L; if (!(R >= a[i1 - 1]) || !(R > 0)) { FB.done[id] = 1; continue; }
      const i2 = first(T + WIN), ended = T + WIN <= now;
      let res = null;
      for (let k = i1; k < Math.min(i2, c.length) && !res; k++) {
        const b = c[k]; let dir = 0; if (b.l < L && !(b.h > H)) dir = 1; else if (b.h > H && !(b.l < L)) dir = -1; if (!dir) continue;
        const base = dir > 0 ? L : H, E = base - dir * 0.5 * R, S = base - dir * 1.0 * R, Tg = base;
        let ent = null, m = k;
        for (; m < Math.min(i2, c.length); m++) { const x = c[m]; if (dir > 0 ? x.l <= E : x.h >= E) { if (m > k && (dir > 0 ? x.o <= S : x.o >= S)) break; ent = { m, e: m > k ? (dir > 0 ? Math.min(x.o, E) : Math.max(x.o, E)) : E, sb: dir > 0 ? x.l <= S : x.h >= S }; break; } }
        if (!ent) { res = (ended || m < Math.min(i2, c.length)) ? { done: true, why: "破區間但沒碰到進場價" } : { waiting: true, dir, E, S, Tg }; break; }
        const e = ent.e, r = Math.abs(e - S), endT = c[ent.m].t + WIN; let x = null, why = "", q = ent.m, worst = e;
        const adv = y => { worst = dir > 0 ? Math.min(worst, y.l) : Math.max(worst, y.h); };
        if (ent.sb) { x = S; why = "停損（成交當根）"; adv(c[ent.m]); }
        else for (; q < c.length; q++) { const y = c[q]; if (y.t >= endT) break; adv(y);
          if (dir > 0 ? y.l <= S : y.h >= S) { x = q === ent.m ? S : (dir > 0 ? Math.min(y.o, S) : Math.max(y.o, S)); why = "停損"; break; }
          if (q === ent.m) continue;
          if (dir > 0 ? y.h >= Tg : y.l <= Tg) { x = Tg; why = "停利（回到 0 線）"; break; } }
        if (x == null && endT <= now) { const z = c[Math.min(c.length - 1, first(endT) - 1)]; x = z.c; why = "4 小時到期平倉"; }
        const tr = { id, sym: name, session: sn, side: dir > 0 ? "long" : "short", H, L, e, stop: S, target: Tg, t: c[ent.m].t };
        // 500 倍對照（使用者 11/02 要看）：起始保證金 0.2%，維持保證金約 0.1% → 反向約 0.1% 就爆倉；手續費按名目收，來回 0.1%＝保證金的 50%
        const LEV = 500, LIQ = 1 / LEV - 0.001, stopPct = r / e, maePct = Math.abs(worst - e) / e;
        const lev = xx => maePct >= LIQ ? { liq: true, pct: -100 } : xx == null ? null : { liq: false, pct: Math.max(-100, +(LEV * (dir * (xx - e) / e - FCOST) * 100).toFixed(0)) };
        tr.stopPct = +(stopPct * 100).toFixed(3); tr.liqBeforeStop = stopPct >= LIQ;
        if (x == null) res = { open: { ...tr, cur, curR: +(dir * (cur - e) / r).toFixed(2), lev500: lev(null) } };
        else { const Rm = dir * (x - e) / r - FCOST * e / r; res = { done: true, trade: { ...tr, x, why, R: +Rm.toFixed(3), tx: now, lev500: lev(x) } }; }
      }
      if (!res) { if (ended) res = { done: true, why: "沒破區間" }; else res = { waiting: true, both: true }; }
      if (res.done) { FB.done[id] = 1; if (res.trade) { FB.equity += FB.equity * RISK * res.trade.R; FB.closed.unshift(res.trade); } }
      else if (res.open) live.push(res.open);
      else plan.push({ sym: name, session: sn, T, H, L, longE: L - 0.5 * R, longS: L - R, shortE: H + 0.5 * R, shortS: H + R, armed: res.both ? null : (res.dir > 0 ? "long" : "short"), until: T + WIN });
    }
  }
  for (const k of Object.keys(FB.done)) if (+k.split("|")[2] < dayOf(now) - 3) delete FB.done[k];
  FB.closed = FB.closed.slice(0, 300); FB.open = live; FB.plan = plan.sort((a, b) => a.T - b.T);
  const ag = xs => { const w = xs.filter(x => x.R > 0).length; return { n: xs.length, win: xs.length ? Math.round(w / xs.length * 100) : 0, sumR: +xs.reduce((q, x) => q + x.R, 0).toFixed(2), avgR: xs.length ? +(xs.reduce((q, x) => q + x.R, 0) / xs.length).toFixed(3) : 0 }; };
  const l5 = FB.closed.filter(x => x.lev500); FB.stats500 = { n: l5.length, liq: l5.filter(x => x.lev500.liq).length, sumPct: l5.reduce((q, x) => q + x.lev500.pct, 0) };
  FB.stats = { ...ag(FB.closed), ret: +((FB.equity - 1) * 100).toFixed(1), bySession: Object.fromEntries(["東京", "倫敦", "紐約"].map(k => [k, ag(FB.closed.filter(x => x.session === k))])), bySym: Object.fromEntries(["黃金", "那指"].map(k => [k, ag(FB.closed.filter(x => x.sym === k))])) };
} catch (e) { console.log("斐波下單員略過（錯誤）", e.message); }
// ===== 9) 黃金・那指資料（11/02 群星新分頁用）：現價、時段高低、前日高低、ATR、與 BTC 連動，全部來自 BingX K 線 =====
try {
  const GN = {}, H1g = 36e5, P6 = v => (v == null || !isFinite(v)) ? null : +(+v).toPrecision(6);
  const btc1 = (await kl("BTC", "1h", 200)).filter(x => x.t + H1g <= now); await sleep(80);
  const bret = new Map(); for (let i = 1; i < btc1.length; i++) bret.set(btc1[i].t, btc1[i].c / btc1[i - 1].c - 1);
  const corrOf = (a, b) => { const n = a.length; if (n < 30) return null; const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n; let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa > 0 && sb > 0 ? sab / Math.sqrt(sa * sb) : null; };
  for (const [sym, name] of [["NCCOGOLD2USD", "gold"], ["NCSINASDAQ1002USD", "nasdaq"]]) {
    try {
      const m15 = await kl(sym, "15m", 400); await sleep(80); const h1 = await kl(sym, "1h", 300); await sleep(80); const d1 = await kl(sym, "1d", 60); await sleep(80);
      const last = m15.at(-1).c, lastT = m15.at(-1).t, open = now - lastT < 45 * 6e4 && ![0, 6].includes(new Date(now).getUTCDay());
      const ref = h1.find(x => x.t >= now - 864e5) || h1[0], chg24 = (last / ref.o - 1) * 100;
      const dC = d1.filter(x => x.t + D1 <= now), pd = dC.filter(x => ![0, 6].includes(new Date(x.t).getUTCDay())).at(-1); // 前日＝上一個交易日（跳過週末）
      const hc = h1.filter(x => x.t + H1g <= now), a1 = atr(hc, 14), ad = atr(dC, 14);
      const ses = (day, h0, h1x) => { const xs = m15.filter(x => x.t >= day * D1 + h0 * 36e5 && x.t < day * D1 + h1x * 36e5); return xs.length ? { hi: P6(Math.max(...xs.map(x => x.h))), lo: P6(Math.min(...xs.map(x => x.l))) } : null; };
      const td = Math.floor(now / D1);
      let yd = td - 1; while ([0, 6].includes(new Date(yd * D1).getUTCDay())) yd--;
      const sess = d => ({ asia: ses(d, 0, 7), london: ses(d, 7, 13), ny: ses(d, 13, 21) });
      const ra = [], rb = []; for (let i = Math.max(1, hc.length - 168); i < hc.length; i++) { const br = bret.get(hc[i].t); if (br == null) continue; ra.push(hc[i].c / hc[i - 1].c - 1); rb.push(br); }
      const c7 = corrOf(ra, rb);
      const cl = hc.map(x => x.c), e20 = ema(cl, 20), e50 = ema(cl, 50), e200 = ema(cl, 200), i = hc.length - 1;
      GN[name] = { sym, last: P6(last), lastT, open, chg24: +chg24.toFixed(2), pdh: pd ? P6(pd.h) : null, pdl: pd ? P6(pd.l) : null, pdc: pd ? P6(pd.c) : null,
        atr1h: P6(a1[i]), atr1d: P6(ad.at(-1)), corr7: c7 == null ? null : +c7.toFixed(2), ema1h: { e20: P6(e20[i]), e50: P6(e50[i]), e200: P6(e200[i]) },
        sesToday: sess(td), sesYday: sess(yd), spark: hc.slice(-72).map(x => [x.t, P6(x.o), P6(x.h), P6(x.l), P6(x.c)]) };
    } catch (e) { console.log("黃金那指略過", sym, e.message); }
  }
  // 黃金波段觀察組（第十輪：4h 55 根突破＋EMA200 順勢、可做空，停損 2ATR，收盤反向跌破 27 根出場）
  // 2 年回測 16 組參數全部賺錢，但樣本外只有 5～12 筆、而且這兩年黃金大多頭，不符合「樣本外 ≥20 筆」鐵律 → 只當觀察組
  try {
    const GS = st.gnSwing = Object.assign({ equity: 1, open: [], closed: [], lastBar: 0, created: Date.now() }, st.gnSwing || {});
    const c4 = (await kl("NCCOGOLD2USD", "4h", 320)); await sleep(80);
    const c = c4.filter(x => x.t + H4 <= now), a = atr(c, 14), e2 = ema(c.map(x => x.c), 200), GC = 0.001;
    if (!GS.lastBar) GS.lastBar = c.at(-1).t; // 上線當下不回補
    for (let i = 210; i < c.length; i++) {
      const b = c[i]; if (b.t <= GS.lastBar) continue;
      for (const p of [...GS.open]) {
        const d = p.dir; let x = null, why = "";
        if (d > 0 ? b.l <= p.stop : b.h >= p.stop) { x = d > 0 ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop); why = "停損"; }
        else { let ex = d > 0 ? Infinity : -Infinity; for (let j = i - 27; j < i; j++) ex = d > 0 ? Math.min(ex, c[j].l) : Math.max(ex, c[j].h); if (d > 0 ? b.c < ex : b.c > ex) { x = b.c; why = d > 0 ? "跌破通道出場" : "突破通道出場"; } }
        if (x != null) { const R = d * (x - p.e) / p.r - GC * p.e / p.r; GS.equity += p.amt * R; GS.closed.unshift({ ...p, x, R: +R.toFixed(3), why, tx: b.t + H4 }); GS.open = GS.open.filter(q => q !== p); }
      }
      if (!GS.open.length && i + 1 <= c4.length - 1 && a[i] > 0) {
        let hi = -Infinity, lo = Infinity; for (let j = i - 55; j < i; j++) { hi = Math.max(hi, c[j].h); lo = Math.min(lo, c[j].l); }
        const dir = b.c > hi && b.c > e2[i] ? 1 : b.c < lo && b.c < e2[i] ? -1 : 0;
        if (dir) { const nx = c4.find(x => x.t === b.t + H4), e = nx ? nx.o : b.c, r = 2 * a[i]; GS.open.push({ sym: "黃金", dir, side: dir > 0 ? "long" : "short", e, r, stop: e - dir * r, t: b.t + H4, amt: GS.equity * RISK }); }
      }
      GS.lastBar = b.t;
    }
    const cur = c4.at(-1).c; GS.open.forEach(p => { p.cur = cur; p.curR = +(p.dir * (cur - p.e) / p.r).toFixed(2); });
    { const i = c.length - 1; let hi = -Infinity, lo = Infinity; for (let j = i - 54; j <= i; j++) { hi = Math.max(hi, c[j].h); lo = Math.min(lo, c[j].l); } GS.watch = { cur, brkUp: hi, brkDn: lo, ema200: +e2[i].toPrecision(6), above: c[i].c > e2[i], atr4h: +a[i].toPrecision(6) }; }
    GS.closed = GS.closed.slice(0, 200);
    const w = GS.closed.filter(x => x.R > 0).length; GS.stats = { n: GS.closed.length, win: GS.closed.length ? Math.round(w / GS.closed.length * 100) : 0, sumR: +GS.closed.reduce((q, x) => q + x.R, 0).toFixed(2), ret: +((GS.equity - 1) * 100).toFixed(1) };
  } catch (e) { console.log("黃金波段觀察組略過", e.message); }
  st.gn = { updated: new Date().toISOString(), ...GN };
} catch (e) { console.log("黃金那指資料略過（錯誤）", e.message); }
st.market = { btcUp, btc: bD[bI].c, btcE50: +bE[bI].toFixed(1), top: [...top], state: btcPanic ? "恐慌" : btcTrendUp ? "趨勢上" : bD[bI].c < bE[bI] * 0.97 ? "趨勢下" : "盤整" };
st.watch = watch.filter(w => w.top && w.ema200).sort((a, b) => a.dist - b.dist).slice(0, 12);
// 12) 千元帳戶（12/13 董事長任務）：1,000 美元虛擬帳戶，跟單「千元帳戶經理」在 intel.json acct1k.follow 指定的部門。
// 每筆跟單照「帳戶目前餘額 × 風險%」下注；R 已含手續費（各部門自己扣過）。兩段掛同組合併成一筆。只跟「開始跟之後才開倉」的單，不補算過去。
try {
  let cfg = {}; try { cfg = JSON.parse(await fs.readFile("intel.json", "utf8")).acct1k || {}; } catch (e) {}
  const AK = st.acct1k = Object.assign({ startUsd: 1000, usd: 1000, created: now, trades: [], curve: [], seen: {}, since: {} }, st.acct1k || {});
  const DEP = { A: st, b: st.b, am: st.am, intra: st.intra, intra2: st.intra2, intra3: st.intra3, intra4: st.intra4, evb: st.evb, scen: st.scen, fib: st.fib, gnSwing: st.gnSwing };
  const follow = (cfg.follow || []).filter(k => DEP[k]); const risk = Math.min(0.03, Math.max(0.0025, +cfg.riskPct || 0.01));
  for (const k of follow) if (!AK.since[k]) AK.since[k] = now; // 開始跟的時間
  for (const k of Object.keys(AK.since)) if (!follow.includes(k)) delete AK.since[k];
  AK.follow = follow; AK.riskPct = risk; AK.reason = cfg.reason || ""; AK.updatedCfg = cfg.date || null;
  // 12/24 修正（千元帳戶經理 12/23 發現）：同組兩段掛（A1／A2）先結束的一張入帳後，整組被標成已看過，後成交的第二張漏記。
  // 改成「每張」各自記 seen（seenLeg），同組同一輪一起結束的仍合併成一筆；舊的整組 seen 只用來判斷「該組在入帳時間之前結束的張」已入帳。
  AK.seenLeg = AK.seenLeg || {};
  const booked = new Map(); for (const tr of AK.trades) if (tr.id && !booked.has(tr.id)) booked.set(tr.id, tr.tx || 0);
  const newT = [];
  for (const k of follow) {
    const G = DEP[k]; const groups = new Map();
    for (const x of (G.closed || [])) {
      if (x.R == null || x.amt === 0 || /過期|拒單/.test(x.why || "")) continue;
      if ((x.t || 0) < AK.since[k]) continue; // 開始跟之前就開的倉不算
      const id = k + ":" + (x.group || x.id || (x.base || x.sym) + "-" + x.t);
      const leg = k + ":" + (x.id || (x.base || x.sym) + "-" + x.t);
      if (AK.seenLeg[leg]) continue;
      if (AK.seen[id] && (x.tx || 0) <= (booked.get(id) || 0)) { AK.seenLeg[leg] = 1; continue; } // 舊格式：入帳時間之前結束的張視為已記
      const g = groups.get(id); if (g) { g.R += +x.R; g.tx = Math.max(g.tx, x.tx || 0); g.legs.push(leg); } else groups.set(id, { id, dept: k, base: x.base || x.sym, side: x.side || "long", R: +x.R, t: x.t, tx: x.tx || now, why: x.why, legs: [leg] });
    }
    for (const g of groups.values()) newT.push(g);
  }
  newT.sort((a, b) => a.tx - b.tx);
  for (const g of newT) { const bet = AK.usd * risk, pnl = bet * g.R; AK.usd = +(AK.usd + pnl).toFixed(2); AK.seen[g.id] = 1; for (const l of g.legs) AK.seenLeg[l] = 1; const { legs, ...rec } = g; AK.trades.unshift({ ...rec, R: +g.R.toFixed(3), bet: +bet.toFixed(2), pnl: +pnl.toFixed(2), bal: AK.usd }); }
  AK.trades = AK.trades.slice(0, 300);
  AK.open = follow.flatMap(k => (DEP[k].open || []).filter(p => (p.t || 0) >= AK.since[k]).map(p => ({ dept: k, base: p.base || p.sym, side: p.side || "long", e: p.e, stop: p.stop, target: p.target, t: p.t, curR: p.curR ?? null, riskUsd: +(AK.usd * risk * (p.riskMul || 1)).toFixed(2) })));
  const day = new Date(now + 8 * 36e5).toISOString().slice(0, 10);
  if (!AK.curve.length || AK.curve.at(-1).d !== day) AK.curve.push({ d: day, usd: AK.usd }); else AK.curve.at(-1).usd = AK.usd;
  AK.curve = AK.curve.slice(-400);
  const n = AK.trades.length, w = AK.trades.filter(x => x.pnl > 0).length; let pk = AK.startUsd, dd = 0; for (const c of AK.curve) { pk = Math.max(pk, c.usd); dd = Math.max(dd, (pk - c.usd) / pk); }
  AK.stats = { n, win: n ? Math.round(w / n * 100) : 0, ret: +((AK.usd / AK.startUsd - 1) * 100).toFixed(2), maxDD: +(dd * 100).toFixed(1) };
} catch (e) { console.log("千元帳戶略過", e.message); }
st.updated = new Date().toISOString();
await fs.writeFile(FILE, JSON.stringify(st));
console.log(JSON.stringify({ market: st.market, open: st.open.map(p => p.base), stats: st.stats, watch: st.watch.map(w => w.base + " " + w.dist + "%") }, null, 1));
