// Run by add-template.test.js in its own process: the real page (index.html, its CSS, the real app code) in headless Chrome, made-up people only.
// v394's Add Template as he uses it: the workout's "…" (real presses), the Templates pages choosing for her (the note, each row's Add, the
// preview's Add), the landing back in the workout on the first card added, in either view, and a double press on Add: its second press, on the
// spot, lands on nothing of the workout drawn under it for a second after its first frame (v391's bounded rule). Prints one JSON line.
// argv[2]: "mac" (a Mac's window, 1280 x 800, a mouse) or "phone" (his iPhone's home-screen size, 402 x 812, a finger).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MODE = process.argv[2] || "mac", MAC = MODE === "mac";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const press = async (pt, ms = 40) => {                                  // a mouse's click or a finger's tap, as a person makes it (trusted events)
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(ms); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); }
    else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  };
  const mid = (sel, scroll = true) => ev(`const el = ${sel}; if (!el || !el.getClientRects().length) return null; ${scroll ? 'el.scrollIntoView({ block: "center" }); await __wait(150);' : ""} const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const out = {};
  const seed = (pv) => ev(`__seed({ client: false, view: "training", rows: [{ id: "a", label: "1", name: "Barbell bench press" }, { id: "b", label: "2a", name: "Lat pulldown" }, { id: "c", label: "2b", name: "Seated row" }, { id: "d", label: "3", name: "Face pull" }, { id: "e", label: "4", name: "Plank" }] });
    const TPL = "00000000-0000-4000-8000-0000000000f1", R = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
    maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
    maps.trainings.set("tp1", { id: "tp1", clientId: TPL, title: "Arms", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 }, rows: [R("x1", "1", "Biceps curl"), R("x2", "2a", "Triceps pushdown"), R("x3", "2b", "Hammer curl")] });
    maps.trainings.set("tp2", { id: "tp2", clientId: TPL, title: "Core", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 8 }, rows: [R("y1", "1", "Dead bug")] });
    fns.setPreview(${pv ? "true" : "false"}); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); window.scrollTo(0, 0); await __wait(400); return true;`);
  const openAdd = async () => {                                           // the "…" pressed, then its Add Template row
    const m = await mid(`$("tMore")`, false); if (!m) return { error: "no …" }; await press(m); await sleep(450);
    const rows = await ev(`const pop = $("whenPop"); if (!pop || $("whenBg").hidden) return null; return [...pop.querySelectorAll(".wopt")].map((b) => b.textContent.trim());`);
    const pt = await ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "Add Template"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    if (pt) await press(pt); await sleep(700); return { rows };
  };
  const pickPage = () => ev(`const note = $("pickNote"), use = [...document.querySelectorAll("#tplList .tpl-use")].filter((b) => b.getClientRects().length);
    return { view: i.get().view.name + (i.get().view.id === "00000000-0000-4000-8000-0000000000f1" ? "/TPL" : ""), note: note.hidden ? null : note.textContent.replace(/\\s+/g, " ").trim(), buttons: use.map((b) => b.textContent), useAll: !!document.querySelector("#tplList .use-all"), back: $("backLabel").textContent };`);
  const workout = () => ev(`const t = maps.trainings.get("t1"), head = document.querySelector("header").getBoundingClientRect(), b = document.querySelector('#rows .block[data-key="5"]'), r = b && b.getBoundingClientRect();
    return { view: i.get().view.name, client: document.body.classList.contains("client"), rows: [...t.rows].map((x) => x.label + " " + x.name), logged: t.rows.reduce((s, x) => s + (x.setsDone || 0), 0), focus: document.activeElement && document.activeElement !== document.body ? document.activeElement.tagName + "." + document.activeElement.className : null,
      sheet: !$("whenBg").hidden || !$("datePick").hidden || !$("pvSheet").hidden, firstNew: r ? { top: Math.round(r.top - head.bottom), inView: r.top >= head.bottom - 1 && r.top < innerHeight } : null, choosing: fns.choosing().pickFor, adding: !!fns.addForNow(), scrolled: Math.round(scrollY) };`);
  const reaching = () => ev(`window.__reached = []; if (!window.__lis) { window.__lis = true; document.addEventListener("click", (e) => window.__reached.push((e.target.closest("[id]") || e.target).id || e.target.tagName), false); } return true;`);   // clicks that reach the page's own controls (bubbling, after every guard)
  // the Coach view: the "…", its row, the choosing page; a double press on Arms's Add, its second 500 ms later (past askEat's 350), on the spot
  await seed(false);
  out.coachMenu = await openAdd();
  out.coachPick = await pickPage();
  const add = await mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector(".tpl-use")`);
  await press(add); await sleep(400); await reaching(); await sleep(60); await press(add);   // (a slow double press, its second 500 ms on, past askEat's 350: a Mac's slower Double-click speeds, a finger's hesitant second tap)
  await sleep(250); out.coachSecond = await ev(`return window.__reached.slice();`);
  await sleep(900); out.coachLanded = await workout();
  await reaching(); await press(add); await sleep(300); out.coachLater = await ev(`return window.__reached.slice();`);   // over a second after: a press there is the page's own again
  // the Client view: back in it; the preview's Add; Cancel, Back
  await seed(true);
  out.clientMenu = await openAdd();
  out.clientPick = await pickPage();
  const row = await mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp2").querySelector("button")`);
  await press(row); await sleep(700);
  out.preview = await ev(`return { up: !$("pvSheet").hidden, go: $("pvGo").textContent, edit: !$("pvEdit").hidden };`);
  const go = await mid(`$("pvGo")`, false); await press(go); await sleep(1300);
  out.clientLanded = await workout();
  await seed(true); await openAdd();
  const cancel = await mid(`$("pickCancel")`, false); await press(cancel); await sleep(900);
  out.cancelled = await workout();
  await seed(false); await openAdd();
  const back = await mid(`$("back")`, false); await press(back); await sleep(900);
  out.backed = await workout();
  // far from the spot: a press 120 points away right after landing is the page's own (only the spot is held)
  await seed(false); await openAdd();
  const add2 = await mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector(".tpl-use")`);
  await press(add2); await sleep(500); await reaching(); await press({ x: add2.x > 200 ? add2.x - 140 : add2.x + 140, y: add2.y }); await sleep(300); out.far = await ev(`return window.__reached.slice();`);
  return out;
}, MAC ? { width: 1280, height: 800, scale: 1, mobile: false, touch: false } : { width: 402, height: 812, scale: 1, mobile: true, touch: true });
