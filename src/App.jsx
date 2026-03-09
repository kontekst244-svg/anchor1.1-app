import { useState, useEffect, useCallback, useRef } from "react";

/* ═══════════════════════════════════════════════════════════
   ANCHOR v5 — Settings + AI Trainer + Premium Design
   ═══════════════════════════════════════════════════════════ */

const SK = "__anchor_v5";
const ld = () => { try { return JSON.parse(localStorage.getItem(SK)); } catch { return null; } };
const sv = d => { try { localStorage.setItem(SK, JSON.stringify(d)); } catch {} };
const td = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 8);

const INIT = {
  name: "", bed: "23:00", streak: 0, pause: 0, freezes: 0, level: 1,
  coins: 0, day: td(),
  anchors: { sleep: false, food: false, screen: false, focus: false },
  focusTask: "", tmrwTask: "",
  battery: 100, maxBat: 100, debt: { sleep: 0, act: 0 },
  activity: null, weekHist: [], sessions: [], tasks: [], done: [],
  shopOwned: ["t_void"], rewards: [
    { id: "r1", name: "1 час Instagram", price: 80 },
    { id: "r2", name: "Вечер за сериалом", price: 150 },
    { id: "r3", name: "Заказать еду", price: 120 },
    { id: "r4", name: "День без задач", price: 200 },
  ],
  checkins: [], stress: false, quiet: false,
  onboarded: false, sprintDur: 20, breakDur: 5,
  trainerChat: [], // {role,text}
};

const useApp = () => {
  const [s, ss] = useState(() => ld() || INIT);
  useEffect(() => { sv(s); }, [s]);
  const u = useCallback(p => ss(v => ({ ...v, ...(typeof p === "function" ? p(v) : p) })), []);
  return [s, u];
};

// ─── Activities ───
const ACTS = [
  { id: "st", n: "Растяжка", w: "🏠", t: "5-10 мин", d: "easy", b: 5 },
  { id: "sq", n: "Приседания", w: "🏠", t: "5 мин", d: "easy", b: 5 },
  { id: "yg", n: "Йога", w: "🏠", t: "15 мин", d: "mid", b: 10 },
  { id: "dn", n: "Танцы", w: "🏠", t: "10 мин", d: "easy", b: 8 },
  { id: "hw", n: "Тренировка", w: "🏠", t: "20 мин", d: "mid", b: 12 },
  { id: "wk", n: "Прогулка", w: "🌳", t: "20 мин", d: "easy", b: 8 },
  { id: "rn", n: "Бег", w: "🌳", t: "30 мин", d: "hard", b: 15 },
  { id: "bk", n: "Велосипед", w: "🌳", t: "30 мин", d: "mid", b: 12 },
  { id: "sw", n: "Плавание", w: "🌳", t: "40 мин", d: "mid", b: 15 },
  { id: "tm", n: "Спорт с друзьями", w: "🌳", t: "60 мин", d: "hard", b: 20 },
];
const getActs = bat => { let p = bat < 65 ? ACTS.filter(a => a.d === "easy") : bat < 80 ? ACTS.filter(a => a.d !== "hard") : [...ACTS]; return p.sort(() => Math.random() - .5).slice(0, 3); };

const calcBat = s => {
  let b = 100, mx = 100;
  if (!s.anchors.sleep) b -= 10; if (!s.anchors.food) b -= 10; if (!s.anchors.screen) b -= 5;
  if (!s.activity) b -= 5; if (s.stress) b -= 10; if (!s.quiet) b -= 5;
  if (s.tasks.filter(t => (new Date() - new Date(t.created)) / 864e5 > 3).length > 0) b -= 5;
  if (s.debt.sleep >= 3) { mx = 80; b -= 20; } else if (s.debt.sleep >= 2) { mx = 90; b -= 15; } else if (s.debt.sleep >= 1) b -= 10;
  if (s.debt.act >= 3) { mx = Math.min(mx, 90); b -= 10; }
  if (s.anchors.sleep) b += 17; if (s.activity) b += (s.activity.b || 10); if (s.anchors.food) b += 5;
  return { battery: Math.round(Math.max(50, Math.min(mx, b))), maxBat: mx };
};

const tCol = t => t.color === "red" ? "var(--rd)" : t.color === "yellow" ? "var(--yw)" : "var(--gn)";
const tCost = t => { let c = t.color === "red" ? 20 : t.color === "yellow" ? 10 : 3; if (t.emo) c += 5; return c; };

const SHOP_THEMES = [
  { id: "t_void", name: "Void", price: 0, g: "linear-gradient(135deg,#0a0b12,#12141f)" },
  { id: "t_neon", name: "Neon City", price: 150, g: "linear-gradient(135deg,#0a0020,#001a1a)" },
  { id: "t_ember", name: "Ember", price: 200, g: "linear-gradient(135deg,#1a0a02,#0a0604)" },
  { id: "t_arctic", name: "Arctic", price: 180, g: "linear-gradient(135deg,#020810,#04101a)" },
  { id: "t_matrix", name: "Matrix", price: 250, g: "linear-gradient(135deg,#001000,#000a04)" },
];
const SHOP_GAMES = [
  { id: "g_snake", n: "🐍 Змейка", d: "В перерывах", price: 0, has: true },
  { id: "g_tetris", n: "🧱 Тетрис", d: "Скоро", price: 300, lock: true },
  { id: "g_mem", n: "🧠 Memory", d: "Скоро", price: 250, lock: true },
];
const SHOP_FEATS = [
  { id: "f_stats", n: "📊 Статистика", d: "Графики за 30 дней", price: 300 },
  { id: "f_export", n: "📤 Экспорт", d: "CSV выгрузка", price: 400 },
  { id: "f_sprint", n: "⚡ Свои спринты", d: "5-60 мин", price: 250 },
  { id: "f_sounds", n: "🔊 Звуки", d: "Lo-fi, дождь, камин", price: 200 },
];

const PH = ["Не мотивация. Система.", "Мозг не хочет? Тело начнёт.", "Маленький шаг > большой план.",
  "4 якоря. В любой шторм.", "Дисциплина = свобода.", "Фокус, не контроль.",
  "Прогресс > перфекционизм.", "Начни. Остальное подтянется.", "Один день за раз."];

const HN = {
  sleep: { t: "Сон", d: "Лёг вовремя?", h: "Лёг вовремя = +17% батареи. Сбитый сон — корень 80% проблем." },
  food: { t: "Еда", d: "2+ приёма до 18:00", h: "Еда только вечером = -10% завтра. Стабильная глюкоза = стабильный мозг." },
  screen: { t: "Экран", d: "Мало экрана после 21", h: "Голубой свет убивает сон. -5% завтра." },
  focus: { t: "Фокус", d: "Одна задача", h: "Одна. Если сделаешь только её — день не зря." },
};

