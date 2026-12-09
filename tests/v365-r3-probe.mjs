// v365's check round 3 on the real page in headless Chrome (v365-r3.test.js), the page's clock and zone set: node v365-r3-probe.mjs <zone> <instant UTC> <set>.
// west (Hawaii, Tue Dec 8 10:30 pm there, Wed 0:30 am in Los Angeles): R3-2, Starts > Today (Los Angeles's Wednesday, his tomorrow) on a running plan and on an
// ended one closes no day of hers. paused (Los Angeles, Tue Dec 8 10 am): R3-6, a client he paused by hand whose 4-Week Program starts Friday: his card and
// the Clients list say when it starts, and a Time package picked in the Plan pop-up keeps her Friday. Made-up people only.
import { runScene } from "./chrome-page.js";
const [ZONE, AT, SET] = process.argv.slice(2);
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: ZONE });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("${AT}") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js");
    const P4W = { id: "p4w", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", size: null }, P6W = { id: "p6w", name: "6-Week Program", kind: "monthly", length: 6, unit: "weeks", size: null };
    const tpl = () => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P4W, P6W] });
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const seed = async (pl, o = {}, extra = {}) => { __seed({ ...o, c: { plan: pl, ...extra } }); tpl(); f.render(); await __wait(400); };
    const open = async () => { f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const pick = async (label) => { const row = [...document.querySelectorAll("#whenPop .wopt")].find((b) => txt(b) && txt(b).startsWith(label)); if (!row) return "no row " + label; row.click(); await __wait(450); return "ok"; };
    const ask = async () => { const a = $("askSheet").hidden ? null : txt($("askTitle")); if (a) { $("askYes").click(); await __wait(500); } return a; };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = { days: await run(`return { today: f.today(), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`) };
  if (SET === "west") {
    const today = (pl) => run(`await seed(${pl}, { view: "client" }); await open(); $("planStart").click(); await __wait(400); const r = await pick("Today"); const a = await ask(); const c = i.maps.clients.get("c1");
      return { r, ask: a, startedOn: c.plan.startedOn, waits: c.waits || null };`);
    out.running = await today(`{ ...M.startPlan({ ...P4W }, "2026-12-01") }`);
    out.ended = await today(`{ ...M.startPlan({ ...P4W }, "2026-09-01") }`);
  } else {
    out.paused = await run(`await seed({ ...M.startPlan({ ...P4W }, "2026-12-11") }, { view: "client" }, { paused: true }); const c0 = i.maps.clients.get("c1");
      const r = { card: [txt($("planBig")), txt($("planSmall"))], list: f.packWords(c0), kicker: $("pausedKicker").hidden ? "" : txt($("pausedKicker")) };
      await open(); $("planSel").click(); await __wait(400); r.pick = await pick("6-Week Program"); const c = i.maps.clients.get("c1"); r.startedOn = c.plan.startedOn; return r;`);
  }
  return out;
});
