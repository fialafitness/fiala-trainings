// Reviewer's probe (check round 1 on v338, lens "sheets"; scratch only): the day picker's months (pointer events on #dpGrid) and the sheet's
// pull (touch events on the document) under one finger that starts sideways and turns down. WebKit sends, for each move, the pointer event and
// then the touch event. The sheet-pull-probe's harness (clock, document listeners) with the day-picker-probe's recording stand-ins.
import { byId, el } from "./env.js";
let NOW = 10000, SEQ = 0; const Q = [];
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
try { performance.now = () => NOW; } catch (_) { Object.defineProperty(globalThis, "performance", { value: { now: () => NOW }, configurable: true }); }
{ const t0 = Date.now() - NOW; Date.now = () => t0 + NOW; }
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
async function advance(ms) {
  const end = NOW + ms;
  for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); try { q.fn(); } catch (_) {} await flush(); }
  NOW = end; await flush();
}
const L = {};
document.addEventListener = (t, fn, o) => { (L[t] ||= []).push({ fn, o }); };
document.removeEventListener = (t, fn) => { const a = L[t] || []; const i = a.findIndex((x) => x.fn === fn); if (i >= 0) a.splice(i, 1); };
document.querySelectorAll = () => [];
document.contains = (x) => !!x;
const W = 350;
Object.defineProperty(globalThis, "getComputedStyle", { value: (node) => {
  const m = /translate3d\(([-\d.e]+)px/.exec((node && node.style && node.style.transform) || "");
  return { transform: m ? "matrix(1, 0, 0, 1, " + Number(m[1]) + ", 0)" : "none", width: node && node.isGrid ? W + "px" : "", overflowY: (node && node.overflowY) || "visible", backgroundColor: (node && node.bgColor) || "", getPropertyValue: () => "", display: "block", color: "" };
}, configurable: true, writable: true });
const kids = (e) => { e.replaceChildren = (...k) => { e.children = k; e.firstElementChild = k[0] || null; }; e.appendChild = (c) => { e.children = [...(e.children || []), c]; e.firstElementChild = e.children[0]; return c; }; e.append = (...k) => { e.children = [...(e.children || []), ...k]; e.firstElementChild = e.children[0] || null; }; return e; };
const listens = (e) => { const LL = {}; e.addEventListener = (type, fn) => { (LL[type] ||= []).push(fn); }; e.fire = (type, ev) => { for (const fn of LL[type] || []) fn(ev); }; return e; };
const make = document.createElement; document.createElement = (t) => listens(kids(make(t)));
const styled = () => { const st = {}; st.setProperty = (k, v) => { st[k] = v; }; st.removeProperty = (k) => { delete st[k]; }; return st; };
// the day picker's sheet as the page has it: #datePick, its .sheet, and the months (#dpGrid) on it
const bg = el("div"), box = el("div");
Object.assign(bg, { id: "datePick", hidden: true, isConnected: true, nodeType: 1, parentElement: null, style: styled(), bgColor: "rgba(0, 0, 0, 0.45)", firstElementChild: box });
bg.classList.add("sheet-bg"); listens(bg);
Object.assign(box, { nodeType: 1, isConnected: true, parentElement: bg, offsetHeight: 600, scrollTop: 0, scrollHeight: 600, clientHeight: 600, overflowY: "auto", style: styled(), getAnimations: () => [] });
box.classList.add("sheet");
box.closest = (s) => (s.split(",").map((x) => x.trim()).some((x) => x === ".sheet" || x === ".hq-sheet") ? box : s.includes(".sheet-bg") ? bg : null);
box.contains = (x) => { for (let n = x; n; n = n.parentElement) if (n === box) return true; return false; };
bg.contains = (x) => x === bg || box.contains(x); bg.closest = (s) => (s.includes(".sheet-bg") ? bg : null);
byId.set("datePick", bg);
const g = listens(kids(el("div"))); Object.assign(g, { isGrid: true, clientWidth: W, setPointerCapture() {}, nodeType: 1, isConnected: true, parentElement: box, scrollTop: 0, scrollHeight: 0, clientHeight: 0, overflowY: "hidden", style: styled() });
g.closest = (s) => box.closest(s); byId.set("dpGrid", g);
for (const id of ["dpPrev", "dpNext", "dpToday", "dpCancel"]) byId.set(id, listens(kids(el("button"))));
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const mine = (l) => /\bsh(Pull|Scrolled|Settle|Up|Move|Fingers)\b/.test(String(l.fn));
const fire = (type, ev) => { for (const l of [...(L[type] || [])]) if (mine(l)) l.fn(ev); return ev; };
const T = (x, y) => ({ identifier: 1, clientX: x, clientY: y });
const tev = (type, x, y, down) => ({ type, touches: down ? [T(x, y)] : [], changedTouches: [T(x, y)], target: g, timeStamp: NOW, cancelable: true, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } });
const pev = (x, y) => ({ isPrimary: true, pointerId: 1, pointerType: "touch", clientX: x, clientY: y, timeStamp: NOW, button: 0 });
const down = (x, y) => { g.fire("pointerdown", pev(x, y)); fire("touchstart", tev("touchstart", x, y, true)); };
const mv = (x, y) => { g.fire("pointermove", pev(x, y)); return fire("touchmove", tev("touchmove", x, y, true)); };
const up = (x, y) => { g.fire("pointerup", pev(x, y)); fire("touchend", tev("touchend", x, y, false)); };
const track = () => g.firstElementChild;
const px = () => { const m = /translate3d\(([-\d.e]+)px/.exec((track() && track().style.transform) || ""); return m ? Number(m[1]) : null; };
const look = () => { const d = fns.datePicker(); return { open: !bg.hidden, sheet: box.style.transform || "", months: px(), month: d ? d.month : null }; };
const open = () => {
  maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" }); app.set({ signedIn: true, clientMode: false, view: { name: "client", id: "c1" } });
  fns.openDatePicker({ clientId: "c1", title: "Move to", selected: "2026-12-10", onPick: () => {} }); bg.hidden = false;
};
const out = {};
// a finger at 45 degrees, down and to the right: its first move a hair more sideways (9 right, 8 down: the months take it), its next a hair more
// down (12, 13: the sheet takes it too); on at 600 points a second each way and let go 150 points down
{ open(); await advance(400); const before = look(); down(100, 300); await advance(16); mv(109, 308); await advance(16); mv(112, 313); const steps = [];
  for (let k = 1; k <= 14; k++) { await advance(16); mv(112 + 10 * k, 313 + 10 * k); if (k === 6) steps.push(look()); }
  const during = look(); up(252, 453); await advance(800);
  out.diag = { before, mid: steps[0], during, after: look() }; }
// the same at a flick's speed (2,000 points a second): the sheet closes instead of the month changing
{ bg.hidden = true; open(); await advance(400); down(100, 300); await advance(15); mv(109, 308); await advance(15); mv(112, 313);
  for (let k = 1; k <= 5; k++) { await advance(15); mv(112 + 30 * k, 313 + 30 * k); }
  const during = look(); up(262, 463); await advance(800); out.flick = { during, after: look() }; }
// straight down from the days, slowly past half: the sheet closes (the months never moved)
{ bg.hidden = true; open(); await advance(400); down(200, 300); for (let k = 1; k <= 35; k++) { await advance(16); mv(200, 300 + 10 * k); }
  await advance(200); up(200, 650); await advance(800); out.down = look(); }
console.log(JSON.stringify(out));
process.exit(0);
