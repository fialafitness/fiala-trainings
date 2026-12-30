// Run by time-swipe.test.js and time-preview.test.js, each scene in a process of its own: Time on a workout's swipe and Add Time in its preview's "…", in the real page in
// headless Chrome with made-up people only. time-swipe-probe.mjs <scene> <view>, the views: client (the client's app), coach (the coach's Coach
// view), cview (the coach's Client view); each scene prints one JSON line.
//   swipe: each kind of row there is swiped open by a finger: what stands behind it, how wide, how far apart
//   row: Time on the swipe: the wheel at the row, the row's line after it, the time changed, Remove Time; the full swipe; the rest of the row as it was
//   dots: the preview's "…" for each state a workout can be in
//   wheel: Add Time there: the wheel under the day line, the line as it turns, Change Time, Remove Time
//   ways: each way it closes there, the time kept, and from a list scrolled down
//   small: there on narrow phones, at the larger Text Sizes and with the phone on its side
//   twice: a double tap on Time on the swipe, on Add Time in the touch and hold's menu and in the preview's, and on the workout page's own time (the phone on its side too) and Copy workout's
//   swept: the wheel up at one row as a finger slides another (halfway, and the full swipe), and two fingers on a trackpad over it; and as a sync finishes, skips or deletes its workout
//   told: a client's change of a time on either road: what the coach is told of it
//   under: what a sync brings while the wheel is up: a redraw, a finish, a skip, another day, a delete; and while the menu is
//   alert: a phone alert (v406) tapped while the wheel is up, in the preview and at the row
//   mac: a mouse and a keyboard, in a computer's window
//   fit: the swipe on narrow phones and at the larger Text Sizes
import { runScene } from "./chrome-page.js";
const [scene, V = "client"] = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), client = V === "client";

// one made-up client's workouts, every state a row can be in
const WORK = `const EX = [["w", "W", "Band pull-apart", 2], ["a", "1", "Barbell bench press", 4], ["b", "2", "Seated Cable Row", 3], ["c", "3", "Dumbbell shoulder press", 4], ["d", "4", "Lat Pulldown", 3], ["e", "5", "Cable triceps pushdown", 3], ["f", "6", "Plank", 3], ["g", "7", "Goblet Squat", 3], ["h", "8", "Leg Press", 3], ["k", "9", "Calf raise", 3], ["l", "10", "Dead Bug", 3]];
  const rows = (done = {}, at = new Date().toISOString()) => EX.map(([id, label, name, sets]) => { const n = done[id] || 0; return { id, label, name, sets, reps: "8", rest: "60 sec", tempo: "", note: "", alts: [], weights: Array(n).fill("60"), repsDone: Array(n).fill("8"), setsDone: n, done: n >= sets, ...(n ? { loggedAt: at } : {}) }; });
  const some = { w: 2, a: 4, b: 3 }, all = { w: 2, a: 4, b: 3, c: 4, d: 3, e: 3, f: 3, g: 3, h: 3, k: 3, l: 3 };
  const put = (id, title, n, rs = rows(), x = {}) => maps.trainings.set(id, { id, clientId: "c1", title, date: day(n), createdAt: "2026-11-02T10:00:00.000Z", completedAt: null, skippedAt: null, rows: rs, ...x });`;
