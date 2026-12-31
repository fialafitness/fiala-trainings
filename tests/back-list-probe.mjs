// Run by back-list.test.js, each part in its own process: where Back goes from a note or a video, on the real page (index.html, its CSS, the real app code)
// in headless Chrome at an iPhone's home-screen size (402 x 812), made-up people only, real touches where a finger would go.
//   back-list-probe.mjs coach    the coach's view: opened by an alert, Notifications, Unread, a message's banner and the Notes and Videos pages, then Back
//   back-list-probe.mjs hers     the client's app: opened by an alert, Unread, a banner over Coaching and the two pages, then Back
//   back-list-probe.mjs odd      what lies around it: a side and a filter left on, the chat gone meanwhile, its workout by the name at the top, a banner over an open conversation, narrow phones
//   back-list-probe.mjs swipe    the home-screen app's swipe back: the page under the finger is the page it lands on, both views
//   back-list-probe.mjs kept     the same swipes back over another client's message, the list left with its filter on
//   back-list-probe.mjs sides    the same with Only You left on, on Notes and on Videos; a note just written with the round +; and that trip's own link back, after a reload too
//   back-list-probe.mjs trips    the same from Videos on Gym; a message of the first client's inside the trip, the list left scrolled; the conversation left emptied meanwhile; a note written from the scrolled list; an alert's video already read, its list's little pictures not in yet
//   back-list-probe.mjs mac      a computer's window: rows clicked with a mouse, the page swiped back with two fingers on the trackpad
//   back-list-probe.mjs tab      a phone that keeps the app's steps (Android's own Back, any browser's tab): the browser's own Back, step by step
//   back-list-probe.mjs closed   Fiala closed, started by the alert, then swiped back: the real sign-in library, a stand-in for the server
// Prints one JSON line. SHOTS=<folder> also saves pictures of the page.
import { mkdirSync, writeFileSync } from "node:fs";
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const PART = process.argv[2] || "coach", SHOTS = process.env.SHOTS || ""; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HELPERS = `window.__wait = (ms) => new Promise((r) => setTimeout(r, ms)); window.__ago = (min) => new Date(Date.now() - min * 60e3).toISOString();
  window.__day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); };
  window.__row = (id, label, name, x) => ({ id, label, name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...x });
  window.__V = { secs: 12, w: 720, h: 1280, type: "mp4" }; window.__P = { w: 900, h: 1200, type: "jpg" };
  window.__people = (hers) => [["c1", "Jane Smith"], ["c2", "Tom Brown"]].map(([id, name]) => ({ id, name, email: id + "@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [{ id: "own1", at: __ago(500), text: "Prefers mornings" }] } }));
  window.__work = (id, cid, title, day, rows, x) => ({ id, clientId: cid, title, date: day, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...x });
  window.__works = (hers) => [
    __work("t4", "c1", "Lower Body", __day(1), [
      __row("d1", "1", "Back Squat", { posts: [{ id: "p1" + __gen, at: __ago(9), by: "client", text: "Left knee felt off" }], ...(hers ? { answers: [{ id: "a1" + __gen, at: __ago(3), text: "Great set." }] } : {}) }),
      __row("d2", "2", "Leg Press", { posts: [{ id: "p2" + __gen, at: __ago(8), by: "client", video: __V }], ...(hers ? { answers: [{ id: "a2" + __gen, at: __ago(2), video: __V }] } : {}) }),
      __row("d3", "3", "Lunge", { clientNote: hers ? "Heels down" : "Too heavy", clientNoteBy: hers ? "coach" : "client", clientNoteAt: __ago(11) }),
      __row("d4", "4", "Plank", { posts: [{ id: "p4" + __gen, at: __ago(7), by: "client", video: __P, text: "Is my back flat?" }] })]),
    { ...__work("67796d00", "c1", "Gym & equipment", "", [__row("gym", "", "Gym & equipment", { sets: 0, posts: [{ id: "p5" + __gen, at: __ago(20), by: "client", video: __V }, { id: "p6" + __gen, at: __ago(15), by: "client", text: "They have one rack" }] })]), kind: "gym" },
    __work("t8", "c2", "Push", __day(0), [__row("e1", "1", "Bench Press", {}), __row("e2", "2", "Row", {})])];
  window.__fresh = (hers, tab) => { const i = window.__i, { fns, maps } = i; try { fns.leaveSettings(); } catch (_) {} try { fns.closeInbox(); } catch (_) {} __seed({ client: hers, view: hers ? "client" : "clients" }); maps.clients.clear(); maps.trainings.clear(); window.__gen++;   /* new notes and videos at each start: a phone remembers those it has read, and each little picture it was given */
    for (const c of __people(hers)) maps.clients.set(c.id, c); for (const t of __works(hers)) maps.trainings.set(t.id, t);
    i.set({ sessionEmail: hers ? "c1@example.com" : "coach@example.com", myClientId: hers ? "c1" : null, view: hers ? { name: "client", id: "c1" } : { name: "clients" }, renderedTraining: null, tab: tab || "workouts", syncedOnce: true, ...(window.__sb ? { sb: window.__sb } : {}) }); fns.render(); window.scrollTo(0, 0); return true; };
  window.__at = () => { const i = window.__i, g = i.get(), s = i.fns.settingsPage(), who = g.view.name === "client" && g.view.id !== "c1" ? " of " + g.view.id : ""; return (s.open ? ({ cnotes: "Notes", cvideos: "Videos", post: "post", safety: "Health" }[s.open] || s.open) : g.view.name === "clients" ? "Clients" : g.view.name === "client" ? ({ notes: "Coaching", workouts: "Workouts", profile: "Progress" }[g.tab] || g.tab) : g.view.name + " " + g.view.id) + who; };
  window.__shown = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
  window.__rows = (box) => [...document.querySelectorAll("#" + box + " .co-row")].filter((b) => b.getClientRects().length).map((b) => (b.querySelector(".co-t") || {}).textContent + (b.classList.contains("unseen") ? " *" : ""));
  window.__list = () => ({ rows: __shown("vCoachNotes") ? __rows("noteList") : __shown("vCoachVideos") ? __rows("videoList") : null, home: __shown("barHome"), y: Math.round(scrollY) });
  window.__gen = 0; window.__n = 0; window.__open = (o) => (o.p ? { ...o, p: o.p + __gen } : o); window.__tap = (o) => window.__i.fns.alertIn({ open: __open(o), at: Date.now() + (++window.__n) }); true`;
