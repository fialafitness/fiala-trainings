// Run by notes-v368-r1.test.js in its own process: v368's check round 1 (the parent folder's checks-v316/v368/findings-r1/R1.txt), on a 402-point
// phone in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), the app's own swipe back as CDP's own touches. The
// Mac window's finding (a classic scroll bar) is in notes-v368-r1-mac-probe.mjs.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = Array.from({ length: 26 }, (_, k) => "Row " + (k + 1) + " of the plan: keep the bar close to the shins and brace hard before each pull from the floor.").join("\n");
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      __seed({ view: "client", c: { notes: { log: [{ id: "notelong01", at: new Date().toISOString(), text: ${JSON.stringify(LONG)} }] } }, rows: [{ id: "a", label: "1", name: "Back Squat" }, { id: "b", label: "2", name: "Leg Curl" }] });
      await __wait(250); return true; };
    return true; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });

  // R1-1: a swipe back that begins with the finger resting on the Back circle (pressed: scaled to 0.97, as WebKit keeps it while the touch moves): Back stays put. Since v399 a press shrinks nothing (own); the look of then is put back here, so a button drawn smaller still never counts as one that moved
  await own("pressedBack", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); __i.set({ tab: "workouts" }); __i.fns.render(); await __wait(200); __i.fns.go({ name: "training", id: "t1" }); await __wait(500); __i.fns.forceSwipe(true); return true; })()`);
    const b = await p.evalJs(`__box(document.getElementById("back"))`);
    await p.send("DOM.enable"); await p.send("CSS.enable");
    const doc = await p.send("DOM.getDocument", { depth: -1 }), q = await p.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "header .bar > #back" });
    await p.send("CSS.forcePseudoState", { nodeId: q.result.nodeId, forcedPseudoClasses: ["active"] }); await sleep(400);
    const own = await p.evalJs(`getComputedStyle(document.getElementById("back")).transform`); await p.evalJs(`(() => { const st = document.createElement("style"); st.id = "asv368"; st.textContent = "header .bar > #back:active { transform: scale(0.97); }"; document.head.append(st); return true; })()`); await sleep(50);
    const scaled = await p.evalJs(`getComputedStyle(document.getElementById("back")).transform`);
    const y = Math.round(b.y + b.h / 2); await T("touchStart", 20, y); for (let x = 34; x <= 300; x += 14) { await sleep(16); await T("touchMove", x, y); }
    const st = await p.evalJs(`(() => { const s = __i.fns.swipeState(); return s ? { out: s.glassOut || [], in: s.glassIn || [] } : null; })()`);
    await T("touchEnd"); await sleep(1200); await p.send("CSS.forcePseudoState", { nodeId: q.result.nodeId, forcedPseudoClasses: [] });
    const r = { own, scaled, st, landed: await p.evalJs(`__i.get().view.name`) }; await p.evalJs(`(() => { document.getElementById("asv368").remove(); __i.fns.forceSwipe(false); return true; })()`); return r; });

  // R1-2: a long note, read at its end with the caret there, the phone turned sideways and back: the page comes back where it was, the note whole
  await own("turns", async () => {
    const PH = { width: 402, height: 874, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: "portraitPrimary", angle: 0 } }, LS = { width: 874, height: 402, deviceScaleFactor: 2, mobile: true, screenOrientation: { type: "landscapePrimary", angle: 90 } };
    const M = `(() => { const b = document.getElementById("cNotes"); return { y: Math.round(scrollY), h: b.clientHeight, full: b.scrollHeight }; })()`;
    await p.evalJs(`(async () => { await __notesSeed(); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
      [...document.querySelectorAll("#noteList button.co-row")].find((x) => /^Row 1/.test(x.textContent)).click(); await __wait(600); const b = document.getElementById("cNotes"); b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length); window.scrollTo(0, document.documentElement.scrollHeight); await __wait(300); return true; })()`);
    const start = await p.evalJs(M);
    await p.send("Emulation.setDeviceMetricsOverride", LS); await sleep(900); const side = await p.evalJs(M);
    await p.send("Emulation.setDeviceMetricsOverride", PH); await sleep(900); const back = await p.evalJs(M);
    return { start, side, back }; });
  return out;
}, { width: 402, height: 874, scale: 2 });
