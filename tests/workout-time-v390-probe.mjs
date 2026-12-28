// Run by workout-time-v390.test.js in its own process: the real page (index.html, its CSS, the real app code) in headless Chrome at the owner's
// iPhone's home-screen size (402 x 812), made-up people only, driven by real touches where a finger would go. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(250); };
  const mid = (sel) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const enter = async () => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", unmodifiedText: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(450); };   // a Return: its text makes the button's click
  const esc = () => ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(350); return true;`);
  const out = {};
  const seed = (client) => ev(`__seed({ client: ${client}, view: "training", rows: [{ id: "a", label: "1", name: "Barbell bench press" }] });
    const T = fns.today(), add = (id, name, sort) => maps.clients.set(id, { id, name, email: id + "@example.com", unit: "lb", sort, notes: { log: [] }, createdAt: "2026-09-28T10:00:00.000Z" });
    maps.clients.get("c1").sort = 0; ${client ? "" : `add("c2", "Bob Stone", 1); add("c3", "Sam Rivera", 2); add("c4", "Ava Chen", 3);`}
    const R = (id) => [{ id: id + "a", label: "1", name: "Back squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }];
    const d2 = new Date(); d2.setHours(12, 0, 0, 0); d2.setDate(d2.getDate() + 2);
    maps.trainings.set("t2", { id: "t2", clientId: "c1", title: "Legs", date: fns.localIso(d2), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: R("t2") });
    const w = (id, cid, title, extra = {}) => maps.trainings.set(id, { id, clientId: cid, title, date: T, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: R(id), ...extra });
    ${client ? "" : `w("x2", "c2", "Legs"); w("x3", "c3", "Full body", { time: "08:00", completedAt: new Date(new Date().setHours(0, 0, 1, 0)).toISOString(), completedBy: "client" });   /* (finished early today, whatever the hour) */ w("x4", "c4", "Core", { time: "07:00" });`}
    i.set({ renderedTraining: null }); fns.render(); await __wait(600); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); return true;`);
  const line = () => ev(`const d = $("tDate").getBoundingClientRect(), t = $("tTime").getBoundingClientRect(), purple = getComputedStyle($("tTime")).color === __color("var(--brand-text)"); return { words: $("tTimeText").textContent, sameTop: Math.abs(d.top - t.top) < 1, marginTop: getComputedStyle($("tTime")).marginTop, purple, hidden: $("tTime").hidden };`);
  const gaps = () => ev(`const g = (b, sp) => { const i = b.querySelector(".when-i").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(sp); return Math.round(r.getBoundingClientRect().left - i.right); }; return [g($("tDate"), $("tDateText")), g($("tTime"), $("tTimeText"))];`);   // (check round 4, G-1) the words as near their glyph
  Object.assign(out, await ev(`const f = (v) => fns.fmtTime(v), n = new Date(), nh = String(Math.min(23, n.getHours() + 1)).padStart(2, "0") + ":00";   /* (23:00 after 11 PM, check round 1, B-6) */ return { nextHour: nh, nextHourWords: f(nh), fiveThirty: f("17:30"), sevenAm: f("07:00"), eightAm: f("08:00"), today: fns.today() };`));
  // his view: no time, Add Time, the wheel, Remove Time
  await seed(false); out.none = await line();
  const w0 = await ev(`return $("tTimeText").getBoundingClientRect().width;`);
  await tap("#tTime"); await sleep(500);
  out.k1 = await ev(`return Math.abs(parseFloat($("tTimeText").style.width || "0") - ${w0}) < 0.5;`);   // (check round 7, K-1) the box kept at "Add Time"'s width as its first time is written
  out.added = await ev(`return { pop: !$("whenBg").hidden, tpick: $("whenPop").classList.contains("tpick"), cols: $("whenPop").querySelectorAll(".hd-col").length, remove: ($("whenPop").querySelector(".tp-del") || {}).textContent || null, time: maps.trainings.get("t1").time || null, words: $("tTimeText").textContent };`);
  await tap("#whenPop .tp-del"); await sleep(450);
  out.removed = await ev(`return { pop: !$("whenBg").hidden, time: maps.trainings.get("t1").time || null, words: $("tTimeText").textContent };`);
  await ev(`fns.setTime("t1", "17:30"); return true;`); { const l = await line(); out.set = { words: l.words, sameTop: l.sameTop, purple: l.purple }; out.gaps = await gaps(); out.ringFit = await ev(`const r = document.createRange(); r.selectNodeContents($("tTimeText")); return Math.round($("tTime").getBoundingClientRect().right - r.getBoundingClientRect().right);`); }   // (check round 5, H-2) the button ends where its words end
  // (check round 4, G-3) a turn by the mouse's wheel, then a tap outside 30 ms after: the turn is kept
  await tap("#tTime"); await sleep(500);
  { const col = await ev(`const c = $("whenPop").querySelectorAll(".hd-col")[0], r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 110 };`);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: col.x, y: col.y }); for (let k = 0; k < 3; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: col.x, y: col.y, deltaX: 0, deltaY: 40 }); await sleep(25); }
    await sleep(30); await tapAt({ x: 380, y: 760 }); await sleep(500);
    out.quick = await ev(`return { up: !$("whenBg").hidden, time: maps.trainings.get("t1").time || null, words: $("tTimeText").textContent };`);
    await ev(`fns.setTime("t1", "17:30"); return true;`); }
  // (check round 2, D-6, D-2, D-3, D-5) the wheel's name; its own button pressed again from the keyboard; the line's width while it turns; a finish under it
  await tap("#tTime"); await sleep(500);
  out.r2 = { named: await ev(`return { label: $("whenPop").getAttribute("aria-label"), live: $("whenPop").getAttribute("aria-live") };`), rim: await ev(`return getComputedStyle($("whenPop"), "::after").clipPath;`) };   // (check round 5, H-1)
  await ev(`$("tTime").focus(); return true;`); await enter(); out.r2.toggled = await ev(`return { up: !$("whenBg").hidden };`);
  await enter(); out.r2.again = await ev(`const r = $("whenPop").getBoundingClientRect(); return { up: !$("whenBg").hidden, tpick: $("whenPop").classList.contains("tpick"), w: Math.round(r.width), key: fns.tpKeyNow(), tint: $("tTime").classList.contains("tp-on") };`);
  await esc(); out.r2.after = await ev(`return { live: $("whenPop").getAttribute("aria-live"), label: $("whenPop").getAttribute("aria-label") };`);
  out.r2.wide = await (async () => {   // (check rounds 2 and 6, D-3, J-1) at the largest Text Size: the time where it was as its wheel opens, turns to a longer time and closes
    await ev(`document.documentElement.style.fontSize = "24px"; const t = maps.trainings.get("t1"), d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + ((3 - d.getDay() + 7) % 7 || 7)); t.wasDate = t.date; t.date = fns.localIso(d); fns.setTime("t1", "09:30"); i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`);   // a Wednesday: the longest day's words
    const pos = () => ev(`const t = $("tTime").getBoundingClientRect(), row = document.querySelector("#vTraining .date-row").getBoundingClientRect(); return [Math.round(t.left), Math.round(t.top), Math.round(row.height)];`);
    const before = await pos(); await tap("#tTime"); await sleep(500); const open = await pos();
    await ev(`$("tTimeText").textContent = fns.fmtTime("12:55"); await __wait(100); return true;`); const turned = await pos();
    await esc(); const after = await pos();
    await ev(`document.documentElement.style.fontSize = ""; const t = maps.trainings.get("t1"); t.date = t.wasDate; delete t.wasDate; fns.setTime("t1", "17:30"); i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    return { same: [open, turned, after].every((x) => x.join() === before.join()), before, open, turned, after };
  })();
  await tap("#tTime"); await sleep(450);
  out.r2.finished = await ev(`const t = maps.trainings.get("t1"); t.completedAt = new Date().toISOString(); t.completedBy = "client"; i.set({ renderedTraining: null }); fns.render(); await __wait(400); const up = !$("whenBg").hidden; t.completedAt = null; delete t.completedBy; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return { up };`);
  // the copy sheet
  await ev(`fns.copyWorkout("t1"); await __wait(800); const row = $("pickList").querySelector('button[data-id="c2"]'); if (row) row.click(); await __wait(1000); return true;`);
  const dayKey = (n) => ev(`const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + ${n}); return fns.localIso(d);`);
  const tick = async (k) => { if (await ev(`return fns.datePicker().month;`) !== k.slice(0, 7)) { await tap("#dpNext"); await sleep(700); } await tap('#dpGrid .dp-track > .cal[data-month="' + k.slice(0, 7) + '"] button[data-day="' + k + '"]'); await sleep(250); };   // (in the last days of a month a day soon to come is on the next month's page: turned to first, as he would)
  for (const n of [2, 4]) await tick(await dayKey(n));
  out.copy = { row: await ev(`const b = $("dpTimeBtn"), li = $("dpTimeRow").querySelector(".srow"), br = b.getBoundingClientRect(), lr = li.getBoundingClientRect(), pad = parseFloat(getComputedStyle(li).paddingRight) || 0; const m = fns.datePicker().multi, was = m.time; m.time = ""; fns.dpMulti(); const none = getComputedStyle(b).color === __color("var(--brand-text)") && b.textContent === "Add Time"; m.time = was; fns.dpMulti(); return { words: b.textContent, right: Math.abs(lr.right - pad - br.right) < 1.5, purpleWhenNone: none };`) };
  { const pt = await ev(`const r = $("dpTimeBtn").getBoundingClientRect(); return { x: r.left - 14, y: r.top + r.height / 2 };`); await tapAt(pt); await sleep(500); out.copy.besideWheel = await ev(`return !$("whenBg").hidden && $("whenPop").classList.contains("tpick");`); await esc(); }   // (check round 1, B-4)
  await tap("#dpTimeBtn"); await sleep(500); out.copy.wheel = await ev(`return !$("whenBg").hidden && $("whenPop").classList.contains("tpick");`); await esc();
  await p.send("Emulation.setDeviceMetricsOverride", { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false }); await sleep(1000);   // (a window's change settles: its late scroll closes any bubble)
  await tap("#dpTimeBtn"); await sleep(500);
  out.copy.mac = await ev(`const sh = document.querySelector("#datePick .sheet").getBoundingClientRect(), w = $("whenPop").getBoundingClientRect(); return { up: $("whenPop").classList.contains("tpick"), inside: w.left >= sh.left - 1 && w.right <= sh.right + 1 };`);   // (check round 4, G-2)
  await esc(); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812, deviceScaleFactor: 1, mobile: true }); await sleep(1000);
  await tap("#dpDone"); await sleep(1200);
  out.copy.made = await ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "c2" && t.id !== "x2").map((t) => t.time || null);`);
  await ev(`if (fns.addedOff) fns.addedOff(); return true;`);
  // her page in his view: a held row
  await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(700); return true;`);
  out.hold = {};
  { const pt = await ev(`const li = [...document.querySelectorAll("main li[data-tid]")].find((x) => x.dataset.tid === "t2" && x.getClientRects().length); if (!li) return null; const r = li.getBoundingClientRect(); return { x: r.left + 120, y: r.top + r.height / 2 };`);
    if (pt) { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(800); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450);
      out.hold.labels = await ev(`return [...$("whenPop").querySelectorAll(".wopt")].map((x) => x.textContent.trim());`);
      const at = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Add Time"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
      if (at) { await tapAt(at); await sleep(700); }
      out.hold.wheel = await ev(`return !$("whenBg").hidden && $("whenPop").classList.contains("tpick");`); await esc(); await sleep(300);
      out.hold.time = await ev(`return maps.trainings.get("t2").time || null;`); } }
  // (check round 1, B-2) the keyboard's menu on a row (a contextmenu with no pointer, as VoiceOver's), Add Time picked with Return
  await ev(`delete maps.trainings.get("t2").time; fns.render(); await __wait(500); const li = [...document.querySelectorAll("main li[data-tid]")].find((x) => x.dataset.tid === "t2" && x.getClientRects().length); const b = li.querySelector("button"); b.focus(); b.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 0, clientY: 0, button: 0 })); await __wait(400); const r = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Add Time"); if (r) r.focus(); return !!r;`);
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", unmodifiedText: "\r", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(600);   // (a Return: its text makes the button's click)
  out.keys = await ev(`const a = document.activeElement; return { wheel: !$("whenBg").hidden && $("whenPop").classList.contains("tpick"), inWheel: !!(a && a.classList && a.classList.contains("hd-col")) };`); await esc();
  out.keysBack = await ev(`const a = document.activeElement; return !!(a && a.tagName === "BUTTON" && a.closest && a.closest('li[data-tid="t2"]'));`);   // (check round 2, D-1)
  // (check round 3, F-1) a Mac: right-click Legs, Add Time, then right-click Arms with the wheel up: Arms's own menu, ringed, at Arms
  await ev(`const d3 = new Date(); d3.setHours(12, 0, 0, 0); d3.setDate(d3.getDate() + 3); const t = maps.trainings.get("t2"); maps.trainings.set("t3", { ...JSON.parse(JSON.stringify(t)), id: "t3", title: "Arms", date: fns.localIso(d3), createdAt: "2026-11-02T10:00:00.000Z" }); delete maps.trainings.get("t2").time; fns.render(); await __wait(500); return true;`);
  { const rowPt = (tid) => ev(`const li = [...document.querySelectorAll("main li[data-tid]")].find((x) => x.dataset.tid === "${tid}" && x.getClientRects().length); if (!li) return null; const r = li.getBoundingClientRect(); return { x: r.left + 160, y: r.top + r.height / 2 };`);
    const rclick = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "right", clickCount: 1 }); await sleep(50); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "right", clickCount: 1 }); await sleep(500); };
    const lclick = async (pt) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(50); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(600); };
    const a = await rowPt("t2"); if (a) await rclick(a);
    const at = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Add Time"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (at) await lclick(at);
    const wheelUp = await ev(`return !$("whenBg").hidden && $("whenPop").classList.contains("tpick");`);
    const b = await rowPt("t3"); if (b) await rclick(b);
    out.f1 = await ev(`const li = [...document.querySelectorAll("main li[data-tid]")].find((x) => x.dataset.tid === "t3" && x.getClientRects().length), pr = $("whenPop").getBoundingClientRect(), lr = li.getBoundingClientRect(); return { menu: !$("whenBg").hidden && !$("whenPop").classList.contains("tpick"), ring: li.classList.contains("ctx-on"), near: Math.min(Math.abs(pr.top - ${b ? b.y : -999}), Math.abs(pr.bottom - ${b ? b.y : -999})) < 4 };`);   // (a right-click's menu: a corner at the pointer)
    out.f1.wheelUp = wheelUp; await esc(); }
  // (check round 3, F-2) Space on a focused column turns nothing and keeps nothing
  await ev(`i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(400); $("tTime").focus(); return true;`); await enter();
  { const before = await ev(`const c = document.activeElement; return { words: $("tTimeText").textContent, value: c && c.getAttribute("aria-valuenow"), col: !!(c && c.classList.contains("hd-col")) };`);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", text: " ", unmodifiedText: " ", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32 }); await sleep(700);
    const after = await ev(`const c = document.activeElement; return { words: $("tTimeText").textContent, value: c && c.getAttribute("aria-valuenow"), col: !!(c && c.classList.contains("hd-col")) };`);
    out.f2 = { col: before.col, same: before.words === after.words && before.value === after.value }; await esc(); }
  // (check round 6, J-2) a held row's wheel still up as that workout's page opens (the keyboard's way): the page says its own time
  out.j2 = await ev(`fns.setTime("t2", "03:00"); i.set({ view: { name: "client", id: "c1" }, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(400); const li = [...document.querySelectorAll("main li[data-tid]")].find((x) => x.dataset.tid === "t2" && x.getClientRects().length); fns.rowTime("t2", li, null); await __wait(400); const was = $("tTimeText").textContent; i.set({ view: { name: "training", id: "t2" }, renderedTraining: null }); fns.render(); await __wait(400); return { was, words: $("tTimeText").textContent, want: fns.fmtTime("03:00") };`); await esc();
  await ev(`i.set({ view: { name: "client", id: "c1" }, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(500); return true;`);
  // (check round 2, D-4) at 320 points a line with a time wraps after its dot, never cut
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
  out.narrow = await ev(`const t = maps.trainings.get("t2"); t.time = "17:30"; t.rows = Array.from({ length: 6 }, (_, k) => ({ ...t.rows[0], id: "n" + k, label: String(k + 1) })); fns.render(); await __wait(500); return [...document.querySelectorAll("main li.w .sec.timed")].filter((x) => x.getClientRects().length).map((x) => ({ cut: x.scrollWidth > x.clientWidth + 1, text: x.textContent }));`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812, deviceScaleFactor: 1, mobile: true }); await sleep(300);
  // (check round 2, C-1) a template's own page: Use, a client, Add Time in the days' Time row, two days, Done: each workout at that time
  await ev(`const { TEMPLATES_ID } = await import("/app/model.js"); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });
    maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push day", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "tpa", label: "1", name: "Push-up", sets: 3, reps: "12", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    i.set({ view: { name: "training", id: "tp" }, renderedTraining: null }); fns.render(); await __wait(400); return true;`);
  await tap("#useBtn"); await sleep(400);
  { const pt = await ev(`const b = [...$("usePick").querySelectorAll("button")].find((x) => x.textContent.includes("Bob")); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); await sleep(700); }
  await tap("#dpTimeBtn"); await sleep(400); await esc();
  for (const n of [1, 3]) await tick(await dayKey(n));
  await tap("#dpDone"); await sleep(900);
  out.tplPage = await ev(`return [...maps.trainings.values()].filter((t) => t.clientId === "c2" && t.title === "Push day").map((t) => t.time || null);`);
  await ev(`if (fns.addedOff) fns.addedOff(); return true;`);
  // the Clients page
  await ev(`i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(800); return true;`);
  out.circles = await ev(`return [...$("clPins").children].map((b) => b.querySelector("b").textContent + " " + b.querySelector("small").textContent);`);
  // her app
  await seed(true); await ev(`fns.setTime("t1", "17:30"); return true;`);
  out.her = { dateOn: await ev(`return !$("tDate").disabled;`), timeOn: await ev(`return !$("tTime").disabled && !$("tTime").hidden;`) };
  await tap("#tDate"); await sleep(700);
  Object.assign(out.her, await ev(`const d = fns.datePicker(); const o = d ? { picker: d.title, min: typeof d.min === "function" ? d.min() : d.min } : { picker: null, min: null }; if (d) fns.closeDatePicker(); return o;`));
  out.her = { dateOn: out.her.dateOn, picker: out.her.picker, min: out.her.min, timeOn: out.her.timeOn };
  await ev(`const t = maps.trainings.get("t1"); t.completedAt = new Date().toISOString(); t.completedBy = "client"; i.set({ renderedTraining: null }); fns.render(); await __wait(500); return true;`);
  out.herDone = await ev(`return { dateOff: $("tDate").disabled, timeOff: $("tTime").disabled, timeShown: !$("tTime").hidden };`);
  return out;
}, { width: 402, height: 812, scale: 1, mobile: true, touch: true });
