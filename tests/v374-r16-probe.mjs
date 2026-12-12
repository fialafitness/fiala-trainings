// Run by v374-r16.test.js: v374's check round 16 in the real page (headless Chrome), made-up people. P-2: a teen of 13 or older once a child,
// whose client parent was deleted: open, her own Phone row is back and no parent row; shut, the parent row is plain words (no chevron, nothing
// to tap) with no "Choose" line under it; someone else as her parent, the same.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, Y = new Date().getFullYear();
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message)));
  const T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null), vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0, row = (id) => { const el = $(id), li = el && el.closest("li"); return !!li && !li.hidden && li.getClientRects().length > 0; };
  const where = () => { const v = i.get().view, sp = fns.settingsPage(); return v.name + "/" + (v.id || "") + (sp && sp.open ? " +" + sp.open : ""); };
  const scene = async (choices, parent) => {
    __seed({ view: "clients" });
    maps.clients.set("c2", { id: "c2", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "3105550100", unit: "lb" });
    maps.clients.set("k3", { id: "k3", name: "Ava Smith", first: "Ava", last: "Smith", birthday: (Y - 14) + "-01-02", dobAt: "2026-11-30T10:00:00.000Z", unit: "lb", parent: parent || { id: "c2" }, choices });
    fns.render(); await __wait(200); if (!parent) { fns.deleteClient("c2"); await __wait(300); }
    fns.go({ name: "client", id: "k3" }); await __wait(400); for (const s of document.querySelectorAll(".pa-ask, .hq-ask")) s.remove();
    $("meDisc").click(); await __wait(300); $("cardPersonal").click(); await __wait(300);
    const r = { phoneRow: row("cPhone"), parentList: vis($("cParentList")), chev: vis($("cParentRow").querySelector(".chev")), aria: $("cParentRow").getAttribute("aria-disabled"), foot: vis($("cParentFoot")) ? T($("cParentFoot")) : null, before: where() };
    $("cParentRow").click(); await __wait(500); r.after = where(); return r; };
  o.open = await scene({ child: { state: "agreed", at: (Y - 2) + "-07-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, log: [] });
  o.shut = await scene({ child: { state: "declined", at: (Y - 2) + "-07-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, log: [{ kind: "child", answer: "made", at: (Y - 2) + "-06-01T10:00:00.000Z" }, { kind: "child", answer: "decline", at: (Y - 2) + "-07-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }] });
  o.other = await scene({ child: { state: "declined", at: (Y - 2) + "-07-01T10:00:00.000Z", by: "parent", name: "Chris Lee", via: "coach" }, log: [] }, { name: "Chris Lee", phone: "3105550199" });
  o.errs = errs; return o; })()`), { width: 402, height: 874 });
