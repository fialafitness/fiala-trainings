// Run by cal-r48.test.js in its own process (check round 48): v355's chips carry a mark before the name (a CSS ::before: "\2713 " finished,
// "\2715 " missed, the Skip symbol skipped). A Range over the words leaves the mark out, so fitChips must ask where the words END (the mark
// pushes them right), not how wide they are. The widths are Chrome's, measured on the real page (Inter semibold 11; the marks with their
// gap: finished 12.70, missed 11.16, skipped 10.00) on a 402-point phone, whose chip has 44.86 points of room (WebKit's, cal-fade-probe.mjs).
import { byId, el } from "./env.js";
{ const now = new Date(), next = new Date(now); next.setHours(24, 0, 0, 0); const left = next - now; if (left < 15000) await new Promise((r) => setTimeout(r, left + 50)); }
const TEXT = { Workout: 45.24, Legs: 25.65, Glutes: 34.18 }, MARK = { done: 12.7, miss: 11.16, skip: 10, plan: 0 }, ROOM = 44.86;
const kids = (e) => {
  e.replaceChildren = (...k) => { e.children = k; e.firstElementChild = k[0] || null; };
  e.appendChild = (c) => { e.children = [...e.children, c]; e.firstElementChild = e.children[0]; return c; };
  e.append = (...k) => { e.children = [...e.children, ...k]; e.firstElementChild = e.children[0] || null; };
  return e;
};
const listens = (e) => { const H = {}; e.addEventListener = (type, fn) => { (H[type] ||= []).push(fn); }; e.removeEventListener = () => {}; e.fire = (type, ev) => { for (const fn of [...(H[type] || [])]) fn(ev); }; e.setAttribute = (k, v) => { e["@" + k] = String(v); }; return e; };
const shown = (rootId) => (rootId === "week" ? !byId.get("week").hidden : !byId.get("calWrap").hidden);
const words = (root, rootId, out = [], chip = null) => { for (const c of root.children || []) { if (c.className === "day-ev-t") { c._root = rootId; c._mark = MARK[String((chip && chip.className) || "").split(" ")[1]] || 0; out.push(c); } words(c, rootId, out, /\bday-ev\b/.test(String(c.className || "")) ? c : chip); } return out; };
const recorder = (id, extra = {}) => { const e = listens(kids(el("div"))); Object.assign(e, extra); byId.set(id, e); e.querySelectorAll = (s) => (s === ".day-ev-t" ? words(e, id) : []); return e; };
for (const id of ["calView", "calTrack", "calTitle", "calToday", "calPrev", "calNext", "calWrap", "week", "weekHead", "calToggleText"]) recorder(id, { clientWidth: 350 });
byId.get("calWrap").hidden = true;
const toggle = recorder("calToggle");
const make = document.createElement;
document.createElement = (t) => {
  const e = listens(kids(make(t)));
  Object.defineProperty(e, "offsetWidth", { get: () => (e.className === "day-ev-t" && e._root && shown(e._root) ? Math.round(ROOM) : 0), configurable: true });
  e.getBoundingClientRect = () => { const w = e.className === "day-ev-t" && e._root && shown(e._root) ? ROOM : 0; return { left: 0, top: 0, right: w, bottom: 0, width: w, height: 0 }; };
  return e;
};
document.createRange = () => { let n = null; return { selectNodeContents(x) { n = x; }, getBoundingClientRect: () => ({ left: n._mark, right: n._mark + TEXT[n.textContent], width: TEXT[n.textContent] }) }; };   /* the words start after the chip's mark */
document.querySelectorAll = (s) => (s === ".day-ev-t" ? [...words(byId.get("week"), "week"), ...words(byId.get("calTrack"), "calTrack")] : []);
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const at = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts" });
maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" });
const stamp = at(0).toISOString(), rows = (i) => [{ id: "r" + i, name: "Squat", sets: "3", reps: "10" }];
const chips = [["done", "Workout", { completedAt: stamp }], ["skip", "Workout", { skippedAt: stamp }], ["miss", "Workout", { skippedAt: stamp, missed: true }], ["plan", "Workout", {}], ["done", "Legs", { completedAt: stamp }], ["done", "Glutes", { completedAt: stamp }]];
chips.forEach(([, title, extra], i) => maps.trainings.set("t" + i, { id: "t" + i, clientId: "c1", title, date: fns.localIso(at(i)), createdAt: "2026-11-01T08:00:00.000Z", completedAt: null, skippedAt: null, rows: rows(i), ...extra }));
app.set({ view: { name: "client", id: "c1" } }); fns.render();
toggle.fire("click", {});   /* the month: the six days are on its track, whatever the weekday */
const out = {};
for (const n of words(byId.get("calTrack"), "calTrack")) { const k = Object.keys(MARK).find((s) => MARK[s] === n._mark) + " " + n.textContent; if (!(k in out)) out[k] = n.classList.contains("over"); }
console.log(JSON.stringify({ month402: out }));
process.exit(0);