const kit = (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, eve = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(18, 0, 0, 0); return d.toISOString(); }, li = (id) => [...document.querySelectorAll('#vClient li.w[data-tid="' + id + '"]')].find((x) => x.getClientRects().length) || null, words = (e) => (e ? e.innerText.replace(/\\s+/g, " ").trim() : ""); ${WORK} ${s} })()`);
  const seed = async (work, more = "") => { await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); fns.closePreview(); await __cardHome(); __seed({ client: ${client}, view: "client", c: { name: "Alex Moreno", email: "alex@example.com" } }); localStorage.setItem("fiala.openAs", JSON.stringify("${V === "cview" ? "client" : "coach"}")); maps.trainings.clear(); ${work} ${more}
    i.set({ renderedTraining: null }); fns.render(); await __wait(300); if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0); await __wait(60); return true;`); };
  const spot = (sel) => ev(`const el = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length); if (!el) return null; const r0 = el.getBoundingClientRect(); if (!el.closest(".sheet-bg, .pop") && (r0.top < 100 || r0.bottom > innerHeight - 110)) { el.scrollIntoView({ block: "center" }); await __wait(120); } const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const finger = (type, pt) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pt ? [{ x: pt.x, y: pt.y, id: 1 }] : [] });
  const tapAt = (pt) => Promise.all([finger("touchStart", pt), finger("touchEnd")]);   // (down and up sent together: on a busy Mac a pause between them grows into a touch and hold)
  const tap = async (sel) => { const pt = await spot(sel); if (!pt) return false; await tapAt(pt); return true; };
  const twice = async (sel, gap) => { const pt = await spot(sel); if (!pt) return false; await ev(`window.__taps = []; if (!window.__tapsOn) { window.__tapsOn = true; for (const k of ["pointerdown", "click"]) document.addEventListener(k, (e) => window.__taps.push([k, e.timeStamp]), true); } return true;`); await tapAt(pt); await sleep(gap); await tapAt(pt); return true; };
  // a double tap's scene, played again (six times at most) while the Mac was too busy to bring the second tap in time: `apart`, by the taps' own times, from the first tap's click to the second tap
  const inTime = async (gap, play) => { let cut = 0, o = null; for (let n = 0; n < 6; n++) { await play(Math.max(0, gap - cut)); o = await look(); o.apart = await ev(`const T = window.__taps || [], c = T.find((x) => x[0] === "click"), d = T.filter((x) => x[0] === "pointerdown"); return c && d.length > 1 ? Math.round(d[1][1] - c[1]) : null;`); if (o.apart !== null && o.apart < 345) break; cut = Math.min(gap, cut + (o.apart === null ? 0 : Math.max(20, o.apart - gap))); } return o; };
  const still = (sel) => ev(`for (let n = 0, was = "", same = 0; n < 160 && same < 6; n++) { await __wait(40); const el = document.querySelector(${JSON.stringify(sel)}), now = el ? getComputedStyle(el).transform : "gone"; same = now === was ? same + 1 : 0; was = now; } return true;`);   // until the row has stood still for a quarter of a second: on a busy Mac it is still settling after any fixed wait, and a tap or a click then only settles it
  // a finger draws a row to the left, `by` points from its right end, rests and lifts
  const swipe = async (id, by = 200) => { const at = await ev(`const x = li("${id}"); if (!x) return null; const r0 = x.getBoundingClientRect(); if (r0.top < 100 || r0.bottom > innerHeight - 110) { x.scrollIntoView({ block: "center" }); await __wait(120); } const r = x.getBoundingClientRect(); return { x: r.right - 14, y: r.top + r.height / 2 };`);
    if (!at) return false; await finger("touchStart", at); for (let k = 1; k <= 10; k++) { await finger("touchMove", { x: at.x - by * k / 10, y: at.y }); await sleep(10); } await sleep(130); await finger("touchEnd"); await sleep(360); await still(`#vClient li.w[data-tid="${id}"] > button`); return true; };
  const mouse = (type, pt, n = 1) => p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: n });
  const click = async (sel, n = 1) => { const pt = typeof sel === "string" ? await spot(sel) : sel; if (!pt) return false; await mouse("mousePressed", pt, n); await mouse("mouseReleased", pt, n); return true; };
  const key = async (k, n) => { const o = { key: k, code: k, windowsVirtualKeyCode: n, nativeVirtualKeyCode: n }; await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...o, ...(k === "Enter" ? { text: "\r" } : {}) }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...o }); };
  // what is up, where the wheel hangs from, the time kept, what the row and the preview say
  const look = (id = "x") => ev(`const bg = $("whenBg"), pop = $("whenPop"), r = pop.getBoundingClientRect(), t = maps.trainings.get("${id}"), x = li("${id}"), up = !$("pvSheet").hidden, d = $("pvDay").getBoundingClientRect(), dp = document.getElementById("datePick"), a = x && x.querySelector(".sa-time .sa-lbl");
    return { up: bg.hidden ? "" : pop.classList.contains("tpick") ? "wheel" : pop.classList.contains("menu") ? "menu" : "other", at: bg.hidden ? null : { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom }, time: t ? t.time || "" : null, line: x ? words(x.querySelector(".sec")) : null, open: !!x && x.classList.contains("swiped"), word: a ? a.textContent : "", row: x ? { t: x.getBoundingClientRect().top, b: x.getBoundingClientRect().bottom } : null,
      preview: up ? words($("pvTitle")) : "", day: up ? words($("pvDay")) : "", dayBox: up ? { x: d.left, y: d.top, w: d.width, h: d.height } : null, days: !!dp && dp.getClientRects().length > 0, view: i.get().view.name, cw: innerWidth, ch: innerHeight };`);
  const hour = () => ev(`return String(Math.min(23, new Date().getHours() + 1)).padStart(2, "0") + ":00";`);   // Add Time's first time: the next whole hour
  const said = (v) => ev(`return fns.fmtTime("${v}");`);
  const settled = async () => { await sleep(380); await ev("await __cardHome(); return true;"); await sleep(60); };   // (0.35 s: the preview takes no press before it)
  const prev = async (id = "x") => { await ev(`fns.openPreview("${id}"); return true;`); await settled(); };
  const items = () => ev(`return [...$("whenPop").querySelectorAll(".wopt")].map((b) => words(b));`);
  const pick = async (re, how = tap) => { const n = await ev(`const list = [...$("whenPop").querySelectorAll(".wopt")], k = list.findIndex((b) => new RegExp(${JSON.stringify(re)}).test(words(b))); document.querySelectorAll("[data-pick]").forEach((e) => e.removeAttribute("data-pick")); if (k >= 0) list[k].dataset.pick = "1"; return k;`); return n < 0 ? false : how("[data-pick]"); };
  const dots = async () => { await tap("#pvMore"); await sleep(420); };   // (0.35 s: a menu that has to stand over its own button, the coach's six rows on a phone on its side, takes no pick before it: v313)
  const beside = async () => tapAt(await ev(`const r = $("whenPop").getBoundingClientRect(), up = !$("pvSheet").hidden, b = up ? $("pvBox").getBoundingClientRect() : { top: 120, bottom: innerHeight - 100 }; return { x: innerWidth / 2, y: r.bottom + 60 < b.bottom - 20 ? r.bottom + 40 : Math.max(b.top + 10, r.top - 40) };`));   // a tap beside the wheel, on the page or the preview
  const turn = async (col, n) => { const pt = await ev(`const c = $("whenPop").querySelectorAll(".hd-wheel [role=listbox], .hd-wheel .wh-col, .hd-wheel > div:not(.band)")[${col}]; const r = $("whenPop").querySelector(".hd-wheel").getBoundingClientRect(), w = r.width - 56; return { x: r.left + 28 + w * [0.18, 0.5, 0.82][${col}], y: r.top + r.height / 2 };`); await finger("touchStart", pt); const go = 36 * n; for (let k = 1; k <= 9; k++) { await finger("touchMove", { x: pt.x, y: pt.y - go * k / 9 }); await sleep(12); } await sleep(120); await finger("touchEnd"); };
  const hourTo = async (want) => { for (let n = 0; n < 6; n++) { const h = await ev(`return Number((maps.trainings.get("x").time || "").split(":")[0]);`); if (h === want) return true; await turn(0, want - h); await sleep(900); } return false; };   // the hours turned until they say so (within one half of the day): on a busy Mac the finger's let-go can carry a step too far
  return { ev, seed, spot, finger, tapAt, tap, twice, inTime, swipe, click, key, look, hour, said, settled, prev, items, pick, dots, beside, turn, hourTo, still };
};
const opts = { width: 402, height: 812, scale: 1, dark: true };

