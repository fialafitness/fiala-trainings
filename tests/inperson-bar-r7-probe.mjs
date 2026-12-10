// Run by inperson-bar.test.js in its own process: v366's check round 7 (R7-1, R7-2), on a fresh page. Her short workout at its end, a sync redraw (his
// new weight) with a scroll event at once: paintBar reads the half-built page (every name box still at its CSS height), as WebKit's first scroll event
// does (Chrome's scroll anchoring sends none of its own); a frame later the name boxes grow back and the page is as tall as before, so no observer is
// told. At rest the fold must match the page as finished. Short names, and one that wraps; pages that scroll 13, 14, 20 and 40.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const setH = async (h) => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: h, deviceScaleFactor: 3, mobile: true }); await p.evalJs("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))"); };
  const out = {};
  for (const LONG of [false, true]) {
    const seed = `(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const names = ${LONG} ? ["Single-arm dumbbell Romanian deadlift to row", "Romanian deadlift"] : ["Back squat", "Romanian deadlift"];
      const rows = names.map((name, k) => ({ id: "r" + k, label: String(k + 1), name, sets: 3, weights: ["50", "50", "50"], reps: "8" }));
      __seed({ client: true, view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); await __wait(500); return Math.round(document.querySelector("main").getBoundingClientRect().bottom + scrollY); })()`;
    await setH(1600); const C = await p.evalJs(seed);
    for (const m of [13, 14, 20, 40]) { await setH(C - m); await p.evalJs(seed);
      out[(LONG ? "long" : "short") + m] = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, se = document.scrollingElement, h = document.querySelector("header");
        window.scrollTo(0, 99999); await __wait(300);
        const t = i.maps.trainings.get("t1"); t.rows[0].weights = ["50", "55", "55"]; f.render(); window.dispatchEvent(new Event("scroll")); await __wait(500);
        return { y: Math.round(scrollY), max: Math.round(se.scrollHeight - se.clientHeight), bxp: h.style.getPropertyValue("--bxp") }; })()`); } }
  return out;
}, { width: 402, height: 874 });
