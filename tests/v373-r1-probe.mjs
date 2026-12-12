// v373, check round 1 (emergency sharing as its own yes; the date of birth in personal details): the real page in headless Chrome, made-up clients.
// New Client: a date under 13 said in the sheet (A-10), no date until one is picked (B-4), a date deleted (A-6); the coach's Personal Details: a date
// deleted (A-6); the client's Settings: no wheel left open on coming back (B-11), the foot's words only with their switch (B-18, A-11); the card's
// answer never cut (B-3); a long date never past its card (B-2).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const yearCol = (host) => host.querySelectorAll(".hd-wheel-li .hd-col")[2], ty = (id, t) => { $(id).value = t; $(id).dispatchEvent(new Event("input", { bubbles: true })); };
  /* New Client */
  __seed({ view: "clients" }); await __wait(100); fns.ncOpen(); await __wait(450); ty("ncFirst", "Jamie"); ty("ncLast", "Santos");
  $("ncDobRow").querySelector("button").click(); await __wait(200); o.ncOpened = T($("ncDobRow").querySelector(".hd-val"));
  { const col = yearCol($("ncDobRow").parentElement); for (let k = 0; k < 40; k++) col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(300); }
  o.ncYoung = { open: !!fns.ncState(), first: $("ncFirst").value, err: $("ncErr").hidden ? null : T($("ncErr")), alert: !!document.querySelector(".pa-ask"), parent: !$("ncParentList").hidden };   /* (v374: a child client) */
  { const col = yearCol($("ncDobRow").parentElement); for (let k = 0; k < 20; k++) col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); await __wait(300); }   /* back to an adult's year: a date to delete (a date under 13 keeps none since his question of 11 Dec 2026) */
  { const del = $("ncDobRow").parentElement.querySelector(".hd-del"); o.ncDel = !!del; if (del) { del.click(); await __wait(150); } o.ncAfterDel = T($("ncDobRow").querySelector(".hd-val")); }
  $("ncOk").click(); await __wait(300); { const made = [...maps.clients.values()].find((x) => x.name === "Jamie Santos"); o.ncSaved = made ? { birthday: made.birthday || null } : null; }
  /* the coach deletes a date of birth */
  __seed({ view: "client", c: { birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250);
  $("cDobRow").querySelector("button").click(); await __wait(200); { const del = $("vPersonal").querySelector(".hd-del"); o.coachDel = !!del; if (del) { del.click(); await __wait(450); if (!$("askSheet").hidden) { $("askYes").click(); await __wait(400); } } }   /* (his pick B: asked first) */
  o.coachAfter = { birthday: maps.clients.get("c1").birthday || null, row: T($("cDobRow").querySelector(".hd-val")), wheel: !!$("vPersonal").querySelector(".hd-wheel-li") };
  /* the client's Settings: the wheel closed on coming back; the foot's words */
  __seed({ client: true, view: "client", c: { birthday: "1990-03-14", choices: { health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } } } }); await __wait(100); fns.showSettings(); await __wait(200);
  o.foot = { share: !$("meShareWords").hidden, oldDob: !$("meOldDob").hidden };
  $("mePersonal").click(); await __wait(200); $("meDobRow").querySelector("button").click(); await __wait(200); o.meOpen = !!$("mePdList").querySelector(".hd-wheel-li");
  await fns.goBackNow(); await __wait(250); $("mePersonal").click(); await __wait(200); o.meBack = !!$("mePdList").querySelector(".hd-wheel-li");
  maps.clients.get("c1").dobAt = "2026-12-11T10:00:00.000Z"; maps.clients.get("c1").choices = {}; fns.paintChoices(); o.foot2 = { share: !$("meShareWords").hidden, oldDob: !$("meOldDob").hidden };
  return o;
})()`));
