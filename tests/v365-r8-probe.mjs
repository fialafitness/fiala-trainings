// v365's check round 8 on the real page in headless Chrome (v365-r8.test.js): node v365-r8-probe.mjs <zone> <instant UTC> <set> [her start]. fold (Tokyo, Wed
// noon there, Tue 7 pm in Los Angeles): R8-1 (a), Ends > Select Date on a running Pause package of two stretches (Nov 11 - Dec 8, Dec 9 - Jan 5) keeps her
// start, so her app stays open and her Tuesday stays hers. pick: R8-2, Starts > Select Date > Done with nothing changed asks nothing and changes nothing.
// marked: R8-2, the day the picker marks today: its colours and its line from the day Done saves. Made-up people only.
import { runScene } from "./chrome-page.js";
const [ZONE, AT, SET, START] = process.argv.slice(2);
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: ZONE });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("${AT}") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const P4 = { id: "p4", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", whenDone: "pause", size: null };
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const pick = async (label) => { const row = [...document.querySelectorAll("#whenPop .wopt")].find((b) => txt(b) && txt(b).startsWith(label)); if (!row) return "no row " + label; row.click(); await __wait(450); return "ok"; };
    const seed = async (plan) => { __seed({ view: "client", c: { plan }, t: { title: "Wed upper", date: "2026-12-09" } }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P4] });
      i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(i.maps.trainings.get("t1"))), id: "t2", title: "Tue legs", date: "2026-12-08", createdAt: "2026-12-01T18:00:00.000Z" }); f.render(); await __wait(400);
      f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = { days: await run(`return { today: f.today(), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`) };
  if (SET === "fold") out.fold = await run(`await seed({ ...P4, startedOn: "2026-11-11", until: "2027-01-05" }); $("planEnd").click(); await __wait(400); await pick("Select Date"); await __wait(400);
    const b = document.querySelector('#dpGrid button[data-day="2026-12-15"]'); if (!b) return { err: "no Dec 15" }; b.click(); await __wait(250); $("dpDone").click(); await __wait(600);
    const c = i.maps.clients.get("c1"); return { startedOn: c.plan.startedOn, until: c.plan.until, waits: (c.waits || []).length, tueHidden: f.inWait(c, i.maps.trainings.get("t2")) };`);
  if (SET === "pick") out.pick = await run(`await seed(M.startPlan({ ...P4 }, "${START}")); $("planStart").click(); await __wait(400); await pick("Select Date"); await __wait(400); $("dpDone").click(); await __wait(600);
    const ask = $("askSheet").hidden ? null : txt($("askTitle")); return { ask, startedOn: i.maps.clients.get("c1").plan.startedOn };`);
  if (SET === "marked") out.marked = await run(`await seed(M.startPlan({ ...P4 }, "${START}")); $("planStart").click(); await __wait(400); await pick("Select Date"); await __wait(600);
    const tb = document.querySelector("#dpGrid button.today"); tb.click(); await __wait(300); const rs = document.querySelector("#dpGrid button.rs"), line = txt($("dpLine"));
    $("dpDone").click(); await __wait(600); if (!$("askSheet").hidden) { $("askYes").click(); await __wait(600); } const c = i.maps.clients.get("c1");
    return { from: rs ? rs.dataset.day : null, line, startedOn: c.plan.startedOn, until: c.plan.until, endWords: new Date(c.plan.until + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) };`);
  return out;
});
