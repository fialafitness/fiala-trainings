// lens A probe: the Clients list's scroll after a trip from the Notifications sheet, against a trip from the list itself
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const seed = `(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" });
    maps.clients.clear(); maps.trainings.clear();
    for (let k = 1; k <= 30; k++) maps.clients.set("c" + k, { id: "c" + k, name: "Client " + String(k).padStart(2, "0"), unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    maps.trainings.set("t1", { id: "t1", clientId: "c20", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [{ id: "r1", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Knee felt off" }] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`;
  // A: from the list itself (the client's row), then Back
  out.list = await p.evalJs(`(async () => { ${seed}; await __wait(200); window.scrollTo(0, 600); await __wait(100); const y0 = window.scrollY;
    const f = window.__i.fns; f.go({ name: "client", id: "c20" }); await __wait(200); await f.goBackNow(); await __wait(200);
    return { y0, docH: document.documentElement.scrollHeight, view: window.__i.get().view.name, yBack: window.scrollY }; })()`);
  // B: from the Notifications sheet, a note: its conversation, Back (her Notes page), Back (her Coaching tab), Back (Clients)
  out.inbox = await p.evalJs(`(async () => { ${seed}; await __wait(200); window.scrollTo(0, 600); await __wait(100); const y0 = window.scrollY;
    const f = window.__i.fns; f.openInbox(); await __wait(400); const it = f.inboxItems()[0]; f.inboxTap(it); await __wait(200);
    const at = { view: window.__i.get().view.name, post: !document.getElementById("vPost").hidden };
    await f.goBackNow(); await __wait(200); await f.goBackNow(); await __wait(200); await f.goBackNow(); await __wait(200);
    return { y0, at, view: window.__i.get().view.name, yBack: window.scrollY }; })()`);
  // C: from the Notifications sheet, then the round home button
  out.home = await p.evalJs(`(async () => { ${seed}; await __wait(200); window.scrollTo(0, 600); await __wait(100); const y0 = window.scrollY;
    const f = window.__i.fns; f.openInbox(); await __wait(400); const it = f.inboxItems()[0]; f.inboxTap(it); await __wait(200);
    f.homeTap(); await __wait(200);
    return { y0, view: window.__i.get().view.name, yBack: window.scrollY }; })()`);
  return out;
});
