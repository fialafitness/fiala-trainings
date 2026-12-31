// v387 (his pick B of 19 Dec 2026, "Tap the days + Repeat", for Copy workout and a template's Use for client alike; redrawn as his redesign of
// 20 Dec 2026: a tap selects a date and a tap again takes it off, Repeat as Apple's Calendar's with End After): several days at once.
// The real page in headless Chrome (chrome-page.js), run by copy-days-v387.test.js in a process of its own; made-up people only; every tap a real
// touch at the button's middle (CDP), as a finger's. argv[2]:
//   copy       Copy workout from his workout page to Bob: no day yet (words in the button's place), dates selected and taken off, Repeat Every Week
//              with End After 4 times, a date a repeat falls on selected and taken off again, Escape with Repeat's menu up, then Copy N workouts:
//              the copies, the page stays, the note, Show, and Back twice (back to the workout copied, then its client's page: never round between).
//   one        Copy workout to one day: the copy opens, as before v387.
//   preview    Copy workout from the preview over Jane's own page, to Jane, on two days: the preview closes, the note, Show stays on her page.
//   history    Copy workout from a finished workout's preview opened from History: Show leaves History for her week; Back comes back to History.
//   templates  A template's Use for client from the Templates list (two days: two workouts, the note's Show) and from the template's own page
//              (one day: the note's Open, as before v387).
//   single     The pickers that still take one day (Reschedule, Move to): a tap picks it at once, no button, no Repeat.
//   r1-ways, r1-here, r1-draft, r1-foot   check round 1's fixes (see the test file).
//   look       The dates' colours (the purple circle, over today's black one too; a date a repeat falls on drawn as any other) and the foot's places, light and dark.
//   nd, r46    His redesign's Repeat choices and End After (see the test file).
import { runScene } from "./chrome-page.js";
const SCENE = process.argv[2] || "copy", DARK = process.argv[3] === "dark", nap = (ms) => new Promise((r) => setTimeout(r, ms));
const TODAY = /^today=/.test(process.argv[5] || "") ? process.argv[5].slice(6) : (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01"; })();
await runScene(async (p) => {
  // (v404: a card opened, or closed, slides for half a second: every wait long enough to be one for a card ends once it stands still)
  await p.evalJs(`(() => { const wait0 = window.__wait; window.__wait = async (ms) => { await wait0(ms); if (ms >= 300) await __cardHome(); }; return true; })()`);
  const sleep = async (ms) => { await nap(ms); if (ms >= 300) await p.evalJs("window.__cardHome ? __cardHome() : true"); };
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(120); };
  const mid = (sel) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (!pt) return false; await tapAt(pt); return true; };
  const dayOf = (n) => ev(`const dp = fns.datePicker(); return dp ? dp.month + "-" + String(${n}).padStart(2, "0") : null;`);
  const tapDay = async (key) => tap('#dpGrid .dp-track > .cal[data-month="' + key.slice(0, 7) + '"] button[data-day="' + key + '"]');
  const foot = () => ev(`const d = (id) => { const el = $(id); return !!el && !el.hidden && el.getClientRects().length > 0; };
    const dp = fns.datePicker(), m = dp && dp.multi;
    return { up: !$("datePick").hidden, multi: $("datePick").classList.contains("multi"), title: $("dpTitle").textContent, rep: d("dpRep") ? $("dpRepV").textContent : null, line: __vt($("dpLine")), done: d("dpDone") ? $("dpDone").textContent : null, hint: d("dpHint") ? __vt($("dpHint")) : null,
      ticks: [...document.querySelectorAll("#dpGrid button.tick")].map((b) => b.dataset.day), reps: (() => { const tk = [...document.querySelectorAll("#dpGrid button.tick")].map((b) => b.dataset.day); return fns.dpDays().filter((k) => !tk.includes(k)); })(), times: d("dpEndRow") ? $("dpEndV").textContent : null, drawn: [...document.querySelectorAll("#dpGrid button.rep")].length, pressed: [...document.querySelectorAll('#dpGrid button[aria-pressed="true"]')].map((b) => b.dataset.day).sort() };`);
  const menuRows = () => ev(`const pop = $("whenPop"); if (!pop || $("whenBg").hidden) return null; return [...pop.querySelectorAll(".wopt")].map((b) => (b.getAttribute("aria-current") === "true" ? "✓ " : "") + b.textContent.trim());`);
  const pickMenu = async (label) => { await sleep(400); const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(300); return !!pt; };
  const repeatTo = async (label) => { if (!(await tap("#dpRepBtn"))) return false; return pickMenu(label); };   // Repeat (his redesign of 20 Dec 2026): Never, Every Day, Every Week, Every 2 Weeks, Every Month
  const endTimes = async (n) => { for (let k = 0; k < 60; k++) { const v = await ev(`return parseInt($("dpEndV").textContent, 10) || 0;`); if (v === n) return true; const id = v < n ? "dpEndPlus" : "dpEndMinus"; await ev(`$(${JSON.stringify(id)}).click(); return true;`); await sleep(60); const w = await ev(`return parseInt($("dpEndV").textContent, 10) || 0;`); if (w === v) return false; } return false; };   // End After: - or + until n times (a click each, as a keyboard's); false where it stops short (the most the months drawn hold)
  const repeatWeeks = async (n) => { if (n <= 1) return repeatTo("Never"); if (!(await repeatTo("Every Week"))) return false; await sleep(200); return endTimes(n); };   // "Every Week, n times": the old "n weeks"
  const note = () => ev(`return $("addedNote").hidden ? null : { who: [...$("addedWho").childNodes].filter((x) => x.nodeType === 3 || x.getAttribute("aria-hidden") !== "true").map((x) => x.textContent).join(""), what: $("addedWhat").textContent, go: $("addedGo").textContent };`);   // who: the words VoiceOver reads (round 7: the first name in sight is aria-hidden)
  const where = () => ev(`const v = i.get().view; return { view: v.name, id: v.id || null, back: $("backLabel").textContent };`);
  const workoutsOf = (cid) => ev(`return [...maps.trainings.values()].filter((t) => t.clientId === ${JSON.stringify(cid)}).map((t) => ({ title: t.title, date: t.date, rows: (t.rows || []).length })).sort((a, b) => (a.date + a.title).localeCompare(b.date + b.title));`);
  const pickClient = async (cid) => { await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="${cid}"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600); return !!pt; };
  const page = () => ev(`const v = i.get().view; return { view: v.name, id: v.id || null, from: v.from || null, back: $("backLabel").textContent, tab: i.get().tab, page: ["vHistory", "vWorkouts", "vClient", "vClients", "vTraining"].find((id) => $(id) && !$(id).hidden) || null };`);
  const back = async () => { await tap("#back"); await sleep(700); return page(); };
  const out = { scene: SCENE };
  await p.evalJs(`(() => { window.__errs = []; window.addEventListener("error", (e) => window.__errs.push(String(e.message).slice(0, 160)));
    window.__vt = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : getComputedStyle(x).position === "absolute" ? "" : window.__vt(x)).join("");   // the words in sight (round 19, AL-2: the whole ones kept apart for VoiceOver)
    window.__rd = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : x.getAttribute("aria-hidden") === "true" ? "" : window.__rd(x)).join("");   // the words VoiceOver reads
    return true; })()`);
  await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Bench Press" }, { id: "b", label: "2", name: "Seated Row" }] }); maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); fns.render(); await __wait(300); return true;`);
  const toBob = async (open) => {
    const opened = ev(open); await sleep(450); const row = () => ev(`const b = $("pickSheet").hidden ? null : $("pickList").querySelector('button[data-id="c2"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    const pt = await row(); if (pt) await tapAt(pt); await opened; await sleep(600);
    for (let k = 0, at; k < 8 && (at = await row()); k++) { await tapAt(at); await sleep(600); }   // (a busy Mac: the list came later than the tap, or less than its 350 ms before it: tapped again for as long as it stands there)
  };

  if (SCENE === "copy") {
    out.noteUnder = await ev(`fns.addedOn({ cid: "c1", line: "Push day \u00b7 2 days", date: fns.today() }); fns.openDatePicker({ clientId: "c2", title: "Copy to Bob Stone", ok: () => true, multi: { verb: "Copy", hint: "Select Days to Copy To" }, onPick: () => {} }); await __wait(400);
      const during = { inert: $("addedNote").inert === true, up: !$("addedNote").hidden }; fns.closeDatePicker(); await __wait(100); const after = { inert: $("addedNote").inert === true }; fns.addedOff(); return { during, after };`);   // a note still up from before, the days opened from the keyboard (no press to take the note away): round 2, D-4
    await toBob(`fns.copyWorkout("t1"); return true;`);
    out.opened = await foot(); out.dockUp = await ev(`return { dock: $("dock").inert, main: document.querySelector("main").inert };`);
    const d3 = await dayOf(3), d5 = await dayOf(5), d10 = await dayOf(10), d17 = await dayOf(17);
    const add = (iso, n) => { const [y, m, d] = iso.split("-").map(Number), x = new Date(y, m - 1, d + n, 12); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    const all = [...new Set([d3, d5, d10].flatMap((k) => [0, 1, 2, 3].map((w) => add(k, 7 * w))))].sort();   // 4 weeks of the three days (the test checks the rule itself)
    out.days = { d3, d5, d10, d17, last: all[all.length - 1] }; out.today = await ev(`return fns.today();`);
    out.fmt = await ev(`const { fmtDay } = await import("/app/util.js"); const o = {}; for (const k of ${JSON.stringify([d3, d5, d10])}) o[k] = fmtDay(k); o.first = fmtDay(${JSON.stringify(all[0])}); o.last = fmtDay(${JSON.stringify(all[all.length - 1])}); o.last17 = fmtDay(${JSON.stringify(add(d17, 21))}); return o;`);
    await tapDay(d3); out.one = await foot();
    await tapDay(d5); await tapDay(d10); out.three = await foot();
    out.rewrites = await ev(`let n = 0; const mo = new MutationObserver((l) => { n += l.length; }); mo.observe($("dpLine"), { childList: true, characterData: true, subtree: true }); fns.render(); await __wait(150); fns.render(); await __wait(450); mo.disconnect(); return n;`);   // (round 2, D-5) a sync's redraws: the spoken line untouched
    await tapDay(d10); out.offAgain = await foot();
    await tapDay(d10); out.again = await foot();
    out.repTap = await tap("#dpRepBtn"); await sleep(300); out.menu = await menuRows();
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); return true;`);
    out.escape = { menu: await menuRows(), days: (await foot()).up };
    out.picked = await repeatWeeks(4); out.weeks4 = await foot();
    await tapDay(d17); out.repOff = await foot();   // a date Repeat makes (not drawn), tapped: selected as a date of its own, its own repeats with it (his rule of 20 Dec 2026)
    await tapDay(d17); out.repOn = await foot();    // a tap again: off
    out.menu4 = await (async () => { await tap("#dpRepBtn"); await sleep(300); const r = await menuRows(); await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); return true;`); return r; })();
    await tapDay(d10); out.bothOff = await foot();   // a date tapped that Repeat also makes (d3's next week): off as a date of its own, still made as d3's repeat
    await tapDay(d10); out.bothOn = await foot();    // a tap again: selected again
    out.before = await workoutsOf("c2");
    await tap("#dpDone"); await sleep(500);
    out.made = await workoutsOf("c2"); out.after = { ...(await where()), days: !(await foot()).up, note: await note() }; out.dockAfter = await ev(`return { dock: $("dock").inert, main: document.querySelector("main").inert };`);
    out.jane = (await workoutsOf("c1")).length;
    await tap("#addedGo"); await sleep(600);
    out.shown = { ...(await where()), weekOff: await ev(`return fns.calDragState().weekOff;`) };   // (the test works out the first copy's week itself; check round 28 took out a weeksTo here that read no day and always came back empty)
    await tap("#back"); await sleep(700); out.back1 = await where();
    await tap("#back"); await sleep(700); out.back2 = await where();
    await tap("#back"); await sleep(700); out.back3 = await where();
  } else if (SCENE === "one") {
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d = await dayOf(12); await tapDay(d); out.foot = await foot();
    await tap("#dpDone"); await sleep(700);
    const v = await where(); out.after = { view: v.view, title: await ev(`const t = maps.trainings.get(i.get().view.id); return t ? [t.clientId, t.title, t.date] : null;`), day: d, note: await note(), n: (await workoutsOf("c2")).length };
  } else if (SCENE === "preview") {
    await ev(`i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(300); fns.openPreview("t1"); await __wait(600); return true;`);
    out.pv = await ev(`return !!fns.previewState();`);
    await tap("#pvMore"); out.pvMenu = await pickMenu("Copy Workout"); await sleep(300);
    const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c1"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600);
    out.opened = await foot();
    const a = await dayOf(8), b = await dayOf(22); await tapDay(a); await tapDay(b); out.two = await foot();
    await tap("#dpDone"); await sleep(600);
    out.after = { ...(await where()), pv: await ev(`return !!fns.previewState();`), note: await note(), made: (await workoutsOf("c1")).filter((w) => w.date === a || w.date === b).length };
    await tap("#addedGo"); await sleep(600); out.shown = await where();
    await tap("#back"); await sleep(700); out.back = await where();
  } else if (SCENE === "history") {   // a finished workout's preview opened from History: Show leaves History for her week, Back comes back to History
    await ev(`const t = maps.trainings.get("t1"); maps.trainings.set("t1", { ...t, date: fns.today().slice(0, 8) + "01", completedAt: new Date(Date.now() - 864e5 * 10).toISOString() }); i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(300); fns.showHistory(); await __wait(400); fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); out.pvMenu = await pickMenu("Copy Workout"); await sleep(300);
    const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c1"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600);
    const a = await dayOf(10), b = await dayOf(12); await tapDay(a); await tapDay(b); await tap("#dpDone"); await sleep(600);
    const page = () => ev(`const v = i.get().view; return { view: v.name, id: v.id || null, back: $("backLabel").textContent, page: ["vHistory", "vClient", "vClients"].find((id) => !$(id).hidden) || null };`);
    out.after = { ...(await page()), note: await note() };
    await tap("#addedGo"); await sleep(700); out.shown = { ...(await page()), weekOff: await ev(`return fns.calDragState().weekOff;`), first: a, today: await ev(`return fns.today();`) };
    await tap("#back"); await sleep(700); out.back1 = await page();
    await tap("#back"); await sleep(700); out.back2 = await page();
  } else if (SCENE === "r1-ways") {   // check round 1, A-1 and A-5: Back from Show to the workout copied as it was opened (from History), and to the Progress tab's Workouts page on its tab
    await ev(`const t = maps.trainings.get("t1"); maps.trainings.set("t1", { ...t, date: fns.today().slice(0, 8) + "01", completedAt: new Date(Date.now() - 864e5 * 10).toISOString() }); i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(300); fns.showHistory(); await __wait(400); i.set({ view: { name: "training", id: "t1", from: "history" }, renderedTraining: null }); fns.leaveSettings(); fns.render(); await __wait(400); return true;`);
    out.onW = await page();
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(8)); await tapDay(await dayOf(15)); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(700); out.hShown = await page();
    out.hBack1 = await back(); out.hBack2 = await back();
    await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "progress" }); fns.leaveSettings(); fns.render(); await __wait(300); fns.openWorkouts(); await __wait(400); return true;`);
    out.wOn = await page();
    await ev(`fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c2");
    await tapDay(await dayOf(10)); await tapDay(await dayOf(12)); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(700); out.wShown = await page();
    out.wBack1 = await back(); out.wBack2 = await back();
    await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.leaveSettings(); fns.render(); await __wait(300); fns.go({ name: "training", id: "t1" }); fns.render(); await __wait(400); return true;`);
    out.tOn = await page();
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(9)); await tapDay(await dayOf(16)); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(700); out.tShown = await page();
    out.tBack1 = await back(); out.tBack2 = await back();
  } else if (SCENE === "r1-here") {   // check round 1, A-2 and A-4: Show over her own page keeps how it was opened (from a child's Personal Details); the workout copied deleted meanwhile: Back is the page's own
    await ev(`maps.clients.set("c3", { id: "c3", name: "Kid Smith", unit: "lb", notes: { log: [] } }); i.set({ view: { name: "client", id: "c1", from: "kid", back: { id: "c3" } }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    out.kOn = await page();
    await ev(`fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c1");
    await tapDay(await dayOf(8)); await tapDay(await dayOf(22)); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(700); out.kShown = await page();
    out.kBack = await back();
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await (async () => { const opened = ev(`fns.copyWorkout("t1"); return true;`); await pickClient("c1"); await opened; })();
    await tapDay(await dayOf(9)); await tapDay(await dayOf(23)); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(700); out.gShown = await page();
    await ev(`maps.trainings.delete("t1"); fns.render(); await __wait(300); return true;`);
    out.gGone = await page(); out.gBack = await back();
  } else if (SCENE === "r1-state") {   // a date selected, tapped again, goes with its repeats, and a new date's repeats come whole (his redesign of 20 Dec 2026; round 1's A-6 had no place in it); (round 46, CE-4) the last day drawn makes its End After number too
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3), d10 = await dayOf(10), d17 = await dayOf(17);
    await tapDay(d3); await repeatWeeks(4); await tapDay(d3); out.offFirst = await foot();
    await tapDay(d10); out.later = await foot(); out.days = { d3, d10, d17 };
    await ev(`fns.closeDatePicker(); return true;`); await sleep(300);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const last = await ev(`const dp = fns.datePicker(); return dp.months[dp.months.length - 1];`), end = await ev(`const dp = fns.datePicker(), [yy, mm] = dp.months[dp.months.length - 1].split("-").map(Number); return fns.localIso(new Date(yy, mm, 0, 12));`);
    for (let k = 0; k < 30 && (await ev(`return fns.datePicker().month;`)) !== last; k++) { await ev(`$("dpNext").click(); await __wait(330); return true;`); }
    await sleep(400); out.lastMonth = { shown: await ev(`return fns.datePicker().month;`), last, end };
    await tapDay(end); out.atEndSet = await repeatWeeks(8); out.atEnd = await foot(); out.atEndPlus = await ev(`return $("dpEndPlus").getAttribute("aria-disabled");`);
  } else if (SCENE === "r1-more") {   // check round 1, B-6 to B-9: at the largest Text Size the words and the Repeat value whole; on a phone on its side the days first; a double tap on the button's end keeps the note
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const fit = (id) => ev(`const e = $(${JSON.stringify("x")}) || $(${JSON.stringify(id)}); return { text: __vt(e), whole: e.scrollWidth <= e.clientWidth + 1 };`.replace('$("x") || ', ""));
    const box = () => ev(`const s = document.querySelector("#datePick .sheet").getBoundingClientRect(), g = $("dpGrid").getBoundingClientRect(), f = $("dpFoot").getBoundingClientRect(); return { pos: getComputedStyle($("dpFoot")).position, days: Math.round(Math.max(0, Math.min(s.bottom, g.bottom, f.top) - Math.max(s.top, g.top))), sheetH: Math.round(s.height) };`);
    out.open = await box();
    await tapDay(await dayOf(1)); await tapDay(await dayOf(3)); await tapDay(await dayOf(5));
    await repeatWeeks(8);
    out.line = await fit("dpLine"); out.value = await fit("dpRepV"); out.times = await fit("dpEndV"); out.done = await ev(`return $("dpDone").textContent;`);
    out.closed = await box();
    const end = await ev(`const r = $("dpDone").getBoundingClientRect(); r.x; $("dpDone").scrollIntoView({ block: "nearest" }); const q = $("dpDone").getBoundingClientRect(); return { x: q.right - 24, y: q.top + q.height / 2 };`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: end.x, y: end.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(110);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: end.x, y: end.y, id: 2 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
    out.after = { note: await note(), made: (await workoutsOf("c2")).length, rows: await ev(`return maps.trainings.get("t1").rows.length;`) };
  } else if (SCENE === "r2") {   // check round 2: C-1 his Client view shows the note; C-2 Show over her page with the month open folds to the copies' week; C-4 an empty workout keeps the one-day picker
    await ev(`fns.setPreview(true); i.set({ renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    out.look = await ev(`return { bodyClient: document.body.classList.contains("client") };`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(9)); await tapDay(await dayOf(16)); await tap("#dpDone"); await sleep(600);
    out.cv = { note: await note(), seen: await ev(`const n = $("addedNote"); return { display: getComputedStyle(n).display, rects: n.getClientRects().length };`), bob: (await workoutsOf("c2")).length };
    await tap("#addedGo"); await sleep(700); out.cvShown = await page();
    await tap("#back"); await sleep(800); out.cvBack = { ...(await page()), client: await ev(`return document.body.classList.contains("client");`) };   // (round 3, E-1) back in his Client view
    await ev(`fns.addedOff(); fns.setPreview(false); i.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await tap("#calToggle"); await sleep(600);
    out.mOpen = await ev(`return fns.calState ? fns.calState().open : null;`);
    await ev(`fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c1");
    await tap("#dpNext"); await sleep(600);
    const mo = await ev(`return fns.datePicker().month;`), a = mo + "-10", b = mo + "-17";
    await tapDay(a); await tapDay(b); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(800);
    out.mShown = { cal: await ev(`return fns.calState ? fns.calState() : null;`), weekOff: await ev(`return fns.calDragState().weekOff;`), want: await ev(`return fns.weeksTo(${JSON.stringify(a)});`), chips: await ev(`return [...document.querySelectorAll(".week button[data-day] .day-ev")].filter((x) => x.getClientRects().length).map((x) => x.closest("button[data-day]").dataset.day);`), a, b };
    await ev(`maps.trainings.set("e1", { id: "e1", clientId: "c1", title: "", date: fns.today(), createdAt: new Date().toISOString(), completedAt: null, skippedAt: null, rows: [] }); i.set({ view: { name: "training", id: "e1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("e1"); return true;`);
    out.eOpen = await foot();
    const d = await dayOf(12); await tapDay(d); await sleep(700);
    out.eAfter = { ...(await page()), picked: d, title: await ev(`const t = maps.trainings.get(i.get().view.id); return t ? [t.clientId, t.date, (t.rows || []).length] : null;`) };
    await ev(`i.set({ view: { name: "training", id: "t1" }, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(300); return true;`);   // C-5: a double tap on Show
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(11)); await tapDay(await dayOf(18)); await tap("#dpDone"); await sleep(700);
    const go = await mid("#addedGo");
    if (go) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: go.x, y: go.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(110);
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: go.x, y: go.y, id: 2 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800); }
    out.dbl = { tapped: !!go, ...(await page()), under: await ev(`const r = $("addedGo").getBoundingClientRect(); return null;`) };
  } else if (SCENE === "r2-fit") {   // check round 2, D-1 to D-3: a six-week month on a short screen: every week clear of the pinned foot (or its hairline says days are under it, and a day the keyboard reaches scrolls clear); a wheel over the words or Repeat scrolls the sheet
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    for (let k = 0; k < 14; k++) { const n = await ev(`const dp = fns.datePicker(), page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + dp.month + '"]'); return [...page.children].filter((b) => b.dataset.day || b.classList.contains("out")).length;`); if (n > 35) break; await ev(`$("dpNext").click(); await __wait(330); return true;`); }
    await sleep(400);
    out.first = await ev(`const s = document.querySelector("#datePick .sheet"); return { under: $("dpFoot").classList.contains("under"), pad: s.style.scrollPaddingBottom };`);   // (round 2, D-6) before any tick
    await ev(`const page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"]'); for (const d of ["16", "18"]) { const b = page.querySelector('button[data-day$="-' + d + '"]'); if (b) b.click(); } return true;`); await sleep(200);
    const st = () => ev(`const s = document.querySelector("#datePick .sheet"), f = $("dpFoot").getBoundingClientRect(), page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"]'), days = [...page.querySelectorAll("button[data-day]")], last = days[days.length - 1].getBoundingClientRect(); return { weeks: Math.ceil(page.children.length / 7), scroll: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight), lastHidden: last.bottom > f.top + 1, under: $("dpFoot").classList.contains("under"), pos: getComputedStyle($("dpFoot")).position };`);
    out.at = await st();
    await ev(`const page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"]'), days = [...page.querySelectorAll("button[data-day]")]; days[days.length - 1].focus(); await __wait(300); return true;`);
    out.focused = await st();
    if (process.argv[5] === "wheel") {
      out.wheel = {};
      for (const id of ["dpRep", "dpDone"]) {   // (round 13, Z-1) the button too (v389: no line under the month, the owner's pick B)
        await ev(`document.querySelector("#datePick .sheet").scrollTop = 0; document.activeElement && document.activeElement.blur(); return true;`); await sleep(150);
        const box = await ev(`const e = $(` + JSON.stringify(id) + `).getBoundingClientRect(); return { x: e.left + 30, y: e.top + e.height / 2 };`);
        for (let k = 0; k < 6; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: box.x, y: box.y, deltaX: 0, deltaY: 40 }); await sleep(60); }
        await sleep(300); out.wheel[id] = await ev(`const s = document.querySelector("#datePick .sheet"); return { scroll: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight) };`);
      }
    }
  } else if (SCENE === "r3") {   // check round 3, F-1 to F-4: a Repeat pick at a large Text Size moves nothing; the hairline only when a day of the month shown is under the foot; VoiceOver hears which kind of day; a Text Size change while up is measured again
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    await ev(`const mk = (k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); d.setDate(k); return fns.localIso(d); }; for (const [id, k] of [["x1", 18], ["x2", 18]]) maps.trainings.set(id, { id, clientId: "c2", title: "Legs " + id, date: mk(k), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] }); return true;`);   // two workouts on one day of last month: a taller week in the months drawn
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const geo = () => ev(`const s = document.querySelector("#datePick .sheet").getBoundingClientRect(), r = $("dpRep").getBoundingClientRect(), f = $("dpFoot").getBoundingClientRect(), page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"]'), ds = [...page.querySelectorAll("button[data-day]")], last = ds[ds.length - 1].getBoundingClientRect(); return { top: +s.top.toFixed(1), rep: +r.height.toFixed(1), under: $("dpFoot").classList.contains("under"), hidden: last.bottom > f.top + 1, pad: document.querySelector("#datePick .sheet").style.scrollPaddingBottom, month: fns.datePicker().month };`);
    const d8 = await dayOf(8), d22 = await dayOf(22); await tapDay(d8); await repeatTo("Every Week"); await sleep(300); out.before = await geo();
    await repeatTo("Every 2 Weeks"); await sleep(300); out.after = await geo();   // (his redesign of 20 Dec 2026: Repeat turned on brings End After under it, as Apple's; a pick with it up, to the longest value, moves nothing)
    out.labels = await ev(`const a = document.querySelector('#dpGrid button[data-day="${d8}"]'), b = document.querySelector('#dpGrid button[data-day="${d22}"]'); return { tick: a && a.getAttribute("aria-label"), rep: b && b.getAttribute("aria-label"), pressed: [a && a.getAttribute("aria-pressed"), b && b.getAttribute("aria-pressed")] };`);
    await tap("#dpNext"); await sleep(700); out.prev = await geo();   // (another month, then back: the days before today are closed since his answer of 20 Dec 2026, so the next one)
    await tap("#dpPrev"); await sleep(700); out.back = await geo();
    await ev(`document.documentElement.style.fontSize = "24px"; await __wait(400); return true;`);   // a Text Size change, as fitText makes it: no resize
    out.bigger = await geo(); out.footH = await ev(`return Math.ceil($("dpFoot").getBoundingClientRect().height);`);
  } else if (SCENE === "r3-phone") {   // check round 3, F-2 and F-5: the phones themselves, with their status bar and home indicator (Chrome's safe-area insets), a six-week month and the button whole; at the largest Text Size a ticked day's number inside its circle
    const [top, bottom] = String(process.argv[5] || "0,0").split(",").map(Number);
    await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top, left: 0, right: 0, bottom } });
    await p.evalJs("location.reload(); true").catch(() => {}); await sleep(2500);
    await p.evalJs(`(async () => { const m = await import("/app/main.js?v=" + ${JSON.stringify(String(await p.evalJs("(/main\\.js\\?v=(\\d+)/.exec(document.documentElement.outerHTML) || [])[1]")))}); window.__i = m.internals(); return true; })()`); await sleep(1500);
    const { PAGE_HELPERS } = await import("./chrome-page.js"); await p.evalJs(PAGE_HELPERS);
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Bench Press" }] }); maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); fns.render(); await __wait(300); return true;`);
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    for (let k = 0; k < 14; k++) { const n = await ev(`const dp = fns.datePicker(), page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + dp.month + '"]'); return [...page.children].filter((b) => b.dataset.day || b.classList.contains("out")).length;`); if (n > 35) break; await ev(`$("dpNext").click(); await __wait(330); return true;`); }
    await sleep(400);
    await ev(`const page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"]'); for (const d of ["16", "28", "29", "30"]) { const b = page.querySelector('button[data-day$="-' + d + '"]'); if (b) b.click(); } return true;`); await sleep(300);
    out.fit = await ev(`const s = document.querySelector("#datePick .sheet"), f = $("dpFoot").getBoundingClientRect(), page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"]'), days = [...page.querySelectorAll("button[data-day]")], last = days[days.length - 1].getBoundingClientRect(), b = $("dpDone").getBoundingClientRect();
      return { weeks: Math.ceil(page.children.length / 7), max: Math.round(s.scrollHeight - s.clientHeight), lastHidden: last.bottom > f.top + 1, btnOn: b.bottom <= innerHeight + 0.5 && b.top >= 0, maxH: getComputedStyle(s).maxHeight };`);
    out.numbers = await ev(`return [...document.querySelectorAll("#dpGrid button.tick .dn")].filter((x) => x.getClientRects().length).map((x) => { const r = document.createRange(); r.selectNodeContents(x); const w = r.getBoundingClientRect().width; return { n: x.textContent, text: +w.toFixed(1), circle: +x.getBoundingClientRect().width.toFixed(1) }; });`);
  } else if (SCENE === "r3-mac") {   // check round 3, F-7: a Mac window 740 to 819 tall draws the usual month (it fits there); 700 the smaller one
    await toBob(`fns.copyWorkout("t1"); return true;`);
    for (let k = 0; k < 14; k++) { const n = await ev(`const dp = fns.datePicker(), page = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + dp.month + '"]'); return [...page.children].filter((b) => b.dataset.day || b.classList.contains("out")).length;`); if (n > 35) break; await ev(`$("dpNext").click(); await __wait(330); return true;`); }
    out.mac = await ev(`const s = document.querySelector("#datePick .sheet"), dn = document.querySelector("#dpGrid .cal .dn"); return { circle: Math.round(dn.getBoundingClientRect().width), max: Math.round(s.scrollHeight - s.clientHeight), coarse: matchMedia("(pointer: coarse)").matches };`);
  } else if (SCENE === "r4-back") {   // check round 4, G-1 and G-2: Back (the edge swipe, or the button) from Show to a long workout left in the other view than Settings' Open workouts in, read to its end
    const how = process.argv[5] === "button" ? "button" : "swipe", openAs = how === "swipe" ? "coach" : "client", other = openAs === "coach" ? "client" : "coach";
    const st = () => ev(`const v = i.get().view; return { view: v.name + "/" + (v.id || ""), client: document.body.classList.contains("client"), y: Math.round(window.scrollY), max: Math.round(document.documentElement.scrollHeight - innerHeight) };`);
    const rows = Array.from({ length: 12 }, (_, k) => ({ id: "r" + k, label: String(k + 1), name: ["Bench Press", "Seated Row", "Back Squat", "Deadlift", "Lunge", "Plank"][k % 6] }));
    await ev(`__seed({ view: "training", rows: ${JSON.stringify(rows)} }); maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); fns.setOpenAs(${JSON.stringify(openAs)}); fns.forceSwipe(true); i.set({ syncedOnce: true, view: { name: "client", id: "c1" } }); fns.render(); await __wait(300); fns.go({ name: "training", id: "t1" }); await __wait(400); return true;`);   // (the home-screen app's edge swipe on; the workout opened from her page)
    await tapAt({ x: 200, y: 300 }); await sleep(200);   // a real touch first: the page's pictures are taken only after one
    await ev(`const b = $("viewSeg").querySelector('button[data-view="${'V'}"]'.replace("V", ${JSON.stringify(other)})); if (b) b.click(); await __wait(400); window.scrollTo(0, document.documentElement.scrollHeight); await __wait(300); return true;`);
    out.left = await st();
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(10)); await tapDay(await dayOf(12)); await tap("#dpDone"); await sleep(500);
    await tap("#addedGo"); await sleep(700);
    if (how === "swipe") {
      const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
      await T("touchStart", 6, 400); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 400); } await sleep(120);
      out.during = await p.evalJs(`(() => { const s = document.querySelector(".swipe-under .nav-shot"); return { picture: !!s, look: s ? s.dataset.look.split("@")[0] : null }; })()`);
      await T("touchEnd"); await sleep(1400);
    } else { await tap("#back"); await sleep(900); }
    out.landed = await st(); out.how = how;
  } else if (SCENE === "r4-look") {   // check round 4, H-1 to H-4: the note over her page hides the tab bar under it; the pinned foot's hairline a little above Repeat; a long name gives way to the count; VoiceOver hears what a day is before its workouts
    await ev(`const t = maps.trainings.get("t1"); maps.trainings.set("t1", { ...t, title: "Upper body strength and conditioning" }); maps.trainings.set("c1w", { id: "c1w", clientId: "c1", title: "Full body", date: fns.today().slice(0, 8) + "16", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] }); i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(400); fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c1");
    const d16 = await dayOf(16); await tapDay(d16); await repeatWeeks(2);
    out.label = await ev(`return document.querySelector('#dpGrid button[data-day="${'D'}"]'.replace("D", ${JSON.stringify(d16)})).getAttribute("aria-label");`);
    out.foot = await ev(`const f = $("dpFoot").getBoundingClientRect(), r = $("dpRep").getBoundingClientRect(); return { pos: getComputedStyle($("dpFoot")).position, gap: +(r.top - f.top).toFixed(1) };`);
    await tap("#dpDone"); await sleep(600);
    out.note = await ev(`const n = $("addedNote"), t = $("tabbar"), w = $("addedWhat"), tl = w.querySelector(".an-t"), nr = n.getBoundingClientRect(), tr = tl ? tl.getBoundingClientRect() : null; return { up: !n.hidden, text: w.textContent, tail: tl ? tl.textContent : null, tailIn: !!tr && tr.right <= nr.right && tr.width > 10, name: (w.querySelector(".an-n") || {}).textContent || null, tabbar: { shown: !t.hidden, visibility: getComputedStyle(t).visibility } };`);
    await tapAt({ x: 30, y: 200 }); await sleep(400);
    out.after = await ev(`const t = $("tabbar"); return { note: !$("addedNote").hidden, visibility: getComputedStyle(t).visibility };`);
  } else if (SCENE === "r5") {   // check round 5: J-1 the note in her tab bar's own box; J-2 a keyboard's Copy from the preview gives its place back; I-1 a press begun in the eaten window takes the note away when its click opens a page; I-2 a Repeat change forgets an exception no tick reaches; I-3 the workout copied deleted as Show is pressed
    await ev(`i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(400); return true;`);
    const box = (sel) => ev(`const e = document.querySelector(${JSON.stringify("X")}.replace("X", ${JSON.stringify(sel)})); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) };`);
    // J-1 and J-2: the preview opened from the keyboard (Enter on today's day in her week), its "…", Copy workout, Bob, two days, Copy by the keyboard (Enter on the button)
    const enter = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); };
    out.chip = await ev(`const b = document.querySelector('.week button[data-day="' + fns.today() + '"]'); if (!b) return false; b.focus(); return document.activeElement === b;`);
    await enter(); await sleep(700);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c2");
    await tapDay(await dayOf(9)); await tapDay(await dayOf(16));
    await ev(`$("dpDone").focus(); return true;`); await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(700);
    out.j = { note: await box("#addedNote"), tabbar: await box("#tabbar"), add: await box("#addBtn"), focus: await ev(`const a = document.activeElement; return a === document.body ? "body" : a && a.dataset && a.dataset.day === fns.today() ? "today" : (a && a.id) || "other";`) };
    // I-1: a press begun inside the eaten window after a tap's Copy, its click after it, on her client card's disc
    await ev(`fns.addedOff(); return true;`);
    await ev(`fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c2");
    await tapDay(await dayOf(10)); await tapDay(await dayOf(17));
    const done = await mid("#dpDone"), card = await mid("#cardDisc") || await mid("header .me-disc") || { x: 370, y: 40 };
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: done.x, y: done.y, id: 1 }] }); await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(250);
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: card.x, y: card.y, button: "left", clickCount: 1 }); await sleep(180); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: card.x, y: card.y, button: "left", clickCount: 1 }); await sleep(600);
    out.i1 = await ev(`return { note: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up"), skip: true };`);
    // I-2
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.leaveSettings(); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3), d17 = await dayOf(17), d24 = await dayOf(24);
    await tapDay(d3); await repeatWeeks(4); await endTimes(2); await tapDay(d17);   // (his redesign of 20 Dec 2026: End After changed, every date's repeats follow at once; round 5's I-2 had no place in it)
    out.i2 = { ...(await foot()), d24 };
    await ev(`fns.closeDatePicker(); return true;`); await sleep(200);
    // I-3: the workout copied deleted on his other device as Show is pressed
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(11)); await tapDay(await dayOf(18)); await tap("#dpDone"); await sleep(600);
    await ev(`maps.trainings.delete("t1"); return true;`); await tap("#addedGo"); await sleep(700);
    out.i3 = await page();
  } else if (SCENE === "r6" || SCENE === "r6-sb") {   // check round 6: K-2 the note on a child's page (two tabs) keeps a whole bar's width; K-1 a press begun on the note and let go off it leaves it; L-3 it goes with its page however the page is left, and follows the tab bar; L-4 in the middle with no round + at the foot; L-2 the day or count alone too long ends in "…", and the name goes rather than show a sliver
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; return true;`);
    const nm = () => ev(`const b = (el) => { if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), r: +r.right.toFixed(1), w: +r.width.toFixed(1), t: +r.top.toFixed(1), b: +r.bottom.toFixed(1) }; };
      const n = $("addedNote"), what = $("addedWhat"), who = $("addedWho"), ne = what.querySelector(".an-n"), tl = what.querySelector(".an-t");
      return { up: !n.hidden, note: b(n), tabbar: b($("tabbar")), add: b($("addBtn")), vw: document.documentElement.clientWidth, who: [...who.childNodes].filter((x) => x.nodeType === 3 || x.getAttribute("aria-hidden") !== "true").map((x) => x.textContent).join(""), whoCut: who.scrollWidth > who.clientWidth + 1, what: what.textContent, tight: what.classList.contains("an-tight"), em: parseFloat(getComputedStyle(what).fontSize),
        name: ne && getComputedStyle(ne).position !== "absolute" ? { w: +ne.getBoundingClientRect().width.toFixed(1), cut: ne.scrollWidth > ne.clientWidth + 1 } : null, read: ne ? getComputedStyle(ne).display !== "none" && getComputedStyle(ne).visibility !== "hidden" && ne.textContent.length > 0 : null,
        tail: tl ? { ...b(tl), cut: tl.scrollWidth > tl.clientWidth + 1, ellipsis: getComputedStyle(tl).textOverflow, text: [...tl.childNodes].filter((x) => x.nodeType === 3 || getComputedStyle(x).position !== "absolute").map((x) => x.textContent).join("") } : null,
        box: b(what), anUp: document.body.classList.contains("an-up"), mid: n.classList.contains("an-mid"), inline: [n.style.left, n.style.right] };`);
    if (SCENE === "r6-sb") {   // L-3: a Mac set to show scroll bars always: her page grows past the window while the note shows (no resize): the note follows the tab bar
      await p.evalJs(`(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`);
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); document.querySelector("main").style.minHeight = ""; fns.addedOn({ cid: "c1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(150); return true;`);
      out.short = await nm();
      await ev(`document.querySelector("main").style.minHeight = "4000px"; await __wait(400); return true;`);
      out.long = await nm();
      out.errors = await p.evalJs("window.__errs");
      return out;
    }
    await ev(`const Y = +fns.today().slice(0, 4);
      maps.clients.set("k1", { id: "k1", name: "Leo Lee", first: "Leo", last: "Lee", unit: "lb", notes: { log: [] }, birthday: (Y - 8) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c1" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } });
      maps.trainings.set("kt1", { id: "kt1", clientId: "k1", title: "Upper body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "client", id: "k1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.openPreview("kt1"); await __wait(600); return true;`);
    // K-2: her own workout's preview, its "…", Copy workout, herself, two days, Copy 2 Workouts (real touches)
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("k1");
    await tapDay(await dayOf(9)); await tapDay(await dayOf(16)); await tap("#dpDone"); await sleep(700);
    out.kid = { ...(await nm()), tabs: await ev(`return [...$("tabbar").children].filter((b) => !b.hidden).length;`), made: await ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "k1").length;`) };
    // K-1: a mouse pressed on Show, slid off and let go over her name: the note stays; a click on her name: it goes
    await ev(`fns.addedOff(); fns.addedOn({ cid: "k1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(400); return true;`);
    const go = await mid("#addedGo"), off = await ev(`const h = document.querySelector("#vClient h1") || document.querySelector("main h1"); const r = h.getBoundingClientRect(); return { x: r.left + Math.min(20, r.width / 2), y: r.top + r.height / 2 };`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: go.x, y: go.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: go.x, y: go.y, button: "left", clickCount: 1 }); await sleep(80);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: off.x, y: off.y, button: "left" }); await sleep(60); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: off.x, y: off.y, button: "left", clickCount: 1 }); await sleep(450);
    out.k1 = { slidOff: (await nm()).up, view: await ev(`return i.get().view.name + ":" + (i.get().view.id || "");`) };
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: off.x, y: off.y, button: "left", clickCount: 1 }); await sleep(60); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: off.x, y: off.y, button: "left", clickCount: 1 }); await sleep(450);
    out.k1.elsewhere = (await nm()).up;
    // L-3: her tab bar loses a tab with no resize while the note shows (as a sync's redraw of a child's page): the note follows it; then Enter on her package card (an untrusted click: Plan & Access with no go()): the note goes
    await ev(`const c = maps.clients.get("c1"), d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 20); c.plan = { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: fns.localIso(d) };
      i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(150); return true;`);
    out.three = await nm();
    await ev(`$("tabbar").querySelector('button[data-tab="notes"]').hidden = true; await __wait(250); return true;`);
    out.two = await nm();
    await ev(`$("tabbar").querySelector('button[data-tab="notes"]').hidden = false; fns.addedOff(); fns.render(); await __wait(200); fns.addedOn({ cid: "c1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(150); $("planCard").focus(); return document.activeElement === $("planCard");`);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(500);
    out.plan = { ...(await nm()), page: await ev(`return ["vPlanAccess", "vClientCard", "vClient"].find((id) => $(id) && !$(id).hidden) || null;`) };
    // L-4: his Client view of a workout (no round + at the foot): the note in the middle
    await ev(`fns.leaveSettings(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.setPreview(true); fns.render(); await __wait(300); fns.addedOn({ cid: "c1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(150); return true;`);
    out.cv = { ...(await nm()), plus: await ev(`return !$("addExBtn").hidden;`) };
    // L-2: a template's notes with next year's days at its own place (the Templates page)
    await ev(`fns.addedOff(); fns.setPreview(false); const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" }); window.__T = TEMPLATES_ID;
      i.set({ view: { name: "client", id: TEMPLATES_ID }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    out.tpl = [];
    for (const [line, pre, md] of [["Week 1", " · from ", "-01-04"], ["Push day", " · ", "-01-11"]]) {
      const day = await ev(`return (+fns.today().slice(0, 4) + 1) + ${JSON.stringify(md)};`);
      await ev(`const { fmtDay } = await import("/app/util.js"); fns.addedOff(); fns.addedOn({ cid: "c1", line: ${JSON.stringify(line)}, tail: ${JSON.stringify(pre)} + fmtDay(${JSON.stringify(day)}), date: fns.today() }); await __wait(150); return true;`);
      out.tpl.push({ line, ...(await nm()) });
    }
  } else if (SCENE === "r7") {   // check round 7, M-1: a sync's redraw that moves the page with no go() (the workout copied deleted on his other device, then her record) takes the note away with its page
    const state = () => ev(`const v = i.get().view; return { up: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up"), mid: $("addedNote").classList.contains("an-mid"), view: v.name + ":" + (v.id || ""), note: !!fns.addedState() };`);
    // the workout page, a copy to Bob made from it (the note's Show is Bob's week): the workout deleted on his other device, then a sync's redraw
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(12)); await tapDay(await dayOf(19)); await tap("#dpDone"); await sleep(600);
    out.wBefore = await state();
    await ev(`maps.trainings.delete("t1"); fns.render(); await __wait(300); return true;`);
    out.wAfter = await state();
    // Bob's own page with the note (a copy to him): his record deleted on the other device, then a sync's redraw
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c2" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(150); return true;`);
    out.cBefore = await state();
    await ev(`maps.clients.delete("c2"); fns.render(); await __wait(300); return true;`);
    out.cAfter = await state();
    // a redraw of the same page (a sync's quiet minute) keeps it
    await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(150); fns.render(); await __wait(200); fns.render(); await __wait(200); return true;`);
    out.same = await state();
    // N-1: a child's page on a phone (two tabs): a name too long for the note's first line gives way to the first name in sight, VoiceOver still reading the whole
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; return true;`);
    const words = () => ev(`const who = $("addedWho"), vis = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : getComputedStyle(x).position === "absolute" || getComputedStyle(x).display === "none" ? "" : vis(x)).join(""),
        read = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : x.getAttribute("aria-hidden") === "true" ? "" : read(x)).join(""), wrap = who.classList.contains("an-wrap"), lines = wrap ? [...who.children] : [who], tl = $("addedWhat").querySelector(".an-t"), ne = $("addedWhat").querySelector(".an-n");
      const b = (el) => { if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), r: +r.right.toFixed(1) }; };
      return { up: !$("addedNote").hidden, seen: vis(who), read: read(who), wrap, lines: lines.map((l) => vis(l)), whoCut: (wrap ? lines.slice(1) : lines).some((l) => l.scrollWidth > l.clientWidth + 1), short: who.classList.contains("an-short"),
        what: $("addedWhat").textContent, tight: $("addedWhat").classList.contains("an-tight"), tail: tl ? vis(tl) : null, tailCut: tl ? tl.scrollWidth > tl.clientWidth + 1 : null,
        name: ne && getComputedStyle(ne).position !== "absolute" ? { w: +ne.getBoundingClientRect().width.toFixed(1), cut: ne.scrollWidth > ne.clientWidth + 1 } : null, em: parseFloat(getComputedStyle($("addedWhat")).fontSize),
        note: b($("addedNote")), add: b([$("addBtn"), $("addExBtn")].find((x) => !x.hidden && x.getClientRects().length) || null), vw: document.documentElement.clientWidth };`);
    await ev(`fns.addedOff(); const Y = +fns.today().slice(0, 4);
      maps.clients.set("k2", { id: "k2", name: "Emma Clark", first: "Emma", last: "Clark", unit: "lb", notes: { log: [] }, birthday: (Y - 9) + "-03-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c1" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } });
      maps.trainings.set("et1", { id: "et1", clientId: "k2", title: "Upper body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "client", id: "k2" }, tab: "workouts" }); fns.render(); await __wait(300); fns.openPreview("et1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("k2");
    await tapDay(await dayOf(9)); await tapDay(await dayOf(16)); await tap("#dpDone"); await sleep(700);
    out.kid = await words();
    // N-4: a template's week from a day next year at its own place (the Templates page): a shorter day before the name goes, and before "…"
    await ev(`fns.addedOff(); const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      i.set({ view: { name: "client", id: TEMPLATES_ID }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    out.tpl = [];
    for (const [line, pre, md] of [["Week 1", " \u00b7 from ", "-01-04"], ["Push day strength", " \u00b7 ", "-01-11"]]) {
      const day = await ev(`return (+fns.today().slice(0, 4) + 1) + ${JSON.stringify(md)};`);
      await ev(`const { fmtDay } = await import("/app/util.js"); fns.addedOff(); fns.addedOn({ cid: "c1", line: ${JSON.stringify(line)}, tail: ${JSON.stringify(pre)} + fmtDay(${JSON.stringify(day)}), day: ${JSON.stringify(day)}, date: fns.today() }); await __wait(150); return true;`);
      out.tpl.push({ line, day, ...(await words()) });
    }
    // N-5: his Coach view of a workout, a copy to Bob on two days: the note ends 14 before the round + (on his Mac it sat at the column's left, 178 from it)
    await ev(`fns.addedOff(); document.documentElement.style.fontSize = ""; maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Upper body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      fns.setPreview(false); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(13)); await tapDay(await dayOf(20)); await tap("#dpDone"); await sleep(600);
    out.coach = await words();
  } else if (SCENE === "r8") {   // check round 8: P-1 and P-2 the note's words over ten names on the Templates page, a grown-up's page and a child's page (fractional measures, independent of the app's: a Range gives a cut line's whole words); P-3 a resize writes nothing; P-4 a day a year on keeps its year; P-5 above a taller Unsaved changes bar; O-1, O-1b the note goes with its client or Open's workout on any page
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; return true;`);
    const NAMES = [["Liam Anderson"], ["Levi Lee"], ["Charlotte Brown"], ["Emma Clark"], ["Mary Ann Smith", "Mary Ann", "Smith"], ["Anne-Marie Johnson"], ["Alexandra Montgomery-Whitfield"], ["Bo"], ["Christopher Washington"], ["Jo Li"]];
    await ev(`const Y = +fns.today().slice(0, 4), { TEMPLATES_ID } = await import("/app/model.js"); window.__T = TEMPLATES_ID;
      maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.clients.set("k1", { id: "k1", name: "Leo Lee", first: "Leo", last: "Lee", unit: "lb", notes: { log: [] }, birthday: (Y - 8) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c1" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } });
      ${JSON.stringify(NAMES)}.forEach(([name, first, last], k) => maps.clients.set("n" + k, { id: "n" + k, name, ...(first ? { first, last } : {}), unit: "lb", notes: { log: [] } }));
      window.__W = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().width; };
      window.__seen = (el) => [...el.childNodes].filter((x) => x.nodeType === 3 || getComputedStyle(x).position !== "absolute");
      window.__words = (el) => window.__seen(el).reduce((s, x) => s + window.__W(x), 0);
      window.__vis = (el) => [...el.childNodes].reduce((s, x) => s + (x.nodeType === 3 ? window.__W(x) : getComputedStyle(x).position === "absolute" ? 0 : x.children.length ? window.__vis(x) : window.__W(x)), 0);   // the words in sight, nested
      window.__vt = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : getComputedStyle(x).position === "absolute" ? "" : window.__vt(x)).join("");
      window.__rd = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : x.getAttribute("aria-hidden") === "true" ? "" : window.__rd(x)).join("");   // what VoiceOver reads
      return true;`);
    const measure = () => ev(`const n = $("addedNote"), who = $("addedWho"), what = $("addedWhat"), tl = what.querySelector(".an-t"), nm = what.querySelector(".an-n"), full = who.querySelector(".an-full"), box = (el) => el.getBoundingClientRect(), em = parseFloat(getComputedStyle(what).fontSize), vw = document.documentElement.clientWidth;
      const whoBox = box(who).width, short = who.classList.contains("an-short"), wrap = who.classList.contains("an-wrap"), two = who.children.length === 2 && who.children[0].classList.contains("an-l1"), lines = wrap && two ? [...who.children] : [who], l2 = lines[lines.length - 1], tight = what.classList.contains("an-tight"), stale = (short && !full) || (tight && !tl) || (wrap && !two);
      const whole = wrap ? (full ? window.__W(full) : window.__vis(l2)) : short && full ? window.__W(who.firstChild) + window.__W(full) : window.__vis(who), wholeRoom = wrap ? box(l2).width : whoBox;
      return { stale, wrap, hookWhat: fns.addedState() ? fns.addedState().what : null, l1Over: wrap && two ? lines[0].scrollWidth > lines[0].clientWidth + 1 : false, lines: lines.map((l) => window.__vt(l)), whoRead: window.__rd(who), whoClip: who.scrollHeight > who.clientHeight + 1, wholeOver: whole > wholeRoom + 0.01, whoOver: (wrap ? [l2] : [who]).some((l) => window.__vis(l) > box(l).width + 0.01), l1Rows: wrap ? Math.round(box(lines[0]).height / (parseFloat(getComputedStyle(lines[0]).lineHeight) || 1)) : 1, tailRead: tl ? [...tl.childNodes].filter((x) => x.nodeType === 3 || x.getAttribute("aria-hidden") !== "true").map((x) => x.textContent).join("") : null, who: lines.map((l) => window.__vt(l)).join(" / "), short, tight, em,
        tail: tl ? window.__seen(tl).map((x) => x.textContent).join("") : null, tailOver: tl ? window.__words(tl) > box(tl).width + 0.01 : null, twrap: what.classList.contains("an-twrap"), tailClip: tl ? tl.scrollHeight > tl.clientHeight + 1 || (!what.classList.contains("an-twrap") && false) : null,
        name: nm && !tight ? { box: +box(nm).width.toFixed(2), need: +window.__W(nm).toFixed(2) } : null, note: { l: +box(n).left.toFixed(1), r: +box(n).right.toFixed(1) }, edge: Math.max(21, (vw - 680) / 2 + 21) };`);
    const jan4 = await ev(`return (+fns.today().slice(0, 4) + 1) + "-01-04";`);
    out.sweep = [];
    for (const [page, view] of [["templates", `{ name: "client", id: window.__T }`], ["grown", `{ name: "client", id: "c1" }`], ["child", `{ name: "client", id: "k1" }`]]) {
      await ev(`fns.addedOff(); i.set({ view: ${view}, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(250); return true;`);
      for (let k = 0; k < NAMES.length; k++) {
        await ev(`const { fmtDay } = await import("/app/util.js"); fns.addedOff(); fns.addedOn(${page === "templates" ? `{ cid: "n${k}", line: "Push Chest", tail: " · " + fmtDay("${jan4}"), day: "${jan4}", id: null, date: fns.today() }` : `{ cid: "n${k}", line: "Upper body", tail: " · 8 days", date: fns.today() }`}); await __wait(60); return true;`);
        out.sweep.push({ page, client: NAMES[k][0], full: page === "templates" ? " \u00b7 " + (await ev(`const { fmtDay } = await import("/app/util.js"); return fmtDay("${jan4}");`)) : " \u00b7 8 days", ...(await measure()) });
      }
    }
    // P-3: a resize with nothing changed writes no words (the note is a live region)
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "k1" } }); fns.render(); await __wait(200); fns.addedOn({ cid: "n6", line: "Upper body", tail: " · 8 days", date: fns.today() }); await __wait(100);
      window.__muts = 0; const mo = new MutationObserver((l) => { for (const m of l) if (m.type !== "attributes") window.__muts++; }); mo.observe($("addedNote"), { subtree: true, childList: true, characterData: true }); window.__mo = mo;
      window.dispatchEvent(new Event("resize")); await __wait(100); window.dispatchEvent(new Event("resize")); await __wait(100); mo.disconnect(); return true;`);
    out.p3 = await ev(`return { writes: window.__muts, up: !$("addedNote").hidden };`);
    // P-4: a week from the day after this one next year (its month and day still to come this year): the year stays in sight
    const ahead = await ev(`const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 1); return (d.getFullYear() + 1) + fns.localIso(d).slice(4);`);
    await ev(`const { fmtDay } = await import("/app/util.js"); fns.addedOff(); i.set({ view: { name: "client", id: window.__T } }); fns.render(); await __wait(200); fns.addedOn({ cid: "c1", line: "Week 1", tail: " · from " + fmtDay("${ahead}"), day: "${ahead}", date: fns.today() }); await __wait(100); return true;`);
    out.p4 = { ahead, ...(await measure()) };
    // (round 11, V-2) a week from a day 26 days on (its shortest form month and day, "Jan 14"): where it wraps, the day in one piece
    const soon = await ev(`const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 26); return fns.localIso(d);`);
    await ev(`const { fmtDay } = await import("/app/util.js"); fns.addedOff(); fns.addedOn({ cid: "c1", line: "Week 1", tail: " \u00b7 from " + fmtDay("${soon}"), day: "${soon}", date: fns.today() }); await __wait(100); return true;`);
    out.v2 = { soon, ...(await measure()) };
    // P-5: a template with unsaved changes: the round + and the note float 14 above the Unsaved changes bar, however tall the Text Size makes it
    await ev(`fns.addedOff(); maps.trainings.set("tp", { id: "tp", clientId: window.__T, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); maps.trainings.get("tp").title = "Push day B"; const d = i.get().templateDraft; if (d) d.dirty = true; fns.render(); await __wait(300);
      fns.addedOn({ cid: "c1", line: "Push day B", tail: " · 2 days", date: fns.today() }); await __wait(200); return true;`);
    out.p5 = await ev(`const bar = $("draftBar"), plus = [$("addExBtn"), $("addBtn")].find((b) => !b.hidden && b.getClientRects().length), n = $("addedNote"); return { bar: !bar.hidden ? +bar.getBoundingClientRect().top.toFixed(1) : null, barH: +bar.getBoundingClientRect().height.toFixed(1), plus: plus ? +plus.getBoundingClientRect().bottom.toFixed(1) : null, note: !n.hidden ? +n.getBoundingClientRect().bottom.toFixed(1) : null };`);
    await ev(`fns.addedOff(); const d = i.get().templateDraft; if (d) d.dirty = false; fns.discardDraft && fns.discardDraft(); return true;`);
    // O-1 and O-1b: History with a copy's note, its client deleted on his other device; an Open note, its workout deleted: a sync's redraw takes the note away
    await ev(`i.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render(); await __wait(200); fns.showHistory(); await __wait(300); fns.addedOn({ cid: "n1", line: "Upper body", tail: " · 2 days", date: fns.today() }); await __wait(100); return true;`);
    out.o1 = { before: await ev(`return { up: !$("addedNote").hidden, open: fns.settingsPage().open };`) };
    await ev(`maps.clients.delete("n1"); fns.render(); await __wait(200); return true;`);
    out.o1.after = await ev(`return { up: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up"), open: fns.settingsPage().open };`);
    await ev(`fns.leaveSettings(); maps.trainings.set("w9", { id: "w9", clientId: "c1", title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] }); i.set({ view: { name: "client", id: window.__T } }); fns.render(); await __wait(200); fns.addedOn({ cid: "c1", line: "Push day", tail: " · today", id: "w9" }); await __wait(100); return true;`);
    out.o1b = { before: await ev(`return { up: !$("addedNote").hidden, go: $("addedGo").textContent };`) };
    await ev(`maps.trainings.delete("w9"); fns.render(); await __wait(200); return true;`);
    out.o1b.after = await ev(`return { up: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up") };`);
  } else if (SCENE === "r8-hist") {   // check round 8, O-2: Back from Show to History lands where History was, and her page under it where that was
    await ev(`const t0 = maps.trainings.get("t1"), d0 = new Date(); d0.setHours(12, 0, 0, 0);
      for (let k = 0; k < 30; k++) { const iso = fns.localIso(d0); maps.trainings.set("h" + k, { ...t0, id: "h" + k, title: "Session " + k, date: iso, completedAt: new Date(Date.now() - (k + 1) * 600e3).toISOString(), rows: t0.rows.map((r) => ({ ...r })) }); }   /* (all earlier today: the page's clock is the 1st of the month, and last month's group in History is folded) */
      for (let k = 0; k < 12; k++) { const d = new Date(d0); d.setDate(d.getDate() + 1 + k); maps.trainings.set("u" + k, { ...t0, id: "u" + k, title: "Plan " + k, date: fns.localIso(d), completedAt: null, rows: t0.rows.map((r) => ({ ...r })) }); }
      maps.trainings.delete("t1"); i.set({ view: { name: "client", id: "c1" }, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(300);
      window.scrollTo(0, Math.min(240, document.documentElement.scrollHeight - innerHeight)); await __wait(150); window.__under = window.scrollY; fns.openHistoryPage(); await __wait(400); return true;`);
    const target = await ev(`const rows = [...document.querySelectorAll("#histList li[data-tid]")]; const li = rows[rows.length - 3]; li.scrollIntoView({ block: "center" }); await __wait(200); return { tid: li.dataset.tid, y: window.scrollY, under: window.__under, rows: rows.length };`);
    out.target = target;
    await ev(`fns.openPreview(${JSON.stringify(target.tid)}); await __wait(600); return true;`);
    const self = process.argv[5] === "self";   // (round 9, Q-2) the copy to her own self: her page under History folds again on the way back
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient(self ? "c1" : "c2");
    await tapDay(await dayOf(10)); await tapDay(await dayOf(12)); await tap("#dpDone"); await sleep(600);
    out.before = await ev(`return { open: fns.settingsPage().open, y: window.scrollY, note: !$("addedNote").hidden };`);
    await tap("#addedGo"); await sleep(700);
    out.shown = await page();
    if (self) await ev(`window.scrollTo(0, 120); await __wait(150); return true;`);
    await tap("#back"); await sleep(700);
    out.back = { open: await ev(`return fns.settingsPage().open;`), y: await ev(`return window.scrollY;`) };
    await tap("#back"); await sleep(700);
    out.back2 = { ...(await page()), y: await ev(`return window.scrollY;`) };
  } else if (SCENE === "r9") {   // check round 9: R-2 a Text Size changed while the note shows fits it again; Q-3 a day eleven months on keeps its year; Q-1 the home indicator's room changing alone under the Unsaved changes bar
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";   // (Q-3 at this Text Size: its shortest forms)
    const state = () => ev(`const who = $("addedWho"), W = (n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().width; }, seen = (el) => [...el.childNodes].filter((x) => x.nodeType === 3 || getComputedStyle(x).position !== "absolute"), tl = $("addedWhat").querySelector(".an-t");
      return { who: seen(who).map((x) => x.textContent).join(""), short: who.classList.contains("an-short"), wrap: who.classList.contains("an-wrap"), over: seen(who).reduce((s, x) => s + W(x), 0) > who.getBoundingClientRect().width + 0.01, clip: who.scrollHeight > who.clientHeight + 1,
        tail: tl ? seen(tl).map((x) => x.textContent).join("") : null, tailOver: tl ? seen(tl).reduce((s, x) => s + W(x), 0) > tl.getBoundingClientRect().width + 0.01 : null, note: (() => { const r = $("addedNote").getBoundingClientRect(); return { l: +r.left.toFixed(1), r: +r.right.toFixed(1), h: +r.height.toFixed(1) }; })() };`);
    await ev(`const Y = +fns.today().slice(0, 4), { TEMPLATES_ID } = await import("/app/model.js"); window.__T = TEMPLATES_ID; maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.clients.set("k2", { id: "k2", name: "Emma Clark", first: "Emma", last: "Clark", unit: "lb", notes: { log: [] }, birthday: (Y - 9) + "-03-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c1" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } });
      maps.clients.set("c5", { id: "c5", name: "Liam Anderson", unit: "lb", notes: { log: [] } });
      document.documentElement.style.fontSize = ""; i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300);
      fns.addedOn({ cid: "c5", line: "Upper body", tail: " · 8 days", date: fns.today() }); await __wait(150); return true;`);
    out.r2 = { at16: await state() };
    await ev(`document.documentElement.style.fontSize = "24px"; await __wait(400); return true;`);   // as fitText does: the root's size alone, no resize
    out.r2.at24 = await state();
    const fresh = await ev(`fns.addedOff(); fns.addedOn({ cid: "c5", line: "Upper body", tail: " · 8 days", date: fns.today() }); await __wait(150); return true;`);
    out.r2.fresh = await state();
    // Q-3: eleven months on (in a year's December, a day of next November): its year stays in sight
    const far = await ev(`return fns.localIso((() => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 345); return d; })());`);
    await ev(`const { fmtDay } = await import("/app/util.js"); document.documentElement.style.fontSize = ${JSON.stringify(root ? root + "px" : "")}; fns.addedOff(); i.set({ view: { name: "client", id: window.__T } }); fns.render(); await __wait(250); fns.addedOn({ cid: "c1", line: "Week 1", tail: " · from " + fmtDay("${far}"), day: "${far}", date: fns.today() }); await __wait(150); return true;`);
    out.q3 = { far, ...(await state()) };
    // Q-1: a template with unsaved changes, the note up; the home indicator's room comes (34) with nothing else changed
    await ev(`fns.addedOff(); maps.trainings.set("tp", { id: "tp", clientId: window.__T, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); maps.trainings.get("tp").title = "Push day B"; const d = i.get().templateDraft; if (d) d.dirty = true; fns.render(); await __wait(300);
      fns.addedOn({ cid: "c1", line: "Push day B", tail: " · 2 days", date: fns.today() }); await __wait(200); return true;`);
    const foot = () => ev(`const bar = $("draftBar"), plus = [$("addExBtn"), $("addBtn")].find((b) => !b.hidden && b.getClientRects().length), n = $("addedNote"); return { bar: +bar.getBoundingClientRect().top.toFixed(1), barH: +bar.getBoundingClientRect().height.toFixed(1), plus: plus ? +plus.getBoundingClientRect().bottom.toFixed(1) : null, note: !n.hidden ? +n.getBoundingClientRect().bottom.toFixed(1) : null };`);
    out.q1 = { at0: await foot() };
    await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, bottom: 34, left: 0, right: 0 } }); await sleep(400);
    out.q1.at34 = await foot();
    await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, bottom: 0, left: 0, right: 0 } }); await sleep(400);
    out.q1.back0 = await foot();
  } else if (SCENE === "r10") {   // check round 10: T-3 the button and the words in its place keep one line each (320 wide, the largest Text Size: nothing moves as days are ticked and Repeat picked); S-1 a day of this year more than half a year away keeps its year
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    const m = () => ev(`const d = $("dpDone"), h = $("dpHint"), b = (d.hidden ? h : d), r = b.getBoundingClientRect(), g = $("dpGrid").getBoundingClientRect(), f = $("dpFoot").getBoundingClientRect(), lh = parseFloat(getComputedStyle(b).lineHeight) || parseFloat(getComputedStyle(b).fontSize) * 1.2;
      return { grid: +g.top.toFixed(1), foot: +f.height.toFixed(1), endH: $("dpEndRow").hidden ? 0 : +$("dpEndRow").getBoundingClientRect().height.toFixed(1), btnH: +r.height.toFixed(1), text: __vt(b), label: b.getAttribute("aria-label"), cut: b.scrollWidth > b.clientWidth + 1, hint: !h.hidden };`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    out.t3 = [await m()];
    const mo = await ev(`return fns.datePicker().month;`), last = await ev(`const [y, mm] = ${JSON.stringify(mo)}.split("-").map(Number); return ${JSON.stringify(mo)} + "-" + String(new Date(y, mm, 0).getDate()).padStart(2, "0");`);
    await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${last}"]'); if (b) b.scrollIntoView({ block: "nearest" }); await __wait(200); return true;`);
    out.t3.push(await m());
    await tapDay(last); out.t3.push(await m());
    const tapKept = async (key) => { const st = await ev(`const sh = document.querySelector("#datePick .sheet"), st = sh.scrollTop, b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${key.slice(0, 7)}"] button[data-day="${key}"]'); if (b) b.scrollIntoView({ block: "nearest" }); await __wait(150); return st;`); await tapDay(key); await ev(`document.querySelector("#datePick .sheet").scrollTop = ${st}; await __wait(150); return true;`); };   /* (v390: the Time row makes the pinned foot taller; a day under it, or above the sheet's top, is scrolled to, as a finger would, and the sheet put back where it was for the measures) */
    await tapKept(await dayOf(1)); await tapKept(await dayOf(2)); await repeatWeeks(8); out.t3.push(await m());
    await tap("#dpDone"); await sleep(600);   // (round 11, U-1) Copy 24 tapped: the copies, the note; then a package's Starts picker
    await ev(`fns.addedOff(); const c = maps.clients.get("c1"); c.plan = { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: fns.today() }; fns.openDatePicker({ clientId: "c1", title: "Starts", selected: fns.today(), range: { mode: "start", plan: c.plan, was: "" }, ok: () => true, onPick() {} }); await __wait(500); return true;`);
    out.u1 = await ev(`const d = $("dpDone"); return { up: !$("datePick").hidden, text: d.textContent, label: d.getAttribute("aria-label"), shown: !d.hidden };`);
    await ev(`fns.closeDatePicker(); return true;`); await sleep(300);
    // S-1: a day of this year more than half a year away (200 days back, or on, as the year allows)
    const far = await ev(`const t = fns.today(), y = t.slice(0, 4), d = (n) => { const x = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10) + n, 12); return fns.localIso(x); }; return [d(-200), d(200)].find((x) => x.slice(0, 4) === y) || null;`);
    out.s1 = { far };
    if (far) {
      await ev(`const { fmtDay } = await import("/app/util.js"), { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" }); fns.addedOff(); i.set({ view: { name: "client", id: TEMPLATES_ID } }); fns.render(); await __wait(250);
        fns.addedOn({ cid: "c1", line: "Week 1", tail: " · from " + fmtDay("${far}"), day: "${far}", date: fns.today() }); await __wait(150); return true;`);
      out.s1 = { far, ...(await ev(`const tl = $("addedWhat").querySelector(".an-t"), vt = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : getComputedStyle(x).position === "absolute" ? "" : vt(x)).join(""), rd = (el) => [...el.childNodes].map((x) => x.nodeType === 3 ? x.textContent : x.getAttribute("aria-hidden") === "true" ? "" : rd(x)).join(""); return { seen: vt(tl), read: rd(tl), what: $("addedWhat").textContent };`)) };
    }
  } else if (SCENE === "r12") {   // check round 12: W-1 a skipped or finished workout with no name and nothing in it takes one day; X-1 days ticked: a pull or a tap on the dim leaves them, Cancel closes; X-2 another year's day is heard with its year; W-2 Back to a workout whose record shut meanwhile lands on her page
    out.w1 = {};
    for (const [k, extra] of [["skipped", `skippedAt: new Date().toISOString(), skipReason: ""`], ["finished", `completedAt: new Date().toISOString()`], ["todo", ``]]) {
      await ev(`fns.closeDatePicker(); maps.trainings.set("e_${k}", { id: "e_${k}", clientId: "c1", title: "", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [], ${extra} }); i.set({ view: { name: "training", id: "e_${k}" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await toBob(`fns.copyWorkout("e_${k}"); return true;`);
      out.w1[k] = await ev(`const dp = fns.datePicker(); return dp ? { multi: !!dp.multi, foot: !$("dpFoot").hidden } : null;`);
      await ev(`fns.closeDatePicker(); return true;`); await sleep(250);
    }
    // X-1
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(10)); await tapDay(await dayOf(17));
    const sheet = await ev(`const r = document.querySelector("#datePick .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 14 };`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: sheet.x, y: sheet.y, id: 7 }] });
    for (let k = 1; k <= 16; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: sheet.x, y: sheet.y + k * 30, id: 7 }] }); await sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
    const x1st = () => ev(`const dp = fns.datePicker(), q = !$("whenBg").hidden ? $("whenPop").querySelector(".mtitle") : null; return { up: !$("datePick").hidden && !!dp, picks: dp && dp.multi ? dp.multi.picks.size : null, asked: q ? q.textContent : null };`);   /* (v389: Apple's question, "Yes ask if Apple asks") */
    out.x1 = { pulled: await x1st() };
    const dim = await ev(`const r = document.querySelector("#datePick .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.max(8, r.top - 40) };`);
    await sleep(500); await tapAt(dim); await sleep(600);
    out.x1.dimmed = await x1st();   // the tap only closes the question, the days kept
    await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true }); await sleep(500);   // (an iPad's window, the dim beside the card: a phone's card stands at the screen's very top since his ask of 28 Dec 2026, and shows none)
    const beside = await ev(`const e = document.elementFromPoint(40, 600); return e ? e.id : null;`); await tapAt({ x: 40, y: 600 }); await sleep(600); out.x1.dimAsks = { on: beside, ...(await x1st()) };   // a tap on the dim asks too
    await tapAt({ x: 40, y: 600 }); await sleep(600); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(500);
    // X-2: a day of last year in the months drawn
    out.x2 = await ev(`const y = new Date().getFullYear() + 1, b = document.querySelector('#dpGrid button[data-day^="' + y + '-"]');   /* next year's (last year's months are closed since his answer of 20 Dec 2026) */ return b ? { day: b.dataset.day, label: b.getAttribute("aria-label"), y } : null;`);
    await tap("#dpCancel"); await sleep(500); out.x1.xAsks = await x1st();   // the X asks
    await pickMenu("Discard Changes"); await sleep(500);
    out.x1.cancelled = await ev(`return { up: !$("datePick").hidden && !!fns.datePicker() };`);
    // W-2: a child's workout copied to Bob, Show, her record shut meanwhile, Back
    await ev(`const Y = +fns.today().slice(0, 4); maps.clients.set("k1", { id: "k1", name: "Leo Lee", first: "Leo", last: "Lee", unit: "lb", notes: { log: [] }, birthday: (Y - 8) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c1" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } });
      maps.trainings.set("kt1", { id: "kt1", clientId: "k1", title: "Kids circuit", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      fns.forceSwipe(true); i.set({ view: { name: "client", id: "k1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.go({ name: "training", id: "kt1" }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("kt1"); return true;`);
    await tapDay(await dayOf(11)); await tapDay(await dayOf(18)); await tap("#dpDone"); await sleep(600);
    await tap("#addedGo"); await sleep(700);
    out.w2 = { shown: await page() };
    await ev(`maps.clients.get("k1").choices = { child: { state: "declined", at: new Date().toISOString(), by: "parent", name: "Jane Smith" } }; return true;`);
    out.w2.label = await ev(`return $("backLabel").textContent;`);
    await tap("#back"); await sleep(700);
    out.w2.back = { ...(await page()), alert: await ev(`const a = document.querySelector("#askSheet:not([hidden]), .pa-sheet:not([hidden])"); return !!a;`) };
  } else if (SCENE === "r13") {   // check round 13, Y-1: an empty template's Use for client (the Templates list, its own page) takes one day
    await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); window.__T = TEMPLATES_ID; maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("te", { id: "te", clientId: TEMPLATES_ID, title: "", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] });
      maps.trainings.set("tf", { id: "tf", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      maps.trainings.set("tn", { id: "tn", clientId: TEMPLATES_ID, title: "", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [], template: { program: "My templates", phase: 0, stage: 0, n: 4 } });   // (round 14, AA-1) as the app makes them: numbered, "Workout 4"
      maps.trainings.set("tp0", { id: "tp0", clientId: TEMPLATES_ID, title: "Push day B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] });
      i.set({ view: { name: "client", id: TEMPLATES_ID }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    out.y1 = {};
    for (const id of ["te", "tf", "tn", "tp0"]) {
      const done = ev(`await fns.useForClient(${JSON.stringify(id)}); return true;`); await pickClient("c2"); await done; await sleep(400);
      out.y1["list_" + id] = await ev(`const dp = fns.datePicker(); return dp ? { multi: !!dp.multi } : null;`);
      await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    }
    for (const id of ["te", "tf"]) {   // its own page's Use for client
      await ev(`i.set({ view: { name: "training", id: ${JSON.stringify(id)} }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await tap("#useBtn"); await sleep(300);
      const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Bob")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600);
      out.y1["page_" + id] = await ev(`const dp = fns.datePicker(); return dp ? { multi: !!dp.multi } : null;`);
      await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    }
  } else if (SCENE === "r14") {   // check round 14, AB-2: a date selected is heard as repeating only while it repeats (Repeat back to Never; its repeat past the last month drawn)
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const mo = await ev(`return fns.datePicker().month;`), a = mo + "-03", b = mo + "-10";
    const label = (k) => ev(`const el = document.querySelector('#dpGrid button[data-day="${k}"]'); return el ? el.getAttribute("aria-label") : null;`);
    await tapDay(a); await repeatWeeks(2);
    out.ab2 = { both: await label(a), bLabel: await label(b) };
    await repeatTo("Never");   // (his redesign of 20 Dec 2026: no repeat is taken off on its own; Repeat back to Never)
    out.ab2.off = await label(a); out.ab2.done = await ev(`return $("dpDone").textContent;`);
    await ev(`fns.closeDatePicker(); return true;`); await sleep(300);
    // the last day drawn, Every Week 2 times: its repeat past the last month is made and said (check round 46, CE-4)
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const last = await ev(`const dp = fns.datePicker(), [yy, mm] = dp.months[dp.months.length - 1].split("-").map(Number); return fns.localIso(new Date(yy, mm, 0, 12));`), lm = last.slice(0, 7);
    await ev(`for (let k = 0; k < 24 && fns.datePicker().month !== ${JSON.stringify(lm)}; k++) { $("dpNext").click(); await __wait(30); } await __wait(700); return true;`);
    out.ab2.last = last; out.ab2.month = await ev(`return fns.datePicker().month;`);
    await tapDay(last); await repeatWeeks(2);
    out.ab2.lastLabel = await ev(`const el = document.querySelector('#dpGrid button[data-day="${last}"]'); return el ? { label: el.getAttribute("aria-label"), pressed: el.getAttribute("aria-pressed") } : null;`);
  } else if (SCENE === "r15") {   // check round 15: AC-1 a named workout with nothing in it (as an empty template's, "Workout 4") takes one day; AD-1 the several days start on today for the keyboard; AC-2 a template page's Use for client refused before the days open while an earlier pick's move waits
    out.ac1 = {};
    for (const [k, title] of [["numbered", "Workout 4"], ["named", "Upper body"]]) {
      await ev(`fns.closeDatePicker(); maps.trainings.set("n_${k}", { id: "n_${k}", clientId: "c1", title: ${JSON.stringify(title)}, date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [], fromTemplate: "x" }); i.set({ view: { name: "training", id: "n_${k}" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await toBob(`fns.copyWorkout("n_${k}"); return true;`);
      out.ac1[k] = await ev(`const dp = fns.datePicker(); return dp ? { multi: !!dp.multi } : null;`);
      await ev(`fns.closeDatePicker(); await __wait(250); return true;`);
    }
    // AD-1: the several days opened (Copy of a workout with something in it): the keyboard's place
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); await ev(`$("pickList").querySelector('button[data-id="c2"]').focus(); return true;`);   // Bob picked from the keyboard (round 29, BF-1: today takes the place only then)
      await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await opened; await sleep(500); }
    out.ad1 = await ev(`const a = document.activeElement, dp = fns.datePicker(); return { multi: !!(dp && dp.multi), day: a && a.dataset ? a.dataset.day || null : null, id: a ? a.id || null : null, today: fns.today(), month: dp ? dp.month : null };`);
    await ev(`fns.closeDatePicker(); await __wait(250); return true;`);
    // AC-2: a template with unsaved changes whose earlier pick's move waits (pendingGo): Use for client, a client: no days, the bar nudged
    await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); maps.trainings.get("tp").title = "Push day B"; const d = i.get().templateDraft; if (d) d.dirty = true; fns.render(); await __wait(300);
      i.set({ pendingGo: { next: { name: "client", id: "c2" }, back: false } }); return { draft: !$("draftBar").hidden };`);
    await tap("#useBtn"); await sleep(300);
    const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Jane")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(500);
    out.ac2 = await ev(`return { picker: !!fns.datePicker(), nudged: $("draftBar").classList.contains("nudge"), pending: !!i.get().pendingGo };`);
  } else if (SCENE === "r16" || SCENE === "r16-today") {   // check round 16: AE-1 a record emptied on his other device meanwhile takes one day; AF-2 refused at Use for client itself; AF-5 the days described by their hint; AF-4 Repeat's menu scrolls on a short screen; AF-6 a finger over the days scrolls the sheet; AF-1 (r16-today, the clock set late in a month) the keyboard's place on today clear of the pinned foot
    const sheetBox = () => ev(`const s = document.querySelector("#datePick .sheet"); return { top: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight) };`);
    if (SCENE === "r16-today") {
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      const row = () => ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      // (round 17, AG-2) by a mouse: the sheet opens at its top
      { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await row(); if (pt) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); } await opened; await sleep(600); }
      out.ag2 = await ev(`const s = document.querySelector("#datePick .sheet"); return { up: !!fns.datePicker(), top: Math.round(s.scrollTop) };`);
      await ev(`fns.closeDatePicker(); await __wait(400); return true;`);
      // (round 16, AF-1) by the keyboard: Enter on Bob's row; today takes the keyboard's place, clear of the foot
      { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); if (b) b.focus(); return !!b;`); await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await opened; await sleep(600); }
      out.af1 = await ev(`const a = document.activeElement, f = $("dpFoot").getBoundingClientRect(), r = a && a.getBoundingClientRect ? a.getBoundingClientRect() : null; return { today: fns.today(), day: a && a.dataset ? a.dataset.day || null : null, bottom: r ? +r.bottom.toFixed(1) : null, footTop: +f.top.toFixed(1), pinned: getComputedStyle($("dpFoot")).position };`);
      out.errors = await p.evalJs("window.__errs");
      return out;
    }
    // AE-1 (Copy): two days ticked, the workout emptied meanwhile, then the button: one copy, opened
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    out.af5 = { multi: await ev(`return document.querySelector("#datePick .sheet").getAttribute("aria-describedby");`) };
    await tapDay(await dayOf(12)); await tapDay(await dayOf(19));
    await ev(`const w = maps.trainings.get("t1"); maps.trainings.set("t1", { ...w, rows: [] }); return true;`);
    await tap("#dpDone"); await sleep(900);
    out.ae1 = { copy: await ev(`const v = i.get().view, made = [...maps.trainings.values()].filter((t) => t.clientId === "c2"); return { made: made.length, view: v.name, opened: v.name === "training" && made.some((t) => t.id === v.id) };`) };
    // AE-1 (Use, its own page): the client list open, the template emptied meanwhile, then a client: one day
    await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await tap("#useBtn"); await sleep(300);
    await ev(`const T = maps.trainings.get("tp"); maps.trainings.set("tp", { ...T, rows: [] }); return true;`);
    { const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Bob")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600); }
    out.ae1.use = await ev(`const dp = fns.datePicker(); return dp ? { multi: !!dp.multi } : null;`);
    await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    out.af5.one = await ev(`fns.openDatePicker({ clientId: "c1", title: "Move To", selected: fns.today(), onPick() {} }); await __wait(400); const v = document.querySelector("#datePick .sheet").getAttribute("aria-describedby"); fns.closeDatePicker(); await __wait(300); return v;`);
    // AF-2: an earlier pick's move waits (pendingGo) with unsaved changes: Use for client refused at once, the list not opening
    await ev(`maps.trainings.set("tp", { ...maps.trainings.get("tp"), title: "Push day B", rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); const d = i.get().templateDraft; if (d) d.dirty = true; fns.render(); await __wait(300); $("usePick").hidden = true; $("draftBar").classList.remove("nudge"); i.set({ pendingGo: { next: { name: "client", id: "c2" }, back: false } }); return true;`);
    await tap("#useBtn"); await sleep(400);
    out.af2 = await ev(`return { list: !$("usePick").hidden, nudged: $("draftBar").classList.contains("nudge"), picker: !!fns.datePicker(), pending: !!i.get().pendingGo };`);
    await ev(`i.set({ pendingGo: null }); $("draftBar").classList.remove("nudge"); return true;`); await tap("#useBtn"); await sleep(300);   // (round 17, AG-1) the list open, then a move waits: Use closes the list, and again refuses
    await ev(`i.set({ pendingGo: { next: { name: "client", id: "c2" }, back: false } }); return true;`);
    out.ag1 = { open: await ev(`return !$("usePick").hidden;`) };
    await tap("#useBtn"); await sleep(300);
    out.ag1.closed = await ev(`return { list: !$("usePick").hidden, nudged: $("draftBar").classList.contains("nudge") };`);
    await tap("#useBtn"); await sleep(300);
    out.ag1.again = await ev(`return { list: !$("usePick").hidden, nudged: $("draftBar").classList.contains("nudge") };`);
    await ev(`i.set({ pendingGo: null }); const d = i.get().templateDraft; if (d) d.dirty = false; return true;`);
    // AF-4 and AF-6, measured at this size: Repeat's menu reaches its last row, "Every Month"; a finger dragged up over the days scrolls the sheet
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); maps.trainings.set("t1", { ...maps.trainings.get("t1"), rows: [{ id: "a", label: "1", name: "Bench Press", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(5));
    const before = await sheetBox(), grid = await ev(`const r = $("dpGrid").getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.min(innerHeight - 20, r.top + 200) };`);   // a point on the days, on the screen
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: grid.x, y: grid.y, id: 9 }] }); await sleep(30);
    for (let k = 1; k <= 10; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: grid.x, y: grid.y - k * 15, id: 9 }] }); await sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
    out.af6 = { before, after: await sheetBox() };
    // (round 17, AH-1) Bob with a workout on most days: a drag that starts on a chip scrolls the sheet too
    await ev(`fns.closeDatePicker(); const d0 = new Date(); d0.setHours(12, 0, 0, 0); for (let k = -10; k < 40; k++) { const d = new Date(d0); d.setDate(d.getDate() + k); maps.trainings.set("b" + k, { id: "b" + k, clientId: "c2", title: "Legs", date: fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r", label: "1", name: "Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); } await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    { const chip = await ev(`const c = [...document.querySelectorAll("#dpGrid .day-ev")].find((x) => { const r = x.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight - 30 && r.width > 10; }); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`), b0 = await sheetBox();
      if (chip) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: chip.x, y: chip.y, id: 11 }] }); await sleep(30); for (let k = 1; k <= 10; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: chip.x, y: chip.y - k * 15, id: 11 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600); }
      out.ah1 = { chip: !!chip, before: b0, after: await sheetBox() }; }
    await ev(`fns.closeDatePicker(); await __wait(300); return true;`); await toBob(`fns.copyWorkout("t1"); return true;`); out.reopen = await sheetBox(); await tapDay(await dayOf(5));   // (round 17) opened again after a scroll: at its top
    await ev(`document.querySelector("#datePick .sheet").scrollTop = 1e6; await __wait(200); return true;`);
    await tap("#dpRepBtn"); await sleep(500);
    out.af4 = await ev(`const pop = $("whenPop"), row = [...pop.querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Month"); if (!row) return null; const s = getComputedStyle(pop), sc = /^(auto|scroll)$/.test(s.overflowY); row.scrollIntoView({ block: "nearest" }); await __wait(150); const r = row.getBoundingClientRect(); return { scrolls: sc, rowTop: +r.top.toFixed(1), rowBottom: +r.bottom.toFixed(1), vh: innerHeight };`);
  } else if (SCENE === "r18") {   // check round 18, AI-1: a template's own page, Use for client, a client's row clicked: a press on Repeat as the days come up (a double press's second) opens no menu; a press after it does (that list swallows nothing, as Copy's own list does)
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    { const u = await mid("#useBtn"); await click(u); await sleep(400); }
    { const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Bob")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await click(pt);
      const rep = await mid("#dpRepBtn"); if (rep) await click(rep); await sleep(200);
      out.ai1 = { days: !!(await ev(`return fns.datePicker();`)), multi: !!(await ev(`const dp = fns.datePicker(); return dp && dp.multi;`)), early: await ev(`return !$("whenBg").hidden;`) }; }
    await ev(`if (!$("whenBg").hidden) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(450); return true;`);
    { const rep = await mid("#dpRepBtn"); if (rep) await click(rep); await sleep(400); out.ai1.later = await ev(`return !$("whenBg").hidden;`); }
  } else if (SCENE === "r19") {   // check round 19: AL-1 a press on the month arrow as the days come up (a double press's second) turns no month; AL-2 VoiceOver hears the whole words of the line and the hint where shorter ones are in sight; AL-3 a touch on the days with Repeat's menu up closes the menu and slides nothing
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    // AL-1 (no Text Size change yet)
    { const u = await mid("#useBtn"); await click(u); await sleep(400); }
    { const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Bob")); if (!b) return null; b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await click(pt);
      const nx = await mid("#dpNext"); if (nx) await click(nx); await sleep(700);
      out.al1 = { month: await ev(`const dp = fns.datePicker(); return dp ? dp.month : null;`), today: await ev(`return fns.today().slice(0, 7);`) }; }
    { const nx = await mid("#dpNext"); if (nx) await click(nx); await sleep(800); out.al1.later = await ev(`const dp = fns.datePicker(); return dp ? dp.month : null;`); }
    await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    // AL-3: Repeat's menu up, a finger drags sideways on the days
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(9)); await tap("#dpRepBtn"); await sleep(500);
    out.al3 = { menu: await ev(`return !$("whenBg").hidden;`), month: await ev(`return fns.datePicker().month;`) };
    { const g = await ev(`const r = $("dpGrid").getBoundingClientRect(); for (const fy of [0.15, 0.3, 0.45, 0.6]) for (const fx of [0.5, 0.3, 0.7, 0.15, 0.85]) { const x = r.left + r.width * fx, y = Math.min(innerHeight - 10, r.top + r.height * fy); const el = document.elementFromPoint(x, y); if (el && $("dpGrid").contains(el)) return { x, y }; } return { x: r.left + 20, y: r.top + 20 };`);   // a point on the days the menu does not cover
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: g.x, y: g.y, id: 21 }] }); await sleep(30);
      for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: g.x - k * 25, y: g.y, id: 21 }] }); await sleep(16); }
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800); }
    out.al3.after = { menu: await ev(`return !$("whenBg").hidden;`), month: await ev(`return fns.datePicker().month;`) };
    await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    // AL-2: at this Text Size, the hint and the line: the whole words for VoiceOver
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(300); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    out.al2 = { hint: await ev(`return { seen: __vt($("dpHint")), read: __rd($("dpHint")) };`) };
    for (const n of [20, 21, 22, 23, 24]) { const k = await dayOf(n); await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); if (b) b.scrollIntoView({ block: "center" }); await __wait(150); return true;`); await tapDay(k); }
    out.al2.line = await ev(`return { seen: __vt($("dpLine")), read: __rd($("dpLine")) };`);
  } else if (SCENE === "r20") {   // check round 20, AM-1: a Mac, Repeat's menu up, two fingers swipe sideways on the days: the menu closes and no month slides under it
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(600); }
    { const d = await ev(`const k = fns.datePicker().month + "-09", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(d); await sleep(300); }
    { const rb = await mid("#dpRepBtn"); await click(rb); await sleep(500); }
    out.am1 = { menu: await ev(`return !$("whenBg").hidden;`), month: await ev(`return fns.datePicker().month;`) };
    const g = await ev(`const r = $("dpGrid").getBoundingClientRect(); for (const fy of [0.15, 0.3, 0.45]) for (const fx of [0.2, 0.35, 0.5]) { const x = r.left + r.width * fx, y = r.top + r.height * fy; const el = document.elementFromPoint(x, y); if (el && $("dpGrid").contains(el)) return { x, y }; } return { x: r.left + 30, y: r.top + 30 };`);
    for (let k = 0; k < 24; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: g.x, y: g.y, deltaX: 18, deltaY: 0 }); await sleep(16); }
    await sleep(900);
    out.am1.after = { menu: await ev(`return !$("whenBg").hidden;`), month: await ev(`return fns.datePicker().month;`) };
  } else if (SCENE === "r21") {   // check round 21, AO-1: a finger on the note as its 5 seconds run out keeps it until the lift (Show shows); a press on its words starts its seconds again at the lift
    const touch = async (pt, ms) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 31 }] }); await sleep(ms); const mid = await ev(`return { note: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up") };`); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return mid; };
    const noteUp = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); window.__t0 = performance.now(); await __wait(50); return true;`); };
    const until = async (ms) => { const el = await ev(`return performance.now() - window.__t0;`); if (ms > el) await sleep(ms - el); };
    await ev(`maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); return true;`);
    await noteUp(); const go = await mid("#addedGo"); await until(4800);
    out.ao1 = { during: await touch(go, 450) }; await sleep(600);
    out.ao1.after = await ev(`const v = i.get().view; return { view: v.name + "/" + v.id, tab: i.get().tab, note: !$("addedNote").hidden };`);
    const state = () => ev(`return { note: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up"), tab: i.get().tab, ms: Math.round(performance.now() - window.__t0) };`);
    // a press on the words, slid off before the lift (round 6's K-1: it stays): held while pressed, its seconds again from the lift
    await noteUp(); const who = await mid("#addedWho"); await until(4800);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: who.x, y: who.y, id: 32 }] }); await sleep(450);
    out.ao1.slid = { held: await state() };
    for (let k = 1; k <= 6; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: who.x, y: who.y - k * 30, id: 32 }] }); await sleep(30); }
    await sleep(300); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(200);
    out.ao1.slid.lifted = await state(); await sleep(5300); out.ao1.slid.later = await state();
    // AP-1: a tap on the words (where a tab was) takes it away, her tab bar back; a double tap's second is eaten
    await noteUp(); await sleep(800); const w2 = await mid("#addedWho");
    out.ap1 = { before: await state() }; await tapAt(w2); await tapAt(w2); out.ap1.after = await state();
  } else if (SCENE === "r21-mac") {   // check round 21, AP-1 on a Mac (a mouse): a note that comes up under a resting pointer goes after its seconds; one the mouse is brought to waits until it leaves; a click on its words takes it away
    const mouse = (type, pt, extra = {}) => p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, ...extra });
    const state = () => ev(`return { note: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up"), tab: i.get().tab, ms: Math.round(performance.now() - window.__t0) };`);
    const noteUp = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); window.__t0 = performance.now(); await __wait(50); return true;`); };
    const until = async (ms) => { const el = await ev(`return performance.now() - window.__t0;`); if (ms > el) await sleep(ms - el); };
    await ev(`maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); return true;`);
    await noteUp(); await sleep(200); const bar = await mid("#addedNote"); await ev(`fns.addedOff(); return true;`); await sleep(300);   // where the note comes up over her page (v389: just above her tab bar, the owner's idea; it took the tab bar's own box)
    await mouse("mouseMoved", bar); await sleep(100);   // the pointer resting there as it comes up (where Copy was clicked), then a drift of a point
    await noteUp(); await sleep(300); await mouse("mouseMoved", { x: bar.x + 1, y: bar.y }); await sleep(200);
    out.rest = { up: await state() }; await until(5400); out.rest.later = await state();
    const away = { x: bar.x, y: bar.y - 300 };   // the mouse brought to it from outside: it waits while on it, then goes after its seconds once it leaves
    await mouse("mouseMoved", away); await sleep(100); await noteUp(); await sleep(500);
    for (let k = 1; k <= 5; k++) { await mouse("mouseMoved", { x: bar.x, y: away.y + (bar.y - away.y) * k / 5 }); await sleep(30); }
    await until(6500); out.brought = { held: await state() };
    await mouse("mouseMoved", away); await sleep(300); out.brought.left = await state(); await sleep(5300); out.brought.later = await state();
    await noteUp(); await sleep(500); const w = await mid("#addedWho"); await mouse("mouseMoved", w); await sleep(100);   // a click on its words takes it away
    await mouse("mousePressed", w, { button: "left", clickCount: 1 }); await mouse("mouseReleased", w, { button: "left", clickCount: 1 }); await sleep(200);
    out.click = await state();
  } else if (SCENE === "r22") {   // check round 22 on a phone: AQ-3 a slow double press on Copy (its second begun in the eaten window, lifted after it) leaves the note that came up under it; AQ-4 two fingers in the eaten window, one on the note: its seconds run again at the lift
    const state = () => ev(`return { note: !$("addedNote").hidden, ms: Math.round(performance.now() - (window.__t0 || 0)) };`);
    const touchAt = async (pts, ms) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    const copyTwo = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`); await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(9)); await tapDay(await dayOf(11)); await sleep(400); return mid("#dpDone"); };
    { const d = await copyTwo(); await touchAt([{ x: d.x, y: d.y, id: 41 }], 40); await sleep(170);
      out.aq3 = { hit: await ev(`const el = document.elementFromPoint(${d.x}, ${d.y}); return !!el && $("addedNote").contains(el) && !$("addedGo").contains(el);`) };
      await touchAt([{ x: d.x, y: d.y, id: 42 }], 280); await sleep(250); out.aq3.after = await state(); }
    { const d = await copyTwo(); await touchAt([{ x: d.x, y: d.y, id: 43 }], 40); await sleep(80); const w = await mid("#addedWho");
      await touchAt([{ x: w.x, y: w.y, id: 51 }, { x: 200, y: 300, id: 52 }], 300); await ev(`window.__t0 = performance.now(); return true;`);
      await sleep(300); out.aq4 = { lifted: await state() }; await sleep(5400); out.aq4.later = await state(); }
  } else if (SCENE === "r22-mac") {   // check round 22 on a Mac (a mouse): AR-1/AQ-1 a note that came up under a resting pointer is held once the pointer is moved over it onto Show, and Show shows; AQ-2 a press on Show taken back (slid off the note, let go there) runs its seconds again
    const mouse = (type, pt, extra = {}) => p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, ...extra });
    const state = () => ev(`const v = i.get().view; return { note: !$("addedNote").hidden, view: v.name + "/" + v.id, tab: i.get().tab, ms: Math.round(performance.now() - window.__t0) };`);
    const noteUp = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); window.__t0 = performance.now(); await __wait(50); return true;`); };
    const until = async (ms) => { const el = await ev(`return performance.now() - window.__t0;`); if (ms > el) await sleep(ms - el); };
    await ev(`maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); return true;`);
    const bar = await mid("#tabbar"); await noteUp(); const goAt = await mid("#addedGo"); await ev(`fns.addedOff(); return true;`);
    await mouse("mouseMoved", bar); await sleep(100); await noteUp(); await sleep(200); await mouse("mouseMoved", { x: bar.x + 1, y: bar.y });
    await until(3500); for (let k = 1; k <= 8; k++) { await mouse("mouseMoved", { x: bar.x + (goAt.x - bar.x) * k / 8, y: bar.y + (goAt.y - bar.y) * k / 8 }); await sleep(25); }
    await until(5600); out.ar1 = { held: await state() };
    await mouse("mousePressed", goAt, { button: "left", clickCount: 1 }); await mouse("mouseReleased", goAt, { button: "left", clickCount: 1 }); await sleep(600); out.ar1.after = await state();
    await mouse("mouseMoved", goAt); await sleep(100); await noteUp(); await sleep(400);
    await mouse("mousePressed", goAt, { button: "left", clickCount: 1 }); await sleep(100);
    for (let k = 1; k <= 6; k++) { await mouse("mouseMoved", { x: goAt.x, y: goAt.y - k * 40 }, { button: "left", buttons: 1 }); await sleep(25); }
    await mouse("mouseReleased", { x: goAt.x, y: goAt.y - 240 }, { button: "left", clickCount: 1 }); await ev(`window.__t0 = performance.now(); return true;`);
    await sleep(300); out.aq2 = { lifted: await state(), focusIn: await ev(`return $("addedNote").contains(document.activeElement);`) }; await sleep(5400); out.aq2.later = await state();
  } else if (SCENE === "r23") {   // check round 23 on a phone, AS-1: a slow double press on Copy whose second lands on Show shows nothing; a slow double tap on the note's words over her page switches nothing on the tab bar under it
    const state = () => ev(`const v = i.get().view; return { note: !$("addedNote").hidden, view: v.name + "/" + v.id, tab: i.get().tab };`);
    const touchAt = async (pts, ms) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    const box = (id) => ev(`const r = $(${JSON.stringify(id)}).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom };`);
    const copyTwo = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`); await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(9)); await tapDay(await dayOf(11)); await sleep(400); return mid("#dpDone"); };
    let g; { const d = await copyTwo(); await touchAt([{ x: d.x, y: d.y, id: 71 }], 40); await sleep(400); g = await box("addedGo"); }   // where Show comes up after Copy
    { await copyTwo(); const b = await box("dpDone"), at = { x: (Math.max(g.l, b.l) + Math.min(g.r, b.r)) / 2, y: (Math.max(g.t, b.t) + Math.min(g.b, b.b)) / 2 };
      out.as1 = { onDone: await ev(`const el = document.elementFromPoint(${at.x}, ${at.y}); return !!el && $("dpDone").contains(el);`) };
      await touchAt([{ x: at.x, y: at.y, id: 72 }], 40); await sleep(170);
      out.as1.onShow = await ev(`const el = document.elementFromPoint(${at.x}, ${at.y}); return !!el && $("addedGo").contains(el);`);
      await touchAt([{ x: at.x, y: at.y, id: 73 }], 280); await sleep(400); out.as1.after = await state(); }
    { await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); await __wait(800); return true;`);
      const w = await mid("#addedWho"); await touchAt([{ x: w.x, y: w.y, id: 74 }], 40); await sleep(170);
      out.as1b = { under: await ev(`const el = document.elementFromPoint(${w.x}, ${w.y}); return !!el && $("tabbar").contains(el);`) };
      await touchAt([{ x: w.x, y: w.y, id: 75 }], 280); await sleep(400); out.as1b.after = await state(); }
  } else if (SCENE === "r23-mac") {   // check round 23 on a Mac: AS-2 a Control-click on the note holds nothing (its menu keeps the lift); AS-3 a press begun beside Show and let go on Show leaves the note
    const mouse = (type, pt, extra = {}) => p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, ...extra });
    const state = () => ev(`const v = i.get().view; return { note: !$("addedNote").hidden, view: v.name + "/" + v.id, tab: i.get().tab };`);
    const noteUp = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); await __wait(50); return true;`); };
    const glide = async (a, b, n = 5) => { for (let k = 1; k <= n; k++) { await mouse("mouseMoved", { x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }); await sleep(30); } };
    await ev(`maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); return true;`);
    const bar = await mid("#tabbar"), away = { x: bar.x, y: bar.y - 300 };
    await mouse("mouseMoved", away); await sleep(100); await noteUp(); await sleep(300); const w = await mid("#addedWho");
    await glide(away, w); await mouse("mousePressed", w, { button: "left", buttons: 1, clickCount: 1, modifiers: 2 }); await sleep(300);   // Control-click: no release (the Mac's menu keeps it)
    await glide(w, away); await sleep(300); out.as2 = { left: await state() }; await sleep(5400); out.as2.later = await state();
    await mouse("mouseReleased", away, { button: "left", clickCount: 1 }); await sleep(200);
    await noteUp(); await sleep(300);
    const go = await ev(`const r = $("addedGo").getBoundingClientRect(); return { l: r.left, t: r.top, b: r.bottom };`), gap = { x: go.l - 3, y: (go.t + go.b) / 2 }, on = { x: go.l + 8, y: (go.t + go.b) / 2 };
    out.as3 = { gapHit: await ev(`const el = document.elementFromPoint(${gap.x}, ${gap.y}); return el ? el.id : null;`) };
    await glide(away, gap, 6); await mouse("mousePressed", gap, { button: "left", buttons: 1, clickCount: 1 }); await sleep(60);
    await mouse("mouseMoved", on, { button: "left", buttons: 1 }); await sleep(60); await mouse("mouseReleased", on, { button: "left", clickCount: 1 }); await sleep(400);
    out.as3.after = await state();
  } else if (SCENE === "r24") {   // check round 24 on a phone, a slow double press (its second begun in the eaten window at the same place, let go after it): AU-2 on Copy's end over her page lands nothing on the round + under it; AU-1 on Show switches no tab on the page it brings; on a template's Open opens no Skip question on the new workout
    const state = () => ev(`const v = i.get().view; return { note: !$("addedNote").hidden, view: v.name + "/" + v.id, tab: i.get().tab, skip: !$("skipSheet").hidden, jane: [...maps.trainings.values()].filter((t) => t.clientId === "c1").length };`);
    const touchAt = async (pt, ms, id) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    await p.evalJs(`(() => { window.__reached = []; document.addEventListener("click", (e) => { if (e.isTrusted) window.__reached.push(((e.target.closest && e.target.closest("[id]")) || e.target).id || e.target.tagName); }); return true; })()`);   // the clicks that reached the page (an eaten one never bubbles)
    const slow = async (pt, a, b) => { await ev(`window.__reached = []; return true;`); await touchAt(pt, 40, a); await sleep(170); const hit = await ev(`const el = document.elementFromPoint(${pt.x}, ${pt.y}); return el ? (el.closest("[id]") || el).id : null;`); await touchAt(pt, 280, b); await sleep(700); return { hit, reached: await ev(`return window.__reached;`) }; };
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c2"); await tapDay(await dayOf(9)); await tapDay(await dayOf(11)); await sleep(400);
    const d = await ev(`const r = $("dpDone").getBoundingClientRect(); return { x: r.right - 46, y: r.top + r.height / 2 };`);
    out.au2 = { before: await state() }; out.au2.hit = await slow(d, 81, 82); out.au2.after = await state();
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); await __wait(600); return true;`);
    const g = await mid("#addedGo"); out.au1 = { hit: await slow(g, 83, 84), after: await state() };
    await ev(`fns.addedOff(); const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "client", id: TEMPLATES_ID } }); fns.render(); await __wait(300); return true;`);
    const used = ev(`await fns.useForClient("tp"); return true;`); await sleep(450); await pickClient("c1"); await tapDay(await dayOf(23)); await sleep(300); await tap("#dpDone"); await used; await sleep(700);
    const o = await mid("#addedGo"); out.open = { words: await ev(`return $("addedGo").textContent;`), hit: await slow(o, 85, 86), after: await state() };
    out.open.page = await ev(`const v = i.get().view, w = maps.trainings.get(v.id); return { rows: w ? (w.rows || []).length : null, sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), field: !!(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) };`);
  } else if (SCENE === "r25-mac") {   // check round 25 on a Mac: AW-1 a tablet pen's side button on the note holds nothing (its menu keeps the release); VoiceOver's focus on Show (no key the page hears, no press) holds the note until it leaves
    const state = () => ev(`return { note: !$("addedNote").hidden, anUp: document.body.classList.contains("an-up") };`);
    const noteUp = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); await __wait(50); return true;`); };
    await ev(`maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb", notes: { log: [] } }); return true;`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y: 200 }); await noteUp(); await sleep(300);
    const w = await mid("#addedWho");
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: w.x, y: w.y, button: "right", buttons: 2, clickCount: 1, pointerType: "pen" }); await sleep(300);   // no release: the Mac's menu keeps it
    for (const y of [400, 200]) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y }); await sleep(30); }   // the mouse (Chrome's driver moved it with the pen) away from the note
    await sleep(5400); out.aw1 = await state();
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 200, y: 200, button: "right", buttons: 0, clickCount: 1, pointerType: "pen" }); await sleep(200);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 200, y: 200 }); await noteUp(); await sleep(300); await ev(`$("addedGo").focus(); return true;`); await sleep(5800);
    out.vo = { held: await state() }; await ev(`document.activeElement.blur(); return true;`); await sleep(300); out.vo.left = await state(); await sleep(5300); out.vo.later = await state();
  } else if (SCENE === "r26") {   // check round 26, AY-1: a finger held on Show over a second, begun in the eaten window after Copy (Chrome focuses Show at the lift): the note goes on time after the lift
    const state = () => ev(`return { note: !$("addedNote").hidden, focus: !!document.activeElement && $("addedNote").contains(document.activeElement) };`);
    const touchAt = async (pts, ms) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    const box = (id) => ev(`const r = $(${JSON.stringify(id)}).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom };`);
    const copyTwo = async () => { await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`); await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(9)); await tapDay(await dayOf(11)); await sleep(400); return mid("#dpDone"); };
    let g; { const d = await copyTwo(); await touchAt([{ x: d.x, y: d.y, id: 76 }], 40); await sleep(400); g = await box("addedGo"); }
    await copyTwo(); const b = await box("dpDone"), at = { x: (Math.max(g.l, b.l) + Math.min(g.r, b.r)) / 2, y: (Math.max(g.t, b.t) + Math.min(g.b, b.b)) / 2 };
    await touchAt([{ x: at.x, y: at.y, id: 77 }], 40); await sleep(180); await touchAt([{ x: at.x, y: at.y, id: 78 }], 1200); await sleep(300);
    out.ay1 = { lifted: await state() }; await sleep(5300); out.ay1.later = await state();
  } else if (SCENE === "r27") {   // check round 27, BB-1: Show over her own page (a copy from the preview to her, two days) moves only the week: her package line stays where it was
    const pct = `const bar = document.getElementById("planBar"); return bar && !bar.hidden && bar.getClientRects().length ? Math.round(1000 * bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width) / 10 : null;`;
    await ev(`__seed({ view: "client", c: { plan: { id: "p10", name: "10 sessions", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4 } } }); await __wait(1500); return true;`);
    out.settled = await ev(pct);
    await ev(`fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c1");
    await tapDay(await dayOf(22)); await tapDay(await dayOf(24)); await tap("#dpDone"); await sleep(700);
    out.before = await ev(pct);
    await ev(`window.__w = []; const bar = document.getElementById("planBar"), t0 = performance.now(); const f = () => { if (performance.now() - t0 > 700) return; window.__w.push(Math.round(1000 * bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width) / 10); requestAnimationFrame(f); }; requestAnimationFrame(f); return true;`);
    await tap("#addedGo"); await sleep(900);
    out.frames = await ev(`return window.__w.filter((x, k, a) => k === 0 || x !== a[k - 1]);`); out.shown = await page();
  } else if (SCENE === "r27-mac") {   // check round 27, BA-1 on his Mac: a slow double click on Copy (its second 420 ms after the first, a double click to macOS, past the eaten window) lands on the note's words and leaves the note
    const click = async (pt, n) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: n }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: n }); };
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt, 1); await opened; await sleep(600); }
    for (const n of [22, 24]) { const pt = await ev(`const k = fns.datePicker().month + "-${n}", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt, 1); await sleep(500); }
    const d = await mid("#dpDone"); await click(d, 1); await sleep(420);
    out.ba1 = { hit: await ev(`const el = document.elementFromPoint(${d.x}, ${d.y}); return !!el && $("addedNote").contains(el) && !$("addedGo").contains(el);`), up: await ev(`return !$("addedNote").hidden;`) };
    await click(d, 2); await sleep(300); out.ba1.after = await ev(`return !$("addedNote").hidden;`);
  } else if (SCENE === "r28-mac") {   // check round 28 on his Mac, a slow double click (its second 420 ms after the first, a double click to macOS, past the eaten window): BC-1 on Copy, at Show's spot or at a part of the button the note leaves bare, lands on nothing and leaves the note; BC-2 on the note's words over her page switches no tab
    const click = async (pt, n) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: n }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: n }); };
    const state = () => ev(`const v = i.get().view; return { note: !$("addedNote").hidden, view: v.name + "/" + v.id, tab: i.get().tab, bob: [...maps.trainings.values()].filter((t) => t.clientId === "c2").length };`);
    const copyTwo = async () => { await ev(`fns.addedOff(); for (const [k, t] of [...maps.trainings]) if (t.clientId === "c2") maps.trainings.delete(k); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt, 1); await opened; await sleep(600);
      for (const n of [22, 24]) { const q = await ev(`const k = fns.datePicker().month + "-${n}", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q, 1); await sleep(500); }
      return ev(`const r = $("dpDone").getBoundingClientRect(); return { l: r.left, r: r.right, y: r.top + r.height / 2 };`); };
    let show; { const d = await copyTwo(); await click({ x: (d.l + d.r) / 2, y: d.y }, 1); await sleep(500); show = await mid("#addedGo"); }   // where Show comes up
    out.bc1 = {};
    for (const [name, at] of [["show", (d) => ({ x: show.x, y: d.y })], ["bare", (d) => ({ x: d.l + 12, y: d.y })]]) {
      const d = await copyTwo(), pt = at(d); await click(pt, 1); await sleep(420);
      const hit = await ev(`const el = document.elementFromPoint(${pt.x}, ${pt.y}); return el ? ((el.closest("[id]") || el).id || el.tagName) : null;`);
      await click(pt, 2); await sleep(500); out.bc1[name] = { hit, after: await state() }; }
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.addedOn({ cid: "c2", line: "Upper body", tail: " · 2 days", date: fns.today(), home: "c1" }); await __wait(600); return true;`);
    const w = await mid("#addedWho"); await click(w, 1); await sleep(420); out.bc2 = { under: await ev(`const el = document.elementFromPoint(${w.x}, ${w.y}); return !!el && $("tabbar").contains(el);`) }; await click(w, 2); await sleep(500); out.bc2.after = await state();
  } else if (SCENE === "r29" || SCENE === "r29-mac") {   // check round 29: BE-1 (his Mac) a slow double click on Copy at the round +'s spot moves no focus to it (a Space then made a workout); BE-2 a click or tap at Show's spot just after the note that came up under it went lands on nothing (it opened her tab)
    const mac = SCENE === "r29-mac";
    const press = async (pt, n = 1) => { if (mac) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: n }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: n }); } else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 95 + n }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } };
    const state = () => ev(`const v = i.get().view; return { note: !$("addedNote").hidden, view: v.name + "/" + v.id, tab: i.get().tab, jane: [...maps.trainings.values()].filter((t) => t.clientId === "c1").length, focus: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null };`);
    const box = (id) => ev(`const el = $(${JSON.stringify(id)}); if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    const copyTwo = async () => { await ev(`fns.addedOff(); for (const [k, t] of [...maps.trainings]) if (t.clientId === "c2") maps.trainings.delete(k); document.activeElement && document.activeElement.blur && document.activeElement.blur(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.openPreview("t1"); await __wait(600); return true;`);
      await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c2"); await tapDay(await dayOf(22)); await tapDay(await dayOf(24)); await sleep(400);
      await ev(`window.__shown = 0; const n = $("addedNote"); new MutationObserver(() => { if (!n.hidden && !window.__shown) window.__shown = performance.now(); }).observe(n, { attributes: true }); return true;`); return box("dpDone"); };
    let plus, show; { const d = await copyTwo(); await press({ x: d.x, y: d.y }); await sleep(500); plus = await box("addBtn"); show = await box("addedGo"); }
    if (mac && plus) { const d = await copyTwo(), pt = { x: plus.x, y: d.y };
      out.be1 = { inDone: pt.x >= d.l && pt.x <= d.r && pt.y >= d.t && pt.y <= d.b, before: await state() };
      await press(pt, 1); await sleep(480); await press(pt, 2); await sleep(400); out.be1.after = await state();
      await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 }); await sleep(500);
      out.be1.space = await state(); }
    { const d = await copyTwo(); await press({ x: d.x, y: d.y }, 1);   /* (v389: the note above her tab bar, no longer under Copy: the press aimed at Show where it is) */
      await ev(`for (let k = 0; k < 100 && !window.__shown; k++) await __wait(20); const w = window.__shown + 5070 - performance.now(); if (w > 0) await __wait(w); return true;`);
      await press({ x: show.x, y: show.y }, 1); await sleep(500); out.be2 = await state(); }
  } else if (SCENE === "r30-mac") {   // check round 29, BF-1 on his Mac: the several days opened and ticked with the mouse, a Return changes no tick (Chrome took the last day clicked off; Safari ticked today)
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(600); }
    const place = () => ev(`const a = document.activeElement; return a ? (a.dataset && a.dataset.day ? "day " + a.dataset.day : a.id || a.className || a.tagName) : null;`);
    out.bf1 = { opened: await place() };
    for (const n of [22, 24]) { const q = await ev(`const k = fns.datePicker().month + "-${n}", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    out.bf1.ticked = (await foot()).ticks; out.bf1.clicked = await place();
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(400);
    out.bf1.after = (await foot()); out.bf1.ring = await ev(`const s = $("datePick").querySelector(".sheet"); return getComputedStyle(s).outlineStyle;`);
    // (round 30, BG-1) opened from the keyboard (the place on today), then ticked with the mouse: a Return ticks nothing more
    await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); await ev(`$("pickList").querySelector('button[data-id="c2"]').focus(); return true;`);
      await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await opened; await sleep(500); }
    out.bg1 = { opened: await place() };
    for (const n of [22, 24]) { const q = await ev(`const k = fns.datePicker().month + "-${n}", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    out.bg1.ticked = (await foot()).ticks;
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(400);
    out.bg1.after = (await foot()).ticks;
    // (round 31, BI-1) VoiceOver's press on a day (focus on it, a mousedown and mouseup with no click count, then a click): the day ticks and keeps the place
    out.bi1 = await ev(`const k = fns.datePicker().month + "-26", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); b.focus(); for (const t of ["mousedown", "mouseup"]) b.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, button: 0, detail: 0 })); b.click(); await __wait(200); return { place: document.activeElement === b, ticked: b.classList.contains("tick") };`);
    // (round 31, BI-2) the month arrow clicked (Chrome gives it the place), days ticked with the mouse, then Return: no month turned, no tick changed
    await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(600); }
    { const nx = await mid("#dpNext"); await click(nx); await sleep(700); }
    out.bi2 = { month: await ev(`return fns.datePicker().month;`) };
    for (const n of [5, 7]) { const q = await ev(`const k = fns.datePicker().month + "-0${n}", b = document.querySelector('#dpGrid .dp-track > .cal[data-month="' + fns.datePicker().month + '"] button[data-day="' + k + '"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    out.bi2.ticked = (await foot()).ticks;
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(800);
    out.bi2.after = { month: await ev(`return fns.datePicker().month;`), ticks: (await foot()).ticks };
  } else if (SCENE === "r32") {   // check round 32, BL-1: after a copy to her own self and Show, going to the page Show's way back points to (her workout copied, or History) spends that way back: no Back round between it and her page
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.go({ name: "training", id: "t1" }); fns.render(); await __wait(400); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); await pickClient("c1"); await opened; }
    await tapDay(await dayOf(22)); await tapDay(await dayOf(24)); await tap("#dpDone"); await sleep(700); await tap("#addedGo"); await sleep(700);
    out.loop = { shown: await page() };
    await ev(`fns.go({ name: "training", id: "t1" }); fns.render(); await __wait(500); return true;`); out.loop.again = await page();
    out.loop.back1 = await back(); out.loop.back2 = await back();
    await ev(`const t = maps.trainings.get("t1"); maps.trainings.set("t1", { ...t, date: fns.today().slice(0, 8) + "01", completedAt: new Date(Date.now() - 864e5 * 10).toISOString() }); fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.showHistory(); await __wait(400); fns.openPreview("t1"); await __wait(600); return true;`);
    await tap("#pvMore"); await pickMenu("Copy Workout"); await pickClient("c1"); await tapDay(await dayOf(22)); await tapDay(await dayOf(24)); await tap("#dpDone"); await sleep(700); await tap("#addedGo"); await sleep(700);
    out.hist = { shown: await page() }; await ev(`fns.showHistory(); await __wait(400); return true;`); out.hist.back1 = await back();
  } else if (SCENE === "r33") {   // check round 33, BN-1: Copy N workouts leaves a form video playing on the workout page he stays on
    await ev(`fns.addedOff(); for (const r of maps.trainings.get("t1").rows) r.video = "https://www.youtube.com/watch?v=dQw4w9WgXcQ"; i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    out.bn1 = { play: await ev(`const b = [...document.querySelectorAll("#rows button")].find((x) => /play|video/i.test((x.getAttribute("aria-label") || "") + " " + x.className)); if (!b) return null; b.click(); await __wait(500); return true;`) };
    out.bn1.before = await ev(`return document.querySelectorAll("#rows iframe").length;`);
    await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(22)); await tapDay(await dayOf(24)); await tap("#dpDone"); await sleep(700);
    out.bn1.after = await ev(`return { iframes: document.querySelectorAll("#rows iframe").length, note: !$("addedNote").hidden, bob: [...maps.trainings.values()].filter((t) => t.clientId === "c2").length, view: i.get().view.name };`);
  } else if (SCENE === "r34") {   // check round 34, BO-1: copies to her own self from her workout drop the picture of her page taken as he left it (the swipe back showed it without them)
    await ev(`fns.forceSwipe(true); fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); return true;`);
    { const h = await mid("#cName") || await mid("main h1") || { x: 200, y: 140 }; await tapAt(h); await sleep(300); }   // a touch on her page (the pictures are kept for a touch screen)
    await ev(`fns.go({ name: "training", id: "t1" }); fns.render(); await __wait(500); return true;`);
    out.bo1 = { before: await ev(`return fns.shotKeys().some((k) => k.startsWith("client/c1/"));`) };
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); await pickClient("c1"); await opened; }
    await tapDay(await dayOf(22)); await tapDay(await dayOf(24)); await tap("#dpDone"); await sleep(700);
    out.bo1.after = await ev(`return fns.shotKeys().some((k) => k.startsWith("client/c1/"));`); out.bo1.view = await page();
  } else if (SCENE === "r35") {   // check round 35, BQ-1 and BQ-3: the copies drop only the swipe back's pictures they make old: her page always, the Clients page when one lands today, her History only when one lands on a past day or today
    const keys = (pre) => ev(`return fns.shotKeys().filter((k) => k.startsWith(${JSON.stringify(pre)}));`);
    const td = await ev(`return fns.today();`), add1 = (iso, n) => { const [y, m, d] = iso.split("-").map(Number), x = new Date(y, m - 1, d + n, 12); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    const other = td.slice(8) === "01" ? add1(td, 1) : add1(td, -1), later = [add1(td, 7), add1(td, 9)].filter((k) => k.slice(0, 7) === td.slice(0, 7));
    const copyTo = async (cid, days) => { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); await pickClient(cid); await opened; for (const k of days) { await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); if (b) b.scrollIntoView({ block: "center" }); await __wait(150); return true;`); await tapDay(k); } await tap("#dpDone"); await sleep(700); };
    await ev(`fns.forceSwipe(true); fns.addedOff(); i.set({ view: { name: "clients" } }); fns.render(); await __wait(400); return true;`);
    { const h = await mid("#vClients h1") || await mid("header") || { x: 200, y: 60 }; await tapAt(h); await sleep(300); }   // a touch (the pictures are kept for a touch screen)
    await ev(`fns.addedOff(); fns.go({ name: "client", id: "c1" }); fns.render(); await __wait(400); fns.go({ name: "training", id: "t1" }); fns.render(); await __wait(400); return true;`);
    out.bq = { clients0: (await keys("clients/")).length };
    if (later.length) { await copyTo("c2", later); out.bq.clientsAfterBob = (await keys("clients/")).length; }
    await ev(`fns.addedOff(); return true;`); await copyTo("c1", [td, other].sort()); out.bq.clientsAfterToday = (await keys("clients/")).length;
    await ev(`fns.addedOff(); i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); const t = maps.trainings.get("t1"); maps.trainings.set("t1", { ...t, date: fns.today().slice(0, 8) + "01" === fns.today() ? fns.today() : fns.today().slice(0, 8) + "01", completedAt: new Date(Date.now() - 864e5 * 2).toISOString() }); fns.showHistory(); await __wait(400); fns.go({ name: "training", id: "t1" }); fns.render(); await __wait(400); return true;`);
    out.bq.hist0 = (await keys("client/c1/")).filter((k) => k.split("|")[1] === "history").length;
    if (later.length) { await copyTo("c1", later); out.bq.histAfter = (await keys("client/c1/")).filter((k) => k.split("|")[1] === "history").length; out.bq.mainAfter = (await keys("client/c1/")).filter((k) => !k.split("|")[1]).length; }
    await ev(`fns.addedOff(); return true;`); await copyTo("c1", [td, td.slice(8) >= "28" ? add1(td, -1) : add1(td, 1)].sort()); out.bq.histAfterToday = (await keys("client/c1/")).filter((k) => k.split("|")[1] === "history").length;   // (round 36, BS-2) a copy never changes History, today's neither
    out.bq.later = later.length;
  } else if (SCENE === "r36") {   // check round 35, BR-1: next January's days ticked late in December: the line names them, the year dropped within half a year, never the count alone where they fit (argv[3] the root's Text Size)
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; return true;`);
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); }
    out.br1 = { month: await ev(`return fns.datePicker().month;`) };
    { const nx = await mid("#dpNext"); await click(nx); await sleep(800); }
    const m = await ev(`return fns.datePicker().month;`), ks = [m + "-04", m + "-11"];
    for (const k of ks) { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    out.br1.line = await ev(`const l = $("dpLine"); return { seen: __vt(l), read: __rd(l), whole: l.scrollWidth <= l.clientWidth + 1 };`); out.br1.ticks = (await foot()).ticks;
  } else if (SCENE === "r37" || SCENE === "r38") {   // check round 36: BS-4 (r37) four days on a 320 phone at the largest Text Size: the first and last day before the count alone; BS-1 (r38) a day of this year more than half a year on keeps its year in the line (argv[3] the root's Text Size, argv[5] "today=")
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; return true;`);
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); }
    const tickAll = async (ks) => { for (const k of ks) { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); } };
    if (SCENE === "r37") { const m = await ev(`return fns.datePicker().month;`); await tickAll([21, 22, 23, 24].map((d) => m + "-" + d)); }
    else { for (let k = 0; k < 6; k++) { const nx = await mid("#dpNext"); await click(nx); await sleep(800); } const m = await ev(`return fns.datePicker().month;`); await tickAll([m + "-20"]); }
    out.line = await ev(`const l = $("dpLine"); return { seen: __vt(l), read: __rd(l), whole: l.scrollWidth <= l.clientWidth + 1, month: fns.datePicker().month };`); out.ticks = (await foot()).ticks; out.done = (await foot()).done;
    out.label = await ev(`const k = (fns.datePicker().month) + "-20", b = document.querySelector('#dpGrid button[data-day="' + k + '"]'); return b ? b.getAttribute("aria-label") : null;`);   // (round 37, BU-1) the day's own words for VoiceOver
  } else if (SCENE === "r39") {   // his answer of 20 Dec 2026 ("I don't need past days"): the several days start today, the days gone by greyed and taking no tick, for Copy and a template's Use; an empty workout's one day as before (argv[5] "today=")
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const td = await ev(`return fns.today();`), m = td.slice(0, 7), y = m + "-" + String(Number(td.slice(8)) - 1).padStart(2, "0");
    const dayState = (k) => ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${k}"]'); return b ? { off: b.classList.contains("off"), disabled: b.disabled } : null;`);
    const clickDay = async (k) => { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); };
    const pick = async (open, cid) => { const opened = ev(open); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="${cid}"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); };
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    await pick(`fns.copyWorkout("t1"); return true;`, "c2");
    out.copy = { yesterday: await dayState(y), today: await dayState(td) }; await clickDay(y); await clickDay(td); out.copy.ticks = (await foot()).ticks;
    await ev(`fns.closeDatePicker(); await __wait(300); const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" }); maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); i.set({ view: { name: "client", id: TEMPLATES_ID } }); fns.render(); await __wait(300); return true;`);
    await pick(`await fns.useForClient("tp"); return true;`, "c1");
    out.tpl = { multi: await ev(`return !!(fns.datePicker() && fns.datePicker().multi);`), yesterday: await dayState(y) };
    await ev(`fns.closeDatePicker(); await __wait(300); maps.trainings.set("e1", { id: "e1", clientId: "c1", title: "", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] }); i.set({ view: { name: "training", id: "e1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    await pick(`fns.copyWorkout("e1"); return true;`, "c2");
    out.bare = { multi: await ev(`return !!(fns.datePicker() && fns.datePicker().multi);`), yesterday: await dayState(y) };
    // (round 39, BX-4) the template page's own Use for client: yesterday greyed there too
    await ev(`fns.closeDatePicker(); await __wait(300); i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    { const u = await mid("#useBtn"); await click(u); await sleep(500); const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Jane")); if (!b) return null; b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await click(pt); await sleep(800); }
    out.page = { multi: await ev(`return !!(fns.datePicker() && fns.datePicker().multi);`), yesterday: await dayState(y) };
    // (round 39, BX-2) Show lands on the first copy's week, two weeks on (the clock's own week would hide a wrong week)
    await ev(`fns.closeDatePicker(); await __wait(300); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    await pick(`fns.copyWorkout("t1"); return true;`, "c2");
    const w2 = [m + "-28", m + "-30"]; for (const k of w2) await clickDay(k);
    { const d = await mid("#dpDone"); await click(d); await sleep(800); const g = await mid("#addedGo"); await click(g); await sleep(900); }
    out.show = await ev(`const v = i.get().view; return { view: v.name + "/" + v.id, weekOff: fns.calDragState().weekOff, first: ${JSON.stringify(w2[0])}, today: fns.today() };`);
    // (round 39, BX-1) a day ticked before midnight: once it has gone by, no tick, out of the line, the count and Done
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    await pick(`fns.copyWorkout("t1"); return true;`, "c2");
    await clickDay(td); await clickDay(m + "-22");
    out.mid = { before: (await foot()) };
    await ev(`const D = window.Date, shift = (24 * 3600 + 60) * 1000, N = D.now; D.now = () => N() + shift; window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now()])); } static now() { return D.now(); } }; fns.render(); await __wait(400); return true;`);
    out.mid.after = await foot(); out.mid.todayNow = await ev(`return fns.today();`);
    out.mid.tickedGone = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${td}"]'); return { tick: b.classList.contains("tick"), off: b.classList.contains("off") };`);
    { const d = await mid("#dpDone"); await click(d); await sleep(800); }
    out.mid.bob = await ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "c2").map((t) => t.date).sort();`);
    // (round 39, BX-5) from the keyboard: next month, then back to the first: the keyboard's place stays on an arrow
    await ev(`fns.addedOff(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
    await pick(`fns.copyWorkout("t1"); return true;`, "c1");
    const key = async (k, code, vk) => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, text: k === "Enter" ? "\r" : undefined }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(250); };
    await ev(`$("dpNext").focus(); return true;`); await key("Enter", "Enter", 13); await sleep(700); await ev(`$("dpPrev").focus(); return true;`); await key("Enter", "Enter", 13); await sleep(700);
    out.keys = await ev(`const a = document.activeElement; return { month: fns.datePicker() && fns.datePicker().month, place: a ? (a.id || a.tagName) : null };`);
  } else if (SCENE === "r40") {   // check round 40 (argv[5] "today=2026-12-20"): BY-1 Done pressed past midnight before the minute's redraw draws the days anew first; BY-2 a day gone by holds nothing and feeds no Repeat; BY-4 from the keyboard the last month's arrow keeps the place and turns nothing back
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`window.__DateBase = window.Date; return true;`);
    const midnight = () => ev(`const B = window.__DateBase, shift = (24 * 3600 + 60) * 1000; window.Date = class extends B { constructor(...a) { super(...(a.length ? a : [B.now() + shift])); } static now() { return B.now() + shift; } }; return fns.today();`);
    const back = () => ev(`window.Date = window.__DateBase; return fns.today();`);
    const td = await ev(`return fns.today();`), m = td.slice(0, 7);
    const clickDay = async (k) => { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); };
    const open = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); };
    const bob = () => ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "c2").map((t) => t.date).sort();`);
    // BY-1
    await open(); await clickDay(td); await clickDay(m + "-22"); const bob0 = await bob();
    out.by1 = { today: await midnight() };
    { const d = await mid("#dpDone"); await click(d); await sleep(700); }
    out.by1.first = { up: await ev(`return !!fns.datePicker();`), bob: await bob(), foot: await foot() };
    { const d = await mid("#dpDone"); if (d) await click(d); await sleep(900); }
    out.by1.second = { bob: await bob(), view: await ev(`return i.get().view.name;`) }; out.by1.bob0 = bob0;
    await back();
    // BY-2
    await open(); await clickDay(td); await midnight(); await ev(`fns.render(); await __wait(400); return true;`);
    out.by2 = { holds: await ev(`return { ticks: [...document.querySelectorAll("#dpGrid button.tick")].length };`) };
    { const pt = await ev(`const r = $("datePick").getBoundingClientRect(); return { x: r.left + 20, y: r.top + 20 };`); await click(pt); await sleep(600); }
    out.by2.closedByDim = await ev(`return !fns.datePicker();`);
    await back(); await open(); await clickDay(td); await midnight(); await ev(`fns.render(); await __wait(400); return true;`);
    await ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Week"); if (r) r.click(); await __wait(400); return true;`);
    out.by2.afterRepeat = await foot();
    await back();
    // BY-4
    await open();
    const key = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(380); };
    await ev(`$("dpNext").focus(); return true;`); const months = await ev(`return fns.datePicker().months.slice();`);
    for (let k = 0; k < months.length + 2; k++) await key();
    await sleep(600);
    out.by4 = { month: await ev(`return fns.datePicker().month;`), last: months[months.length - 1], place: await ev(`return document.activeElement && document.activeElement.id;`), dimmed: await ev(`return $("dpNext").getAttribute("aria-disabled");`) };
  } else if (SCENE === "r41") {   // check round 41 (argv[5] "today=2026-12-20"): BZ-2 a change of Repeat's weeks past midnight keeps the weeks of a day gone by; BZ-3 a tap on another day past midnight before the minute's redraw draws the days anew first; BZ-1 the dimmed last-month arrow keeps a full-strength ring
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`window.__DateBase = window.Date; return true;`);
    const midnight = () => ev(`const B = window.__DateBase, shift = (24 * 3600 + 60) * 1000; window.Date = class extends B { constructor(...a) { super(...(a.length ? a : [B.now() + shift])); } static now() { return B.now() + shift; } }; return fns.today();`);
    const back = () => ev(`window.Date = window.__DateBase; return fns.today();`);
    const td = await ev(`return fns.today();`), m = td.slice(0, 7);
    const clickDay = async (k) => { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); };
    const open = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); };
    const repeat = (label) => ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (r) r.click(); await __wait(400); return !!r;`);
    const timesTo = (n) => ev(`for (let k = 0; k < 60 && parseInt($("dpEndV").textContent, 10) !== ${n}; k++) { const was = $("dpEndV").textContent; $(parseInt(was, 10) < ${n} ? "dpEndPlus" : "dpEndMinus").click(); await __wait(30); if ($("dpEndV").textContent === was) break; } return $("dpEndV").textContent;`);
    // BZ-2 (his redesign of 20 Dec 2026: Every Week, End After 4 times, then 6)
    await open(); for (const k of [td, m + "-22", m + "-24"]) await clickDay(k); await repeat("Every Week"); await timesTo(4);
    out.bz2 = { before: (await foot()).done }; await midnight(); await ev(`fns.render(); await __wait(400); return true;`);
    out.bz2.past = (await foot()).done; await timesTo(6); const f = await foot();
    out.bz2.after = f.done; out.bz2.sundays = f.reps.filter((k) => new Date(k + "T12:00:00").getDay() === 0);
    await back();
    // BZ-3
    await open(); await clickDay(td); await clickDay(m + "-22"); await midnight(); await clickDay(m + "-23");
    out.bz3 = { foot: await foot(), gone: await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${td}"]'); return { off: b.classList.contains("off"), tick: b.classList.contains("tick") };`) };
    await back();
    // BZ-1
    await open();
    const key = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(380); };
    await ev(`$("dpNext").focus(); return true;`); const n = await ev(`return fns.datePicker().months.length;`); for (let k = 0; k < n + 1; k++) await key(); await sleep(500);
    out.bz1 = await ev(`const a = $("dpNext"), b = $("dpPrev"), ca = getComputedStyle(a), cb = getComputedStyle(b); return { dimmed: a.getAttribute("aria-disabled"), focused: document.activeElement === a, opacity: ca.opacity, ring: ca.outlineStyle, color: ca.color, otherColor: cb.color };`);
  } else if (SCENE === "r42") {   // check round 42, CA-1 (argv[5] "today=2026-12-20"): past midnight before the minute's redraw, a Repeat picked or a window resized draws the days anew first
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`window.__DateBase = window.Date; return true;`);
    const midnight = () => ev(`const B = window.__DateBase, shift = (24 * 3600 + 60) * 1000; window.Date = class extends B { constructor(...a) { super(...(a.length ? a : [B.now() + shift])); } static now() { return B.now() + shift; } }; return fns.today();`);
    const back = () => ev(`window.Date = window.__DateBase; return fns.today();`);
    const td = await ev(`return fns.today();`), m = td.slice(0, 7);
    const clickDay = async (k) => { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); };
    const open = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); };
    const gone = () => ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${td}"]'); return { off: b.classList.contains("off"), tick: b.classList.contains("tick") };`);
    await open(); await clickDay(td); await clickDay(m + "-22"); await midnight();
    await ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Week"); if (r) r.click(); await __wait(500); return true;`);
    out.rep = { gone: await gone(), foot: await foot() }; await back();
    await open(); await clickDay(td); await clickDay(m + "-22"); await midnight();
    await ev(`window.dispatchEvent(new Event("resize")); await __wait(500); return true;`);
    out.resize = { gone: await gone(), foot: await foot() }; await back();
  } else if (SCENE === "r43") {   // check round 43 (argv[5] "today=2026-12-20"): CB-1 past midnight a tap or Done with no tick gone goes on at once; CB-2 a quick double press on Done that redraws first makes nothing; CB-3 a day gone by's taken-off weeks are forgotten with it
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    await ev(`window.__DateBase = window.Date; return true;`);
    const midnight = () => ev(`const B = window.__DateBase, shift = (24 * 3600 + 60) * 1000; window.Date = class extends B { constructor(...a) { super(...(a.length ? a : [B.now() + shift])); } static now() { return B.now() + shift; } }; return fns.today();`);
    const back = () => ev(`window.Date = window.__DateBase; return fns.today();`);
    const td = await ev(`return fns.today();`), m = td.slice(0, 7);
    const clickDay = async (k) => { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${k.slice(0, 7)}"] button[data-day="${k}"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); };
    const open = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); for (const [k, t] of [...maps.trainings]) if (t.clientId === "c2") maps.trainings.delete(k); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); };
    const bob = () => ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "c2").map((t) => t.date).sort();`);
    // CB-1: no tick gone: a tap goes on at once, and Done too
    await open(); await clickDay(m + "-22"); await clickDay(m + "-23"); await midnight(); await clickDay(m + "-24");
    out.cb1 = { tap: (await foot()).ticks }; await back();
    await open(); await clickDay(m + "-22"); await clickDay(m + "-23"); await midnight();
    { const d = await mid("#dpDone"); await click(d); await sleep(900); } out.cb1.done = { up: await ev(`return !!fns.datePicker();`), bob: await bob() }; await back();
    // CB-2: a tick gone: a quick double press on Done redraws and makes nothing
    await open(); await clickDay(td); await clickDay(m + "-22"); await midnight();
    { const d = await mid("#dpDone"); await click(d); await sleep(110); await click(d); await sleep(700); }
    out.cb2 = { up: await ev(`return !!fns.datePicker();`), bob: await bob(), ticks: (await foot()).ticks }; await back();
    // CB-3 (his redesign of 20 Dec 2026; round 43's taken-off weeks had no place in it): Sunday and Tuesday selected, Every Week, 3 times; past midnight before the minute's redraw, End After's + draws the days anew first (Sunday gone with its repeats), then counts on
    await open(); await clickDay(td); await clickDay(m + "-22");
    await ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Week"); if (r) r.click(); await __wait(400); for (let k = 0; k < 10 && parseInt($("dpEndV").textContent, 10) > 3; k++) { $("dpEndMinus").click(); await __wait(30); } return true;`);
    out.cb3 = { before: (await foot()).done }; await midnight();
    { const pl = await mid("#dpEndPlus"); await click(pl); await sleep(500); }
    out.cb3.after = await foot(); out.cb3.gone = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${td}"]'); return { off: b.classList.contains("off"), tick: b.classList.contains("tick") };`); await back();
    const gone = () => ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${td}"]'); return { off: b.classList.contains("off"), tick: b.classList.contains("tick") };`);
    // CC-1: a tick gone: two Enters on Done 150 ms apart: the first draws the days anew, the second waits (it made the copies unseen)
    const enter = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); };
    await open(); await clickDay(td); await clickDay(m + "-22"); await midnight();
    await ev(`$("dpDone").focus(); return true;`); await enter(); await sleep(150); await enter(); await sleep(700);
    out.cc1 = { up: await ev(`return !!fns.datePicker();`), bob: await bob(), ticks: (await foot()).ticks };
    await sleep(400); await enter(); await sleep(900); out.cc1.later = { up: await ev(`return !!fns.datePicker();`), bob: await bob() }; await back();
    // CC-2: a tick gone: a double click on another day: the first draws the days anew, the second waits (it ticked the day unseen)
    await open(); await clickDay(td); await midnight();
    { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${m}"] button[data-day="${m}-24"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y });
      await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: q.x, y: q.y, button: "left", clickCount: 1 }); await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: q.x, y: q.y, button: "left", clickCount: 1 }); await sleep(80);
      await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: q.x, y: q.y, button: "left", clickCount: 2 }); await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: q.x, y: q.y, button: "left", clickCount: 2 }); await sleep(600); }
    { const f = await foot(); out.cc2 = { gone: await gone(), up: f.up && !!(await ev(`return !!fns.datePicker() && !!fns.datePicker().multi;`)), title: f.title, ticks: f.ticks }; } await back();
    // CD-2: a tick gone: Return held on Done: the first press draws the days anew, the key's own repeats (from 0.4 s) make nothing
    { const key = (type, rep) => p.send("Input.dispatchKeyEvent", type === "keyUp" ? { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 } : { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r", autoRepeat: !!rep });
      await open(); await clickDay(td); await clickDay(m + "-22"); await clickDay(m + "-23"); await midnight();
      await ev(`$("dpDone").focus(); return true;`); await key("keyDown"); await sleep(400); for (let k = 0; k < 4; k++) { await key("keyDown", true); await sleep(35); } await key("keyUp"); await sleep(700);
      out.cd2 = { up: await ev(`return !!fns.datePicker();`), bob: await bob(), ticks: (await foot()).ticks }; await back(); }
  } else if (SCENE === "nd") {   // his redesign of 20 Dec 2026: Apple's Repeat choices (Every Day, Every 2 Weeks, Every Month: a month with no such day has none, as Apple's), End After's - and + by a finger (2 at least, - dimmed there), Repeat back to Never hides End After
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3), mo = await ev(`return fns.datePicker().month;`), [yy, mm] = mo.split("-").map(Number), lastN = new Date(yy, mm, 0).getDate(), last = mo + "-" + String(lastN).padStart(2, "0");
    const days = () => ev(`return fns.dpDays();`), end = () => ev(`const m = $("dpEndMinus"), p = $("dpEndPlus"); return { shown: !$("dpEndRow").hidden, v: $("dpEndV").textContent, minus: m.getAttribute("aria-disabled"), plus: p.getAttribute("aria-disabled"), labels: [m.getAttribute("aria-label"), p.getAttribute("aria-label")], group: $("dpEndRow").querySelector(".dp-step").getAttribute("aria-labelledby") };`);
    await tapDay(d3); await repeatTo("Every Day"); await sleep(200);
    out.day = { days: await days(), end: await end(), rep: (await foot()).rep };
    await tap("#dpEndPlus"); await tap("#dpEndPlus"); out.plus2 = { days: await days(), end: await end() };   // a finger, twice: 6
    for (let k = 0; k < 6; k++) await tap("#dpEndMinus"); out.min = { days: await days(), end: await end() };   // down to 2, and no further
    await repeatTo("Every 2 Weeks"); await sleep(200); out.two = { days: await days(), end: await end() };
    await tapDay(d3); out.none = { days: await days(), end: await end(), done: (await foot()).done, hint: (await foot()).hint };   // the one date off: nothing to make
    out.last = last; out.lastN = lastN;
    await tapDay(last); await repeatTo("Every Month"); await sleep(200); await tap("#dpEndPlus"); out.month = { days: await days(), end: await end() };   // the month's last day, Every Month, 3 times
    await repeatTo("Never"); await sleep(200); out.never = { days: await days(), end: await end(), rep: (await foot()).rep };
  } else if (SCENE === "r46") {   // check round 46: CE-1 End After's number keeps its box from 9 to 10 to 52; CE-2 its live words written only when they change; CE-4 the number shown is the number each date makes, a tap on another date changing nothing in it; CE-5 its ends the stepper's own size
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3), d1 = await dayOf(1);
    const geo = () => ev(`const v = $("dpEndV").getBoundingClientRect(), r = $("dpEndRow").getBoundingClientRect(), g = $("dpGrid").getBoundingClientRect(); return { v: $("dpEndV").textContent, w: +v.width.toFixed(1), rowH: +r.height.toFixed(1), grid: +g.top.toFixed(1) };`);
    await tapDay(d3); await repeatTo("Every Week"); await sleep(200);
    out.ce1 = []; await endTimes(9); out.ce1.push(await geo());
    await tap("#dpEndPlus"); await sleep(150); out.ce1.push(await geo());   // 10, by a finger
    await endTimes(52); out.ce1.push(await geo());
    out.ce2 = await ev(`let n = 0; const mo = new MutationObserver((l) => { n += l.length; }); mo.observe($("dpEndV"), { childList: true, characterData: true, subtree: true }); fns.render(); await __wait(200); window.dispatchEvent(new Event("resize")); await __wait(200); mo.disconnect(); return n;`);
    await ev(`window.__n46 = 0; window.__mo46 = new MutationObserver((l) => { window.__n46 += l.length; }); window.__mo46.observe($("dpEndV"), { childList: true, characterData: true, subtree: true }); return true;`);
    await tapDay(d1); await tapDay(d1);
    out.ce2tap = await ev(`window.__mo46.disconnect(); return window.__n46;`);
    await repeatTo("Every Month"); await sleep(200);
    out.ce4 = { month: (await geo()).v, days: await ev(`return fns.dpDays().length;`) };
    await tapDay(d1); out.ce4.after = { v: (await geo()).v, days: await ev(`return fns.dpDays().length;`) };
    out.ce5 = await ev(`const b = $("dpEndPlus"), cs = getComputedStyle(b); return { minH: cs.minHeight, h: +b.getBoundingClientRect().height.toFixed(1) };`);
  } else if (SCENE === "r47-touch") {   // check round 47 by a finger: CF-2 a tap 8 points above or below +'s capsule (inside the row) steps it; CF-4 + held steps on, its release stepping no more; CF-5 a line for 1,612 days worded in little time
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3); await tapDay(d3); await repeatTo("Every Week"); await sleep(200);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const pr = await ev(`const r = $("dpEndPlus").getBoundingClientRect(); return { x: r.left + r.width / 2, top: r.top, bottom: r.bottom };`);
    out.start = await v(); await tapAt({ x: pr.x, y: pr.top - 8 }); out.above = await v(); await tapAt({ x: pr.x, y: pr.bottom + 8 }); out.below = await v();
    await ev(`window.__atUp = null; $("dpEndPlus").addEventListener("pointerup", () => { window.__atUp = $("dpEndV").textContent; }, { once: true }); return true;`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: (pr.top + pr.bottom) / 2, id: 7 }] }); await sleep(1600);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(350);
    out.hold = { atUp: await ev(`return window.__atUp;`), after: await v() }; await sleep(400); out.hold.later = await v();
    out.cf5 = await ev(`const m = fns.datePicker().multi, mo = fns.datePicker().month, [y, mm] = mo.split("-").map(Number), n = new Date(y, mm, 0).getDate(); m.picks.clear(); for (let k = 1; k <= n; k++) m.picks.add(mo + "-" + String(k).padStart(2, "0")); m.every = "month"; m.times = 52; window.dispatchEvent(new Event("resize")); await __wait(300);
      const t0 = performance.now(); for (let k = 0; k < 5; k++) window.dispatchEvent(new Event("resize")); return { days: fns.dpDays().length, ms: +((performance.now() - t0) / 5).toFixed(1), line: $("dpLine").textContent };`);
  } else if (SCENE === "r47-mouse") {   // check round 47 by a mouse (argv[5] "today=..."; a Mac): CF-1 a click on + takes no focus, so a Return or Space after it steps nothing; CF-4 + held by the mouse steps on, its release stepping no more
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const key = async (k, code, text) => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: k === "Enter" ? 13 : 32, nativeVirtualKeyCode: k === "Enter" ? 13 : 32, text, unmodifiedText: text }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: k === "Enter" ? 13 : 32, nativeVirtualKeyCode: k === "Enter" ? 13 : 32 }); await sleep(250); };
    const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
    { const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); }
    const mo = await ev(`return fns.datePicker().month;`);
    { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-22"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    await ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Week"); if (r) r.click(); await __wait(400); return true;`);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const pl = await ev(`const b = $("dpEndPlus"); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await click(pl); await sleep(200); await click(pl); await sleep(300);
    out.clicked = { v: await v(), focus: await ev(`return document.activeElement ? (document.activeElement.id || document.activeElement.className || document.activeElement.tagName) : null;`) };
    await key("Enter", "Enter", "\r"); out.afterEnter = await v(); await key(" ", "Space", " "); out.afterSpace = await v();
    await ev(`window.__atUp = null; $("dpEndPlus").addEventListener("pointerup", () => { window.__atUp = $("dpEndV").textContent; }, { once: true }); return true;`);
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(1300);
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(350);
    out.hold = { atUp: await ev(`return window.__atUp;`), after: await v() }; await sleep(400); out.hold.later = await v();
  } else if (SCENE === "r48-mouse") {   // check round 48 by a mouse (argv[5] "today=..."; a Mac): CG-1 a Control-press held on + steps nothing; CG-3 after a hold let go off +, a Return on it steps
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
    { const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); }
    const mo = await ev(`return fns.datePicker().month;`);
    { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-22"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    await ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Week"); if (r) r.click(); await __wait(400); return true;`);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const pl = await ev(`const b = $("dpEndPlus"); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pl.x, y: pl.y });
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pl.x, y: pl.y, button: "left", clickCount: 1, modifiers: 2 }); await sleep(1500);
    out.cg1 = await v();
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pl.x, y: pl.y, button: "left", clickCount: 1, modifiers: 2 }); await sleep(400);
    out.cg1after = await v();
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pl.x, y: pl.y });
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(800);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pl.x - 90, y: pl.y, buttons: 1 }); await sleep(100);
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pl.x - 90, y: pl.y, button: "left", clickCount: 1 }); await sleep(300);
    out.cg3 = { afterHold: await v() };
    await ev(`$("dpEndPlus").focus(); return true;`);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(300);
    out.cg3.afterReturn = await v();
  } else if (SCENE === "r48-touch") {   // check round 48 by a finger: CG-2 a pull down begun on + steps nothing; a hold slid sideways off + stops stepping
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3); await tapDay(d3); await repeatTo("Every Week"); await sleep(200);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const pr = await ev(`const r = $("dpEndPlus").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 8 }] });
    for (let k = 1; k <= 20; k++) { await sleep(60); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: pr.x, y: pr.y + 10 * k, id: 8 }] }); }
    out.pull = { during: await v() };
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
    out.pull.after = await v(); out.pull.up = await ev(`return !!fns.datePicker();`);
    const q = () => ev(`return !$("whenBg").hidden && !!$("whenPop").querySelector(".mtitle");`); out.pull.asked = await q(); await tapAt(pr); await sleep(500); out.pull.tapped = [await v(), await q(), await ev(`return !!fns.datePicker();`)];   // (v404) 200 points down with days picked: its question up since the lift, as Apple's; a tap on + meanwhile only puts it away
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 9 }] }); await sleep(700);
    for (let k = 1; k <= 6; k++) { await sleep(50); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: pr.x - 16 * k, y: pr.y, id: 9 }] }); }
    out.slide = { slid: await v() }; await sleep(600); out.slide.later = await v();
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400); out.slide.lifted = await v();
  } else if (SCENE === "r49-touch") {   // check round 49 by a finger and a pen: CH-1 a tap that drifts 11 to 15 points steps (it was swallowed); CH-3 + held as a sync closes the days: its release lands on nothing behind
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const d3 = await dayOf(3); await tapDay(d3); await repeatTo("Every Week"); await sleep(200);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const pr = await ev(`const r = $("dpEndPlus").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    const drift = async (dx, dy) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 11 }] }); await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: pr.x + dx, y: pr.y + dy, id: 11 }] }); await sleep(50); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); };
    out.start = await v(); await drift(12, 0); out.side = await v(); await drift(0, -12); out.up = await v();
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pr.x, y: pr.y, button: "left", clickCount: 1, pointerType: "pen" }); await sleep(30);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pr.x + 11, y: pr.y, button: "left", buttons: 1, pointerType: "pen" }); await sleep(40);
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pr.x + 11, y: pr.y, button: "left", clickCount: 1, pointerType: "pen" }); await sleep(300);
    out.pen = await v();
    // CH-3
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 12 }] }); await sleep(1000);
    out.ch3 = { during: await ev(`maps.clients.delete("c2"); fns.render(); await __wait(150); return !!fns.datePicker();`) };
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
    out.ch3.after = await ev(`const v = i.get().view; return { days: !!fns.datePicker(), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), view: v.name + "/" + (v.id || "") };`);
  } else if (SCENE === "r49-mouse") {   // check round 49 by a mouse (argv[5] "today=..."; a Mac): CH-2 a hold slid off and back after half a second, and a hold across a window's blur, step no more at the release
    const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); };
    const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
    { const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(pt); await opened; await sleep(700); }
    const mo = await ev(`return fns.datePicker().month;`);
    { const q = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-22"]'); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await sleep(450); }
    await ev(`$("dpRepBtn").click(); await __wait(450); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every Week"); if (r) r.click(); await __wait(400); return true;`);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const pl = await ev(`const b = $("dpEndPlus"); b.scrollIntoView({ block: "center" }); await __wait(150); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pl.x, y: pl.y });
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(900);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pl.x - 90, y: pl.y, button: "left", buttons: 1 }); await sleep(100); out.offHeld = await v(); await sleep(600);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pl.x, y: pl.y, button: "left", buttons: 1 }); await sleep(100); out.backHeld = await v();
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(300); out.released = await v();
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(900);
    out.blurHeld = await ev(`window.dispatchEvent(new Event("blur")); await __wait(100); return $("dpEndV").textContent;`); await sleep(300);
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pl.x, y: pl.y, button: "left", clickCount: 1 }); await sleep(300); out.blurReleased = await v();
  } else if (SCENE === "r50-touch") {   // check round 50 by a finger: CI-1 + held across midnight shows each step and Done makes what it says; CI-2 the days closed under a held + (Bob shut; the workout deleted, many clients): the release lands on nothing
    await ev(`window.__DateBase = window.Date; return true;`);
    const midnight = () => ev(`const B = window.__DateBase, shift = (24 * 3600 + 60) * 1000; window.Date = class extends B { constructor(...a) { super(...(a.length ? a : [B.now() + shift])); } static now() { return B.now() + shift; } }; return fns.today();`);
    const back = () => ev(`window.Date = window.__DateBase; return fns.today();`);
    const v = () => ev(`return $("dpEndV").textContent;`);
    const plus = () => ev(`const r = $("dpEndPlus").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    const bob = () => ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "c2").length;`);
    const reopen = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(pt); await opened; await sleep(600); await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200); };   // (Bob's row scrolled into sight: with many clients it is below the list's fold)
    // CI-1
    await reopen(); { const pr = await plus();
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 21 }] }); await sleep(700); await midnight(); await sleep(900);
      out.ci1 = await ev(`return { held: $("dpEndV").textContent, done: $("dpDone").textContent };`);   // (read together: the hold steps on meanwhile)
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(150);
      out.ci1.shown = await ev(`return $("dpDone").textContent;`); await tap("#dpDone"); await sleep(600); out.ci1.made = await bob(); }
    await back();
    // CI-2, Bob shut on his other device
    await ev(`for (const [k, x] of [...maps.trainings]) if (x.clientId === "c2") maps.trainings.delete(k); return true;`);
    await reopen(); { const pr = await plus();
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 22 }] }); await sleep(1000);
      out.ci2 = { shut: { closed: await ev(`const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); fns.render(); await __wait(200); return !fns.datePicker();`) } };
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
      out.ci2.shut.after = await ev(`const v = i.get().view; return { sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), view: v.name + "/" + (v.id || "") };`); }
    await ev(`const b = maps.clients.get("c2"); delete b.birthday; delete b.parent; maps.clients.set("c2", { ...b }); return true;`);
    // CI-2, the workout deleted with many clients listed under +
    await ev(`for (let k = 1; k <= 22; k++) { const id = "m" + String(k).padStart(2, "0"); maps.clients.set(id, { id, name: "Client " + String(k).padStart(2, "0"), unit: "lb", notes: { log: [] }, sort: 10 + k }); } return true;`);
    await reopen(); { const pr = await plus();
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 23 }] }); await sleep(1000);
      out.ci2.gone = { closed: await ev(`maps.trainings.delete("t1"); fns.render(); await __wait(300); return !fns.datePicker();`) };
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
      out.ci2.gone.after = await ev(`const v = i.get().view; return { sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), view: v.name + "/" + (v.id || "") };`); }
  } else if (SCENE === "r50-pen") {   // check round 50 by a pen: CI-3 a pen pressed on +, slid off and lifted away: the days still redraw (a sync's new workout draws its chip) and close (Bob deleted)
    await toBob(`fns.copyWorkout("t1"); return true;`);
    await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200);
    const pr = await ev(`const r = $("dpEndPlus").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pr.x, y: pr.y, button: "left", clickCount: 1, pointerType: "pen" }); await sleep(200);
    for (let k = 1; k <= 6; k++) { await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pr.x - 25 * k, y: pr.y - 40 * k, button: "left", buttons: 1, pointerType: "pen" }); }
    await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pr.x - 150, y: pr.y - 240, button: "left", clickCount: 1, pointerType: "pen" }); await sleep(400);
    const d17 = await dayOf(17);
    out.ci3 = { chip: await ev(`maps.trainings.set("legs17", { id: "legs17", clientId: "c2", title: "Legs", date: ${JSON.stringify(d17)}, createdAt: new Date().toISOString(), completedAt: null, skippedAt: null, rows: [] }); fns.render(); await __wait(500); const b = document.querySelector('#dpGrid button[data-day="${d17}"]'); return b ? b.textContent.replace(/\\s+/g, "") : null;`) };
    out.ci3.closed = await ev(`maps.clients.delete("c2"); fns.render(); await __wait(500); return !fns.datePicker();`);
  } else if (SCENE === "r51-gap" || SCENE === "r51-name" || SCENE === "r53-name-long") {   // check round 51 by a finger (each in a page of its own): CJ-1 a quick tap on + as a sync shuts Bob (its redraw held for the press, drawn at the release, before the tap's click) lands on nothing; CJ-2 + held over an exercise's name box as the days close: no box takes the focus, no keyboard
    const st = () => ev(`const v = i.get().view, a = document.activeElement; return { up: !!fns.datePicker(), view: v.name + "/" + (v.id || ""), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), active: a ? a.tagName : null, typing: document.body.classList.contains("typing"), shield: !!$("dpShield") && !$("dpShield").hidden };`);
    const shut = (on) => ev(`const b = maps.clients.get("c2"); if (${on}) maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); else { const c = { ...b }; delete c.birthday; delete c.parent; maps.clients.set("c2", c); } return true;`);
    const syncDraw = () => ev(`const { ui } = await import("/app/state.js"); ui.render(); await __wait(30); return !!fns.datePicker();`);
    const reopen = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(pt); await opened; await sleep(600); await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200); return ev(`const r = $("dpEndPlus").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); };
    if (SCENE === "r51-gap") { const pr = await reopen();
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 31 }] }); await sleep(20);
      await shut(true); out.cj1 = { upDuring: await syncDraw() }; await sleep(40);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
      out.cj1.after = await st(); }
    if (SCENE === "r51-name" || SCENE === "r53-name-long") {   // CJ-2: four exercises, a name box scrolled under +; (round 53, CL-3) held over 5 s past the close
    await ev(`const t = maps.trainings.get("t1"), ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }); maps.trainings.set("t1", { ...t, rows: [ex("a", "1", "Bench Press"), ex("b", "2", "Seated Row"), ex("c", "3", "Squat"), ex("d", "4", "Lunge")] }); return true;`);
    { let pr = await reopen(); await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
      out.cj2 = { placed: await ev(`const ins = [...document.querySelectorAll("input.name, textarea.name, .name")].filter((x) => /^(INPUT|TEXTAREA)$/.test(x.tagName) && x.getClientRects().length); const se = document.scrollingElement; const before = ins.map((x) => Math.round(x.getBoundingClientRect().top)); const inp = ins.find((x) => x.getBoundingClientRect().top + 10 > ${pr.y}) || ins[ins.length - 1]; if (!inp) return { ins: before }; const r = inp.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - ${pr.y}); await __wait(300); return { ins: before, scroll: se.scrollTop, at: Math.round(inp.getBoundingClientRect().top + inp.getBoundingClientRect().height / 2), want: ${Math.round(pr.y)} };`) };
      out.cj2.under = await ev(`const el = document.elementFromPoint(${pr.x}, ${pr.y}); return el ? el.tagName : null;`);   // (measured before the days open: under them the page is inert, which a hit test passes over)
      const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); { const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(pt); } await opened; await sleep(600);
      await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200);
      out.cj2.same = await ev(`const r = $("dpEndPlus").getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - ${pr.y}) < 2;`);   // + where it was measured
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 32 }] }); await sleep(1000);
      await shut(true); out.cj2.upDuring = await syncDraw(); await sleep(SCENE === "r53-name-long" ? 5600 : 400);
      out.cj2.shieldDuring = await ev(`return !!$("dpShield") && !$("dpShield").hidden;`);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
      out.cj2.after = await st(); } }
  } else if (SCENE === "r52-rep" || SCENE === "r52-long" || SCENE === "r52-pv") {   // check round 52 by a finger: CK-1 a quick tap on Repeat as a sync shuts Bob (its redraw held for the press): the tap goes to Repeat, nothing behind (Complete set logged a set); CK-2 + held 5 s past the close: its release still lands on nothing; CK-3 the days copied from the preview close over it: the cover works there too
    const st = () => ev(`const v = i.get().view, a = document.activeElement, w = maps.trainings.get("t1"); return { up: !!fns.datePicker(), view: v.name + "/" + (v.id || ""), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), active: a ? (a.id || a.tagName) : null, sets: w ? (w.rows || []).reduce((s, r) => s + (Number(r.setsDone) || 0), 0) : null, shield: !!$("dpShield") && !$("dpShield").hidden, pv: !!$("pvSheet") && !$("pvSheet").hidden };`);
    const shut = () => ev(`const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(30); return !!fns.datePicker();`);
    const pickBob = async (opened) => { await sleep(450); const pt = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(pt); if (opened) await opened; await sleep(600); };
    const setUp = async () => { await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200); };
    if (SCENE === "r52-rep") {
      { const opened = ev(`fns.copyWorkout("t1"); return true;`); await pickBob(opened); } await setUp();
      const rb = await mid("#dpRepBtn"); await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
      out.under = await ev(`const el = document.elementFromPoint(${rb.x}, ${rb.y}); return el ? (el.id || el.tagName + "." + String(el.className || "").split(" ")[0]) : null;`);   // (measured with the days closed: under them the page is inert)
      { const opened = ev(`fns.copyWorkout("t1"); return true;`); await pickBob(opened); } await setUp();
      out.before = await st();
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: rb.x, y: rb.y, id: 41 }] }); await sleep(20);
      out.upDuring = await shut(); await sleep(40);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
      out.after = await st();
    } else if (SCENE === "r52-long") {
      { const opened = ev(`fns.copyWorkout("t1"); return true;`); await pickBob(opened); } await setUp();
      const pr = await mid("#dpEndPlus");
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 42 }] }); await sleep(1000);
      out.upDuring = await shut(); await sleep(5400);
      out.coverAt5 = await ev(`return !!$("dpShield") && !$("dpShield").hidden;`);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
      out.after = await st();
    } else {
      await ev(`i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(300); fns.openPreview("t1"); await __wait(700); return true;`);
      await tap("#pvMore"); await sleep(450); await pickMenu("Copy Workout"); await pickBob(null); await setUp();
      const pr = await mid("#dpEndPlus");
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 43 }] }); await sleep(1000);
      out.upDuring = await shut(); await sleep(300);
      out.during = await ev(`const s = $("dpShield"); return { cover: !!s && !s.hidden, inert: !!s && s.inert === true, pv: !$("pvSheet").hidden };`);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
      out.after = await st();
    }
  } else if (SCENE === "r53-menu" || SCENE === "r53-penrep") {   // check round 53, a tap played in WebKit's order (pointerdown, a sync during the press, pointerup, then the click 10 ms later in a task of its own, hit-tested then, as an iPhone's; Chrome's own touch clicks with its release): CL-1 a card's "…" as a sync changes the workout: the menu the tap opens stays open (round 52 drew the redraw after the click, closing it); CL-2 a pen's tap on Repeat as a sync shuts Bob: the days closed under it, the tap lands on nothing (Complete set behind it logged a set)
    const synTap = (pt, pointerType, sync) => ev(`const x = ${pt.x}, y = ${pt.y}, PT = ${JSON.stringify(pointerType)};
      const P = (type, el) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 61, pointerType: PT, isPrimary: true, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: x, clientY: y, view: window }));
      const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
      P("pointerdown", document.elementFromPoint(x, y)); await __wait(20);
      await (async () => { ${sync} })(); await __wait(40);
      P("pointerup", document.elementFromPoint(x, y));
      await new Promise((r) => setTimeout(r, 10));
      const el = document.elementFromPoint(x, y); M("mousedown", el); M("mouseup", el); M("click", el); return el ? (el.id || el.tagName) : null;`);
    if (SCENE === "r53-menu") {
      const pt = await ev(`const el = [...$("rows").querySelectorAll(".more-btn")].filter((x) => x.getClientRects().length && !x.hidden)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); await __wait(250); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      out.found = !!pt;
      if (pt) { out.clicked = await synTap(pt, "touch", `const t = maps.trainings.get("t1"), r = t.rows.find((x) => x.id === "b"); r.setsDone = (r.setsDone || 0) + 1; const { ui } = await import("/app/state.js"); ui.render();`); await sleep(600);
        out.after = await ev(`const bg = $("whenBg"); return { menu: !bg.hidden, rows: [...$("whenPop").querySelectorAll(".wopt")].map((x) => x.textContent.trim()).slice(0, 3), logged: maps.trainings.get("t1").rows.find((x) => x.id === "b").setsDone };`); }
    } else {
      const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
      { const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(q); } await opened; await sleep(600);
      await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200);
      const rb = await mid("#dpRepBtn");
      out.before = await ev(`return maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0);`);
      out.clicked = await synTap(rb, "pen", `const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render();`); await sleep(700);
      out.after = await ev(`const v = i.get().view; return { up: !!fns.datePicker(), view: v.name + "/" + (v.id || ""), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), sets: maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0), cover: !!$("dpShield") && !$("dpShield").hidden };`);
    }
  } else if (SCENE === "r54-drift" || SCENE === "r54-pull") {   // check round 54: CM-1 a tap on Repeat drifting 12 points (still a tap: it clicks), in an iPhone's order, as a sync shuts Bob: the days closed under it, it lands on nothing (round 53 stopped following a press moved past 10 points, and Complete set behind logged a set); the pull's own close raises no cover, and the next tap goes through
    const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
    { const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(q); } await opened; await sleep(600);
    if (SCENE === "r54-drift") {
      await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200);
      const rb = await mid("#dpRepBtn");
      out.before = await ev(`return maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0);`);
      out.clicked = await ev(`const x = ${rb.x}, y = ${rb.y}, dx = 12;
        const P = (type, el, px) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 71, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1, clientX: px, clientY: y, view: window }));
        const M = (type, el, px) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: px, clientY: y, view: window }));
        const t0 = document.elementFromPoint(x, y); P("pointerdown", t0, x); await __wait(20);
        P("pointermove", t0, x + dx); const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(40);
        P("pointerup", t0, x + dx); await new Promise((r) => setTimeout(r, 10));
        const el = document.elementFromPoint(x + dx, y); M("mousedown", el, x + dx); M("mouseup", el, x + dx); M("click", el, x + dx); return el ? (el.id || el.tagName) : null;`);
      await sleep(700);
      out.after = await ev(`const v = i.get().view; return { up: !!fns.datePicker(), view: v.name + "/" + (v.id || ""), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), sets: maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0), cover: !!$("dpShield") && !$("dpShield").hidden };`);
    } else {
      const top = await ev(`const r = document.querySelector("#datePick .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 };`);
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: top.x, y: top.y, id: 72 }] });
      for (let k = 1; k <= 12; k++) { await sleep(25); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: top.x, y: top.y + 42 * k, id: 72 }] }); }   // (504 points: past half of a card as high as the screen, his ask of 28 Dec 2026; 360 closed the shorter one)
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(60);
      out.pulled = await ev(`return { up: !!fns.datePicker() && !$("datePick").hidden, cover: !!$("dpShield") && !$("dpShield").hidden };`); await sleep(700);
      out.pulled.later = await ev(`return { up: !!fns.datePicker() && !$("datePick").hidden, cover: !!$("dpShield") && !$("dpShield").hidden };`);
      const more = await ev(`const el = [...$("rows").querySelectorAll(".more-btn")].filter((x) => x.getClientRects().length && !x.hidden)[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); await __wait(250); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      if (more) { await tapAt(more); await sleep(500); out.next = await ev(`return !$("whenBg").hidden;`); }
    }
  } else if (SCENE === "r55-menu" || SCENE === "r55-pulltap") {   // check round 55: CN-1 a tap on a row of Repeat's menu as a sync shuts Bob (in an iPhone's order; and held a second by a real finger): the menu goes with the days, the tap lands on nothing (Complete set behind logged a set); CN-2 a tap begun during the pull's slide, let go just after the days close: it lands on nothing (round 54 let it go at the pull's close)
    const sets = () => ev(`return maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0);`);
    const after = () => ev(`const v = i.get().view; return { up: !!fns.datePicker() && !$("datePick").hidden, view: v.name + "/" + (v.id || ""), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), menu: !$("whenBg").hidden, sets: maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0), cover: !!$("dpShield") && !$("dpShield").hidden };`);
    const shutJs = `const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render();`;
    const unshut = () => ev(`const b = maps.clients.get("c2"), c = { ...b }; delete c.birthday; delete c.parent; maps.clients.set("c2", c); return true;`);
    const openDays = async () => { await ev(`fns.addedOff(); fns.closeDatePicker(); await __wait(200); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`); const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(q); await opened; await sleep(600); };
    const row = () => ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Every 2 Weeks"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    if (SCENE === "r55-menu") {
      await openDays(); await tapDay(await dayOf(10)); await tap("#dpRepBtn"); await sleep(500);
      const pt = await row(); out.before = await sets();
      out.clicked = await ev(`const x = ${pt.x}, y = ${pt.y};
        const P = (type, el) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 81, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: x, clientY: y, view: window }));
        const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
        P("pointerdown", document.elementFromPoint(x, y)); await __wait(20); ${shutJs} await __wait(40);
        P("pointerup", document.elementFromPoint(x, y)); await new Promise((r) => setTimeout(r, 10));
        const el = document.elementFromPoint(x, y); M("mousedown", el); M("mouseup", el); M("click", el); return el ? (el.id || el.tagName) : null;`);
      await sleep(700); out.quick = await after();
      await unshut(); await openDays(); await tapDay(await dayOf(10)); await tap("#dpRepBtn"); await sleep(500);
      const q2 = await row();
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q2.x, y: q2.y, id: 82 }] }); await sleep(200);
      await ev(`${shutJs} return true;`); await sleep(800);
      out.heldDuring = await after();
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
      out.held = await after();
    } else {
      await ev(`const t = maps.trainings.get("t1"), ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }); maps.trainings.set("t1", { ...t, rows: [ex("a", "1", "Bench Press"), ex("b", "2", "Seated Row"), ex("c", "3", "Squat")] }); return true;`);
      await openDays(); await ev(`fns.closeDatePicker(); await __wait(300); return true;`);
      const cs = await ev(`const els = [...document.querySelectorAll("label.complete")].filter((x) => x.getClientRects().length); const el = els.find((x) => { const r = x.getBoundingClientRect(); return r.top > innerHeight * 0.45 && r.bottom < innerHeight - 20; }) || null; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      out.found = !!cs;
      if (cs) {
        const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); { const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(q); } await opened; await sleep(600);
        out.before = await sets();
        const top = await ev(`const r = document.querySelector("#datePick .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 };`);
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: top.x, y: top.y, id: 83 }] });
        for (let k = 1; k <= 12; k++) { await sleep(25); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: top.x, y: top.y + 42 * k, id: 83 }] }); }   // (504 points: past half of a card as high as the screen, his ask of 28 Dec 2026; 360 closed the shorter one)
        await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(50);
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: cs.x, y: cs.y, id: 84 }] });
        out.closedAt = await ev(`const t0 = performance.now(); for (let k = 0; k < 60 && !!fns.datePicker(); k++) await __wait(20); return Math.round(performance.now() - t0);`); await sleep(50);
        await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
        out.after = await after();
      }
    }
  } else if (SCENE === "r56-flick" || SCENE === "r56-othermenu") {   // check round 56: CO-1 with Reduce Motion a short sharp flick closes the days at the lift: no cover, a tap 150 ms on goes through (the cover stood 350 ms and ate it); CO-2 a menu over the days that is not Repeat's (a message's link menu): its row tapped as a sync shuts Bob is picked, not eaten (round 55 followed it, the menu staying up)
    const openDays = async () => { const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450); const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(q); await opened; await sleep(600); };
    if (SCENE === "r56-flick") {
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await sleep(100);
      const tgt = await ev(`const els = [...document.querySelectorAll("label.complete")].filter((x) => x.getClientRects().length); const el = els.find((x) => { const r = x.getBoundingClientRect(); return r.top + r.height / 2 > innerHeight * 0.45 && r.bottom < innerHeight - 30; }) || els[els.length - 1]; const r = el.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      out.before = await ev(`return maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0);`);
      await ev(`fns.openDatePicker({ clientId: "c1", title: "Reschedule", selected: fns.today(), onPick() {} }); await __wait(600); return true;`);   // (a one-day picker, whose sheet a short flick closes)
      // the flick as an iPhone's samples, made up in the page at exact times (Chrome's own touches come too unevenly to make one): still 47 ms, then +11 and +23 points 5 ms apart, the lift (8 ms apart closed the shorter card this was before his ask of 28 Dec 2026: Apple's rule asks a quarter of the card's height of where it would coast to)
      out.flick = await ev(`const r0 = $("dpTitle").getBoundingClientRect(), x = Math.round(r0.left + r0.width / 2), y0 = Math.round(r0.top + r0.height / 2), el = document.elementFromPoint(x, y0);
        const spin = (ms) => { const e = performance.now() + ms; while (performance.now() < e) {} };
        const P = (type, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 93, pointerType: "touch", isPrimary: true, button: type === "pointermove" ? -1 : 0, buttons: type === "pointerup" ? 0 : 1, clientX: x, clientY: y, view: window }));
        const T = (type, y) => { const tt = new Touch({ identifier: 9, target: el, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y, radiusX: 10, radiusY: 10, force: 1 }); const live = type === "touchend" ? [] : [tt]; return el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches: live, targetTouches: live, changedTouches: [tt], view: window })); };
        P("pointerdown", y0); T("touchstart", y0); spin(47);
        for (const dy of [11, 23]) { P("pointermove", y0 + dy); T("touchmove", y0 + dy); spin(5); }
        P("pointerup", y0 + 23); T("touchend", y0 + 23);
        await __wait(40); return { up: !$("datePick").hidden, cover: !!$("dpShield") && !$("dpShield").hidden };`);
      await sleep(100);
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: tgt.x, y: tgt.y, id: 94 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
      out.after = await ev(`return { up: !$("datePick").hidden, cover: !!$("dpShield") && !$("dpShield").hidden, sets: maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0) };`);
    } else {
      await openDays(); await tapDay(await dayOf(10)); await sleep(200);
      await ev(`window.__picked = false; const a = document.createElement("button"); a.id = "fakeLink"; a.type = "button"; a.textContent = "link"; a.style.cssText = "position:fixed;top:120px;left:24px;width:60px;height:40px;z-index:70"; document.body.appendChild(a); fns.showMenu(a, [{ label: "Copy Link", onPick() { window.__picked = true; } }], {}); await __wait(500); return true;`);   // (a menu outside the page, as a message banner's link menu: the page's redraw leaves it up)
      const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Copy Link"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      out.clicked = await ev(`const x = ${pt.x}, y = ${pt.y};
        const P = (type, el) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 92, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: x, clientY: y, view: window }));
        const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
        P("pointerdown", document.elementFromPoint(x, y)); await __wait(20);
        const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(40);
        P("pointerup", document.elementFromPoint(x, y)); await new Promise((r) => setTimeout(r, 10));
        const el = document.elementFromPoint(x, y); M("mousedown", el); M("mouseup", el); M("click", el); return el ? (el.id || el.tagName + "." + String(el.className || "").split(" ")[0]) : null;`);
      await sleep(600);
      out.after = await ev(`return { picked: window.__picked, menu: !$("whenBg").hidden, days: !!fns.datePicker(), cover: !!$("dpShield") && !$("dpShield").hidden };`);
    }
  } else if (SCENE === "r57-pulltap" || SCENE === "r57-menutouch") {   // check round 57: CP-1 a tap begun during the pull's slide, let go just before its end (its click 10 ms on, after the close) lands on nothing (round 56 let any press let go under 120 ms before the close go with the pull's own); CP-2 with Repeat's menu up, a press on a day held while a sync redraws the days: its release is heard, so a later close with no finger down raises no cover (the iPhone sent it to the day drawn away, and the cover stood 30 s over every tap)
    const state = () => ev(`return { days: !$("datePick").hidden, cover: !!$("dpShield") && !$("dpShield").hidden, menu: !$("whenBg").hidden, sets: maps.trainings.get("t1").rows.reduce((s, r) => s + (Number(r.setsDone) || 0), 0) };`);
    if (SCENE === "r57-pulltap") {
      await ev(`const t = maps.trainings.get("t1"), ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }); maps.trainings.set("t1", { ...t, rows: ["a", "b", "c", "d", "e", "f"].map((id, k) => ex(id, String(k + 1), ["Bench Press", "Seated Row", "Squat", "Lunge", "Plank", "Curl"][k])) }); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
      await ev(`fns.openDatePicker({ clientId: "c1", title: "Reschedule", selected: fns.today(), onPick() {} }); await __wait(700); return true;`);
      const b = await ev(`const s = document.querySelector("#datePick .sheet").getBoundingClientRect(); $("datePick").style.visibility = "hidden"; const els = [...document.querySelectorAll("label.complete")].filter((x) => x.getClientRects().length).map((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; }); $("datePick").style.visibility = ""; return els.find((c) => c.y > s.top + 20 && c.y < s.bottom - 60) || null;`);
      out.found = !!b;
      if (b) {
        out.before = await state();
        await ev(`const orig = window.setTimeout; window.__B = null; window.setTimeout = function (fn, ms, ...a) {
            if (typeof fn === "function" && String(fn).includes("shEnd")) { window.setTimeout = orig;
              return orig(() => { const B = window.__B; if (B) { B.P("pointerup"); const e0 = performance.now() + 2; while (performance.now() < e0) {} }
                fn();
                if (B) orig(() => { const el = document.elementFromPoint(B.x, B.y); window.__Bclick = el ? (el.id || el.tagName) : null; B.M("mousedown", el); B.M("mouseup", el); B.M("click", el); }, 8); }, ms); }
            return orig(fn, ms, ...a); }; return true;`);   // the pull's slide timer: B let go 2 ms before the close, its click 10 ms after its release
        const top = await ev(`const r = document.querySelector("#datePick .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 };`);
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: top.x, y: top.y, id: 95 }] });
        for (let s = 1; s <= 12; s++) { await sleep(25); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: top.x, y: top.y + 42 * s, id: 95 }] }); }   // (504 points: past half of a card as high as the screen, his ask of 28 Dec 2026; 360 closed the shorter one)
        await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(150);
        out.bOn = await ev(`const x = ${b.x}, y = ${b.y}, down = document.elementFromPoint(x, y);
            const P = (type) => down.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 96, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: x, clientY: y, view: window }));
            const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
            window.__B = { x, y, P, M }; P("pointerdown"); return down ? (down.id || down.tagName) : null;`);
        await sleep(1000);
        out.after = await state(); out.bClick = await ev(`return window.__Bclick || null;`);
      }
    } else {
      const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
      { const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await tapAt(q); } await opened; await sleep(600);
      await tapDay(await dayOf(10)); await sleep(300); await tap("#dpRepBtn"); await sleep(600);
      out.menuUp = await ev(`return !$("whenBg").hidden;`);
      const d12 = await dayOf(12);
      const pt = await ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${d12.slice(0, 7)}"] button[data-day="${d12}"]'); const r = b.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
      out.press = await ev(`const x = ${pt.x}, y = ${pt.y}, down = document.elementFromPoint(x, y);
        const P = (type, el) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 97, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: x, clientY: y, view: window }));
        const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
        P("pointerdown", down); await __wait(900);
        const t = maps.trainings.get("t1"); maps.trainings.set("tb", { ...t, id: "tb", clientId: "c2", date: fns.today(), title: "Legs" }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(50);
        const r = { connected: down.isConnected };
        P("pointerup", down); await __wait(10);   /* an iPhone sends the release to the element the touch began on */
        const el = document.elementFromPoint(x, y); M("mousedown", el); M("mouseup", el); M("click", el); return r;`);
      await sleep(1500);
      await ev(`const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(200); return true;`);
      out.closed = await state();
      await sleep(1000);
      const m = await mid("#tMore"); if (m) { await tapAt(m); await sleep(500); out.tMoreMenu = await ev(`return !$("whenBg").hidden;`); }
    }
  } else if (SCENE === "r58-mac" || SCENE === "r58-hold21" || SCENE === "r58-lost") {   // check round 58: CQ-1 (a Mac, argv[5] "today=...") a press that closes Repeat's menu, dragged off the days and let go on Done: the days still redraw and the months never follow the mouse after; CQ-2 + held 21 s by a finger as a sync closes the days: its release lands on nothing (round 57 dropped a press held over 20 s); a press whose release goes unheard: the cover a later close raises ends at the first tap on it
    if (SCENE === "r58-mac") {   // (argv[5] "today=2026-12-03": a Mac's mouse, every day from the 3rd on open)
      const click = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", buttons: 1, clickCount: 1 }); await sleep(60); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(250); };
      const opened = ev(`fns.copyWorkout("t1"); return true;`); await sleep(450);
      { const q = await ev(`const b = $("pickList").querySelector('button[data-id="c2"]'); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); await click(q); await opened; await sleep(700); }
      const mo = await ev(`return fns.datePicker().month;`), dayAt = (k) => ev(`const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${k}"]'); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      await click(await dayAt(mo + "-10")); await sleep(400);
      await click(await mid("#dpRepBtn")); await sleep(600); out.menuUp = await ev(`return !$("whenBg").hidden;`);
      const p12 = await dayAt(mo + "-12"), line = await mid("#dpRepLabel");   /* (v389: no line under the month; Repeat's label, off the days too) */
      await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p12.x, y: p12.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: p12.x, y: p12.y, button: "left", buttons: 1, clickCount: 1 }); await sleep(120);
      for (let k = 1; k <= 6; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p12.x + (line.x - p12.x) * k / 6, y: p12.y + (line.y - p12.y) * k / 6, button: "left", buttons: 1 }); await sleep(30); }
      await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: line.x, y: line.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(500);   // let go on Repeat's label under the month, off the days
      out.redraw = await ev(`const old = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-14"]'); const t = maps.trainings.get("t1"); maps.trainings.set("tb", { ...t, id: "tb", clientId: "c2", date: ${JSON.stringify(mo + "-14")}, title: "Legs" }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(1500); return { oldConnected: !!old && old.isConnected, legs: /Legs/.test((document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-14"]') || {}).textContent || "") };`);
      const p15 = await dayAt(mo + "-15"); await click(p15); await sleep(300);
      const tx = () => ev(`return getComputedStyle(document.querySelector("#dpGrid .dp-track")).transform;`);
      out.before = await tx();
      for (let k = 1; k <= 8; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p15.x - 20 * k, y: p15.y }); await sleep(30); }
      await sleep(200); out.after = await tx();
      await click(await dayAt(mo + "-17")); await sleep(300); out.ticks = await ev(`return fns.dpDays().filter((k) => !k.endsWith("-10")).sort();`);
    } else if (SCENE === "r58-hold21") {
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200);
      const pr = await mid("#dpEndPlus");
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 98 }] }); await sleep(21000);
      await ev(`const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(300); return true;`);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800);
      out.after = await ev(`return { days: !$("datePick").hidden, sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), cover: !!$("dpShield") && !$("dpShield").hidden };`);
    } else {
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await sleep(200);
      await ev(`const el = $("dpTitle"), r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, composed: true, pointerId: 99, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: r.left + 5, clientY: r.top + 5, view: window })); return true;`);   // a press whose release is never heard
      await sleep(400);
      await ev(`const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(300); return true;`);
      out.coverUp = await ev(`return !!$("dpShield") && !$("dpShield").hidden;`);
      const m = await mid("#tMore");
      await tapAt(m); await sleep(500); out.first = await ev(`return { menu: !$("whenBg").hidden, cover: !!$("dpShield") && !$("dpShield").hidden };`);
      await tapAt(m); await sleep(500); out.second = await ev(`return { menu: !$("whenBg").hidden, cover: !!$("dpShield") && !$("dpShield").hidden };`);
    }
  } else if (SCENE === "r59-palm" || SCENE === "r59-hide" || SCENE === "r59-menu") {   // check round 59: CR-1 a second finger (or a palm) on the cover while the first still holds +: the cover stays, the first one's lift lands on nothing (Add note opened behind); CR-2 the app put away with a finger on the days: that press ends, the days redraw after (they waited for good); CR-3 Repeat's menu up, + held: the press closes the menu and steps nothing (it stepped under the open menu)
    await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await repeatTo("Every Week"); await sleep(200);
    if (SCENE === "r59-palm") {
      const pr = await mid("#dpEndPlus");
      out.res = await ev(`const x = ${pr.x}, y = ${pr.y}, a = document.elementFromPoint(x, y);
        const P = (type, el, id, primary, px, py) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: id, pointerType: "touch", isPrimary: primary, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: px, clientY: py, view: window }));
        const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
        P("pointerdown", a, 201, true, x, y); await __wait(1200);
        const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(200);
        const coverUp = !$("dpShield").hidden;
        const cov = document.elementFromPoint(40, 200); P("pointerdown", cov, 202, false, 40, 200); await __wait(60); P("pointerup", cov, 202, false, 40, 200); await __wait(100);   /* a second finger or a palm, the first still down */
        const coverAfterB = !$("dpShield").hidden;
        P("pointerup", a, 201, true, x, y); await __wait(10); const el = document.elementFromPoint(x, y); M("mousedown", el); M("mouseup", el); M("click", el);
        await __wait(600);
        return { coverUp, coverAfterB, clickOn: el ? (el.id || el.tagName) : null, sheets: [...document.querySelectorAll(".sheet-bg")].filter((s) => !s.hidden).map((s) => s.id), cover: !$("dpShield").hidden };`);
    } else if (SCENE === "r59-hide") {
      const mo = await ev(`return fns.datePicker().month;`);
      out.res = await ev(`const d = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-12"]'), r = d.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        d.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, composed: true, pointerId: 203, pointerType: "touch", isPrimary: true, button: 0, buttons: 1, clientX: x, clientY: y, view: window }));
        await __wait(200);
        Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" }); document.dispatchEvent(new Event("visibilitychange")); await __wait(100);
        delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event("visibilitychange")); await __wait(300);
        const t = maps.trainings.get("t1"); maps.trainings.set("legs27", { ...t, id: "legs27", clientId: "c2", date: ${JSON.stringify(mo + "-27")}, title: "Legs", rows: [] }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(900);
        const b = document.querySelector('#dpGrid .dp-track > .cal[data-month="${mo}"] button[data-day="${mo}-27"]'); return { chip: !!b && /Legs/.test(b.textContent) };`);
    } else {
      await tap("#dpRepBtn"); await sleep(600);
      out.menuUp = await ev(`return !$("whenBg").hidden;`);
      const pr = await mid("#dpEndPlus");
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 204 }] }); await sleep(1500);
      out.during = await ev(`return { menu: !$("whenBg").hidden, v: $("dpEndV").textContent };`);
      await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
      out.after = await ev(`return { menu: !$("whenBg").hidden, v: $("dpEndV").textContent, every: $("dpRepV").textContent };`);
    }
  } else if (SCENE.startsWith("v389-")) {   // v389 (the owner's asks and picks of 21 Dec 2026: B, "the x everywhere", "Yes ask if Apple asks", the note "above the glass bar"): see sheets-v389.test.js
    const asked = () => ev(`const q = !$("whenBg").hidden ? $("whenPop").querySelector(".mtitle") : null; if (!q) return null; const row = [...$("whenPop").querySelectorAll(".wopt")].find((b) => b.textContent.trim() === "Discard Changes"); if (!row) return { words: q.textContent, onTop: false }; const r = row.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { words: q.textContent, onTop: !!el && row.contains(el) };`);
    const esc = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };
    const pull = async (sel) => { const s = await ev(`const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 14 };`); await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: s.x, y: s.y, id: 9 }] }); for (let k = 1; k <= 16; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: s.x, y: s.y + k * 30, id: 9 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1000); };
    const head = (bgId, xId) => ev(`const bg = $(${JSON.stringify(bgId)}), sh = bg.querySelector(".sheet"), s = sh.getBoundingClientRect(), x = $(${JSON.stringify(xId)}), h = sh.querySelector("h3, .sheet-title"), xr = x && x.getClientRects().length ? x.getBoundingClientRect() : null, hr = h.getBoundingClientRect();
      return { up: !bg.hidden, x: xr ? { l: Math.round(xr.left - s.left), t: Math.round(xr.top - s.top), w: Math.round(xr.width), pvx: x.classList.contains("pv-x"), label: x.getAttribute("aria-label"), inHead: !!x.closest(".x-head") } : null, title: { align: getComputedStyle(h).textAlign, size: getComputedStyle(h).fontSize, mid: Math.round(hr.left + hr.width / 2 - (s.left + s.width / 2)) }, cancels: [...sh.querySelectorAll("button")].filter((b) => /^Cancel$/.test(b.textContent.trim())).length };`);
    if (SCENE === "v389-top") {   // the date sheets' top and month: the copy sheet (several days) and a one-day sheet (Reschedule), on the owner's iPhone home-screen size (402 x 812, a finger)
      const more = () => ev(`const dn = document.querySelector("#dpGrid .dp-track > .cal button:not(.out) .dn"); return { circle: dn ? Math.round(dn.getBoundingClientRect().width) : null, line: { hidden: $("dpLine").hidden, text: $("dpLine").textContent }, coarse: matchMedia("(pointer: coarse)").matches };`);
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await sleep(300);
      out.copy = { ...(await head("datePick", "dpCancel")), ...(await more()) };
      await ev(`fns.closeDatePicker(); await __wait(300); fns.openDatePicker({ clientId: "c1", moving: "t1", title: "Reschedule", selected: fns.today(), ok: () => true, onPick: () => {} }); await __wait(600); return true;`);
      out.one = { ...(await head("datePick", "dpCancel")), ...(await more()) };
    } else if (SCENE === "v389-esc") {   // the copy sheet with a date picked: Escape asks (it closed the dates unasked); Escape again closes the question only; the X asks; Discard Changes closes
      const st = async () => ({ up: await ev(`return !$("datePick").hidden && !!fns.datePicker();`), picks: await ev(`const dp = fns.datePicker(); return dp && dp.multi ? dp.multi.picks.size : null;`), asked: await asked() });
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await sleep(400);
      await esc(); await sleep(500); out.first = await st();
      await esc(); await sleep(500); out.second = await st();
      await tap("#dpCancel"); await sleep(500); out.x = await st();
      await pickMenu("Discard Changes"); await sleep(500); out.after = await st();
      await toBob(`fns.copyWorkout("t1"); return true;`); await sleep(400); await tap("#dpCancel"); await sleep(500); out.none = await st();   // nothing picked: the X closes at once
    } else if (SCENE === "v389-gone") {   // the question goes with the days, however they close: the X asked with a date picked, then a sync closes the days under it (the workout deleted on the coach's other device; Bob shut)
      const st = async () => ({ up: await ev(`return !$("datePick").hidden && !!fns.datePicker();`), asked: await asked(), layer: await ev(`return { dq: document.body.classList.contains("dq-up"), dim: !$("whenBg").hidden, mainInert: !!document.querySelector("main").inert };`) });
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await sleep(400);
      await tap("#dpCancel"); await sleep(500); out.asked = await st();
      await ev(`window.__t1 = JSON.parse(JSON.stringify(maps.trainings.get("t1"))); maps.trainings.delete("t1"); fns.render(); await __wait(400); return true;`); await sleep(400); out.deleted = await st();
      await ev(`maps.trainings.set("t1", JSON.parse(JSON.stringify(window.__t1))); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
      await toBob(`fns.copyWorkout("t1"); return true;`); { const k = await dayOf(11); if (!k) { out.dbg = await ev(`const v = i.get().view; return { view: v.name + "/" + (v.id || ""), sheets: [...document.querySelectorAll(".sheet-bg")].filter((x) => !x.hidden).map((x) => x.id), dim: !$("whenBg").hidden, t1: maps.trainings.has("t1"), body: document.body.className };`); throw new Error("no days: " + JSON.stringify(out.dbg) + " first: " + JSON.stringify([out.asked, out.deleted])); } await tapDay(k); } await sleep(400);
      await tap("#dpCancel"); await sleep(500); out.asked2 = await st();
      await ev(`const b = maps.clients.get("c2"); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); fns.render(); await __wait(400); return true;`); await sleep(400); out.shut = await st();
    } else if (SCENE === "v389-r1") {   // check round 1: SA-1 a second ask keeps the one question on top (a Mac's Return on the X a click focused); a finger's tap on the dim as a pull springs home, its question up since the lift (28 Dec 2026); SA-2 a press on Discard Changes as a sync closes the days goes nowhere; SA-3 Alternatives' dim asks
      const st = async () => ({ asked: await asked(), layer: await ev(`const a = document.activeElement; return { dq: document.body.classList.contains("dq-up"), inert: !!$("whenBg").inert, active: a && a.classList && a.classList.contains("wopt") ? "row:" + a.textContent.trim() : a ? (a.id || a.tagName) : null };`) });
      const clickAt = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", buttons: 1, clickCount: 1 }); await sleep(50); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", buttons: 0, clickCount: 1 }); await sleep(150); };
      const enter = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); };
      const dimOf = (bgId) => ev(`const s = $(${JSON.stringify(bgId)}).querySelector(".sheet").getBoundingClientRect(); return { x: Math.round(s.left + s.width / 2), y: Math.max(4, Math.round(s.top / 2)) };`);
      const rid = await ev(`return maps.trainings.get("t1").rows[0].id;`);
      // SA-1, a Mac: words typed in Add instructions, the X clicked (the question up, Chrome's place on the X), then Return on it
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); fns.editNote("t1", ${JSON.stringify(rid)}, false); await __wait(800); const f = $("noteField"); f.value = "Keep elbows tucked"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      await clickAt(await mid("#noteNo")); await sleep(500); out.mac1 = await st();
      await enter(); await sleep(600); out.mac2 = await st();
      await esc(); await sleep(500); out.macEsc = { ...(await st()), up: await ev(`return !$("noteSheet").hidden && $("noteField").value;`) };
      await ev(`fns.closeAll && fns.closeAll(); return true;`); await tap("#noteNo"); await sleep(500); if (await asked()) { await pickMenu("Discard Changes"); await sleep(500); }
      // SA-1, a finger: words typed in Goals, a slide down that springs back, its question up since the lift (Apple's, 28 Dec 2026; seen from 0.13 s on), and a tap on the dim meanwhile: the question goes, the words stay; the X then asks again
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.editText({ keep: "goals:c1", title: "Goals", lead: "Jane sees these too and can change them.", value: "", placeholder: "Add goals in your own words", max: 500, onSave: () => {} }); await __wait(800); const f = $("textField"); f.value = "Run a 5k"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      { const dim = await dimOf("textSheet"), s = await ev(`const r = document.querySelector("#textSheet .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 14 };`);
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: s.x, y: s.y, id: 31 }] }); for (let k = 1; k <= 16; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: s.x, y: s.y + k * 30, id: 31 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await sleep(160); out.lifted = await asked(); await tapAt(dim); await sleep(1200); out.spring = { ...(await st()), up: await ev(`return !$("textSheet").hidden && $("textField").value;`) }; await tap("#textNo"); await sleep(500); out.xAgain = await st(); }
      if (await asked()) { await pickMenu("Discard Changes"); await sleep(600); }
      // SA-2: the X's question over the days, a tap on Discard Changes in WebKit's order (pointerdown, a sync during the press that shuts Bob, pointerup, the click 10 ms later, hit-tested then): it lands on nothing
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await sleep(400);
      await tap("#dpCancel"); await sleep(600); out.q = await asked();
      { const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Discard Changes"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, inBg: $("whenBg").contains(b) };`);
        out.rowInBg = pt.inBg;
        out.clicked = await ev(`const x = ${pt.x}, y = ${pt.y}; window.__through = []; window.addEventListener("click", (e) => { const t = e.target; if (!(t.closest && t.closest("#whenBg, #datePick, #dpShield"))) window.__through.push(t.id || t.className || t.tagName); }, true);
          const P = (type, el) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 71, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerdown" ? 1 : 0, clientX: x, clientY: y, view: window }));
          const M = (type, el) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, composed: true, button: 0, buttons: type === "mousedown" ? 1 : 0, detail: 1, clientX: x, clientY: y, view: window }));
          P("pointerdown", document.elementFromPoint(x, y)); await __wait(20);
          const b = maps.clients.get("c2"); window.__bob = JSON.parse(JSON.stringify(b)); maps.clients.set("c2", { ...b, birthday: "2018-05-05", parent: { name: "Ann Stone", phone: "+1 555 0101" } }); const { ui } = await import("/app/state.js"); ui.render(); await __wait(40);
          P("pointerup", document.elementFromPoint(x, y)); await new Promise((r) => setTimeout(r, 10));
          const el = document.elementFromPoint(x, y); M("mousedown", el); M("mouseup", el); M("click", el); return el ? (el.id || el.className || el.tagName) : null;`); await sleep(700);
        out.sync = await ev(`const a = document.activeElement, v = i.get().view; return { days: !!fns.datePicker() && !$("datePick").hidden, q: !$("whenBg").hidden, through: window.__through, active: a && /^(INPUT|TEXTAREA)$/.test(a.tagName) ? a.tagName : null, view: v.name + "/" + (v.id || "") };`); }
      await ev(`maps.clients.set("c2", window.__bob); fns.render(); await __wait(300); const s = $("dpShield"); if (s) s.hidden = true; return true;`); await sleep(300);
      // SA-3: Alternatives, a name typed, then a tap on the dim
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); maps.trainings.get("t1").rows[0].alts = []; fns.editAlts("t1", ${JSON.stringify(rid)}, false); await __wait(800); const b = document.querySelector("#altSheet .alt-addb"); if (b) b.click(); await __wait(400); const f = document.querySelector("#altSheet .alt-field"); if (f) { f.value = "Push-Up"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); } return !!f;`); await sleep(500);
      await tapAt(await dimOf("altSheet")); await sleep(600); out.altTop = { asked: await asked(), up: await ev(`return !$("altSheet").hidden;`) };   // a phone (28 Dec 2026, every card as high as Apple's): nothing of the dim is above the card, a tap at its top closes and asks nothing
      await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true }); await sleep(600);   // an iPad: the card is as tall as what is in it, the dim over it
      await tapAt(await dimOf("altSheet")); await sleep(600);
      out.altDim = { asked: await asked(), up: await ev(`return !$("altSheet").hidden;`), alts: await ev(`return maps.trainings.get("t1").rows[0].alts || [];`) };
      if (out.altDim.asked) { await pickMenu("Discard Changes"); await sleep(600); }
      out.altAfter = { up: await ev(`return !$("altSheet").hidden;`), alts: await ev(`return maps.trainings.get("t1").rows[0].alts || [];`) };
      await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(500);
    } else if (SCENE === "v389-up") {   // check round 1, SA-4: Move to's list a level down (a template in a folder), as Files' Move sheet: the round back button in the X's place, the X at the right; at the top the X at the left
      const lay = () => ev(`const sh = document.querySelector("#pickSheet .sheet"), s = sh.getBoundingClientRect(), b = (el) => { if (!el || el.hidden || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { l: Math.round(r.left - s.left), t: Math.round(r.top - s.top), r: Math.round(s.right - r.right), w: Math.round(r.width) }; }, h = $("pickTitle").getBoundingClientRect();
        return { up: b($("pickUp")), round: $("pickUp").classList.contains("pv-x"), name: $("pickUpName") ? $("pickUpName").textContent : null, x: b($("pickNo")), mid: Math.round(h.left + h.width / 2 - (s.left + s.width / 2)), order: [...$("pickSheet").querySelectorAll("#pickUp, #pickTitle, #pickNo")].filter((e) => !e.hidden).map((e) => e.id) };`);
      const mk = `const mk = (id, t) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.dataset.id = id; b.textContent = t; li.append(b); return li; };`;
      await ev(`${mk} window.__pick = fns.sheetList({ title: "Fat Burn", rows: [mk("a", "Week 1"), mk("b", "Week 2")], up: "Templates" }); await __wait(700); return true;`);
      out.deep = await lay();
      await tap("#pickUp"); await sleep(500); out.res = await ev(`return await Promise.race([window.__pick, new Promise((r) => setTimeout(() => r("pending"), 300))]);`);
      await ev(`${mk} window.__pick = fns.sheetList({ title: "Move “Push day” To", rows: [mk("a", "My Templates"), mk("b", "Fat Burn")] }); await __wait(700); return true;`);
      out.top = await lay();
      await tap("#pickNo"); await sleep(500); out.res2 = await ev(`return await Promise.race([window.__pick, new Promise((r) => setTimeout(() => r("pending"), 300))]);`);
    } else if (SCENE === "v389-follow") {   // a phone's keyboard going down as the X is tapped slides the sheet to the foot (measured on the iOS 27.2 simulator): the question follows its X; played here by a window 174 points shorter, which moves the sheet and its X up as well
      const rid = await ev(`return maps.trainings.get("t1").rows[0].id;`);
      const rel = () => ev(`const x = $("noteNo").getBoundingClientRect(), pop = $("whenPop").getBoundingClientRect(); return { up: !$("whenBg").hidden, xBottom: Math.round(x.bottom), xTop: Math.round(x.top), popTop: Math.round(pop.top), popBottom: Math.round(pop.bottom), popLeft: Math.round(pop.left), xLeft: Math.round(x.left) };`);
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); fns.editNote("t1", ${JSON.stringify(rid)}, false); await __wait(800); const f = $("noteField"); f.value = "Keep elbows tucked"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      await tap("#noteNo"); await sleep(600); out.phone = [await rel()];   // a phone (28 Dec 2026, every card as high as Apple's): the card stands under the clock whatever the window's height, its X and the question with it
      await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 700, deviceScaleFactor: 3, mobile: true }); await sleep(900); out.phone.push(await rel());
      await esc(); await sleep(400);
      await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true }); await sleep(900);   // an iPad: the sheet stands at the foot
      await tap("#noteNo"); await sleep(600); out.before = await rel();
      await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1006, deviceScaleFactor: 2, mobile: true }); await sleep(900); out.after = await rel();
      await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true }); await sleep(900); out.back = await rel();
    } else if (SCENE === "v389-r2") {   // check round 2: SB-1 the days scrolled to their last week, a phone on its side: Escape's question in sight; SB-2 a slide down's own question, up at the lift (28 Dec 2026), hung from where the X stands once home; SB-3 the X in the sheet's glass; SB-4 a held Return presses no row; SB-5 the second Escape gives the box its place back
      const enterKey = (rep) => p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r", autoRepeat: !!rep });
      const enterUp = () => p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
      const rel = (x) => ev(`const a = $(${JSON.stringify(x)}).getBoundingClientRect(), pop = $("whenPop").getBoundingClientRect(); return { up: !$("whenBg").hidden, dy: Math.round(pop.top - a.bottom), dx: Math.round(pop.left - a.left), popTop: Math.round(pop.top), xTop: Math.round(a.top) };`);
      const fill = (x) => ev(`const b = $(${JSON.stringify(x)}); return getComputedStyle(b).backgroundColor;`);
      // SB-1: a phone on its side, the days scrolled to their last week, a day ticked, Escape
      await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 3, mobile: true }); await sleep(500);
      await toBob(`fns.copyWorkout("t1"); return true;`); await sleep(300);
      out.side = await ev(`const sh = $("datePick").querySelector(".sheet"); sh.scrollTop = 99999; await __wait(300); const m = fns.datePicker().month, s = sh.getBoundingClientRect(), last = () => [...document.querySelectorAll('#dpGrid .dp-track > .cal[data-month="' + m + '"] button[data-day]:not([disabled])')].filter((b) => { const r = b.getBoundingClientRect(); return r.top > Math.max(40, s.top) && r.bottom < Math.min(innerHeight, s.bottom) - 4 && r.left >= s.left && r.right <= s.right; }).pop(); let b = last(); for (let n = 0; !b && n < 12; n++) { sh.scrollTop -= 24; await __wait(60); b = last(); } if (!b) return null;   /* a month of four weeks (Feb 2027): its last week stands above the foot, so a little up to it */ const r = b.getBoundingClientRect(); return { scrolled: sh.scrollTop, x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      out.sideOpen = await ev(`const dp = fns.datePicker(); return { open: !!dp && !$("datePick").hidden, multi: !!(dp && dp.multi), hit: (() => { const el = document.elementFromPoint(${out.side ? out.side.x : 0}, ${out.side ? out.side.y : 0}); return el ? (el.id || el.className || el.tagName) + "|" + (el.closest("button") ? el.closest("button").getAttribute("data-day") : "") : null; })() };`);
      if (out.side) { await tapAt(out.side); await sleep(400); }
      out.sidePicks = await ev(`const dp = fns.datePicker(); return dp && dp.multi ? dp.multi.picks.size : null;`);
      await esc(); await sleep(600); out.sideQ = { ...(await rel("dpCancel")), asked: await asked() };
      await esc(); await sleep(400); await ev(`fns.closeDatePicker(); return true;`); await sleep(300);
      await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(500);
      // SB-2: words in Goals, a slide down that springs back: where its question hangs as it comes up, in the very turn of the lift, and once the sheet is home
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.editText({ keep: "goals:c1", title: "Goals", lead: "Jane sees these too and can change them.", value: "", placeholder: "Add goals in your own words", max: 500, onSave: () => {} }); await __wait(800); const f = $("textField"); f.value = "Run a 5k"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      { const s = await ev(`document.addEventListener("touchend", () => { const q = !$("whenBg").hidden; window.__lift = { q, top: q ? Math.round(parseFloat($("whenPop").style.top)) : null, down: document.querySelector("#textSheet .sheet").style.transition !== "" }; }, { capture: true, once: true }); const r = document.querySelector("#textSheet .sheet").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 14 };`);
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: s.x, y: s.y, id: 41 }] }); for (let k = 1; k <= 16; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: s.x, y: s.y + k * 30, id: 41 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        out.during = await ev(`return window.__lift;`); await sleep(1200); out.spring = { ...(await rel("textNo")), asked: await asked() }; }
      if (await asked()) { await pickMenu("Discard Changes"); await sleep(600); }
      // SB-3: the X and Move to's back button in the sheet's glass, light and dark
      await ev(`fns.editText({ keep: "goals:c1", title: "Goals", lead: "x", value: "", placeholder: "", max: 500, onSave: () => {} }); await __wait(700); return true;`);
      out.glassLight = await fill("textNo");
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); await sleep(400);
      out.glassDark = await fill("textNo"); await tap("#textNo"); await sleep(500);
      await ev(`const mk = (id, t) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.dataset.id = id; b.textContent = t; li.append(b); return li; }; window.__pick = fns.sheetList({ title: "Fat Burn", rows: [mk("a", "Week 1")], up: "Templates" }); await __wait(700); return true;`);
      out.upDark = await fill("pickUp"); out.sheetDark = await ev(`return getComputedStyle(document.querySelector("#pickSheet .sheet")).backgroundColor;`);
      await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true }); await sleep(500); out.wideDark = [await fill("pickUp"), await ev(`return getComputedStyle(document.querySelector("#pickSheet .sheet")).backgroundColor;`)];   // an iPad
      await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(500); await tap("#pickNo"); await sleep(500);
      await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] }); await sleep(400);
      // SB-4: Mac keys: words in Add instructions, the keyboard's place on the X, Return held
      const rid = await ev(`return maps.trainings.get("t1").rows[0].id;`);
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); fns.editNote("t1", ${JSON.stringify(rid)}, false); await __wait(800); const f = $("noteField"); f.value = "Keep elbows tucked"; f.dispatchEvent(new Event("input", { bubbles: true })); $("noteNo").focus(); return true;`); await sleep(300);
      await enterKey(false); await sleep(120); for (let k = 0; k < 4; k++) { await enterKey(true); await sleep(40); } await enterUp(); await sleep(600);
      out.held = { asked: await asked(), up: await ev(`return !$("noteSheet").hidden && $("noteField").value;`), active: await ev(`const a = document.activeElement; return a && a.classList.contains("wopt") ? "row" : a ? a.id || a.tagName : null;`) };
      await esc(); await sleep(400); if (!(await ev(`return $("noteSheet").hidden;`))) { await tap("#noteNo"); await sleep(500); if (await asked()) { await pickMenu("Discard Changes"); await sleep(500); } }
      // SB-5: Mac keys: words typed in Goals, Escape, Escape
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.editText({ keep: "goals:c1", title: "Goals", lead: "x", value: "", placeholder: "", max: 500, onSave: () => {} }); await __wait(800); const f = $("textField"); f.focus(); f.value = "Run a 5k"; f.dispatchEvent(new Event("input", { bubbles: true })); return true;`); await sleep(300);
      await esc(); await sleep(500); out.esc1 = { asked: await asked(), active: await ev(`const a = document.activeElement; return a && a.classList.contains("wopt") ? "row" : a ? a.id || a.tagName : null;`) };
      await esc(); await sleep(500); out.esc2 = { asked: await asked(), active: await ev(`const a = document.activeElement; return a ? a.id || a.tagName : null;`), words: await ev(`return $("textField").value;`) };
    } else if (SCENE === "v389-r3") {   // check round 3: SC-1 a scroll by hand takes the X out of sight: the question goes with it; SC-2 a box scrolled back under the question (the keys going down) keeps it; SC-3 a touch on the days with the question up only closes it
      const qUp = () => ev(`return { up: !$("whenBg").hidden && !!$("whenPop").querySelector(".mtitle"), dq: document.body.classList.contains("dq-up") };`);
      // SC-1: a phone on its side, Dec 1 picked, the X, then the days scrolled to their foot
      await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 3, mobile: true }); await sleep(500);
      await toBob(`fns.copyWorkout("t1"); return true;`); await sleep(300);
      await tapDay(await dayOf(1)); await sleep(400); await tap("#dpCancel"); await sleep(600); out.side0 = await qUp();
      await ev(`const sh = $("datePick").querySelector(".sheet"); sh.scrollTop = 120; await __wait(250); return true;`); await sleep(500); out.sideSome = { ...(await qUp()), x: await ev(`return Math.round($("dpCancel").getBoundingClientRect().top);`) };
      await ev(`const sh = $("datePick").querySelector(".sheet"); sh.scrollTop = 99999; await __wait(250); return true;`); await sleep(600); out.sideFoot = { ...(await qUp()), x: await ev(`return Math.round($("dpCancel").getBoundingClientRect().bottom);`), picks: await ev(`const dp = fns.datePicker(); return dp && dp.multi ? dp.multi.picks.size : null;`) };
      await ev(`fns.closeDatePicker(); return true;`); await sleep(300);
      await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true }); await sleep(500);
      // SC-2: Add instructions holding ten lines, its box scrolled to its foot, the X, then the box scrolled back (as the keys' room goes)
      const rid = await ev(`return maps.trainings.get("t1").rows[0].id;`);
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); fns.editNote("t1", ${JSON.stringify(rid)}, false); await __wait(800); const f = $("noteField"); f.value = Array.from({ length: 10 }, (_, k) => "Cue " + (k + 1)).join("\\n"); f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); f.scrollTop = 9999; await __wait(200); return f.scrollTop;`).then((v) => { out.boxScrolled = v; });
      await tap("#noteNo"); await sleep(600); out.box0 = await qUp();
      await ev(`$("noteField").scrollTop = 0; await __wait(300); return true;`); await sleep(500); out.boxBack = await qUp();
      if (out.boxBack.up) { await pickMenu("Discard Changes"); await sleep(500); }
      // SC-3: a day picked and Repeat Every Week, the X: a sideways slide on the days, then End After's + held, under the question
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await toBob(`fns.copyWorkout("t1"); return true;`); await tapDay(await dayOf(10)); await sleep(300); await repeatTo("Every Week"); await sleep(400);
      const st = () => ev(`const dp = fns.datePicker(); return { month: dp && dp.month, times: $("dpEndV").textContent, q: !$("whenBg").hidden && !!$("whenPop").querySelector(".mtitle") };`);
      await tap("#dpCancel"); await sleep(600); out.daysQ = await st();
      { const g = await ev(`const r = $("dpGrid").getBoundingClientRect(); return { x: r.left + r.width * 0.75, y: r.top + r.height / 2 };`);
        await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: g.x, y: g.y, id: 51 }] }); for (let k = 1; k <= 10; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: g.x - k * 22, y: g.y, id: 51 }] }); await sleep(16); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(800); }
      out.slid = await st();
      await tap("#dpCancel"); await sleep(600); out.daysQ2 = await st();
      { const pr = await mid("#dpEndPlus"); await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pr.x, y: pr.y, id: 52 }] }); await sleep(1500); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600); }
      out.held = await st();
    } else if (SCENE === "v389-r4") {   // check round 4: SD-1 a sync's redraw under the question gives the keyboard's place back to the day it was on; SD-2 the sheet grown with no resize (a larger Text Size) moves the question with its X; SD-3 the X scrolled behind its own sheet's edge closes the question
      const key = (k, code, vk) => p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r", unmodifiedText: "\r" } : {}) }).then(() => p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk }));
      const rel = (x) => ev(`const a = $(${JSON.stringify(x)}).getBoundingClientRect(), pop = $("whenPop").getBoundingClientRect(); return { up: !$("whenBg").hidden, dy: Math.round(pop.top - a.bottom), dx: Math.round(pop.left - a.left), xTop: Math.round(a.top) };`);
      // SD-1: a Mac: the days, the keyboard's place on day 10, Enter, Escape (the question, its place in Discard Changes), a sync's redraw, Escape
      await p.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false }); await p.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await sleep(500);
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await toBob(`fns.copyWorkout("t1"); return true;`); await sleep(300);
      const d10 = await dayOf(10); out.d10 = d10;
      await ev(`const b = [...document.querySelectorAll('#dpGrid button[data-day="${d10}"]')].find((x) => x.getClientRects().length); b.focus(); return true;`); await sleep(200);
      await key("Enter", "Enter", 13); await sleep(400); out.picked = await ev(`const dp = fns.datePicker(); return dp && dp.multi ? dp.multi.picks.size : null;`);
      await key("Escape", "Escape", 27); await sleep(500); out.k1 = await ev(`const a = document.activeElement; return { q: !$("whenBg").hidden, active: a && a.classList.contains("wopt") ? "row" : a ? (a.dataset && a.dataset.day) || a.id || a.tagName : null };`);
      await ev(`const { ui } = await import("/app/state.js"); ui.render(); await __wait(300); return true;`); await sleep(300);
      await key("Escape", "Escape", 27); await sleep(500); out.k2 = await ev(`const a = document.activeElement; return { q: !$("whenBg").hidden, active: a ? (a.dataset && a.dataset.day) || a.id || a.tagName : null, picks: (fns.datePicker() && fns.datePicker().multi) ? fns.datePicker().multi.picks.size : null };`);
      await ev(`fns.closeDatePicker(); return true;`); await sleep(300);
      await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812, deviceScaleFactor: 3, mobile: true }); await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }); await sleep(500);
      // SD-2: words in Goals, the X, then a larger Text Size (the root's size as fitText sets it)
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.editText({ keep: "goals:c1", title: "Goals", lead: "Jane sees these too and can change them.", value: "", placeholder: "Add goals in your own words", max: 500, onSave: () => {} }); await __wait(800); const f = $("textField"); f.value = "Run a 5k"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      await tap("#textNo"); await sleep(600); out.big0 = await rel("textNo");
      await ev(`document.documentElement.style.fontSize = "21.65px"; await __wait(500); return true;`); await sleep(600); out.phoneBig = await rel("textNo");   // a phone (28 Dec 2026, every card as high as Apple's): the X stands where it was
      await ev(`document.documentElement.style.fontSize = ""; await __wait(300); return true;`); await sleep(400); await esc(); await sleep(400);
      await p.send("Emulation.setDeviceMetricsOverride", { width: 820, height: 1180, deviceScaleFactor: 2, mobile: true }); await sleep(600);   // an iPad: the sheet stands at the foot and grows upwards
      await tap("#textNo"); await sleep(600); out.wide0 = await rel("textNo");
      await ev(`document.documentElement.style.fontSize = "21.65px"; await __wait(500); return true;`); await sleep(600); out.big1 = await rel("textNo");
      await ev(`document.documentElement.style.fontSize = ""; await __wait(300); return true;`); await sleep(400);
      if (await asked()) { await pickMenu("Discard Changes"); await sleep(500); }
      // SD-3: a phone on its side, a day, the X, the days scrolled 70: the X behind the sheet's own top edge, still on the screen
      await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 3, mobile: true }); await sleep(500);
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      await toBob(`fns.copyWorkout("t1"); return true;`); await sleep(300); await tapDay(await dayOf(1)); await sleep(400);
      await tap("#dpCancel"); await sleep(600); out.edge0 = await rel("dpCancel");
      out.edge1 = await ev(`const sh = $("datePick").querySelector(".sheet"); sh.scrollTop = 70; await __wait(400); const x = $("dpCancel").getBoundingClientRect(), s = sh.getBoundingClientRect(); return { q: !$("whenBg").hidden, xBottom: Math.round(x.bottom), sheetTop: Math.round(s.top), onScreen: x.bottom > 4 };`); await sleep(300);
    } else if (SCENE === "v389-aw" || SCENE === "v389-nc") {   // Time Away and New Client: their X closes at once with nothing changed, and asks with a change; Discard Changes closes
      const aw = SCENE === "v389-aw", bg = aw ? "awSheet" : "ncSheet", x = aw ? "#awX" : "#ncX";
      const open = () => aw ? ev(`maps.clients.get("c1").plan = { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 0 }; i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.openAway("c1", { detail: 0 }); await __wait(700); return true;`) : ev(`i.set({ view: { name: "clients" } }); fns.render(); await __wait(300); fns.ncOpen(); await __wait(700); return true;`);
      const st = async () => ({ up: await ev(`return !$(${JSON.stringify(bg)}).hidden;`), asked: await asked() });
      await open(); await tap(x); await sleep(600); out.none = await st();
      await open();
      if (aw) await ev(`const s = fns.awState(); fns.awSet({ until: s.until ? fns.today() : fns.today() }); $("awEnds").value = "date"; fns.awSet({ until: fns.today() }); return true;`);
      else await ev(`const f = $("ncFirst"); f.value = "Casey"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`);
      await sleep(300); out.holds = await ev(aw ? `return !!fns.awState() && fns.awState().holds;` : `return !!fns.ncHolds && fns.ncHolds();`);
      await tap(x); await sleep(600); out.x = await st();
      await pickMenu("Discard Changes"); await sleep(600); out.after = await st();
    } else if (SCENE === "v389-five") {   // the five other sheets: the X at the top (Cancel's place), the title in the middle, the main button kept; typed words ask first
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
      ev(`fns.copyWorkout("t1"); return true;`); await sleep(800);
      out.pick = await head("pickSheet", "pickNo"); await tap("#pickNo"); await sleep(600); out.pick.closed = await ev(`return $("pickSheet").hidden;`);
      const rid = await ev(`return maps.trainings.get("t1").rows[0].id;`);
      await ev(`fns.editNote("t1", ${JSON.stringify(rid)}, false); await __wait(800); return true;`);
      out.note = await head("noteSheet", "noteNo");
      await ev(`const f = $("noteField"); f.value = "Keep elbows tucked"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      await tap("#noteNo"); await sleep(600); out.note.asked = await asked(); await pickMenu("Discard Changes"); await sleep(600); out.note.closed = await ev(`return $("noteSheet").hidden;`);
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.editText({ keep: "goals:c1", title: "Goals", lead: "Jane sees these too and can change them.", value: "", placeholder: "Add goals in your own words", max: 500, onSave: () => {} }); await __wait(800); return true;`);
      out.text = await head("textSheet", "textNo");
      await ev(`const f = $("textField"); f.value = "Run a 5k"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); return true;`); await sleep(300);
      await esc(); await sleep(500); out.text.escAsked = await asked();   // Escape asks, as the X
      await esc(); await sleep(500); out.text.escKept = { asked: await asked(), up: await ev(`return !$("textSheet").hidden;`) };   // and again closes the question alone
      await pull("#textSheet .sheet"); out.text.pullAsked = await asked(); out.text.afterPull = await ev(`return !$("textSheet").hidden;`);
      await esc(); await sleep(400);
      await tap("#textNo"); await sleep(600); out.text.asked = await asked(); await pickMenu("Discard Changes"); await sleep(600); out.text.closed = await ev(`return $("textSheet").hidden;`);
      await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(300); fns.editAlts("t1", ${JSON.stringify(rid)}, false); await __wait(800); return true;`);
      out.alt = await head("altSheet", "altX");
      await ev(`const b = document.querySelector("#altSheet .alt-addb"); if (b) b.click(); await __wait(400); const f = document.querySelector("#altSheet .alt-field"); if (f) { f.value = "Push-Up"; f.dispatchEvent(new Event("input", { bubbles: true })); f.blur(); } return !!f;`); await sleep(300);
      await tap("#altX"); await sleep(600); out.alt.asked = await asked(); await pickMenu("Discard Changes"); await sleep(600); out.alt.closed = await ev(`return $("altSheet").hidden;`);
      await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); await __wait(300); fns.openReport({ detail: 0 }); await __wait(1000); return true;`);
      out.rep = await head("repSheet", "repNo"); await tap("#repNo"); await sleep(600); out.rep.closed = await ev(`return $("repSheet").hidden;`);
    }
  } else if (SCENE === "r1-draft") {   // check round 1, A-3: a template's own page with unsaved changes, two days two weeks on: Show waits for Save template, then lands on their week
    await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300);
      maps.trainings.get("tp").title = "Push day B"; const d = i.get().templateDraft; if (d) d.dirty = true; fns.render(); await __wait(200); return true;`);
    await tap("#useBtn"); await sleep(300);
    const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Bob")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600);
    out.dBar = { under: await ev(`return { bar: !$("draftBar").hidden, inert: $("draftBar").inert === true };`) };   // (round 3, F-6) the Unsaved changes bar out of reach under the days
    const today = await ev(`return fns.today();`), add = (iso, n) => { const [y, m, d] = iso.split("-").map(Number), x = new Date(y, m - 1, d + n, 12); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    const a = add(today, 14), b = add(today, 15);
    if (a.slice(0, 7) !== (await ev(`return fns.datePicker().month;`))) { await tap("#dpNext"); await sleep(600); }
    await tapDay(a); if (b.slice(0, 7) !== a.slice(0, 7)) { await tap("#dpNext"); await sleep(600); } await tapDay(b); await tap("#dpDone"); await sleep(600);
    out.dAfter = { ...(await page()), note: await note(), made: (await workoutsOf("c2")).map((w) => w.date) }; out.dBar.after = await ev(`return { bar: !$("draftBar").hidden, inert: $("draftBar").inert === true };`);
    await tap("#addedGo"); await sleep(700); out.dWaiting = { ...(await page()), held: await ev(`return !!i.get().pendingGo;`) };
    await ev(`fns.saveDraft(); await __wait(700); return true;`);
    out.dLanded = { ...(await page()), weekOff: await ev(`return fns.calDragState().weekOff;`), want: await ev(`return fns.weeksTo(${JSON.stringify(a)});`) };
  } else if (SCENE === "r1-foot") {   // check round 1, B-2 and B-3: nothing moves as days are ticked (two lines of names with their year, a larger Text Size); on the smallest phone the button is on screen
    const m = (label) => ev(`const s = document.querySelector("#datePick .sheet"), r = s.getBoundingClientRect(), d = $("dpDone"), h = $("dpHint"), b = (d.hidden ? h : d).getBoundingClientRect(), g = $("dpGrid").getBoundingClientRect(); return { at: ${JSON.stringify("x")}, top: +r.top.toFixed(1), grid: +g.top.toFixed(1), btnTop: +b.top.toFixed(1), btnBottom: +b.bottom.toFixed(1), vh: innerHeight, line: $("dpLine").textContent, lineH: +$("dpLine").getBoundingClientRect().height.toFixed(1), hint: !h.hidden };`);
    const root = /^\d/.test(process.argv[3] || "") ? process.argv[3] : "";
    if (root) await ev(`document.documentElement.style.fontSize = ${JSON.stringify(root + "px")}; fns.render(); await __wait(200); return true;`);
    await toBob(`fns.copyWorkout("t1"); return true;`);
    out.steps = [await m()];
    const mo = await ev(`return fns.datePicker().month;`); await tapDay(mo + "-08"); out.steps.push(await m());
    await tap("#dpNext"); await sleep(600); const nx = await ev(`return fns.datePicker().month;`);
    await tapDay(nx + "-04"); await tapDay(nx + "-06"); out.steps.push(await m());
    await tap("#dpPrev"); await sleep(600); await tapDay(mo + "-08"); out.steps.push(await m());
    out.root = root;
  } else if (SCENE === "templates") {
    const T = await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
      maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "x", label: "1", name: "Push-Up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      i.set({ view: { name: "client", id: TEMPLATES_ID } }); fns.render(); await __wait(300); return TEMPLATES_ID;`);
    await toBob(`await fns.useForClient("tp"); return true;`);
    out.opened = await foot();
    const a = await dayOf(6), b = await dayOf(13); await tapDay(a); await tapDay(b); out.two = await foot();
    await tap("#dpDone"); await sleep(600);
    out.list = { ...(await where()), templates: T, note: await note(), made: await workoutsOf("c2") };
    // the template's own page, Use for a client: one day
    await ev(`$("addedNote").hidden || fns.addedOff(); i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    await tap("#useBtn"); await sleep(300);
    const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Jane")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(600);
    out.page = await foot();
    const c = await dayOf(20); await tapDay(c); out.pageOne = await foot();
    await tap("#dpDone"); await sleep(600);
    out.pageAfter = { ...(await where()), note: await note(), made: (await workoutsOf("c1")).filter((w) => w.title === "Push day"), day: c, tail: await ev(`const s = $("addedWhat").querySelector(".an-t"); return s ? s.textContent : null;`) };   // (round 5, J-3) the day kept apart from the name
  } else if (SCENE === "single") {
    await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(200); fns.openDatePicker({ clientId: "c1", moving: "t1", title: "Move To", selected: maps.trainings.get("t1").date, onPick: (d) => { window.__picked = d; } }); await __wait(500); return true;`);
    out.move = await foot();
    const d = await dayOf(9); await tapDay(d); await sleep(300);
    out.moved = { picked: await ev(`return window.__picked || null;`), day: d, up: !(await foot()).up ? false : true };
  } else if (SCENE === "look") {
    await toBob(`fns.copyWorkout("t1"); return true;`);
    const today = await ev(`return fns.today();`), m = await ev(`return fns.datePicker().month;`);
    const pick = today.slice(0, 7) === m ? today : await dayOf(15);
    const a = await dayOf(pick.slice(8) === "01" ? 2 : 1); await tapDay(pick); await tapDay(a);
    await repeatWeeks(2);
    const rep = await dayOf(Number(pick.slice(8)) + 7), plain = await dayOf(Number(pick.slice(8)) + 9);   // the date the pick's repeat falls on, and a date nothing falls on
    out.look = await ev(`const st = (sel) => { const el = document.querySelector(sel); if (!el) return null; const c = getComputedStyle(el); return { bg: c.backgroundColor, fg: c.color, w: c.fontWeight }; };
      return { today: ${JSON.stringify(today)}, pickIsToday: ${JSON.stringify(pick === today)}, tick: st('#dpGrid button.tick[data-day="${pick}"] .dn'), tick2: st('#dpGrid button.tick[data-day="${a}"] .dn'), rep: st('#dpGrid button[data-day="${rep}"] .dn'), plain: st('#dpGrid button[data-day="${plain}"] .dn'), brand: __color("var(--brand-fill)"), sel: __color("var(--dp-sel)"), brandText: __color("var(--brand-text)"),
        foot: { rep: __box($("dpRep")), line: __box($("dpLine")), done: __box($("dpDone")), sheet: __box(document.querySelector("#datePick .sheet")) }, view: { w: innerWidth, h: innerHeight },
      value: (() => { const c = getComputedStyle($("dpRepV")); return { size: c.fontSize, color: c.color, want: __color("var(--text-secondary)"), label: getComputedStyle($("dpRepLabel")).fontSize }; })() };`);
    out.look.repDay = rep;
  }
  out.errors = await p.evalJs("window.__errs");
  return out;
}, { width: Number((process.argv[4] || "402x874").split("x")[0]), height: Number((process.argv[4] || "402x874").split("x")[1]), scale: 2, dark: DARK, ...(process.argv[5] === "wheel" ? { mobile: false, touch: false } : process.argv[5] === "sb" ? { mobile: false, touch: false, scrollbars: true } : /^today=/.test(process.argv[5] || "") ? { mobile: false, touch: false } : {}), init: "(() => { const D = Date, at = D.now(), T = new D(" + JSON.stringify(TODAY + "T10:00:00") + ").getTime(); class FD extends D { constructor(...a) { super(...(a.length ? a : [T + (D.now() - at)])); } static now() { return T + (D.now() - at); } } window.Date = FD; })();" });   // the page's clock: today=YYYY-MM-DD, else the 1st of this month (his answer of 20 Dec 2026: the several days start today, so every day of the month shown can be ticked) (round 16, AF-1): the page's clock set to that day, on a computer
