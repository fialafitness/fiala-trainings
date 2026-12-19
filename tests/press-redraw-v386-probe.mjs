// v386: a sync's redraw landing between a press and its release. Run by press-redraw-v386.test.js in a process of its own, on the real page in
// headless Chrome (chrome-page.js), a Mac's window with a mouse; made-up people only. The coach's Clients page with three clients; argv[2]:
//   row     the mouse is pressed on Alex's row; the redraw every sync ends with is asked for (state.js ui.render, as sync.js asks) with a client's
//           name changed meanwhile; the mouse is released 80 ms on. Where is the app, and does the changed name show afterwards?
//   pin     the same on a Today circle
//   hold    the mouse stays down for 1.2 s: the redraw comes by itself (a press held is no click)
//   quiet   no press at all: the redraw is made at once, as before
import { runScene } from "./chrome-page.js";
const HOW = process.argv[2] || "row", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  await ev(`window.__ui = (await import("/app/state.js")).ui; __seed({ view: "clients" });
    maps.clients.set("c2", { id: "c2", name: "Alex Example", email: "alex@example.com", unit: "lb", notes: { log: [] } }); maps.clients.set("c3", { id: "c3", name: "Sam Sample", email: "sam@example.com", unit: "lb", notes: { log: [] } });
    maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Lower body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] });
    i.set({ view: { name: "clients" } }); fns.render(); await __wait(300); return true;`);
  const names = () => ev(`return [...document.querySelectorAll("#clientList li .nm")].map((x) => x.textContent.trim());`);
  const at = await ev(`const el = ${HOW === "pin" ? `[...document.querySelectorAll("#clPins .cl-pin")].find((b) => /Alex/.test(b.textContent))` : `[...document.querySelectorAll("#clientList li button")].find((b) => /Alex/.test(b.textContent))`}; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const out = { how: HOW, found: !!at, before: await names() }; if (!at) return out;
  const change = `maps.clients.get("c3").name = "Sam Renamed"; window.__ui.render(); return true;`;   // what a sync took in, then its redraw
  if (HOW === "quiet") { await ev(change); out.atOnce = await names(); return out; }
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y });
  await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: at.x, y: at.y, button: "left", clickCount: 1 }); await sleep(30);
  await ev(change); out.whilePressed = await names();
  if (HOW === "hold") { await sleep(1200); out.heldLong = await names(); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: at.x, y: at.y, button: "left", clickCount: 1 }); await sleep(300); out.view = await ev(`return i.get().view;`); return out; }
  await sleep(80);
  await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: at.x, y: at.y, button: "left", clickCount: 1 }); await sleep(500);
  out.view = await ev(`return i.get().view;`); out.preview = await ev(`return !$("pvSheet").hidden;`);
  await ev(`if (!$("pvSheet").hidden) { $("pvX").click(); await __wait(400); } i.set({ view: { name: "clients" } }); fns.render(); await __wait(200); return true;`); out.after = await names();
  return out;
}, { width: 1280, height: 800, scale: 1, mobile: false, touch: false });
