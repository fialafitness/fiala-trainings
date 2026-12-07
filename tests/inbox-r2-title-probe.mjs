// v358's check round 2 (R2-4): a conversation opened from the coach's Notifications, its title (the exercise's pill and the grey line) beside the
// round home button: centred while it fits, as from her Coaching tab; a long name stops 4 short of the circle; and no title on a workout's page.
// Measured on the real page in headless Chrome. Round 1's B2 moved the title's box 56 right always: 28 off centre even for "Row".
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 402), EXN = process.argv.slice(3).join(" ") || "Row", desk = W >= 700;
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c1", { id: "c1", name: "Alex Moreno", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    const R = (id, name, posts) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts });
    maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [R("r1", ${JSON.stringify(EXN)}, [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Knee felt off" }])] });
    maps.trainings.set("t2", { id: "t2", clientId: "c1", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 30e3).toISOString(), completedBy: "client", skippedAt: null, rows: [R("r2", "Bench press", [])] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`);
  await sleep(300);
  const M = `(() => { const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }, bar = document.querySelector("header .bar").getBoundingClientRect(), mid = bar.left + bar.width / 2;
    const ht = document.querySelector("#barThread .ht"), hs = document.getElementById("btSub"), home = document.getElementById("barHome"), th = document.getElementById("barThread");
    const shown = !th.hidden && getComputedStyle(th).display !== "none", homeOn = !home.hidden && getComputedStyle(home).display !== "none";
    const p = shown ? box(ht) : null, h = homeOn ? box(home) : null;
    return { shown, homeOn, off: p ? Math.round(((p[0] + p[1]) / 2 - mid) * 10) / 10 : null, clear: p && h ? Math.round((p[0] - h[1]) * 10) / 10 : null, subClear: shown && h ? Math.round((box(hs)[0] - h[1]) * 10) / 10 : null }; })()`;
  const notif = await p.evalJs(`(async () => { const f = window.__i.fns; f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "note")); await __wait(500); return ${M}; })()`);
  const own = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "clients" }, true); await __wait(200); f.go({ name: "client", id: "c1" }); await __wait(200); f.openPost("t1", "r1", "p1"); await __wait(500); return ${M}; })()`);
  const workout = await p.evalJs(`(async () => { const f = window.__i.fns; f.go({ name: "clients" }, true); await __wait(200); f.render(); await __wait(200); f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "done")); await __wait(500); return ${M}; })()`);
  return { W, name: EXN, notif, own, workout };
}, desk ? { width: W, height: 800, scale: 2, mobile: false, touch: false } : { width: W, height: 874, scale: 3 });
