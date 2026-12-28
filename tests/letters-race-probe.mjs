// Run by letters-race.test.js in its own process: the app while document.fonts says "loading" though its "ready" has settled. WebKit has that state
// when one more font is asked for in the moment after the last one came (measured in Safari on the iOS 27.2 simulator, 28 Dec 2026); Chrome never has
// it, so a stand-in for the page's own two answers plays it (init). After 3000 looks in one breath it gives in, so a page that would freeze on an
// iPhone does not hang the test. The page's timers can be made faster (fast). The real page in headless Chrome. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const init = `(() => {
  const F = document.fonts, st = window.setTimeout.bind(window), L = window.__L = { on: false, n: 0, most: 0, looks: 0, fast: 1, wait: (ms) => new Promise((r) => st(r, ms)) };   /* wait: the real clock, for the scenes' own */
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / L.fast, ...a);
  Object.defineProperty(F, "status", { configurable: true, get: () => { if (!L.on) return "loaded"; L.looks++; if (!L.n++) st(() => { L.n = 0; }, 0); L.most = Math.max(L.most, L.n); return L.n > 3000 ? "loaded" : "loading"; } });
  Object.defineProperty(F, "ready", { configurable: true, get: () => Promise.resolve(F) });
})();`;
await runScene(async (p) => JSON.parse(await p.evalJs(`(async () => { const L = __L;
  // the client's tempo line, kept to one line by smaller letters: measured in wider ones (a rule put on), then "loading" heard with "ready" long settled, then Inter in (the rule taken off)
  const px = () => parseFloat(getComputedStyle(document.querySelector("#rows .tempo-tiles.words")).fontSize), seed = () => __seed({ client: true, rows: [{ id: "a", label: "1", name: "Press", reps: "8", tempo: "3121" }] });
  seed(); await L.wait(120); const tempo = { inter: px() }, w = document.createElement("style"); w.textContent = ".tempo-tiles .tempo-part { padding-right: 40px !important; }"; document.head.append(w); L.on = true; seed(); await L.wait(120); tempo.wide = px();
  document.fonts.dispatchEvent(new Event("loading")); await L.wait(200); tempo.meanwhile = px(); w.remove(); L.on = false; for (let k = 0; k < 100 && px() !== tempo.inter; k++) await L.wait(50); tempo.after = px();
  // letters that never come, the page's timers fifty times as fast: 20 s of them, then more
  await L.wait(300); L.looks = L.most = 0; L.fast = 50; L.on = true; document.fonts.dispatchEvent(new Event("loading")); for (let k = 0, last = -1, same = 0; k < 600 && same < 12; k++) { await L.wait(50); same = L.looks === last ? same + 1 : 0; last = L.looks; }
  const never = { looks: L.looks, most: L.most }; await L.wait(800); never.more = L.looks - never.looks; L.on = false; L.fast = 1;
  return JSON.stringify({ tempo, never }); })()`)), { init });