// ─── CSS with premium design ───
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700;800&family=DM+Sans:wght@300;400;500;600;700;800&display=swap');
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
:root{--bg:#07080d;--c1:rgba(14,16,24,.85);--c2:rgba(21,24,34,.9);--bd:rgba(255,255,255,.06);--tx:#e4e6f0;--dm:#4a4f68;--ac:#ff5530;--ne:#00d4f5;--gd:#ffc830;--gn:#00d870;--rd:#ff2040;--pr:#a070ff;--yw:#ffb020}
body{background:var(--bg);color:var(--tx);font-family:'DM Sans',sans-serif}
input,textarea{font-family:'DM Sans',sans-serif}input::placeholder{color:var(--dm)}
.m{font-family:'JetBrains Mono',monospace}
.cd{background:var(--c1);border:1px solid var(--bd);border-radius:16px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
.cd:active{transform:scale(.98);transition:transform .1s}
.glow{box-shadow:0 0 24px rgba(255,85,48,.08)}
@keyframes fU{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
@keyframes cF{0%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-180%) scale(1.3)}}
@keyframes sU{from{transform:translateY(100%)}to{transform:translateY(0)}}
@keyframes gl{0%,100%{opacity:.6}50%{opacity:1}}
@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
.ai{animation:fU .3s ease both}.d1{animation-delay:.04s}.d2{animation-delay:.08s}.d3{animation-delay:.12s}.d4{animation-delay:.16s}.d5{animation-delay:.2s}
.btn{border:none;cursor:pointer;font-family:'DM Sans',sans-serif;font-weight:600;transition:all .15s}
.btn:active{transform:scale(.96)}
`;

// ─── Micro SVG Icons ───
const Z = 20;
const Ic = {
  Moon: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  Fork: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3m0 0v7"/></svg>,
  Scr: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>,
  Tgt: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
  Chk: (sz=16) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{width:sz,height:sz}}><polyline points="20 6 9 17 4 12"/></svg>,
  Pls: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{width:16,height:16}}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  X: (sz=18) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{width:sz,height:sz}}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Play: () => <svg viewBox="0 0 24 24" fill="currentColor" style={{width:13,height:13}}><polygon points="6 3 20 12 6 21"/></svg>,
  Timer: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:16,height:16}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  Swd: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><path d="m14.5 17.5 3 3 4-4-3-3M3 21l4.5-4.5M13 7l-5 5 7 7 5-5z"/></svg>,
  Coin: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:17,height:17}}><circle cx="12" cy="12" r="8"/><path d="M12 8v8m-3-4h6"/></svg>,
  Shop: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>,
  Chat: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><path d="m3 21 1.9-5.7a8.5 8.5 0 1 1 3.8 3.8z"/></svg>,
  Home: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>,
  Info: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:15,height:15}}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4m0-4h.01"/></svg>,
  Zap: () => <svg viewBox="0 0 24 24" fill="currentColor" style={{width:14,height:14}}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10"/></svg>,
  Run: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><circle cx="17" cy="4" r="2"/><path d="m15 21-3-6-4 3V12l5-3 3 4 4-1"/></svg>,
  Gear: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:Z,height:Z}}><circle cx="12" cy="12" r="3"/><path d="M12 1v2m0 18v2m-9-11h2m18 0h2m-3.3-6.7-1.4 1.4M5.7 18.3l-1.4 1.4m0-13.4 1.4 1.4m11.3 11.3 1.4 1.4"/></svg>,
  Send: () => <svg viewBox="0 0 24 24" fill="currentColor" style={{width:18,height:18}}><path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z"/></svg>,
};

// ─── Shared Components ───
const Bat = ({ lv, mx, big }) => {
  const w = big ? 170 : 100, h = big ? 26 : 14;
  const colors = lv > 60 ? { fill: "#00d870", glow: "rgba(0,216,112,.4)", dim: "rgba(0,216,112,.7)" } : lv > 35 ? { fill: "#ffb020", glow: "rgba(255,176,32,.4)", dim: "rgba(255,176,32,.7)" } : { fill: "#ff2040", glow: "rgba(255,32,64,.4)", dim: "rgba(255,32,64,.7)" };
  return <div style={{ width: w }}>
    <div style={{ width: "100%", height: h, border: "1px solid rgba(255,255,255,.1)", borderRadius: 5, position: "relative", overflow: "hidden", background: "rgba(21,24,34,.9)" }}>
      {mx < 100 && <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: `${100 - mx}%`, background: "rgba(255,32,64,.06)", borderLeft: "1px dashed rgba(255,32,64,.15)" }} />}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${lv}%`, background: `linear-gradient(90deg, ${colors.dim}, ${colors.fill})`, borderRadius: 3, transition: "width .5s ease", boxShadow: `0 0 12px ${colors.glow}, inset 0 1px 0 rgba(255,255,255,.2)` }} />
    </div>
    <div className="m" style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "var(--dm)", marginTop: 2 }}><span style={{ color: colors.fill }}>{lv}%</span>{mx < 100 && <span style={{ color: "#ff2040" }}>макс {mx}%</span>}</div>
  </div>;
};

const CoinPop = ({ n, x }) => <div style={{ position: "fixed", top: "36%", left: "50%", zIndex: 1800, textAlign: "center", pointerEvents: "none", animation: "cF 1.3s ease forwards" }}><div className="m" style={{ fontSize: 42, fontWeight: 800, color: "var(--gd)", textShadow: "0 0 20px #ffc83040" }}>+{n}</div>{x && <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ac)" }}>{x}</div>}</div>;

const Modal = ({ children, onClose }) => <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 1500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={onClose}><div className="cd ai" style={{ padding: 22, maxWidth: 340, width: "100%" }} onClick={e => e.stopPropagation()}>{children}</div></div>;