const NOTE = { k: "note", c: "c1", t: "t4", r: "d1", p: "p1" }, VIDEO = { k: "note", c: "c1", t: "t4", r: "d2", p: "p2" }, TYPED = { k: "note", c: "c1", t: "t4", r: "d3" }, PICTURE = { k: "note", c: "c1", t: "t4", r: "d4", p: "p4" }, GYMV = { k: "note", c: "c1", t: "67796d00", r: "gym", p: "p5" }, GYMN = { k: "note", c: "c1", t: "67796d00", r: "gym", p: "p6" };
const SAY = { k: "say", c: "c1", t: "t4", r: "d1", p: "a1" }, SAYV = { k: "say", c: "c1", t: "t4", r: "d2", p: "a2" }, SAYC = { k: "say", c: "c1", t: "t4", r: "d3", p: null };
const tools = (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { if (PART === "mac") { for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(450); return; } await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  const tap = async (js) => { const pt = await ev(`await __cardHome(); const el = ${js}; if (!el || !el.getClientRects().length) return null; const r0 = el.getBoundingClientRect(); if (r0.top < 60 || r0.bottom > innerHeight - 20) el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 120), y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); return !!pt; };
  const at = () => ev(`await __cardHome(); return __at();`), row = (box, words) => tap(`[...document.querySelectorAll("#${box} button")].find((b) => b.getClientRects().length && ${JSON.stringify(words)}.test((b.getAttribute("aria-label") || "") + " " + b.textContent))`.replace(/"(\/.*?\/i?)"\.test/, "$1.test"));
  const alert = async (open) => { await ev(`__tap(${JSON.stringify(open)}); await __wait(450); return true;`); };
  const back = () => tap(`$("back")`);
  // opened, then Back as often as there is one (four at most): the pages in turn, and what the list page showed
  const walk = async (n = 4) => { const out = { way: [await at()], says: [await ev(`return $("backLabel").textContent;`)] }; out.home = [await ev(`return __shown("barHome");`)]; for (let k = 0; k < n; k++) { if (!(await back())) break; const a = await at(); out.way.push(a); out.says.push(await ev(`return $("backLabel").textContent;`)); if (/^(Notes|Videos)/.test(a)) out.list = await ev(`return __list();`); else out.home.push(await ev(`return __shown("barHome");`)); if (a === "Clients") break; } return out; };
  const shot = async (name) => { if (!SHOTS) return; const r = await p.send("Page.captureScreenshot", { format: "png" }); writeFileSync(SHOTS + "/" + name + ".png", Buffer.from(r.result.data, "base64")); };
  return { ev, tap, tapAt, at, row, alert, back, walk, shot };
};
// a message arrives with the app open: the banner, opened, Show Conversation
const BANNER = (tid, k, post, hers) => `fns.bnNews(); { const r = maps.trainings.get("${tid}").rows[${k}]; r.${hers ? "answers" : "posts"} = [...(r.${hers ? "answers" : "posts"} || []), { id: "new" + (++window.__n), at: new Date(Date.now() - 1000).toISOString()${hers ? "" : `, by: "client"`}, ${post} }]; } fns.bnNews(); await __wait(400); fns.bnExpand(); await __wait(500); $("mbGo").click(); await __wait(700); return true;`;

if (PART === "coach") await runScene(async (p) => {
  const { ev, tap, row, alert, walk } = tools(p), out = {}; await p.evalJs(HELPERS); const fresh = (tab) => ev(`return __fresh(false, ${JSON.stringify(tab || "workouts")});`);
  for (const [n, o] of Object.entries({ note: NOTE, video: VIDEO, picture: PICTURE, typed: TYPED, gymVideo: GYMV, gymNote: GYMN })) { await fresh(); await alert(o); out["alert " + n] = await walk(); }
  for (const [n, re] of [["note", "/knee felt off/"], ["video", "/Leg Press/i"], ["typed", "/Too heavy/"]]) {
    await fresh(); await ev(`fns.openInbox(); return true;`); await row("inboxList", re); out["inbox " + n] = await walk();
    await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(300); return true;`); await row("unreadList", re); out["unread " + n] = await walk();
  }
  for (const [n, k, post] of [["note", 0, `text: "Is this right?"`], ["video", 1, `video: __V`]]) {   // over another client's workout: her page first, then the workout left
    await ev(`__fresh(false); fns.go({ name: "client", id: "c1" }); await __wait(200); return true;`); await ev(BANNER("t8", k, post)); out["banner " + n] = await walk(3);
    await ev(`return __fresh(false);`); await ev(BANNER("t8", k, post)); out["banner clients " + n] = await walk(3);   // over the Clients page
  }
  await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(200); return true;`); await ev(BANNER("t4", 0, `text: "One more thing"`)); out["banner here"] = await walk();
  await ev(`__fresh(false, "workouts"); fns.go({ name: "client", id: "c1" }); await __wait(200); return true;`); await ev(BANNER("t4", 0, `text: "One more thing"`)); out["banner workouts"] = await walk();
  for (const [n, tile, list, re] of [["note", "tileNotes", "noteList", "/Back Squat/i"], ["video", "tileVideos", "videoList", "/Leg Press/i"]]) { await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(200); return true;`); await tap(`$("${tile}")`); await row(list, re); out["page " + n] = await walk(); }
  return out;
}, { height: 812 });

