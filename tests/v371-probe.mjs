// Run by v371.test.js in its own process. v371 (his "Fix it", 10 Dec 2026: three small older things v370's check round 1 found):
// R1-1: Goals (his from a client's card, hers from her Settings), the other box measured to its words, grows with them after a larger Text Size or
//       a turn from sideways to upright, as the note's box does since v370 (it kept its height, its last lines hidden inside it until a tap);
// R1-3: the swipe back to a note page whose picture was taken before a Text Size change shows the box as the page will measure it (its last lines were
//       cut under the finger, then the page jumped as it landed); v371's own check round 1, R1-1: a smaller size the same, both ways (a gap, then a jump);
// R1-4: a note's box measured before its font came in is measured again once the font has loaded (a real load: an @font-face added after the note
//       was drawn, this folder's own Inter); v371's own check round 1, R1-2: also in a page made to behave as WebKit, which never sends "loadingdone"
//       (measured in this Mac's WebKit): a listener added before the app swallows it.
// In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone (one scene as a Mac window showing classic
// scroll bars), each scene on a fresh page.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = Array.from({ length: 26 }, (_, k) => "Row " + (k + 1) + " of the plan: keep the bar close to the shins and brace hard before each pull from the floor.").join("\n");
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal.").slice(0, 500);
const GOAL2 = (GOAL.replace(/\.$/, "; ") + "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish get-up with a 16 kg bell and keep a training log every week.").slice(0, 500);
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return true; })()`;
const GOALS = `(() => { const b = document.getElementById("goalsText"); return { page: __i.fns.settingsPage().open || "", h: b.clientHeight, full: b.scrollHeight, root: document.documentElement.style.fontSize || "", len: b.value.length, w: innerWidth }; })()`;
const openGoals = (who, goal) => `(async () => { __seed({ client: ${who === "client"}, view: "client", c: { goals: ${JSON.stringify(goal)} } }); await __wait(200);
  if (${who === "client"}) document.getElementById("meGoals").click(); else { __i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click(); }
  await __wait(600); return true; })()`;
const out = {}; let release = null;
const scene = async (k, fn, opts = {}) => { let p = null; try { p = await openPage({ width: 402, height: 874, scale: 2, ...opts }); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };

// R1-1: Goals open, a larger Text Size (his view, then her app)
for (const who of ["coach", "client"]) await scene("goalsSize-" + who, async (p, ev) => {
  await ev(openGoals(who, GOAL)); const start = await ev(GOALS); await ev(SIZE("21px")); return { start, bigger: await ev(GOALS) };
});

// R1-1: Goals opened sideways, the phone turned upright (his view, then her app)
for (const who of ["coach", "client"]) await scene("goalsTurn-" + who, async (p, ev) => {
  await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 2, mobile: true }); await ev(`(async () => { window.dispatchEvent(new Event("resize")); await __wait(300); return true; })()`);
  await ev(openGoals(who, GOAL2)); const sideways = await ev(GOALS);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await sleep(700);
  return { sideways, upright: await ev(GOALS) };
});

// R1-3: a long note on a workout, read at its end (or in its middle), its workout opened from the bar's pill, the Text Size changed there, the swipe
// back to the note: the picture under the finger against the page as it lands (the box, its words' end, the Delete Note row)
const PIC = (sel) => `(() => { const root = ${sel}; const b = root && (root.querySelector("#noteView:not([hidden])") || root.querySelector("textarea#cNotes")), d = root && root.querySelector("#noteDelRow"); const r = b && b.getBoundingClientRect(), dr = d && d.getBoundingClientRect();
  return b ? { page: __i.fns.settingsPage().open || "", h: b.clientHeight, full: b.scrollHeight, bottom: Math.round(r.bottom), del: dr ? Math.round(dr.top) : null, delx: dr ? Math.round(dr.top * 1000) / 1000 : null } : null; })()`;   // delx: unrounded, for a fraction of a point (v371's check round 3, R3-1)
const picture = (from, to, at, { link = false, first = null, lines = 26 } = {}) => async (p, ev) => {   // link: a note holding a link (its words in #noteView, the box hidden); first: a size for a swipe begun and let go before the one measured
  await ev(`(async () => { document.getElementById("typeProbe").style.fontSize = "${from}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(150);
    const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Neutral-grip pull-up" }], t: { title: "Back & Bicep" } });
    const c = __i.maps.clients.get("c1"), t = __i.maps.trainings.get("t1"); c.notes = { log: [{ id: "noteA", at, text: ${JSON.stringify(LONG.split("\n").slice(0, lines).join("\n") + (link ? "\nVideo: https://example.com/form-check" : ""))}, workout: { id: "t1", title: t.title, date: t.date } }] };
    __i.fns.forceSwipe(true); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
    document.querySelector("#noteList button.co-row").click(); await __wait(700);
    const room = document.documentElement.scrollHeight - innerHeight; window.scrollTo(0, ${JSON.stringify(at)} === "end" ? room : Math.round(room * ${at === "end" ? 1 : at})); await __wait(300); return true; })()`);
  const note = { ...(await ev(PIC("document"))), pill: await ev(`!document.getElementById("barThread").hidden`) };
  await ev(`(async () => { document.getElementById("barThread").click(); await __wait(700); return true; })()`);
  const workout = await ev(`({ view: __i.get().view, page: __i.fns.settingsPage().open || "" })`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y, id: 9 }] });
  let cancelled = null;
  if (first) { await ev(SIZE(first)); await T("touchStart", 6, 520); for (let x = 16; x <= 120; x += 8) { await sleep(16); await T("touchMove", x, 520); } await sleep(80); await T("touchCancel"); await sleep(900);
    cancelled = await ev(`({ view: __i.get().view.name, layer: !!document.querySelector(".swipe-under") })`); }
  await ev(SIZE(to));
  await T("touchStart", 6, 520); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 520); } await sleep(80);
  const mid = await ev(PIC(`document.querySelector(".swipe-under .nav-shot")`));
  await T("touchEnd"); await sleep(1300);
  return { note, workout, cancelled, mid, landed: await ev(PIC("document")) };
};
await scene("notePicture", picture("17px", "21px", "end"));               // a larger size: the box was cut under the finger
await scene("notePictureSmallerMid", picture("21px", "17px", 0.5));        // a smaller size, read in the middle: a gap under the words, then a jump
await scene("notePictureSmallerEnd", picture("21px", "17px", "end"));      // a smaller size, read at its end: the page lands clamped to its new end
await scene("notePictureLinkSmallerEnd", picture("21px", "17px", "end", { link: true }));   // v371's check round 2, R2-1: a note with a link, its box hidden
await scene("notePictureAgain", picture("21px", "21px", "end", { first: "17px" }));         // R2-2: a swipe at 17 let go, the size back to 21, the swipe back
await scene("notePictureHalf", picture("24px", "21px", "end", { link: true, lines: 7 }), { scale: 3 });   // round 4, R4-2: a page ending on exactly half a point (a 7-row note with a link at 21 px, 3x)
await scene("notePictureSame20", picture("20px", "20px", "end"));      // round 3, R3-1: no Text Size change at a size whose page ends on a fraction: nothing may move

// v371's check round 4, R4-1: a Mac showing classic scroll bars (no touch, a wheel's two-finger swipe), no Text Size change: a long note read at its end,
// its workout opened from the bar's pill, a swipe back begun (it settles back): the picture's note box against the page's own as it was read
const REAL = ["Week 3: squat 3x5 at 185, felt strong; keep the chest up out of the hole.", "Left knee caves on the last rep of each set, cue knees out and slow the descent.", "Deadlift moved well, no rounding.", "Bench: elbows flare at the bottom, tuck them in a little and pause on the chest for one count.", "Ate breakfast this time, energy was much better than last week.", "Mobility homework: hip flexor stretch, 2 x 30 sec each side, every evening before bed.", "Pull-ups: 3 sets of 4 with the green band, try the blue band next session.", "Shoulder felt pinchy on overhead press, switched to landmine press and it was fine.", "Sleep 6 hours, stress at work is high.", "Next block: add a fourth day, Thursday, short conditioning: bike intervals 10 x 30/30.", "Goal check: down 3 lb since October, waist down an inch.", "Remember to bring lifting shoes on Monday.", "Walking 7,500 steps a day on average, aim for 8,000.", "Core: dead bugs and side planks, she likes these, keep them in the warm-up.", "Romanian deadlift 3x8 at 95, hamstrings sore for two days, keep the weight for one more week.", "Asked about creatine, told her to ask her doctor first.", "Ankle mobility is the limiter in the squat, heel wedge helps for now.", "Good session overall, very focused today."];
await scene("macScrollBars", async (p, ev) => {
  await p.evalJs(`(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`);   // a classic bar whatever this Mac's own setting (Show scroll bars: Automatically draws overlays, which take no room, on a Mac with no mouse): a styled one always takes its width, as inperson-bar-sb-probe.mjs does
  const mouse = (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" || type === "mouseMoved" ? 0 : 1, clickCount: 1 });
  const click = async (b) => { const x = b.x + Math.min(20, b.w / 2), y = b.y + b.h / 2; await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
  const text = Array.from({ length: 26 }, (_, k) => REAL[k % REAL.length]).join("\n");
  await ev(`(async () => { const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Neutral-grip pull-up" }], t: { title: "Back & Bicep" } });
    const c = __i.maps.clients.get("c1"), t = __i.maps.trainings.get("t1"); c.notes = { log: [{ id: "noteA", at, text: ${JSON.stringify(text)}, workout: { id: "t1", title: t.title, date: t.date } }] };
    __i.set({ tab: "notes" }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300); return true; })()`);
  await click(await ev(`__box(document.querySelector("#noteList button.co-row"))`)); await sleep(700);
  await ev(`(async () => { window.scrollTo(0, document.documentElement.scrollHeight - innerHeight); await __wait(300); return true; })()`);
  const BOX = (sel) => `(() => { const root = ${sel}; const b = root && root.querySelector("textarea#cNotes"); return b ? { h: b.clientHeight, full: b.scrollHeight, bars: innerWidth - document.documentElement.clientWidth } : null; })()`;
  const note = await ev(BOX("document"));
  await click(await ev(`__box(document.getElementById("btName"))`)); await sleep(800);
  const workout = await ev(`({ view: __i.get().view.name })`);
  for (let k = 0; k < 20; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 200, y: 400, deltaX: -12, deltaY: 0 }); await sleep(16); }
  await sleep(30); const mid = await ev(BOX(`document.querySelector(".swipe-under .nav-shot")`)); await sleep(1400);
  return { note, workout, mid };
}, { mobile: false, touch: false, scrollbars: true });

// v371's check round 5, R5-2: the same Mac window, a short note of 8 lines that fits the window at 17 px (no scroll bar of the page's own), a larger
// Text Size (24) on its workout, the swipe back: the picture's box against the page's own once it lands (the picture came out 35 points short)
await scene("macFitsBigger", async (p, ev) => {
  await p.evalJs(`(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`);   // a classic bar whatever this Mac's own setting (Show scroll bars: Automatically draws overlays, which take no room, on a Mac with no mouse): a styled one always takes its width, as inperson-bar-sb-probe.mjs does
  const mouse = (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" || type === "mouseMoved" ? 0 : 1, clickCount: 1 });
  const click = async (b) => { const x = b.x + Math.min(20, b.w / 2), y = b.y + b.h / 2; await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
  await ev(SIZE("17px"));
  await ev(`(async () => { const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Neutral-grip pull-up" }], t: { title: "Back & Bicep" } });
    const c = __i.maps.clients.get("c1"), t = __i.maps.trainings.get("t1"); c.notes = { log: [{ id: "noteA", at, text: ${JSON.stringify(REAL.slice(0, 8).join("\n"))}, workout: { id: "t1", title: t.title, date: t.date } }] };
    __i.set({ tab: "notes" }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300); return true; })()`);
  await click(await ev(`__box(document.querySelector("#noteList button.co-row"))`)); await sleep(700);
  const BOX = (sel) => `(() => { const root = ${sel}; const b = root && root.querySelector("textarea#cNotes"); return b ? { page: __i.fns.settingsPage().open || "", h: b.clientHeight, bars: innerWidth - document.documentElement.clientWidth } : null; })()`;
  const note = await ev(BOX("document"));
  await click(await ev(`__box(document.getElementById("btName"))`)); await sleep(800);
  await ev(SIZE("24px"));
  for (let k = 0; k < 14; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 200, y: 400, deltaX: -9, deltaY: 0 }); await sleep(16); }
  await sleep(30); const mid = await ev(BOX(`document.querySelector(".swipe-under .nav-shot")`)); await sleep(1400);
  if ((await ev(`__i.fns.settingsPage().open || ""`)) !== "note") { await click(await ev(`__box(document.querySelector("header .bar > #back"))`)); await sleep(900); }
  return { note, mid, landed: await ev(BOX("document")) };
}, { mobile: false, touch: false, scrollbars: true });

// R1-4: the note's box measured before its font is in, then the font loads; in Chrome as it is, and made to behave as WebKit (no "loadingdone")
const fontLate = (webkit) => async (p, ev) => {
  if (webkit) {   // a listener added before the app's own swallows "loadingdone", as WebKit never sends it; then the page loaded again and the helpers back
    await p.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__ld = 0; document.fonts.addEventListener("loadingdone", (e) => { window.__ld++; e.stopImmediatePropagation(); });` });
    await p.send("Page.reload", { ignoreCache: true });
    let ready = false; for (let i = 0; i < 200 && !ready; i++) { await sleep(60); try { ready = await ev("document.readyState === 'complete' && !!document.querySelector('header .bar')"); } catch (_) {} }
    await ev(`(async () => { const v = (/main\\.js\\?v=(\\d+)/.exec(document.documentElement.innerHTML) || [])[1]; const m = await import('/app/main.js?v=' + v); window.__i = m.internals(); return true; })()`);
    for (let i = 0; i < 100; i++) { await sleep(40); if (await ev("!!(window.__i && window.__i.get().backend)")) break; }
    await sleep(300); await ev(PAGE_HELPERS);
  }
  const M = `(() => { const b = document.getElementById("cNotes"); return { h: b.clientHeight, full: b.scrollHeight, swallowed: window.__ld || 0 }; })()`;
  await ev(`(async () => { const s = document.createElement("style"); s.textContent = '#cNotes { font-family: "InterLate", -apple-system, BlinkMacSystemFont, sans-serif !important; }'; document.head.appendChild(s);
    const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", c: { notes: { log: [{ id: "noteA", at, text: ${JSON.stringify(LONG)} }] } } });
    __i.set({ tab: "notes" }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
    document.querySelector("#noteList button.co-row").click(); await __wait(700); window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6)); await __wait(200); return true; })()`);
  const before = await ev(M);
  await ev(`(async () => { const s = document.createElement("style"); s.textContent = '@font-face { font-family: "InterLate"; src: url(/fonts/Inter-Regular.ttf) format("truetype"); }'; document.head.appendChild(s); await __wait(1200); return true; })()`);
  return { before, after: await ev(M) };
};
await scene("fontLate", fontLate(false));
await scene("fontLateWebKit", fontLate(true));

console.log(JSON.stringify({ release, ...out }));
process.exit(0);
