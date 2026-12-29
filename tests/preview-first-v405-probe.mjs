// Run by preview-first-v405.test.js, each scene in a process of its own: a tap on a workout's row on the client's page, in the real page in headless
// Chrome with made-up people only. preview-first-v405-probe.mjs <scene> <view>, the views: client (the client's app), coach (the coach's Coach
// view), cview (his Client view); each scene prints one JSON line.
//   tap: a finger on each kind of row there is, and what it opened; from a preview its Start workout, then Back
//   mac: a mouse (one click, a double click, a slow one on the row's end) and a keyboard (Enter on the row, Escape in the preview), in a computer's window
//   tab: a phone's own browser (no home-screen app), its month open: the row tapped, and held and then tapped where it was lifted
//   same: what the tap on a row must leave as it was: the calendar's chip, the menus' Preview, History's rows, the coach's circles
//   back: a phone's own Back (Android's, a browser's) with the preview up, pressed as a hand presses it: looked at, closed by its cross, gone on
//     from, begun, time after time, and where the next Back goes. "back home": an iPhone's home-screen app, which keeps no steps
//   over: the same Back with something over the preview (its menu, the days, a question), from the calendar, and on the workout's own page
//   busy: two Backs pressed while the page is still drawing (a slow phone), both on their way before it can answer the first
//   refused: that Back on a template with unsaved changes, which answers with its bar and stays
//   slid: that Back when the browser has slid the page in itself, when it says it has not, and when it says nothing
//   news: what is there as the row is tapped: the coach's notification about the workout, a message's banner, a touch and hold's dim
import { runScene } from "./chrome-page.js";
const [scene, V = "client"] = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), client = V === "client";

// one made-up client's workouts, every state a row can be in; each named for what it is
const WORK = `const EX = [["w", "W", "Band pull-apart", 2], ["a", "1", "Barbell bench press", 4], ["b", "2", "Seated cable row", 3], ["c", "3", "Dumbbell shoulder press", 4], ["d", "4", "Lat pulldown", 3], ["e", "5", "Cable triceps pushdown", 3]];
  const rows = (done = {}, at = new Date().toISOString(), typed = 0) => EX.map(([id, label, name, sets], k) => { const n = done[id] || 0; return { id, label, name, sets, reps: "8", rest: "60 sec", tempo: "", note: "", alts: [], weights: k === 1 && typed ? ["60"] : Array(n).fill("60"), repsDone: Array(n).fill("8"), setsDone: n, done: n >= sets, ...(n ? { loggedAt: at } : {}) }; });
  const put = (id, title, n, rs = rows(), x = {}) => maps.trainings.set(id, { id, clientId: "c1", title, date: day(n), createdAt: "2026-11-02T10:00:00.000Z", completedAt: null, skippedAt: null, rows: rs, ...x });`;