if (PART === "hers") await runScene(async (p) => {
  const { ev, tap, row, alert, walk } = tools(p), out = {}; await p.evalJs(HELPERS); const fresh = (tab) => ev(`return __fresh(true, ${JSON.stringify(tab || "workouts")});`);
  for (const [n, o] of Object.entries({ note: SAY, video: SAYV, typed: SAYC })) { await fresh(); await alert(o); out["alert " + n] = await walk(); }
  for (const [n, re] of [["note", "/Great set/"], ["video", "/Leg Press/i"], ["typed", "/Heels down/"]]) { await fresh("notes"); await row("unreadList", re); out["unread " + n] = await walk(); }
  await fresh("notes"); await ev(BANNER("t4", 0, `text: "Rest longer"`, true)); out["banner here"] = await walk();
  await fresh("workouts"); await ev(BANNER("t4", 0, `text: "Rest longer"`, true)); out["banner workouts"] = await walk();
  for (const [n, tile, list, re] of [["note", "tileNotes", "noteList", "/Back Squat/i"], ["video", "tileVideos", "videoList", "/Leg Press/i"]]) { await fresh("notes"); await tap(`$("${tile}")`); await row(list, re); out["page " + n] = await walk(); }
  return out;
}, { height: 812 });

if (PART === "odd") await runScene(async (p) => {
  const { ev, tap, at, row, alert, back, walk } = tools(p), out = {}; await p.evalJs(HELPERS); const coaching = () => ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(300); return true;`);
  // Only You left on, and the filter on Gym: the note opened by its alert is on the list Back lands on
  await coaching(); await tap(`$("tileNotes")`); await tap(`[...document.querySelectorAll("#coachSeg button")].find((b) => /Only You/i.test(b.textContent))`); const own = await ev(`return { side: $("vCoachNotes").textContent.includes("Prefers mornings"), rows: __rows("noteList") };`); await alert(NOTE); out.own = [own, await walk(2)];
  await coaching(); await tap(`$("tileVideos")`); await tap(`$("coachFilter")`); await tap(`[...document.querySelectorAll(".pop-menu button, #whenPop button")].find((b) => /^Gym/.test(b.textContent.trim()))`); const gym = await ev(`return __rows("videoList");`); await alert(VIDEO); out.gym = [gym, await walk(2)];
  await coaching(); await tap(`$("tileVideos")`); await tap(`$("vidOwn")`); const ownV = await ev(`return { side: $("vidOwn").classList.contains("on"), rows: __rows("videoList") };`); await alert(VIDEO); out.ownVideos = [ownV, await walk(2)];
  // the conversation's own name at the top opens its workout: Back is the conversation, then Videos, then Coaching
  await coaching(); await row("unreadList", "/Leg Press/i"); await tap(`$("barThread")`); out.workout = await walk();
  // taken back by the client while it was open: Back is still the list, without it
  await coaching(); await row("unreadList", "/knee felt off/"); await ev(`maps.trainings.get("t4").rows[0].posts = []; fns.render(); await __wait(200); return true;`); out.gone = [await at(), await walk()];
  // a second alert over the first one's conversation: Back is the new one's own list, then Coaching (the steps never pile up)
  await ev(`return __fresh(false);`); await alert(NOTE); await alert(VIDEO); out.second = await walk();
  // the alert of a conversation already open from the Notes page: it stays as it is
  await coaching(); await tap(`$("tileNotes")`); await row("noteList", "/Back Squat/i"); await alert(NOTE); out.already = await walk();
  // a note whose exercise has no conversation any more: its alert leaves the client's Coaching tab up, as before
  await ev(`__fresh(false); maps.trainings.get("t4").rows[0].posts = []; return true;`); await alert(NOTE); out.none = await at();
  // the same as an Unread row is tapped, not drawn again yet: nothing opens, never the list alone
  await coaching(); await ev(`maps.trainings.get("t4").rows[0].posts = []; return true;`); await row("unreadList", "/knee felt off/"); out.late = await at();
  // the list left scrolled lands where the page starts, the client's page where it stood
  await ev(`__fresh(false, "notes"); const r = maps.trainings.get("t4").rows; for (let k = 0; k < 14; k++) r.push(__row("x" + k, String(5 + k), "Exercise " + k, { posts: [{ id: "px" + k, at: __ago(30 + k), by: "client", text: "Question " + k }] })); fns.go({ name: "client", id: "c1" }); await __wait(300); return true;`);
  await ev(`const b = [...document.querySelectorAll("#unreadList button")].find((x) => /Question 9/.test(x.textContent)); b.scrollIntoView({ block: "center" }); await __wait(200); window.__y0 = Math.round(scrollY); return true;`); await row("unreadList", "/Question 9/"); const y0 = await ev(`return window.__y0;`); await back(); const list = await ev(`return __list();`); await back(); const there = () => ev(`return Math.abs(scrollY - window.__y0) <= 1;`); out.place = { deep: y0 > 200, list: list.y, there: await there(), at: await at() };
  // a video's banner over a note's conversation: Back is Videos, then Coaching where it stood; a note's over a video's conversation: Notes; one over the list page itself: that page, as before
  const deep = async (words) => { await ev(`const b = [...document.querySelectorAll("#unreadList button")].find((x) => ${words}.test(x.textContent)); b.scrollIntoView({ block: "center" }); await __wait(200); window.__y0 = Math.round(scrollY); return true;`); await row("unreadList", String(words)); };
  await deep(/Question 5/); await ev(BANNER("t4", 1, `video: __V`)); out.over = { video: await walk(2), there: await there() };
  await deep(/Question 4/); await ev(BANNER("t4", 0, `text: "One more thing"`)); out.over.note = await walk(2); out.over.noteThere = await there();
  await row("unreadList", "/Is my back flat/"); await ev(BANNER("t4", 2, `text: "And this one?"`)); out.over.onVideo = await walk(2);
  await tap(`$("tileNotes")`); await ev(BANNER("t4", 1, `video: __V`)); out.over.list = await walk(2);
  // from Notifications, the list's row of buttons (a client with a phone number: Messages too) at the widths of the iPhones and the largest Text Size: none past the edge, the home circle where there is room
  out.narrow = {};
  for (const [w, px] of [[320, 17], [375, 17], [375, 26], [390, 17], [390, 26], [402, 26], [402, 17]]) {
    await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 812, deviceScaleFactor: 2, mobile: true });
    await ev(`document.getElementById("typeProbe").style.fontSize = "${px}px"; document.dispatchEvent(new Event("visibilitychange")); await __wait(300); __fresh(false); maps.clients.get("c1").phone = "+1 555 0100"; fns.openInbox(); return true;`); await row("inboxList", "/knee felt off/"); await back();
    out.narrow[w + " " + px] = await ev(`const bs = [...document.querySelectorAll("header .bar > *")].filter((e) => e.getClientRects().length); return { at: __at(), home: __shown("barHome"), ids: bs.filter((e) => /^(BUTTON|A)$/.test(e.tagName)).map((e) => e.id), past: Math.round(Math.max(...bs.map((e) => e.getBoundingClientRect().right)) - (innerWidth - 16)) };`);
  }
  return out;
}, { height: 812 });

// the page under the finger, half way across, against the page it lands on: its rows, their dots, places and little pictures
const SNAP = `const page = (box) => (box ? [...box.querySelectorAll("section")].filter((s) => s.getClientRects().length).map((s) => ({ id: s.id, seg: [...s.querySelectorAll(".coach-seg button")].filter((b) => b.getClientRects().length).map((b) => b.textContent.trim() + (b.classList.contains("on") ? ", on" : "") + ([...b.querySelectorAll("[id$=Dot]")].some((d) => !d.hidden) ? ", dot" : "")), rows: [...s.querySelectorAll(".co-row")].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(), im = b.querySelector(".vthumb img"); return [(b.querySelector(".co-t") || {}).textContent, (b.querySelector(".co-l") || {}).textContent, Math.round(r.top), Math.round(r.height), b.classList.contains("unseen") ? "dot" : "", im ? (im.hidden ? "no picture" : "picture") : ""].join(" | "); }) })).concat([...box.querySelectorAll(".post-compose, .bn-crumb")].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(), ta = b.querySelector("textarea"); return { id: b.className, seg: ta ? [ta.placeholder, ta.value] : [b.textContent.trim()], rows: [], at: [Math.round(r.top), Math.round(r.height)] }; })) : null); const under = document.querySelector(".swipe-under .nav-shot"); const others = [...document.querySelectorAll("header .bar")].filter((b) => b !== document.querySelector("header .bar")), homes = others.map((b) => { const h = b.querySelector("#barHome"); return !!h && !h.hidden && h.getClientRects().length > 0; }), lit = (b) => { const f = b.querySelector("#coachFilter"); return f.hidden ? "away" : f.classList.contains("on") ? "lit" : "plain"; }; return { bar: under ? Number(under.dataset.bar) : null, lits: others.map(lit), lit: lit(document.querySelector("header .bar")), on: !!document.querySelector(".swipe-under"), under: page(under), live: page(document.querySelector("main")), homes, y: Math.round(scrollY), marks: [...(under ? under.querySelectorAll(".vthumb img") : [])].map((im) => im.dataset.mark || "") };`;
const swiper = (p, t) => async (name) => {
  const T = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: 430, id: 7 }] });
  await T("touchStart", 6); for (let x = 12; x <= 230; x += 14) { await T("touchMove", x); await sleep(12); } await sleep(150);
  const mid = await t.ev(SNAP); await t.shot(name + "-under"); for (let x = 244; x <= 380; x += 18) { await T("touchMove", x); await sleep(10); } await T("touchEnd"); await sleep(900);
  const land = await t.ev(SNAP); await t.shot(name + "-landed"); return { to: await t.at(), on: mid.on, under: mid.under, land: land.live, homes: mid.homes, marks: mid.marks, bar: mid.bar, y: land.y, lits: mid.lits, lit: land.lit };
};
// two fingers on a computer's trackpad (small steps, never at rest: a rest lets go), the page under them caught as it comes
if (PART === "mac") await runScene(async (p) => {
  const t = tools(p), { ev, alert, row } = t, out = {}; await p.evalJs(HELPERS);
  await ev(`window.__mid = null; const snap = () => { ${SNAP} }; addEventListener("wheel", () => { if (!__mid && document.querySelector(".swipe-under")) __mid = snap(); }); return true;`);
  const swipe = async (name) => {
    await ev(`window.__mid = null; return true;`); for (let k = 0; k < 24; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 640, y: 430, deltaX: -40, deltaY: 0 }); await sleep(6); } await sleep(1000);
    const mid = await ev(`return window.__mid;`) || {}, land = await ev(SNAP); await t.shot(name); return { to: await t.at(), on: !!mid.on, under: mid.under, land: land.live, bar: mid.bar, y: land.y, lits: mid.lits || [], lit: land.lit };
  };
  const twice = async (n) => { await sleep(500); out[n] = [await swipe(n + "-1"), await swipe(n + "-2")]; };
  await ev(`__fresh(false); fns.openInbox(); return true;`); await row("inboxList", "/knee felt off/"); await twice("inbox note");
  await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await row("unreadList", "/Leg Press/i"); await twice("unread video");
  await ev(`return __fresh(false);`); await alert(NOTE); await twice("alert note");
  return out;
}, { width: 1280, height: 800, scale: 1, mobile: false, touch: false });

if (["swipe", "kept", "sides", "trips"].includes(PART)) await runScene(async (p) => {
  const t = tools(p), { ev, alert, row } = t, swipe = swiper(p, t), out = {}; await p.evalJs(HELPERS);
  // every video's little picture comes a quarter of a second after it is asked for
  await ev(`const cv = document.createElement("canvas"); cv.width = 72; cv.height = 128; cv.getContext("2d").fillRect(0, 0, 72, 128); const pic = cv.toDataURL("image/jpeg"); window.__sb = { storage: { from: () => ({ createSignedUrl: async (path) => { await __wait(250); return { data: { signedUrl: pic + "#" + path }, error: null }; } }) } }; fns.forceSwipe(true); return true;`);
  // the filter on Exercises, then another client's message over it, over a conversation opened from it and over that one's workout: every step back, and the list as it was left, the bar's filter lit with it
  if (PART === "kept") {
    const only = async () => { await t.tap(`$("coachFilter")`); await t.tap(`[...document.querySelectorAll(".pop-menu button, #whenPop button")].find((b) => /^Exercises/.test(b.textContent.trim()))`); };
    for (const [n, deep] of [["kept list", 0], ["kept both", 0], ["kept chat", 1], ["kept workout", 2]]) {
      await ev(`fns.dropShots(); __fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await t.tap(`$("tileNotes")`); await only();
      if (deep) { await row("noteList", "/knee felt off/"); await ev(`const b = $("pcText"); b.value = "Try it slower"; b.dispatchEvent(new Event("input", { bubbles: true })); return true;`); } if (deep > 1) { await t.tap(`$("barThread")`); await sleep(400); }
      await ev(BANNER("t8", 0, `text: "Is this right?"`)); await sleep(500); out[n] = []; if (n === "kept both") { await swipe(n); await only(); await row("noteList", "/Is this right/"); await sleep(300); }   // (theirs on Exercises too)
      for (let k = 0; k < 4 + deep; k++) out[n].push(await swipe(n + "-" + (k + 1)));
    }
    return out;
  }
  const twice = async (n) => { await sleep(700); out[n] = [await swipe(n + "-1"), await swipe(n + "-2")]; };
  if (PART === "sides" || PART === "trips") {
    // two notes and two videos of the coach's own beside the client's, and more chats of the client's when asked
    const start = (more = 0) => ev(`fns.dropShots(); __fresh(false, "notes"); for (let k = 0; k < ${more}; k++) maps.trainings.get("t4").rows.push(__row("x" + k, String(5 + k), "Exercise " + k, { posts: [{ id: "px" + k + __gen, at: __ago(30 + k), by: "client", text: "Question " + k }] })); for (let k = 0; k < 2; k++) maps.clients.get("c1").notes.log.push({ id: "mine" + k, at: __ago(600 + k), text: "Own note " + k }, { id: "myvid" + k, at: __ago(700 + k), text: "Heels down", ex: { id: "d" + (k + 1), name: "Own video " + k }, video: __V }); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`);
    const write = async () => { await t.tap(`$("addBtn")`); await t.tap(`$("cNotes")`); await p.send("Input.insertText", { text: "Bring the belt" }); await sleep(100); await t.tap(`$("noteSave")`); };
    const steps = async (n, k) => { out[n] = []; for (let j = 0; j < k; j++) out[n].push(await swipe(n + "-" + (j + 1))); }, gym = async () => { await t.tap(`$("tileVideos")`); await t.tap(`$("vidWith")`); await t.tap(`$("coachFilter")`); await t.tap(`[...document.querySelectorAll(".pop-menu button, #whenPop button")].find((b) => /^Gym/.test(b.textContent.trim()))`); };
    if (PART === "trips") {
      await start(); await gym(); await ev(BANNER("t8", 0, `video: __V`)); await steps("gym", 4);
      await start(16); await t.tap(`$("tileNotes")`); await ev(`window.scrollTo(0, 700); await __wait(200); return true;`); await ev(BANNER("t8", 0, `text: "Is this right?"`)); await ev(BANNER("t4", 0, `text: "One more thing"`)); await steps("inside", 7);
      await start(); await t.tap(`$("tileVideos")`); await t.tap(`$("vidOwn")`); await ev(BANNER("t4", 1, `video: __V`)); await ev(BANNER("t8", 0, `video: __V`)); await ev(`maps.trainings.get("t4").rows[1].posts = []; fns.render(); await __wait(200); return true;`); await steps("emptied", 4);
      await start(16); await t.tap(`$("tileNotes")`); await t.tap(`$("coachWith")`); await ev(`window.scrollTo(0, 700); await __wait(200); return true;`); await write(); await twice("plus deep");
      await ev(`fns.dropShots(); __fresh(false); fns.clearUnread(maps.clients.get("c1")); fns.render(); await __wait(300); return true;`); await alert(VIDEO); await sleep(600); await ev(BANNER("t8", 0, `video: __V`)); await sleep(500); await steps("late", 4);
      return out;
    }
    // Only You left on; another client's message over it, or over a conversation of this client's opened there by its banner: back step by step
    for (const [n, tile, side, post, k] of [["own videos", "tileVideos", "vidOwn", "video: __V", 1], ["own notes", "tileNotes", "coachOwn", `text: "One more thing"`, 0], ["own list", "tileNotes", "coachOwn", `text: "One more thing"`]]) {
      await start(); await t.tap(`$("${tile}")`); await t.tap(`$("${side}")`); if (k != null) await ev(BANNER("t4", k, post)); await ev(BANNER("t8", 0, post)); await steps(n, k == null ? 4 : 5);
    }
    // the round + on the client's side of Notes writes a note only the coach sees: Back lands on Only You
    await start(); await t.tap(`$("tileNotes")`); await t.tap(`$("coachWith")`); await write(); await twice("plus");
    // Videos on Gym, another client's video over it, that trip's link back (the page reloaded meanwhile: the trip as the device keeps it)
    for (const n of ["link", "link kept"]) {
      await start(); await gym(); await ev(BANNER("t8", 0, `video: __V`)); await sleep(300); const way = [await t.at()];
      if (n === "link kept") await ev(`const v = JSON.parse(localStorage.getItem("fiala.trainings.view")); if (!v.back) throw new Error("no trip kept"); i.set({ view: v }); return true;`);
      await t.tap(`$("bnCrumb")`); await sleep(300); out[n] = [...way, await t.at(), await ev(`return [$("coachFilter").classList.contains("on"), $("coachFilter").getAttribute("aria-label"), __rows("videoList")];`)];
    }
    return out;
  }
  for (const [n, o] of [["alert note", NOTE], ["alert video", VIDEO]]) { await ev(`fns.dropShots(); return __fresh(false);`); await alert(o); await twice(n); }
  await ev(`fns.dropShots(); __fresh(false); fns.openInbox(); return true;`); await row("inboxList", "/Leg Press/i"); await twice("inbox video");
  await ev(`fns.dropShots(); __fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await row("unreadList", "/knee felt off/"); await twice("unread note");
  await ev(`fns.dropShots(); __fresh(false); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await ev(BANNER("t8", 0, `text: "Is this right?"`)); await sleep(500); out.banner = [await swipe("banner-1"), await swipe("banner-2"), await swipe("banner-3")];   // another client's message over Jane's Workouts tab
  // opened from the Videos page itself, its little pictures in by then
  await ev(`fns.dropShots(); __fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await t.tap(`$("tileVideos")`); await sleep(500); await ev(`for (const im of document.querySelectorAll("#videoList .vthumb img")) im.dataset.mark = "in"; return true;`); await row("videoList", "/Leg Press/i"); await twice("page video");
  // changed while the conversation was open: an answer typed there, then a note of another exercise that a sync brought; the list under the finger is already as it lands
  const change = async (n) => { await t.tap(`$("pcText")`); await p.send("Input.insertText", { text: "Take it lighter" }); await sleep(100); await t.tap(`$("pcSend")`); await sleep(300); await ev(`document.activeElement.blur(); await __wait(200); maps.trainings.get("t4").rows[2].posts = [{ id: "late" + __gen, at: new Date(Date.now() + 1000).toISOString(), by: "client", text: "And now?" }]; fns.render(); await __wait(300); return true;`); await twice(n); };
  await ev(`fns.dropShots(); __fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await row("unreadList", "/knee felt off/"); await change("changed unread");
  await ev(`fns.dropShots(); __fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await t.tap(`$("tileNotes")`); await t.tap(`$("coachFilter")`); await t.tap(`[...document.querySelectorAll(".pop-menu button, #whenPop button")].find((b) => /^Exercises/.test(b.textContent.trim()))`); await row("noteList", "/knee felt off/"); await change("changed filter");
  // Only You: a note of the coach's own, its words changed on its page
  await ev(`fns.dropShots(); __fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await t.tap(`$("tileNotes")`); await t.tap(`$("coachOwn")`); await row("noteList", "/Prefers mornings/"); await ev(`const b = $("cNotes"); b.value = "Prefers evenings"; b.dispatchEvent(new Event("input", { bubbles: true })); await __wait(200); return true;`); await twice("changed own");
  await ev(`fns.dropShots(); return __fresh(true);`); await alert(SAYV); await twice("her alert video");
  await ev(`fns.dropShots(); return __fresh(true, "notes");`); await sleep(500); await row("unreadList", "/Great set/"); await twice("her unread note");
  // what a conversation pins to the screen (the answer box; the chip back to the page left for another client's) and its first and last words in sight: at rest, half way across, and put back
  const PINS = `const say = (n, e) => { const r = e.getBoundingClientRect(); return [n, Math.round(r.top), Math.round(r.left)]; }, seen = [...document.querySelectorAll("#postThread .th-b")].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 40 && r.top < 750; }); return [...[["box", $("postCompose")], ["chip", $("bnCrumb")]].filter(([, e]) => e.getClientRects().length && getComputedStyle(e).position === "fixed").map(([n, e]) => say(n, e)), say("from " + seen[0].textContent, seen[0]), say("to " + seen.at(-1).textContent, seen.at(-1))];`;
  const half = async (x0 = 6, y = 430, then) => { const T = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 7 }] }); await T("touchStart", x0); if (then) out.own = await ev(then); const rest = await ev(PINS); for (let x = x0 + 6; x <= 230; x += 14) { await T("touchMove", x); await sleep(12); } await sleep(120); const mid = await ev(PINS); for (let x = 216; x >= 6; x -= 14) { await T("touchMove", x); await sleep(12); } await sleep(150); await T("touchEnd"); await sleep(700); return { rest, mid, back: await ev(PINS), at: await t.at() }; };
  const LONG = (tid, k) => `maps.trainings.get("${tid}").rows[${k}].posts = Array.from({ length: 30 }, (_, n) => ({ id: "long" + n + "g" + __gen, at: __ago(60 - n), by: n % 3 ? "client" : "coach", text: "Words number " + n + " of a longer talk" })); fns.render(); await __wait(300); return true;`;
  out.pins = {}; await ev(`fns.dropShots(); return __fresh(false);`); await alert(NOTE); out.pins.short = await half();
  await ev(LONG("t4", 0)); await ev(`scrollTo(0, 1e6); await __wait(200); return true;`); out.pins.end = await half(); await ev(`scrollBy(0, -400); await __wait(200); return true;`); out.pins.up = await half();
  // (the keyboard, its room played, going under a finger that rests on the words: they keep a scroll of their own until it lifts, and the finger goes on into a swipe back)
  await ev(`window.__vh = innerHeight; Object.defineProperty(visualViewport, "height", { get: () => __vh, configurable: true }); window.__keys = (h) => { __vh = innerHeight - h; visualViewport.dispatchEvent(new Event("resize")); }; scrollTo(0, 1e6); await __wait(200); $("pcText").focus({ preventScroll: true }); __keys(336); await __wait(900); $("pcText").blur(); return true;`);
  out.pins.keys = await half(20, 250, `__keys(0); await __wait(700); return $("postThread").classList.contains("kb-own");`); await ev(`delete visualViewport.height; return true;`);
  await ev(`fns.dropShots(); __fresh(false); fns.go({ name: "client", id: "c1" }); await __wait(700); return true;`); await ev(BANNER("t8", 0, `text: "Is this right?"`)); await sleep(500); out.pins.trip = await half();
  // the bar that comes in with the list, half way across: the home circle as the list will show it
  out.homes = {}; for (const w of [402, 375]) { await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 812, deviceScaleFactor: 1, mobile: true }); await ev(`fns.dropShots(); __fresh(false); fns.openInbox(); return true;`); await row("inboxList", "/knee felt off/"); await sleep(400); const s = await swipe("home-" + w); out.homes[w] = [s.to, s.homes, await ev(`return __shown("barHome");`)]; }
  return out;
}, { height: 812 });

