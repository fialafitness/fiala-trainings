// Run by v374-r18.test.js: v374's check round 18 in the real page (headless Chrome, 320 points, the largest Text Size), made-up people. R-6: a
// long email under its words wraps whole, never cut: her own Sign-in email on her Personal Details, and a parent's Email on a child's.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, Y = new Date().getFullYear();
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message)));
  $("typeProbe").style.fontSize = (24 * 17 / 16) + "px"; window.dispatchEvent(new Event("resize")); await __wait(300);
  const whole = (el) => !!el && el.getClientRects().length > 0 && el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= document.documentElement.clientWidth + 0.5;
  __seed({ view: "clients" }); maps.trainings.delete("t1");
  maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane.alexandra.smith@example.com", phone: "3105550100", unit: "lb" });
  maps.clients.set("k1", { id: "k1", name: "Mia Smith", first: "Mia", last: "Smith", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", unit: "lb", parent: { id: "c2" }, choices: { log: [{ kind: "child", answer: "made", at: "2026-06-01T10:00:00.000Z", rows: [] }] } });
  fns.render(); await __wait(150); fns.go({ name: "client", id: "k1" }); await __wait(400); for (const s of document.querySelectorAll(".pa-ask, .hq-ask")) s.remove();
  $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
  o.parentEmail = { whole: whole($("cPEmailVal")), text: $("cPEmailVal").textContent };
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(200);
  __seed({ client: true, view: "client", c: { name: "Ava Martinez", first: "Ava", last: "Martinez", email: "ava.martinez.smith@example.com", phone: "3105550111", birthday: (Y - 15) + "-01-02", dobAt: "2026-11-30T10:00:00.000Z" } }); fns.resetAsked(); await __wait(200);
  for (const s of document.querySelectorAll(".pa-ask, .hq-ask")) s.remove(); fns.showSettings(); await __wait(400); $("mePersonal").click(); await __wait(400);
  o.mine = { whole: whole($("mePdEmail")), text: $("mePdEmail").textContent };
  o.errs = errs; return o; })()`), { width: 320, height: 568 });
