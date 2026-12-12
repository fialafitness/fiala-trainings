// v372, the Clients page redesign (his asks and picks of 10 Dec 2026, after the pictures in .claude/mockups/clients-top/): the real page in headless Chrome,
// made-up clients. The joined pill ("…" + Inbox) and its menu, Today's circles, the search at the foot, Reorder from the menu, New Client, Personal Details.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), out = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
  const C = [["c1", "Alex Moreno", "alex@example.com"], ["c2", "Jordan Lee"], ["c3", "Sam Rivera"], ["c4", "Jos\\u00e9 Ortega"], ["c5", "Maya Chen"]];
  C.forEach(([id, name, email], k) => maps.clients.set(id, { id, name, email, unit: "lb", sort: k, createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } }));
  maps.clients.set("c6", { id: "c6", name: "Grace Kim", paused: true, unit: "lb", sort: 9, createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
  maps.clients.set("00000000-0000-4000-8000-0000000000f1", { id: "00000000-0000-4000-8000-0000000000f1", name: "Templates", kind: "templates", sort: -1 });
  const row = { id: "r", label: "1", name: "Back squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] };
  const W = (id, cid, title, extra) => maps.trainings.set(id, Object.assign({ id, clientId: cid, title, date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ ...row, id: id + "r" }] }, extra || {}));
  W("t1", "c1", "Legs"); W("t2", "c3", "Upper body", { completedAt: new Date().toISOString(), completedBy: "client" });   /* finished now: "an hour ago" was yesterday in the first hour after midnight */ W("t3", "c5", "Push", { skippedAt: new Date().toISOString(), skipReason: "Sick" });
  W("t4", "c2", "", { rows: [] });   /* an empty workout: no circle */
  i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(150);
  out.bar = { pill: !$("barPill").hidden, inbox: !$("barInbox").hidden, halves: [...$("barPill").querySelectorAll("button")].map((b) => b.id), box: __box($("barPill")) };
  out.old = { form: !!$("clientForm"), tpl: !!$("tplCard"), count: !!$("clientCount"), reorderBtn: !!$("reorderBtn"), foot: !$("localFoot").hidden, h1: [...$("vClients").querySelectorAll("h1")].map(T) };
  out.top = { title: T($("clTitle")), date: T($("clDate")) === new Date(fns.today() + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }), none: !$("clNone").hidden,
    pins: [...$("clPins").children].map((b) => b.className.replace("cl-pin ", "") + "|" + T(b.querySelector("b")) + "|" + T(b.querySelector("small")) + "|" + b.getAttribute("aria-label")) };
  $("clPins").children[0].click(); await __wait(120); out.pinTap = i.get().view; await fns.goBackNow(); await __wait(150);
  for (const id of ["settingsBtn", "catalogBtn", "dataBtn"]) $(id).hidden = false;   /* as his signed-in page has them */
  $("barMore").click(); await __wait(200); out.menu = [...document.querySelectorAll("#whenPop .wopt")].map(T); out.menuSeps = document.querySelectorAll("#whenPop .msep").length;
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(150);
  $("catalogBtn").hidden = true; $("barMore").click(); await __wait(200); out.menuNoCat = [...document.querySelectorAll("#whenPop .wopt")].map(T); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(150); $("catalogBtn").hidden = false;
  /* (check round 1, A7) a flick that starts on the search bar is a scroll: no search, no keys */
  const sb = $("cSearch").getBoundingClientRect(), tch = (x, y) => new Touch({ identifier: 7, target: $("cSearchIn"), clientX: x, clientY: y });
  window.scrollTo(0, 200); await __wait(50);
  $("cSearchIn").dispatchEvent(new TouchEvent("touchstart", { touches: [tch(sb.left + 80, sb.top + 20)], changedTouches: [tch(sb.left + 80, sb.top + 20)], bubbles: true, cancelable: true }));
  $("cSearchIn").dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [tch(sb.left + 80, sb.top - 220)], bubbles: true, cancelable: true }));
  await __wait(80); out.flick = { on: document.documentElement.classList.contains("cs-on"), focused: document.activeElement === $("cSearchIn") };
  /* the search */
  out.searchAt = __box($("cSearch")); $("cSearchIn").focus(); await __wait(60);
  const typeIn = async (t) => { $("cSearchIn").value = t; $("cSearchIn").dispatchEvent(new Event("input", { bubbles: true })); await __wait(60); };
  const names = () => [...$("clientList").children].filter((li) => !li.hidden).map((li) => T(li.querySelector(".nm")));
  await typeIn("jo"); out.jo = { names: names(), bold: [...$("clientList").querySelectorAll(".cs-hit")].map(T), top: $("clTop").offsetParent !== null };
  await typeIn("jose"); out.jose = names(); await typeIn("le jo"); out.multi = names(); await typeIn("ORT"); out.caps = names();
  await typeIn("grace"); out.paused = { names: names(), inactive: [...$("inactiveList").children].map((li) => T(li.querySelector(".pn"))), bar: !$("inactiveBar").hidden };
  await typeIn("zzz"); out.none = { shown: !$("csNone").hidden, words: T($("csNoneT")), list: !$("clientList").hidden };
  out.searching = { on: document.documentElement.classList.contains("cs-on"), header: getComputedStyle(document.querySelector("header")).opacity, x: !$("cSearchX").hidden };
  $("cSearchX").click(); await __wait(80);
  out.ended = { on: document.documentElement.classList.contains("cs-on"), value: $("cSearchIn").value, rows: $("clientList").children.length, none: !$("csNone").hidden };
  /* (check round 1, B3, B4) the picture the swipe back slides in carries the search, its words and its ✕, and a page searching keeps its top hidden in it */
  { const pic = fns.captureScreen(), k = pic && pic.querySelector(".shot-search"); out.shotPlain = { search: !!k, words: k ? k.querySelector("input").value : null, x: k ? !k.querySelector(".cs-x").hidden : null, ids: k ? k.querySelectorAll("[id]").length + (k.id ? 1 : 0) : null }; }
  $("cSearchIn").focus(); await typeIn("jo"); { const pic = fns.captureScreen(), k = pic && pic.querySelector(".shot-search"), top = pic && pic.querySelector("#clTop"); out.shotSearch = { words: k ? k.querySelector("input").value : null, x: k ? !k.querySelector(".cs-x").hidden : null, top: top ? top.style.display : null }; }
  $("cSearchX").click(); await __wait(80);
  /* Reorder from the menu */
  $("barMore").click(); await __wait(200); [...document.querySelectorAll("#whenPop .wopt")].find((b) => T(b) === "Reorder").click(); await __wait(200);
  out.order = { done: !$("navDone").hidden, pill: !$("barPill").hidden, search: !$("cSearch").hidden, title: T($("clTitle")), pins: $("clPins").offsetParent !== null, grips: $("clientList").querySelectorAll(".grip").length };
  $("navDone").click(); await __wait(150); out.orderEnd = { pill: !$("barPill").hidden, done: !$("navDone").hidden, search: !$("cSearch").hidden, title: T($("clTitle")) };
  /* New Client */
  $("barMore").click(); await __wait(200); [...document.querySelectorAll("#whenPop .wopt")].find((b) => T(b) === "Add Client").click(); await __wait(450);
  const val = async (id, t) => { $(id).value = t; $(id).dispatchEvent(new Event("input", { bubbles: true })); await __wait(30); };
  out.nc0 = { open: !$("ncSheet").hidden, title: T($("ncTitle")), ok: !$("ncOk").disabled, foot: T($("ncFoot")) };
  out.ncRows = [...$("ncBody").querySelectorAll("input")].filter((x) => x.getClientRects().length).map((x) => x.id);   /* (v374: the boxes in sight: a child's parent's boxes come only with a date under 13) */ out.ncExtras = ["ncPhoto", "ncPlan", "ncChat", "ncUnit"].filter((id) => $(id));
  await val("ncFirst", "Jamie"); out.nc1 = { ok: !$("ncOk").disabled, foot: T($("ncFoot")) };
  await val("ncLast", "Santos"); out.nc2 = { ok: !$("ncOk").disabled };
  await val("ncEmail", "Alex@Example.com"); $("ncOk").click(); await __wait(80); out.dup = { open: !$("ncSheet").hidden, err: $("ncErr").hidden ? null : T($("ncErr")) }; out.errRed = getComputedStyle($("ncErr")).color === __color("var(--danger)");
  await val("ncEmail", "jamie@"); $("ncOk").click(); await __wait(80); out.bad = { open: !$("ncSheet").hidden, err: $("ncErr").hidden ? null : T($("ncErr")) };
  await val("ncEmail", " Jamie.Santos@Example.com "); await val("ncPhone", "(310) 555-0142");
  const before = new Set(maps.clients.keys()); $("ncOk").click(); await __wait(250);
  const id = [...maps.clients.keys()].find((k) => !before.has(k)), c = id ? maps.clients.get(id) : null;
  out.saved = { closed: $("ncSheet").hidden, view: i.get().view.name, onIt: i.get().view.id === id, rec: c ? { first: c.first, last: c.last, name: c.name, email: c.email, phone: c.phone, plan: c.plan || null, unit: c.unit || null } : null, dirty: !!id && i.maps.dirty.has("clients/" + id) };
  /* Personal Details on an old one-name record */
  i.set({ view: { name: "client", id: "c4" }, tab: "workouts" }); fns.render(); await __wait(120); $("meDisc").click(); await __wait(120); $("cardPersonal").click(); await __wait(150);
  out.pd = { first: $("cFirst").value, last: $("cLast").value, labels: [...$("vPersonal").querySelectorAll(".srow > span:first-child")].map(T).slice(0, 4) };
  await val("cLast", ""); out.pdEmpty = { name: maps.clients.get("c4").name, first: maps.clients.get("c4").first };
  $("cLast").dispatchEvent(new Event("blur")); await __wait(20); out.pdBack = $("cLast").value;
  await val("cFirst", "Jos\\u00e9 Luis"); await val("cLast", "Ortega"); const c4 = maps.clients.get("c4"); out.pdSet = { first: c4.first, last: c4.last, name: c4.name, card: T($("cardName")) };
  return out;
})()`));
