// v364's check round 13 on the real page in headless Chrome (v364-r13.test.js): R13-1, the Ends days' line says what the grey line says after Done.
// A package counted in months that pauses, begun on a 29th-31st, paid ahead, today in a later stretch begun on a shorter month's last day; Ends a
// month or so into it (under half a length): Done lays her stretch anew from its first day (round 5's R5-3), and the line now reads that plan.
// The case is found from today (one exists for every day of 2026-2030), so the test never goes stale.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1";
  return p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id), M = await import("/app/model.js"), U = await import("/app/util.js");
    const A = [f.today(), U.laToday()].sort()[1];
    const back = (k, dd) => { const d = new Date(A.slice(0, 7) + "-01T12:00:00"); d.setMonth(d.getMonth() - k); if (dd > new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) return null; d.setDate(dd); return f.localIso(d); };
    let c = null;
    for (let L = 2; L <= 12 && !c; L++) for (let k = 2 * L + 1; k <= 2 * L + 13 && !c; k++) for (const dd of [31, 30, 29]) { if (c) break;
      const s = back(k, dd); if (!s) continue; const R = { id: "pq", name: "Quarter", kind: "monthly", size: 24, inPerson: true, length: L, unit: "months" }, rn = { ...R, whenDone: "renew", startedOn: s };
      const d = M.planDates(rn, A); if (!d || !d.start || d.start <= s) continue; const P = { ...R, startedOn: s, until: M.planDates(rn, U.daysLater(d.end, 1)).end };
      for (let off = 28; off <= 44; off++) { const E = U.daysLater(d.start, off), n = M.endPlan(P, A, E), w = M.planDates(n, [A, E].sort()[0]);
        if (w && w.start === d.start && n.startedOn !== s && M.lengthWords(P, w.start, E, w.natural) !== M.lengthWords(n, w.start, E, w.natural)) { c = { R, P, E, was: M.lengthWords(P, w.start, E, w.natural), saved: M.lengthWords(n, w.start, E, w.natural) }; break; } } }
    if (!c) return { error: "no case for " + A };
    __seed({ view: "client", c: { plan: c.P } }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [c.R] }); f.render(); await __wait(150); f.showClientCard(); await __wait(100); f.showSub("plan", "card"); await __wait(400);
    $("planEnd").click(); await __wait(450); [...document.querySelectorAll("#whenPop .wopt")].pop().click(); await __wait(700);
    const b = document.querySelector('#dpGrid button[data-day="' + c.E + '"]'); if (!b || $("datePick").hidden) return { error: "no day " + c.E };
    b.click(); await __wait(250); const line = $("dpLine").textContent.split(" \\u00b7 ")[0]; $("dpDone").click(); await __wait(600);
    const foot = $("planDatesFoot").hidden ? "" : $("planDatesFoot").textContent.split(".")[0];
    return { line, foot, saved: c.saved, was: c.was, startedOn: i.maps.clients.get("c1").plan.startedOn }; })()`);
});