if (PART === "tab") await runScene(async (p) => {
  const t = tools(p), { ev, alert, row, at } = t, out = {}; await p.evalJs(HELPERS);
  // the browser's OWN Back, a mouse's back button, as a hand presses it (preview-first-v405-probe.mjs says why not history.back()), and the app's own count of its steps
  const press = async () => { await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 200, y: 300, button: "back", buttons: 0, clickCount: 1 }); await sleep(450); await ev(`for (let k = 0; k < 60 && (history.state ? history.state.fiala : 0) !== fns.navState().depth; k++) await __wait(50); return true;`); return at(); };
  const steps = async (n, k) => { await t.tapAt({ x: 201, y: 560 }); const way = [await at() + " " + await ev(`return fns.navState().depth;`)]; for (let j = 0; j < k; j++) way.push(await press() + " " + await ev(`return fns.navState().depth;`)); out[n] = way; };
  // a phone's browser keeps its own picture of a page as the step over it is added, the screen as last drawn: the list drawn by then, the chat about to open read there, and up for a moment longer (Safari's picture still showed the page before with two frames alone: LIST_BEAT)
  await ev(`(() => { const add = history.pushState.bind(history); window.__drawn = []; window.__adds = []; window.__beats = []; let since = 0; history.pushState = (...a) => { __adds.push(__drawn.at(-1)); __beats.push(Math.round(performance.now() - since)); return add(...a); }; const look = () => requestAnimationFrame(() => { const s = __at() + (__shown("vCoachNotes") ? " " + __rows("noteList").join(", ") : ""); const c = new MessageChannel(); c.port1.onmessage = () => { if (__drawn.at(-1) !== s) { __drawn.push(s); since = performance.now(); } look(); }; c.port2.postMessage(0); }); look(); })(); return true;`);
  await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(400); __adds.length = 0; return true;`); await row("unreadList", "/knee felt off/"); out.adds = await ev(`return __adds;`); out.beats = [await ev(`return __beats.at(-1);`)]; out.drawn = await at();
  // the same row held, then its lifted copy tapped
  await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(400); __adds.length = 0; return true;`); const spot = await ev(`const r = [...document.querySelectorAll("#unreadList button.co-row")].find((x) => /knee felt off/.test(x.textContent)).getBoundingClientRect(); return { x: Math.round(r.left + 120), y: Math.round(r.top + r.height / 2), id: 1 };`);
  const finger = async (ms) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [spot] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  await finger(750); await sleep(600); const menu = await ev(`return !$("whenBg").hidden;`); await finger(30); await sleep(900); out.held = [menu, await at(), await ev(`return __adds;`)];
  await ev(`__fresh(false); fns.openInbox(); await __wait(600); __adds.length = 0; return true;`); Object.assign(spot, await ev(`const r = [...document.querySelectorAll("#inboxList button")].find((x) => x.getClientRects().length && /knee felt off/.test(x.textContent)).getBoundingClientRect(); return { x: Math.round(r.left + 120), y: Math.round(r.top + r.height / 2) };`));
  await finger(750); await sleep(600); const menu2 = await ev(`return !$("whenBg").hidden;`); await finger(30); await sleep(900); out.heldInbox = [menu2, await at(), await ev(`return __adds.at(-1);`)]; out.beats.push(await ev(`return __beats.at(-1);`));
  // the clients' app on a slow phone, each frame 120 ms late: a row of Unread pressed twice, 90 ms apart; the list drawn for a moment takes no second press, though another chat lies under the finger there
  await ev(`__fresh(true, "notes"); await __wait(400); return true;`); Object.assign(spot, await ev(`const r = [...document.querySelectorAll("#unreadList button.co-row")].find((x) => /Great set/.test(x.textContent)).getBoundingClientRect(); return { x: Math.round(r.left + 120), y: Math.round(r.top + r.height / 2) };`));
  await ev(`window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => __raf.call(window, () => setTimeout(() => f(performance.now()), 120)); return true;`); await finger(30); await sleep(90); await finger(0); await sleep(1200);
  out.twice = [await at(), await ev(`window.requestAnimationFrame = window.__raf; return $("barThread").textContent.trim().slice(0, 10);`)]; await ev(`$("back").click(); await __wait(300); return true;`); out.twice.push(await ev(`const b = document.elementFromPoint(${spot.x}, ${spot.y}).closest(".co-row"); return b ? b.querySelector(".co-t").textContent : "";`));
  await ev(`__fresh(false); await __wait(400); __drawn.length = 0; return true;`); await alert(NOTE); out.straight = await ev(`return __drawn.filter((x) => x !== "Clients");`);   // an alert: the conversation at once, nothing else drawn before it
  await ev(`return __fresh(false);`); await alert(NOTE); await steps("alert note", 3);
  await ev(`return __fresh(false);`); await alert(VIDEO); await steps("alert video", 3);
  await ev(`__fresh(false); fns.openInbox(); return true;`); await row("inboxList", "/knee felt off/"); await steps("inbox note", 3);
  await ev(`__fresh(false, "notes"); fns.go({ name: "client", id: "c1" }); await __wait(300); return true;`); await row("unreadList", "/Leg Press/i"); await steps("unread video", 3);
  await ev(`__fresh(false); fns.go({ name: "client", id: "c1" }); await __wait(300); return true;`); await ev(BANNER("t8", 0, `text: "Is this right?"`)); await steps("banner", 4);
  await ev(`return __fresh(true, "notes");`); await row("unreadList", "/Great set/"); await steps("her unread note", 2);
  await ev(`return __fresh(true);`); await alert(SAYV); await steps("her alert video", 2);
  return out;
}, { height: 812 });

