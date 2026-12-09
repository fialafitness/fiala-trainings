// v365's check round 1 on the real page in headless Chrome (v365-r1.test.js), the page's clock set to Wed Dec 9 2026, 12:00 in Tokyo (Tue Dec 8, 19:00 in Los
// Angeles): R1-1, his device east of Los Angeles past its midnight: a Time package picked on Plan & Access, Starts > Today on an ended plan and Start over
// Today on a running one start on Los Angeles's day (they started on his, LA's tomorrow, which closed her app until then); R1-3, her phone there on her
// start day, before Los Angeles's: "today", her workouts later today; R1-4, a Skip sheet open on her workout when a later Starts comes by sync: it closes with
// the page. Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: "Asia/Tokyo" });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("2026-12-09T03:00:00Z") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const P4W = { id: "p4w", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", size: null };
    const tpl = () => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P4W, { id: "s10", name: "10 Sessions", kind: "sessions", size: 10 }] });
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const seed = async (pl, o = {}) => { __seed({ ...o, c: { plan: pl } }); tpl(); f.render(); await __wait(400); };
    const open = async () => { f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const pick = async (label) => { const row = [...document.querySelectorAll("#whenPop .wopt")].find((b) => txt(b) && txt(b).startsWith(label)); if (!row) return "no row " + label; row.click(); await __wait(450); return "ok"; };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = {};
  out.days = await run(`return { today: f.today(), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`);
  // R1-1 (a): the Plan pop-up picks a Time package for a client on 10 Sessions
  out.sw = await run(`await seed({ id: "s10", name: "10 Sessions", kind: "sessions", size: 10, startedOn: "2026-11-01" }, { view: "client" }); await open();
    $("planSel").click(); await __wait(400); const r = await pick("4-Week Program"); const c = i.maps.clients.get("c1");
    return { r, startedOn: c.plan.startedOn, foot: $("planDatesFoot").hidden ? "" : txt($("planDatesFoot")) };`);
  // R1-1 (b): Starts > Today on a 4-week plan that ended in October (nothing asked)
  out.today = await run(`await seed({ ...M.startPlan({ ...P4W }, "2026-10-01") }, { view: "client" }); await open();
    $("planStart").click(); await __wait(400); const r = await pick("Today"); const c = i.maps.clients.get("c1");
    return { r, startedOn: c.plan.startedOn, ask: $("askSheet").hidden ? null : txt($("askTitle")), foot: $("planDatesFoot").hidden ? "" : txt($("planDatesFoot")) };`);
  // R1-1 (c): Start over Today on a 4-week plan running since Dec 1 (asked first)
  out.over = await run(`await seed({ ...M.startPlan({ ...P4W }, "2026-12-01") }, { view: "client" }); await open();
    $("planStart").click(); await __wait(400); const r = await pick("Today");
    const ask = $("askSheet").hidden ? null : { title: txt($("askTitle")), text: txt($("askText")) }; if (ask) { $("askYes").click(); await __wait(500); }
    return { r, ask, startedOn: i.maps.clients.get("c1").plan.startedOn };`);
  // R1-3: her phone in Tokyo, her package starting on her day (Wed Dec 9), Los Angeles's still Tuesday
  out.her = await run(`await seed({ ...M.startPlan({ ...P4W }, "2026-12-09") }, { client: true, view: "client" }); await __wait(200);
    return { paused: document.body.classList.contains("paused"), title: txt($("pausedCard").firstElementChild), text: txt($("pausedText")), card: txt($("planBig")) };`);
  // R1-4: her workout open with its Skip sheet up; his later Starts comes by sync (her plan from three days on): the sheet closes with the page
  out.sheet = await run(`await seed({ ...M.startPlan({ ...P4W }, "2026-12-01") }, { client: true, view: "client" });
    i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); f.render(); await __wait(400);
    f.openSkip("t1"); await __wait(500); const up = !$("skipSheet").hidden;
    i.maps.clients.get("c1").plan = M.startPlan({ ...P4W }, "2026-12-12"); f.render(); await __wait(500);
    return { up, view: JSON.stringify(i.get().view), paused: document.body.classList.contains("paused"), skip: !$("skipSheet").hidden };`);
  return out;
});
