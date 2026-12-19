// v386: "Use here" on the page a window shows once Fiala has moved to another window (index.html #oneWin, win.js cover()), when a sheet of main.js
// was up as the window lost Fiala, or a question of its own came due after the loss. Run by win-usehere-v386.test.js in a process of its own, on
// the real page in headless Chrome (chrome-page.js); made-up people only. argv[2]:
//   posts   the note sheet open as the window loses Fiala        late   nothing open; main.js asks a question after the loss (a timer's)
//   none    nothing open
// The loss is made as another window makes it: the lock is stolen and held (by a worker of the page, which the browser counts as another client),
// the owner record (localStorage "fiala.window") names another window on screen, and the page hears of it. Then a real tap on Use here.
import { runScene } from "./chrome-page.js";
const HOW = process.argv[2] || "posts", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = { how: HOW };
  await p.evalJs(`(async () => { window.__w = await import("/app/win.js"); return true; })()`);
  await p.evalJs(`(() => { __seed({ view: "training", rows: [{ id: "a", label: "1", name: "Barbell bench press", clientNote: "Felt heavy", clientNoteBy: "client", clientNoteAt: new Date().toISOString() }] }); return true; })()`); await sleep(300);
  if (HOW === "posts") out.opened = await p.evalJs(`(() => { const b = document.querySelector("#rows .add-note"); if (b) b.click(); return { sheet: !document.getElementById("postSheet").hidden }; })()`);
  await sleep(450);
  // another window takes Fiala and keeps it: a worker of this page (a client of its own to the browser) steals the lock and holds it, and the owner record names a window on screen
  out.taken = await p.evalJs(`(async () => { localStorage.setItem("fiala.window", JSON.stringify({ tab: "another-window", at: Date.now(), vis: "visible" }));
    const code = "navigator.locks.request('fiala.window', { steal: true }, () => { postMessage('held'); return new Promise(() => {}); });";
    const w = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" }))); window.__holder = w;
    const held = await new Promise((r) => { w.onmessage = () => r(true); setTimeout(() => r(false), 3000); });
    document.dispatchEvent(new Event("visibilitychange")); return held; })()`); await sleep(500);
  if (HOW === "late") { out.late = await p.evalJs(`(async () => { window.__i.fns.askFirst({ title: "Made-up question", text: "", yes: "OK" }); await __wait(100); return { inertRightAfter: document.getElementById("oneWin").inert }; })()`); await sleep(2300); }   // past one of the page's 2-second looks
  out.lost = await p.evalJs(`(() => { const o = document.getElementById("oneWin"), b = document.getElementById("owUse"), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { lost: window.__w.winState().lost, coverShown: !o.hidden && o.getClientRects().length > 0, coverInert: o.inert, noteSheetShown: !document.getElementById("postSheet").hidden, under: e ? (e.id || e.tagName) : null, x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await p.evalJs(`(() => { window.__clicks = 0; document.getElementById("owUse").addEventListener("click", () => { window.__clicks++; sessionStorage.setItem("heard", "1"); }, true); return true; })()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: out.lost.x, y: out.lost.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(900);
  out.heard = await p.evalJs(`(() => { try { return sessionStorage.getItem("heard") === "1"; } catch (e) { return null; } })()`).catch(() => null);
  delete out.lost.x; delete out.lost.y;
  return out;
}, { width: 402, height: 874, scale: 2 });