// ---- Fiala closed, started by the tap: the sign-in library itself, the server a stand-in inside the page (its rows kept across reloads), as in alerts-probe.mjs ----
const SERVER = `(() => {
  Object.defineProperty(Navigator.prototype, "standalone", { configurable: true, get: () => true });   /* opened from the Home Screen */
  const REF = "sb-umurkxqswcjmubeucrzw-auth-token", email = "coach@example.com", uid = "00000000-0000-4000-8000-00000000c0ac", b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_"), now = Math.floor(Date.now() / 1000);
  const user = { id: uid, aud: "authenticated", role: "authenticated", email, email_confirmed_at: "2026-11-01T10:00:00Z", app_metadata: { provider: "email" }, user_metadata: {}, identities: [], created_at: "2026-11-01T10:00:00Z" };
  const session = { access_token: b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: uid, email, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now }) + ".c3RhbmQtaW4", token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: "made-up-refresh", user };
  const get = (k) => JSON.parse(localStorage.getItem(k) || "null"), put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put(REF, session);
  const answer = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }), real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = String((input && input.url) || input); if (!/\\.supabase\\.co\\//.test(url)) return real(input, init);
    const u = new URL(url), p = u.pathname, method = (init && init.method) || "GET"; await new Promise((r) => setTimeout(r, 30));
    if (p.startsWith("/auth/v1/token")) return answer(200, session); if (p.startsWith("/auth/v1/user")) return answer(200, user); if (p.startsWith("/auth/v1/")) return answer(204);
    if (p.startsWith("/storage/v1/object/sign/")) { const path = p.replace("/storage/v1", ""); return answer(200, { signedURL: path + "?token=made-up" }); }
    if (p === "/rest/v1/trainers") return answer(200, [{ email }]);
    const table = p.replace("/rest/v1/", ""), rows = get("__" + table); if (!rows) return p.startsWith("/rest/v1/rpc/") ? answer(404, { code: "PGRST202", message: "Could not find the function" }) : answer(200, []);
    const id = (u.searchParams.get("id") || "").replace(/^eq\\./, ""), hit = rows.filter((r) => !id || r.id === id);
    if (method === "PATCH") { const b = JSON.parse(init.body); for (const r of hit) { if (b.data) r.data = b.data; r.updated_at = new Date().toISOString(); } put("__" + table, rows); return answer(200, hit.map((r) => ({ updated_at: r.updated_at, data: r.data }))); }
    return answer(200, hit);
  };
})();`;
if (PART === "closed") await runScene(async (p) => {
  const t = tools(p), { ev, at } = t, swipe = swiper(p, t), out = {}; await p.evalJs(HELPERS);
  const until = async (js, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await p.evalJs(js)) return true; } catch (_) {} await sleep(60); } return false; };
  const start = async () => { await p.evalJs(`window.__old = 1; true`); await p.send("Page.reload"); await sleep(150); await until(`!window.__old && document.readyState === "complete"`, 20000); await p.evalJs(`(async () => { const m = await import("/app/main.js?v=${p.release}"); window.__i = m.internals(); return true; })()`); await p.evalJs(PAGE_HELPERS); await p.evalJs(HELPERS); };
  const settled = () => until(`(() => { const g = window.__i.get(); return g.syncedOnce && !g.syncing; })()`);
  // closed, then started by the tap (alerts-probe.mjs says why the page about to go looks for no tap any more)
  const closed = async (open) => { await ev(`fns.pushHooks.open = () => Promise.resolve(null); await (await caches.open("fiala-meta")).match("/push-open"); localStorage.setItem("fiala.push.saved", JSON.stringify({ ep: "https://web.push.apple.com/x", who: "coach@example.com", saved: true })); await (await caches.open("fiala-meta")).put("/push-open", new Response(JSON.stringify({ open: __open(${JSON.stringify(open)}), at: Date.now() }))); return true;`); await start(); };
  await ev(`const row = (x) => ({ id: x.id, data: x, updated_at: "2026-12-01T10:00:00.000Z" }); localStorage.setItem("__ft_clients", JSON.stringify(__people().map(row))); localStorage.setItem("__ft_trainings", JSON.stringify(__works().map(row))); return true;`);
  await start(); await settled();
  for (const [n, o] of [["note", NOTE], ["video", VIDEO]]) { await ev(`fns.go({ name: "clients" }); return true;`); await sleep(400); await closed(o); await settled(); await until(`__at() === "post"`); await sleep(900); out[n] = [await at(), await swipe("closed-" + n + "-1"), await swipe("closed-" + n + "-2"), await swipe("closed-" + n + "-3")]; }
  return out;
}, { height: 812, lib: true, init: SERVER });
