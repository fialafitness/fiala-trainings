// Run by added-note.test.js in its own process: the note after a template was used for a client (v333: "Added to <client>" with Show or Open)
// on the probe's own clock: it goes after 5 seconds, or at a touch anywhere else; it waits while a mouse rests on it or the keyboard's place is in
// it, and a touch on the note itself keeps it. The note's own listeners and the document's are kept here; the real app code runs them.
import { byId, el } from "./env.js";
let NOW = 10000, SEQ = 0; const Q = [];
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
try { performance.now = () => NOW; } catch (_) {}
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
async function advance(ms) { const end = NOW + ms; for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); try { q.fn(); } catch (_) {} await flush(); } NOW = end; await flush(); }
const D = {}; document.addEventListener = (t, fn) => { (D[t] ||= []).push(fn); };
const note = el("div"), go = el("button"), other = el("button"), H = {};
note.addEventListener = (t, fn) => { (H[t] ||= []).push(fn); }; note.hidden = true; note.contains = (x) => x === note || x === go;
byId.set("addedNote", note); byId.set("addedGo", go);
const app = (await import("../app/main.js")).internals(); const { fns, maps } = app;
const out = {};
if (!fns.addedOn) { console.log(JSON.stringify({ missing: true })); process.exit(0); }
app.reset(); app.set({ signedIn: true, clientMode: false }); maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb" });
const fire = (map, t, ev) => { for (const fn of map[t] || []) fn({ type: t, ...ev }); };
const on = () => { fns.addedOn({ cid: "c1", line: "Workout 3 · Wed, Dec 9", id: "t1" }); return note.hidden === false; };
out.timer = { shown: on() }; await advance(4900); out.timer.at4900 = note.hidden === false; await advance(200); out.timer.at5100 = note.hidden === false;
out.mouse = { shown: on() }; fire(H, "pointerenter", { pointerType: "mouse" }); await advance(10000); out.mouse.resting10s = note.hidden === false;
fire(H, "pointerleave", { pointerType: "mouse" }); await advance(4900); out.mouse.after4900 = note.hidden === false; await advance(200); out.mouse.after5100 = note.hidden === false;
out.finger = { shown: on() }; fire(H, "pointerenter", { pointerType: "touch" }); await advance(5100); out.finger.at5100 = note.hidden === false;   // a finger passing over is no mouse resting: it goes on time
out.keys = { shown: on() }; fire(D, "keydown", { key: "Tab" }); fire(H, "focusin", {});   /* (v387, check round 22, AQ-2) the keyboard's place: a key brought it */ await advance(10000); out.keys.focused10s = note.hidden === false; fire(H, "focusout", {}); await advance(5100); out.keys.after = note.hidden === false;
out.touchElse = { shown: on() }; fire(D, "pointerdown", { target: other }); out.touchElse.after = note.hidden === false;
out.touchNote = { shown: on() }; fire(D, "pointerdown", { target: go, pointerId: 7, pointerType: "touch" }); await advance(5100); out.touchNote.after = note.hidden === false; fire(D, "pointerup", { target: go, pointerId: 7, pointerType: "touch" }); await advance(5100); out.touchNote.later = note.hidden === false;   // (v387, check round 21, AO-1) held while the finger is down, past its 5 seconds; then on time from the lift
out.lostLift = { shown: on() }; fire(D, "pointerdown", { target: go, pointerId: 8, pointerType: "touch" }); await advance(5100); out.lostLift.held = note.hidden === false; document.hidden = true; fire(D, "visibilitychange", {}); document.hidden = false; await advance(5100); out.lostLift.later = note.hidden === false;   // a lift never heard (the app put away with the finger down): it goes on time again
console.log(JSON.stringify(out));
process.exit(0);