const kit = (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, eve = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(18, 0, 0, 0); return d.toISOString(); }; ${WORK} ${s} })()`);
  // the client's page with these workouts, at its top, everything still
  const seed = async (work, more = "") => { await ev(`fns.closePreview(); await __cardHome(); __seed({ client: ${client}, view: "client", c: { name: "Alex Moreno", email: "alex@example.com" } }); localStorage.setItem("fiala.openAs", JSON.stringify("${V === "cview" ? "client" : "coach"}")); maps.trainings.clear(); ${work} ${more}
    i.set({ renderedTraining: null }); fns.render(); await __wait(350); if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0); await __wait(80); return true;`); };
  // where the page is: the view, the preview over it (its workout's name, its button), the page behind it out of reach, how far it is scrolled
  const where = () => ev(`const up = !$("pvSheet").hidden, v = i.get().view, cur = [...document.querySelectorAll("#rows .block")].find((b) => !b.classList.contains("done") && b.getClientRects().length); return { at: v.name + (v.name === "training" ? " " + v.id : ""), look: document.body.classList.contains("client") ? "client" : "coach", preview: up ? $("pvTitle").textContent + ", " + $("pvGo").textContent : "", still: up ? document.querySelector("main").inert : false, y: Math.round(scrollY),
    ...(v.name === "training" ? { top: cur ? cur.dataset.key + " " + Math.round(cur.getBoundingClientRect().top - document.querySelector("header").getBoundingClientRect().bottom) : "" } : {}), sets: [...maps.trainings.values()].reduce((n, t) => n + (t.rows || []).reduce((m, r) => m + (r.setsDone || 0), 0), 0) };`);
  const spot = (sel) => ev(`const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length); if (!el) return null; const r0 = el.getBoundingClientRect(); if (r0.top < 100 || r0.bottom > innerHeight - 110) { el.scrollIntoView({ block: "center" }); await __wait(120); } const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const finger = (type, pt) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pt ? [{ x: pt.x, y: pt.y, id: 1 }] : [] });
  const tapAt = (pt) => Promise.all([finger("touchStart", pt), finger("touchEnd")]);   // (down and up sent together: on a busy Mac a pause between them grows into a touch and hold)
  const tap = async (sel) => { const pt = await spot(sel); if (!pt) return false; await tapAt(pt); return true; };
  const settled = async () => { await sleep(420); await ev("await __cardHome(); return true;"); await sleep(120); };   // (0.35 s: the preview takes no press before it, so none of a double tap's lands on it)
  const mouse = (type, pt, n = 1) => p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: n });
  const click = async (pt, n = 1) => { await mouse("mousePressed", pt, n); await mouse("mouseReleased", pt, n); };
  const key = async (k, n) => { const o = { key: k, code: k, windowsVirtualKeyCode: n, nativeVirtualKeyCode: n }; await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...o, ...(k === "Enter" ? { text: "\r" } : {}) }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...o }); };
  // the browser's OWN Back (a mouse's back button). Unlike history.back() from a script it passes over a step from which the page added another with no press since the last Back
  // (Chrome's rule against pages that hold Back): the tests that asked the script's saw nothing of it (check round 2)
  const press = () => p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 200, y: 300, button: "back", buttons: 0, clickCount: 1 });
  const place = async () => { const h = (await p.send("Page.getNavigationHistory")).result; return [h.currentIndex, h.entries.length]; };
  const at = async () => { const [n, held] = await place(); try { const w = await where(); return { at: w.at, preview: w.preview, still: w.still, over: await ev(`return [!$("whenBg").hidden ? "menu" : "", ...[...document.querySelectorAll(".sheet-bg:not([hidden])")].map((e) => (e.id === "pvSheet" ? "" : e.id)), document.querySelector(".pa-ask") ? "alert" : ""].filter(Boolean).join();`), depth: await ev("return fns.navState().depth;"), step: await p.evalJs("history.state ? history.state.fiala : null"), place: n, held }; } catch (_) { return { at: "out of the app", place: n, held }; } };
  const rest = async () => { try { await ev(`for (let k = 0; k < 60 && (history.state ? history.state.fiala : 0) !== fns.navState().depth; k++) await __wait(50); await __cardHome(); return true;`); } catch (_) {} await sleep(150); };   // the browser on the app's own step, no card on its way
  const back = async () => { await press(); await sleep(450); await rest(); return at(); };
  return { ev, seed, where, spot, finger, tapAt, tap, settled, click, key, press, at, rest, back };
};
// the client's page as it is come to in life: the client's app opens on it; the coach comes from Clients, by a tap (so the page's own step was made by a press)
const come = async (k, work) => { await k.seed(work, client ? "" : `maps.clients.get("c1").sort = 0; i.set({ view: { name: "clients" } });`); if (!client) await toClient(k); };
const toClient = async (k) => { await k.tap("#clPins .cl-pin"); await k.settled(); await sleep(350); };
const row = (id, list = "") => (list ? "#" + list + " " : "#vClient ") + 'li.w[data-tid="' + id + '"] > button';

