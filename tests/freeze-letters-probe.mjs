// Run by freeze-letters.test.js in its own process: the real page in headless Chrome with a stand-in for document.fonts that behaves as WebKit's does
// while a letter file is still on its way and another came from memory in the same drawing: status "loading", and `ready` a promise already settled
// (measured on the iOS 27.2 simulator, 28 Dec 2026). It counts how often the letters' state is asked for with nothing else let run in between: over
// 500 times is the endless loop, noted and broken off so that this page can go on (his iPhone's never could). A client's week is drawn, its names
// measured; then the letters come in, wider, 2.2 s on; the same with `ready` settling only then, as every browser has it most times (a first open on a
// weak signal); then letters that never come, with the page's timers run fifty times as fast;
// last the month, opened while they are on their way, 0.2 s before they land.
import { runScene } from "./chrome-page.js";
const init = `(() => { const real = document.fonts, L = window.__letters = { status: "loaded", ready: null, loop: false, most: 0, all: 0, asks: [], fast: 1 }; let n = 0; const st = window.setTimeout.bind(window); L.wait = (ms) => new Promise((r) => st(r, ms));   /* the real clock, for the scene's own waits */
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / L.fast, ...a);
  const stand = { get status() { if (!n++) st(() => { n = 0; }, 0); L.most = Math.max(L.most, n); L.all++; if (/fitChips/.test(new Error().stack)) L.asks.push(Math.round(performance.now())); if (n > 500) { L.loop = true; return "loaded"; } return L.status; }, get ready() { return L.ready || Promise.resolve(stand); },
    get size() { return real.size; }, load: (...a) => real.load(...a), check: (...a) => real.check(...a), forEach: (...a) => real.forEach(...a), addEventListener: (...a) => real.addEventListener(...a), removeEventListener: (...a) => real.removeEventListener(...a), [Symbol.iterator]: () => real[Symbol.iterator]() };
  Object.defineProperty(document, "fonts", { configurable: true, get: () => stand }); })()`;
runScene(async (p) => JSON.parse(await p.evalJs(`(async () => { const L = window.__letters, { fns, maps } = window.__i, out = {};
  const day = (k) => { const d = new Date(fns.today() + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + k); return fns.localIso(d); };
  const marks = (box = "#week") => { const R = {}; for (const n of document.querySelectorAll(box + " .day-ev-t")) if (n.offsetWidth) R[n.textContent] = n.classList.contains("over") && R[n.textContent] !== false; return R; };   /* (a day that stands in two months: both its chips) */
  const week = () => { __seed({ client: false, view: "client" }); maps.trainings.clear(); ["Legs", "Shoulders and arms"].forEach((title, k) => maps.trainings.set("t" + k, { id: "t" + k, clientId: "c1", title, date: day(k), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + k, name: "Squat", sets: "3", reps: "10" }] })); };
  L.status = "loading"; week(); fns.render(); await L.wait(150); out.drawn = { loop: L.loop, most: L.most, marks: marks() };
  const s = document.createElement("style"); s.textContent = ".day-ev-t { letter-spacing: 7px; }";
  /* the letters in, wider, nothing drawn again by hand: are the names measured before a timer of 0.4 s set at that very moment? (a busy Mac is late with both) */
  const land = async (then, box) => { document.head.append(s); L.status = "loaded"; if (then) then(); await L.wait(400); const soon = marks(box); for (let k = 0; k < 160 && !marks(box).Legs; k++) await L.wait(50); return { soon, then: marks(box) }; };
  await L.wait(2050); out.in = await land(); await L.wait(300); const was = L.asks.length, all = L.all; await L.wait(1500); out.quiet = L.asks.length - was; out.quietAll = L.all - all;
  s.remove(); fns.render(); let settle; L.ready = new Promise((r) => (settle = r)); L.status = "loading"; fns.render(); await L.wait(2200); out.pending = { before: marks(), ...(await land(settle)) }; L.ready = null;
  s.remove(); fns.render(); await L.wait(100); L.asks.length = L.all = 0; L.fast = 50; L.status = "loading"; fns.render(); for (let k = 0, last = -1, same = 0; k < 1200 && same < 16; k++) { await L.wait(50); same = L.all === last ? same + 1 : 0; last = L.all; }   /* until nothing has asked for 0.8 s (40 s of the page's own clock) */
  out.never = { asks: L.asks.length, looks: L.all, loop: L.loop };
  L.fast = 1; L.status = "loaded"; fns.render(); L.all = 0; L.status = "loading"; fns.render(); for (let k = 0; k < 100 && L.all < 6; k++) await L.wait(50); out.again = L.all;   /* once they came, the next letters get their looks again */
  /* the month opened while the letters are on their way, and they land 0.2 s after its drawing: one wait serves every chip on the page, not only those it was asked for (the week's, drawn first) */
  L.status = "loaded"; await L.wait(200); fns.render(); await L.wait(100); L.status = "loading"; fns.render(); await L.wait(200); document.querySelector("#calToggle").click(); await L.wait(200); const was2 = marks("#calTrack"); out.month = { before: was2, ...(await land(null, "#calTrack")) };
  return JSON.stringify(out); })()`)), { width: 402, height: 812, scale: 1, dark: true, init });
