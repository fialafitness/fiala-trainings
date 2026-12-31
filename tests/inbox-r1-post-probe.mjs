// lens A probe: the round home button along conversation -> its workout (the exercise's name in the bar) -> Back to the conversation
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const seed = `(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" });
    maps.clients.clear(); maps.trainings.clear();
    for (let k = 1; k <= 3; k++) maps.clients.set("c" + k, { id: "c" + k, name: "Client " + k, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    maps.trainings.set("t1", { id: "t1", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [{ id: "r1", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Knee felt off" }] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`;
  return await p.evalJs(`(async () => { ${seed}; await __wait(200); const i = window.__i, f = i.fns, H = () => !document.getElementById("barHome").hidden;
    const st = (tag) => ({ tag, view: i.get().view.name + (i.get().view.from ? "/" + i.get().view.from : ""), page: f.settingsPage().open, home: H(), homeOn: f.homeOn(), trail: f.inboxState().trail });
    const out = [];
    f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems()[0]); await __wait(200); out.push(st("conversation from the notification"));
    document.getElementById("barThread").click(); await __wait(300); out.push(st("its workout, by the name in the bar"));
    document.getElementById("back").click(); await __wait(300); out.push(st("Back: the conversation again"));
    document.getElementById("back").click(); await __wait(300); out.push(st("Back: her Notes page"));
    document.getElementById("back").click(); await __wait(300); out.push(st("Back: her Coaching tab"));
    return out; })()`);
});