// each kind of row: [its name here, the workouts on the page, the card it is on, a fold to open first, what comes in once the row is drawn (another device's set: the list not drawn again yet)]
const KINDS = [
  ["today", `put("x", "Upper body", 0);`, "todayList"],
  ["next", `put("x", "Upper body", 2);`, "nextList"],
  ["folded", `put("n1", "Lower body", 1); for (let k = 0; k < 4; k++) put("m" + k, "Full body", 12 + k); put("x", "Upper body", 30);`, "nextList", "#nextList .fold"],
  ["missed", `put("x", "Upper body", -2);`, "missList"],
  ["missed under the fold", `put("m1", "Lower body", -1); put("x", "Upper body", -2);`, "missList", "#missList .fold"],
  ["typed", `put("x", "Upper body", 0, rows({}, undefined, 1));`, "todayList"],
  ["going", `put("x", "Upper body", 0, rows({ w: 2, a: 4, b: 3, c: 2 }));`, "todayList"],
  ["warm-up only", `put("x", "Upper body", 0, rows({ w: 1 }));`, "todayList"],
  ["ahead", `put("x", "Upper body", 3, rows({ w: 2, a: 1 }));`, "todayList"],
  ["unfinished", `put("x", "Upper body", -1, rows({ w: 2, a: 4, b: 3, c: 2 }, eve(-1)));`, "partList"],
  ["missed, a set in it", `put("x", "Upper body", -3, rows({ a: 1 }, eve(-3)));`, "missList"],
  ["empty", `put("x", "Upper body", 0, []);`, "todayList"],
  ["a set since", `put("x", "Upper body", 0);`, "todayList", "", `put("x", "Upper body", 0, rows({ w: 1 }));`],
  ["taken back since", `put("x", "Upper body", 0, rows({ w: 1 }));`, "todayList", "", `put("x", "Upper body", 0);`],
];
if (scene === "tap") await runScene(async (p) => {
  const { ev, seed, where, tap, settled } = kit(p), out = {}; await ev("fns.forceSwipe(true); return true;");   // (the home-screen app)
  for (const [name, work, list, fold, since] of KINDS) {
    await seed(work, `for (let k = 0; k < 3; k++) put("h" + k, "Done " + k, -9 - k, rows({ w: 2, a: 4, b: 3, c: 4, d: 3, e: 3 }, eve(-9 - k)), { completedAt: eve(-9 - k) });`);
    if (fold) { while (!(await ev(`return !!document.querySelector(${JSON.stringify(row("x", list))});`)) && await tap(fold)) await sleep(250); }
    const o = out[name] = { on: await ev(`const li = document.querySelector('#vClient li.w[data-tid="x"]'); return li ? li.parentElement.id : "";`), was: null };
    await ev(`const e = document.querySelector(${JSON.stringify(row("x", list))}); if (e) { window.scrollTo(0, 24); await __wait(100); const r = e.getBoundingClientRect(); if (r.top < 100 || r.bottom > innerHeight - 110) { e.scrollIntoView({ block: "center" }); await __wait(150); } } return true;`);
    if (since) await ev(`${since} return true;`); o.was = await where(); await tap(row("x", list)); await settled(); await sleep(400); o.open = await where();
    if (o.open.preview) { await tap("#pvGo"); await settled(); await sleep(400); o.go = await where(); }
    await tap("#back"); await sleep(700); o.back = await where();
  }
  return out;
}, { width: 402, height: 812, scale: 2, dark: true });