// the actions behind the open row: [class, word, its capsule's left, width and colour, the word's own left and width], and how far the row stands open
const BEHIND = `const x = li("x"), L = x.getBoundingClientRect(), acts = [...x.querySelectorAll(".swipe-act")], open = -new DOMMatrixReadOnly(getComputedStyle(x.firstElementChild).transform).m41, n1 = (v) => Math.round(v * 100) / 100;
  return { list: x.parentElement.id, swiped: x.classList.contains("swiped"), open: n1(open), row: n1(L.width), acts: acts.map((a) => { const c = a.firstElementChild.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(a.lastElementChild); const w = g.getBoundingClientRect(); return { cls: a.className.replace("swipe-act ", ""), word: a.lastElementChild.textContent, x: n1(c.left - L.left), w: n1(c.width), h: n1(c.height), wx: n1(w.left - L.left), ww: n1(w.width), wb: n1(w.bottom - L.top), lines: Math.round(w.height / parseFloat(getComputedStyle(a.lastElementChild).lineHeight)), color: getComputedStyle(a.firstElementChild).backgroundColor, seen: +getComputedStyle(a).opacity }; }), high: n1(L.height) };`;
const KINDS = [
  ["today", `put("x", "Upper body", 0);`], ["today timed", `put("x", "Upper body", 0, rows(), { time: "17:30" });`],
  ["next", `put("x", "Upper body", 2);`], ["next timed", `put("x", "Upper body", 2, rows(), { time: "09:15" });`],
  ["going", `put("x", "Upper body", 0, rows(some));`], ["going timed", `put("x", "Upper body", 0, rows(some), { time: "17:30" });`],
  ["ahead", `put("x", "Upper body", 3, rows(some));`],
  ["missed", `put("x", "Upper body", -2);`], ["missed timed", `put("x", "Upper body", -2, rows(), { time: "17:30" });`],
  ["missed, a set in it", `put("x", "Upper body", -3, rows({ a: 1 }, eve(-3)));`],
  ["unfinished", `put("x", "Upper body", -1, rows(some, eve(-1)), { time: "17:30" });`],
  ["empty", `put("x", "Upper body", 0, []);`], ["nothing in it", `put("x", "", 0, []);`],
];
if (scene === "swipe") await runScene(async (p) => {
  const { ev, seed, swipe } = kit(p), out = {};
  for (const [name, work] of KINDS) { await seed(work); await swipe("x"); out[name] = await ev(BEHIND); }
  return out;
}, opts);

if (scene === "row") await runScene(async (p) => {
  const { ev, seed, swipe, tap, tapAt, look, hour, said, beside } = kit(p), out = {};
  for (const [name, work] of [["today", `put("x", "Upper body", 0);`], ["next", `put("x", "Upper body", 2);`], ["going", `put("x", "Upper body", 0, rows(some));`]]) {
    await seed(`${work} put("n", "Lower body", 4);`); const o = out[name] = { was: await look() }; await swipe("x"); o.open = await look(); o.hour = [await hour()];
    await tap('#vClient li.w[data-tid="x"] .sa-time'); await sleep(620); o.hour.push(await hour()); o.wheel = await look(); o.said = await said(o.wheel.time || "");
    await beside(); await sleep(450); o.closed = await look();
    await swipe("x"); o.again = await look(); o.behind = await ev(BEHIND); await tap('#vClient li.w[data-tid="x"] .sa-time'); await sleep(620); o.change = await look();
    await tap("#whenPop .tp-del"); await sleep(500); o.removed = await look(); await swipe("x"); o.last = await look();
  }
  // the full swipe is Reschedule's, whatever stands beside it, from a row with a time too; a Missed and an Unfinished one's too
  for (const [name, work] of [["today", `put("x", "Upper body", 0);`], ["timed", `put("x", "Upper body", 0, rows(), { time: "17:30" });`], ["missed", `put("x", "Upper body", -2);`], ["unfinished", `put("x", "Upper body", -1, rows(some, eve(-1)));`]]) { await seed(work); await swipe("x", 352); await ev("await __cardHome(); return true;"); const w = await look(); out["full " + name] = { days: w.days, up: w.up, time: w.time }; await ev(`fns.closeDatePicker(); return true;`); }
  // the other two of the swipe, as they were
  await seed(`put("x", "Upper body", 0);`); await swipe("x"); await tap('#vClient li.w[data-tid="x"] .sa-skip'); await sleep(500); out.skip = await ev(`return { asks: !$("skipSheet").hidden, skipped: !!maps.trainings.get("x").skippedAt };`); await ev(`fns.closeSkip(); await __cardHome(); return true;`);
  await seed(`put("x", "Upper body", 0);`); await swipe("x"); await tap('#vClient li.w[data-tid="x"] .sa-resched'); await sleep(700); out.resched = (await look()).days; await ev(`fns.closeDatePicker(); await __cardHome(); return true;`);
  // the tap on the row itself still opens its preview, and its touch and hold is what it was
  await seed(`put("x", "Upper body", 0);`); await tap('#vClient li.w[data-tid="x"] > button'); await sleep(700); out.tap = (await look()).preview; out.hold = await ev(`return fns.rowMenu("x", li("x")).map((m) => m.label);`);
  return out;
}, opts);

