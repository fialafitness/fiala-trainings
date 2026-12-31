// Run by add-template.test.js in its own process: v394's check round 1 (reviewer B's findings), the real page in headless Chrome, made-up people only,
// a Mac's window with a mouse and its keys (argv[2] "phone": his iPhone's home-screen size with a finger). Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MAC = process.argv[2] !== "phone", TPL = "00000000-0000-4000-8000-0000000000f1";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  let step = "start"; const miss = [];
  const press = async (pt, ms = 40) => {
    if (!pt) { miss.push(step); return; }
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(ms); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); }
    else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  };
  const key = async (k, code, vk, n = 1) => { for (let j = 0; j < n; j++) { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(k === "Enter" ? { text: "\r" } : {}) }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(70); } };
  const mid = (sel, scroll = true) => ev(`const el = ${sel}; if (!el || !el.getClientRects().length) return null; ${scroll ? 'el.scrollIntoView({ block: "center" }); await __wait(150);' : ""} const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const seed = (extra = "", past = false) => ev(`__seed({ client: false, view: "training", t: ${past ? '{ date: "2026-12-01" }' : "{}"}, rows: [{ id: "a", label: "1", name: "Barbell bench press" }, { id: "b", label: "2a", name: "Lat Pulldown" }, { id: "c", label: "2b", name: "Seated Row" }, { id: "d", label: "3", name: "Face Pull" }, { id: "e", label: "4", name: "Plank" }] });
    const R = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
    maps.clients.set("${TPL}", { id: "${TPL}", name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
    maps.trainings.set("tp1", { id: "tp1", clientId: "${TPL}", title: "Arms", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 }, rows: [R("x1", "1", "Biceps curl"), R("x2", "2a", "Triceps pushdown"), R("x3", "2b", "Hammer Curl")] });
    maps.trainings.set("tp2", { id: "tp2", clientId: "${TPL}", title: "Core", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 8 }, rows: [R("y1", "1", "Dead Bug")] });
    ${extra}
    i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); window.scrollTo(0, 0); await __wait(400); return true;`);
  const openAdd = async () => { const m = await mid(`$("tMore")`, false); await press(m); await sleep(450); const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Add Template"); if (!b || $("whenBg").hidden) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await press(pt); await sleep(700); return !!pt; };
  const addOn = (tid) => mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "${tid}").querySelector(".tpl-use")`);
  const where = () => ev(`const v = i.get().view; return { view: v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id) + (v.from ? " from " + v.from : ""), back: $("backLabel").textContent, choosing: !!fns.choosing().pickFor, adding: !!fns.addForNow(), rows: maps.trainings.get("t1") ? maps.trainings.get("t1").rows.length : null, sub: fns.settingsPage().open || null };`);
  const out = {};
  // B-1: opened from History (and from Coaching's Notes): Add, Cancel and Back come back to the same view, whose Back goes there again
  for (const from of ["history", "cnotes"]) for (const how of ["add", "cancel", "back"]) {
    await seed("", from === "history"); await ev(`i.set({ view: { name: "training", id: "t1", from: "${from}" }, renderedTraining: null }); fns.render(); await __wait(300); return true;`);
    step = "b1 " + from + " " + how; const before = await where(); await openAdd();
    const pt = how === "add" ? await addOn("tp2") : how === "cancel" ? await mid(`$("pickCancel")`, false) : await mid(`$("back")`, false); await press(pt); await sleep(1400);
    const landed = await where(); await press(await mid(`$("back")`, false)); await sleep(900);
    out["b1_" + from + "_" + how] = { before, landed, after: await where() };
  }
  step = "b2";
  // B-2: a workout opened from a notification keeps its round home button after Add
  await seed(); await ev(`i.set({ view: { name: "clients" } }); fns.render(); await __wait(200); fns.inboxTap({ k: "w", c: { id: "c1" }, t: { id: "t1" }, mark: null }); await __wait(400); return true;`);
  const hb = await ev(`return { trail: fns.inboxState().trail, home: !$("barHome").hidden };`);
  const opened = await openAdd(); const mid2 = await where(); await press(await addOn("tp2")); await sleep(1400);
  out.b2 = { opened, mid2, before: hb, after: await ev(`return { trail: fns.inboxState().trail, home: !$("barHome").hidden, rows: maps.trainings.get("t1").rows.length };`) };
  step = "b3";
  // B-3: the message banner while choosing: Show Conversation, then Back to that client's Notes and their page (the owner's rule of 30 Dec 2026), then Back, Back: still choosing for her, then her workout
  await seed(`maps.clients.set("c2", { id: "c2", name: "Sam Lee", email: "sam@example.com", unit: "lb", notes: { log: [] } }); maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("s1", "1", "Squat")] }); i.set({ syncedOnce: true }); fns.bnNews();`);
  await openAdd();
  await ev(`const r = maps.trainings.get("t2").rows[0]; r.clientNote = "Knee hurts a bit"; r.clientNoteBy = "client"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(600); await fns.bnGo(); await __wait(800); return true;`);
  const over = await where(); await press(await mid(`$("back")`, false)); await sleep(1000);
  const back1 = await where(); await press(await mid(`$("back")`, false)); await sleep(1000);
  const back2 = await where(); await press(await mid(`$("back")`, false)); await sleep(1000);
  const back3 = await where(); await press(await mid(`$("back")`, false)); await sleep(1000);
  out.b3 = { over, back1, back2, back3, back4: await where() };
  // B-4 (a Mac's keys): Add by Enter puts the keyboard's place on the first card added, and Tab goes on inside it, the page staying there; Cancel by Enter: on the "…"
  if (MAC) {
    await seed(); await ev(`$("tMore").focus(); return true;`); await key("Enter", "Enter", 13); await sleep(500);
    const n = await ev(`return [...$("whenPop").querySelectorAll(".wopt")].findIndex((b) => b.textContent.trim() === "Add Template");`); await key("ArrowDown", "ArrowDown", 40, n); await key("Enter", "Enter", 13); await sleep(800);
    await ev(`[...document.querySelectorAll("#tplList .tpl-use")][0].focus(); return true;`); await key("Enter", "Enter", 13); await sleep(1600);
    const f = () => ev(`const a = document.activeElement; return !a || a === document.body ? "body" : a.matches(".block") ? "block " + a.dataset.key : (a.id || a.className) + (a.closest(".block") ? " in block " + a.closest(".block").dataset.key : "");`);
    const y0 = await ev(`return Math.round(scrollY);`), f0 = await f(); await key("Tab", "Tab", 9); await sleep(400);
    out.b4add = { y0, f0, f1: await f(), y1: await ev(`return Math.round(scrollY);`), rows: await ev(`return maps.trainings.get("t1").rows.length;`) };
    await seed(); await ev(`$("tMore").focus(); return true;`); await key("Enter", "Enter", 13); await sleep(500); await key("ArrowDown", "ArrowDown", 40, n); await key("Enter", "Enter", 13); await sleep(800);
    await ev(`$("pickCancel").focus(); return true;`); await key("Enter", "Enter", 13); await sleep(900);
    out.b4cancel = { ...(await where()), f: await f() };
  }
  step = "b5";
  // B-5: a template with nothing in it: its Add greyed, in the preview too, and a press adds nothing and stays
  await seed(`maps.trainings.get("tp2").rows = [];`); await openAdd();
  out.b5 = await ev(`const b = [...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp2").querySelector(".tpl-use"), a = [...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector(".tpl-use"); return { disabled: b.disabled, color: getComputedStyle(b).color, other: getComputedStyle(a).color, otherDisabled: a.disabled };`);
  await press(await addOn("tp2")); await sleep(900); out.b5press = await where();
  await press(await mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp2").querySelector("button")`)); await sleep(800);
  out.b5preview = await ev(`return { up: !$("pvSheet").hidden, go: $("pvGo").textContent, disabled: $("pvGo").getAttribute("aria-disabled") === "true" };   /* (round 2, D-2: aria-disabled) */`);
  await ev(`fns.closePreview && fns.closePreview(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(400); return true;`);
  await press(await mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector("button")`)); await sleep(800);
  out.b5previewFull = await ev(`return { go: $("pvGo").textContent, disabled: $("pvGo").getAttribute("aria-disabled") === "true" };`);
  step = "b6";
  // B-6: Back's words while choosing name where Back goes: the workout; deleted meanwhile, her name; From template's empty workout, its name or Workout
  await seed(); await openAdd(); const w1 = await where();
  await ev(`maps.trainings.delete("t1"); fns.render(); await __wait(300); return true;`); const w2 = await where();
  await press(await mid(`$("back")`, false)); await sleep(900);
  out.b6 = { label: w1.back, labelGone: w2.back, wentTo: (await where()).view };
  await seed(`maps.trainings.set("t3", { id: "t3", clientId: "c1", title: "", date: fns.today(), createdAt: new Date().toISOString(), completedAt: null, skippedAt: null, rows: [] });`);
  await ev(`fns.fromTemplate(maps.trainings.get("t3")); await __wait(600); return true;`); out.b6fill = (await where()).back;
  out.missing = miss;
  return out;
}, MAC ? { width: 1280, height: 800, scale: 1, mobile: false, touch: false } : { width: 402, height: 812, scale: 1, mobile: true, touch: true });
