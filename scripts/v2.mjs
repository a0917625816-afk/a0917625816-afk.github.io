// 新辦公室「插針獵人」帳戶（12/25 董事長指示，B 方案：跟舊系統並列）
// 本金 10,000 美元，分四個子帳戶各 2,500：
//   btcLong  比特幣長單：4h 關鍵位、價格止損 10%（A 式）、5 倍、最長抱 45 天、可套保
//   btcShort 比特幣短單：1h 關鍵位、保證金止損 10%（B 式，10 倍＝價格 1%）、最長 1 天
//   altA     小幣 A 式：1h 關鍵位、價格止損 10%、5 倍、最長 7 天
//   altB     小幣 B 式：1h 關鍵位、保證金止損 10%（20 倍＝價格 0.5%）、最長 1 天
// 進場：只用「SNR 收盤關鍵位」與「自家斐波數值」重疊的地方預掛限價單接插針。
//   SNR：只看收盤（尖頂／尖底用收盤價），關鍵位＝收盤破尖頂的陽線開盤價（變支撐）／收盤破尖底的陰線開盤價（變壓力）；再加碰過 2 次以上的高低點群聚。
//   斐波（自家數值）：1.13、1、0.886、0.786、0.618、0.559、0.5、0.322、0.277、0、−0.277、−0.322、−0.5、−0.559、−0.618。
//     做多取最近波段低→高：回撤 0.5～0.886 與越過低點的延伸 −0.277～−0.618（插針最常到的位置）；做空鏡像。
//   兩者距離 ≤0.3×ATR 才掛單，掛在 SNR 價位；離現價至少 0.5×ATR（等針，不追價）。
// 出場：TP1＝1R 平 1/3 並把停損移到成本，TP2＝2R 再平 1/3，TP3＝3R 全平；到最長持有時間以收盤平倉。
// 每筆風險＝子帳戶 2%（止損時賠 2%）；槓桿只決定保證金，強平價一定在止損外面。
// 套保（只用在比特幣長單）：長單浮盈 ≥0.5R 時，價格碰到反向關鍵位並出現 15 分插針收回 → 開反向短單（主倉一半），
//   停損＝針尖外 0.3×ATR(1h)，停利＝2 倍風險；主倉結束時套保單一起平；最多抱 3 天。
// 熔斷：子帳戶連虧 5 筆或從最高點回落 20% → 停新單 3 天。
// 成本（12/28 起）：一律用進場當下實測（0.15%＋買賣價差）；抓不到才用下面的分級表。
// 資金費率（12/31 起）：每筆持倉依 BingX 公開的實際費率逐次累計（fund），結束時一起扣，權益也先扣；與回測一致。
// 舊成本：依成交額分級（≥20 億 U 0.14%、5–20 億 0.25%、1–5 億 0.40%、<1 億 0.70%，來回）。
import fs from "node:fs/promises";
import { atr, prep, levels as srLevels, fibAt } from "./ta-core.mjs";

const FILE = "v2.json", M15 = 9e5, H1 = 36e5, H4 = 4 * H1, D1 = 864e5;
const MOCK = process.env.MOCK === "1";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = { "User-Agent": "Mozilla/5.0 (v2-bot)", "Accept": "application/json" };
const EXCLUDE = new Set("MU MUU SKHYNIX TSM SOXL SNDK SNXX QQQ SPY NVDA TSLA AAPL AMZN META GOOGL MSFT COIN MSTR HOOD XAU XAG WDC AMD INTC CRCL PAXG XAUT USDC FDUSD USDE".split(" "));
const FIB_IN = [0.5, 0.618, 0.786, 0.886], FIB_OVER = [0.277, 0.5, 0.618]; // 回撤 與 越過起點的延伸（顯示為 −0.277／−0.5／−0.618）

const BOOKS = {
  // 12/31 第八十三、八十四輪大量篩選（主流幣 1,800 種、小幣 1,419 種，每種都跑前後兩段）後，依「哪一類做法兩段都站得住」換版；選的是同類裡居中的組合，不是最賺的那組。
  // 主流幣「突破＋順 200 均線＋波動止損＋多空都做」48 組有 85% 兩段都賺；原本的「關鍵位掛單」是最差的一類（18%）。
  // 12/31 第八十五、八十六輪（三日復盤）：波段加「賺到 1R 後止損移到成本」（be）；突破席位改突破 20 根；小幣 B 改不停利、跌破前 20 根低點出場。三項都通過會前寫死的關卡，小幣 A 不變。
  btcLong: { name: "主流幣波段（突破順勢・讓獲利跑）", cap: 2500, sym: ["BTC", "ETH", "SOL"], htf: H4, style: "B", lev: 10, atrK: 3, noTp: true, trail: 20, maxHold: 400 * D1, valid: 48 * H1, maxOpen: 1, brk: 55, trend: 200, be: 1, maxCost: 0.003, rule: "r86m" },
  btcShort: { name: "主流幣突破（20 根・分批停利）", cap: 2500, sym: ["BTC", "ETH", "SOL"], htf: H4, style: "B", lev: 10, atrK: 3, maxHold: 45 * D1, valid: 48 * H1, maxOpen: 3, brk: 20, trend: 200, maxCost: 0.003, rule: "r86t" },
  // 小幣「跟比特幣同向＋20 日最強 10 名＋波動止損＋前 20 大」同類 45 組有 84% 兩段都賺；原本固定止損 5% 是最差的一類（21%）。
  // 小幣只做多：同一類裡「只做空」兩段都是負的（放空最強的幣沒有優勢），所以比特幣在均線下方時小幣兩席空手。
  altA: { name: "小幣 A（最強 10 名・讓獲利跑）", cap: 2500, sym: "alt", slice: [0, 20], htf: H4, style: "B", lev: 5, atrK: 3, noTp: true, trail: 20, maxHold: 400 * D1, valid: 48 * H1, maxOpen: 5, brk: 55, trend: 200, btcReg: true, rsTop: 10, sideOnly: "long", maxCost: 0.003, rule: "r84a" },
  // 12/31 第八十七、八十八輪：小幣 B 改成「急漲追多」（董事長指示追忽然暴漲的小幣）。成交額前 30 大、近 24 小時漲 30% 以上且成交額是平常 3 倍、比特幣在均線上方才追，3 倍波動止損、跌破前 20 根低點出場。
  // 同類 24 組有 96% 兩段都賺；這一組前段 25,598、後段 13,677，20 組隨機時間進場全贏、每一年都是正的。但後段扣掉最賺 5 個幣是 −0.114R：沒碰到暴漲幣的時候會小賠。
  altB: { name: "小幣 B（急漲追多・讓獲利跑）", cap: 2500, sym: "alt", slice: [0, 30], htf: H4, style: "B", lev: 10, atrK: 3, noTp: true, trail: 20, maxHold: 400 * D1, valid: 48 * H1, maxOpen: 5, pump: { g: 0.3, w: 6, vk: 3 }, btcReg: true, sideOnly: "long", maxCost: 0.003, rule: "r88p" },
};
const RISK = 0.02;

