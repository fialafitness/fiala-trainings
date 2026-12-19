// v386: the swipe back (the iPhone's home-screen app) whose lift the page never hears, then the app put away. Run by swipe-lost-v386.test.js in a
// process of its own, on the real page in headless Chrome (chrome-page.js), the page told it is a home-screen app (navigator.standalone);
// made-up people only. A workout's page; a finger from the left edge 200 points to the right; its lift is kept from the page (stopped at the
// window, before the app's listeners); then the page is told it is hidden, and shown again. Prints the page's state at each step.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INIT = `try { Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); } catch (_) {}
window.__mute = 0; for (const t of ["touchend", "touchcancel", "pointerup", "pointercancel"]) window.addEventListener(t, (e) => { if (window.__mute > 0) e.stopImmediatePropagation(); }, true);`;
await runScene(async (p) => {
  const touch = (type, pts) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
  const state = () => p.evalJs(`(() => { const m = document.querySelector("main"), hit = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (e.closest("#rows") ? "card" : e.closest("header") ? "bar" : e.tagName.toLowerCase()) : null; }, b = document.getElementById("back").getBoundingClientRect();
    return { view: window.__i.get().view.name, swiping: m.classList.contains("swiping"), busy: document.body.classList.contains("swipe-busy"), moved: !!m.style.transform && m.style.transform !== "none", pictures: document.querySelectorAll(".swipe-under").length, reached: [hit(200, 400), hit(b.left + b.width / 2, b.top + b.height / 2)] }; })()`);
  const out = {};
  await p.evalJs(`(() => { __seed({ view: "client" }); window.__i.fns.go({ name: "training", id: "t1" }); return true; })()`); await sleep(600);
  out.before = await state();
  await touch("touchStart", [{ x: 8, y: 450, id: 1 }]); await sleep(30);
  for (let k = 1; k <= 8; k++) { await touch("touchMove", [{ x: 8 + k * 25, y: 450, id: 1 }]); await sleep(20); }
  out.sliding = await state();
  await p.evalJs(`(window.__mute = 1, true)`); await touch("touchEnd", []); await sleep(60); await p.evalJs(`(window.__mute = 0, true)`);
  await sleep(1500); out.liftLost = await state();
  await p.evalJs(`(() => { let v = "hidden"; Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v }); window.__vis = (x) => { v = x; document.dispatchEvent(new Event("visibilitychange")); }; window.__vis("hidden"); return true; })()`); await sleep(900);
  await p.evalJs(`(window.__vis("visible"), true)`); await sleep(600);
  out.backOnScreen = await state();
  return out;
}, { width: 402, height: 874, scale: 2, init: INIT });
