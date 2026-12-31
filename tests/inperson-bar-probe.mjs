// Run by inperson-bar.test.js in its own process: v366's In person in the top bar's glass (his ask of 8 Dec 2026, his picks after the pictures in
// .claude/mockups/session-type/, approved "as it is" on Bar-and-line.jpg), laid out by headless Chrome (chrome-page.js: the real page, its CSS and
// app code, made-up people only). What each case shows at the top of the workout, half folded and scrolled; his switch; her line filling as she opens
// the workout; a larger Text Size on a narrow phone; Reorder and a template; and the swipe back from the workout, and back to it.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 400) }; } };
  const width = (w, h = 874) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 3, mobile: true });
  const media = (motion, scheme = "light") => p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion }, { name: "prefers-color-scheme", value: scheme }] });
  // a made-up client on a 10-session package, four sessions done, today's workout (seven exercises: a page that scrolls) the fifth
  const SEED = (o = {}) => `(async () => { const i = window.__i, f = i.fns, o = ${JSON.stringify(o)};
    const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return f.localIso(d); };
    const plan = o.noPlan ? undefined : { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40), ...(o.virtual ? { sessionType: "virtual" } : {}) };
    const rows = [["a", "1", "Back Squat"], ["b", "2a", "Romanian deadlift"], ["c", "2b", "Walking Lunge"], ["d", "3", "Leg Press"], ["e", "4", "Leg Curl"], ["f", "5", "Calf raise"], ["g", "6", "Plank"]].map(([id, label, name]) => ({ id, label, name }));
    const late = o.late ? { skippedAt: day(0) + "T08:00:00.000Z", lateCancel: day(0) + "T08:00:00.000Z" } : {};
    __seed({ client: !!o.client, view: o.view || "training", rows, c: plan ? { plan } : {}, t: { title: "Legs", ...(o.off ? {} : { inPerson: true }), ...late } });
    for (const [k, n] of [["s1", -30], ["s2", -20], ["s3", -10], ["s4", -5]]) i.maps.trainings.set(k, { id: k, clientId: "c1", title: "Full body", date: day(n), createdAt: "2026-11-01T10:00:00.000Z", completedAt: day(n) + "T18:00:00.000Z", skippedAt: null, inPerson: true, rows: [] });
    if (o.preview) f.setPreview(true);
    i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); await __wait(o.client || o.preview ? 900 : 150); return true; })()`;   /* (her line, at its length: the four sessions came after the first drawing) */
  const M = `(() => { const $ = (id) => document.getElementById(id), h = document.querySelector("header"), bs = getComputedStyle(h, "::before"), row = $("bxRow"), sw = $("bxSwitch"), ln = $("barLine"), tx = $("bxText"), mini = $("bxMini");
    const shown = (el) => !!el && !el.hidden && !!el.getClientRects().length;
    return { vw: document.documentElement.clientWidth, y: Math.round(window.scrollY), bx: shown($("bx")) ? __box($("bx")) : null, row: __box(row), rowOp: +(+getComputedStyle(row).opacity).toFixed(3), rowVis: getComputedStyle(row).visibility, rowY: getComputedStyle(row).transform,
      glyph: __box($("bxGlyph")), glyphColor: getComputedStyle($("bxGlyph")).color, kind: $("bxGlyph").dataset.kind || "", text: tx.textContent.replace(/\\s+/g, " ").trim(), textBox: __box(tx), textCut: tx.scrollWidth > tx.clientWidth + 0.5,
      sw: shown(sw) ? { box: __box(sw), on: sw.getAttribute("aria-checked"), role: sw.getAttribute("role"), name: sw.getAttribute("aria-labelledby") } : null,
      mini: shown(mini) ? { box: __box(mini), fill: +(parseFloat(getComputedStyle(mini.firstElementChild).width) / mini.getBoundingClientRect().width * 100).toFixed(1) } : null,
      line: shown(ln) ? { box: __box(ln), op: +(+getComputedStyle(ln).opacity).toFixed(3), fill: +(parseFloat(getComputedStyle(ln.firstElementChild).width) / ln.getBoundingClientRect().width * 100).toFixed(1) } : null,
      frostBottom: bs.bottom, frostOp: +bs.opacity, gone: h.classList.contains("bx-gone"), off: row.classList.contains("off"), bxon: document.querySelector("main").classList.contains("bxon"),
      title: __box($("tTitle")), bar: __box(document.querySelector("header .bar")), back: __box($("back")), more: __box($("tMore")), oldPill: !!$("sessionPill") || !!$("sessionRow"),
      brand: __color("var(--brand)"), grey: __color("var(--text-secondary)") }; })()`;
  const at = async (y) => { await p.evalJs(`(async () => { window.scrollTo(0, ${y}); window.dispatchEvent(new Event("scroll")); await __wait(80); return true; })()`); return p.evalJs(M); };
  const look = async (o) => { await p.evalJs(SEED(o)); return { top: await at(0), mid: await at(28), end: await at(400) }; };
  await media("no-preference");
  await own("coach", () => look({}));
  await own("off", () => look({ off: true }));
  await own("virtual", () => look({ virtual: true }));
  await own("late", () => look({ late: true }));
  await own("noPlan", () => look({ noPlan: true }));
  await own("client", () => look({ client: true }));
  await own("clientOff", () => look({ client: true, off: true }));
  await own("clientLate", () => look({ client: true, late: true }));
  await own("clientNoPlan", () => look({ client: true, noPlan: true }));
  await own("clientVirtual", () => look({ client: true, virtual: true }));
  await own("preview", () => look({ preview: true }));
  // his switch: one tap, the workout on her own (saved), the line gone; again, back on
  await own("tap", async () => { await p.evalJs(SEED({})); const before = await p.evalJs(M);
    const a = await p.evalJs(`(async () => { document.getElementById("bxSwitch").click(); await __wait(120); return window.__i.maps.trainings.get("t1").inPerson === true; })()`); const off = await p.evalJs(M);
    const b = await p.evalJs(`(async () => { document.getElementById("bxSwitch").click(); await __wait(120); return window.__i.maps.trainings.get("t1").inPerson === true; })()`); const on = await p.evalJs(M);
    return { before: before.text, afterOff: { inPerson: a, text: off.text, sw: off.sw && off.sw.on, line: !!off.line, off: off.off }, afterOn: { inPerson: b, text: on.text, sw: on.sw && on.sw.on, line: !!on.line } }; });
  // a failed save's banner at the top of the workout: under the row, never behind it
  await own("banner", async () => { await p.evalJs(SEED({})); return p.evalJs(`(async () => { const b = document.getElementById("saveBanner"); b.hidden = false; window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); await __wait(80); const out = { banner: __box(b), bx: __box(document.getElementById("bx")) }; b.hidden = true; return out; })()`); });
  // a template, and Reorder: no row
  await own("template", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, T = "00000000-0000-4000-8000-0000000000f1"; __seed({ view: "training" });
    i.maps.clients.set(T, { id: T, name: "Templates", kind: "templates" }); const t = i.maps.trainings.get("t1"); t.clientId = T; t.inPerson = true; i.set({ renderedTraining: null }); f.render(); await __wait(120);
    return { bx: !document.getElementById("bx").hidden, bxon: document.querySelector("main").classList.contains("bxon") }; })()`));
  await own("reorder", async () => { await p.evalJs(SEED({})); const r = await p.evalJs(`(async () => { const f = window.__i.fns, $ = (id) => document.getElementById(id); f.startOrder("t1"); await __wait(150);
    const on = { bx: !$("bx").hidden, bxon: document.querySelector("main").classList.contains("bxon"), line: !$("barLine").hidden }; f.doneOrder(); await __wait(150); return { on, after: { bx: !$("bx").hidden, bxon: document.querySelector("main").classList.contains("bxon") } }; })()`); return r; });
  // her line: it fills from the left as she opens the workout from her page; Back to it shows it at its length at once; Reduce Motion: at once
  const FILL = `(async () => { const f = window.__i.fns, el = () => document.getElementById("bxMini").firstElementChild, w = () => +(parseFloat(getComputedStyle(el()).width) / document.getElementById("bxMini").getBoundingClientRect().width * 100).toFixed(1);
    f.go({ name: "client", id: "c1" }); await __wait(150); f.go({ name: "training", id: "t1" }); await __wait(40); const early = w(); await __wait(900); const late = w();
    f.go({ name: "client", id: "c1" }, true); await __wait(150); f.go({ name: "training", id: "t1" }, true); await __wait(20); const back = w(); return { early, late, back }; })()`;
  await own("fill", async () => { await p.evalJs(SEED({ client: true, view: "client" })); return p.evalJs(FILL); });
  await own("fillCalm", async () => { await media("reduce"); await p.evalJs(SEED({ client: true, view: "client" })); const r = await p.evalJs(FILL); await media("no-preference"); return r; });
  // the largest Text Size the app follows (1.5x) on a 320-point phone: the glass reaches further, the words end in "…" before the switch or her line
  await own("big", async () => { await width(320, 640); const r = {};
    for (const [k, o] of [["coach", { virtual: true }], ["client", { client: true, virtual: true }], ["late", { late: true }]]) { await p.evalJs(SEED(o)); await p.evalJs(`(async () => { document.documentElement.style.fontSize = "24px"; window.__i.set({ renderedTraining: null }); window.__i.fns.render(); window.dispatchEvent(new Event("scroll")); await __wait(150); return true; })()`); r[k] = { top: await at(0), end: await at(400) }; }
    await p.evalJs(`(() => { document.documentElement.style.fontSize = ""; return true; })()`); await width(402); await p.evalJs("__wait(150)"); return r; });
  await own("dark", async () => { await media("no-preference", "dark"); await p.evalJs(SEED({})); const r = { top: await at(0), end: await at(400) }; await media("no-preference"); return r; });
  // the swipe back (the home-screen app's, the app's own switch on): from the workout the row goes with the page and the glass eases back; to her page
  // (v418: carried past the middle, 187.5 points, before the finger lifts: short of it the page lands only by the finger's speed, and on a busy Mac the lift comes over 60 ms after the last step, a rest, and it went back)
  const slide = async (x, y, n = 12, step = 20, keep = false) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let k = 1; k <= n; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + k * step, y }] }); await p.evalJs("__wait(16)"); }
    if (keep) return null; await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return true; };
  const on = async (x, y, to = 300) => { for (x += 20; x <= to; x += 20) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] }); await p.evalJs("__wait(16)"); } };
  const HELD = `(() => { const bx = document.getElementById("bx"), m = document.querySelector("main"), h = document.querySelector("header");
    return { bxT: bx.style.transform, mainT: m.style.transform, bxf: h.style.getPropertyValue("--bxf"), under: !!document.querySelector(".swipe-under") }; })()`;
  await own("swipeOut", async () => { await p.evalJs(SEED({ view: "client" })); await p.evalJs(`(async () => { window.__i.fns.go({ name: "training", id: "t1" }); window.__i.fns.forceSwipe(true); await __wait(600); return true; })()`);
    await slide(40, 600, 8, 18, true); const held = await p.evalJs(HELD); await on(184, 600);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.evalJs("__wait(900)");
    const landed = await p.evalJs(`(() => ({ view: window.__i.get().view.name, bx: !document.getElementById("bx").hidden, line: !document.getElementById("barLine").hidden, bxT: document.getElementById("bx").style.transform, bxf: document.querySelector("header").style.getPropertyValue("--bxf"), frostBottom: getComputedStyle(document.querySelector("header"), "::before").bottom }))()`);
    return { held, landed }; });
  // and back to the workout from a page opened on it (her Health & safety, from the note at the workout's top): its picture carries the row, coming in with it
  await own("swipeIn", async () => { await p.evalJs(SEED({ view: "client" })); await p.evalJs(`(async () => { const i = window.__i, f = i.fns, c = i.maps.clients.get("c1"); c.choices = { health: { state: "agreed", at: "2026-11-01T10:00:00.000Z", by: "client" } }; c.health = { limits: [{ id: "h1", text: "Left knee: no deep squats", at: "2026-11-01T10:00:00.000Z" }] };
    f.go({ name: "training", id: "t1" }); f.forceSwipe(true); await __wait(400); document.getElementById("limitsNote").click(); await __wait(500); window.scrollTo(0, 120); window.dispatchEvent(new Event("scroll")); await __wait(100); return true; })()`);
    const sub = await p.evalJs(`(() => ({ bx: !document.getElementById("bx").hidden, page: window.__i.get().view.name, safety: !document.getElementById("vSafety").hidden }))()`);
    await slide(40, 600, 8, 18, true);
    const held = await p.evalJs(`(() => { const w = document.querySelector("header .bx-win"), k = w && w.querySelector(".bx"), r = k && k.firstElementChild; return { copy: !!k, pos: k && k.style.position, top: w && w.style.top, h: w && w.style.height, ids: k ? k.querySelectorAll("[id]").length : -1, text: r ? r.textContent.replace(/\\s+/g, " ").trim() : null, bxf: document.querySelector("header").style.getPropertyValue("--bxf"), underGlass: !!document.querySelector(".swipe-under .bx"), bar: document.querySelector("header").style.getPropertyValue("--bar") }; })()`);   /* (check round 1, B1: the page underneath's row rides in the header, above the glass, never in its picture under it) */
    await on(184, 600); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.evalJs("__wait(900)");
    const landed = await p.evalJs(M), left = await p.evalJs(`(() => document.querySelectorAll(".bx-win").length)()`);
    return { sub, held, left, landed: { text: landed.text, bx: landed.bx, frostBottom: landed.frostBottom, training: await p.evalJs("(() => !document.getElementById('vTraining').hidden && document.getElementById('vSafety').hidden)()") } }; });
  // check round 2, R2-2: a short workout (her app folds the cards she is not on): room at its foot to fold the row away whole; one that fits never scrolls
  await own("short", async () => { const r = {};
    for (const n of [1, 2]) { await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const rows = ["Back Squat", "Romanian deadlift"].slice(0, ${n}).map((name, k) => ({ id: "r" + k, label: String(k + 1), name }));
      __seed({ client: true, view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      for (const [k, m] of [["s1", -30], ["s2", -20], ["s3", -10], ["s4", -5]]) i.maps.trainings.set(k, { id: k, clientId: "c1", title: "Full body", date: day(m), createdAt: "2026-11-01T10:00:00.000Z", completedAt: day(m) + "T18:00:00.000Z", skippedAt: null, inPerson: true, rows: [] });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); await __wait(900); return true; })()`);
      r["n" + n] = await p.evalJs(`(async () => { const se = document.scrollingElement; window.scrollTo(0, se.scrollHeight); window.dispatchEvent(new Event("scroll")); await __wait(150); const h = document.querySelector("header");
        return { max: Math.round(se.scrollHeight - se.clientHeight), bxp: h.style.getPropertyValue("--bxp"), gone: h.classList.contains("bx-gone") }; })()`); }
    return r; });
  // check round 2, R2-3: folded past half its strength his switch takes no tap (a real finger on it); less folded, it does
  await own("faded", async () => { await p.evalJs(SEED({})); const r = {};
    const tapSwitch = async () => { const c = await p.evalJs(`(() => { const b = document.getElementById("bxSwitch").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.evalJs("__wait(250)");
      return p.evalJs(`(() => ({ inPerson: window.__i.maps.trainings.get("t1").inPerson === true, pe: getComputedStyle(document.getElementById("bxSwitch")).pointerEvents, op: +(+getComputedStyle(document.getElementById("bxRow")).opacity).toFixed(2) }))()`); };
    for (const [k, y] of [["y25", 25], ["y10", 10]]) { await p.evalJs(`(async () => { window.scrollTo(0, ${y}); window.dispatchEvent(new Event("scroll")); await __wait(150); return true; })()`); r[k] = await tapSwitch(); }
    return r; });
  // check round 3, R3-1 and R3-2: Back to a short workout that shrank while she was on its conversation (a sync took an exercise off) lands at its
  // new end folded; and a failed save's banner going away gives the short page its room again
  const SHORT = (n) => `(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
    const rows = ["Back Squat", "Romanian deadlift", "Walking Lunge"].slice(0, ${n}).map((name, k) => ({ id: "r" + k, label: String(k + 1), name }));
    __seed({ client: true, view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
    for (const [k, m] of [["s1", -30], ["s2", -20], ["s3", -10], ["s4", -5]]) i.maps.trainings.set(k, { id: k, clientId: "c1", title: "Full body", date: day(m), createdAt: "2026-11-01T10:00:00.000Z", completedAt: day(m) + "T18:00:00.000Z", skippedAt: null, inPerson: true, rows: [] });
    i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); await __wait(900); return true; })()`;
  const END = `(() => { const se = document.scrollingElement, h = document.querySelector("header"); return { y: Math.round(window.scrollY), max: Math.round(se.scrollHeight - se.clientHeight), bxp: h.style.getPropertyValue("--bxp") }; })()`;
  await own("backShrunk", async () => { await p.evalJs(SHORT(3));
    await p.evalJs(`(async () => { window.scrollTo(0, 400); window.dispatchEvent(new Event("scroll")); await __wait(150); return true; })()`);
    await p.evalJs(`(async () => { const i = window.__i, f = i.fns, t = i.maps.trainings.get("t1"); t.rows[0].clientNote = "Knee felt fine"; t.rows[0].clientNoteBy = "client"; t.rows[0].clientNoteAt = "2026-12-01T10:00:00.000Z"; f.render(); await __wait(100);
      f.openPost("t1", "r0", null, null); await __wait(600); t.rows = t.rows.slice(0, 2); f.render(); await __wait(200); document.getElementById("back").click(); await __wait(30); return true; })()`);
    const soon = await p.evalJs(END); await p.evalJs("__wait(400)"); return { soon, later: await p.evalJs(END) }; });
  await own("bannerRoom", async () => { await p.evalJs(SHORT(2));
    await p.evalJs(`(async () => { const b = document.getElementById("saveBanner"); b.hidden = false; window.__i.set({ renderedTraining: null }); window.__i.fns.render(); await __wait(250); b.hidden = true; await __wait(250); window.scrollTo(0, 400); window.dispatchEvent(new Event("scroll")); await __wait(150); return true; })()`);   /* (the workout drawn while a failed save's banner is up: no room needed then; Try again takes it away) */
    return p.evalJs(END); });
  // check round 4, R4-1: her last exercise's last set completed at the end of the page (440x956, a Pro Max): its card folds, the page shrinks; it rests
  // at its new end folded (renderTraining put the scroll back against the old room: half folded)
  await own("lastSet", async () => { await p.send("Emulation.setDeviceMetricsOverride", { width: 440, height: 956, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)");
    const r = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const rows = ["Back Squat", "Romanian deadlift", "Walking Lunge", "Leg Press"].map((name, k) => ({ id: "r" + k, label: String(k + 1), name, sets: 2, ...(k < 3 ? { done: true, setsDone: 2, weights: ["50", "50"], repsDone: ["8", "8"] } : { setsDone: 1, weights: ["50"], repsDone: ["8"] }) }));
      __seed({ client: true, view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); await __wait(700); window.scrollTo(0, 99999); window.dispatchEvent(new Event("scroll")); await __wait(300);
      const b = [...document.querySelectorAll("#rows .btn.complete")].find((x) => !x.hidden && x.getClientRects().length && /Complete/.test(x.textContent)); if (!b) return { none: true };
      b.click(); await __wait(1800); const se = document.scrollingElement; return { y: Math.round(window.scrollY), max: Math.round(se.scrollHeight - se.clientHeight), bxp: document.querySelector("header").style.getPropertyValue("--bxp") }; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)"); return r; });
  // check round 4, R4-2: her Instructions opened and closed again at the end of a short workout (no redraw: the page shrinks in place): it stays at its
  // new end folded (the browser cut the scroll back a frame before the room came). With scroll anchoring off, as on an iPhone it did not rescue it.
  await own("instr", async () => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 908, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)");
    const r = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const st = document.createElement("style"); st.id = "noAnchor"; st.textContent = "html, body { overflow-anchor: none !important; }"; document.head.append(st);
      const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const rows = ["Back Squat", "Romanian deadlift"].map((name, k) => ({ id: "r" + k, label: String(k + 1), name, note: "Keep the chest up and the knees out. Slow on the way down, three seconds, then drive up hard." }));
      __seed({ client: true, view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      for (const [k, m] of [["s1", -30], ["s2", -20], ["s3", -10], ["s4", -5]]) i.maps.trainings.set(k, { id: k, clientId: "c1", title: "Full body", date: day(m), createdAt: "2026-11-01T10:00:00.000Z", completedAt: day(m) + "T18:00:00.000Z", skippedAt: null, inPerson: true, rows: [] });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); await __wait(700); window.scrollTo(0, 99999); window.dispatchEvent(new Event("scroll")); await __wait(250);
      const btn = () => document.querySelector("#rows .block:not(.ahead) .cnote-btn"); if (!btn()) { st.remove(); return { none: true }; }
      btn().click(); await __wait(300); btn().click(); await __wait(400); const se = document.scrollingElement;
      const out = { y: Math.round(window.scrollY), max: Math.round(se.scrollHeight - se.clientHeight), bxp: document.querySelector("header").style.getPropertyValue("--bxp") }; st.remove(); return out; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)"); return r; });
  // check round 5, R5-2: her Instructions open, the page part folded (16 points, not at its end), she closes them: it stays where she saw it (402x922;
  // it jumped 48 points to the end: "at the end" was read after the browser had cut the scroll back). Scroll anchoring off, as on her iPhone it did not help.
  // R5-1: her two-exercise workout opened forward where it scrolls by a point or so (402x927): it stays at its top (it jumped to 56, folded)
  const NOTE = "Keep the chest up and the knees out. Slow on the way down, three seconds, then drive up hard.";
  await own("partFolded", async () => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 922, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)");
    const r = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const st = document.createElement("style"); st.textContent = "html, body { overflow-anchor: none !important; }"; document.head.append(st);
      const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const rows = ["Back Squat", "Romanian deadlift"].map((name, k) => ({ id: "r" + k, label: String(k + 1), name, note: ${JSON.stringify(NOTE)} }));
      __seed({ client: true, view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); await __wait(700);
      const btn = () => document.querySelector("#rows .block:not(.ahead) .cnote-btn"); if (!btn()) { st.remove(); return { none: true }; }
      btn().click(); await __wait(400); window.scrollTo(0, 16); window.dispatchEvent(new Event("scroll")); await __wait(400); const before = Math.round(window.scrollY);
      btn().click(); await __wait(600); const se = document.scrollingElement; const out = { before, y: Math.round(window.scrollY), max: Math.round(se.scrollHeight - se.clientHeight), bxp: document.querySelector("header").style.getPropertyValue("--bxp") }; st.remove(); return out; })()`);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)"); return r; });
  await own("openTop", async () => { const r = {};
    for (const H of [925, 926, 927, 928, 929]) { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: H, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(120)");
      r["h" + H] = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
        const note = "Keep the chest up and the knees out. Slow on the way down, three seconds, then drive up hard. Breathe in at the top, brace, and keep the bar over the middle of the foot the whole way.";
        const rows = ["Back Squat", "Romanian deadlift"].map((name, k) => ({ id: "r" + k, label: String(k + 1), name, note }));
        __seed({ client: true, view: "client", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
        await __wait(400); f.go({ name: "training", id: "t1" }); await __wait(700); return Math.round(window.scrollY) + "|" + document.querySelector("header").style.getPropertyValue("--bxp"); })()`); }
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await p.evalJs("__wait(150)"); return r; });
  // check round 6, R6-2 and R6-4: a finished short workout's last card opened for a look at the end and folded again with its chevron (a real tap: the
  // fold reads the page in its own handler); "Also today" taken away by a sync while he is at the end of a short workout: each rests at its end, folded
  const setH = async (h, w = 402) => { await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 3, mobile: true }); await p.evalJs("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))"); };
  const AT_END = `(() => { const se = document.scrollingElement; return { y: Math.round(window.scrollY), max: Math.round(se.scrollHeight - se.clientHeight), bxp: document.querySelector("header").style.getPropertyValue("--bxp") }; })()`;
  await own("cardFold", async () => {
    const SEEDD = `(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const rows = ["Back Squat", "Romanian deadlift"].map((name, k) => ({ id: "r" + k, label: String(k + 1), name, sets: 2, done: true, setsDone: 2, weights: ["50", "50"], repsDone: ["8", "8"] }));
      __seed({ view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); await __wait(600); return true; })()`;
    const LAST = `[...document.querySelectorAll("#rows .block")].pop()`, CHEV = LAST + `.querySelector(".card-chev")`;
    const FOLD = `(async () => { if (${LAST}.classList.contains("open")) { ${CHEV}.click(); await __wait(300); } return !${LAST}.classList.contains("open"); })()`;
    await setH(400); await p.evalJs(SEEDD); await p.evalJs(FOLD); const hFold = await p.evalJs("document.scrollingElement.scrollHeight");
    await setH(hFold - 20); await p.evalJs(SEEDD); await p.evalJs(FOLD); await p.evalJs("__wait(300)");
    await p.evalJs(`(async () => { ${CHEV}.click(); await __wait(300); window.scrollTo(0, 99999); window.dispatchEvent(new Event("scroll")); await __wait(400); return true; })()`);
    const open = await p.evalJs(AT_END);
    const r = await p.evalJs(`(() => { const q = ${CHEV}.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`);
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x, y: r.y, button: "left", clickCount: 1 });
    await p.evalJs("__wait(600)"); const after = await p.evalJs(AT_END); await setH(874); return { open, after }; });
  await own("syncPill", async () => {
    const SEEDK = (other) => `(async () => { const i = window.__i, f = i.fns; const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return f.localIso(d); };
      const rows = ["Back Squat", "Romanian deadlift"].map((name, k) => ({ id: "r" + k, label: String(k + 1), name, sets: 3 }));
      __seed({ view: "training", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
      if (${other}) i.maps.trainings.set("t2", { id: "t2", clientId: "c1", title: "Core", date: f.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "q", label: "1", name: "Plank", sets: 3, reps: "30 sec", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ renderedTraining: null }); f.render(); window.scrollTo(0, 0); await __wait(600); return !document.getElementById("dayMore").hidden; })()`;
    await setH(400); const pill = await p.evalJs(SEEDK(true)); await p.evalJs(SEEDK(false)); const hWithout = await p.evalJs("document.scrollingElement.scrollHeight");
    await setH(hWithout - 20); await p.evalJs(SEEDK(true)); await p.evalJs(`(async () => { window.scrollTo(0, 99999); window.dispatchEvent(new Event("scroll")); await __wait(400); return true; })()`);
    const before = await p.evalJs(AT_END);
    await p.evalJs(`(async () => { const i = window.__i; i.maps.trainings.delete("t2"); i.set({ histVer: (i.get().histVer || 0) + 1 }); i.fns.render(); await __wait(600); return true; })()`);
    const after = await p.evalJs(AT_END); await setH(874); return { pill, before, after }; });
  // check round 1, B3: the Text Size changed while the workout is scrolled (fitText sets the root's size): the fold is read again at once
  await own("textSize", async () => { await p.evalJs(SEED({})); return p.evalJs(`(async () => { const h = document.querySelector("header"), $ = (id) => document.getElementById(id);
    document.documentElement.style.fontSize = "24px"; window.__i.set({ renderedTraining: null }); window.__i.fns.render(); window.scrollTo(0, 50); window.dispatchEvent(new Event("scroll")); await __wait(100);
    const big = h.style.getPropertyValue("--bxp"); $("typeProbe").style.fontSize = "17px"; window.dispatchEvent(new Event("resize")); await __wait(100);   /* (the phone's Text Size back to the standard: Chrome has no system body font, so its probe is set by hand) */
    const out = { big, root: document.documentElement.style.fontSize, after: h.style.getPropertyValue("--bxp") }; $("typeProbe").style.fontSize = ""; document.documentElement.style.fontSize = ""; return out; })()`); });
  // check round 1, F2: her app, back from a conversation to a workout that stopped counting meanwhile (a sync took In person off): no row,
  // and the glass's reach back to none (it stayed 56 points down, on every page after)
  await own("r1f2", async () => { await p.evalJs(SEED({ client: true, view: "client" }));
    await p.evalJs(`(async () => { const i = window.__i, f = i.fns; const t = i.maps.trainings.get("t1"); t.rows[0].clientNote = "Knee felt fine"; t.rows[0].clientNoteBy = "client"; t.rows[0].clientNoteAt = "2026-12-01T10:00:00.000Z";
      f.go({ name: "training", id: "t1" }); f.forceSwipe(true); window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); await __wait(900); f.openPost("t1", "a", null, null); await __wait(600);
      delete t.inPerson; f.render(); await __wait(100); return true; })()`);
    await slide(40, 600); await p.evalJs("__wait(1200)");
    const ST = `(() => { const h = document.querySelector("header"); return { view: window.__i.get().view.name, training: !document.getElementById("vTraining").hidden, bx: !document.getElementById("bx").hidden, bxf: h.style.getPropertyValue("--bxf"), bottom: getComputedStyle(h, "::before").bottom }; })()`;
    const landed = await p.evalJs(ST);
    await p.evalJs(`(async () => { window.__i.fns.go({ name: "client", id: "c1" }, true); await __wait(300); window.scrollTo(0, 300); window.dispatchEvent(new Event("scroll")); await __wait(150); return true; })()`);
    return { landed, herPage: await p.evalJs(ST) }; });
  return out;
});
