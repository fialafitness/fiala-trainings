// Reviewer probe (v338 round 1, lens sheets, S3; built from sheet-pull-probe.mjs). Originally: Run by sheet-pull.test.js in its own process: every sheet but the preview closes with a slide down (v338; his ask, 4 Dec 2026, with a
// picture of the client's "Note to your coach": "if I slide down on this card I want it to close .. we already have it build in workout
// preview so I need consistency .. every time you build a card like this .. it needs to close With slide down just like apples"). The sheets
// here are stand-ins with the page's shape (a .sheet in its .sheet-bg, a part inside it, a list that scrolls); the document keeps its
// listeners and only the slide down's own hear the fingers (the other gestures have their own tests); every timer runs on this probe's
// clock; the fingers are played as WebKit delivers them. It prints, as JSON, what each one did.
import { byId, el } from "./env.js";
let NOW = 10000, SEQ = 0; const Q = [];
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
try { performance.now = () => NOW; } catch (_) { Object.defineProperty(globalThis, "performance", { value: { now: () => NOW }, configurable: true }); }
{ const t0 = Date.now() - NOW; Date.now = () => t0 + NOW; }
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
async function advance(ms) {
  const end = NOW + ms;
  for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); q.fn(); await flush(); }
  NOW = end; await flush();
}
const L = {};
document.addEventListener = (t, fn, o) => { (L[t] ||= []).push({ fn, o }); };
document.removeEventListener = (t, fn) => { const a = L[t] || []; const i = a.findIndex((x) => x.fn === fn); if (i >= 0) a.splice(i, 1); };
const ALL = [];
document.querySelectorAll = (s) => (s === ".sh-moved" ? ALL.filter((e) => e.classList.contains("sh-moved")) : []);
Object.defineProperty(globalThis, "getComputedStyle", { value: (e) => ({ overflowY: (e && e.overflowY) || "visible", backgroundColor: (e && e.bgColor) || "", getPropertyValue: () => "", display: "block", color: "" }), configurable: true, writable: true });
const styled = () => { const st = {}; st.setProperty = (k, v) => { st[k] = v; }; st.removeProperty = (k) => { delete st[k]; }; return st; };
function sheet(id) {                                                      // a sheet and its dim, as the page has them
  const bg = el("div"), box = el("div");
  Object.assign(bg, { id, hidden: true, isConnected: true, nodeType: 1, parentElement: null, style: styled(), bgColor: "rgba(0, 0, 0, 0.45)", firstElementChild: box });
  bg.classList.add("sheet-bg");
  Object.assign(box, { nodeType: 1, isConnected: true, parentElement: bg, offsetHeight: 600, scrollTop: 0, scrollHeight: 600, clientHeight: 600, overflowY: "auto", style: styled(), getAnimations: () => [] });
  box.classList.add("sheet");
  box.closest = (s) => (s.split(",").map((x) => x.trim()).some((x) => x === ".sheet" || x === ".hq-sheet") ? box : s.includes(".sheet-bg") ? bg : null);
  box.contains = (x) => { for (let n = x; n; n = n.parentElement) if (n === box) return true; return false; };
  bg.contains = (x) => x === bg || box.contains(x); bg.closest = (s) => (s.includes(".sheet-bg") ? bg : null);
  byId.set(id, bg); ALL.push(bg, box); return { bg, box };
}
function part(box, extra = {}) {                                          // something on the sheet: words, a button, or a list that scrolls
  const c = el("div"); Object.assign(c, { nodeType: 1, isConnected: true, parentElement: box, scrollTop: 0, scrollHeight: 0, clientHeight: 0 }, extra);
  c.closest = (s) => box.closest(s); ALL.push(c); return c;
}
const goal = sheet("goalSheet"), ask = sheet("askSheet"), text = sheet("textSheet");
for (const id of ["datePick", "skipSheet", "postSheet", "earlySheet", "pickSheet", "altSheet", "noteSheet", "repSheet"]) sheet(id);
const pv = sheet("pvSheet");
const app = (await import("../app/main.js")).internals();
const { fns } = app;
const words = part(goal.box), list = part(goal.box, { scrollHeight: 1000, clientHeight: 300, overflowY: "auto" }), askWords = part(ask.box), textWords = part(text.box), pvWords = part(pv.box);
// the slide down's own listeners (the other gestures on the document have their own tests)
const mine = (l) => /\bsh(Pull|Scrolled|Settle|Up|Move|Fingers)\b/.test(String(l.fn));
const fire = (type, ev) => { for (const l of [...(L[type] || [])]) if (mine(l)) l.fn(ev); return ev; };
const F = new Map(); let cancelable = true;
const T = (id, x, y) => ({ identifier: id, clientX: x, clientY: y });
const tev = (target, changed, type) => ({ type, touches: [...F.entries()].map(([id, p]) => T(id, p.x, p.y)), changedTouches: changed, target, timeStamp: NOW, cancelable, defaultPrevented: false, preventDefault() { if (this.cancelable) this.defaultPrevented = true; } });
const start = (x, y, target, id = 1) => { F.set(id, { x, y }); return fire("touchstart", tev(target, [T(id, x, y)], "touchstart")); };
const move = (x, y, target) => { for (const id of F.keys()) F.set(id, { x, y }); return fire("touchmove", tev(target, [...F.keys()].map((id) => T(id, x, y)), "touchmove")); };
const moveOne = (id, x, y, target) => { F.set(id, { x, y }); return fire("touchmove", tev(target, [T(id, x, y)], "touchmove")); };
const lift = (id, target, type = "touchend") => { const p = F.get(id); F.delete(id); return fire(type, tev(target, [T(id, p.x, p.y)], type)); };
const end = (target, type = "touchend") => { const ch = [...F.entries()].map(([id, p]) => T(id, p.x, p.y)); F.clear(); return fire(type, tev(target, ch, type)); };
const scroll = (elm, s) => { elm.scrollTop = s; fire("scroll", { target: elm }); };
const look = (s = goal) => ({ open: !s.bg.hidden, transform: s.box.style.transform || "", dim: s.bg.style.backgroundColor || "" });
const after = (s = goal) => ({ ...look(s), transition: s.box.style.transition || "", dimTransition: s.bg.style.transition || "" });
async function pull(y0, y1, { target = words, step = 10, every = 16, rest = 0, x = 200, s = goal, type = "touchend" } = {}) {
  start(x, y0, target); const prevented = [];
  for (let y = y0 + step; step > 0 ? y <= y1 : y >= y1; y += step) { await advance(every); prevented.push(move(x, y, target).defaultPrevented); }
  const during = look(s); await advance(rest);
  end(target, type); const a = after(s);
  await advance(700); return { prevented, during, after: a, settled: look(s) };
}

