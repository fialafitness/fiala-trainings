// Run by v374-r5.test.js: v374's check round 5 in the real page (headless Chrome), made-up people. E-6: an adult made a child by a wrong date, put
// right, has a Phone row of her own (no sign-in needed), and once a phone is typed there, the Messages circle texts her.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0;
  maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+1 555 0100", unit: "lb" });
  __seed({ view: "client", c: { name: "Dana Example", first: "Dana", last: "Example", email: undefined, phone: undefined, birthday: "1991-04-02", dobAt: "2026-12-01T10:00:00.000Z", parent: { id: "c2" }, choices: { log: [] } } });
  maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+1 555 0100", unit: "lb" }); fns.render(); await __wait(300);
  o.before = { msg: vis($("barMsg")) };
  $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
  o.phoneRow = vis($("cPhone")); o.emailRow = vis($("cEmail"));
  if (vis($("cPhone"))) { $("cPhone").focus(); $("cPhone").value = "(310) 555-0188"; $("cPhone").dispatchEvent(new Event("input", { bubbles: true })); $("cPhone").dispatchEvent(new Event("change", { bubbles: true })); $("cPhone").blur(); await __wait(300); }
  o.saved = maps.clients.get("c1").phone || null;
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(300);
  { const t = fns.msgTarget("client", "c1"); o.after = { msg: vis($("barMsg")), to: t ? String(t.href || t.url || t.tel || JSON.stringify(t)) : null }; }
  o.errs = errs; return o; })()`), { width: 402, height: 874 });
