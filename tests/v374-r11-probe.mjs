// Run by v374-r11.test.js: v374's check round 11 in the real page (headless Chrome), made-up people. K-4: her record shut by a sync that lands
// while the calendar preview slides to her next workout (an arrow tapped: a 280 ms slide): the preview closes once the slide lands.

import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {};
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message)));
  const Y = new Date().getFullYear(), hAgo = (h) => new Date(Date.now() - h * 3600e3).toISOString(), day = (n) => fns.localIso(new Date(Date.now() + n * 864e5));
  __seed({ view: "client", c: { name: "Mia Smith", first: "Mia", last: "Smith", email: "mia@example.com", phone: "", birthday: (Y - 14) + "-01-15", dobAt: (Y - 3) + "-06-01T10:00:00.000Z", parent: { id: "pj" },
    choices: { log: [{ kind: "child", answer: "made", at: (Y - 3) + "-06-01T10:00:00.000Z", by: "coach" }] } }, t: { date: day(1), title: "Upper" } });
  maps.clients.set("pj", { id: "pj", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" });
  maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(maps.trainings.get("t1"))), id: "t2", title: "Lower", date: day(3), rows: [{ id: "z", label: "1", name: "Deadlift", sets: 3, reps: "5", weights: [], repsDone: [], setsDone: 0, done: false, alts: [] }] });
  fns.render(); await __wait(200);
  o.open = fns.openPreview("t1"); await __wait(500);
  o.near = fns.previewNear("t1");
  /* the arrow to the next workout, and the late Don't Allow landing by a sync 60 ms into the slide */
  o.go = fns.previewGo(1); await __wait(60); o.sliding = fns.previewSlide();
  maps.clients.get("c1").choices.log.push({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: new Date().toISOString(), by: "parent", name: "Jane Smith", via: "app", late: true });
  fns.render(); await __wait(50);
  o.duringRender = { canPlan: fns.canPlan(maps.clients.get("c1")), preview: fns.previewState(), sliding: !!fns.previewSlide() };
  await __wait(800);
  o.afterSlide = { preview: fns.previewState(), sheetUp: !$("pvSheet").hidden, text: ($("pvBox").innerText || "").replace(/\\s+/g, " ").slice(0, 90), items: fns.previewItems((fns.previewState() || {}).id || "t2"), childCard: !$("childCard").hidden };
  await __wait(3000);
  o.later = { preview: fns.previewState() };
  /* K-2: her note's banner up on the Clients list, then her record shut: it goes */
  maps.clients.get("c1").choices.log.pop(); i.set({ syncedOnce: true, view: { name: "clients" } }); fns.render(); await __wait(300); fns.bnNews();
  { const r = maps.trainings.get("t1").rows[0]; r.posts = [{ id: "pmia00000001", at: new Date(Date.now() - 1000).toISOString(), by: "client", text: "My left knee hurts on the last set" }]; fns.bnNews(); await __wait(600); }
  o.banner = { before: fns.bnState().cur, shown: !$("msgBanner").hidden };
  maps.clients.get("c1").choices.log.push({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: new Date().toISOString(), by: "parent", name: "Jane Smith", via: "app", late: true });
  fns.render(); await __wait(600);
  o.banner.after = fns.bnState().cur; o.banner.shownAfter = !$("msgBanner").hidden;
  o.errs = errs; return o; })()`), { width: 402, height: 874 });
