// Run by look-v317.test.js in its own process: the Coach | Client switch in a workout's top bar (v317, measured off iOS 27.2's own switch for a
// top bar; v318 for the narrower iPhones), laid out by headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client's
// workout opened from her page) at 402, 393, 375 and 360 points; the status beside it; his Client view's foot; the lens on another workout;
// and the home-screen app's swipe back (the app's own switch for it, fns.forceSwipe) begun on the switch, and on the page.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 400) }; } };
  const width = (w) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 874, deviceScaleFactor: 3, mobile: true });
  const OPEN = `(async () => { const i = window.__i; __seed({ view: "client", t: { title: "Upper body" } });
    i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))), id: "t2", title: "Legs" });
    await __wait(100); i.fns.go({ name: "training", id: "t1" }); await __wait(400); return true; })()`;
  const BAR = `(() => { const seg = document.getElementById("viewSeg"), back = document.getElementById("back"), st = document.getElementById("status"), msg = document.getElementById("barMsg");
    if (!seg || seg.hidden || !seg.getClientRects().length) return { seg: null };
    const halves = [...seg.querySelectorAll("button")], lens = getComputedStyle(seg, "::before");
    return { vw: document.documentElement.clientWidth, seg: __box(seg), back: __box(back), msg: __box(msg), halves: halves.map((h) => ({ box: __box(h), size: getComputedStyle(h).fontSize, weight: getComputedStyle(h).fontWeight, family: getComputedStyle(h).fontFamily.split(",")[0], color: getComputedStyle(h).color })),
      lens: { w: lens.width, h: lens.height, top: lens.top, left: lens.left, bg: lens.backgroundColor + " " + lens.backgroundImage, want: (() => { const d = document.createElement("div"); d.style.background = "var(--bar-lens)"; seg.parentElement.append(d); const c = getComputedStyle(d), v = c.backgroundColor + " " + c.backgroundImage; d.remove(); return v; })(), transition: lens.transitionDuration },
      status: st ? { box: __box(st), size: getComputedStyle(st).fontSize, text: st.textContent, shown: !!st.getClientRects().length && getComputedStyle(st).display !== "none", cut: st.scrollWidth > st.clientWidth + 1 || st.scrollHeight > st.clientHeight + 1 } : null }; })()`;
  const STATUS = (t) => `(() => { const st = document.getElementById("status"); st.className = ""; st.textContent = ${JSON.stringify(t)}; return true; })()`;
  await own("w402", async () => { await p.evalJs(OPEN); await p.evalJs(STATUS("Saved")); const a = await p.evalJs(BAR);
    await p.evalJs(STATUS("Offline · will sync")); a.long = (await p.evalJs(BAR)).status; await p.evalJs(STATUS("Saved")); return a; });
  const media = (motion, scheme = "light") => p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }, { name: "prefers-color-scheme", value: scheme }] });
  await own("calm", async () => { await media("reduce"); const l = (await p.evalJs(BAR)).lens; await media("no-preference"); return l; });
  await own("dark", async () => { await media("no-preference", "dark"); const l = (await p.evalJs(BAR)).lens; await media("no-preference"); return l; });
  for (const w of [393, 375, 360]) await own("w" + w, async () => { await width(w); await p.evalJs("__wait(200)"); await p.evalJs(STATUS("Saving…")); return p.evalJs(BAR); });
  await width(402); await p.evalJs("__wait(200)");
  // the lens: a tap slides it; another workout opened in the other view lands it at once
  await own("lens", async () => p.evalJs(`(async () => { const seg = document.getElementById("viewSeg"), anims = () => document.getAnimations().filter((a) => a.effect && a.effect.target === seg && a.playState === "running").length;
    const pad = () => getComputedStyle(document.getElementById("vTraining")).paddingBottom;
    const coachPad = pad();
    seg.querySelector('[data-view="client"]').click(); await __wait(20); const tap = { running: anims(), on: seg.dataset.on, body: document.body.classList.contains("client") }; await __wait(600);
    const clientPad = pad();
    window.__i.fns.go({ name: "training", id: "t2" }); await __wait(20);   /* straight from one workout to the next (as Up next or the preview's Open), the bar staying up */
    const other = { running: anims(), on: seg.dataset.on, title: window.__i.get().view.id };
    return { tap, other, coachPad, clientPad }; })()`));
  // the swipe back (the home-screen app's, the app's own switch on): a finger begun on the switch and slid right starts none; begun on the page, it goes back
  // (20 points a step, not 18: past 187.5 points the page lands by itself. Short of that it needs the finger's speed, and a finger lifted more than 60 ms after its last step has none: here 47 to 57 ms, over 60 now and then on a busy Mac, on v403 too)
  const slide = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + k * 20, y }] }); await p.evalJs("__wait(16)"); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.evalJs("__wait(800)"); return p.evalJs(`(() => window.__i.get().view.name)()`); };
  await own("swipe", async () => { await p.evalJs(OPEN); await p.evalJs(`(() => { window.__i.fns.forceSwipe(true); return true; })()`); await p.evalJs("__wait(600)");   /* the page at rest first */
    const seg = await p.evalJs(`(() => { const r = document.getElementById("viewSeg").getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; })()`);
    const onSwitch = await slide(seg.x, seg.y);
    const onPage = await slide(40, 600);
    return { onSwitch, onPage }; });
  // the swipe back from a workout (the bar with the switch) to her page (no switch): at the let-go Saved fades with the bar's buttons and comes in at its
  // new place (it stayed, then jumped 150 points as the page landed)
  await own("fade", async () => { await p.evalJs(OPEN); await p.evalJs(`(() => { window.__i.fns.forceSwipe(true); const st = document.getElementById("status"); st.className = ""; st.textContent = "Saved"; return true; })()`); await p.evalJs("__wait(600)");
    const x0 = await p.evalJs(`Math.round(document.getElementById("status").getBoundingClientRect().left)`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 40, y: 600 }] });
    for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 40 + k * 20, y: 600 }] }); await p.evalJs("__wait(16)"); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const frames = await p.evalJs(`new Promise((res) => { const out = [], t0 = performance.now(); const f = () => { const st = document.getElementById("status"), r = st.getBoundingClientRect(); out.push({ t: Math.round(performance.now() - t0), op: +(+getComputedStyle(st).opacity).toFixed(2), vis: getComputedStyle(st).visibility, x: Math.round(r.left), text: st.textContent }); if (performance.now() - t0 < 900) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f); })`);
    return { x0, frames, view: await p.evalJs("window.__i.get().view.name") }; });
  return out;
});