const FOCUS = `const li = document.activeElement.closest("li.w"); return li ? li.dataset.tid : document.activeElement.tagName;`;
if (scene === "mac") await runScene(async (p) => {
  const { ev, seed, where, spot, click, key, settled, back } = kit(p), out = {}, TODAY = `put("x", "Upper body", 0);`, GOING = `put("x", "Upper body", 0, rows({ w: 2, a: 4, b: 3, c: 2 }));`;
  for (const [name, work] of [["today", TODAY], ["going", GOING]]) {
    const o = out[name] = {};
    await seed(work); await click(await spot(row("x"))); await settled(); o.click = await where();
    await seed(work); { const pt = await spot(row("x")); await click(pt); await sleep(90); await click(pt, 2); } await settled(); await sleep(300); o.double = await where();
    // a slow double click on the row's arrow, out past the card's edge: its second click lands beside the card; then one click there
    await seed(work); { const b = await ev(`const r = document.querySelector(${JSON.stringify(row("x"))}).getBoundingClientRect(); return { x: r.right - 14, y: r.top + r.height / 2 };`); await click(b); await sleep(450); await click(b, 2); await settled(); await sleep(300); o.slow = await where(); o.past = await ev(`const r = $("pvBox").getBoundingClientRect(); return r.width ? ${b.x} > r.right : null;`); if (o.slow.preview) { await click(b); await settled(); o.beside = await where(); } }
    await seed(work); await ev(`document.querySelector(${JSON.stringify(row("x"))}).focus(); return true;`); await key("Enter", 13); await settled(); o.enter = await where();
    if (o.enter.preview) { o.inside = await ev(`return !!document.activeElement.closest("#pvSheet");`); await key("Escape", 27); await settled(); o.escape = { ...(await where()), focus: await ev(FOCUS) }; await key("Enter", 13); await settled(); o.back = { ...(await back()), focus: await ev(FOCUS) }; await key("Enter", 13); await settled(); await ev(`$("pvGo").focus(); return true;`); await key("Enter", 13); await settled(); o.start = await where(); }
  }
  return out;
}, { width: 1280, height: 820, scale: 1, mobile: false, touch: false });

if (scene === "tab") await runScene(async (p) => {
  const { ev, seed, where, spot, tap, tapAt, finger, settled } = kit(p), out = {}, WORKS = `put("x", "Upper body", 0); put("y", "Lower body", 0, rows({ w: 2, a: 4, b: 1 }));`;
  const month = () => ev(`return !$("calWrap").hidden;`), openMonth = () => ev(`if ($("calWrap").hidden) $("calToggle").click(); await __wait(400); return !$("calWrap").hidden;`);
  const held = async (id) => { const pt = await spot(row(id)); await finger("touchStart", pt); await sleep(950); await finger("touchEnd"); await sleep(350); return ev(`return !$("whenBg").hidden && !$("ctxDim").hidden && !!document.querySelector("#ctxLift > *");`).then(async (menu) => ({ menu, pt: menu ? await ev(`const r = $("ctxLift").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`) : pt })); };   // (the lifted copy, where it stands by now: it moves up where its menu needs the room)
  for (const [name, id] of [["today", "x"], ["going", "y"]]) {
    const o = out[name] = {};
    await seed(WORKS); o.month = await openMonth(); await tap(row(id)); await settled(); await sleep(400); o.tap = { ...(await where()), month: await month() };
    if (o.tap.preview) { await tap("#pvGo"); await settled(); await sleep(500); o.go = (await where()).at; }
    await seed(WORKS); await openMonth(); const h = await held(id); o.menu = h.menu; await tapAt(h.pt); await settled(); await sleep(500); o.lifted = { ...(await where()), month: await month(), menu: await ev(`return !$("whenBg").hidden || !$("ctxDim").hidden || !!document.querySelector("#ctxLift > *");`) };
  }
  return out;
}, { width: 402, height: 812, scale: 2 });

