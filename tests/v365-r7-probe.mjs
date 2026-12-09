// v365's check round 7 on the real page in headless Chrome (v365-r7.test.js), his Mac in Hawaii at Tue Dec 8, 10:30 pm there (Wed Dec 9, 0:30 am in Los
// Angeles): R7-1, a Time package picked in the Plan pop-up on her first day (Los Angeles's Wednesday) keeps her start; R7-2, Starts > Select Date > the day the
// picker marks today starts on Los Angeles's day, and a switch to a Sessions package leaves her closed days as Los Angeles ended them: her Tuesday workout,
// one of her closed days there, stays hidden from her. Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: "Pacific/Honolulu" });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("2026-12-09T08:30:00Z") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const P4W = { id: "p4w", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", size: null }, P6W = { id: "p6w", name: "6-Week Program", kind: "monthly", length: 6, unit: "weeks", size: null };
    const tpl = () => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P4W, P6W, { id: "s10", name: "10 Sessions", kind: "sessions", size: 10 }] });
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const seed = async (start, waits) => { __seed({ view: "client", c: { plan: M.startPlan({ ...P4W }, start), waits } , t: { title: "Wed upper", date: "2026-12-09" } }); tpl();
      i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))), id: "t2", title: "Tue legs", date: "2026-12-08", createdAt: "2026-12-01T18:00:00.000Z" }); f.render(); await __wait(400);
      f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const pick = async (label) => { const row = [...document.querySelectorAll("#whenPop .wopt")].find((b) => txt(b) && txt(b).startsWith(label)); if (!row) return "no row " + label; row.click(); await __wait(450); return "ok"; };
    const ask = async () => { if (!$("askSheet").hidden) { $("askYes").click(); await __wait(500); } };
    const state = () => { const c = i.maps.clients.get("c1"); return { startedOn: c.plan ? c.plan.startedOn || null : null, hidden: f.inWait(c, i.maps.trainings.get("t2")) }; };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const W9 = `[{ from: "2026-12-06", to: "2026-12-09", at: "2026-12-06T18:00:00.000Z" }]`, W12 = `[{ from: "2026-12-06", to: "2026-12-12", at: "2026-12-06T18:00:00.000Z" }]`;
  const out = { days: await run(`return { today: f.today(), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`) };
  out.sw6 = await run(`await seed("2026-12-09", ${W9}); $("planSel").click(); await __wait(400); const r = await pick("6-Week Program"); return { r, ...state() };`);
  out.marked = await run(`await seed("2026-12-12", ${W12}); $("planStart").click(); await __wait(400); await pick("Select Date"); await __wait(400);
    const tb = document.querySelector("#dpGrid button.today"), marked = tb ? tb.dataset.day : null; if (tb) tb.click(); await __wait(200); $("dpDone").click(); await __wait(500); await ask(); return { marked, ...state() };`);
  out.sessions = await run(`await seed("2026-12-12", ${W12}); $("planSel").click(); await __wait(400); const r = await pick("10 Sessions"); return { r, ...state() };`);
  return out;
});