const STATES = [...KINDS, ["finished", `put("x", "Upper body", 0, rows(all), { completedAt: new Date().toISOString(), time: "17:30" });`], ["skipped", `put("x", "Upper body", 0, rows(), { skippedAt: new Date().toISOString(), skipReason: "Sick", time: "17:30" });`]];
if (scene === "dots") await runScene(async (p) => {
  const { seed, prev, dots, items, look } = kit(p), out = {};
  for (const [name, work] of STATES) { await seed(work); await prev(); await dots(); const w = await look(); out[name] = { items: w.up === "menu" ? await items() : [], day: w.day }; }
  return out;
}, opts);

if (scene === "wheel") await runScene(async (p) => {
  const { seed, prev, dots, pick, look, hour, said, beside, turn, tap, items } = kit(p), out = {};
  const near = `put("p", "Lower body", -1, rows(all, eve(-1)), { completedAt: eve(-1) }); put("n", "Full body", 2);`;
  for (const [name, work] of [["today", `put("x", "Upper body", 0);`], ["next", `put("x", "Upper body", 3);`], ["going", `put("x", "Upper body", 0, rows(some));`]]) {
    await seed(work + near); await prev(); const o = out[name] = { was: await look() }; await dots(); o.menu = await items(); o.hour = [await hour()]; await pick("^Add Time$"); await sleep(620); o.hour.push(await hour()); o.wheel = await look(); o.said = await said(o.wheel.time || "");
    await turn(1, 3); const seen = []; for (let k = 0; k < 14; k++) { const w = await look(); seen.push([w.dayBox.x, w.dayBox.y, w.dayBox.w, w.dayBox.h].map(Math.round).join()); await sleep(60); } o.still = [...new Set(seen)]; o.turned = await look(); o.turnedSaid = await said(o.turned.time || "");
    await beside(); await sleep(420); o.closed = await look(); await dots(); o.menu2 = await items(); await pick("^Change Time$"); await sleep(620); o.change = await look(); await tap("#whenPop .tp-del"); await sleep(420); o.removed = await look(); await dots(); o.menu3 = await items();
  }
  return out;
}, opts);

if (scene === "told") await runScene(async (p) => {
  const { ev, seed, swipe, tap, prev, dots, pick, turn, hourTo, beside } = kit(p), out = {};
  for (const [road, open] of [["swipe", async () => { await swipe("x"); await tap('#vClient li.w[data-tid="x"] .sa-time'); }], ["preview", async () => { await prev(); await dots(); await pick("^(Add|Change) Time$"); }]]) for (const [name, x] of [["changed", `, rows(), { time: "17:30" }`], ["first", ""]]) {
    await seed(`put("x", "Upper body", 0${x}); put("n", "Lower body", 2);`); await ev("for (const k of ['newTimes', 'pendingMoved', 'pendingTime', 'dirty']) maps[k].clear(); return true;"); await open(); await sleep(620); if (x) await hourTo(18); else { await turn(0, 1); await sleep(900); } await beside(); await sleep(420);
    out[road + ", " + name] = await ev(`const k = maps.pendingMoved.get("x"); return { time: maps.trainings.get("x").time, saves: maps.dirty.has("x") || maps.pendingTime.has("x"), told: k ? [k.time, k.to.time] : null };`); }
  return out;
}, opts);