const Sheet = ({ children, onClose }) => <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 1500, display: "flex", alignItems: "flex-end" }}><div style={{ background: "var(--bg)", borderRadius: "20px 20px 0 0", padding: "18px 16px 32px", width: "100%", maxWidth: 430, margin: "0 auto", animation: "sU .25s ease" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>{typeof onClose === "function" && <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--dm)", cursor: "pointer", marginLeft: "auto" }}>{Ic.X(16)}</button>}</div>{children}</div></div>;

// ─── Snake ───
const Snake = ({ onClose, onScore }) => {
  const ref = useRef(null); const [sc, setSc] = useState(0); const [over, setOver] = useState(false);
  const dir = useRef({ x: 1, y: 0 }); const ivr = useRef(null); const tch = useRef(null);
  useEffect(() => { const c = ref.current; if (!c) return; const ctx = c.getContext("2d"); const G = 20, W = 15, H = 15; c.width = W * G; c.height = H * G; let sn = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }]; let fd = { x: 10, y: 7 }; let s = 0; const pl = () => { fd = { x: Math.floor(Math.random() * W), y: Math.floor(Math.random() * H) }; }; const dr = () => { ctx.fillStyle = "#07080d"; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = "#ff5530"; ctx.shadowBlur = 8; ctx.shadowColor = "#ff5530"; ctx.beginPath(); ctx.arc(fd.x * G + G / 2, fd.y * G + G / 2, G / 2 - 2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; sn.forEach((p, i) => { ctx.fillStyle = i === 0 ? "#00d4f5" : `rgba(0,212,245,${1 - i / sn.length * .6})`; if (i === 0) { ctx.shadowBlur = 5; ctx.shadowColor = "#00d4f5"; } ctx.fillRect(p.x * G + 1, p.y * G + 1, G - 2, G - 2); ctx.shadowBlur = 0; }); }; const tick = () => { const d = dir.current; const h = { x: sn[0].x + d.x, y: sn[0].y + d.y }; if (h.x < 0 || h.x >= W || h.y < 0 || h.y >= H || sn.some(p => p.x === h.x && p.y === h.y)) { setOver(true); onScore(s); return; } sn.unshift(h); if (h.x === fd.x && h.y === fd.y) { s++; setSc(s); pl(); } else sn.pop(); dr(); }; dr(); ivr.current = setInterval(tick, 120); return () => clearInterval(ivr.current); }, []);
  useEffect(() => { const h = e => { const d = dir.current; if ((e.key === "ArrowUp" || e.key === "w") && d.y === 0) dir.current = { x: 0, y: -1 }; if ((e.key === "ArrowDown" || e.key === "s") && d.y === 0) dir.current = { x: 0, y: 1 }; if ((e.key === "ArrowLeft" || e.key === "a") && d.x === 0) dir.current = { x: -1, y: 0 }; if ((e.key === "ArrowRight" || e.key === "d") && d.x === 0) dir.current = { x: 1, y: 0 }; }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }, []);
  return <div style={{ position: "fixed", inset: 0, background: "#07080dee", zIndex: 2000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }} onTouchStart={e => { tch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }} onTouchEnd={e => { if (!tch.current) return; const dx = e.changedTouches[0].clientX - tch.current.x, dy = e.changedTouches[0].clientY - tch.current.y, d = dir.current; if (Math.abs(dx) > Math.abs(dy)) { if (dx > 20 && d.x === 0) dir.current = { x: 1, y: 0 }; if (dx < -20 && d.x === 0) dir.current = { x: -1, y: 0 }; } else { if (dy > 20 && d.y === 0) dir.current = { x: 0, y: 1 }; if (dy < -20 && d.y === 0) dir.current = { x: 0, y: -1 }; } }}>
    <div style={{ display: "flex", justifyContent: "space-between", width: 300, marginBottom: 8 }}><span className="m" style={{ color: "var(--ne)", fontSize: 15 }}>Score: {sc}</span><button onClick={() => { clearInterval(ivr.current); onClose(); }} style={{ background: "none", border: "none", color: "var(--dm)", cursor: "pointer" }}>{Ic.X()}</button></div>
    <canvas ref={ref} style={{ borderRadius: 10, border: "1px solid var(--bd)" }} />{over && <div style={{ marginTop: 12, textAlign: "center" }}><div className="m" style={{ color: "var(--ac)", fontSize: 18, fontWeight: 700 }}>Game Over!</div><div style={{ color: "var(--gd)", fontSize: 13, marginTop: 4 }}>+{sc * 2} монет</div><button onClick={onClose} className="btn" style={{ marginTop: 10, padding: "8px 22px", borderRadius: 10, background: "var(--ac)", color: "#fff", fontSize: 14 }}>OK</button></div>}
  </div>;
};

// ─── Sprint Mode ───
const Sprint = ({ sp, s, u, onDone, onSnake }) => {
  const { task, sprintMins, sprints, breakMins } = sp;
  const [ph, setPh] = useState("sprint"); const [cur, setCur] = useState(1);
  const [tl, setTl] = useState(sprintMins * 60); const [bl, setBl] = useState(breakMins * 60);
  const [cp, setCp] = useState(null); const iv = useRef(null);
  useEffect(() => { if (ph === "sprint" && tl > 0) { iv.current = setInterval(() => setTl(t => t - 1), 1000); return () => clearInterval(iv.current); } if (ph === "sprint" && tl <= 0) { const cr = Math.random() < .2; let c = 10 + Math.floor(Math.random() * 16); if (cr) c *= 2; u({ coins: s.coins + c, sessions: [...s.sessions, { d: td(), dur: sprintMins }] }); setCp({ n: c, x: cr ? "CRIT x2!" : null }); setTimeout(() => setCp(null), 1400); if (cur >= sprints) { setTimeout(() => { const cost = tCost(task); const lt = Math.random() < .15; const lb = lt ? 25 + Math.floor(Math.random() * 25) : 0; u({ tasks: s.tasks.filter(t => t.id !== task.id), done: [...s.done, { ...task, at: td() }], coins: s.coins + c + task.coins + lb, battery: Math.max(10, s.battery - cost) }); setPh("done"); }, 1500); } else setTimeout(() => { setPh("break"); setBl(breakMins * 60); }, 1500); } }, [ph, tl]);
  useEffect(() => { if (ph === "break" && bl > 0) { iv.current = setInterval(() => setBl(t => t - 1), 1000); return () => clearInterval(iv.current); } if (ph === "break" && bl <= 0) { setCur(c => c + 1); setTl(sprintMins * 60); setPh("sprint"); } }, [ph, bl]);
  const fmt = sec => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  const total = ph === "sprint" ? sprintMins * 60 : breakMins * 60; const now = ph === "sprint" ? tl : bl;
  const prog = 1 - now / total; const circ = 2 * Math.PI * 105;
  if (ph === "done") return <div style={{ position: "fixed", inset: 0, background: "var(--bg)", zIndex: 2000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 28 }}><div style={{ fontSize: 40 }}>🏆</div><h2 className="m" style={{ fontSize: 24, fontWeight: 800, color: "var(--gn)", marginTop: 10 }}>ВЫПОЛНЕНО</h2><p style={{ fontSize: 14, marginTop: 6 }}>{task.title}</p><p className="m" style={{ color: "var(--gd)", fontSize: 17, fontWeight: 700, marginTop: 10 }}>+{task.coins} бонус</p><button onClick={onDone} className="btn" style={{ marginTop: 24, padding: "14px 44px", borderRadius: 14, background: "var(--gn)", color: "#fff", fontSize: 16, boxShadow: "0 0 24px #00d87020" }}>Отлично!</button></div>;
  return <div style={{ position: "fixed", inset: 0, background: "var(--bg)", zIndex: 2000, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 20 }}>
    {cp && <CoinPop n={cp.n} x={cp.x} />}
    <div className="m" style={{ fontSize: 11, color: "var(--dm)", letterSpacing: 2, textTransform: "uppercase" }}>{ph === "sprint" ? `Спринт ${cur}/${sprints}` : "Перерыв"}</div>
    <div style={{ fontSize: 12, color: "var(--dm)", marginTop: 4, marginBottom: 16 }}>{task.title}</div>
    <div style={{ position: "relative", width: 230, height: 230 }}>
      <svg width="230" height="230" style={{ transform: "rotate(-90deg)" }}><circle cx="115" cy="115" r="105" stroke="var(--c2)" strokeWidth="5" fill="none" /><circle cx="115" cy="115" r="105" stroke={ph === "sprint" ? "var(--ac)" : "var(--ne)"} strokeWidth="5" fill="none" strokeDasharray={circ} strokeDashoffset={circ * (1 - prog)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s linear", filter: `drop-shadow(0 0 6px ${ph === "sprint" ? "#ff553025" : "#00d4f525"})` }} /></svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}><div className="m" style={{ fontSize: 44, fontWeight: 800, letterSpacing: -2, color: ph === "sprint" ? "var(--tx)" : "var(--ne)" }}>{fmt(now)}</div></div>
    </div>
    {ph === "break" && <div style={{ marginTop: 16, textAlign: "center" }}><p style={{ color: "var(--ne)", fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Встань. Вода. Потянись.</p><button onClick={onSnake} className="btn" style={{ padding: "8px 18px", borderRadius: 8, background: "var(--c1)", border: "1px solid var(--bd)", color: "var(--ne)", fontSize: 12 }}>🐍 Змейка</button></div>}
    {ph === "sprint" && <button onClick={() => { clearInterval(iv.current); onDone(); }} className="btn" style={{ marginTop: 20, padding: "8px 18px", borderRadius: 8, background: "transparent", border: "1px solid var(--bd)", color: "var(--dm)", fontSize: 11 }}>Остановить</button>}
  </div>;
};

// ─── Onboarding ───
const Onboard = ({ onDone }) => {
  const [st, setSt] = useState(0); const [nm, setNm] = useState(""); const [bd, setBd] = useState("23:00"); const [tk, setTk] = useState("");
  const btn = (ok, fn, txt, col) => <button onClick={fn} disabled={!ok} className="btn" style={{ marginTop: 24, padding: "14px 48px", borderRadius: 16, background: ok ? (col || "var(--ac)") : "var(--c2)", color: "#fff", fontSize: 16, opacity: ok ? 1 : .4, boxShadow: ok ? `0 0 24px ${col || "var(--ac)"}25` : "none" }}>{txt}</button>;
  const sc = [
    <div key={0} className="ai" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 32, textAlign: "center", background: "radial-gradient(circle at 50% 30%, #ff553010, transparent 70%)" }}><div style={{ width: 64, height: 64, borderRadius: "50%", background: "linear-gradient(135deg, var(--ac), #ff8040)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 24, boxShadow: "0 0 40px #ff553030" }}><Ic.Zap /></div><h1 className="m" style={{ fontSize: 36, fontWeight: 800, color: "var(--ac)" }}>ANCHOR</h1><p style={{ color: "var(--dm)", fontSize: 15, marginTop: 10, maxWidth: 260, lineHeight: 1.5 }}>Система стабилизации для мозга, которому сложно.</p>{btn(true, () => setSt(1), "Начать")}</div>,
    <div key={1} className="ai" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 28 }}><span style={{ color: "var(--dm)", fontSize: 11 }}>1/3</span><h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 8, marginBottom: 20 }}>Как тебя зовут?</h2><input value={nm} onChange={e => setNm(e.target.value)} placeholder="Имя" autoFocus style={{ background: "var(--c1)", border: "1px solid var(--bd)", borderRadius: 14, padding: "14px 20px", fontSize: 18, color: "var(--tx)", width: "100%", maxWidth: 260, outline: "none", textAlign: "center" }} />{btn(nm.trim(), () => setSt(2), "Далее")}</div>,
    <div key={2} className="ai" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 28 }}><span style={{ color: "var(--dm)", fontSize: 11 }}>2/3</span><h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 8, marginBottom: 20 }}>Целевое время сна</h2><input type="time" value={bd} onChange={e => setBd(e.target.value)} className="m" style={{ background: "var(--c1)", border: "1px solid var(--bd)", borderRadius: 14, padding: "14px 20px", fontSize: 30, color: "var(--ne)", fontWeight: 700, outline: "none" }} />{btn(true, () => setSt(3), "Далее")}</div>,
    <div key={3} className="ai" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: 28, textAlign: "center" }}><span style={{ color: "var(--dm)", fontSize: 11 }}>3/3</span><h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 8, marginBottom: 20 }}>Одна задача на сегодня</h2><p style={{ color: "var(--ne)", fontSize: 11, marginBottom: 16, opacity: .6 }}>Примеры: «3 поста», «Макет», «Созвон»</p><input value={tk} onChange={e => setTk(e.target.value)} placeholder="Главное на сегодня..." style={{ background: "var(--c1)", border: "1px solid var(--bd)", borderRadius: 14, padding: "14px 20px", fontSize: 15, color: "var(--tx)", width: "100%", maxWidth: 280, outline: "none", textAlign: "center" }} />{btn(tk.trim(), () => onDone({ name: nm.trim(), bed: bd, focusTask: tk.trim(), onboarded: true, battery: 85, maxBat: 100 }), "Поехали!", "var(--gn)")}</div>,
  ];
  return <div style={{ background: "var(--bg)", minHeight: "100vh" }}>{sc[st]}</div>;
};

