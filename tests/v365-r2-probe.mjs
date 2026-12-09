// v365's check round 2 on the real page in headless Chrome (v365-r2.test.js), the page's clock and zone set: node v365-r2-probe.mjs <zone> <instant UTC> <set>.
// east (Tokyo, Wed Dec 9 noon there, Tue 7 pm in Los Angeles): R2-1, Starts > Select Date > the day the picker marks today starts on Los Angeles's day, on a
// running plan and an ended one; R2-2, a start on Los Angeles's day reads Today on Plan & Access's Starts row. west (Hawaii, Tue Dec 8 10:30 pm there, Wed
// 0:30 am in Los Angeles): R2-3, Starts > Today asks "Start over on Wed, Dec 9?" (his tomorrow), as before round 1. la (Tue Dec 8 10 am): R2-5, a package
// picked in the Plan pop-up for a client whose Time package starts Friday keeps her Friday (a Time package); a Sessions package starts today. Made-up people.
import { runScene } from "./chrome-page.js";
const [ZONE, AT, SET] = process.argv.slice(2);
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: ZONE });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("${AT}") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const P4W = { id: "p4w", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", size: null }, P6W = { id: "p6w", name: "6-Week Program", kind: "monthly", length: 6, unit: "weeks", size: null };
    const tpl = () => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P4W, P6W, { id: "s10", name: "10 Sessions", kind: "sessions", size: 10 }] });
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const seed = async (pl, o = {}) => { __seed({ ...o, c: { plan: pl } }); tpl(); f.render(); await __wait(400); };
    const open = async () => { f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const pick = async (label) => { const row = [...document.querySelectorAll("#whenPop .wopt")].find((b) => txt(b) && txt(b).startsWith(label)); if (!row) return "no row " + label; row.click(); await __wait(450); return "ok"; };
    const ask = async () => { const a = $("askSheet").hidden ? null : { title: txt($("askTitle")), text: txt($("askText")) }; if (a) { $("askYes").click(); await __wait(500); } return a; };
    const pa = () => ({ starts: $("planStartRow").hidden ? null : txt($("planStartV")), foot: $("planDatesFoot").hidden ? "" : txt($("planDatesFoot")) });
    const pickToday = async (pl) => { await seed(pl, { view: "client" }); await open(); $("planStart").click(); await __wait(400); const r = await pick("Select Date"); await __wait(400);
      const tb = document.querySelector("#dpGrid button.today"), marked = tb ? tb.dataset.day : null; if (tb) tb.click(); await __wait(200); $("dpDone").click(); await __wait(500);
      const a = await ask(); return { r, marked, ask: a, startedOn: i.maps.clients.get("c1").plan.startedOn, pa: pa() }; };
    const sw = async (pl, label) => { await seed(pl, { view: "client" }); await open(); $("planSel").click(); await __wait(400); const r = await pick(label); const c = i.maps.clients.get("c1"); return { r, startedOn: c.plan.startedOn, pa: pa() }; };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = { days: await run(`return { today: f.today(), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`) };
  if (SET === "east") {
    out.pickRunning = await run(`return await pickToday({ ...M.startPlan({ ...P4W }, "2026-12-01") });`);
    out.pickEnded = await run(`return await pickToday({ ...M.startPlan({ ...P4W }, "2026-10-01") });`);
    out.sw = await run(`return await sw({ id: "s10", name: "10 Sessions", kind: "sessions", size: 10, startedOn: "2026-11-01" }, "4-Week Program");`);
  } else if (SET === "west") {
    out.today = await run(`await seed({ ...M.startPlan({ ...P4W }, "2026-12-01") }, { view: "client" }); await open(); $("planStart").click(); await __wait(400); const r = await pick("Today");
      const a = await ask(); return { r, ask: a, startedOn: i.maps.clients.get("c1").plan.startedOn };`);
  } else {
    out.toTime = await run(`return await sw({ ...M.startPlan({ ...P4W }, "2026-12-11") }, "6-Week Program");`);
    out.toSessions = await run(`return await sw({ ...M.startPlan({ ...P4W }, "2026-12-11") }, "10 Sessions");`);
  }
  return out;
});
