// Run by notes-v368.test.js in its own process. v368 (the owner's iPhone, 10 Dec 2026, a screenshot of the Notes page mid-swipe: "on swiping back for
// a second the animation of the top buttons is not smooth as it's changing from" ✓ "to select"): the swipe back from a note's own page (Back, the
// exercise's name, Messages, ✓) to Notes, Only you (Back, Messages, Select): Messages sat in the same slot on both bars (one button to its right), so
// it stood still where it was while Select came in over it, then jumped as the page landed. Now a button's place is measured: in another place it goes
// and comes with the bar's others (UIKit's cross-fade). Also v367's check round 8, R8-1 (his "Yes fix"): a long note's box measured again when the
// window changes size. In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone, the app's own
// swipe back from the screen's edge as CDP's own touches.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = Array.from({ length: 24 }, (_, k) => "Row " + (k + 1) + " of the plan: keep the bar close to the shins and brace hard before each pull from the floor.").join("\n");
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Back & Bicep", date: d }, EX = { id: "a", name: "Neutral-grip pull-up" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view: "client", c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Test", workout: W, ex: EX }, { id: "notelong01", at: at(2), text: ${JSON.stringify(LONG)} }] } }, t: { title: "Back & Bicep" }, rows: [{ id: "a", label: "1", name: "Neutral-grip pull-up" }, { id: "b", label: "2", name: "Close-grip pull-up" }] });
      i.set({ tab: "notes" }); f.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300); return true; };
    window.__btn = (root, id) => { const el = root.querySelector("#" + id); if (!el || el.hidden) return null; const cs = getComputedStyle(el); if (cs.display === "none") return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.left), vis: cs.visibility, op: +(+cs.opacity).toFixed(2), anim: el.getAnimations().length }; };
    window.__bars = () => { const bars = [...document.querySelectorAll("header .bar")], live = document.querySelector("header .bar"); return bars.map((b) => ({ live: b === live, msg: __btn(b, "barMsg"), sel: __btn(b, "selBtn"), done: __btn(b, "noteSave"), back: __btn(b, "back") })); };
    return true; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  const swipe = async (to = 300) => { await T("touchStart", 6, 500); for (let x = 16; x <= to; x += 14) { await sleep(16); await T("touchMove", x, 500); } const mid = await p.evalJs(`__bars()`); await T("touchEnd"); await sleep(90); const fade = await p.evalJs(`__bars()`); await sleep(1100); return { mid, fade, landed: await p.evalJs(`__bars()`) }; };

  // the note's own page (an exercise's note: its name in the bar, Messages, ✓) swiped back to Notes, Only you (Messages, Select)
  await own("noteToNotes", async () => {
    await p.evalJs(`(() => { __i.fns.forceSwipe(true); return true; })()`);
    await p.evalJs(`(async () => { await __notesSeed(); [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Neutral-grip/.test(x.textContent)).click(); await __wait(700); return true; })()`);
    const onNote = await p.evalJs(`__bars()`), sw = await swipe();
    const r = { onNote, ...sw, page: await p.evalJs(`__i.fns.settingsPage().open || ""`) };
    await p.evalJs(`(() => { __i.fns.forceSwipe(false); return true; })()`); return r; });

  // a swipe back whose buttons are where they were (a workout to its client's page: Back and Messages stay put, none of them fades)
  await own("workoutToClient", async () => {
    await p.evalJs(`(() => { __i.fns.forceSwipe(true); return true; })()`);
    await p.evalJs(`(async () => { await __notesSeed(); document.getElementById("back").click(); await __wait(400); __i.set({ tab: "workouts" }); __i.fns.render(); await __wait(300); __i.fns.go({ name: "training", id: "t1" }); await __wait(500); return true; })()`);
    const sw = await swipe();
    const r = { ...sw, view: await p.evalJs(`__i.get().view.name`) };
    await p.evalJs(`(() => { __i.fns.forceSwipe(false); return true; })()`); return r; });

  // R8-1: a long note without a link open while the phone turns from sideways to upright: its box grows to its words
  await own("resize", async () => {
    await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 2, mobile: true }); await sleep(400);
    await p.evalJs(`(async () => { await __notesSeed(); [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Row 1 of the plan/.test(x.textContent)).click(); await __wait(700); return true; })()`);
    const wide = await p.evalJs(`(() => { const b = document.getElementById("cNotes"); return { h: b.clientHeight, full: b.scrollHeight }; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await sleep(600);
    return { wide, upright: await p.evalJs(`(() => { const b = document.getElementById("cNotes"); return { h: b.clientHeight, full: b.scrollHeight }; })()`) }; });
  return out;
}, { width: 402, height: 874, scale: 2 });