// ─── Settings Page ───
const Settings = ({ s, u, onClose }) => {
  return <div style={{ position: "fixed", inset: 0, background: "var(--bg)", zIndex: 1600, padding: "20px 16px", overflowY: "auto" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
      <h2 style={{ fontSize: 20, fontWeight: 800 }}>Настройки</h2>
      <button onClick={onClose} className="btn" style={{ background: "none", color: "var(--dm)" }}>{Ic.X()}</button>
    </div>

    {/* Profile */}
    <div className="cd" style={{ padding: 16, marginBottom: 12 }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--ne)", marginBottom: 12 }}>Профиль</h3>
      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: "var(--dm)", display: "block", marginBottom: 4 }}>Имя</label>
        <input value={s.name} onChange={e => u({ name: e.target.value })} style={{ width: "100%", background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 14px", fontSize: 14, color: "var(--tx)", outline: "none" }} />
      </div>
      <div>
        <label style={{ fontSize: 11, color: "var(--dm)", display: "block", marginBottom: 4 }}>Целевое время сна</label>
        <input type="time" value={s.bed} onChange={e => u({ bed: e.target.value })} className="m" style={{ background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 14px", fontSize: 18, color: "var(--ne)", fontWeight: 700, outline: "none" }} />
      </div>
    </div>

    {/* Sprint settings */}
    <div className="cd" style={{ padding: 16, marginBottom: 12 }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--ac)", marginBottom: 12 }}>Спринты</h3>
      <div style={{ display: "flex", gap: 12, marginBottom: 10 }}>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: 11, color: "var(--dm)", display: "block", marginBottom: 4 }}>Длительность спринта (мин)</label>
          <input type="number" min={5} max={60} value={s.sprintDur} onChange={e => u({ sprintDur: Math.max(5, Math.min(60, +e.target.value)) })} className="m" style={{ width: "100%", background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 14px", fontSize: 18, color: "var(--ac)", fontWeight: 700, outline: "none" }} />
        </div>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: 11, color: "var(--dm)", display: "block", marginBottom: 4 }}>Перерыв (мин)</label>
          <input type="number" min={1} max={30} value={s.breakDur} onChange={e => u({ breakDur: Math.max(1, Math.min(30, +e.target.value)) })} className="m" style={{ width: "100%", background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 14px", fontSize: 18, color: "var(--ne)", fontWeight: 700, outline: "none" }} />
        </div>
      </div>
      <p style={{ fontSize: 11, color: "var(--dm)" }}>По умолчанию: 20 мин работы, 5 мин перерыв</p>
    </div>

    {/* Stats */}
    <div className="cd" style={{ padding: 16, marginBottom: 12 }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--gd)", marginBottom: 12 }}>Статистика</h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <div style={{ background: "var(--c2)", borderRadius: 10, padding: 12, textAlign: "center" }}><div className="m" style={{ fontSize: 22, fontWeight: 800, color: "var(--ac)" }}>{s.streak}</div><div style={{ fontSize: 10, color: "var(--dm)" }}>Стрик</div></div>
        <div style={{ background: "var(--c2)", borderRadius: 10, padding: 12, textAlign: "center" }}><div className="m" style={{ fontSize: 22, fontWeight: 800, color: "var(--gd)" }}>{s.coins}</div><div style={{ fontSize: 10, color: "var(--dm)" }}>Монеты</div></div>
        <div style={{ background: "var(--c2)", borderRadius: 10, padding: 12, textAlign: "center" }}><div className="m" style={{ fontSize: 22, fontWeight: 800, color: "var(--gn)" }}>{s.done.length}</div><div style={{ fontSize: 10, color: "var(--dm)" }}>Задач выполнено</div></div>
        <div style={{ background: "var(--c2)", borderRadius: 10, padding: 12, textAlign: "center" }}><div className="m" style={{ fontSize: 22, fontWeight: 800, color: "var(--ne)" }}>{s.sessions.length}</div><div style={{ fontSize: 10, color: "var(--dm)" }}>Сессий</div></div>
      </div>
    </div>

    {/* Reset */}
    <div className="cd" style={{ padding: 16 }}>
      <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--rd)", marginBottom: 8 }}>Сброс</h3>
      <p style={{ fontSize: 11, color: "var(--dm)", marginBottom: 12 }}>Удалить все данные и начать сначала. Это необратимо.</p>
      <button onClick={() => { if (confirm("Точно сбросить ВСЕ данные?")) { window[SK] = null; window.location.reload(); } }} className="btn" style={{ width: "100%", padding: "12px", borderRadius: 10, background: "var(--rd)15", border: "1px solid var(--rd)", color: "var(--rd)", fontSize: 13 }}>Сбросить все данные</button>
    </div>
  </div>;
};

// ─── AI Trainer with Claude API ───
const TrainerTab = ({ s, u }) => {
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const chatRef = useRef(null);

  const getContext = () => {
    const sess = s.sessions.filter(x => x.d === td()).length;
    const cnt = Object.values(s.anchors).filter(Boolean).length;
    const hang = s.tasks.filter(t => (new Date() - new Date(t.created)) / 864e5 > 3).length;
    return `Данные пользователя ${s.name}: Батарея: ${s.battery}% (макс ${s.maxBat}%). Стрик: ${s.streak} дней. Уровень: ${s.level}. Монеты: ${s.coins}. Якорей закрыто сегодня: ${cnt}/4 (сон:${s.anchors.sleep?"да":"нет"}, еда:${s.anchors.food?"да":"нет"}, экран:${s.anchors.screen?"да":"нет"}, фокус:${s.anchors.focus?"да":"нет"}). Сессий сегодня: ${sess}. Активных задач: ${s.tasks.length}. Задач висящих 3+ дня: ${hang}. Сон-долг: ${s.debt.sleep} дн. Активность-долг: ${s.debt.act} дн. Активность сегодня: ${s.activity ? s.activity.n : "нет"}. Стресс вчера: ${s.stress ? "да" : "нет"}. Фокус-задача: "${s.focusTask}".`;
  };

  const sendMessage = async () => {
    if (!msg.trim() || loading) return;
    const userMsg = msg.trim();
    setMsg("");
    const newChat = [...s.trainerChat, { role: "user", text: userMsg }];
    u({ trainerChat: newChat });
    setLoading(true);

    try {
      const messages = [
        { role: "user", content: `Ты — AI-тренер в приложении ANCHOR для человека с СДВГ. Твой стиль: прямой, слегка ироничный, без мотивационной ваты. Используй данные пользователя для конкретных рекомендаций. Отвечай коротко (2-4 предложения). Говори на русском.\n\n${getContext()}\n\nСообщение пользователя: ${userMsg}` }
      ];
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, messages })
      });
      const data = await response.json();
      const aiText = data.content?.[0]?.text || "Не удалось получить ответ. Попробуй ещё раз.";
      u({ trainerChat: [...newChat, { role: "ai", text: aiText }] });
    } catch (e) {
      u({ trainerChat: [...newChat, { role: "ai", text: "Ошибка соединения. Проверь интернет и попробуй снова." }] });
    }
    setLoading(false);
  };

  // Auto-scroll
  useEffect(() => { chatRef.current?.scrollTo(0, chatRef.current.scrollHeight); }, [s.trainerChat, loading]);

  // Initial context messages if chat is empty
  const contextMsgs = [];
  if (s.trainerChat.length === 0) {
    const sess = s.sessions.filter(x => x.d === td()).length;
    const cnt = Object.values(s.anchors).filter(Boolean).length;
    contextMsgs.push({ role: "ai", text: `Батарея ${s.battery}%. ${s.battery > 70 ? "Хороший заряд — бери серьёзные задачи." : s.battery > 50 ? "Средний. Жёлтые и зелёные задачи." : "Низкий. Только зелёные и отдых."}` });
    if (s.debt.sleep > 1) contextMsgs.push({ role: "ai", text: `Сон-долг: ${s.debt.sleep} дн. Потолок снижен. Ложись вовремя.` });
    if (sess === 0) contextMsgs.push({ role: "ai", text: "Ни одной сессии. Начни один спринт." });
    if (cnt < 2) contextMsgs.push({ role: "ai", text: "Якоря пустые. Сон и еда — минимум." });
    if (!s.activity) contextMsgs.push({ role: "ai", text: "Активность? Даже 5 минут растяжки = бустер дофамина." });
  }

  const allMsgs = s.trainerChat.length === 0 ? contextMsgs : s.trainerChat;

  return <div style={{ padding: "14px 12px 108px", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
    <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 12 }}>AI-тренер</h2>

    {/* Chat */}
    <div ref={chatRef} style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, marginBottom: 12, maxHeight: "calc(100vh - 200px)" }}>
      {allMsgs.map((m, i) => (
        <div key={i} style={{ display: "flex", gap: 8, flexDirection: m.role === "user" ? "row-reverse" : "row" }} className={`ai d${Math.min(i + 1, 5)}`}>
          {m.role === "ai" && <div style={{ width: 28, height: 28, borderRadius: 14, background: "linear-gradient(135deg, var(--pr), var(--ac))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 0 10px #a070ff15" }}><Ic.Zap /></div>}
          <div style={{ maxWidth: "80%", padding: "10px 14px", borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px", background: m.role === "user" ? "var(--ac)15" : "var(--c1)", border: `1px solid ${m.role === "user" ? "var(--ac)20" : "var(--bd)"}` }}>
            <p style={{ fontSize: 13, lineHeight: 1.55 }}>{m.text}</p>
          </div>
        </div>
      ))}
      {loading && <div style={{ display: "flex", gap: 8 }}><div style={{ width: 28, height: 28, borderRadius: 14, background: "var(--pr)", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic.Zap /></div><div className="cd" style={{ padding: "10px 14px" }}><div style={{ display: "flex", gap: 4 }}><div style={{ width: 6, height: 6, borderRadius: 3, background: "var(--dm)", animation: "gl 1s infinite" }} /><div style={{ width: 6, height: 6, borderRadius: 3, background: "var(--dm)", animation: "gl 1s infinite .2s" }} /><div style={{ width: 6, height: 6, borderRadius: 3, background: "var(--dm)", animation: "gl 1s infinite .4s" }} /></div></div></div>}
    </div>

    {/* Input */}
    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
      <input value={msg} onChange={e => setMsg(e.target.value)} placeholder="Спроси тренера..." onKeyDown={e => e.key === "Enter" && sendMessage()}
        style={{ flex: 1, background: "var(--c1)", border: "1px solid var(--bd)", borderRadius: 14, padding: "12px 16px", fontSize: 14, color: "var(--tx)", outline: "none" }} />
      <button onClick={sendMessage} disabled={loading || !msg.trim()} className="btn" style={{ width: 44, height: 44, borderRadius: 14, background: msg.trim() ? "var(--ac)" : "var(--c2)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", opacity: msg.trim() ? 1 : .4 }}><Ic.Send /></button>
    </div>
  </div>;
};

// ─── Home ───
const HomeTab = ({ s, u, onCk }) => {
  const [tip, setTip] = useState(null); const [cp, setCp] = useState(null);
  const [ph] = useState(() => PH[Math.floor(Math.random() * PH.length)]);
  const [acts] = useState(() => getActs(s.battery));
  const cnt = Object.values(s.anchors).filter(Boolean).length;
  const icons = { sleep: Ic.Moon, food: Ic.Fork, screen: Ic.Scr, focus: Ic.Tgt };
  const cols = { sleep: "var(--pr)", food: "var(--gn)", screen: "var(--ne)", focus: "var(--ac)" };
  const toggle = k => { const on = !s.anchors[k]; const na = { ...s.anchors, [k]: on }; const nc = Object.values(na).filter(Boolean).length; let b = 0; if (on && nc === 4) b = 20; else if (on && nc === 3) b = 10; u({ anchors: na, coins: s.coins + b }); if (b) { setCp(b); setTimeout(() => setCp(null), 1400); } };
  const doAct = a => { u({ activity: a, battery: Math.min(s.maxBat, s.battery + a.b), coins: s.coins + 10 }); setCp(10); setTimeout(() => setCp(null), 1400); };
  const endDay = () => { const c = Object.values(s.anchors).filter(Boolean).length; const ok = c >= 3; const h = [...s.weekHist, { d: s.day, n: c, ok }].slice(-30); let str = ok ? s.streak + 1 : s.streak, p = ok ? 0 : s.pause + 1, fr = s.freezes; if (!ok && fr > 0) { fr--; p = 0; } if (c === 4) fr = Math.min(fr + 1, 3); const lv = str >= 90 ? 5 : str >= 45 ? 4 : str >= 21 ? 3 : str >= 7 ? 2 : 1; const nd = { sleep: s.anchors.sleep ? Math.max(0, s.debt.sleep - 1) : s.debt.sleep + 1, act: s.activity ? Math.max(0, s.debt.act - 1) : s.debt.act + 1 }; const ns = { ...s, anchors: { sleep: false, food: false, screen: false, focus: false }, debt: nd, activity: null, stress: false, quiet: false }; const { battery: nb, maxBat: nm } = calcBat(ns); u({ day: td(), anchors: { sleep: false, food: false, screen: false, focus: false }, focusTask: s.tmrwTask || s.focusTask, tmrwTask: "", streak: str, pause: p, freezes: fr, level: lv, weekHist: h, battery: nb, maxBat: nm, debt: nd, activity: null, stress: false, quiet: false, trainerChat: [] }); };

  return <div style={{ padding: "14px 12px 108px", minHeight: "100vh" }}>
    {tip && <Modal onClose={() => setTip(null)}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}><span style={{ color: "var(--ne)", fontWeight: 700 }}>{HN[tip].t}</span></div><p style={{ fontSize: 13, lineHeight: 1.6 }}>{HN[tip].h}</p></Modal>}
    {cp && <CoinPop n={cp} />}
    <div className="ai" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div><h1 style={{ fontSize: 22, fontWeight: 800 }}>{s.name || "Мой день"}</h1><p style={{ color: "var(--dm)", fontSize: 11, marginTop: 2, fontStyle: "italic" }}>{ph}</p></div>
      <div className="m" style={{ display: "flex", alignItems: "center", gap: 4, color: "var(--gd)", fontWeight: 700, fontSize: 15 }}><Ic.Coin />{s.coins}</div>
    </div>
    <div className="cd ai d1 glow" style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", marginTop: 12 }}>
      <div className="m" style={{ fontSize: 32, fontWeight: 800, color: "var(--ac)", lineHeight: 1 }}>{s.streak}</div>
      <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{s.streak === 0 ? "Начни стрик" : "дн. подряд"}</div><div style={{ fontSize: 10, color: "var(--dm)" }}>Ур.{s.level} · ❄️{s.freezes}</div></div>
      <Bat lv={s.battery} mx={s.maxBat} />
    </div>
    <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
      {["sleep", "food", "screen", "focus"].map((k, i) => { const on = s.anchors[k]; const Icon = icons[k]; const c = cols[k]; return <div key={k} className={`cd ai d${i + 1}`} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 12px", borderLeft: `3px solid ${on ? c : "transparent"}`, background: on ? `${c}08` : "var(--c1)", transition: "all .2s" }}>
        <button onClick={() => toggle(k)} className="btn" style={{ width: 38, height: 38, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", background: on ? c : "var(--c2)", color: on ? "#fff" : "var(--dm)", border: on ? "none" : "1px solid var(--bd)", boxShadow: on ? `0 0 12px ${c}20` : "none", flexShrink: 0 }}>{on ? Ic.Chk() : <Icon />}</button>
        <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{HN[k].t}</div><div style={{ fontSize: 10, color: "var(--dm)" }}>{k === "focus" && s.focusTask ? s.focusTask : HN[k].d}</div></div>
        <button onClick={() => setTip(k)} style={{ background: "none", border: "none", color: "var(--dm)", cursor: "pointer" }}><Ic.Info /></button>
      </div>; })}
    </div>
    <div style={{ marginTop: 10 }}><div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}><span style={{ fontSize: 11, color: "var(--dm)" }}>Якоря</span><span className="m" style={{ fontSize: 11, fontWeight: 700, color: cnt >= 3 ? "var(--gn)" : "var(--tx)" }}>{cnt}/4</span></div><div style={{ height: 3, background: "var(--c2)", borderRadius: 2, overflow: "hidden" }}><div style={{ height: "100%", width: `${cnt / 4 * 100}%`, background: cnt >= 3 ? "var(--gn)" : "var(--ac)", borderRadius: 2, transition: "width .4s" }} /></div></div>
    <div className="ai d4" style={{ marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}><Ic.Run /><span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, color: "var(--ne)" }}>Активность</span>{s.activity && <span style={{ fontSize: 10, color: "var(--gn)", marginLeft: "auto" }}>+{s.activity.b}%</span>}</div>
      {s.activity ? <div className="cd" style={{ padding: "10px 12px", borderLeft: "3px solid var(--gn)" }}><div style={{ fontSize: 13, fontWeight: 600 }}>{s.activity.n} ✓</div></div>
        : <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 3 }}>{acts.map(a => <div key={a.id} className="cd" onClick={() => doAct(a)} style={{ minWidth: 110, padding: "10px 12px", cursor: "pointer" }}><div style={{ fontSize: 12, fontWeight: 600 }}>{a.n}</div><div style={{ fontSize: 10, color: "var(--dm)", marginTop: 3 }}>{a.w} {a.t}</div><div className="m" style={{ fontSize: 11, color: "var(--gn)", marginTop: 4 }}>+{a.b}%</div></div>)}</div>}
    </div>
    <div style={{ display: "flex", gap: 5, justifyContent: "center", marginTop: 12 }}>{[...Array(7)].map((_, i) => { const e = s.weekHist[s.weekHist.length - 7 + i]; return <div key={i} style={{ width: 6, height: 6, borderRadius: 3, background: !e ? "var(--c2)" : e.ok ? "var(--gn)" : "var(--rd)" }} />; })}</div>
    <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
      <button onClick={onCk} className="btn" style={{ flex: 1, padding: "10px", borderRadius: 12, background: "var(--pr)", color: "#fff", fontSize: 12, boxShadow: "0 0 12px #a070ff15" }}>Вечерний чекин</button>
      <button onClick={endDay} className="btn" style={{ flex: 1, padding: "10px", borderRadius: 12, background: "var(--c2)", color: "var(--dm)", border: "1px solid var(--bd)", fontSize: 12 }}>Завершить день ⟳</button>
    </div>
  </div>;
};