async function getJSON(url) { for (let t = 0; t < 4; t++) { try { const r = await fetch(url, { headers: UA }); if (r.status === 429) { await sleep(3000 * (t + 1)); continue; } if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); } catch (e) { if (t === 3) throw e; await sleep(1200 * (t + 1)); } } }
function mockKl(base, iv, limit) { const dt = { "15m": M15, "1h": H1, "4h": H4 }[iv]; let s = 0; for (const ch of base + iv) s = (s * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; let p = base === "BTC" ? 45000 : 1 + rnd() * 50; const t0 = Math.floor(Date.now() / dt) * dt - limit * dt, out = []; for (let i = 0; i < limit; i++) { const o = p, v = dt === M15 ? 0.004 : dt === H1 ? 0.008 : 0.016; p = o * (1 + (rnd() - 0.5) * v); const wick = rnd() < 0.08 ? 3 : 1; out.push({ t: t0 + i * dt, o, h: Math.max(o, p) * (1 + rnd() * v * 0.3 * wick), l: Math.min(o, p) * (1 - rnd() * v * 0.3 * wick), c: p, v: 1000 }); } return out; }
async function kl(base, iv, limit) {
  if (MOCK) return mockKl(base, iv, limit);
  const j = await getJSON(`https://open-api.bingx.com/openApi/swap/v3/quote/klines?symbol=${base}-USDT&interval=${iv}&limit=${limit}`);
  if (j.code !== 0 || !Array.isArray(j.data)) throw new Error("bad data");
  return j.data.map(x => ({ t: +x.time, o: +x.open, h: +x.high, l: +x.low, c: +x.close, v: +x.volume })).sort((a, b) => a.t - b.t);
}
const tierCost = qv => qv >= 2e9 ? 0.0014 : qv >= 5e8 ? 0.0025 : qv >= 1e8 ? 0.004 : 0.007;
const round = (p, ref) => { const a = Math.abs(ref || p), d = a >= 1000 ? 1 : a >= 100 ? 2 : a >= 1 ? 4 : a >= 0.01 ? 6 : 8; return +p.toFixed(d); };

// SNR 收盤關鍵位（第五十四輪同一套定義），回傳最近仍「沒被收盤穿過」的關鍵位
function msnr(B, A, look = 160) {
  const out = [], n = B.length, s = Math.max(1, n - look);
  for (let j = s; j < n - 2; j++) {
    const isV = B[j].c < B[j - 1].c && B[j].c < B[j + 1].c, isA = B[j].c > B[j - 1].c && B[j].c > B[j + 1].c;
    for (const [ok, kind] of [[isV, "res"], [isA, "sup"]]) {
      if (!ok) continue; const ref = B[j].c;
      for (let k = j + 2; k < Math.min(n, j + 40); k++) {
        const b = B[k];
        if (kind === "res" ? b.c < ref && b.c < b.o : b.c > ref && b.c > b.o) { if (A[k] > 0) out.push({ p: b.o, kind, t: b.t, k, src: kind === "res" ? "收盤破尖底的陰線開盤（壓力）" : "收盤破尖頂的陽線開盤（支撐）" }); break; }
      }
    }
  }
  // 之後被收盤穿過（支撐被收在下面／壓力被收在上面）就作廢；只留沒被碰過的新鮮位
  return out.filter(L => { for (let k = L.k + 1; k < n; k++) { const b = B[k]; if (L.kind === "sup" ? b.c < L.p : b.c > L.p) return false; if (L.kind === "sup" ? b.l <= L.p : b.h >= L.p) L.touched = true; } return true; }).filter(L => !L.touched);
}
// 找掛單點：SNR 與自家斐波重疊
const emaLast = (xs, n) => { const k = 2 / (n + 1); let e = xs[0]; for (const x of xs) e = x * k + e * (1 - k); return e; };
function findSetups(B, base, cfg = {}) {
  const emaV = cfg.trend ? emaLast(B.map(b => b.c), cfg.trend) : null; B = B.slice(-300); // 均線用全部歷史，關鍵位用近 300 根（與回測一致）
  const P = prep(B, B.length > 1 ? B[1].t - B[0].t : H1), i = B.length - 1, a = P.atr[i], px = B[i].c, out = [];
  if (!(a > 0)) return { setups: out, info: null };
  if (cfg.pump) { // 急漲追多：近 w 根漲幅 ≥g，且這段平均成交額是之前 20 根平均的 vk 倍以上
    const { g, w, vk } = cfg.pump, b = B[i]; if (i < w + 21) return { setups: out, info: null };
    const gain = w === 1 ? b.c / b.o - 1 : b.c / B[i - w].c - 1; let q1 = 0, q0 = 0; for (let k = i - w + 1; k <= i; k++) q1 += B[k].v * B[k].c; for (let k = i - w - 19; k <= i - w; k++) q0 += B[k].v * B[k].c;
    const vr = q0 > 0 ? (q1 / w) / (q0 / 20) : 0;
    if (gain >= g && vr >= vk) out.push({ base, side: "long", price: px, mkt: true, barT: b.t, fib: "免（急漲追多）", fibP: px, snr: `近 ${w * 4} 小時漲 ${(gain * 100).toFixed(0)}%、成交額是平常的 ${vr.toFixed(1)} 倍`, atr: a, last: px });
    return { setups: out, info: { last: px, atr: a, keys: [], gain: +(gain * 100).toFixed(1), vr: +vr.toFixed(1) } };
  }
  if (cfg.brk) {
    const n = cfg.brk, b = B[i]; let mx = -Infinity, mn = Infinity; for (let k = i - n; k < i; k++) { mx = Math.max(mx, B[k].h); mn = Math.min(mn, B[k].l); }
    const side = b.c > mx ? "long" : b.c < mn ? "short" : null, up = px > emaV;
    if (side && (!cfg.sideOnly || side === cfg.sideOnly) && (side === "long") === up) out.push({ base, side, price: px, mkt: true, barT: b.t, fib: "免（突破單）", fibP: px, snr: `4 小時收盤突破 ${n} 根${side === "long" ? "新高" : "新低"}、順 200 均線`, atr: a, last: px });
    return { setups: out, info: { last: px, atr: a, keys: [{ p: mx, kind: "res" }, { p: mn, kind: "sup" }], trendUp: up } };
  }
  const keys = msnr(B, P.atr);
  const piv = srLevels(P, i).filter(x => x.touches >= 2).map(x => ({ p: x.price, kind: x.price < px ? "sup" : "res", src: `高低點群聚（碰 ${x.touches} 次）` }));
  const fU = fibAt(P, i, 1, 120), fD = fibAt(P, i, -1, 120);
  const fibLong = [...FIB_IN.map(x => ({ x: String(x), p: fU.hi - x * fU.range })), ...FIB_OVER.map(e => ({ x: "-" + e, p: fU.lo - e * fU.range }))];
  const fibShort = [...FIB_IN.map(x => ({ x: String(x), p: fD.lo + x * fD.range })), ...FIB_OVER.map(e => ({ x: "-" + e, p: fD.hi + e * fD.range }))];
  for (const L of [...keys, ...piv]) {
    const side = L.kind === "sup" ? "long" : "short";
    if (side === "long" ? L.p > px - 0.5 * a : L.p < px + 0.5 * a) continue; // 要等針，不追
    if (Math.abs(L.p - px) > 6 * a) continue;                                 // 太遠不掛
    const fibs = side === "long" ? fibLong : fibShort, rg = side === "long" ? fU.range : fD.range;
    if (!(rg >= 2 * a)) continue;
    if (cfg.trend && (side === "long") !== (px > emaV)) continue; // 只順大方向
    if (cfg.noFib) { out.push({ base, side, price: L.p, fib: "免（順勢單）", fibP: L.p, snr: L.src, atr: a, last: px }); continue; }
    const hit = fibs.filter(f => Math.abs(f.p - L.p) <= 0.3 * a).sort((x, y) => Math.abs(x.p - L.p) - Math.abs(y.p - L.p))[0];
    if (!hit) continue;
    out.push({ base, side, price: L.p, fib: hit.x, fibP: hit.p, snr: L.src, atr: a, last: px });
  }
  // 同方向只留離現價最近的兩個
  const pick = s => out.filter(x => x.side === s).sort((x, y) => Math.abs(x.price - px) - Math.abs(y.price - px)).slice(0, 2);
  return { setups: [...pick("long"), ...pick("short")], info: { last: px, atr: a, keys: keys.slice(-8).map(k => ({ p: k.p, kind: k.kind })), fibUp: { hi: fU.hi, lo: fU.lo }, fibDown: { hi: fD.hi, lo: fD.lo } } };
}

// ── 讀檔、抓資料 ──
let st = { created: Date.now(), start: "2026-12-25", books: {}, log: [] };
try { st = Object.assign(st, JSON.parse(await fs.readFile(FILE, "utf8"))); } catch {}
for (const [k, cfg] of Object.entries(BOOKS)) st.books[k] = Object.assign({ usd: cfg.cap, peak: cfg.cap, open: [], orders: [], closed: [], curve: [], lossStreak: 0, pausedUntil: 0, lastBar: 0 }, st.books[k] || {}, { name: cfg.name, cap: cfg.cap, style: cfg.style, lev: cfg.lev, stopPct: cfg.stopPct || null, atrK: cfg.atrK || null, noTp: !!cfg.noTp, trail: cfg.trail || null });
const now = Date.now();
for (const bk of Object.values(st.books)) for (const p of bk.open) if (!p.rule) p.rule = p.t >= 1798688460000 ? bk.rule : "12/31 換版前舊規則"; // 補記每筆單是哪一版規則開的，成績才能分開算
const OLDHOLD = {};
for (const [k, cfg] of Object.entries(BOOKS)) if (cfg.rule && st.books[k].rule !== cfg.rule) { const bk = st.books[k], n = bk.orders.filter(o => !o.done).length; bk.orders.forEach(o => { if (!o.done) o.done = "規則換版撤單"; }); bk.open.forEach(p => { if (p.maxHold == null) p.maxHold = OLDHOLD[k] || 45 * D1; }); bk.rule = cfg.rule; st.log.unshift({ t: now, m: `${cfg.name}｜換成新規則（${cfg.rule}），撤掉舊規則掛單 ${n} 張，舊持倉照原止損與停利跑完` }); }
let bx = { symbols: [] }; try { bx = JSON.parse(await fs.readFile("bingx.json", "utf8")); } catch {}
const qvOf = Object.fromEntries((bx.symbols || []).map(s => [s.base, s.qv]));
const alts = MOCK ? ["ETH", "SOL", "XRP", "DOGE"] : (bx.symbols || []).filter(x => x.base !== "BTC" && !EXCLUDE.has(x.base) && !/NCCO|USD$|^\d/.test(x.base)).sort((a, b) => b.qv - a.qv).slice(0, 30).map(x => x.base);
const DATA = {};
const need = { BTC: ["4h", "1h", "15m"] }; for (const b of alts) need[b] = ["4h", "15m"];
for (const c of Object.values(BOOKS)) if (Array.isArray(c.sym)) for (const b of c.sym) need[b] = [...new Set([...(need[b] || ["1h", "15m"]), "4h"])];
for (const k of Object.values(st.books)) for (const p of [...k.open, ...k.orders]) if (!need[p.base]) need[p.base] = ["4h", "1h", "15m"];
for (const [b, ivs] of Object.entries(need)) { DATA[b] = {}; for (const iv of ivs) { try { DATA[b][iv] = (await kl(b, iv, iv === "15m" ? 400 : iv === "4h" ? 600 : 300)).filter(x => x.t + ({ "15m": M15, "1h": H1, "4h": H4 })[iv] <= now); } catch (e) { console.log("略過", b, iv, e.message); } await sleep(70); } }

const log = (m) => { st.log.unshift({ t: now, m }); };
// 實測來回成本＝手續費與滑價 0.15%＋當下買賣價差；抓不到就用分級成本（保守）
const COSTC = {};
async function realCost(base) {
  if (COSTC[base] != null) return COSTC[base];
  let c = tierCost(qvOf[base] || 0);
  if (!MOCK) try { const j = await getJSON(`https://open-api.bingx.com/openApi/swap/v2/quote/bookTicker?symbol=${base}-USDT`); const d = (j && j.data && (j.data.book_ticker || j.data)) || {}; const bid = +(d.bid_price ?? d.bidPrice), ask = +(d.ask_price ?? d.askPrice); if (bid > 0 && ask > bid) c = Math.max(0.0014, +(0.0015 + (ask - bid) / ((ask + bid) / 2)).toFixed(5)); } catch (e) {}
  else c = 0.002;
  return COSTC[base] = c;
}
const btcUp4 = () => { const B = (DATA.BTC && DATA.BTC["4h"]) || []; return B.length > 210 ? B.at(-1).c > emaLast(B.map(b => b.c), 200) : null; };
const sizeOf = (bk, cfg, entry, mul = 1, r = null) => { const riskUsd = bk.usd * RISK * mul, stopDist = r ?? entry * cfg.stopPct, qty = riskUsd / stopDist, notional = qty * entry; return { riskUsd: +riskUsd.toFixed(2), qty, notional: +notional.toFixed(2), margin: +(notional / cfg.lev).toFixed(2) }; };
const liqOf = (side, e, lev) => side === "long" ? e * (1 - 1 / lev + 0.005) : e * (1 + 1 / lev - 0.005);

function closePos(bk, cfg, p, x, why, tx) {
  const dir = p.side === "long" ? 1 : -1, part = p.left;
  const pnl = p.realized + dir * (x - p.e) * p.qty * part - p.cost * p.e * p.qty - (p.fund || 0); // 手續費在結束時一次扣（來回）；資金費率扣累計值
  bk.usd = +(bk.usd + pnl).toFixed(2); bk.peak = Math.max(bk.peak, bk.usd);
  const R = pnl / p.riskUsd;
  bk.closed.unshift({ id: p.id, base: p.base, side: p.side, kind: p.kind || "主單", e: p.e, x: +x, stop0: p.stop0, tp: p.tp, t: p.t, tx, why, pnl: +pnl.toFixed(2), R: +R.toFixed(2), fib: p.fib, snr: p.snr, lev: p.lev || cfg.lev, bal: bk.usd, flow: p.flow || null, rule: p.rule || null, fund: +(p.fund || 0).toFixed(2) });
  bk.closed = bk.closed.slice(0, 400);
  if (!p.kind) { bk.lossStreak = pnl < 0 ? bk.lossStreak + 1 : 0; }
  log(`${cfg.name}｜${p.base} ${p.side === "long" ? "多" : "空"}${p.kind ? "（" + p.kind + "）" : ""} ${why}：${pnl >= 0 ? "+" : ""}${pnl.toFixed(2)} 美元`);
}

// 資金費率：把每個結算點的實際費率乘上名目金額累計到持倉（多單付正費率、空單收）；抓不到就下一輪再補，不會漏也不會重複
if (!MOCK) {
  const FR = {};
  for (const bk of Object.values(st.books)) for (const p of bk.open) {
    if (now - (p.fundChk || 0) < 30 * 60e3) continue;
    if (!(p.base in FR)) { const j = await bget(`https://open-api.bingx.com/openApi/swap/v2/quote/fundingRate?symbol=${p.base}-USDT&limit=100`); FR[p.base] = j && j.code === 0 && Array.isArray(j.data) ? j.data : null; await sleep(70); }
    if (!FR[p.base]) continue;
    const from = p.fundT ?? p.t; let last = from;
    for (const x of FR[p.base]) { const t = +x.fundingTime, v = +x.fundingRate, m = +x.markPrice || p.mark || p.e; if (!(t > from && t <= now) || !isFinite(v)) continue; p.fund = (p.fund || 0) + (p.side === "long" ? 1 : -1) * v * m * p.qty * p.left; last = Math.max(last, t); }
    p.fundT = last; p.fundChk = now; if (p.fund != null) p.fund = +p.fund.toFixed(4);
  }
}
// 20 日強弱排名（每天一次）：成交額前 120 的小幣，取 20 日漲幅為正的前 10 名；回測是「全市場最強 10 名」，不是只在前 20 大裡排
if (Object.values(BOOKS).some(c => c.rsTop)) {
  const day = Math.floor(now / D1);
  if (!st.rs || st.rs.day !== day) {
    if (MOCK) st.rs = { day, top: alts.slice(0, 10), n: alts.length };
    else {
      const uni = (bx.symbols || []).filter(x => x.base !== "BTC" && !EXCLUDE.has(x.base) && !/NCCO|USD$|^\d/.test(x.base)).sort((a, b) => b.qv - a.qv).slice(0, 120).map(x => x.base), rets = [];
      for (let i = 0; i < uni.length && Date.now() - now < 45000; i += 8) await Promise.all(uni.slice(i, i + 8).map(async b => { try { const K = (await kl(b, "1d", 26)).filter(x => x.t + D1 <= now); if (K.length >= 21) rets.push([b, K.at(-1).c / K.at(-21).c - 1]); } catch (e) {} }));
      if (rets.length >= 60) { st.rs = { day, top: rets.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]), n: rets.length }; log(`強弱排名更新（${rets.length} 個幣）：20 日最強 ${st.rs.top.join("、") || "無（沒有幣上漲）"}`); }
      else console.log("強弱排名資料不足", rets.length);
    }
  }
}
for (const [key, cfg] of Object.entries(BOOKS)) {
  const bk = st.books[key];
  const coinsOf = Array.isArray(cfg.sym) ? cfg.sym : cfg.sym === "btc" ? ["BTC"] : cfg.slice ? alts.slice(cfg.slice[0], cfg.slice[1]) : alts;
  // 1) 逐根 15 分 K 推進：掛單成交、止損、TP1/2/3、時間到平倉
  const bases = [...new Set([...bk.orders.map(o => o.base), ...bk.open.map(p => p.base)])];
  for (const base of bases) {
    const bars = (DATA[base] && DATA[base]["15m"]) || [];
    for (const b of bars) {
      if (b.t <= (bk.lastBarOf || {})[base]) continue;
      // 掛單
      for (const o of bk.orders.filter(o => o.base === base && !o.done)) {
        if (b.t < o.t0) continue;
        if (b.t >= o.t0 + cfg.valid) { o.done = "過期"; continue; }
        if (o.side === "long" ? b.l <= o.price : b.h >= o.price) {
          o.done = "成交";
          const e = o.side === "long" ? Math.min(b.o, o.price) : Math.max(b.o, o.price);
          if (bk.open.filter(p => !p.kind).length >= cfg.maxOpen || bk.open.some(p => p.base === base && !p.kind)) { o.done = "滿倉略過"; continue; }
          const z = sizeOf(bk, cfg, e, o.mul || 1), dir = o.side === "long" ? 1 : -1, r = e * cfg.stopPct;
          const p = { id: o.id, base, side: o.side, rule: cfg.rule, e, t: b.t, stop: e - dir * r, stop0: e - dir * r, r, tp: [1, 2, 3].map(m => round(e + dir * m * r, e)), hit: 0, left: 1, realized: 0, qty: z.qty, riskUsd: z.riskUsd, notional: z.notional, margin: z.margin, liq: round(liqOf(o.side, e, cfg.lev), e), cost: await realCost(base), /* 12/28 修：限價單也用實測成本（原本用分級表，以太幣被記 0.40%，實測 0.15%） */ fib: o.fib, snr: o.snr };
          bk.open.push(p); log(`${cfg.name}｜${base} ${o.side === "long" ? "多" : "空"} 接到插針成交 @${round(e, e)}（斐波 ${o.fib}＋${o.snr}）`);
        }
      }
      // 持倉
      for (const p of [...bk.open.filter(p => p.base === base)]) {
        if (b.t < p.t) continue;
        const dir = p.side === "long" ? 1 : -1;
        if (b.t === p.t) { if (dir > 0 ? b.l <= p.stop : b.h >= p.stop) { closePos(bk, cfg, p, p.stop, "成交當根就碰止損", b.t + M15); bk.open = bk.open.filter(q => q !== p); } continue; }
        if (dir > 0 ? b.l <= p.stop : b.h >= p.stop) { const x = dir > 0 ? Math.min(b.o, p.stop) : Math.max(b.o, p.stop); closePos(bk, cfg, p, x, p.hit || p.beOn ? "保本出場" : (p.kind ? "套保單止損" : "止損"), b.t + M15); bk.open = bk.open.filter(q => q !== p); continue; }
        if (p.kind === "套保") { const tgt = p.tp[0]; if (dir > 0 ? b.h >= tgt : b.l <= tgt) { closePos(bk, cfg, p, tgt, "套保單停利", b.t + M15); bk.open = bk.open.filter(q => q !== p); continue; } if (b.t + M15 - p.t >= 3 * D1) { closePos(bk, cfg, p, b.c, "套保單到期", b.t + M15); bk.open = bk.open.filter(q => q !== p); } continue; }
        let done = false;
        while (p.hit < 3 && p.tp[p.hit] != null && (dir > 0 ? b.h >= p.tp[p.hit] : b.l <= p.tp[p.hit])) {
          const part = p.hit < 2 ? 1 / 3 : p.left, x = p.tp[p.hit];
          if (p.hit < 2) { p.realized += dir * (x - p.e) * p.qty * part; p.left = +(p.left - part).toFixed(6); p.hit++; if (p.hit === 1) p.stop = p.e; log(`${cfg.name}｜${base} 到 TP${p.hit}，平 1/3${p.hit === 1 ? "、止損移到成本" : ""}`); }
          else { p.hit = 3; closePos(bk, cfg, p, x, "TP3 全部出場", b.t + M15); bk.open = bk.open.filter(q => q !== p); done = true; break; }
        }
        if (done) continue;
        if (b.t + M15 - p.t >= (p.maxHold ?? cfg.maxHold)) { closePos(bk, cfg, p, b.c, "抱滿最長時間平倉", b.t + M15); bk.open = bk.open.filter(q => q !== p); continue; }
        if (p.be && !p.beOn && !p.hit && (dir > 0 ? b.h >= p.e + p.be * p.r : b.l <= p.e - p.be * p.r)) { p.beOn = true; p.stop = p.e; log(`${cfg.name}｜${base} 曾賺到 ${p.be}R，止損移到成本`); } // 下一根起生效，與回測一致
        p.curR = +((p.realized + dir * (b.c - p.e) * p.qty * p.left) / p.riskUsd).toFixed(2); p.mark = b.c;
      }
      bk.lastBarOf = Object.assign(bk.lastBarOf || {}, { [base]: b.t });
    }
  }
  // 不設停利的單：4 小時收盤跌破（空單：突破）前 N 根低點（高點）就市價出場
  for (const p of [...bk.open.filter(p => p.trail && !p.kind)]) {
    const B4 = ((DATA[p.base] || {})["4h"] || []).filter(b => b.t + H4 <= now), k = B4.length - 1; if (k < p.trail + 1) continue;
    const b = B4[k]; let lo = Infinity, hi = -Infinity; for (let j = k - p.trail; j < k; j++) { lo = Math.min(lo, B4[j].l); hi = Math.max(hi, B4[j].h); }
    p.trailPx = round(p.side === "long" ? lo : hi, b.c);
    if (b.t + H4 <= p.t || p.trailT === b.t) continue; p.trailT = b.t;
    if (p.side === "long" ? b.c < lo : b.c > hi) { const m = ((DATA[p.base] || {})["15m"] || []).at(-1); closePos(bk, cfg, p, m ? m.c : b.c, `4 小時收盤${p.side === "long" ? "跌破" : "突破"}前 ${p.trail} 根${p.side === "long" ? "低點" : "高點"}出場`, now); bk.open = bk.open.filter(q => q !== p); }
  }
  // 主單結束了，套保單跟著平
  for (const h of bk.open.filter(p => p.kind === "套保")) if (!bk.open.some(p => p.id === h.mainId)) { const bars = DATA[h.base]["15m"] || []; closePos(bk, cfg, h, bars.at(-1)?.c ?? h.e, "主單結束，套保一起平", now); bk.open = bk.open.filter(q => q !== h); }
  bk.orders = bk.orders.filter(o => !o.done || now - o.t0 < 3 * D1).slice(-200);

  // 2) 熔斷
  const dd = (bk.peak - bk.usd) / bk.peak;
  if ((bk.lossStreak >= 5 || dd >= 0.2) && bk.pausedUntil < now) { bk.pausedUntil = now + 3 * D1; bk.lossStreak = 0; bk.peak = bk.usd; /* 12/31：熔斷後從現值重新起算，與回測一致，避免永久停單 */ log(`${cfg.name}｜觸發熔斷（${dd >= 0.2 ? "回落 " + (dd * 100).toFixed(1) + "%" : "連虧 5 筆"}），停新單 3 天`); }
  bk.paused = bk.pausedUntil > now;

  // 3) 新掛單
  const htfIv = cfg.htf === H4 ? "4h" : "1h";
  bk.watch = [];
  for (const base of coinsOf) {
    const B = DATA[base] && DATA[base][htfIv]; if (!B || B.length < 120) continue;
    const { setups, info } = findSetups(B, base, cfg);
    if (info) bk.watch.push({ base, last: round(info.last), atr: info.atr, keys: info.keys.map(k => ({ p: round(k.p, info.last), kind: k.kind })), setups: setups.length });
    if (bk.paused) continue;
    for (const s of setups.filter(x => x.mkt)) {
      const id = `${key}-${base}-brk-${s.barT}`;
      if (bk.orders.some(o => o.id === id) || bk.open.some(p => p.id === id)) continue;
      const skip = why => { bk.orders.push({ id, base, side: s.side, price: round(s.price, s.last), t0: now, fib: s.fib, snr: s.snr, last: round(s.last), expires: now, done: why, mkt: true }); log(`${cfg.name}｜${base} 出現${s.side === "long" ? "向上" : "向下"}突破訊號，${why}，不進場`); };
      if (now - (s.barT + cfg.htf) > 40 * 60e3) { skip("訊號已超過 40 分鐘"); continue; }
      if (cfg.btcReg) { const up = btcUp4(); if (up == null || (s.side === "long") !== up) { skip("跟比特幣大方向相反"); continue; } }
      if (bk.open.filter(p => !p.kind).length >= cfg.maxOpen || bk.open.some(p => p.base === base && !p.kind)) { skip("持倉已滿或該幣已有單"); continue; }
      if (cfg.rsTop && !(st.rs && st.rs.top.includes(base))) { skip(`不在 20 日最強 ${cfg.rsTop} 名`); continue; }
      const cost = await realCost(base); if (cost > (cfg.maxCost || 1)) { skip(`實測成本 ${(cost * 100).toFixed(2)}% 太高`); continue; }
      const m15 = (DATA[base] && DATA[base]["15m"]) || [], e = m15.length ? m15.at(-1).c : s.price, dir = s.side === "long" ? 1 : -1, r = cfg.atrK ? cfg.atrK * s.atr : e * cfg.stopPct;
      if (!(r > 0)) continue;
      const lev = cfg.atrK ? Math.max(1, Math.min(cfg.lev, Math.floor(0.6 / (r / e)))) : cfg.lev; // 槓桿依止損距離自動調，強平價一定在止損外面
      const z = sizeOf(bk, cfg, e, 1, r); z.margin = +(z.notional / lev).toFixed(2);
      bk.orders.push({ id, base, side: s.side, price: round(e, e), t0: now, fib: s.fib, snr: s.snr, last: round(s.last), expires: now, done: "成交", mkt: true });
      bk.open.push({ id, base, side: s.side, e, t: m15.length ? m15.at(-1).t + M15 : now, stop: e - dir * r, stop0: e - dir * r, r, tp: cfg.noTp ? [] : [1, 2, 3].map(m => round(e + dir * m * r, e)), ...(cfg.trail ? { trail: cfg.trail } : {}), ...(cfg.be ? { be: cfg.be } : {}), rule: cfg.rule, hit: 0, left: 1, realized: 0, qty: z.qty, riskUsd: z.riskUsd, notional: z.notional, margin: z.margin, lev, liq: round(liqOf(s.side, e, lev), e), cost, fib: s.fib, snr: s.snr });
      log(`${cfg.name}｜${base} ${s.side === "long" ? "多" : "空"} 突破進場 @${round(e, e)}（${s.snr}；實測成本 ${(cost * 100).toFixed(2)}%）`);
    }
    for (const s of setups.filter(x => !x.mkt)) {
      const id = `${key}-${base}-${s.side}-${round(s.price, s.last)}`;
      if (bk.orders.some(o => o.id === id && (!o.done || now - o.t0 < cfg.valid)) || bk.open.some(p => p.id === id)) continue;
      if (bk.orders.filter(o => !o.done).length >= cfg.maxOpen * 2) break;
      bk.orders.push({ id, base, side: s.side, price: round(s.price, s.last), t0: now, fib: s.fib, snr: s.snr, last: round(s.last), expires: now + cfg.valid, stopPreview: round(s.price * (1 - (s.side === "long" ? 1 : -1) * cfg.stopPct), s.last) });
    }
  }

  // 4) 套保（比特幣長單）
  if (cfg.hedge) {
    const m15 = (DATA.BTC && DATA.BTC["15m"]) || [], h1 = (DATA.BTC && DATA.BTC["1h"]) || [];
    const last = m15.at(-1), a1 = h1.length > 20 ? atr(h1, 14).at(-1) : null;
    if (last && a1 > 0) for (const p of bk.open.filter(p => !p.kind && p.base === "BTC" && (p.curR ?? 0) >= 0.5 && !bk.open.some(h => h.mainId === p.id))) {
      const opp = p.side === "long" ? "res" : "sup", B4 = DATA.BTC["4h"] || [];
      const keys = B4.length > 50 ? msnr(B4, atr(B4, 14)) : [];
      const lv = keys.filter(k => k.kind === opp).find(k => p.side === "long" ? (last.h >= k.p && last.c < k.p && last.c < last.o) : (last.l <= k.p && last.c > k.p && last.c > last.o));
      if (!lv) continue;
      const side = p.side === "long" ? "short" : "long", dir = side === "long" ? 1 : -1, e = last.c;
      const stop = side === "short" ? last.h + 0.3 * a1 : last.l - 0.3 * a1, r = Math.abs(e - stop), qty = p.qty * p.left * 0.5;
      bk.open.push({ id: p.id + "-H" + last.t, mainId: p.id, kind: "套保", base: "BTC", side, e, t: last.t + M15, stop, stop0: stop, r, tp: [round(e + dir * 2 * r, e)], hit: 0, left: 1, realized: 0, qty, riskUsd: +(qty * r).toFixed(2), notional: +(qty * e).toFixed(2), margin: +(qty * e / cfg.lev).toFixed(2), liq: round(liqOf(side, e, cfg.lev), e), cost: await realCost("BTC"), fib: "—", snr: "碰到反向關鍵位＋15 分插針收回" });
      log(`比特幣長單｜開套保單（${side === "short" ? "空" : "多"}，主倉一半）@${round(e, e)}，保護 ${p.id}`);
    }
  }

  // 5) 統計與走勢
  const C = bk.closed.filter(x => x.kind === "主單"), n = C.length, w = C.filter(x => x.pnl > 0).length;
  const half = Math.floor(n / 2), avg = xs => xs.length ? +(xs.reduce((s, x) => s + x.R, 0) / xs.length).toFixed(2) : null;
  bk.stats = { n, win: n ? Math.round(w / n * 100) : 0, avgR: avg(C), sumUsd: +(bk.usd - cfg.cap).toFixed(2), ret: +((bk.usd / cfg.cap - 1) * 100).toFixed(2), maxDD: +(Math.max(0, ...bk.curve.map((c, i) => { const pk = Math.max(cfg.cap, ...bk.curve.slice(0, i + 1).map(z => z.usd)); return (pk - c.usd) / pk * 100; }))).toFixed(1), earlyAvgR: avg(C.slice(half)), lateAvgR: avg(C.slice(0, half)), hedges: bk.closed.filter(x => x.kind === "套保").length };
  const day = new Date(now + 8 * H1).toISOString().slice(0, 10);
  const unreal = bk.open.reduce((s, p) => s + (p.mark ? (p.side === "long" ? 1 : -1) * (p.mark - p.e) * p.qty * p.left : 0) - (p.fund || 0), 0);
  if (!bk.curve.length || bk.curve.at(-1).d !== day) bk.curve.push({ d: day, usd: bk.usd }); else bk.curve.at(-1).usd = bk.usd;
  bk.curve = bk.curve.slice(-400); bk.equity = +(bk.usd + unreal).toFixed(2);
}
const T = Object.values(st.books);
st.total = { cap: 10000, usd: +T.reduce((s, b) => s + b.usd, 0).toFixed(2), equity: +T.reduce((s, b) => s + (b.equity ?? b.usd), 0).toFixed(2), open: T.reduce((s, b) => s + b.open.length, 0), orders: T.reduce((s, b) => s + b.orders.filter(o => !o.done).length, 0) };
st.total.ret = +((st.total.equity / 10000 - 1) * 100).toFixed(2);
st.btc = DATA.BTC && DATA.BTC["15m"] ? { last: DATA.BTC["15m"].at(-1).c, spark: (DATA.BTC["1h"] || []).slice(-72).map(b => +b.c.toFixed(1)) } : st.btc;
// ───────── 主力偵測（自製）：量能倍數＋主動買賣＋未平倉＋大戶多空比 ─────────
// 資料：幣安合約公開統計（免金鑰）。雲端連不到時只記量能倍數（用 BingX K 線算）。評分公式與網頁「主力雷達」相同。
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
async function bget(url) { try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(5000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
function scoreFlow(k, oi, top, glob) {
  const C = k.slice(0, -1); if (C.length < 24) return null;
  const last = C.at(-1), prev = C.slice(-21, -1), avg = prev.reduce((s, x) => s + +x[7], 0) / prev.length;
  const h = C.slice(-4), vol = h.reduce((s, x) => s + +x[7], 0), buy = h.reduce((s, x) => s + +x[10], 0);
  const f = { rvol: avg ? +(+last[7] / avg).toFixed(2) : null, delta: vol ? +((2 * buy - vol) / vol * 100).toFixed(1) : 0, pchg: +((+last[4] / +C.at(-5)[4] - 1) * 100).toFixed(2), oiChg: null, topL: null, topChg: null, globL: null };
  if (oi && oi.length >= 5) f.oiChg = +((+oi.at(-1).sumOpenInterest / +oi.at(-5).sumOpenInterest - 1) * 100).toFixed(2);
  if (top && top.length >= 5) { f.topL = +(+top.at(-1).longAccount * 100).toFixed(1); f.topChg = +(f.topL - +top.at(-5).longAccount * 100).toFixed(2); }
  if (glob && glob.length) f.globL = +(+glob.at(-1).longAccount * 100).toFixed(1);
  return grade(f);
}
function grade(f) {
  const sg = Math.sign(f.pchg), mv = Math.abs(f.pchg) >= 0.3;
  let sc = clampN(f.delta / 15, -1, 1) * 35;
  if (f.oiChg != null && mv) sc += f.oiChg >= 0.5 ? sg * 25 : f.oiChg <= -0.5 ? sg * 8 : 0;
  if (f.topChg != null) sc += clampN(f.topChg / 1.5, -1, 1) * 20;
  if (f.topL != null && f.globL != null) sc += clampN((f.topL - f.globL) / 10, -1, 1) * 10;
  f.score = Math.round(clampN(sc * clampN(0.7 + 0.15 * (f.rvol || 1), 0.7, 1.25), -100, 100));
  f.state = !mv || f.oiChg == null || Math.abs(f.oiChg) < 0.5 ? "盤整" : f.oiChg > 0 ? (sg > 0 ? "新多進場" : "新空進場") : (sg > 0 ? "空單回補" : "多單平倉");
  return f;
}
async function flowOf(base) {
  const F = "https://fapi.binance.com", sy = base + "USDT";
  const [k, oi, top, glob] = await Promise.all([bget(`${F}/fapi/v1/klines?symbol=${sy}&interval=15m&limit=30`), bget(`${F}/futures/data/openInterestHist?symbol=${sy}&period=15m&limit=30`), bget(`${F}/futures/data/topLongShortPositionRatio?symbol=${sy}&period=15m&limit=30`), bget(`${F}/futures/data/globalLongShortAccountRatio?symbol=${sy}&period=15m&limit=30`)]);
  if (Array.isArray(k)) { const f = scoreFlow(k, oi, top, glob); if (f) f.src = "幣安"; return f; }
  return flowOKX(base);
}
// 備援：OKX 公開統計（5 分鐘一筆，取近 1 小時）＋ BingX K 線算價格與量能
async function flowOKX(base) {
  const O = "https://www.okx.com/api/v5/rubik/stat", q = `ccy=${base}&period=5m`;
  const [tv, oi, ls] = await Promise.all([bget(`${O}/taker-volume?${q}&instType=CONTRACTS`), bget(`${O}/contracts/open-interest-volume?${q}`), bget(`${O}/contracts/long-short-account-ratio?${q}`)]);
  const T = tv && tv.data, OI = oi && oi.data, LS = ls && ls.data; if (!T || T.length < 12) return null;
  const B = (DATA[base] && DATA[base]["15m"]) || []; if (B.length < 26) return null;
  const sell = T.slice(0, 12).reduce((s, x) => s + +x[1], 0), buy = T.slice(0, 12).reduce((s, x) => s + +x[2], 0);
  const f = { rvol: rvolOf(base, B.at(-1).t), delta: buy + sell ? +((buy - sell) / (buy + sell) * 100).toFixed(1) : 0, pchg: +((B.at(-1).c / B.at(-5).c - 1) * 100).toFixed(2), oiChg: OI && OI.length > 12 ? +((+OI[0][1] / +OI[12][1] - 1) * 100).toFixed(2) : null, topL: null, topChg: null, globL: LS && LS.length ? +(+LS[0][1] / (1 + +LS[0][1]) * 100).toFixed(1) : null, src: "OKX" };
  return grade(f);
}
function rvolOf(base, t) { const B = (DATA[base] && DATA[base]["15m"]) || [], i = B.findLastIndex(b => b.t <= t); if (i < 20) return null; const avg = B.slice(i - 20, i).reduce((s, b) => s + (b.v || 0), 0) / 20; return avg ? +((B[i].v || 0) / avg).toFixed(2) : null; }
if (!process.env.MOCK) {
  st.flowBTC = await flowOf("BTC"); st.flowSrc = st.flowBTC ? st.flowBTC.src + " 公開統計" : "雲端連不到幣安與 OKX，只記量能倍數";
  for (const bk of Object.values(st.books)) for (const p of bk.open) if (!p.flow && now - p.t < 2 * H1) { const f = await flowOf(p.base); p.flow = f ? { ...f, at: now } : { rvol: rvolOf(p.base, p.t), at: now }; }
  console.log("主力快照", st.flowSrc, JSON.stringify(st.flowBTC));
}
await realCost("BTC"); for (const b of alts.slice(0, 20)) if (COSTC[b] == null && (Date.now() - now) < 60000) await realCost(b); // 每輪記錄實測成本，網頁與會議可查
st.costs = COSTC; st.btcUp = btcUp4();
// ───────── 暴漲雷達（12/31 董事長指示：追忽然暴漲的小幣）：先只偵測與紙上追蹤，不下單 ─────────
// 條件寫死：24 小時漲幅 ≥20% 且 24 小時成交額 ≥300 萬美元；同一個幣 3 天內只記一次；記下偵測價，之後 1／4／24／72 小時各量一次漲跌
if (!MOCK) try {
  const T = await getJSON("https://open-api.bingx.com/openApi/swap/v2/quote/ticker");
  const rows = (T.data || []).filter(x => /-USDT$/.test(x.symbol)).map(x => { const last = +x.lastPrice; return { base: x.symbol.replace(/-USDT$/, ""), last, qv: +(x.quoteVolume || 0) || (+x.volume || 0) * last, chg: +x.priceChangePercent }; }).filter(x => x.base !== "BTC" && !EXCLUDE.has(x.base) && !/NCCO|USD$/.test(x.base) && x.last > 0);
  const by = Object.fromEntries(rows.map(x => [x.base, x])); st.pumps = st.pumps || [];
  for (const p of st.pumps) { const x = by[p.base]; if (!x || now - p.t0 > 7 * D1) continue; p.last = x.last; p.hi = Math.max(p.hi, x.last); p.lo = Math.min(p.lo, x.last); for (const [k, ms] of [["r1h", H1], ["r4h", H4], ["r24h", D1], ["r72h", 3 * D1]]) if (p[k] == null && now - p.t0 >= ms) p[k] = +((x.last / p.px0 - 1) * 100).toFixed(2); }
  for (const x of rows) if (x.chg >= 20 && x.qv >= 3e6 && !st.pumps.some(p => p.base === x.base && now - p.t0 < 3 * D1)) { st.pumps.unshift({ base: x.base, t0: now, px0: x.last, chg0: +x.chg.toFixed(1), qv0: Math.round(x.qv), hi: x.last, lo: x.last, last: x.last, top20: alts.slice(0, 20).includes(x.base), top30: alts.includes(x.base), rs: !!(st.rs && st.rs.top.includes(x.base)) }); log(`暴漲雷達｜${x.base} 24 小時漲 ${x.chg.toFixed(1)}%、成交額 ${(x.qv / 1e6).toFixed(1)} 百萬美元（只記錄追蹤，不下單）`); }
  // 六關會審第 4、5 關（圖表、風控）：只用偵測當下已收盤的 4 小時 K 線；風控有否決權。只影響紙上決策，不影響下單
  let left = 6;
  for (const p of st.pumps) if (!p.ta && now - p.t0 < 2 * D1 && left-- > 0) try {
    const B = (await kl(p.base, "4h", 200)).filter(b => b.t + H4 <= p.t0), i = B.length - 1; if (i < 40) { p.ta = { no: ["K 線太少（上市不到一週）"], ok: false }; continue; }
    let a = 0; for (let k = i - 13; k <= i; k++) a += Math.max(B[k].h - B[k].l, Math.abs(B[k].h - B[k - 1].c), Math.abs(B[k].l - B[k - 1].c)); a /= 14;
    let q1 = 0, q0 = 0; for (let k = i - 5; k <= i; k++) q1 += B[k].v * B[k].c; for (let k = i - 25; k <= i - 6; k++) q0 += B[k].v * B[k].c;
    const vr = q0 > 0 ? +((q1 / 6) / (q0 / 20)).toFixed(1) : null, sd = +(3 * a / p.px0 * 100).toFixed(1), cost = await realCost(p.base), no = [];
    if (cost > 0.003) no.push(`成本 ${(cost * 100).toFixed(2)}% 太高`); if (st.btcUp !== true) no.push("比特幣不在均線上方"); if (sd > 30) no.push(`止損要放到 ${sd}%，太遠`);
    p.ta = { vr, sd, stop: +(p.px0 * (1 - sd / 100)).toPrecision(5), cost: +(cost * 100).toFixed(2), ok: !no.length, no, seat: p.chg0 >= 30 && vr >= 3 && (p.top30 ?? alts.includes(p.base)) && st.btcUp === true && cost <= 0.003 };
  } catch (e) { console.log("六關圖表略過", p.base, e.message); }
  // 第 6 關決策由調查員寫在 pumps.json；從看到決策的那一刻才開始計成績
  try { const PJ = JSON.parse(await fs.readFile("pumps.json", "utf8")); for (const p of st.pumps) {
    const w = (PJ.items || []).find(x => x.base === p.base && x.t0 === p.t0), age = w && now - Date.parse(w.decidedAt || 0);
    if (w && w.decision && !p.tD && age >= 0 && age < 2 * H1 && by[p.base]) Object.assign(p, { tD: now, pxD: by[p.base].last, dec: w.decision });
    if (p.tD && by[p.base]) for (const [k, ms] of [["d4h", H4], ["d24h", D1], ["d72h", 3 * D1]]) if (p[k] == null && now - p.tD >= ms) p[k] = +((by[p.base].last / p.pxD - 1) * 100).toFixed(2);
  } } catch (e) { console.log("六關決策略過", e.message); }
  st.pumps = st.pumps.filter(p => now - p.t0 < 30 * D1).slice(0, 150);
} catch (e) { console.log("暴漲雷達失敗", e.message); }
st.alts = alts;
st.log = st.log.slice(0, 120);
st.updated = new Date(now).toISOString();
await fs.writeFile(FILE, JSON.stringify(st));
// 給網頁圖表用的真實 K 線（BTC＋所有有持倉／掛單／近 3 天成交的幣）
{
  const used = new Set(["BTC"]);
  for (const b of Object.values(st.books)) { b.open.forEach(p => used.add(p.base)); b.orders.filter(o => !o.done).forEach(o => used.add(o.base)); b.closed.filter(c => now - c.tx < 3 * D1).forEach(c => used.add(c.base)); }
  const K = { updated: st.updated, coins: {} };
  const pack = (a, n) => (a || []).slice(-n).map(b => [b.t, +b.o.toPrecision(7), +b.h.toPrecision(7), +b.l.toPrecision(7), +b.c.toPrecision(7), Math.round(b.v || 0)]);
  for (const base of used) if (DATA[base]) K.coins[base] = { "15m": pack(DATA[base]["15m"], 200), "1h": pack(DATA[base]["1h"], 150), ...(base === "BTC" ? { "4h": pack(DATA[base]["4h"], 120) } : {}) };
  await fs.writeFile(FILE.replace(/v2\.json$/, "v2k.json"), JSON.stringify(K));
}
console.log("v2 完成", JSON.stringify(st.total), Object.entries(st.books).map(([k, b]) => `${k}:${b.usd} 掛${b.orders.filter(o => !o.done).length} 持${b.open.length} 結${b.closed.length}`).join(" "));
