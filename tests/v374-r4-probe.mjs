// Run by v374-r4.test.js: v374's check round 4 in the real page (headless Chrome), made-up people. D-1: New Client for a child (Email and Phone
// hidden) draws no line over Date of birth; D-8: a 13-year-old with no phone of her own: the Messages circle texts her parent, as it did the day
// before; D-4: an adult made a child by a wrong date, put right: no parent box, and the words to give her the app name no parent.
import { runScene } from "./chrome-page.js";
/* The page on the coach's Mac's clock (Los Angeles), as look-v315-probe.mjs: D-8's "13 today" is 12 by Los Angeles's day on a computer whose day
   is ahead of it (Kiritimati most of the day), and the app counts the stricter day (DAYS(): never less strict than the server); the suite failed
   there on 17 Dec 2026. */
await runScene(async (p) => { await p.send("Emulation.setTimezoneOverride", { timezoneId: "America/Los_Angeles" }); return p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0, Y = new Date().getFullYear();
  const jane = () => maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+1 555 0100", unit: "lb" });
  /* D-1 */
  __seed({ view: "clients" }); jane(); fns.render(); await __wait(200); fns.ncOpen(); await __wait(500);
  $("ncDobRow").querySelector("button").click(); await __wait(250); { const col = $("ncDobRow").parentElement.querySelectorAll(".hd-wheel-li .hd-col")[2]; for (let k = 0; k < 20; k++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(25); } } await __wait(500);
  $("ncDobRow").querySelector("button").click(); await __wait(300);
  o.d1 = { kid: !$("ncParentList").hidden, email: vis($("ncEmail")), phone: vis($("ncPhone")), dobLine: getComputedStyle($("ncDobRow")).borderTopWidth }; fns.ncClose(); await __wait(300);
  /* D-8: Mia, an agreed child, 13 today: no phone of her own */
  __seed({ view: "client", c: { name: "Mia Smith", first: "Mia", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 13) + "-" + String(new Date().getMonth() + 1).padStart(2, "0") + "-" + String(new Date().getDate()).padStart(2, "0"), dobAt: "2026-12-01T10:00:00.000Z", parent: { id: "c2" }, choices: { child: { state: "agreed", at: "2026-11-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } } } }); jane(); fns.render(); await __wait(300);
  { const t = fns.msgTarget("client", "c1"); o.d8 = { childOf: fns.childOf(maps.clients.get("c1")), msg: vis($("barMsg")), to: t ? String(t.href || t.url || t.tel || JSON.stringify(t)) : null }; }
  /* D-4: an adult, made a child by a wrong date, the date put right */
  __seed({ view: "client", c: { name: "Dana Example", first: "Dana", last: "Example", email: undefined, phone: undefined, birthday: "1991-04-02", dobAt: "2026-12-01T10:00:00.000Z", parent: { id: "c2" }, choices: { log: [] } } }); jane(); fns.render(); await __wait(300);
  $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
  o.d4 = { parentBox: vis($("cParentList")), foot: vis($("cTeenFoot")) ? T($("cTeenFoot")) : null, email: vis($("cEmail")) };
  o.errs = errs; return o; })()`); }, { width: 402, height: 874 });
