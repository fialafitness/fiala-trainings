// v362's check round 2 on the real page in headless Chrome (v362-r2.test.js): R2-3 (Change Count's − + show the count Save keeps) and R2-8 (a long
// title in the sheet's bar stops short of its buttons).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", tap = "{ detail: 0, preventDefault() {}, stopPropagation() {} }", out = {};
  const days = `const B = [window.__i.fns.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1], day = (n) => { const d = new Date(B + "T12:00:00"); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); }, at = (n) => { const d = new Date(B + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };`;
  out.r3 = await p.evalJs(`(async () => { ${days} const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    __seed({ view: "client", c: { plan: { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-40), whenDone: "renew", carry: true, adjust: 2, adjustFor: day(-40) } } });
    i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", carry: true }] });
    i.maps.trainings.clear(); const mk = (id, n) => ({ id, clientId: "c1", title: "Legs", date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
    [-30, -29, -28, -27, -26, -25].forEach((n, k) => i.maps.trainings.set("a" + k, mk("a" + k, n))); [-10, -8, -6, -4, -2].forEach((n, k) => i.maps.trainings.set("b" + k, mk("b" + k, n)));
    f.render(); await __wait(200); f.countOpen("c1", ${tap}); await __wait(100); const open = $("planBig").textContent;
    $("planPlus").click(); await __wait(80); const plus = $("planBig").textContent; $("planSave").click(); await __wait(120);
    return { open, plus, saved: $("planBig").textContent }; })()`);
  out.r8 = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    __seed({ view: "client" }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "x", name: "Concierge Membership Platinum Plus 12", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }] });
    f.showPackages(); await __wait(100); f.openPk("x", ${tap}); await __wait(450); $("pkBody").scrollTop = 200; await __wait(150);
    const h = $("pkTitle").getBoundingClientRect(), x = $("pkX").getBoundingClientRect(), ok = $("pkOk").getBoundingClientRect(); f.closePk();
    return { left: h.left - x.right >= 7.5, right: ok.left - h.right >= 7.5 }; })()`);
  return out;
});
