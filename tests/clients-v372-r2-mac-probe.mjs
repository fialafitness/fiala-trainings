// v372, check round 2: his Mac (1280 x 900, a mouse and keys, no touch): while searching the hidden bar is out of the Tab order and Tab reaches the
// search's own ✕ (A-3); a press held on a row right after clicking into the empty search opens it (A-3); the pill's halves answer the pointer, the ✕
// wears the app's ring (B-3); Today's row keeps to the page's column (B-9).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (expr) => p.evalJs(expr);
  const key = async (k, code, mods = 0) => { for (const type of ["rawKeyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, modifiers: mods }); await sleep(120); };
  const mouse = async (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  const click = async (x, y) => { await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y); await sleep(60); await mouse("mouseReleased", x, y); await sleep(200); };
  await ev(`(() => { const i = window.__i, { fns, maps } = i; __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (let k = 0; k < 9; k++) { const id = "c" + k; maps.clients.set(id, { id, name: ["Alex Moreno", "Jordan Lee", "Sam Rivera", "Taylor Brooks", "Maya Chen", "Chris Walker", "Emma Davis", "Noah Patel", "Olivia Grant"][k], unit: "lb", sort: k, notes: { log: [] } });
      maps.trainings.set("t" + k, { id: "t" + k, clientId: id, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + k, label: "1", name: "Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); }
    for (const id of ["settingsBtn", "catalogBtn", "dataBtn"]) document.getElementById(id).hidden = false;
    i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); return true; })()`);
  await sleep(200);
  const out = {};
  const box = async (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, r: r.right }; })()`);
  out.edges = await ev(`(() => { const b = (id) => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }; return { row: b("clPins"), list: b("clientList") }; })()`);
  /* B-3: the pointer over the pill's "…" */
  { const m = await box("#barMore"); await mouse("mouseMoved", m.x, m.y); await sleep(250); out.hover = await ev(`getComputedStyle(document.getElementById("barMore")).opacity`); await mouse("mouseMoved", 5, 600); await sleep(100); }
  /* A-3: Tab while searching */
  { const f = await box("#cSearchIn"); await click(f.x, f.y); }
  out.afterClick = await ev(`({ on: __i.fns.csState().on, a: document.activeElement && document.activeElement.id })`);
  await key("Tab", 9); out.tab1 = await ev(`({ a: document.activeElement && document.activeElement.id, on: __i.fns.csState().on, ring: getComputedStyle(document.activeElement).outlineStyle + " " + getComputedStyle(document.activeElement).outlineColor })`);
  await key("Tab", 9); await sleep(150); out.tab2 = await ev(`({ a: document.activeElement && document.activeElement.id, inHeader: !!(document.activeElement && document.activeElement.closest && document.activeElement.closest("header")), on: __i.fns.csState().on })`);
  { const f = await box("#cSearchIn"); await click(f.x, f.y); } await key("Tab", 9, 8); await sleep(150);
  out.shiftTab = await ev(`({ a: document.activeElement && document.activeElement.id, inHeader: !!(document.activeElement && document.activeElement.closest && document.activeElement.closest("header")), headerInert: document.querySelector("header").inert })`);
  await ev(`(() => { __i.fns.csEnd(); document.activeElement && document.activeElement.blur && document.activeElement.blur(); return true; })()`); await sleep(150);
  out.headerAfter = await ev(`document.querySelector("header").inert`);
  /* A-3: a slow press on a row right after clicking into the empty search */
  { const f = await box("#cSearchIn"); await click(f.x, f.y); }
  { const r = await box("#clientList > li:nth-child(2) button"); await mouse("mouseMoved", r.x, r.y); await mouse("mousePressed", r.x, r.y); await sleep(900); await mouse("mouseReleased", r.x, r.y); await sleep(400); }
  out.slowPress = await ev(`({ view: __i.get().view.name, id: __i.get().view.id || null })`);
  out.errors = await ev(`window.__errs || []`);
  return out;
}, { width: 1280, height: 900, scale: 1, mobile: false, touch: false });
