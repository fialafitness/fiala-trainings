// v364's check round 2 on the real page in headless Chrome (v364-r2.test.js): R2-1 (the Plan menu on a phone on its side), R2-2 (Ends' days on a Pause
// package that has ended show what Done saves) and R2-4 (a package deleted meanwhile, its menu open).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", out = {};
  const lib = `const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), A = [f.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1];
    const day = (n) => { const d = new Date(A + "T12:00:00"); d.setDate(d.getDate() + n); return f.localIso(d); };
    const esc = async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(250); };
    const PK = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }, { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }];
    const tpl = (pk) => i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: pk });
    const plan = async (pl, pk = PK) => { __seed({ view: "client", c: { plan: pl } }); tpl(pk); f.render(); await __wait(150); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400); };
    const pickEnds = async () => { $("planEnd").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700); };`;
  // R2-2: Ends on a Pause package that has ended: the days show what Done saves
  out.r2 = await p.evalJs(`(async () => { ${lib} const ended = { id: "pp", name: "4-Week Program", kind: "monthly", size: 8, startedOn: day(-68), until: day(-41), whenDone: "pause" };
    await plan(ended); await pickEnds(); const to = day(30); let pager = 0; while (!document.querySelector('#dpGrid .dp-track > .cal:not([inert]) button[data-day="' + to + '"]') && pager++ < 6) { $("dpNext").click(); await __wait(350); }
    document.querySelector('#dpGrid button[data-day="' + to + '"]').click(); await __wait(200);
    const start = (document.querySelector("#dpGrid button.rs") || {}).dataset ? document.querySelector("#dpGrid button.rs").dataset.day : null, line = $("dpLine").textContent;
    $("dpDone").click(); await __wait(400); const foot = $("planDatesFoot").textContent, pl = i.maps.clients.get("c1").plan;
    const L = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()), month = { start, line: line.startsWith(foot.replace(/\\.$/, "")), saved: pl.startedOn === L && pl.until === to };   /* (v365's round 8, R8-3: an ended plan starts again on Los Angeles's day since v365's R1-1) */
    await plan(ended); await pickEnds(); const g = day(7); let pg = 0; while (!document.querySelector('#dpGrid .dp-track > .cal:not([inert]) button[data-day="' + g + '"]') && pg++ < 6) { $("dpNext").click(); await __wait(350); }   /* (ended 41 days ago, a week given: under a month's worth, her stretches laid again from her first day) */
    document.querySelector('#dpGrid button[data-day="' + g + '"]').click(); await __wait(200);
    const gs = document.querySelector("#dpGrid button.rs") ? document.querySelector("#dpGrid button.rs").dataset.day : null; $("dpDone").click(); await __wait(400);
    const m = await import("/app/model.js"), laid = m.planDates(i.maps.clients.get("c1").plan, A).start;   /* (the stretch Plan & Access shows once saved) */
    return { today: L, month, grace: { start: gs, laid, same: laid === gs } }; })()`);
  // R2-4: the Plan menu open; his other device deletes a package; a pick of it changes nothing
  out.r4 = await p.evalJs(`(async () => { ${lib} await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" });
    $("planSel").click(); await __wait(450); tpl([PK[0]]); f.render(); await __wait(300); const closed = $("whenBg").hidden; if (!closed) await esc();
    $("planSel").value = "pp"; $("planSel").dispatchEvent(new Event("change")); await __wait(200);
    return { closed, kept: (i.maps.clients.get("c1").plan || {}).id || null }; })()`);
  // R2-1: ten packages, a phone on its side
  await p.send("Emulation.setDeviceMetricsOverride", { width: 874, height: 402, deviceScaleFactor: 2, mobile: true });
  out.r1 = await p.evalJs(`(async () => { ${lib} const more = Array.from({ length: 8 }, (_, k) => ({ id: "x" + k, name: "Package " + (k + 1), kind: "sessions", size: 10 }));
    await plan({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-3), whenDone: "renew" }, [...PK, ...more]);
    $("planSel").click(); await __wait(450); const pop = $("whenPop"), r = pop.getBoundingClientRect(), res = { inside: r.bottom <= innerHeight + 0.5, scrolls: pop.scrollHeight > pop.clientHeight + 4 }; await esc(); return res; })()`);
  return out;
});