if (scene === "ways") await runScene(async (p) => {
  const { ev, seed, prev, dots, pick, look, tap, finger } = kit(p), out = {}, near = `put("p", "Lower body", -1, rows(all, eve(-1)), { completedAt: eve(-1) }); put("n", "Full body", 2);`;
  const up = async (work = `put("x", "Upper body", 0);`) => { await seed(work + near); await prev(); await dots(); await pick("^Add Time$"); await sleep(560); return look(); };
  await up(); await tap("#pvX"); await sleep(450); out.cross = await look(); await tap("#pvX"); await sleep(700); out.cross2 = await look();
  await up(); await tap("#pvNext"); await sleep(450); out.arrow = await look(); await tap("#pvNext"); await sleep(900); out.arrow2 = await look();
  await up(); { const at = { x: 330, y: 640 }; await finger("touchStart", at); for (let k = 1; k <= 12; k++) { await finger("touchMove", { x: at.x - 20 * k, y: at.y }); await sleep(12); } out.sliding = await look(); await finger("touchEnd"); await sleep(1000); out.slid = await look(); }
  await up(); { const at = { x: 372, y: 300 }; await finger("touchStart", at); for (let k = 1; k <= 12; k++) { await finger("touchMove", { x: at.x, y: at.y + 6 * k }); await sleep(12); } out.pulling = await look(); for (let k = 1; k <= 17; k++) { await finger("touchMove", { x: at.x, y: at.y + 72 + 24 * k }); await sleep(12); } await finger("touchEnd"); await sleep(1100); out.pulled = await look(); }   // (from beside the wheel, 480 points down: a card this high closes past 392, wheel or no wheel; a busy Mac hands the page the first moves in one, and the pull counts from there)
  await up(); await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); return true;`); await sleep(300); out.escape = await look();
  // the list scrolled down: its top comes back first, the wheel under the line
  for (const by of [90, 9999]) { await seed(`put("x", "Upper body", 0);` + near); await prev(); await ev(`$("pvScroll").scrollTop = ${by}; await __wait(200); return true;`); const y = await ev(`return $("pvScroll").scrollTop;`); await dots(); await pick("^Add Time$"); await sleep(800); out["scrolled " + by] = { from: y, to: await ev(`return $("pvScroll").scrollTop;`), ...(await look()) }; }
  return out;
}, opts);

if (scene === "twice") await runScene(async (p) => {
  const { ev, seed, swipe, tapAt, twice, inTime, look, prev, dots, pick, finger, spot, beside } = kit(p), out = {}, two = () => seed(`put("x", "Upper body", 0); put("n", "Lower body", 2);`);
  for (const gap of [60, 150, 280]) out[gap] = {
    swipe: await inTime(gap, async (g) => { await two(); await swipe("x"); await twice('#vClient li.w[data-tid="x"] .sa-time', g); await sleep(750); }),
    hold: await inTime(gap, async (g) => { await two(); const pt = await spot('#vClient li.w[data-tid="x"] > button'); await finger("touchStart", pt); await sleep(750); await finger("touchEnd"); await sleep(450); await pick("^Add Time$", (s) => twice(s, g)); await sleep(750); }),
    preview: await inTime(gap, async (g) => { await two(); await prev(); await dots(); await pick("^Add Time$", (s) => twice(s, g)); await sleep(750); }),
  };
  await beside(); await sleep(400); out.after = await look();   // (later than 0.35 s a tap beside it closes it, as ever)
  // the page busy for half a second just as the wheel has come: the second tap, made in time, is heard late
  out.busy = await inTime(200, async (g) => { await two(); await swipe("x"); await ev(`const bg = $("whenBg"), mo = new MutationObserver(() => { if (bg.hidden) return; mo.disconnect(); setTimeout(() => { const t = performance.now(); while (performance.now() - t < 500); }, 40); }); mo.observe(bg, { attributes: true, attributeFilter: ["hidden"] }); window.__heard = null; document.addEventListener("pointerdown", (e) => { if (!bg.hidden && window.__heard === null) window.__heard = Math.round(performance.now() - e.timeStamp); }, true); return true;`); await twice('#vClient li.w[data-tid="x"] .sa-time', g); await sleep(900); });
  out.busy.late = await ev("return window.__heard;"); await beside(); await sleep(400); out.busyAfter = await look();
  // the two times that are buttons of their own (the workout page's, Copy workout's), the phone upright: the second tap comes down on the button again, beside the wheel
  out.page = await inTime(150, async (g) => { await seed(`put("x", "Upper body", 0, rows(), { time: "17:30" });`); await ev(`i.set({ view: { name: "training", id: "x" }, renderedTraining: null }); fns.render(); await __wait(250); return true;`); await twice("#tTime", g); await sleep(750); });
  out.copy = await inTime(150, async (g) => { await two(); await ev(`fns.openDatePicker({ clientId: "c1", title: "Copy to Alex", ok: () => true, multi: { verb: "Copy", hint: "Select Days to Copy To", time: "" }, onPick: () => {} }); await __cardHome(); await __wait(420); return true;`); await twice("#dpTimeBtn", g); await sleep(750); });
  out.copy.at = null; out.copy.word = await ev(`return $("dpTimeBtn").textContent;`); await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(250); if (fns.datePicker()) fns.closeDatePicker(); await __wait(300); await __cardHome(); return true;`);
  // the swipe's Time on the smallest phone, its row in the middle of the screen, where the wheel has room neither under it nor over it and lies on the button: a double tap there, then a tap on that very spot
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 1, mobile: true }); { let pt = null; const btn = '#vClient li.w[data-tid="x"] .sa-time';
    out.small = { twice: await inTime(150, async (g) => { await seed(`put("x", "Upper body", 0, rows(), { time: "17:30" }); for (let n = 1; n < 7; n++) put("n" + n, "Lower body", n);`); await ev(`await __wait(200); window.scrollTo(0, Math.round(scrollY + li("x").getBoundingClientRect().top - 262)); await __wait(200); return true;`); await swipe("x"); pt = await spot(btn); await twice(btn, g); await sleep(750); }) };
    const o = out.small, at = o.twice.at; o.row = await ev(`return Math.round(li("x").getBoundingClientRect().top);`); o.over = !!at && pt.y > at.y && pt.y < at.b && pt.x > at.x && pt.x < at.x + at.w; await tapAt(pt); await sleep(900); o.then = await look(); await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return true;`); await sleep(200); }
  // the workout finished on another device as the row stands open, that redraw still held back: no wheel comes, and the second tap lands on nothing (the row has closed under it: it opened that workout)
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812, deviceScaleFactor: 1, mobile: true });
  out.gone = await inTime(150, async (g) => { await two(); await swipe("x"); await ev(`maps.trainings.get("x").completedAt = new Date().toISOString(); return true;`); await twice('#vClient li.w[data-tid="x"] .sa-time', g); await sleep(750); });
  // the workout page's own time with the phone on its side, where the wheel lies over it: a double tap there, then a tap on that very spot
  for (const [width, height] of [[667, 375], [812, 375]]) { await p.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true }); let pt = null;
    const o = out["side " + width] = { twice: await inTime(150, async (g) => { await seed(`put("x", "Upper body", 0, rows(), { time: "17:30" });`); await ev(`i.set({ view: { name: "training", id: "x" }, renderedTraining: null }); fns.render(); await __wait(250); return true;`); pt = await spot("#tTime"); await twice("#tTime", g); await sleep(750); }) };
    o.over = pt.y > o.twice.at.y && pt.y < o.twice.at.b && pt.x > o.twice.at.x && pt.x < o.twice.at.x + o.twice.at.w; await tapAt(pt); await sleep(900); o.then = await look(); await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return true;`); await sleep(200); }
  return out;
}, opts);

