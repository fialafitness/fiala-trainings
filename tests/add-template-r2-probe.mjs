// Run by add-template.test.js in its own process: v394's check round 2 (reviewer B's findings D-1 to D-5), the real page in headless Chrome, made-up people only,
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
  const seed = (extra = "", past = false) => ev(`__seed({ client: false, view: "training", t: ${past ? '{ date: "2026-12-01" }' : "{}"}, rows: [{ id: "a", label: "1", name: "Barbell bench press" }, { id: "b", label: "2a", name: "Lat pulldown" }, { id: "c", label: "2b", name: "Seated row" }, { id: "d", label: "3", name: "Face pull" }, { id: "e", label: "4", name: "Plank" }] });
    const R = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
    maps.clients.set("${TPL}", { id: "${TPL}", name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
    maps.trainings.set("tp1", { id: "tp1", clientId: "${TPL}", title: "Arms", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 }, rows: [R("x1", "1", "Biceps curl"), R("x2", "2a", "Triceps pushdown"), R("x3", "2b", "Hammer curl")] });
    maps.trainings.set("tp2", { id: "tp2", clientId: "${TPL}", title: "Core", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 8 }, rows: [R("y1", "1", "Dead bug")] });
    ${extra}
    i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); window.scrollTo(0, 0); await __wait(400); return true;`);
  const openAdd = async () => { const m = await mid(`$("tMore")`, false); await press(m); await sleep(450); const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Add Template"); if (!b || $("whenBg").hidden) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await press(pt); await sleep(700); return !!pt; };
  const addOn = (tid) => mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "${tid}").querySelector(".tpl-use")`);
  const where = () => ev(`const v = i.get().view; return { view: v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id) + (v.from ? " from " + v.from : ""), back: $("backLabel").textContent, choosing: !!fns.choosing().pickFor, adding: !!fns.addForNow(), rows: maps.trainings.get("t1") ? maps.trainings.get("t1").rows.length : null, sub: fns.settingsPage().open || null };`);
  const out = {};
  const f = () => ev(`const a = document.activeElement; return !a || a === document.body ? "body" : (a.id || a.className);`);
  if (MAC) {
    // D-3: a workout opened from the Added note's Open: after Add its Back still goes to the Templates page
    await seed(); await ev(`fns.go({ name: "client", id: "${TPL}" }); await __wait(400); fns.addedOn({ cid: "c1", line: "Arms", tail: " \u00b7 today", day: fns.today(), id: "t1" }); await __wait(200); fns.addedGo(); await __wait(700); return true;`);
    const before = await where(); await openAdd(); await press(await addOn("tp2")); await sleep(1400);
    const landed = await where(); await press(await mid(`$("back")`, false)); await sleep(900);
    out.d3 = { before, landed, after: await where() };
    // check round 3, F-1: the Added note's Show (her page, its Back to the Templates page), her workout opened from it, Add Template's Add, Cancel and Back: her page's Back still goes to the Templates page
    for (const how of ["add", "cancel", "back"]) {
      await seed(); await ev(`fns.go({ name: "client", id: "${TPL}" }); await __wait(400); fns.addedOn({ cid: "c1", line: "Arms", tail: " \u00b7 today", day: fns.today() }); await __wait(200); fns.addedGo(); await __wait(800); return true;`);
      const shown = await where(); await ev(`fns.go({ name: "training", id: "t1" }); await __wait(700); return true;`); await openAdd();
      await press(how === "add" ? await addOn("tp2") : how === "cancel" ? await mid(`$("pickCancel")`, false) : await mid(`$("back")`, false)); await sleep(1400);
      const landed = await where(); await press(await mid(`$("back")`, false)); await sleep(900);
      const herPage = await where(); await press(await mid(`$("back")`, false)); await sleep(900);
      out["f1_" + how] = { shown: shown.view + " " + shown.back, landed: landed.view, herPage: herPage.view + " " + herPage.back, then: (await where()).view };
    }
    // check round 3, E-1: her workout under way (warm-up done, Back squat 1 of 5), his Add of a template with a warm-up: her app still on Back squat
    { const at = new Date(Date.now() - 5 * 60000).toISOString(), rows = [{ id: "w", label: "W", name: "Jog", sets: 2, setsDone: 2, done: true, weights: ["", ""], repsDone: ["5 min", "5 min"], loggedAt: at }, { id: "a", label: "1", name: "Back squat", setsDone: 1, weights: ["135"], repsDone: ["8"], unit: "lb", loggedAt: at }, { id: "b", label: "2", name: "Lunge" }];
      const added = await ev(`__seed({ client: false, view: "training", rows: ${JSON.stringify(rows)} }); const R = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
        maps.clients.set("${TPL}", { id: "${TPL}", name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
        maps.trainings.set("tp1", { id: "tp1", clientId: "${TPL}", title: "Arms", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 }, rows: [R("x0", "W", "Arm circles"), R("x1", "1", "Biceps curl"), R("x2", "2", "Triceps pushdown")] });
        fns.addTemplate(maps.trainings.get("t1")); fns.tplUse("tp1"); await __wait(600); return JSON.parse(JSON.stringify(maps.trainings.get("t1").rows));`);
      const her = await ev(`__seed({ client: true, view: "training", rows: ${JSON.stringify(added)}.map(({ id, label, name, ...x }) => ({ id, label, name, ...x })) }); await __wait(300);
        const vis = (el) => !!el && el.getClientRects().length > 0 && !el.hidden; return [...document.querySelectorAll("#rows .block")].map((b) => b.dataset.key + (b.classList.contains("done") ? " done" : "") + (vis(b.querySelector(".complete")) ? " current" : ""));`);
      out.e1 = { labels: added.map((r) => r.label + " " + r.name), her }; }
    // D-1: Add by the keyboard: the app's ring round the first card added
    await seed(); await sleep(1500);   /* (the scene before landed with Add's glide to its card, still moving the page: a scroll closes a menu just opened, as any glide's) */
    await ev(`$("tMore").focus(); return true;`); await key("Enter", "Enter", 13); await sleep(500);
    const n = await ev(`return [...$("whenPop").querySelectorAll(".wopt")].findIndex((b) => b.textContent.trim() === "Add Template");`); await key("ArrowDown", "ArrowDown", 40, n); await key("Enter", "Enter", 13); await sleep(800);
    await ev(`[...document.querySelectorAll("#tplList .tpl-use")][0].focus(); return true;`); await key("Enter", "Enter", 13); await sleep(1600);
    out.d1 = await ev(`const a = document.activeElement, g = a && a.querySelector && a.querySelector(".group"), cs = g && getComputedStyle(g), bs = getComputedStyle(a); return { block: a.matches(".block"), ring: cs ? cs.outlineStyle + " " + cs.outlineWidth : null, color: cs ? cs.outlineColor : null, brand: __color("var(--brand)"), blockRing: bs.outlineStyle };`);
    // D-2: the preview's Add with the keyboard's place on it, paged to a template with nothing in it: the place stays, it is greyed and does nothing
    await seed(`maps.trainings.get("tp2").rows = [];`); await openAdd();
    await press(await mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector("button")`)); await sleep(800);
    await ev(`$("pvGo").focus(); return true;`); const t0 = await ev(`return $("pvTitle").textContent;`);
    await key("ArrowRight", "ArrowRight", 39); await sleep(700);
    const t1 = await ev(`return { title: $("pvTitle").textContent, disabled: $("pvGo").getAttribute("aria-disabled"), opacity: getComputedStyle($("pvGo")).opacity };`), f1 = await f();
    await key("Enter", "Enter", 13); await sleep(700);
    out.d2 = { t0, t1, f1, after: { ...(await where()), up: await ev(`return !$("pvSheet").hidden;`), f: await f() } };
    await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(500); return true;`);
    // D-5: a Mac's pointer over the greyed Add: no fade
    const g = await addOn("tp2"); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: g.x, y: g.y }); await sleep(300);
    out.d5 = await ev(`const b = [...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp2").querySelector(".tpl-use"); return { hover: b.matches(":hover"), opacity: getComputedStyle(b).opacity, disabled: b.disabled };`);
  } else {
    // D-4: his iPhone turned sideways (874 x 402): the "…" fits or scrolls, its last row, Delete workout, within reach
    await seed(); const m = await mid(`$("tMore")`, false); await press(m); await sleep(500);
    out.d4 = await ev(`const pop = $("whenPop"), rows = [...pop.querySelectorAll(".wopt")], last = rows[rows.length - 1]; pop.scrollTop = pop.scrollHeight; await __wait(200); const r = last.getBoundingClientRect(), pr = pop.getBoundingClientRect(); return { last: last.textContent.trim(), lastBottom: Math.round(r.bottom), popBottom: Math.round(pr.bottom), vh: innerHeight, scrolls: pop.scrollHeight > pop.clientHeight, inView: r.bottom <= innerHeight && r.bottom <= pr.bottom + 1 && r.top >= pr.top - 1, hit: (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) || {}).closest ? !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest(".wopt") : false };`);
  }
  out.missing = miss;
  return out;
}, MAC ? { width: 1280, height: 800, scale: 1, mobile: false, touch: false } : { width: 874, height: 402, scale: 1, mobile: true, touch: true });
