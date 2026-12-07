// v362's check round 1 on the real page in headless Chrome (v362-r1.test.js): R1-7 (Change Count keeps the stretch before's correction), R1-10 (a long
// package name on one line in the sheet's bar), R1-11 (Carry over only beside Renew), R1-12 (the open Notifications list redraws a reminder's words) and
// R1-14 (the Packages page's + round, inside the screen).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", tap = "{ detail: 0, preventDefault() {}, stopPropagation() {} }", out = {};
  const days = `const B = [window.__i.fns.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1], day = (n) => { const d = new Date(B + "T12:00:00"); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); }, at = (n) => { const d = new Date(B + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };`;
  out.r7 = await p.evalJs(`(async () => { ${days} const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    __seed({ view: "client", c: { plan: { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-30), whenDone: "renew", carry: true, adjust: 2, adjustFor: day(-30) } } });
    i.maps.trainings.clear(); const mk = (id, n) => ({ id, clientId: "c1", title: "Legs", date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [] });
    for (const [id, n] of [["a", -3], ["b", -3], ["c", -4], ["d", -4], ["e", -5], ["g", -5], ["h", -1]]) i.maps.trainings.set(id, mk(id, n));
    f.render(); await __wait(200); const before = $("planBig").textContent;
    f.countOpen("c1", ${tap}); await __wait(80); $("planPlus").click(); await __wait(50); $("planSave").click(); await __wait(150);
    const pl = i.maps.clients.get("c1").plan; return { before, after: $("planBig").textContent, prev: [pl.adjustPrev, pl.adjustPrevFor === day(-30)] }; })()`);
  out.r10 = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    __seed({ view: "client" }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "x", name: "Concierge Membership Platinum Plus 12", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }] });
    f.showPackages(); await __wait(100); f.openPk("x", ${tap}); await __wait(450); $("pkBody").scrollTop = 200; await __wait(150);
    const h = $("pkTitle"), lh = parseFloat(getComputedStyle(h).lineHeight) || 22, x = $("pkX").getBoundingClientRect(), ok = $("pkOk").getBoundingClientRect();
    const r = { lines: Math.round(h.getBoundingClientRect().height / lh), level: Math.abs(x.top - ok.top) < 1 }; f.closePk(); return r; })()`);
  out.r11 = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    i.maps.clients.get("${T}").packages = []; f.showPackages(); await __wait(100); $("tAdd").click(); await __wait(450);
    document.querySelector('#pkStep1 .pk-type[data-kind="monthly"]').click(); await __wait(60); $("pkInc").click(); await __wait(60);
    const has = () => $("pkForm").contains($("pkCarryRow")); const pause = has();
    $("pkDone").value = "renew"; $("pkDone").dispatchEvent(new Event("change")); await __wait(60); const renew = has(); f.closePk(); return { pause, renew }; })()`);
  out.r12 = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id); f.leaveSettings();
    __seed({ view: "clients", c: { plan: { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 8 } } }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }] });
    f.render(); await __wait(200); f.openInbox(${tap}); await __wait(450); const words = () => { const m = document.querySelector("#inboxList .ib-msg"); return m ? m.textContent : ""; }; const a = words();
    const c = i.maps.clients.get("c1"); c.plan = { ...c.plan, adjust: 9 }; f.render(); await __wait(150); const b = words(); f.closeInbox(); return [a, b]; })()`);
  out.r14 = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    f.showPackages(); await __wait(150); const b = $("tAdd"), r = b.getBoundingClientRect(), cs = getComputedStyle(b), af = getComputedStyle(b, "::after");
    return { width: Math.round(r.width), radius: cs.borderTopRightRadius, glass: Math.round(parseFloat(af.width)), inScreen: r.right <= document.documentElement.clientWidth }; })()`);
  return out;
});
