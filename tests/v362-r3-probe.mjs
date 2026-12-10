// v362's check round 3 on the real page in headless Chrome (v362-r3.test.js): the swipe copy's round + (R3-3 b), Change Count saved after its stretch
// ended (R3-3 d), her Virtual pill on a 320-point phone (R3-7).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1", tap = "{ detail: 0, preventDefault() {}, stopPropagation() {} }", out = {};
  const days = `const B = [window.__i.fns.today(), new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date())].sort()[1], day = (n) => { const d = new Date(B + "T12:00:00"); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); };`;
  out.solo = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ view: "client" }); i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [] });
    f.showPackages(); await __wait(100); f.showRemind(); await __wait(100); const b = f.barCopy(f.backKey()), plus = b && b.querySelector("#tAdd"); f.leaveSettings(); return !!plus && plus.classList.contains("solo"); })()`);
  out.save = await p.evalJs(`(async () => { ${days} const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id);
    __seed({ view: "client", c: { plan: { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-27), whenDone: "renew" } } }); await __wait(200);
    f.countOpen("c1", ${tap}); await __wait(80); $("planPlus").click();
    const Real = Date, off = 864e5; class Shift extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } }
    window.Date = Shift; try { $("planSave").click(); } finally { window.Date = Real; } await __wait(80);
    return { adjust: parseInt(i.maps.clients.get("c1").plan.adjust, 10) || 0 }; })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
  out.r7 = await p.evalJs(`(async () => { const i = window.__i, $ = (id) => document.getElementById(id);
    __seed({ client: true, view: "training", c: { plan: { id: "pv", name: "Virtual 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 4, sessionType: "virtual" } }, t: { inPerson: true } }); await __wait(300);
    const line = $("bxMini").getBoundingClientRect(), row = $("bxRow").getBoundingClientRect(), words = $("bxText").getBoundingClientRect();   /* (v366: her row in the top bar: the words, then her line) */
    return { fits: !$("bx").hidden && words.right <= line.left + 0.5 && line.right <= row.right + 0.5 && row.right <= document.documentElement.clientWidth }; })()`);
  return out;
});
