// Run by sheet-pull.test.js in its own process: every sheet but the preview closes with a slide down (v338; his ask, 4 Dec 2026, with a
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
for (const id of ["datePick", "skipSheet", "postSheet", "earlySheet", "pickSheet", "altSheet", "noteSheet", "repSheet", "inboxSheet", "pkSheet", "awSheet", "ncSheet"]) sheet(id);   // (v358: the coach's Notifications; v360: the package sheet; v361: Time Away; v372: New Client)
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
const openGoal = () => { goal.bg.hidden = false; list.scrollTop = 0; list.classList.remove("sh-moved"); F.clear(); cancelable = true; };
const out = { ids: fns.sheetPulls() };
// ---------- a pull from words on the sheet: nothing refused in its first 10 points (a tap that rolls stays a tap), then it follows ----------
{ openGoal(); start(200, 100, words); await advance(16); const first = move(200, 105, words), firstLook = look(); await advance(16);
  const second = move(200, 130, words); out.follow = { first: { prevented: first.defaultPrevented, ...firstLook }, second: { prevented: second.defaultPrevented, ...look() } };
  end(words); await advance(700); out.follow.home = look(); }
{ openGoal(); start(40, 40, words); await advance(30); const m = move(41, 42, words); await advance(60); end(words); out.tap = { prevented: m.defaultPrevented, ...look() }; await advance(700); }
{ openGoal(); start(200, 100, words); await advance(16); const up = move(200, 92, words); const prevented = [];
  for (let y = 110; y <= 200; y += 10) { await advance(16); prevented.push(move(200, y, words).defaultPrevented); }
  out.rollUp = { up: up.defaultPrevented, prevented, during: look() }; end(words); await advance(700); }   // nothing to scroll: a finger that rolls up first still pulls
// ---------- the let-go: the preview's rule and spring ----------
openGoal(); out.slowBack = await pull(100, 290, { rest: 200 });          // 180 of 600, let go at rest: back
openGoal(); out.slowClose = await pull(100, 440, { rest: 200 });         // 330: past half, closed as a tap on its dim closes it
openGoal(); out.flickFast = await pull(100, 250, { step: 30, every: 15 });   // 140 at 2,000 a second in 75 ms: closed
openGoal(); out.flickQuick = await pull(100, 180, { step: 20, every: 10 });  // 70 at 2,000, but 40 ms from touch to lift: back
openGoal(); out.cancelled = await pull(100, 440, { rest: 200, type: "touchcancel" });   // iOS took the touch: home
// ---------- sideways is nobody's ----------
{ openGoal(); start(100, 100, words); await advance(16); move(125, 103, words); await advance(16); const m = move(125, 300, words); out.sideways = { prevented: m.defaultPrevented, ...look() }; end(words); await advance(700); }
// ---------- a list on the sheet: scrolled, it scrolls; at its top and still (iOS has had 100 ms), a pull from it moves the sheet, never refused;
// rolled up first, it scrolls ----------
{ openGoal(); list.scrollTop = 50; scroll(list, 50); const r = await pull(100, 440, { target: list, rest: 200 }); out.listScrolled = { ...r.settled, moved: list.classList.contains("sh-moved") }; }
{ openGoal(); scroll(list, 40); scroll(list, 0); await advance(1000); const settled = !list.classList.contains("sh-moved");
  const soon = await pull(100, 440, { target: list, rest: 200 }); out.listJustSettled = { settled, ...soon.settled }; }   // settled at its top a second after it last moved, and touched at that moment: iOS has not had 100 ms to take up its no-bounce, so the touch is the list's
{ openGoal(); scroll(list, 40); scroll(list, 0); await advance(1000); start(200, 100, list); await advance(16); move(200, 130, list); out.listAtOnce = look(); end(list); await advance(700); }
{ openGoal(); await advance(100); const r = await pull(100, 440, { target: list, rest: 200 }); out.listAtTop = { prevented: r.prevented, during: r.during, settled: r.settled }; }
{ openGoal(); start(200, 300, list); await advance(16); move(200, 285, list); await advance(16); const m = move(200, 500, list); out.listUp = { prevented: m.defaultPrevented, ...look() }; end(list); await advance(700); }
{ openGoal(); start(200, 100, list); for (let y = 110; y <= 300; y += 10) { await advance(16); move(200, y, list); } const mid = look();
  await advance(16); move(200, 120, list); scroll(list, 3); const back = after(); end(list); await advance(700); out.listTook = { mid, back, settled: look() }; }   // on the way back up, iOS scrolls the list: the sheet goes home
// ---------- two fingers pull it as one ----------
{ openGoal(); start(150, 100, words, 1); await advance(16); start(250, 100, words, 2); for (let y = 110; y <= 300; y += 10) { await advance(16); move(200, y, words); }
  const two = look(); lift(2, words); await advance(16); moveOne(1, 150, 420, words); const one = look(); await advance(200); lift(1, words); await advance(700); out.twoFingers = { two, one, settled: look() }; }
// ---------- closed under the finger (a sync, another question): the pull lets go of it ----------
{ openGoal(); start(200, 100, words); for (let y = 110; y <= 300; y += 10) { await advance(16); move(200, y, words); } goal.bg.hidden = true; await advance(16); move(200, 320, words); out.closedUnder = look(); end(words); await advance(700); out.closedUnder.after = look(); }
// ---------- the preview's sheet keeps its own pull ----------
{ pv.bg.hidden = false; start(200, 100, pvWords); for (let y = 110; y <= 450; y += 10) { await advance(16); move(200, y, pvWords); } out.preview = look(pv); end(pvWords); await advance(700); pv.bg.hidden = true; }
// ---------- a name asked for (askFirst with a box): its pull closes it as a tap on its dim, "no"; its line goes with it; a question in the middle of the screen is no sheet ----------
const NAME = { title: "New folder", yes: "Create", red: false, input: { value: "", placeholder: "Name", max: 40 } };
{ const p = fns.askFirst(NAME); let got = "open"; p.then((v) => { got = v; }); await advance(400);
  const during = fns.sheetPulls().includes("askSheet"), r = await pull(100, 440, { target: askWords, rest: 200, s: ask }); await flush();
  out.question = { during, settled: r.settled, answer: got, afterIds: fns.sheetPulls().includes("askSheet") }; }
{ const p = fns.askFirst({ title: "Delete 3 notes?", text: "They can’t be brought back.", yes: "Delete" }); let got = "open"; p.then((v) => { got = v; }); await advance(400);
  const r = await pull(100, 440, { target: askWords, rest: 200, s: ask }); out.mid = { mid: ask.bg.classList.contains("mid"), listed: fns.sheetPulls().includes("askSheet"), during: r.during, answer: got };
  const q = fns.askFirst(NAME); let next = "open"; q.then((v) => { next = v; }); await advance(400); await flush();   // a name asked for takes its place (no to it) and pulls as a sheet
  out.mid.then = got; await pull(100, 440, { target: askWords, rest: 200, s: ask }); await flush(); out.mid.next = next; }
// ---------- the instructions' text sheet: its pull keeps what was there, as Cancel and a tap on its dim ----------
{ const p = fns.editText({ title: "Add instructions", why: "", value: "Slow down", max: 500 }); let got = "open"; Promise.resolve(p).then((v) => { got = v === undefined ? "undefined" : v; }); await advance(400);
  const r = await pull(100, 440, { target: textWords, rest: 200, s: text }); await flush(); out.text = { settled: r.settled, answer: got, afterIds: fns.sheetPulls().includes("textSheet") }; }
console.log(JSON.stringify(out));
process.exit(0);