if (scene === "swept") await runScene(async (p) => {
  const { ev, seed, swipe, tap, tapAt, look } = kit(p), out = {}, both = `put("x", "Upper body", 0); put("y", "Full body", 2);`, up = async () => { await seed(both); await swipe("x"); await tap('#vClient li.w[data-tid="x"] .sa-time'); await sleep(620); return look(); };
  out.up = await up(); await swipe("y"); out.half = await look(); out.other = await look("y"); await tap('#vClient li.w[data-tid="y"] .sa-time'); await sleep(620); out.its = await look("y");   // the next row's Time works at once
  await up(); await swipe("y", 352); await ev("await __cardHome(); return true;"); out.full = await look(); await tap("#dpCancel"); await sleep(700); out.shut = await look();   // the days alone, and their first tap is theirs
  await up(); { const pt = await ev(`const r = li("y").getBoundingClientRect(); return { x: r.right - 14, y: r.top + r.height / 2 };`); for (let k = 0; k < 12; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt.x, y: pt.y, deltaX: 200 / 12, deltaY: 0 }); await sleep(14); } await sleep(900); } out.pad = await look(); out.padOther = await look("y");
  // what another device sends with the wheel up at the row, then a tap on the next row, on its end beside the wheel
  const brings = async (name, change) => { const o = out[name] = { up: await up() }; await ev(`const t = maps.trainings.get("x"); ${change} fns.render(); await __wait(200); return true;`); o.after = await look(); await tapAt(await ev(`const r = li("y").getBoundingClientRect(); return { x: r.right - 24, y: r.top + r.height / 2 };`)); await sleep(700); o.tap = await look(); };
  await brings("redraw", ""); await brings("another workout", `put("z", "Core", 5);`); await brings("finished", `t.rows = rows(all); t.completedAt = new Date().toISOString();`); await brings("skipped", `t.skippedAt = new Date().toISOString(); t.skipReason = "Sick";`); await brings("deleted", `maps.trainings.delete("x");`);
  return out;
}, opts);

if (scene === "under") await runScene(async (p) => {
  const { ev, seed, prev, dots, pick, look, beside, hour, items } = kit(p), out = {};
  const up = async (work = `put("x", "Upper body", 0);`) => { await seed(work + `put("n", "Lower body", 2);`); await prev(); await dots(); await pick("^(Add|Change) Time$"); await sleep(560); return look(); };
  const brings = async (name, change, work) => { const o = out[name] = { up: await up(work) }; await ev(`const t = maps.trainings.get("x"); ${change} fns.render(); await __wait(200); return true;`); o.after = await look(); await sleep(250); o.then = await look(); await beside(); await sleep(450); o.end = await look(); };
  await brings("redraw", "");
  await brings("another workout", `put("z", "Core", 5);`);
  await brings("renamed", `t.title = "Upper body, heavy";`);
  await brings("finished", `t.rows = rows(all); t.completedAt = new Date().toISOString();`);
  await brings("skipped", `t.skippedAt = new Date().toISOString(); t.skipReason = "Sick";`);
  await brings("a longer name", `t.title = "Upper body, shoulders, back and a very long finisher on the rower";`);
  await brings("moved", `t.date = day(4);`);
  await brings("missed", `t.date = day(-2);`);
  await brings("deleted", `maps.trainings.delete("x");`);
  // the "…" menu itself up as a sync brings what changes its rows, and what does not
  const menu = async (name, change, work = `put("x", "Upper body", 0);`) => { await seed(work + `put("n", "Lower body", 2);`); await prev(); await dots(); const was = await items(); await ev(`const t = maps.trainings.get("x"); ${change} fns.render(); await __wait(200); return true;`); out["menu, " + name] = { was, up: (await look()).up }; };
  await menu("redraw", ""); await menu("a time set elsewhere", `t.time = "17:30";`); await menu("a set logged elsewhere", `t.rows = rows({ w: 1 });`);
  return out;
}, opts);

