// v358's check round 3 (R3-1): a finished workout opened from the coach's Notifications on a big iPhone (414-440 points), the round home button and the
// Coach | Client switch in the bar: the status words ("Saving...", "Offline · will sync") are not drawn there, never cut to a letter and its dots; from
// 500 they show, and so they do on the same workout opened from her page (no home circle). Measured on the real page in headless Chrome.
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 440);
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c3", { id: "c3", name: "Sam Rivera", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    maps.trainings.set("td", { id: "td", clientId: "c3", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 30e3).toISOString(), completedBy: "client", skippedAt: null,
      rows: [{ id: "rd1", label: "1", name: "Bench press", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`);
  await sleep(300);
  const st = `(() => { const s = document.getElementById("status"); s.textContent = "Saving…"; const cs = getComputedStyle(s), r = s.getBoundingClientRect(), h = document.getElementById("barHome");
    return { home: !h.hidden && getComputedStyle(h).display !== "none", drawn: cs.visibility !== "hidden" && cs.display !== "none" && r.width > 0, width: Math.round(r.width) }; })()`;
  const notif = await p.evalJs(`(async () => { const f = window.__i.fns; f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "done")); await __wait(500); return ${st}; })()`);
  const direct = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "clients" }, true); await __wait(200); f.go({ name: "client", id: "c3" }); await __wait(200); f.go({ name: "training", id: "td" }); await __wait(500); return ${st}; })()`);
  return { W, notif, direct };
}, { width: W, height: 900, scale: 3 });
