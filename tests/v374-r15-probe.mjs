// Run by v374-r15.test.js: v374's check round 15 in the real page (headless Chrome), made-up people. O-1: New Client's date wheel stays under
// the finger as the date crosses 13 (Email and Phone, above it, stay as they were while it is open, and follow when it closes). O-2: Back from
// the parent's page opened from a child's Personal Details keeps its way back to her through a visit to one of the parent's workouts, and the
// Back button says where it goes.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const Y = new Date().getFullYear(), out = {};
{ const p = await openPage({ width: 402, height: 874 });
  try {
    await p.evalJs(PAGE_HELPERS);
    out.wheel = await p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
      __seed({ view: "clients" }); fns.render(); await __wait(150); fns.ncOpen(); await __wait(500);
      const ty = (el, t) => { el.value = t; el.dispatchEvent(new Event("input", { bubbles: true })); }; ty($("ncFirst"), "Mia"); ty($("ncLast"), "Smith");
      $("ncDobRow").querySelector("button").click(); await __wait(400);
      const col = () => $("ncDobRow").parentElement.querySelectorAll(".hd-wheel-li .hd-col")[2], band = () => { const c = col(); return c ? Math.round(c.getBoundingClientRect().top) : null; };
      const st = () => ({ year: T($("ncDobRow").querySelector(".hd-val")), wheelTop: band(), email: !$("ncEmail").closest("li").hidden, phone: !$("ncPhone").closest("li").hidden, parent: !$("ncParentList").hidden });
      const key = async (k, n) => { for (let j = 0; j < n; j++) { col().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); await __wait(30); } await __wait(500); };
      const o = {}; await key("ArrowDown", 16); o.age14 = st(); await key("ArrowDown", 2); o.age12 = st(); await key("ArrowUp", 3); o.age15 = st(); await key("ArrowDown", 3); o.age12b = st();
      $("ncDobRow").querySelector("button").click(); await __wait(400);
      o.closed = { email: !$("ncEmail").closest("li").hidden, phone: !$("ncPhone").closest("li").hidden, parent: !$("ncParentList").hidden, hint: $("ncLast").getAttribute("enterkeyhint") };
      return o; })()`);
  } catch (e) { out.wheelError = String(e.message || e).slice(0, 500); } finally { p.close(); } }
{ const p = await openPage({ width: 402, height: 874 });
  try {
    await p.evalJs(PAGE_HELPERS);
    out.back = await p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id);
      const where = () => { const v = i.get().view, sp = fns.settingsPage(); return v.name + "/" + (v.id || "") + (v.from ? "(from " + v.from + ")" : "") + (sp && sp.open ? " +" + sp.open : ""); };
      __seed({ view: "clients" });
      maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "3105550100", unit: "lb", kids: [{ id: "k1", first: "Mia" }] });
      maps.clients.set("k1", { id: "k1", name: "Mia Smith", first: "Mia", last: "Smith", birthday: "${Y - 9}-04-02", dobAt: "2026-12-11T10:00:00.000Z", unit: "lb", parent: { id: "c2" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, log: [] } });
      maps.trainings.set("tj", { id: "tj", clientId: "c2", title: "Jane upper", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", rows: [{ id: "a", label: "1", name: "Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
      fns.render(); await __wait(200);
      const steps = [];
      fns.go({ name: "client", id: "k1" }); await __wait(300); $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
      $("cParentRow").click(); await __wait(400); steps.push(where() + " [" + $("backLabel").textContent + "]");
      fns.go({ name: "training", id: "tj" }); await __wait(400); steps.push(where());
      await fns.goBackNow(); await __wait(400); steps.push(where() + " [" + $("backLabel").textContent + "]");
      await fns.goBackNow(); await __wait(400); steps.push(where());
      return steps; })()`);
  } catch (e) { out.backError = String(e.message || e).slice(0, 500); } finally { p.close(); } }
console.log(JSON.stringify(out)); process.exit(0);
