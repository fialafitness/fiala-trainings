// v386: the page's own reload into a newer release, run by release-reload-v386.test.js in a process of its own (the real app/main.js with the
// browser stand-ins of env.js, its watchReleases; the clocks, the page's visibility, the worker's messages and location.reload are this probe's).
// One scene per run (argv[2]); prints, as JSON, how many reloads the page had asked for at each step, and (asked) how often it asked the worker.
//   back-known     a newer release is known (the worker said so while he looked); he leaves and comes back, then leaves again
//   back-answer    he comes back, the page asks, the worker answers 60 ms later with a newer release; then he leaves
//   launch         the page has just started (its first 0.8 s) and the worker says a newer release is on the device; then he leaves
//   late-answer    he comes back and the page asks; he leaves before the answer, which comes half a second after he left
//   woken-answer   he leaves; the answer is handed to the page ten minutes later, as the app wakes (still told it is hidden), then it is on screen
//   woken-race     he leaves; the answer comes a second later and the page is back on screen before the reload's own moment
//   busy           a sheet is up as he leaves with a newer release known (no reload); then with no sheet
//   tapped         a box is typed in as the app is left (no reload); then one that nobody can type in has the focus, only tapped (v418: the client's look, an exercise's name)
//   picking        a photo's box was pressed (the phone's picker is up, which may count as leaving): no reload until the pick has answered
import { storage } from "./env.js";
const scene = process.argv[2] || "back-known";
let NOW = 0, SEQ = 0; const Q = [], WALL0 = Date.parse("2026-12-18T20:00:00Z");   // the page's steady clock starts at its launch
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
try { performance.now = () => NOW; } catch (_) { Object.defineProperty(globalThis, "performance", { value: { now: () => NOW }, configurable: true }); }
Date.now = () => WALL0 + NOW;                                             // the wall clock follows the probe's own time
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
async function advance(ms) {
  const end = NOW + ms;
  for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); q.fn(); await flush(); }
  NOW = end; await flush();
}
const L = {}; document.addEventListener = (t, fn) => { (L[t] ||= []).push(fn); };
const fireDoc = (type, ev) => { for (const fn of [...(L[type] || [])]) fn({ type, ...ev }); };
let sheetUp = false; const qs = document.querySelector; document.querySelector = (s) => (/sheet-bg/.test(s) ? (sheetUp ? {} : null) : /crop-view|header \.bar/.test(s) ? null : qs(s));
const SW = {}; let asked = 0, answer = null;                              // answer: what the worker does with the page's "check"
navigator.serviceWorker = { controller: { postMessage: (m) => { if (m && m.type === "check") { asked++; if (answer) answer(); } } }, addEventListener: (t, fn) => { (SW[t] ||= []).push(fn); }, getRegistration: () => Promise.resolve({ update() {} }) };
const say = (n = 386) => { for (const fn of SW.message || []) fn({ data: { type: "release", current: n } }); };   // the worker: release n is on the device
let reloads = 0; location.reload = () => { reloads++; };
const vis = async (v) => { document.visibilityState = v; for (const fn of [...(L.visibilitychange || [])]) fn({ type: "visibilitychange" }); await flush(); };
const app = (await import("../app/main.js")).internals();
storage.clear(); document.visibilityState = "visible";
app.fns.watchReleases(385);                                               // this page runs release 385
const out = { scene };
if (scene === "back-known") {
  await advance(5000); say(); await advance(100); out.told = reloads;     // told while he looks
  await vis("hidden"); await advance(100); out.left = reloads;            // he leaves: the page reloads out of sight
  reloads = 0; await advance(600000); await vis("visible"); await advance(2000); out.back = reloads;   // (had it not: ) he comes back: never a reload under him
  await vis("hidden"); await advance(100); out.leftAgain = reloads;
} else if (scene === "back-answer") {
  await advance(5000); await vis("hidden"); await advance(600000); out.left = reloads;   // nothing known yet as he leaves
  answer = () => setTimeout(() => say(), 60);                              // the worker answers 60 ms after it is asked
  await vis("visible"); await advance(3000); out.back = reloads; out.asked = asked;
  await vis("hidden"); await advance(100); out.leftAgain = reloads;
} else if (scene === "launch") {
  await advance(200); say(); await advance(3000); out.told = reloads;     // 0.2 s into the page's life
  await vis("hidden"); await advance(100); out.left = reloads;
} else if (scene === "late-answer") {
  await advance(5000); await vis("hidden"); await advance(600000);
  await vis("visible"); await advance(1000); out.back = reloads; out.asked = asked;   // asked; the download takes a while
  await vis("hidden"); await advance(500); out.leftBefore = reloads;      // he has left; nothing known yet
  say(); await advance(40); out.atOnce = reloads;                          // the answer, half a second after he left: not within the same moment
  await advance(200); out.soonAfter = reloads;                             // and then, out of sight
} else if (scene === "woken-answer") {
  await advance(5000); await vis("hidden"); await advance(600000);        // ten minutes away
  say(); await advance(40); await vis("visible"); await advance(3000); out.woken = reloads;   // the answer as the app wakes, then the page on screen
  await vis("hidden"); await advance(100); out.left = reloads;
} else if (scene === "woken-race") {
  await advance(5000); await vis("hidden"); await advance(1000);
  say(); await advance(20); await vis("visible"); await advance(3000); out.back = reloads;   // back on screen 20 ms after the answer
  await vis("hidden"); await advance(100); out.left = reloads;
} else if (scene === "busy") {
  await advance(5000); say(); await advance(100); sheetUp = true;
  await vis("hidden"); await advance(100); out.leftWithSheet = reloads;
  await vis("visible"); await advance(1000); sheetUp = false; out.back = reloads;
  await vis("hidden"); await advance(100); out.left = reloads;
}
if (scene === "tapped") {
  const at = (el) => Object.defineProperty(document, "activeElement", { value: el, configurable: true, writable: true });
  await advance(5000); say(); await advance(100); at({ tagName: "TEXTAREA", readOnly: false, selectionStart: 3, selectionEnd: 3 });
  await vis("hidden"); await advance(100); out.leftTyping = reloads;
  await vis("visible"); await advance(1000); at({ tagName: "TEXTAREA", readOnly: true, selectionStart: 0, selectionEnd: 0 }); out.back = reloads;
  await vis("hidden"); await advance(100); out.left = reloads;
}
if (scene === "picking") {
  const box = { tagName: "INPUT", type: "file" };
  await advance(5000); say(); await advance(100);
  fireDoc("click", { target: box }); await advance(200);                    // the photo's box pressed: the picker comes up
  await vis("hidden"); await advance(100); out.leftPicking = reloads;      // counted as leaving: the page must stay
  await vis("visible"); await advance(500); fireDoc("change", { target: box }); await advance(100); out.picked = reloads;
  await vis("hidden"); await advance(100); out.left = reloads;
}
console.log(JSON.stringify(out));
process.exit(0);