if (scene === "same") await runScene(async (p) => {
  const { ev, seed, where, tap, settled } = kit(p), out = {}; await ev("fns.forceSwipe(true); return true;");
  const ALL = `put("x", "Upper body", 0); put("y", "Lower body", 0, rows({ w: 2, a: 4, b: 1 })); put("m", "Push day", -1); put("f", "Pull day", -2, rows({ w: 2, a: 4, b: 3, c: 4, d: 3, e: 3 }, eve(-2)), { completedAt: eve(-2) });`;
  // the calendar: a chip's tap, begun or not, opens the preview, as since 11 Nov
  for (const id of ["x", "y"]) { await seed(ALL); await ev(`const e = [...document.querySelectorAll('#week .day-ev')].find((c) => c.dataset.tid === "${id}"); e.click(); return true;`); await settled(); out["chip " + id] = await where(); }
  // the touch and hold's menu, and a missed workout's "…": their Preview
  const menu = async (open, id) => { await seed(ALL); await ev(open); await sleep(400); const names = await ev(`return [...$("whenPop").querySelectorAll(".wopt")].map((b) => b.textContent.trim());`); await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Preview"); if (b) b.click(); return true;`); await settled(); return { names, ...(await where()) }; };
  const right = (id) => `const b = document.querySelector('#vClient li.w[data-tid="${id}"] > button'), r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 60, clientY: r.top + 20, button: 2 })); return true;`;
  out.hold = await menu(right("x"), "x"); out.holdGoing = await menu(right("y"), "y"); out.dots = await menu(`document.querySelector("#missList .miss-more").click(); return true;`, "m");
  // History: a row opens the workout itself, Back is History again
  await seed(ALL); await tap("#histCard"); await sleep(900); await ev(`const b = document.querySelector('#vHistory li.w[data-tid="f"] > button'); if (b) b.click(); return !!b;`); await sleep(900); out.hist = await where(); await tap("#back"); await sleep(800); out.histBack = await ev(`return $("vHistory").hidden ? i.get().view.name : "history";`);
  if (!client) {   // the coach's Clients page: a circle opens the client, no workout and no preview
    await seed(ALL, `maps.clients.get("c1").sort = 0; i.set({ view: { name: "clients" } });`); await tap("#clPins .cl-pin"); await sleep(900); out.circle = await where();
  }
  return out;
}, { width: 402, height: 812, scale: 2 });

// a phone's own Back with the preview up. Where the page is, the app's count of its steps, the step the browser is on, its place among all it holds; and after each way on from the
// preview the next Back, the page's own (the coach's: to Clients, and the client's page again; a client's first page has none: it leaves the app, once, last)
const BACKS = `put("x", "Upper body", 0); put("n", "Lower body", 2); put("y", "Push day", 0, rows({ w: 2, a: 1 }));`;
if (scene === "back" || scene === "over") await runScene(async (p) => {
  const k = kit(p), { ev, tap, settled, rest, at, back } = k, out = {}, home = process.argv[4] === "home";
  const after = async (name) => { if (client) return; out[name + " then"] = await back(); await toClient(k); }, open = async (id = "x") => { await tap(row(id)); await settled(); await rest(); return at(); };
  const pick = async (label) => { await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "${label}"); b.id = "pickThis"; return true;`); await tap("#pickThis"); await settled(); await rest(); return at(); }, menu = async (sel) => { await tap(sel); await sleep(450); return at(); };
  await come(k, BACKS); out.was = await at();
  if (scene === "back") {
    out.up = await open(); if (home) return out; out.back = await back(); await after("back");
    await open(); await tap("#pvX"); await settled(); await rest(); out.cross = await at(); await after("cross");
    await open(); await tap("#pvGo"); await settled(); await sleep(300); await rest(); out.go = await at(); out.goBack = await back(); await after("goBack");
    out.begun = await open("y"); out.begunBack = await back(); await after("begunBack");
    await open(); await ev("fns.render(); return true;"); await sleep(300); await rest(); out.redrawn = await at(); out.redrawnBack = await back(); await after("redrawnBack");   // (a sync's redraw of the page under it)
    for (let n = 0; n < 4; n++) { await open(); if (n % 2) await back(); else { await tap("#pvX"); await settled(); await rest(); } } out.often = await at(); await after("often");
    if (!client) { await open(); await k.press(); await sleep(30); await k.press(); await sleep(700); await rest(); out.twice = await at(); }   // two in a hurry
    else out.last = await back();
    return out;
  }
  await open(); out.menu = await menu("#pvMore"); out.menuBack = await back(); out.menuBack2 = await back(); await after("menuBack2");
  await open(); await menu("#pvMore"); out.days = await pick("Reschedule"); out.daysBack = await back(); out.daysBack2 = await back(); await tap("#dpCancel"); await settled(); await rest(); out.daysShut = await at(); out.daysBack3 = await back(); await after("daysBack3");
  if (!client) {   // his Delete, the client's first set just in: "it stays" (an alert, no sheet) comes over the preview
    await open(); await menu("#pvMore"); await pick("Delete workout"); await ev(`const t = maps.trainings.get("x"), r = t.rows.map((y) => ({ ...y })); Object.assign(r[0], { setsDone: 1, weights: ["60"], repsDone: ["8"], loggedAt: new Date().toISOString(), loggedBy: "client" }); maps.trainings.set("x", { ...t, rows: r }); return true;`); await tap("#askYes"); await settled(); await sleep(300); out.alert = await at();
    out.alertBack = await back(); out.alertBack2 = await back(); await tap(".pa-ask button"); await settled(); await rest(); out.alertShut = await at(); out.alertBack3 = await back(); await after("alertBack3"); await come(k, BACKS);
  }
  await tap('#week .day-ev[data-tid="x"]'); await settled(); await rest(); out.chip = await at(); out.chipBack = await back(); await after("chipBack");
  // the workout's own page: a menu, then the days over it (the same rule for every menu and sheet: until v405 the second Back left the app)
  await open(); await tap("#pvGo"); await settled(); await sleep(300); await rest(); out.own = await at(); out.ownMenu = await menu("#tMore"); out.ownMenuBack = await back(); await menu("#tMore"); out.ownDays = await pick("Reschedule"); out.ownDaysBack = await back(); out.ownDaysBack2 = await back(); await tap("#dpCancel"); await settled(); await rest(); out.ownShut = await at(); out.ownBack = await back(); await after("ownBack");
  return out;
}, { width: 402, height: 812, scale: 1, dark: true, init: process.argv[4] === "home" ? `Object.defineProperty(navigator, "standalone", { get: () => true });` : "" });

// two Backs while the page is busy (its thread held 0.45 s, as a slow phone's is by a redraw): the browser has the second under way before the page can answer the first, and drops the step
// forward the page then asks for (check round 3: the app stood seconds beside the browser, and one Back then went two pages). A menu closes and the page under it goes back; the days hold both
if (scene === "busy") await runScene(async (p) => {
  const k = kit(p), { ev, tap, settled, rest, at, back, press } = k, out = {}; await come(k, BACKS);
  const two = async () => { await p.evalJs("setTimeout(() => { const t = performance.now(); while (performance.now() - t < 450); }, 0); true"); await sleep(30); const one = press(); await sleep(150); await Promise.all([one, press()]); await sleep(900); await rest(); return at(); };   // (never awaited one by one: a press answers only once the page has)
  const menu = async (sel) => { await tap(sel); await sleep(450); }, days = async (sel) => { await menu(sel); await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Reschedule"); b.id = "pickThis"; return true;`); await tap("#pickThis"); await settled(); await rest(); };
  const shut = async () => { await tap("#dpCancel"); await settled(); await rest(); }, preview = async () => { await tap(row("x")); await settled(); await rest(); }, workout = async () => { await tap(row("y")); await settled(); await rest(); };
  await preview(); out.up = await two(); await toClient(k);                                                    // the preview alone: it goes, then the page
  await preview(); await menu("#pvMore"); out.menu = await two(); out["menu then"] = await back(); await toClient(k);
  await preview(); await days("#pvMore"); out.days = await two(); await shut(); out["days then"] = await back();
  await workout(); await menu("#tMore"); out.ownMenu = await two(); out["ownMenu then"] = await back(); await toClient(k);
  await workout(); await days("#tMore"); out.ownDays = await two(); await shut(); out["ownDays then"] = await back();
  return out;
}, { width: 402, height: 812, scale: 1, dark: true });

