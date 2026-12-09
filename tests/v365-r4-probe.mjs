// v365's check round 4 on the real page in headless Chrome (v365-r4.test.js): R4-5, her app on her page with a workout's preview open when a sync brings his
// later Starts (the workout still on her phone): the preview closes with her page, as R1-4's questions and sheets do. Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
  const day = (n) => { const d = new Date(f.today() + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
  const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
  __seed({ client: true, view: "client", c: { plan: M.startPlan({ ...P40 }, day(-10)) }, t: { title: "Upper body", date: f.today() } }); await __wait(400);
  f.openPreview("t1"); await __wait(700);
  const before = { pv: !!f.previewState(), shown: !$("pvSheet").hidden };
  const c = i.maps.clients.get("c1"), was = c.plan.startedOn; c.plan = M.startPlan({ ...P40 }, day(3)); f.noteWait(c, was);   // his Start over to 3 days on, merged by a sync
  i.set({ renderedTraining: null }); f.render(); await __wait(700);
  const after = { pv: !!f.previewState(), shown: !$("pvSheet").hidden, paused: document.body.classList.contains("paused") };
  // R4-4: her closed days behind her now; Tuesday's workout skipped by her before they began (hers): she opens it from her page, then undoes her skip
  __seed({ client: true, view: "client", c: { plan: M.startPlan({ ...P40 }, day(-2)), waits: [{ from: day(-6), to: day(-2), at: new Date(Date.now() - 6 * 864e5).toISOString() }] }, t: { title: "Tue legs", date: day(-4), skippedAt: new Date(Date.now() - 7 * 864e5).toISOString(), skipReason: "Sick" } }); await __wait(400);
  f.go({ name: "training", id: "t1" }); await __wait(500); const o0 = JSON.stringify(i.get().view);
  i.maps.trainings.get("t1").skippedAt = null; i.maps.trainings.get("t1").skipReason = ""; i.set({ renderedTraining: null }); f.render(); await __wait(400);
  return { before, after, opened: { before: JSON.parse(o0), after: i.get().view } };
})()`));
