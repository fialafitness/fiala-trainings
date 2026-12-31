// v386: a sync's redraw landing between a press and its release. Run by press-redraw-v386.test.js in a process of its own, on the real page in
// headless Chrome (chrome-page.js), a Mac's window with a mouse; made-up people only. The coach's Clients page with three clients; argv[2]:
//   row     the mouse is pressed on Alex's row; the redraw every sync ends with is asked for (state.js ui.render, as sync.js asks) with a client's
//           name changed meanwhile; the mouse is released 80 ms on. Where is the app, and does the changed name show afterwards?
//   pin     the same on a Today circle
//   hold    the mouse stays down for 1.2 s: the redraw comes by itself (a press held is no click)
//   quiet   no press at all: the redraw is made at once, as before
//   set     (v418) the client's app on a phone, a workout open: a finger goes down on Complete Set, the app's own sync (a server of this page's making) brings the coach's change to
//           that workout, the finger lifts: is the set logged, in the record the app keeps and on the card? (A mouse's press in Chrome gives the button the focus, which held the sync back.)
//   title   the same on the title, where the client's tap does nothing; and the sync after it
import { runScene } from "./chrome-page.js";
const HOW = process.argv[2] || "row", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  await ev(`window.__ui = (await import("/app/state.js")).ui; __seed({ view: "clients" });
    maps.clients.set("c2", { id: "c2", name: "Alex Example", email: "alex@example.com", unit: "lb", notes: { log: [] } }); maps.clients.set("c3", { id: "c3", name: "Sam Sample", email: "sam@example.com", unit: "lb", notes: { log: [] } });
    maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Lower body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] });
    i.set({ view: { name: "clients" } }); fns.render(); await __wait(300); return true;`);
  if (HOW === "set" || HOW === "title") {
    await ev(`__seed({ client: true, view: "client", rows: [{ id: "a", label: "1", name: "Goblet squat", sets: 3 }, { id: "b", label: "2", name: "Plank" }], t: { title: "Leg day" } }); i.set({ syncedOnce: true }); fns.render(); await __wait(150); fns.go({ name: "training", id: "t1" }); await __wait(600);
      const copy = (x) => JSON.parse(JSON.stringify(x)), at = "2026-11-02T10:00:00.000001+00:00", doc = copy(maps.trainings.get("t1")); doc.rows[1].name = "Side plank";
      const none = () => { const q = new Proxy(() => {}, { get: (_, k) => (k === "then" ? (ok) => ok({ data: [], error: null }) : () => q) }); return q; };
      i.set({ backend: fns.clientBackend, signedIn: true, sb: { from: none, channel: none, removeChannel() {}, storage: { from: none }, auth: { getSession: async () => ({ data: { session: { user: { email: "jane@example.com" } } } }) },
        rpc: async (name) => (name === "client_my_data" ? { data: { clients: [...maps.clients.values()].map((c) => ({ id: c.id, data: copy(c), updated_at: at })), trainings: [{ id: "t1", data: doc, updated_at: at }] }, error: null } : { data: null, error: { code: "PGRST202", message: "not here" } }) } });`);
    const see = () => ev(`const t = maps.trainings.get("t1"); return { logged: t.rows[0].setsDone || 0, card: document.querySelector("#rows .tr-chips button.cur").textContent, plan: t.rows[1].name, shown: document.querySelector('#rows .row[data-id="b"] .name').value.toLowerCase() };`);
    const at = await ev(`const e = ${HOW === "set" ? `[...document.querySelectorAll("#rows .btn.complete")].find((b) => b.getClientRects().length)` : `$("tTitle").parentElement`}, r = e.getBoundingClientRect(); return { x: r.left + Math.min(60, r.width / 2), y: r.top + r.height / 2 };`), T = (type) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: at.x, y: at.y, id: 9 }] }), out = { how: HOW, before: await see() };
    await T("touchStart"); await sleep(30); await ev(`await fns.syncDownNow();`); out.whilePressed = await see(); await T("touchEnd"); await sleep(500); out.after = await see(); if (HOW === "title") { await ev(`await fns.syncDownNow(); await __wait(200);`); out.next = await see(); } return out;
  }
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
}, HOW === "set" || HOW === "title" ? { width: 402, height: 874, scale: 1 } : { width: 1280, height: 800, scale: 1, mobile: false, touch: false });
