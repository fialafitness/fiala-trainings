// Reviewer's probe (check round 1 on v338, lens "sheets"; scratch only): what a pull that closes does to words typed in a sheet.
// Same harness as sheet-pull-probe.mjs (the document's listeners recorded, a clock of its own, fingers played as WebKit sends them).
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
const ALL = [];
document.querySelectorAll = (s) => (s === ".sh-moved" ? ALL.filter((e) => e.classList.contains("sh-moved")) : []);
Object.defineProperty(globalThis, "getComputedStyle", { value: (e) => ({ overflowY: (e && e.overflowY) || "visible", backgroundColor: (e && e.bgColor) || "", getPropertyValue: () => "", display: "block", color: "", paddingTop: "0" }), configurable: true, writable: true });
const styled = () => { const st = {}; st.setProperty = (k, v) => { st[k] = v; }; st.removeProperty = (k) => { delete st[k]; }; return st; };
function sheet(id) {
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
function part(box, extra = {}) {
  const c = el("div"); Object.assign(c, { nodeType: 1, isConnected: true, parentElement: box, scrollTop: 0, scrollHeight: 0, clientHeight: 0 }, extra);
  c.closest = (s) => box.closest(s); ALL.push(c); return c;
}
// elements the sheets build keep what is put in them and their listeners (Alternatives draws its rows)
const keepKids = (e) => {
  e.children = []; const set = (k) => { e.children = k; for (const c of k) if (c && typeof c === "object") c.parentElement = e; };
  e.replaceChildren = (...k) => set(k); e.append = (...k) => set([...e.children, ...k]); e.appendChild = (c) => { set([...e.children, c]); return c; };
  e.after = (c) => { const p = e.parentElement; if (p && p.children) { const i = p.children.indexOf(e); p.children.splice(i + 1, 0, c); c.parentElement = p; } };
  const LL = {}; e.addEventListener = (t, fn) => { (LL[t] ||= []).push(fn); }; e.removeEventListener = (t, fn) => { const a = LL[t] || []; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }; e.fire = (t, ev = {}) => { for (const fn of [...(LL[t] || [])]) fn({ target: e, stopPropagation() {}, preventDefault() {}, ...ev }); };
  e.querySelector = (sel) => find(e, sel)[0] || null; e.querySelectorAll = (sel) => find(e, sel);
  return e;
};
const has = (n, cls) => String(n.className || "").split(/\s+/).includes(cls) || (n.classes && n.classes.has(cls));
function find(root, sel) {
  const m = /^(li)?\.([\w-]+)$/.exec(sel); const out = []; if (!m) return out;
  const walk = (n) => { for (const c of n.children || []) { if (c && typeof c === "object") { if (has(c, m[2]) && (!m[1] || c.tagName === "LI")) out.push(c); walk(c); } } };
  walk(root); return out;
}
const make = document.createElement; document.createElement = (t) => keepKids(make(t));
const goal = sheet("goalSheet"), text = sheet("textSheet"), note = sheet("noteSheet"), alt = sheet("altSheet");
for (const id of ["datePick", "skipSheet", "postSheet", "earlySheet", "pickSheet", "askSheet", "repSheet", "pvSheet"]) sheet(id);
const altRows = keepKids(el("ul")); byId.set("altRows", altRows); altRows.parentElement = alt.box; altRows.nodeType = 1; altRows.isConnected = true;
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const textWords = part(text.box), noteWords = part(note.box), altWords = part(alt.box);
const noteBox = part(note.box, { tagName: "TEXTAREA", scrollHeight: 400, clientHeight: 150, overflowY: "auto" });   // the instructions' box: five lines, a longer text scrolls in it
const mine = (l) => /\bsh(Pull|Scrolled|Settle|Up|Move|Fingers)\b/.test(String(l.fn));
const fire = (type, ev) => { for (const l of [...(L[type] || [])]) if (mine(l)) l.fn(ev); return ev; };
const F = new Map();
const T = (id, x, y) => ({ identifier: id, clientX: x, clientY: y });
const tev = (target, changed, type) => ({ type, touches: [...F.entries()].map(([id, p]) => T(id, p.x, p.y)), changedTouches: changed, target, timeStamp: NOW, cancelable: true, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } });
const start = (x, y, target, id = 1) => { F.set(id, { x, y }); return fire("touchstart", tev(target, [T(id, x, y)], "touchstart")); };
const move = (x, y, target) => { for (const id of F.keys()) F.set(id, { x, y }); return fire("touchmove", tev(target, [...F.keys()].map((id) => T(id, x, y)), "touchmove")); };
const end = (target, type = "touchend") => { const ch = [...F.entries()].map(([id, p]) => T(id, p.x, p.y)); F.clear(); return fire(type, tev(target, ch, type)); };
const scroll = (elm, s) => { elm.scrollTop = s; fire("scroll", { target: elm }); };
const scrollend = (elm) => { for (const l of [...(L.scrollend || [])]) l.fn({ target: elm }); };
const look = (s) => ({ open: !s.bg.hidden, transform: s.box.style.transform || "" });
async function flick(target, s, { y0 = 200, step = 30, every = 15, n = 5 } = {}) {   // a quick flick down: 30 points every 15 ms (2,000 points a second), 75 ms in all
  start(200, y0, target); for (let k = 1; k <= n; k++) { await advance(every); move(200, y0 + step * k, target); }
  const during = look(s); end(target); await advance(700); return { during, settled: look(s) };
}
const out = {};
// v350: which box the keyboard is in (document.activeElement), and how often the app put it away (blur)
const focusIn = (f) => { f.blurs = 0; f.blur = () => { f.blurs++; if (document.activeElement === f) document.activeElement = null; }; document.activeElement = f; return f; };
// 1. Health & Safety's text sheet (editText): she types her medications, then a flick down on the sheet's words closes it: nothing saved, the words gone
{ let saved = "none"; fns.editText({ title: "Medications", value: "", max: 500, onSave: (v) => { saved = v; } }); await advance(400);
  $f("textField").value = "Metformin 500 mg twice a day, lisinopril 10 mg"; $f("textField").parentElement = text.box; const tf = focusIn($f("textField"));
  const r = await flick(textWords, text); const left = { open: !text.bg.hidden, words: $f("textField").value, blurs: tf.blurs };
  fns.editText({ title: "Medications", value: "", max: 500, onSave: () => {} }); await advance(400);
  out.text = { ...r, left, saved, reopened: $f("textField").value }; text.bg.hidden = true; fns.sheetPulls(); }
