// Run by v374-r17.test.js: v374's check round 17 in the real page (headless Chrome, 320 points, the largest Text Size), made-up people. Q-2: the
// line under a child's name wraps within the screen; Q-3: the parent's name and phone on her Personal Details, and her own sign-in email on hers,
// go under their words when there is no room, never squeezed to nothing; Q-1: a shut teen whose client parent was deleted has no parent row.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, Y = new Date().getFullYear();
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message)));
  $("typeProbe").style.fontSize = (24 * 17 / 16) + "px"; window.dispatchEvent(new Event("resize")); await __wait(300);
  const fits = (el) => !!el && el.getClientRects().length > 0 && el.getBoundingClientRect().width >= 24 && el.scrollWidth <= el.clientWidth + 1;
  __seed({ view: "clients" }); maps.trainings.delete("t1");
  maps.clients.set("c2", { id: "c2", name: "Elizabeth Johnson", first: "Elizabeth", last: "Johnson", email: "liz@example.com", phone: "3105550100", unit: "lb" });
  maps.clients.set("k1", { id: "k1", name: "Mia Smith", first: "Mia", last: "Smith", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", unit: "lb", parent: { id: "c2" }, choices: { log: [{ kind: "child", answer: "made", at: "2026-06-01T10:00:00.000Z" }] } });
  fns.render(); await __wait(150); fns.go({ name: "client", id: "k1" }); await __wait(400); for (const s of document.querySelectorAll(".pa-ask, .hq-ask")) s.remove(); window.scrollTo(0, 0);
  { const gs = [...$("cSub").querySelectorAll(".g")]; o.sub = { parts: gs.length, right: Math.max(...gs.map((g) => Math.max(...[...g.getClientRects()].map((r) => r.right)))), width: document.documentElement.clientWidth, aria: $("cSub").getAttribute("aria-label") }; }
  $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
  o.pd = { parent: fits($("cParentVal")), parentText: $("cParentVal").textContent, phone: fits($("cPPhoneVal")), email: fits($("cPEmailVal")) };
  /* Q-1: a shut teen (declined), her client parent deleted */
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(200);
  __seed({ view: "clients" }); maps.trainings.delete("t1");
  maps.clients.set("c3", { id: "c3", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "3105550100", unit: "lb" });
  maps.clients.set("k3", { id: "k3", name: "Ava Smith", first: "Ava", last: "Smith", birthday: (Y - 14) + "-01-02", dobAt: "2026-11-30T10:00:00.000Z", unit: "lb", parent: { id: "c3" }, choices: { child: { state: "declined", at: (Y - 2) + "-07-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, log: [] } });
  fns.render(); await __wait(150); fns.deleteClient("c3"); await __wait(300);
  fns.go({ name: "client", id: "k3" }); await __wait(400); for (const s of document.querySelectorAll(".pa-ask, .hq-ask")) s.remove();
  $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
  o.shutGone = { parentList: !$("cParentList").hidden && $("cParentList").getClientRects().length > 0 };
  /* Q-3: her own Personal Details (her app) */
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(200);
  __seed({ client: true, view: "client", c: { name: "Ava Smith", first: "Ava", last: "Smith", email: "ava@example.com", phone: "3105550111", birthday: (Y - 15) + "-01-02", dobAt: "2026-11-30T10:00:00.000Z" } }); fns.resetAsked(); await __wait(200);
  for (const s of document.querySelectorAll(".pa-ask, .hq-ask")) s.remove(); fns.showSettings(); await __wait(400); $("mePersonal").click(); await __wait(400);
  o.mine = { email: fits($("mePdEmail")), emailText: $("mePdEmail").textContent };
  o.errs = errs; return o; })()`), { width: 320, height: 568 });