// a Back the page refuses, by hand, three times: a template with unsaved changes shows its bar and stays (until v405 it stayed on a step of its own making, which the second Back passed over: the app
// left, the changes gone); Discard, its question's Yes, and the Back it held goes, one page. Three steps deep, each made after a press, as in life
if (scene === "refused") await runScene(async (p) => {
  const k = kit(p), { ev, tapAt, tap, settled, rest, at, back } = k, out = {}, T = `const { TEMPLATES_ID: TPL } = await import("/app/model.js");`, bar = () => ev(`return !$("draftBar").hidden;`);
  await k.seed(BACKS, `${T} maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", folders: [{ id: "F", name: "Summer block", parent: null, kind: "folder", at: "2026-11-12T10:05:00.000Z" }] }); maps.trainings.set("t1", { id: "t1", clientId: TPL, title: "Day 1", date: "2026-01-01", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: rows(), template: { program: "My templates", phase: 0, stage: 0, n: 1, folder: "F" } }); i.set({ view: { name: "clients" } });`); await rest();
  for (const v of [`{ name: "client", id: TPL }`, `{ name: "client", id: TPL, folder: "F" }`, `{ name: "training", id: "t1" }`]) { await tapAt({ x: 3, y: 420 }); await sleep(40); await ev(`${T} fns.go(${v}); return true;`); await settled(); await rest(); }
  out.was = await at(); await tap("#tTitle"); await ev(`const t = $("tTitle"); t.value = "Day 1, longer"; for (const e of ["input", "change"]) t.dispatchEvent(new Event(e, { bubbles: true })); t.blur(); return true;`); await sleep(500); out.bar = await bar();
  out.backs = []; for (let n = 0; n < 3; n++) out.backs.push(await back()); if (out.backs[2].at.startsWith("out")) return out; out.kept = await ev(`return $("tTitle").value;`); out.barStill = await bar();
  await tap("#draftDiscard"); await settled(); await tap("#askYes"); await settled(); await sleep(300); await rest(); out.gone = await at(); out.next = await back(); return out;
}, { width: 402, height: 812, scale: 1, dark: true });

