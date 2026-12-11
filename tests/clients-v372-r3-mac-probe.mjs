// v372, check round 3: his Mac (1280 x 900, mouse and keys): a question that comes up while the empty search has the focus keeps the hidden bar out
// of reach (C-1); in a wide window Today's row keeps 4 points either side for a circle's keyboard ring (C-3).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (expr) => p.evalJs(expr);
  const key = async (k, code, mods = 0) => { for (const type of ["rawKeyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, modifiers: mods }); await sleep(120); };
  const mouse = async (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  await ev(`(() => { const i = window.__i, { fns, maps } = i; __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (let k = 0; k < 9; k++) { const id = "c" + k; maps.clients.set(id, { id, name: "Client" + k + " Name", unit: "lb", sort: k, notes: { log: [] } });
      maps.trainings.set("t" + k, { id: "t" + k, clientId: id, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + k, label: "1", name: "Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); }
    i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); return true; })()`);
  await sleep(200); const out = {};
  out.wide = await ev(`(() => { const b = document.getElementById("clPins"), r = b.getBoundingClientRect(), l = document.getElementById("clientList").getBoundingClientRect(); return { padL: getComputedStyle(b).paddingLeft, left: Math.round(r.left - l.left), right: Math.round(r.right - l.right) }; })()`);
  const f = await ev(`(() => { const r = document.getElementById("cSearchIn").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await mouse("mouseMoved", f.x, f.y); await mouse("mousePressed", f.x, f.y); await sleep(60); await mouse("mouseReleased", f.x, f.y); await sleep(250);
  out.searching = await ev(`({ on: __i.fns.csState().on, a: document.activeElement.id })`);
  await ev(`(() => { window.__ans = "open"; __i.fns.askFirst({ title: "Delete this workout?", text: "A made-up question.", yes: "Delete" }).then((a) => { window.__ans = a; }); return true; })()`); await sleep(700);
  out.ask = await ev(`({ up: window.__ans === "open", barInert: document.querySelector("header .bar").inert, headerInert: document.querySelector("header").inert })`);
  const seen = []; for (let k = 0; k < 6; k++) { await key("Tab", 9); seen.push(await ev(`(() => { const a = document.activeElement; return (a && a.id) || (a && a.tagName) || ""; })()`)); }
  out.tabs = seen; out.anyInBar = await ev(`["barMore", "barInbox"].includes(document.activeElement && document.activeElement.id)`);
  await key("Escape", 27); await sleep(400);
  out.after = await ev(`({ ans: window.__ans, barInert: document.querySelector("header .bar").inert, headerInert: document.querySelector("header").inert, on: __i.fns.csState().on })`);
  out.errors = await ev(`window.__errs || []`);
  return out;
}, { width: 1280, height: 900, scale: 1, mobile: false, touch: false });
