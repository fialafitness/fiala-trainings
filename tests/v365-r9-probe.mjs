// v365's check round 9 on the real page in headless Chrome (v365-r9.test.js): node v365-r9-probe.mjs <zone> <instant UTC> <set> [her start]. pick: her start
// is the day the Starts picker marks today while Los Angeles's day is another: the picker opens coloured from her own start, its line ending where Plan &
// Access's Ends says, and Done keeps it (R9-1). renew: the package builder's Renew -> Pause on a renewing client whose next stretch began on his day
// (Tokyo, before Los Angeles's midnight): her card keeps the stretch his screen showed (R9-2). Made-up people only.
import { runScene } from "./chrome-page.js";
const [ZONE, AT, SET, START] = process.argv.slice(2);
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: ZONE });
  await p.evalJs(`(() => { const Real = Date, off = Real.parse("${AT}") - Real.now(); class F extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } window.Date = F; return 1; })()`);
  const T = "00000000-0000-4000-8000-0000000000f1";
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js"), ev = { detail: 0, preventDefault() {}, stopPropagation() {} };
    const txt = (e) => (e ? e.textContent.replace(/\\s+/g, " ").trim() : null);
    const pick = async (label) => { const row = [...document.querySelectorAll("#whenPop .wopt")].find((b) => txt(b) && txt(b).startsWith(label)); if (!row) return "no row " + label; row.click(); await __wait(450); return "ok"; };
    const access = async () => { f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); return { starts: txt($("planStartV")), ends: txt($("planEndV")) }; };`;
  const run = (b) => p.evalJs(`(async () => { ${lib} ${b} })()`);
  const out = { days: await run(`return { today: f.today(), la: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()) };`) };
  if (SET === "pick") out.pick = await run(`const P4 = { id: "p4", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", whenDone: "pause", size: null };
    __seed({ view: "client", c: { plan: M.startPlan({ ...P4 }, "${START}") }, t: { title: "Wed upper", date: "2026-12-09" } }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [P4] });
    f.render(); await __wait(400); const rows = await access(); $("planStart").click(); await __wait(400); await pick("Select Date"); await __wait(600);
    const rs = document.querySelector("#dpGrid button.rs"), re = document.querySelector("#dpGrid button.re"), tb = document.querySelector("#dpGrid button.today");
    const opened = { marked: tb ? tb.dataset.day : null, from: rs ? rs.dataset.day : null, to: re ? re.dataset.day : null, line: txt($("dpLine")) };
    $("dpDone").click(); await __wait(600); const ask = $("askSheet").hidden ? null : txt($("askTitle")); const c = i.maps.clients.get("c1");
    return { rows, opened, ask, startedOn: c.plan.startedOn, until: c.plan.until };`);
  if (SET === "renew") out.renew = await run(`const R4 = { id: "r", name: "Monthly Renew", kind: "monthly", length: 4, unit: "weeks", whenDone: "renew", size: null };
    __seed({ view: "client", c: { plan: { ...R4, startedOn: "${START}" } }, t: { title: "Wed upper", date: "2026-12-09" } }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [R4] });
    f.render(); await __wait(400); const card = () => txt($("planBig")) + " | " + txt($("planSmall")); const before = card();
    f.showPackages(); await __wait(150); f.openPk("r", ev); await __wait(450); $("pkDone").value = "pause"; $("pkDone").dispatchEvent(new Event("change")); await __wait(200); $("pkOk").click(); await __wait(500);
    f.leaveSettings(); await __wait(300); i.set({ view: { name: "client", id: "c1" } }); f.render(); await __wait(300); const after = card(); const pl = i.maps.clients.get("c1").plan;
    return { before, after, startedOn: pl.startedOn, until: pl.until || null, ...(pl.whenDone && pl.whenDone !== "pause" ? { whenDone: pl.whenDone } : {}) };`);
  return out;
});
