// v372's check round 1 (A4, A5, B1): on his Mac (a mouse, no touch, a wide window): a click on a client right after clicking into the empty search opens
// that client (the page used to move under the pointer and the click went nowhere); Escape anywhere ends a search with words; the logo is never squeezed.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const seed = `(async () => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    ["Alex Moreno", "Jordan Lee", "Sam Rivera", "Maya Chen"].forEach((name, k) => maps.clients.set("c" + (k + 1), { id: "c" + (k + 1), name, unit: "lb", sort: k, createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } }));
    maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r", label: "1", name: "Squat", sets: 3 }] });
    i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(150); return true; })()`;
  await p.evalJs(seed);
  const at = async (sel) => p.evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const click = async (pt, hold = 0) => { for (const type of ["mouseMoved", "mousePressed"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 }); if (hold) await new Promise((r) => setTimeout(r, hold)); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await new Promise((r) => setTimeout(r, 250)); };
  await click(await at("#cSearchIn"));
  const searching = await p.evalJs(`document.documentElement.classList.contains("cs-on") && document.activeElement === document.getElementById("cSearchIn")`);
  const row = await p.evalJs(`(() => { const li = [...document.getElementById("clientList").children].find((x) => x.textContent.includes("Sam Rivera")); const r = li.getBoundingClientRect(); return { x: r.left + 60, y: r.top + r.height / 2 }; })()`);
  await click(row, 120);
  const opened = await p.evalJs(`window.__i.get().view`);
  await p.evalJs(`(async () => { await window.__i.fns.goBackNow(); await __wait(200); const f = document.getElementById("cSearchIn"); f.focus(); f.value = "jo"; f.dispatchEvent(new Event("input", { bubbles: true })); await __wait(60); f.blur(); await __wait(60); return true; })()`);
  const kept = await p.evalJs(`({ on: document.documentElement.classList.contains("cs-on"), q: window.__i.fns.csState().q })`);
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await new Promise((r) => setTimeout(r, 150));
  const esc = await p.evalJs(`({ on: document.documentElement.classList.contains("cs-on"), q: window.__i.fns.csState().q })`);
  const bar = await p.evalJs(`(() => { const st = document.getElementById("status"); st.textContent = "Not saved on this device \\u00b7 free up space"; const b = document.querySelector("header .brand"); return { brandShrink: getComputedStyle(b).flexShrink, statusSize: getComputedStyle(st).fontSize }; })()`);
  return { searching, opened, kept, esc, bar };
}, { width: 1280, height: 900, mobile: false, touch: false, scale: 1 });