const scrollend = (elm) => { for (const l of [...(L.scrollend || [])]) l.fn({ target: elm }); };
const openGoal = () => { goal.bg.hidden = false; F.clear(); cancelable = true; };
const out = {};
// the list scrolled (it bounces again: .sh-moved); she flicks it back to its top and, while it still coasts, takes the sheet by its words to pull
// it down; she lets it come back. The list came to rest at its top while her finger was down.
{ openGoal(); list.scrollTop = 0; list.classList.remove("sh-moved");
  start(200, 300, list); await advance(16); move(200, 260, list); scroll(list, 40); await advance(16); end(list);                 // scrolled down a little: its own touch
  await advance(300); start(200, 200, list); await advance(16); move(200, 240, list); scroll(list, 20); await advance(16); end(list);   // flicked back up
  await advance(30); start(200, 100, words);                                                    // a finger on the sheet's words while the list coasts
  for (const s of [10, 4, 0]) { await advance(60); scroll(list, s); } await advance(40); scrollend(list);   // the list comes to rest at its top, the finger still down
  for (let y = 110; y <= 200; y += 10) { await advance(16); move(200, y, words); }               // she pulls a little
  await advance(1200); end(words); await advance(700);                                          // and lets it come back
  out.afterLift = { moved: list.classList.contains("sh-moved"), ...look() };
  await advance(3000); out.later = { moved: list.classList.contains("sh-moved") };
  const r = await pull(100, 440, { target: list, rest: 200 });                                  // now a slow pull from the list, at its top and still for 3 s
  out.pullFromList = { during: r.during, settled: r.settled }; }
console.log(JSON.stringify(out));
process.exit(0);