// Back when the browser has slid the page in itself (Safari's swipe says so, an older one says nothing): is the card still drawn in the first frame after it?
if (scene === "slid") await runScene(async (p) => {
  const k = kit(p), { ev, tap, settled, back } = k, out = {}; await come(k, BACKS);
  for (const [name, says] of [["slid", "true"], ["silent", "undefined"], ["not slid", "false"]]) {
    await tap(row("x")); await settled(); await ev(`window.__slid = ${says}; window.__drawn = null; addEventListener("popstate", () => requestAnimationFrame(() => { window.__drawn = getComputedStyle($("pvSheet")).display !== "none"; }), { once: true }); return true;`);
    const x = await back(); out[name] = { drawn: await ev("return window.__drawn;"), at: x.at, preview: x.preview, still: x.still };
  }
  return out;
}, { width: 402, height: 812, scale: 1, dark: true, init: `Object.defineProperty(PopStateEvent.prototype, "hasUAVisualTransition", { configurable: true, get() { return window.__slid; } });` });

if (scene === "news") await runScene(async (p) => {
  const { ev, seed, where, spot, tap, tapAt, finger, settled } = kit(p), out = {}; await ev("fns.forceSwipe(true); return true;");   // (the home-screen app)
  const leave = async () => { await tap((await where()).preview ? "#pvX" : "#back"); await settled(); await sleep(450); return where(); };
  // the coach's: one missed, one the client moved; the row tapped, looked at and left; and the same workouts from the calendar's preview
  const WORKS = `put("x", "Upper body", -1); put("m", "Lower body", 2, rows(), { movedBy: "client", movedAt: new Date(Date.now() - 3600e3).toISOString(), movedFrom: { date: day(1), to: day(2) } });`;
  const news = () => ev(`const c = maps.clients.get("c1"); return { list: fns.inboxItems().map((x) => x.k + " " + x.t.id).sort(), badge: $("notesBadge").hidden ? "" : $("notesBadge").textContent };`);
  if (!client) for (const id of ["x", "m"]) { const o = out["read " + id] = {}; await seed(WORKS); o.was = await news(); await tap(row(id)); await settled(); await sleep(300); o.open = await where(); o.now = await news(); o.left = await leave(); o.after = await news();
    await seed(WORKS); await ev(`fns.openPreview("${id}"); return true;`); await settled(); await tap("#pvX"); await settled(); await sleep(300); o.calendar = await news(); }
  // a message's banner up as the row is tapped: gone, unread, nothing over the preview's own buttons
  const NOTE = client ? `r[1].answers = [{ id: "a1", text: "Keep the elbows in", at: new Date().toISOString() }]; r[1].clientNote = "Felt heavy"; r[1].clientNoteBy = "client"; r[1].clientNoteAt = new Date(Date.now() - 9e5).toISOString();` : `r[1].clientNote = "Felt heavy today"; r[1].clientNoteBy = "client"; r[1].clientNoteAt = new Date().toISOString();`;
  await seed(`put("x", "Upper body", 0); put("h", "Pull day", -3, rows({ w: 2, a: 4, b: 3, c: 4, d: 3, e: 3 }, eve(-3)), { completedAt: eve(-3) });`, `i.set({ syncedOnce: true });`);
  const banner = () => ev(`const b = $("msgBanner"), at = (id) => { const e = $(id); if (!e || !e.getClientRects().length) return "none"; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && (t === e || e.contains(t)) ? "free" : t ? "under " + (t.closest("#msgBanner") ? "the banner" : t.id || t.className) : "nothing"; }; return { up: !b.hidden, cross: at("pvX"), more: at("pvMore"), unread: $("notesBadge").hidden ? "" : $("notesBadge").textContent };`);
  await ev(`fns.bnNews(); const h = maps.trainings.get("h"), r = h.rows.map((x) => ({ ...x })); ${NOTE} maps.trainings.set("h", { ...h, rows: r }); fns.render(); fns.bnNews(); await __wait(700); return true;`);
  out.banner = { was: await banner() }; await tap(row("x")); await settled(); out.banner.open = await where(); out.banner.now = await banner(); out.banner.left = (await leave()).at;
  // its message opened (an answer begun in it): a preview come up meanwhile, by the app itself (nobody can tap a row under the message's dim), takes none of it away
  await ev(`const h = maps.trainings.get("h"), r = h.rows.map((x) => ({ ...x })); ${client ? `r[1].answers = [...r[1].answers, { id: "a2", text: "And slower", at: new Date().toISOString() }];` : `r[2].clientNote = "This one too"; r[2].clientNoteBy = "client"; r[2].clientNoteAt = new Date().toISOString();`} maps.trainings.set("h", { ...h, rows: r }); fns.render(); fns.bnNews(); await __wait(700); fns.bnExpand(); $("mbText").value = "Thank"; return true;`);
  out.banner.typed = await ev(`const was = fns.bnState(); fns.openPreview("x"); const now = fns.bnState(), o = { was: was && was.open, now: now && now.open, words: $("mbText").value }; fns.closePreview(); fns.bnHide(false); await __wait(400); return o;`);
  // held, then tapped where it was lifted, and the menu's own Preview: when the menu's dim goes, against the card coming up (the page never bright between the two)
  const WATCH = `const o = window.__order = []; for (const [id, w] of [["ctxDim", "dim"], ["pvSheet", "card"], ["ctxLift", "copy"]]) new MutationObserver(() => o.push(w + ($(id).hidden ? " gone" : " up"))).observe($(id), { attributes: true, attributeFilter: ["hidden"] }); return true;`;
  for (const how of ["lifted", "menu"]) { await seed(`put("x", "Upper body", 0);`); const pt = await spot(row("x")); await finger("touchStart", pt); await sleep(950); await finger("touchEnd"); await sleep(400);
    const to = await ev(how === "lifted" ? `const r = $("ctxLift").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };` : `const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Preview"), r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await ev(WATCH); await tapAt(to); await settled(); await sleep(500); out[how] = { order: await ev("return window.__order;"), ...(await where()) }; }
  return out;
}, { width: 402, height: 812, scale: 1, dark: true });
