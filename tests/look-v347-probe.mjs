// Run by look-v347.test.js in its own process (argument "dark" for the dark look). v347 (the owner's asks of 5 Dec 2026): the strip under the clock is
// read from #topEdge (the blur came when iOS found no pinned colour there), and the keyboard moves only the chat. In headless Chrome (chrome-page.js:
// the real page, its CSS and app code, made-up people) on a 402-point phone with an iPhone's clock-strip safe area (62 points): #topEdge's box, its
// colour against the page's, what it paints (the band under it captured with it and without it, a workout scrolled under it), the header's width;
// and the note sheet's chat as a 2- to 5-line answer grows in its box (round 16, F4).
import { runScene } from "./chrome-page.js";
const dark = process.argv[2] === "dark";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = { dark };
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 62, topMax: 62, bottom: 34, bottomMax: 34, left: 0, right: 0 } }); await sleep(100);
  await own("edge", async () => {
    await p.evalJs(`(async () => { __seed({ rows: Array.from({ length: 10 }, (_, k) => ({ id: "r" + k, label: String(k + 1), name: "Exercise " + (k + 1) })) }); await __wait(300); window.scrollTo(0, 400); await __wait(300); return true; })()`);
    const m = await p.evalJs(`(() => { const e = document.getElementById("topEdge"), cs = e ? getComputedStyle(e) : null, h = document.querySelector("header");
      return { box: e ? __box(e) : null, position: cs && cs.position, color: cs && cs.backgroundColor, page: getComputedStyle(document.body).backgroundColor, surface: __color("var(--surface)"), header: __box(h), width: innerWidth, scrolled: scrollY }; })()`);
    await p.evalJs(`(() => { const d = document.createElement("div"); d.id = "__under"; d.style.cssText = "position:fixed;left:0;right:0;top:56px;height:28px;z-index:5;background:repeating-linear-gradient(90deg,#d00 0 6px,#00a 6px 12px);pointer-events:none"; document.body.append(d); return true; })()`);   /* something under the band to see */
    const shot = async () => (await p.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: m.scrolled + 56, width: 402, height: 28, scale: 1 } })).result.data;   /* (the clip is in the page's own coordinates: the band on screen, scrolled) */
    const withIt = await shot();
    await p.evalJs(`(() => { document.getElementById("topEdge").style.display = "none"; return true; })()`); await sleep(150);
    const without = await shot();
    await p.evalJs(`(() => { document.getElementById("topEdge").style.display = ""; document.getElementById("__under").remove(); return true; })()`);
    return { ...m, samePixels: withIt === without, shotBytes: withIt.length };
  });
  // round 16 F4: the note sheet's chat at its newest; the answer grows from one line to five in its box
  await own("grow", () => p.evalJs(`(async () => { const i = __i, f = i.fns; window.scrollTo(0, 0);
    const at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
    const posts = Array.from({ length: 12 }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: at(k), by: "client", text: "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" }));
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts }] }); await __wait(200);
    const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500);
    const body = document.getElementById("psBody"), ta = document.getElementById("psChatText"), bar = document.getElementById("psChatBar");
    if (!ta || !bar) return { noBar: true };
    const newest = () => { const b = [...body.querySelectorAll(".ps-chat > *")].filter((e) => e.getClientRects().length).pop(); return b ? b.getBoundingClientRect().bottom : null; };
    const rows = []; let words = "";
    for (let k = 1; k <= 5; k++) { words += (k > 1 ? "\\n" : "") + "Line " + k + " of my answer"; ta.value = words; ta.dispatchEvent(new Event("input")); await __wait(120);
      rows.push({ lines: k, box: Math.round(ta.getBoundingClientRect().height), gap: Math.round(bar.getBoundingClientRect().top - newest()), shown: Math.round(body.getBoundingClientRect().bottom - newest()) }); }
    ta.value = ""; ta.dispatchEvent(new Event("input")); f.closePosts();
    return { rows }; })()`));
  if (dark) return out;
  // round 16 F4 and F5 on the conversation page with the keys up (a phone's keyboard stood in for as the app reads one: the visual viewport
  // shorter than the window, its resize sent; the page then takes its own scroll, .kb-own): the answer growing from one line to five; then the
  // phone turned (874 by 402, the keys 232 tall) and back
  await own("page", async () => {
    const a = await p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); window.scrollTo(0, 0);
      const at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
      const posts = Array.from({ length: 12 }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: at(k), by: "client", text: "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" }));
      __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts }] }); await __wait(200);
      f.openPost("t1", "a", null); await __wait(600);
      window.__vd = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); window.__kb = 0; Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return window.__vd.get.call(this) - window.__kb; } });
      const ta = document.getElementById("pcText"), thr = document.getElementById("postThread"), field = () => document.querySelector("#postCompose .pc-field");
      ta.focus(); window.__kb = 336; visualViewport.dispatchEvent(new Event("resize")); await __wait(900);
      const newest = () => { const b = [...thr.querySelectorAll(".th-b")].filter((e) => e.getClientRects().length).pop(); return b ? b.getBoundingClientRect().bottom : null; };
      const rows = []; let w = "";
      for (let k = 1; k <= 5; k++) { w += (k > 1 ? "\\n" : "") + "Line " + k + " of my answer"; ta.value = w; ta.dispatchEvent(new Event("input")); await __wait(200); rows.push({ lines: k, box: Math.round(field().getBoundingClientRect().height), gap: Math.round(field().getBoundingClientRect().top - newest()) }); }
      ta.value = ""; ta.dispatchEvent(new Event("input")); await __wait(200);
      return { own: thr.classList.contains("kb-own"), rows, portrait: { thread: __box(thr), page: __box(document.getElementById("vPost")) } }; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 3, mobile: true }); await sleep(100);
    const turned = await p.evalJs(`(async () => { window.__kb = 232; window.dispatchEvent(new Event("resize")); visualViewport.dispatchEvent(new Event("resize")); await __wait(900);
      const th = document.getElementById("postThread"); return { own: th.classList.contains("kb-own"), thread: __box(th), page: __box(document.getElementById("vPost")), width: innerWidth }; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(100);
    const back = await p.evalJs(`(async () => { window.__kb = 336; window.dispatchEvent(new Event("resize")); visualViewport.dispatchEvent(new Event("resize")); await __wait(900);
      const th = document.getElementById("postThread"), o = { own: th.classList.contains("kb-own"), thread: __box(th), page: __box(document.getElementById("vPost")) };
      document.getElementById("pcText").blur(); window.__kb = 0; visualViewport.dispatchEvent(new Event("resize")); await __wait(800); Object.defineProperty(VisualViewport.prototype, "height", window.__vd); return o; })()`);
    return { ...a, turned, back };
  });
  // round 16 F3: with the keys up, the view panned (iOS moves the visual viewport down 120 when a drag passes to the page) and back to 0: where the
  // conversation page's answer box and the note sheet's bar are, at once and 0.8 s later (the keys' top at 874 - 336 = 538)
  await own("pan", () => p.evalJs(`(async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); window.scrollTo(0, 0);
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Felt my lower back round. Can you check?" }] }] }); await __wait(200);
    const hd = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"), od = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "offsetTop"); let kb = 0, off = 0;
    Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return hd.get.call(this) - kb; } }); Object.defineProperty(VisualViewport.prototype, "offsetTop", { configurable: true, get() { return off; } });
    const tell = () => { visualViewport.dispatchEvent(new Event("scroll")); visualViewport.dispatchEvent(new Event("resize")); };
    const run = async (focusBox, part) => { const down = __box(part()); focusBox().focus(); kb = 336; tell(); await __wait(900); const up = __box(part());
      off = 120; tell(); await __wait(400); const panned = __box(part()); off = 0; tell(); await __wait(30); const back = __box(part()); await __wait(800); const later = __box(part());
      focusBox().blur(); kb = 0; tell(); await __wait(600); return { down, up, panned, back, later }; };
    try {
      f.openPost("t1", "a", null); await __wait(600);
      const page = await run(() => document.getElementById("pcText"), () => document.getElementById("postCompose")); f.goBackNow(); await __wait(400);
      const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500);
      const sheet = await run(() => document.getElementById("psChatText"), () => document.getElementById("psChatBar")); f.closePosts();
      return { keysTop: innerHeight - 336, page, sheet };
    } finally { Object.defineProperty(VisualViewport.prototype, "height", hd); Object.defineProperty(VisualViewport.prototype, "offsetTop", od); } })()`));
  return out;
}, { dark });