if (scene === "alert") await runScene(async (p) => {
  const { ev, seed, prev, dots, pick, look, swipe, tap, items, settled, beside } = kit(p), out = {}, WORKS = `put("x", "Upper body", 0); put("n", "Lower body", 1, rows(), { time: "09:15" }); put("f", "Full body", -1, rows(all, eve(-1)), { completedAt: eve(-1) });`;
  const up = async (where) => { await seed(WORKS); if (where === "preview") { await prev(); await dots(); await pick("^Add Time$"); } else { await swipe("x"); await tap('#vClient li.w[data-tid="x"] .sa-time'); } await sleep(620); return look(); };
  const alert = async (open) => { await ev(`window.__alertAt = Math.max(Date.now(), (window.__alertAt || 0) + 1); fns.alertIn({ open: ${JSON.stringify({ c: "c1", ...open })}, at: window.__alertAt }); return true;`); await sleep(350); await settled(); };
  for (const where of ["preview", "row"]) for (const open of client ? [{ k: "soon", t: "n" }, { k: "new", t: "n" }, { k: "soon", t: "x" }] : [{ k: "done", t: "f" }, { k: "move", t: "n" }]) {
    const o = out[where + ", " + open.k + " " + open.t] = { up: await up(where) }; await alert(open); o.after = await look(); o.over = await look(open.t); o.lit = await ev(`const r = document.querySelector("#vClient li.flash"); return r && r.getClientRects().length ? r.dataset.tid : "";`); o.page = await ev(`return i.get().view.id;`);
    if (open.k === "soon" && open.t === "n") { await dots(); o.menu = await items(); await pick("^Change Time$"); await sleep(620); o.wheel = await look("n"); await beside(); await sleep(450); o.end = await look("n"); }   // and that preview's own "…" and wheel work
  }
  return out;
}, opts);

if (scene === "mac") await runScene(async (p) => {
  const { ev, seed, prev, look, click, key, hour, items, pick, spot, still } = kit(p), out = {}, place = () => ev(`const a = document.activeElement; return a ? a.id || (a.closest("#whenPop") ? "in the " + ($("whenPop").classList.contains("tpick") ? "wheel" : "menu") : a.closest("li[data-tid]") ? "row " + a.closest("li[data-tid]").dataset.tid : a.tagName) : "";`);
  const wheel = async (sel, dx) => { for (let n = 0; n < 8; n++) { const pt = await spot(sel); for (let k = 0; k < 12; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt.x, y: pt.y, deltaX: dx / 12, deltaY: 0 }); await sleep(14); }
    await sleep(500); await still(sel); if (await ev(`return new DOMMatrix(getComputedStyle(document.querySelector(${JSON.stringify(sel)})).transform).m41 < -100;`)) return; } };   // (a busy Mac hands the page the trackpad's steps up to a second apart, each a small slide of its own that closes again: once more until the row is open)
  await seed(`put("x", "Upper body", 0); put("n", "Lower body", 2);`); await wheel('#vClient li.w[data-tid="x"] > button', 200); out.behind = await ev(BEHIND); out.hour = await hour(); await click('#vClient li.w[data-tid="x"] .sa-time'); await sleep(620); out.swipe = await look();
  await key("Escape", 27); await sleep(300); out.swipeEscape = await look();
  // the wheel up at one row as another row's preview opens: a press let go 45 points to the right of where it began, and Return on that row
  out.over = {}; for (const how of ["press", "Return"]) { await seed(`put("x", "Upper body", 0); put("n", "Lower body", 2);`); await wheel('#vClient li.w[data-tid="x"] > button', 200); await click('#vClient li.w[data-tid="x"] .sa-time'); await sleep(620); const o = out.over[how] = { up: (await look()).up };
    if (how === "press") { const pt = await spot('#vClient li.w[data-tid="n"] > button'), at = (type, dx, buttons) => p.send("Input.dispatchMouseEvent", { type, x: pt.x + dx, y: pt.y, button: "left", buttons, clickCount: 1 }); await at("mousePressed", 0, 1); for (const dx of [15, 30, 45]) await at("mouseMoved", dx, 1); await at("mouseReleased", 45, 0); } else { await ev(`li("n").querySelector("button").focus({ preventScroll: true }); return true;`); await key("Enter", 13); }
    await sleep(380); await ev("await __cardHome(); return true;"); await sleep(60); o.open = await look("n"); await click("#pvMore"); await sleep(420); o.menu = await items(); o.picked = await pick("^Add Time$", click); await sleep(620); o.wheel = await look("n"); }
  // a right-click's menu up as a sync draws the rows anew, then its Add Time: at the row as it stands now
  { await seed(`put("x", "Upper body", 0); put("n", "Lower body", 2);`); const pt = await spot('#vClient li.w[data-tid="x"] > button'), o = out.right = {}; for (const [type, buttons] of [["mousePressed", 2], ["mouseReleased", 0]]) await p.send("Input.dispatchMouseEvent", { type, ...pt, button: "right", buttons, clickCount: 1 });
    await sleep(420); o.menu = await items(); o.anew = await ev(`const was = li("x"); fns.render(); await __wait(150); return li("x") !== was;`); o.picked = await pick("^Add Time$", click); await sleep(620); o.wheel = await look(); await key("Escape", 27); await sleep(300); }
  await seed(`put("x", "Upper body", 0); put("n", "Lower body", 2);`); await prev(); await click("#pvMore"); await sleep(300); out.menu = await items(); { const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => words(x) === "Add Time"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) { await click(pt); await click(pt, 2); } } await sleep(620); out.dbl = await look();   // a double click on the menu's row
  await seed(`put("x", "Upper body", 0); put("n", "Lower body", 2);`); await ev(`const b = li("x").querySelector("button"); b.focus(); return true;`); await key("Enter", 13); await sleep(700); await ev(`$("pvMore").focus(); return true;`); await key("Enter", 13); await sleep(300); out.keyMenu = await place(); await key("ArrowDown", 40); out.keyRow = await ev(`return words(document.activeElement);`); await key("Enter", 13); await sleep(500); out.keyWheel = await place(); const a = await look(); await key("ArrowDown", 40); await sleep(500); const b = await look(); out.keyTurn = [a.time, b.time, b.up]; await key("Escape", 27); await sleep(300); const c = await look(); out.keyEscape = [c.up, c.preview, c.time, await place()]; await key("Escape", 27); await sleep(600); const d = await look(); out.keyEscape2 = [d.up, d.preview, await place()];
  return out;
}, { width: 1180, height: 820, scale: 1, dark: false, mobile: false, touch: false });

