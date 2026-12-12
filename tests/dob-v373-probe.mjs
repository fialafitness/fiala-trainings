// v373, the date of birth moved into personal details (his ask of 10 Dec 2026, "In that case move date of birth into personal info", after the pictures in
// .claude/mockups/clients-top/: Personal Details, the client's Settings, New Client; out of Health details and the question's first line). The real page in
// headless Chrome, made-up clients: each row opens Apple's date wheel right under it, a turn keeps the date (the profile's, stamped), a paused client stores
// nothing new, New Client keeps it until ✓ and refuses a date under 13.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), out = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const Y = new Date().getFullYear(), yearCol = (host) => host.querySelectorAll(".hd-wheel-li .hd-col")[2];
  const turn = async (col) => { col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(80); };
  /* the coach: Personal Details, a client who never answered the health question */
  __seed({ view: "client" }); await __wait(100);
  $("meDisc").click(); await __wait(120); $("cardPersonal").click(); await __wait(200);
  const pl = $("vPersonal").querySelector("ul");
  out.personalRows = [...pl.children].map((li) => T(li.querySelector("span")));
  out.coachRow = { value: T($("cDobRow").querySelector(".hd-val")), off: $("cDobRow").querySelector("button").disabled };
  $("cDobRow").querySelector("button").click(); await __wait(150);
  const wl = pl.querySelector(".hd-wheel-li"); out.coachWheel = { open: !!wl, under: !!wl && wl.previousElementSibling === $("cDobRow"), cols: wl ? wl.querySelectorAll(".hd-col").length : 0 };
  if (wl) await turn(yearCol(pl));
  $("cDobRow").querySelector("button").click(); await __wait(120); out.coachClosed = !pl.querySelector(".hd-wheel-li");   /* (v373 check round 3) the date is saved when the wheel closes */
  const c1 = maps.clients.get("c1"); out.coachSet = { birthday: c1.birthday || null, stamped: !!c1.dobAt, touched: [...(maps.profileTouched.get("c1") || [])], value: T($("cDobRow").querySelector(".hd-val")) };
  /* Health details: Sex, Height, Weight (no date of birth) */
  maps.clients.get("c1").choices = { health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } };
  await fns.goBackNow(); await __wait(150); $("cardHealth").click(); await __wait(200);
  out.healthRows = [...$("healthList").children].map((li) => T(li.querySelector("span")));
  /* the client's own Settings: right under the photo; never answered the health question, still hers to set */
  __seed({ client: true, view: "client" }); await __wait(100); fns.showSettings(); await __wait(200);
  out.meAfterHero = $("meHero").nextElementSibling === $("mePersonal").closest("ul") && $("mePersonal").closest("ul").firstElementChild === $("mePersonal").closest("li"); $("mePersonal").click(); await __wait(200);   /* v374 (his ask of 11 Dec 2026): her date of birth in her own Personal Details, the first row under the photo */
  $("meDobRow").querySelector("button").click(); await __wait(150);
  const ml = $("mePdList"); if (ml.querySelector(".hd-wheel-li")) await turn(yearCol(ml));
  $("meDobRow").querySelector("button").click(); await __wait(100);   /* (v373 check round 3) saved as the wheel closes */
  { const c = maps.clients.get("c1"), q = maps.pendingProfile.get("c1"); out.clientSet = { birthday: c.birthday || null, stamped: !!c.dobAt, queued: !!q && q.has("birthday"), health: (c.choices && c.choices.health) || null }; }
  /* a paused client: nothing new stored */
  __seed({ client: true, view: "client", c: { paused: true } }); await __wait(100); fns.showSettings(); await __wait(200); $("mePersonal").click(); await __wait(200);
  $("meDobRow").querySelector("button").click(); await __wait(200);
  out.paused = { wheel: !!$("mePdList").querySelector(".hd-wheel-li"), alert: T(document.querySelector(".pa-title")) }; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(150);
  /* the question's first line */
  __seed({ client: true, view: "client" }); await __wait(100); fns.showSettings(); await __wait(150); fns.askHealth(true); await __wait(250);
  out.kinds = [...document.querySelectorAll(".hq-kinds li")].map(T); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(150);
  /* New Client: the date in the sheet until ✓ */
  __seed({ view: "clients" }); await __wait(100); fns.ncOpen(); await __wait(450);
  out.ncRows = [...$("ncDobRow").parentElement.children].map((li) => (li.querySelector("input") ? li.querySelector("input").placeholder : T(li.querySelector("span"))));
  $("ncDobRow").querySelector("button").click(); await __wait(150);
  const nl = $("ncDobRow").parentElement; out.ncWheel = !!nl.querySelector(".hd-wheel-li"); if (out.ncWheel) await turn(yearCol(nl));
  out.ncValue = T($("ncDobRow").querySelector(".hd-val"));
  const type = (id, t) => { $(id).value = t; $(id).dispatchEvent(new Event("input", { bubbles: true })); };
  type("ncFirst", "Jamie"); type("ncLast", "Santos"); await __wait(60); $("ncOk").click(); await __wait(250);
  { const made = [...maps.clients.values()].find((x) => x.name === "Jamie Santos"); out.ncSaved = made ? { birthday: made.birthday || null, stamped: !!made.dobAt } : null; }
  /* a date under 13 in New Client is refused */
  __seed({ view: "clients" }); await __wait(100); fns.ncOpen(); await __wait(450);
  $("ncDobRow").querySelector("button").click(); await __wait(150);
  { const col = yearCol($("ncDobRow").parentElement); for (let k = 0; k < 25; k++) col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(250); }
  $("ncDobRow").querySelector("button").click(); await __wait(200);   /* the wheel closed (v374 check round 15, O-1: Email and Phone go once it closes) */
  out.young = { alert: T(document.querySelector(".pa-title")), err: $("ncErr").hidden ? null : T($("ncErr")), open: !!fns.ncState(), value: T($("ncDobRow").querySelector(".hd-val")), parent: !$("ncParentList").hidden, phone: !$("ncPhone").closest("li").hidden, email: !$("ncEmail").closest("li").hidden };   /* v374: a child client */
  out.year = Y; out.errors = window.__errs || [];
  return out;
})()`));
