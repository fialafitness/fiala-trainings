// v358's check round 2 (R2-3): a client's finished workout opened from the coach's Notifications on a narrow iPhone, the client with a phone number
// (Messages in the bar): the workout's … keeps its 16 from the screen's edge, as when the workout is opened from her page; measured on the real page
// in headless Chrome. Round 1's B3 stepped the home circle aside only at 370 points and less: at 375 the … stood 9 from the edge (5 at 371).
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 375), PHONE = process.argv[3] === "phone";
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c3", { id: "c3", name: "Sam Rivera", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] }${PHONE ? ', phone: "+1 555 0100"' : ""} });
    maps.trainings.set("td", { id: "td", clientId: "c3", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 30e3).toISOString(), completedBy: "client", skippedAt: null,
      rows: [{ id: "rd1", label: "1", name: "Bench press", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`);
  await sleep(300);
  const bar = `(() => { const box = (id) => { const e = document.getElementById(id); return e && !e.hidden && e.getClientRects().length && getComputedStyle(e).display !== "none" ? Math.round(e.getBoundingClientRect().right) : null; };
    return { vw: innerWidth, home: box("barHome"), msg: box("barMsg"), more: box("tMore"), view: window.__i.get().view.name }; })()`;
  const notif = await p.evalJs(`(async () => { const f = window.__i.fns; f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "done")); await __wait(500); return ${bar}; })()`);
  const direct = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "clients" }, true); await __wait(200); f.go({ name: "client", id: "c3" }); await __wait(200); f.go({ name: "training", id: "td" }); await __wait(500); return ${bar}; })()`);
  return { W, phone: PHONE, notif, direct };
}, { width: W, height: 812, scale: 3 });