// ─── Work ───
const WorkTab = ({ s, u, onSprint }) => {
  const [nt, setNt] = useState(""); const [nc, setNc] = useState("green"); const [ne, setNe] = useState(false); const [timer, setTimer] = useState(true);
  const [cp, setCp] = useState(null); const [tm, setTm] = useState(null); const [hrs, setHrs] = useState(1); const [mins, setMins] = useState(0);
  const add = () => { if (!nt.trim()) return; const coins = nc === "red" ? 30 + Math.floor(Math.random() * 21) : nc === "yellow" ? 15 + Math.floor(Math.random() * 16) : 5 + Math.floor(Math.random() * 11); u({ tasks: [...s.tasks, { id: uid(), title: nt.trim(), color: nc, emo: ne, timer, coins, created: td() }] }); setNt(""); setNe(false); };
  const quick = id => { const t = s.tasks.find(x => x.id === id); if (!t) return; const cost = tCost(t); const lt = Math.random() < .15; const lb = lt ? 20 + Math.floor(Math.random() * 20) : 0; const total = t.coins + lb; u({ tasks: s.tasks.filter(x => x.id !== id), done: [...s.done, { ...t, at: td() }], coins: s.coins + total, battery: Math.max(10, s.battery - cost) }); setCp({ n: total, x: lt ? "LOOT!" : null }); setTimeout(() => setCp(null), 1400); };
  const go = () => { onSprint({ task: tm, totalMins: hrs * 60 + mins, sprintMins: s.sprintDur || 20, sprints: Math.max(1, Math.ceil((hrs * 60 + mins) / (s.sprintDur || 20))), breakMins: s.breakDur || 5 }); setTm(null); };
  const colors = [{ v: "green", l: "Лёгкая", c: "var(--gn)", cost: "3%" }, { v: "yellow", l: "Средняя", c: "var(--yw)", cost: "10%" }, { v: "red", l: "Тяжёлая", c: "var(--rd)", cost: "20%" }];

  return <div style={{ padding: "14px 12px 108px", minHeight: "100vh" }}>
    {cp && <CoinPop n={cp.n} x={cp.x} />}
    {tm && <Modal onClose={() => setTm(null)}>
      <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Сколько времени?</h3>
      <p style={{ color: "var(--dm)", fontSize: 11, marginBottom: 14 }}>{tm.title}</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", alignItems: "center", marginBottom: 10 }}>
        <div style={{ textAlign: "center" }}><input type="number" min={0} max={8} value={hrs} onChange={e => setHrs(+e.target.value)} className="m" style={{ width: 50, background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 8, padding: "8px", fontSize: 24, color: "var(--ne)", textAlign: "center", outline: "none" }} /><div style={{ fontSize: 10, color: "var(--dm)", marginTop: 2 }}>ч</div></div>
        <span className="m" style={{ fontSize: 22, color: "var(--dm)" }}>:</span>
        <div style={{ textAlign: "center" }}><input type="number" min={0} max={59} step={5} value={mins} onChange={e => setMins(+e.target.value)} className="m" style={{ width: 50, background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 8, padding: "8px", fontSize: 24, color: "var(--ne)", textAlign: "center", outline: "none" }} /><div style={{ fontSize: 10, color: "var(--dm)", marginTop: 2 }}>мин</div></div>
      </div>
      <div style={{ display: "flex", gap: 6 }}><button onClick={() => setTm(null)} className="btn" style={{ flex: 1, padding: 10, borderRadius: 10, background: "var(--c2)", color: "var(--dm)", border: "1px solid var(--bd)", fontSize: 12 }}>Отмена</button><button onClick={go} className="btn" style={{ flex: 1, padding: 10, borderRadius: 10, background: "var(--ac)", color: "#fff", fontSize: 12, fontWeight: 700 }}>Старт!</button></div>
    </Modal>}
    <div className="ai" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <h1 style={{ fontSize: 20, fontWeight: 800 }}>Работа</h1>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}><Bat lv={s.battery} mx={s.maxBat} /><div className="m" style={{ color: "var(--gd)", fontWeight: 700, fontSize: 14 }}>{s.coins}</div></div>
    </div>
    <div className="cd ai d1" style={{ padding: 12, marginBottom: 14 }}>
      <input value={nt} onChange={e => setNt(e.target.value)} placeholder="Новая задача..." onKeyDown={e => e.key === "Enter" && add()} style={{ width: "100%", background: "transparent", border: "none", fontSize: 13, color: "var(--tx)", outline: "none", marginBottom: 8 }} />
      <div style={{ display: "flex", gap: 4, alignItems: "center", flexWrap: "wrap" }}>
        {colors.map(b => <button key={b.v} onClick={() => setNc(b.v)} className="btn" style={{ padding: "4px 10px", borderRadius: 14, border: `1.5px solid ${nc === b.v ? b.c : "var(--bd)"}`, background: nc === b.v ? b.c + "15" : "transparent", color: nc === b.v ? b.c : "var(--dm)", fontSize: 11 }}>{b.l}</button>)}
        <button onClick={() => setNe(!ne)} className="btn" style={{ padding: "4px 9px", borderRadius: 14, border: `1.5px solid ${ne ? "var(--pr)" : "var(--bd)"}`, background: ne ? "var(--pr)15" : "transparent", color: ne ? "var(--pr)" : "var(--dm)", fontSize: 11 }}>😰</button>
        <button onClick={() => setTimer(!timer)} className="btn" style={{ padding: "4px 9px", borderRadius: 14, border: `1.5px solid ${timer ? "var(--ne)" : "var(--bd)"}`, background: timer ? "var(--ne)15" : "transparent", color: timer ? "var(--ne)" : "var(--dm)", fontSize: 11, display: "flex", alignItems: "center", gap: 3 }}><Ic.Timer />{timer ? "⏱" : "✓"}</button>
        <button onClick={add} className="btn" style={{ marginLeft: "auto", width: 28, height: 28, borderRadius: 8, background: "var(--ac)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic.Pls /></button>
      </div>
    </div>
    {s.tasks.map(t => { const cost = tCost(t); const low = s.battery - cost < 20; return <div key={t.id} className="cd" style={{ padding: "10px 12px", marginBottom: 6, display: "flex", alignItems: "center", gap: 9, borderLeft: `3px solid ${tCol(t)}`, opacity: low ? .45 : 1 }}>
      {t.timer ? <button onClick={() => setTm(t)} className="btn" style={{ width: 26, height: 26, borderRadius: 7, background: tCol(t), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Ic.Play /></button>
        : <button onClick={() => quick(t.id)} className="btn" style={{ width: 26, height: 26, borderRadius: 13, border: `1.5px solid ${tCol(t)}`, background: "transparent", color: tCol(t), display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{Ic.Chk(12)}</button>}
      <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{t.title}{t.emo ? " 😰" : ""}{t.timer ? " ⏱" : ""}</div><div style={{ display: "flex", gap: 6, marginTop: 2 }}><span className="m" style={{ fontSize: 10, color: "var(--gd)" }}>+{t.coins}</span><span className="m" style={{ fontSize: 10, color: tCol(t) }}>-{cost}%</span></div></div>
      {low && <span style={{ fontSize: 9, color: "var(--rd)" }}>⚡</span>}
    </div>; })}
    {s.tasks.length === 0 && <div style={{ textAlign: "center", padding: "32px 14px", color: "var(--dm)" }}><p>Нет задач.</p></div>}
    {s.done.filter(t => t.at === td()).length > 0 && <><h3 style={{ fontSize: 10, color: "var(--dm)", margin: "14px 0 4px", textTransform: "uppercase", letterSpacing: 1 }}>Выполнено</h3>{s.done.filter(t => t.at === td()).map((t, i) => <div key={i} style={{ padding: "5px 12px", fontSize: 11, color: "var(--dm)", textDecoration: "line-through" }}>{t.title} <span style={{ color: "var(--gd)" }}>+{t.coins}</span></div>)}</>}
  </div>;
};

// ─── Shop ───
const ShopTab = ({ s, u }) => {
  const [pop, setPop] = useState(null); const [nr, setNr] = useState(""); const [np, setNp] = useState("");
  const buy = (id, price, name) => { if (s.shopOwned.includes(id) || s.coins < price) return; u({ coins: s.coins - price, shopOwned: [...s.shopOwned, id] }); setPop(name); setTimeout(() => setPop(null), 1200); };
  const buyR = r => { if (s.coins < r.price) return; u({ coins: s.coins - r.price }); setPop(r.name); setTimeout(() => setPop(null), 1200); };
  const addR = () => { if (!nr.trim() || !np) return; u({ rewards: [...s.rewards, { id: uid(), name: nr.trim(), price: +np }] }); setNr(""); setNp(""); };

  return <div style={{ padding: "14px 12px 108px", minHeight: "100vh" }}>
    {pop && <div style={{ position: "fixed", top: "40%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 1800, background: "linear-gradient(135deg, var(--gn), #00a060)", padding: "14px 28px", borderRadius: 14, boxShadow: "0 0 30px #00d87030", animation: "fU .3s ease" }}><div style={{ fontSize: 17, fontWeight: 800, color: "#fff" }}>ЗАСЛУЖЕНО!</div><div style={{ fontSize: 12, color: "#fffc" }}>{pop}</div></div>}
    <div className="ai" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}><h1 style={{ fontSize: 20, fontWeight: 800 }}>Магазин</h1><div className="m" style={{ color: "var(--gd)", fontWeight: 700, fontSize: 17 }}>{s.coins} 🪙</div></div>

    <h3 style={{ fontSize: 10, fontWeight: 700, color: "var(--pr)", textTransform: "uppercase", letterSpacing: 2, margin: "0 0 6px" }}>Темы</h3>
    <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 6, marginBottom: 12 }}>
      {SHOP_THEMES.map(t => { const own = s.shopOwned.includes(t.id) || t.price === 0; return <div key={t.id} onClick={() => buy(t.id, t.price, t.name)} className="cd" style={{ minWidth: 100, padding: "10px 12px", cursor: own ? "default" : "pointer", opacity: !own && s.coins < t.price ? .35 : 1 }}><div style={{ width: "100%", height: 20, borderRadius: 6, background: t.g, marginBottom: 6 }} /><div style={{ fontSize: 12, fontWeight: 700 }}>{t.name}</div><div className="m" style={{ fontSize: 10, marginTop: 4, color: own ? "var(--gn)" : "var(--gd)" }}>{own ? "✓" : t.price}</div></div>; })}
    </div>

    <h3 style={{ fontSize: 10, fontWeight: 700, color: "var(--ne)", textTransform: "uppercase", letterSpacing: 2, margin: "0 0 6px" }}>Мини-игры</h3>
    <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 6, marginBottom: 12 }}>
      {SHOP_GAMES.map(g => <div key={g.id} className="cd" style={{ minWidth: 100, padding: "10px 12px", opacity: g.lock ? .3 : 1 }}><div style={{ fontSize: 12, fontWeight: 700 }}>{g.n}</div><div style={{ fontSize: 10, color: "var(--dm)", marginTop: 3 }}>{g.d}</div><div className="m" style={{ fontSize: 10, marginTop: 4, color: g.has ? "var(--gn)" : "var(--gd)" }}>{g.has ? "✓" : g.lock ? `${g.price} 🔒` : "0"}</div></div>)}
    </div>

    <h3 style={{ fontSize: 10, fontWeight: 700, color: "var(--ac)", textTransform: "uppercase", letterSpacing: 2, margin: "0 0 6px" }}>Апгрейды</h3>
    {SHOP_FEATS.map(f => { const own = s.shopOwned.includes(f.id); return <div key={f.id} onClick={() => buy(f.id, f.price, f.n)} className="cd" style={{ padding: "10px 12px", marginBottom: 6, display: "flex", alignItems: "center", gap: 10, cursor: own ? "default" : "pointer", opacity: !own && s.coins < f.price ? .35 : 1 }}><div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{f.n}</div><div style={{ fontSize: 10, color: "var(--dm)", marginTop: 2 }}>{f.d}</div></div><div className="m" style={{ fontSize: 12, fontWeight: 700, color: own ? "var(--gn)" : "var(--gd)" }}>{own ? "✓" : f.price}</div></div>; })}

    <h3 style={{ fontSize: 10, fontWeight: 700, color: "var(--gd)", textTransform: "uppercase", letterSpacing: 2, margin: "14px 0 6px" }}>Награды себе</h3>
    {s.rewards.map(r => <div key={r.id} className="cd" style={{ padding: "9px 12px", marginBottom: 5, display: "flex", alignItems: "center", gap: 8, borderLeft: "3px solid var(--gd)" }}><div style={{ flex: 1, fontSize: 13 }}>{r.name}</div><button onClick={() => buyR(r)} className="btn m" style={{ padding: "5px 12px", borderRadius: 8, fontSize: 12, background: s.coins >= r.price ? "var(--gd)" : "var(--c2)", color: s.coins >= r.price ? "#000" : "var(--dm)" }}>{r.price}</button><button onClick={() => u({ rewards: s.rewards.filter(x => x.id !== r.id) })} style={{ background: "none", border: "none", color: "var(--dm)", cursor: "pointer", fontSize: 10 }}>✕</button></div>)}
    <div className="cd" style={{ padding: 12, marginTop: 4 }}><input value={nr} onChange={e => setNr(e.target.value)} placeholder='Награда ("1ч инсты", "Пицца")' style={{ width: "100%", background: "transparent", border: "none", fontSize: 12, color: "var(--tx)", outline: "none", marginBottom: 6 }} /><div style={{ display: "flex", gap: 5, alignItems: "center" }}><input type="number" value={np} onChange={e => setNp(e.target.value)} placeholder="$" className="m" style={{ width: 60, background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 6, padding: "5px 8px", fontSize: 12, color: "var(--gd)", outline: "none" }} /><button onClick={addR} className="btn" style={{ marginLeft: "auto", padding: "5px 14px", borderRadius: 6, background: "var(--gd)", color: "#000", fontSize: 12 }}>+</button></div></div>
  </div>;
};

// ─── Checkin ───
const Checkin = ({ s, u, onClose }) => {
  const [st, setSt] = useState(0); const [win, setWin] = useState(""); const [eng, setEng] = useState(3);
  const [str, setStr] = useState(false); const [qt, setQt] = useState(false); const [tmrw, setTmrw] = useState("");
  const done = () => { u({ checkins: [...s.checkins, { d: td(), win, eng, str, qt, tmrw }], tmrwTask: tmrw, stress: str, quiet: qt, coins: s.coins + 15 }); onClose(); };
  const nx = n => <button onClick={() => setSt(n)} className="btn" style={{ marginTop: 14, width: "100%", padding: 12, borderRadius: 12, background: "var(--ac)", color: "#fff", fontSize: 13 }}>Далее</button>;
  const q = [
    <div key={0}><h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Главное сегодня?</h3><input value={win} onChange={e => setWin(e.target.value)} placeholder="Одним предложением..." autoFocus style={{ width: "100%", background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "var(--tx)", outline: "none" }} />{nx(1)}</div>,
    <div key={1}><h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Энергия?</h3><div style={{ display: "flex", justifyContent: "center", gap: 6 }}>{[1, 2, 3, 4, 5].map(n => <button key={n} onClick={() => setEng(n)} className="btn" style={{ width: 40, height: 40, borderRadius: 10, fontSize: 16, fontWeight: 700, background: eng === n ? "var(--ac)" : "var(--c2)", color: eng === n ? "#fff" : "var(--tx)", border: eng === n ? "none" : "1px solid var(--bd)" }}>{n}</button>)}</div>{nx(2)}</div>,
    <div key={2}><h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Стресс?</h3><div style={{ display: "flex", gap: 8 }}><button onClick={() => { setStr(true); setSt(3); }} className="btn" style={{ flex: 1, padding: 11, borderRadius: 10, background: "var(--rd)15", border: "1px solid var(--rd)40", color: "var(--rd)", fontSize: 13 }}>Да 😣</button><button onClick={() => { setStr(false); setSt(3); }} className="btn" style={{ flex: 1, padding: 11, borderRadius: 10, background: "var(--gn)15", border: "1px solid var(--gn)40", color: "var(--gn)", fontSize: 13 }}>Нет ✓</button></div></div>,
    <div key={3}><h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Тишина без экранов?</h3><div style={{ display: "flex", gap: 8 }}><button onClick={() => { setQt(true); setSt(4); }} className="btn" style={{ flex: 1, padding: 11, borderRadius: 10, background: "var(--gn)15", border: "1px solid var(--gn)40", color: "var(--gn)", fontSize: 13 }}>Да ✓</button><button onClick={() => { setQt(false); setSt(4); }} className="btn" style={{ flex: 1, padding: 11, borderRadius: 10, background: "var(--yw)15", border: "1px solid var(--yw)40", color: "var(--yw)", fontSize: 13 }}>Нет</button></div></div>,
    <div key={4}><h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>Задача на завтра</h3><input value={tmrw} onChange={e => setTmrw(e.target.value)} placeholder="Фокус завтра..." autoFocus style={{ width: "100%", background: "var(--c2)", border: "1px solid var(--bd)", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "var(--tx)", outline: "none" }} /><button onClick={done} className="btn" style={{ marginTop: 14, width: "100%", padding: 12, borderRadius: 12, background: "var(--gn)", color: "#fff", fontSize: 13, fontWeight: 700 }}>Готово · +15 🪙</button></div>,
  ];
  return <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 1500, display: "flex", alignItems: "flex-end" }}><div style={{ background: "var(--bg)", borderRadius: "20px 20px 0 0", padding: "18px 16px 32px", width: "100%", maxWidth: 430, margin: "0 auto", animation: "sU .25s ease" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}><span style={{ fontSize: 11, color: "var(--dm)" }}>Чекин · {st + 1}/5</span><button onClick={onClose} style={{ background: "none", border: "none", color: "var(--dm)", cursor: "pointer" }}>{Ic.X(16)}</button></div>{q[st]}</div></div>;
};

// ─── APP ───
export default function App() {
  const [s, u] = useApp();
  const [tab, setTab] = useState("home");
  const [ck, setCk] = useState(false);
  const [sp, setSp] = useState(null);
  const [sn, setSn] = useState(false);
  const [settings, setSettings] = useState(false);

  if (!s.onboarded) return <><style>{CSS}</style><Onboard onDone={u} /></>;

  const tabs = [
    { id: "home", icon: Ic.Home, l: "Якоря" },
    { id: "work", icon: Ic.Swd, l: "Работа" },
    { id: "shop", icon: Ic.Shop, l: "Магазин" },
    { id: "trainer", icon: Ic.Chat, l: "Тренер" },
  ];

  return <div style={{ maxWidth: 430, margin: "0 auto", position: "relative", minHeight: "100vh", background: "var(--bg)" }}>
    <style>{CSS}</style>
    {sp && <Sprint sp={sp} s={s} u={u} onDone={() => setSp(null)} onSnake={() => setSn(true)} />}
    {sn && <Snake onClose={() => setSn(false)} onScore={sc => u({ coins: s.coins + sc * 2 })} />}
    {ck && <Checkin s={s} u={u} onClose={() => setCk(false)} />}
    {settings && <Settings s={s} u={u} onClose={() => setSettings(false)} />}

    {tab === "home" && <HomeTab s={s} u={u} onCk={() => setCk(true)} />}
    {tab === "work" && <WorkTab s={s} u={u} onSprint={x => setSp(x)} />}
    {tab === "shop" && <ShopTab s={s} u={u} />}
    {tab === "trainer" && <TrainerTab s={s} u={u} />}

    {/* Settings button */}
    <button onClick={() => setSettings(true)} style={{ position: "fixed", top: 14, right: 14, width: 36, height: 36, borderRadius: 12, background: "var(--c1)", border: "1px solid var(--bd)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--dm)", cursor: "pointer", zIndex: 50 }}><Ic.Gear /></button>

    <nav style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 430, background: "rgba(7,8,13,.95)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", borderTop: "1px solid var(--bd)", display: "flex", padding: "6px 0 env(safe-area-inset-bottom, 6px)", zIndex: 100 }}>
      {tabs.map(t => { const a = tab === t.id; return <button key={t.id} onClick={() => setTab(t.id)} className="btn" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 1, background: "none", color: a ? "var(--ac)" : "var(--dm)", padding: "6px 0", position: "relative" }}><t.icon /><span style={{ fontSize: 9, fontWeight: a ? 700 : 400 }}>{t.l}</span>{a && <div style={{ position: "absolute", top: -1, left: "20%", right: "20%", height: 2, background: "var(--ac)", borderRadius: 1, boxShadow: "0 0 8px var(--ac)" }} />}</button>; })}
    </nav>
  </div>;
}
