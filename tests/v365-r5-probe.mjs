// v365's check round 5 on the real page in headless Chrome (v365-r5.test.js), the page's clock in Los Angeles: R5-1, her app on HER page with a row's Skip
// sheet, a row's Reschedule day picker or the Missed card's Skip all question open, her workout page with the note sheet open, or a preview mid-slide, when
// his later Starts comes by sync: each closes with her page, and nothing is skipped or moved while she is closed; R5-2, his own Skip all over the workouts of
// her closed days, and over plain misses, is no news to him. Made-up people only.
import { runScene } from "./chrome-page.js";
const [AT] = process.argv.slice(2);
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: "America/Los_Angeles" });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("${AT || "2026-12-08T18:00:00Z"}") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const day = (n) => { const d = new Date(f.today() + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const vis = (id) => { const e = $(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
    const later = async () => { const c = i.maps.clients.get("c1"), was = c.plan.startedOn; c.plan = M.startPlan({ ...P40 }, day(3)); f.noteWait(c, was); i.set({ renderedTraining: null }); f.render(); await __wait(600); };
    const base = async (t = {}) => { __seed({ client: true, view: "client", c: { plan: M.startPlan({ ...P40 }, day(-10)) }, t: { title: "Upper body", date: f.today(), ...t } }); await __wait(400); };
    const two = () => { i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))), id: "t2", title: "Sun pull", date: day(-2) }); f.render(); };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = {};
  out.rowSkip = await run(`await base(); f.rowSkip("t1"); await __wait(500); const up = vis("skipSheet"); await later(); return { up, paused: document.body.classList.contains("paused"), open: vis("skipSheet"), skipped: !!i.maps.trainings.get("t1").skippedAt };`);
  out.rowResched = await run(`await base(); f.rowReschedule("t1"); await __wait(500); const up = vis("datePick"); await later(); return { up, paused: document.body.classList.contains("paused"), open: vis("datePick") };`);
  out.skipAll = await run(`await base({ title: "Mon legs", date: day(-1), createdAt: "2026-11-20T10:00:00.000Z" }); two(); await __wait(300); f.skipAllMissed(); await __wait(500); const up = vis("askSheet");
    await later(); return { up, paused: document.body.classList.contains("paused"), open: vis("askSheet"), skipped: [!!i.maps.trainings.get("t1").skippedAt, !!i.maps.trainings.get("t2").skippedAt] };`);
  out.notes = await run(`await base(); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); f.render(); await __wait(500); const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(500); const up = vis("postSheet");
    await later(); return { up, view: i.get().view.name, open: vis("postSheet") };`);
  out.slide = await run(`await base(); i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))), id: "t2", title: "Wed legs", date: day(1) }); f.render(); await __wait(300);
    f.openPreview("t1"); await __wait(700); f.previewGo(1); const mid = !!f.previewSlide(); await later(); await __wait(400); return { mid, pv: !!f.previewState(), open: vis("pvSheet"), paused: document.body.classList.contains("paused") };`);
  // R5-2: his app, her first day: the workouts of her closed days and plain misses, his Skip all
  const skipAll = (hidden) => run(`const c0 = { plan: M.startPlan({ ...P40 }, day(0)) }; ${hidden ? `c0.waits = [{ from: day(-3), to: day(0), at: new Date(Date.parse(day(-3) + "T09:00:00")).toISOString() }];` : `c0.plan = M.startPlan({ ...P40 }, day(-10));`}
    __seed({ client: false, view: "client", c: c0, t: { title: "Tue legs", date: day(-3), createdAt: new Date(Date.now() - 12 * 864e5).toISOString() } }); await __wait(300);
    i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))), id: "t2", title: "Wed upper", date: day(-2) }); f.render(); await __wait(300);
    const news = () => f.clientNews(i.maps.clients.get("c1")).others.map((o) => o.k + ":" + (o.t ? o.t.title : "")).sort();
    const before = news(); const pr = f.skipAllMissed(); await __wait(500); if (vis("askSheet")) { $("askYes").click(); await __wait(600); } await pr; return { before, after: news() };`);
  out.hisHidden = await skipAll(true);
  out.hisPlain = await skipAll(false);
  return out;
});