if (scene === "fit") await runScene(async (p) => {
  const { ev, seed, swipe } = kit(p), out = {};
  for (const width of (process.argv[4] || "320,375,402").split(",").map(Number)) { await p.send("Emulation.setDeviceMetricsOverride", { width, height: 812, deviceScaleFactor: 1, mobile: true });
    for (const px of ["", "19", "22", "24"]) for (const [name, x] of [["", ""], ["timed", `, rows(), { time: "17:30" }`]]) { await ev(`document.documentElement.style.fontSize = "${px ? px + "px" : ""}"; return true;`); await seed(`put("x", "A", 0${x});`); await swipe("x", width - 100); out[[width, px || 16, name].join(" ").trim()] = await ev(BEHIND); } }
  return out;
}, opts);

if (scene === "small") await runScene(async (p) => {
  const { ev, seed, prev, dots, pick, look, turn, hourTo, beside, tap } = kit(p), out = {};
  for (const [width, height, px] of [[320, 568, ""], [320, 568, "24"], [375, 667, "22"], [402, 812, "24"], [812, 375, ""], [667, 375, "22"]]) { const name = width + " " + (px || 16), o = out[name] = {};
    await p.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true }); await ev(`document.documentElement.style.fontSize = "${px ? px + "px" : ""}"; return true;`);
    await seed(`put("x", "Upper body and conditioning", 0); put("n", "Full body", 2);`); await prev(); o.was = await look(); await dots(); o.menu = await look(); o.picked = await pick("^Add Time$"); await sleep(700); o.wheel = await look(); o.top = await ev(`const b = $("pvBox").getBoundingClientRect(), h = $("pvBar").getBoundingClientRect(); return { box: [b.top, b.bottom], bar: h.bottom, words: $("pvDay").textContent, scroll: $("pvScroll").scrollTop };`);
    await turn(1, 3); await sleep(700); o.turned = await look(); await turn(0, 2); await sleep(700); o.turned2 = await look(); await beside(); await sleep(420); o.closed = await look(); }
  // the Text Size at which the line has room for "5:30 PM" and none for "10:30 PM": looked for, since the day's own words change
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812, deviceScaleFactor: 1, mobile: true }); await seed(`put("x", "Upper body", 0, rows(), { time: "17:30" });`); await prev(); const e = out.edge = { px: await ev(`const t = maps.trainings.get("x"), n = (v) => { t.time = v; fns.render(); const d = $("pvDay"); return Math.round(d.getBoundingClientRect().height / parseFloat(getComputedStyle(d).lineHeight)); }; for (let s = 16; s <= 32; s += 0.25) { document.documentElement.style.fontSize = s + "px"; if (n("17:30") === 1 && n("22:30") === 2) { n("17:30"); return s; } } return 0;`) };
  await sleep(300); await dots(); await pick("^Change Time$"); await sleep(700); e.up = await look(); await ev("fns.render(); return true;"); await sleep(120); await hourTo(22); e.turned = await look(); await beside(); await sleep(420); e.closed = await look();
  // a screen just high enough for the whole workout with its day on one line: with that second line there is something to scroll, and a touch on the list is the list's (pvFit)
  const fits = () => ev(`const sc = $("pvScroll"); return [sc.classList.contains("pv-fits"), sc.scrollHeight - sc.clientHeight, words($("pvDay"))];`), more = await ev(`maps.trainings.get("x").time = "17:30"; fns.render(); await __wait(120); const sc = $("pvScroll"); return sc.scrollHeight - sc.clientHeight;`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812 + more + 8, deviceScaleFactor: 1, mobile: true }); await ev(`for (let n = 0; n < 60 && innerHeight !== ${812 + more + 8}; n++) await __wait(50); await __wait(300); return true;`); e.fits = [await fits()]; await dots(); await pick("^Change Time$"); await sleep(700); await hourTo(22); await beside(); await sleep(420); e.fits.push(await fits());
  return out;
}, opts);
