// lens A probe: the tray's number in the bar the swipe back brings in (barCopy clones the live bar) after a notification was read on the trip
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const seed = `(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" });
    maps.clients.clear(); maps.trainings.clear();
    for (let k = 1; k <= 3; k++) maps.clients.set("c" + k, { id: "c" + k, name: "Client " + k, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    maps.trainings.set("t1", { id: "t1", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [{ id: "r1", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Knee felt off" }] }] });
    maps.trainings.set("t2", { id: "t2", clientId: "c3", title: "Pull", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 120e3).toISOString(), completedBy: "client", skippedAt: null, rows: [] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`;
  return await p.evalJs(`(async () => { ${seed}; await __wait(200); const f = window.__i.fns, N = () => document.getElementById("barInboxN");
    const onClients = { shown: !N().hidden, text: N().textContent };
    f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "note")); await __wait(200);
    await f.goBackNow(); await __wait(200); await f.goBackNow(); await __wait(200);   /* her Notes page, her Coaching tab: Back from here goes to Clients */
    const copy = f.barCopy(f.backKey()), cn = copy.querySelector("#barInboxN");   /* the bar the swipe back brings in (barCopy, v358 round 1 A3) */
    const onHer = { view: window.__i.get().view.name, backTo: f.backKey(), liveText: N().textContent, liveShown: !N().hidden, copyText: cn.textContent, copyShown: !cn.hidden, newNow: f.inboxItems().length, barFor: f.barFor(f.backKey()).barPill };
    await f.goBackNow(); await __wait(200);
    return { onClients, onHer, landed: { view: window.__i.get().view.name, text: N().textContent } }; })()`);
});
