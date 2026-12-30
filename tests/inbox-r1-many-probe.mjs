// lens A probe: 40 notifications: what scrolls (the list, or the whole sheet with its X and Clear)
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  return await p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (let k = 1; k <= 40; k++) { maps.clients.set("c" + k, { id: "c" + k, name: "Client " + k, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
      maps.trainings.set("t" + k, { id: "t" + k, clientId: "c" + k, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
        rows: [{ id: "r1", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "p" + k, at: new Date(Date.now() - k * 60e3).toISOString(), by: "client", text: "Note " + k }] }] }); }
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); await __wait(200);
    fns.openInbox(); await __wait(500); await __cardHome();
    const sh = document.querySelector("#inboxSheet .ib-sheet"), list = document.getElementById("inboxList");
    const before = { sheetScrollH: sh.scrollHeight, sheetClientH: sh.clientHeight, sheetOverflowY: getComputedStyle(sh).overflowY, listOverflow: getComputedStyle(list).overflowY, x: __box(document.getElementById("inboxX")), lastRow: __box(list.lastElementChild) };
    sh.scrollTop = 99999; await __wait(100);
    const after = { scrollTop: sh.scrollTop, x: __box(document.getElementById("inboxX")), clear: __box(document.getElementById("inboxClear")), lastRow: __box(list.lastElementChild), vh: innerHeight };
    fns.closeInbox(); return { before, after }; })()`);
});