// 2. The coach's instructions (editNote): a long text, scrolled back to its top with one flick (its own scroll), then a second flick a moment
// after it came to rest: the second pulls the sheet away, and his new words are gone
{ maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" });
  maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: "2026-12-05", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "Brace first.", alts: [], unit: "lb" }] });
  app.set({ signedIn: true, clientMode: false, view: { name: "training", id: "w1" } });
  fns.editNote("w1", "r1", false); await advance(400);
  $f("noteField").value = "Brace first. Sit back to a box at knee height, drive through the whole foot, keep the chest up. Three seconds down, no bounce at the bottom; stop a rep short of failure.";
  noteBox.scrollTop = 120; scroll(noteBox, 120);                                    // the caret at its end: the box scrolled to its foot
  start(200, 200, noteBox); for (let k = 1; k <= 5; k++) { await advance(15); move(200, 200 + 30 * k, noteBox); } end(noteBox);   // flick 1: the box's own scroll
  for (const s of [80, 40, 10, 0]) { await advance(60); scroll(noteBox, s); }     // its coasting to the top
  await advance(40); scrollend(noteBox); const firstOpen = look(note);
  await advance(150);                                                               // a moment later, flick 2 on the box, now at its top and still
  const r = await flick(noteBox, note);
  out.note = { afterFirst: firstOpen, second: r, note: maps.trainings.get("w1").rows[0].note }; }
// 3. Alternatives (editAlts): he starts typing a name ("Bulg"), looks for it in the names below, and a flick down closes the sheet: the half-typed
// name is saved as the client's alternative, as Done would
{ maps.trainings.get("w1").rows[0].alts = [];
  fns.editAlts("w1", "r1", false); await advance(400);
  const addb = find(altRows, ".alt-addb")[0]; addb.fire("click");
  const field = find(altRows, ".alt-field")[0]; field.value = "Bulg"; focusIn(field);
  const r = await flick(altWords, alt);
  out.alt = { ...r, alts: maps.trainings.get("w1").rows[0].alts, field: field.value, blurs: field.blurs };
  find(altRows, ".alt-field")[0] && (find(altRows, ".alt-field")[0].value = ""); }
// 4. nothing changed: the instructions' sheet still closes with a flick (as its dim)
{ if (!note.bg.hidden) { fns.editNote("w1", "r1", false); } await advance(400); noteBox.scrollTop = 0;
  fns.editNote("w1", "r1", false); await advance(400); focusIn(noteBox); const r = await flick(noteWords, note); out.noteUnchanged = { ...r, blurs: noteBox.blurs }; }
function $f(id) { return byId.get(id); }
console.log(JSON.stringify(out));
process.exit(0);
