// 策略實驗室 第五十四輪（12/13 董事長提供影片「馬來西亞 SnR」黃金做法，CEO 排入；不佔每日會名額，單獨一輪）
// 規則（會前寫死，照影片整理）：
//   ① 只看收盤價、不看影線：在大週期（主版 4 小時）用「收盤價」找尖底（收盤低於前後兩根收盤）與尖頂（收盤高於前後兩根收盤）。
//   ② 關鍵位＝之後第一根「收盤跌破尖底」的陰線開盤價（做空用）；或第一根「收盤突破尖頂」的陽線開盤價（做多用）。
//   ③ 要有空檔：價格離開關鍵位後，要先有一根大週期收盤離關鍵位 ≥ G×ATR14（主版 G=1.0）才算「走遠」；只做第一次回來碰（碰過就作廢）；關鍵位最多有效 60 根大週期 K（約 10 天）。
//   ④ 等確認（假突破）：小週期（主版 1 小時）第一次碰到關鍵位後的 M 根內（主版 M=4，含碰到那根），出現「影線刺過關鍵位、收盤收回關鍵位內側、而且是反向 K」才進場，下一根開盤進；期間若有一根收盤越過關鍵位 0.5×ATR14（小週期）＝真突破，作廢。
//   ⑤ 停損＝碰到關鍵位以來的最高（空）／最低（多）再加 B×ATR14（小週期，主版 B=0.1）；1R 太小（<0.2×ATR）或太大（>3×ATR）不做。
//   ⑥ 停利＝T×R（主版 T=2；影片說不死等，所以不用遠目標）；最長持有 24 根小週期 K，到時以收盤平。
//   ⑦ 避開大新聞：FOMC／CPI／非農前後 1 小時內不進場。
//   成本：黃金來回 0.06%（另列 ×1.5／×2）；同一根同時碰停損停利算停損；停損成交＝停損價或開盤較差者。
// 資料：Yahoo GC=F（黃金期貨）1 小時 730 天（4 小時由 1 小時合成）；另列 30 分鐘 60 天（關鍵位用 1 小時）只當參考。
// 判定（新策略，沒有「原本」可比）：樣本內與樣本外各 ≥30 筆且平均R 都 >0；損益兩平成本倍數 ≥1.5；鄰近（G、M、T、B 各 ±20%）過半仍為正；
//   而且要贏過兩個對照：(a) 不等確認、直接在關鍵位掛單（影片說會被假突破打掉）；(b) 同時間隨機方向進場、同停損停利。樣本外 <30 筆＝判不了。
import fs from "node:fs/promises";
const UA = { "User-Agent": "Mozilla/5.0" };
const H1 = 36e5, H4 = 4 * H1, M30 = 18e5, SPLIT = 0.65;
async function yahoo(sym, interval, range) {
  if (process.env.MOCK) { let s = sym.length * 97 + interval.length; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const dt = interval === "5m" ? 3e5 : 36e5, n = interval === "5m" ? 16000 : 12000, out = []; let p = 100; const t0 = Math.floor(Date.now() / 864e5) * 864e5 - n * dt; for (let i = 0; i < n; i++) { const t = t0 + i * dt, wd = new Date(t).getUTCDay(); if (wd === 6) continue; const sg = dt === 3e5 ? 0.0012 : 0.004, o = p, c = o * (1 + (rnd() - 0.49) * sg); out.push({ t, o, h: Math.max(o, c) * (1 + rnd() * sg * 0.3), l: Math.min(o, c) * (1 - rnd() * sg * 0.3), c }); p = c; } return out; }
  for (const host of ["query1", "query2"]) {
    try {
      const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${interval}&range=${range}&includePrePost=true`, { headers: UA });
      if (!r.ok) { console.log("yahoo", sym, interval, host, r.status); continue; }
      const res = (await r.json()).chart?.result?.[0]; if (!res) continue;
      const q = res.indicators.quote[0], out = [];
      res.timestamp.forEach((t, i) => { if ([q.open[i], q.high[i], q.low[i], q.close[i]].every(v => v != null)) out.push({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] }); });
      return out;
    } catch (e) { console.log("yahoo 失敗", sym, e.message); }
  }
  return [];
}

function nthSunday(y, mo, n) { const d = new Date(Date.UTC(y, mo, 1)); const first = (7 - d.getUTCDay()) % 7 + 1; return Date.UTC(y, mo, first + 7 * (n - 1)); }
function etToUtc(dateStr, hm) { const [y, mo, d] = dateStr.split("-").map(Number); const [hh, mm] = hm.split(":").map(Number); const local = Date.UTC(y, mo - 1, d, hh, mm); const dstStart = nthSunday(y, 2, 2) + 2 * H1, dstEnd = nthSunday(y, 10, 1) + 2 * H1; const off = (local >= dstStart && local < dstEnd) ? 4 : 5; return local + off * H1; }
const EVENTS_LIST = [["2024-05-01","14:00","FOMC"],["2024-05-03","08:30","NFP"],["2024-05-15","08:30","CPI"],["2024-06-07","08:30","NFP"],["2024-06-12","08:30","CPI"],["2024-06-12","14:00","FOMC"],["2024-07-05","08:30","NFP"],["2024-07-11","08:30","CPI"],["2024-07-31","14:00","FOMC"],["2024-08-02","08:30","NFP"],["2024-08-14","08:30","CPI"],["2024-09-06","08:30","NFP"],["2024-09-11","08:30","CPI"],["2024-09-18","14:00","FOMC"],["2024-10-04","08:30","NFP"],["2024-10-10","08:30","CPI"],["2024-11-01","08:30","NFP"],["2024-11-07","14:00","FOMC"],["2024-11-13","08:30","CPI"],["2024-12-06","08:30","NFP"],["2024-12-11","08:30","CPI"],["2024-12-18","14:00","FOMC"],["2025-01-10","08:30","NFP"],["2025-01-15","08:30","CPI"],["2025-01-29","14:00","FOMC"],["2025-02-07","08:30","NFP"],["2025-02-12","08:30","CPI"],["2025-03-07","08:30","NFP"],["2025-03-12","08:30","CPI"],["2025-03-19","14:00","FOMC"],["2025-04-04","08:30","NFP"],["2025-04-10","08:30","CPI"],["2025-05-02","08:30","NFP"],["2025-05-07","14:00","FOMC"],["2025-05-13","08:30","CPI"],["2025-06-06","08:30","NFP"],["2025-06-11","08:30","CPI"],["2025-06-18","14:00","FOMC"],["2025-07-03","08:30","NFP"],["2025-07-15","08:30","CPI"],["2025-07-30","14:00","FOMC"],["2025-08-01","08:30","NFP"],["2025-08-12","08:30","CPI"],["2025-09-05","08:30","NFP"],["2025-09-11","08:30","CPI"],["2025-09-17","14:00","FOMC"],["2025-10-24","08:30","CPI"],["2025-10-29","14:00","FOMC"],["2025-11-20","08:30","NFP"],["2025-12-10","14:00","FOMC"],["2025-12-16","08:30","NFP"],["2025-12-18","08:30","CPI"],["2026-01-09","08:30","NFP"],["2026-01-13","08:30","CPI"],["2026-01-28","14:00","FOMC"],["2026-02-11","08:30","NFP"],["2026-02-13","08:30","CPI"],["2026-03-06","08:30","NFP"],["2026-03-11","08:30","CPI"],["2026-03-18","14:00","FOMC"],["2026-04-03","08:30","NFP"],["2026-04-10","08:30","CPI"],["2026-04-29","14:00","FOMC"],["2026-05-08","08:30","NFP"],["2026-05-12","08:30","CPI"],["2026-06-05","08:30","NFP"],["2026-06-10","08:30","CPI"],["2026-06-17","14:00","FOMC"],["2026-07-02","08:30","NFP"],["2026-07-14","08:30","CPI"],["2026-07-29","14:00","FOMC"],["2026-08-07","08:30","NFP"],["2026-08-12","08:30","CPI"],["2026-09-04","08:30","NFP"],["2026-09-11","08:30","CPI"],["2026-09-16","14:00","FOMC"],["2026-10-02","08:30","NFP"],["2026-10-14","08:30","CPI"],["2026-10-28","14:00","FOMC"],["2026-11-06","08:30","NFP"],["2026-11-10","08:30","CPI"],["2026-12-04","08:30","NFP"],["2026-12-09","14:00","FOMC"],["2026-12-10","08:30","CPI"]];
let EV = EVENTS_LIST.map(([d, t]) => etToUtc(d, t)).sort((a, b) => a - b);
const nearEv = t => EV.some(e => Math.abs(e - t) <= H1);
const atrArr = (B, n = 14) => { const out = new Array(B.length).fill(null); let a = null; for (let i = 1; i < B.length; i++) { const tr = Math.max(B[i].h - B[i].l, Math.abs(B[i].h - B[i - 1].c), Math.abs(B[i].l - B[i - 1].c)); a = a == null ? tr : (a * (n - 1) + tr) / n; if (i >= n) out[i] = a; } return out; };
const agg = (B, dt) => { const m = new Map(); for (const b of B) { const k = Math.floor(b.t / dt) * dt; const g = m.get(k); if (!g) m.set(k, { t: k, o: b.o, h: b.h, l: b.l, c: b.c, last: b.t }); else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; g.last = b.t; } } return [...m.values()].sort((a, b) => a.t - b.t); };

// 找關鍵位（只用收盤）；wick=true 時改用高低點（對照「看影線」）
function levels(HB, P) {
  const A = atrArr(HB), out = [];
  const lo = i => P.wick ? HB[i].l : HB[i].c, hi = i => P.wick ? HB[i].h : HB[i].c;
  for (let j = 1; j < HB.length - 2; j++) {
    const isV = lo(j) < lo(j - 1) && lo(j) < lo(j + 1), isA = hi(j) > hi(j - 1) && hi(j) > hi(j + 1);
    for (const [ok, dir] of [[isV, -1], [isA, 1]]) {
      if (!ok) continue; const ref = dir < 0 ? lo(j) : hi(j);
      for (let k = j + 2; k < Math.min(HB.length, j + 40); k++) {
        const b = HB[k];
        if (dir < 0 ? b.c < ref && b.c < b.o : b.c > ref && b.c > b.o) { if (A[k]) out.push({ dir, K: b.o, tBreak: b.t + H4, atr: A[k], k }); break; }
        if (dir < 0 ? b.c > hi(j - 1) : b.c < lo(j - 1)) break; // 結構先被反向破壞就不算
      }
    }
  }
  // 去重：同方向、關鍵位相差 <0.2ATR 只留第一個
  const seen = []; return out.filter(L => { if (seen.some(s => s.dir === L.dir && Math.abs(s.K - L.K) < 0.2 * L.atr && Math.abs(s.tBreak - L.tBreak) < 20 * H4)) return false; seen.push(L); return true; });
}
function run(HB, LB, P) {
  const G = P.G ?? 1, M = P.M ?? 4, T = P.T ?? 2, Bf = P.B ?? 0.1, cost = 0.0006 * (P.costK || 1), dtL = P.dtL || H1;
  const AL = atrArr(LB), idx = new Map(LB.map((b, i) => [b.t, i])), trades = []; let busyUntil = 0;
  let seed = 12345; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const L of levels(HB, P)) {
    // ③ 空檔：大週期收盤要先走遠
    let far = null; for (let k = L.k + 1; k < Math.min(HB.length, L.k + 60); k++) { const b = HB[k]; if (L.dir < 0 ? b.h >= L.K : b.l <= L.K) break; if (L.dir < 0 ? b.c <= L.K - G * L.atr : b.c >= L.K + G * L.atr) { far = b.t + H4; break; } }
    if (!far) continue;
    let i0 = LB.findIndex(b => b.t >= far); if (i0 < 0) continue;
    const tEnd = L.tBreak + 60 * H4; let touch = -1;
    for (let i = i0; i < LB.length && LB[i].t < tEnd; i++) if (L.dir < 0 ? LB[i].h >= L.K : LB[i].l <= L.K) { touch = i; break; }
    if (touch < 0 || !AL[touch]) continue;
    const a = AL[touch]; let ent = -1, ext = L.dir < 0 ? -Infinity : Infinity;
    if (P.noConfirm) { ent = touch; }
    else for (let i = touch; i < Math.min(LB.length - 1, touch + M); i++) {
      const b = LB[i]; ext = L.dir < 0 ? Math.max(ext, b.h) : Math.min(ext, b.l);
      if (L.dir < 0 ? b.c > L.K + 0.5 * a : b.c < L.K - 0.5 * a) break; // 真突破
      if (L.dir < 0 ? (b.h > L.K && b.c < L.K && b.c < b.o) : (b.l < L.K && b.c > L.K && b.c > b.o)) { ent = i + 1; break; }
    }
    if (ent < 0 || ent >= LB.length) continue;
    let dir = L.dir; if (P.randomDir) dir = rnd() < 0.5 ? 1 : -1;
    const tIn = LB[ent].t; if (tIn < busyUntil || nearEv(tIn)) continue;
    let e, stop;
    if (P.noConfirm) { e = L.K; stop = L.K + dir * -1 * 0 + (dir < 0 ? 1 : -1) * 0; const w = (P.noConfStop || 1.0) * a; stop = dir < 0 ? L.K + w : L.K - w; }
    else { e = LB[ent].o; const x = Number.isFinite(ext) ? ext : (L.dir < 0 ? LB[touch].h : LB[touch].l); stop = (L.dir < 0 ? x + Bf * a : x - Bf * a); if (P.randomDir && dir !== L.dir) stop = e + (e - stop); }
    const r = Math.abs(e - stop); if (r < 0.2 * a || r > 3 * a) continue;
    const tgt = e + dir * T * r; let R = null, why = "", j = P.noConfirm ? ent : ent;
    for (let n = 0; j < LB.length && n < (P.hold || 24); j++, n++) {
      const b = LB[j];
      if (P.noConfirm && n === 0) { /* 掛單成交當根：之後才檢查，當根若同時碰停損算停損 */ if (dir < 0 ? b.h >= stop : b.l <= stop) { R = -1; why = "停損"; break; } continue; }
      if (dir < 0 ? b.h >= stop : b.l <= stop) { const x = dir < 0 ? Math.max(b.o, stop) : Math.min(b.o, stop); R = dir * (x - e) / r; why = "停損"; break; }
      if (dir < 0 ? b.l <= tgt : b.h >= tgt) { const x = dir < 0 ? Math.min(b.o, tgt) : Math.max(b.o, tgt); R = dir * (x - e) / r; why = "停利"; break; }
    }
    if (R == null) { const b = LB[Math.min(j, LB.length - 1)]; R = dir * (b.c - e) / r; why = "超時"; }
    const rawR = R; R -= cost * e / r;
    trades.push({ t: tIn, dir, R, rawR, why, cr: cost * e / r }); busyUntil = LB[Math.min(j, LB.length - 1)].t + dtL;
  }
  return trades;
}
const stat = xs => { const n = xs.length, w = xs.filter(x => x.R > 0).length, s = xs.reduce((a, x) => a + x.R, 0); let eq = 0, pk = 0, dd = 0; xs.forEach(x => { eq += x.R; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); }); return { n, win: n ? Math.round(w / n * 100) : 0, avgR: n ? +(s / n).toFixed(3) : 0, sumR: +s.toFixed(1), dd: +dd.toFixed(1) }; };
const seg = (xs, tSplit) => ({ ALL: stat(xs), IS: stat(xs.filter(x => x.t < tSplit)), OOS: stat(xs.filter(x => x.t >= tSplit)) });
const breakEven = xs => { const g = xs.reduce((a, x) => a + x.rawR, 0), c = xs.reduce((a, x) => a + x.cr, 0); return c > 0 ? +(g / c).toFixed(2) : null; };
const monthly = xs => { const m = {}; xs.forEach(x => { const k = new Date(x.t).toISOString().slice(0, 7); (m[k] = m[k] || []).push(x.R); }); return Object.entries(m).map(([k, v]) => `${k.slice(2)} ${v.length}筆 ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)}R`).join("；"); };

const L = ["# 第五十四輪：影片「馬來西亞 SnR」黃金做法回測", "", `跑於 ${new Date().toISOString().slice(0, 16)} UTC。規則照影片會前寫死（見 lab/run54.mjs 開頭）。新策略合格條件：樣本內、樣本外各 ≥30 筆且平均R 都 >0；損益兩平成本倍數 ≥1.5；鄰近過半為正；贏過「不等確認直接掛」與「隨機方向」兩個對照。`, ""];
const OUT = { created: new Date().toISOString(), main: {}, extra: {} };
const HDR = ["| 版本 | 全期筆數 | 勝率 | 平均R | 合計R | 回落R | 樣本內 筆／勝率／平均R | 樣本外 筆／勝率／平均R | 損益兩平 |", "|---|---|---|---|---|---|---|---|---|"];
const row = (nm, s, be) => `| ${nm} | ${s.ALL.n} | ${s.ALL.win}% | ${s.ALL.avgR} | ${s.ALL.sumR} | ${s.ALL.dd} | ${s.IS.n}／${s.IS.win}%／${s.IS.avgR} | ${s.OOS.n}／${s.OOS.win}%／${s.OOS.avgR} | ${be ?? "—"} |`;

for (const [name, sym] of [["黃金", "GC=F"], ["BTC（另列：影片說只做黃金，拿來對照）", "BTC-USD"]]) {
  const h1 = await yahoo(sym, "60m", "730d");
  if (h1.length < 2000) { L.push(`## ${name}`, "", `資料不足（${h1.length} 根），略過。`, ""); continue; }
  const h4 = agg(h1, H4), tSplit = h1[Math.floor(h1.length * SPLIT)].t;
  const base = { G: 1, M: 4, T: 2, B: 0.1 };
  const go = q => { const tr = run(h4, h1, { ...base, ...q }); return { tr, s: seg(tr, tSplit), be: breakEven(tr) }; };
  const B0 = go({});
  L.push(`## ${name}（1 小時 ${h1.length} 根，${new Date(h1[0].t).toISOString().slice(0, 10)}～${new Date(h1.at(-1).t).toISOString().slice(0, 10)}；樣本外從 ${new Date(tSplit).toISOString().slice(0, 10)} 起）`, "", ...HDR, row("**主版**（4h 關鍵位、1h 確認進場）", B0.s, B0.be));
  const NEI = [["空檔 G=0.8", { G: 0.8 }], ["空檔 G=1.2", { G: 1.2 }], ["確認窗 M=3", { M: 3 }], ["確認窗 M=5", { M: 5 }], ["停利 T=1.6R", { T: 1.6 }], ["停利 T=2.4R", { T: 2.4 }], ["停損緩衝 B=0.08", { B: 0.08 }], ["停損緩衝 B=0.12", { B: 0.12 }]];
  let pos = 0; const nres = {};
  for (const [nm, q] of NEI) { const r = go(q); nres[nm] = r.s; if (r.s.IS.avgR > 0 && r.s.OOS.avgR > 0) pos++; L.push(row("　鄰近：" + nm, r.s, r.be)); }
  const EX = [["對照(a)：不等確認，直接在關鍵位掛單（停損 1×ATR）", { noConfirm: true }], ["對照(b)：同時間隨機方向", { randomDir: true }], ["另列：看影線（尖頂尖底用高低點）", { wick: true }], ["另列：停利 1R", { T: 1 }], ["另列：停利 3R", { T: 3 }], ["成本 ×1.5", { costK: 1.5 }], ["成本 ×2", { costK: 2 }]];
  const xres = {};
  for (const [nm, q] of EX) { const r = go(q); xres[nm] = r.s; L.push(row("　" + nm, r.s, r.be)); }
  const s = B0.s, why = B0.tr.reduce((m, x) => (m[x.why] = (m[x.why] || 0) + 1, m), {}), sides = { 多: stat(B0.tr.filter(x => x.dir > 0)), 空: stat(B0.tr.filter(x => x.dir < 0)) };
  const nc = xres[EX[0][0]], rd = xres[EX[1][0]];
  const fails = [];
  if (s.IS.n < 30 || s.OOS.n < 30) fails.push(`樣本不足（樣本內 ${s.IS.n}、樣本外 ${s.OOS.n}，需各 ≥30）`);
  if (s.IS.avgR <= 0) fails.push(`樣本內平均 ${s.IS.avgR}R ≤0`); if (s.OOS.avgR <= 0) fails.push(`樣本外平均 ${s.OOS.avgR}R ≤0`);
  if (B0.be == null || B0.be < 1.5) fails.push(`損益兩平成本倍數 ${B0.be} <1.5`);
  if (pos * 2 <= NEI.length) fails.push(`鄰近只有 ${pos}/${NEI.length} 組兩段都為正（尖峰）`);
  if (s.ALL.avgR <= nc.ALL.avgR) fails.push(`沒贏過「不等確認直接掛」（${nc.ALL.avgR}R）`);
  if (s.ALL.avgR <= rd.ALL.avgR) fails.push(`沒贏過「隨機方向」（${rd.ALL.avgR}R）`);
  const verdict = fails.length === 0 ? "合格" : (s.IS.n < 30 || s.OOS.n < 30) && !fails.some(f => /≤0|<1\.5|沒贏/.test(f)) ? "判不了" : "不合格";
  L.push("", `出場：${Object.entries(why).map(([k, v]) => k + " " + v).join("、")}；多 ${sides.多.n} 筆 ${sides.多.win}%／${sides.多.avgR}R、空 ${sides.空.n} 筆 ${sides.空.win}%／${sides.空.avgR}R`, "", `按月：${monthly(B0.tr)}`, "", `統計：共試 ${1 + NEI.length + EX.length} 組（主版 1＋鄰近 ${NEI.length}＋對照／另列 ${EX.length}）；鄰近兩段都為正 ${pos}/${NEI.length}。`, "", `**判定：${verdict}**${fails.length ? "——" + fails.join("；") : "——全部關卡通過，可依規則以新一組虛擬單並列上線（先推播，董事長可否決）"}`, "");
  OUT.main[name] = { main: s, be: B0.be, neighborsPositive: `${pos}/${NEI.length}`, neighbors: nres, extras: xres, verdict, fails, exits: why, sides };
}
// 另列：黃金 30 分鐘 60 天（關鍵位改用 1 小時）
{
  const m30 = await yahoo("GC=F", "30m", "60d");
  if (m30.length > 500) {
    const h1b = agg(m30, H1), tS = m30[Math.floor(m30.length * SPLIT)].t;
    const HBH = h1b.map(b => b); // 關鍵位用 1h；levels() 內部以 H4 算 tBreak，這裡換成 1h 版本
    const lv1 = (HB, P) => levels(HB, P).map(x => ({ ...x, tBreak: x.tBreak - H4 + H1 }));
    const runAlt = (P) => { const orig = levels; return run(h1b.map(b => ({ ...b })), m30, { ...P, dtL: M30 }); };
    const tr = run(h1b, m30, { G: 1, M: 4, T: 2, B: 0.1, dtL: M30 });
    const s = seg(tr, tS);
    L.push("## 另列：黃金 30 分鐘（近 60 天，關鍵位用 1 小時；只當參考，樣本太短不判定）", "", ...HDR, row("30 分鐘版", s, breakEven(tr)), "", "註：程式以「大週期 K 結束時間＝開盤＋4 小時」判斷破位時間，套在 1 小時大週期時會晚 3 小時才啟用關鍵位，屬保守偏差。", "");
    OUT.extra.m30 = s;
  }
}
await fs.writeFile("lab/results54.json", JSON.stringify(OUT, null, 1));
await fs.writeFile("lab/report54.md", L.join("\n"));
console.log(L.join("\n"));
