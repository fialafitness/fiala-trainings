// lens A probe: which pages the swipe back has a picture of after a trip from Notifications, against the same conversation opened from her own Unread
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const seed = `(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); fns.forceSwipe(true); fns.dropShots();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));   /* seenTouch */
    maps.clients.clear(); maps.trainings.clear();
    for (let k = 1; k <= 3; k++) maps.clients.set("c" + k, { id: "c" + k, name: "Client " + k, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    maps.trainings.set("t1", { id: "t1", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [{ id: "r1", label: "1", name: "Back squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Knee felt off" }] }] });
    maps.trainings.set("t2", { id: "t2", clientId: "c3", title: "Pull", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 120e3).toISOString(), completedBy: "client", skippedAt: null, rows: [] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`;
  out.inboxNote = await p.evalJs(`(async () => { ${seed}; await __wait(200); const f = window.__i.fns;
    f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "note")); await __wait(200);
    return { view: window.__i.get().view, post: !document.getElementById("vPost").hidden, shots: f.shotKeys(), backTo: f.backKey() }; })()`);
  out.inboxDone = await p.evalJs(`(async () => { ${seed}; await __wait(200); const f = window.__i.fns;
    f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "done")); await __wait(200);
    return { view: window.__i.get().view, shots: f.shotKeys(), backTo: f.backKey() }; })()`);
  out.unread = await p.evalJs(`(async () => { ${seed}; await __wait(200); const f = window.__i.fns;
    window.__i.set({ tab: "notes" }); f.go({ name: "client", id: "c2" }); await __wait(200); f.openPost("t1", "r1", "p1"); await __wait(200);
    return { view: window.__i.get().view, post: !document.getElementById("vPost").hidden, shots: f.shotKeys(), backTo: f.backKey() }; })()`);
  return out;
});
