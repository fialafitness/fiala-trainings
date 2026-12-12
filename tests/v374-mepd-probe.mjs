// Run by v374-mepd.test.js: her own Personal Details in the real page (headless Chrome). His ask of 11 Dec 2026, "Yes put it on personal details as I
// told you way before", after the picture .claude/mockups/clients-top/DOB-client-personal.jpg: in the client's app the date of birth leaves its own box
// under the photo; "Personal Details ›" is the first row of the box with Health details, Health & safety and Goals, and opens the card's page in her app:
// her name, sign-in email and phone grey and read only (her coach changes them), her date of birth hers to change with v373's wheel and rules. Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } };
  const key = (el, k, n = 1) => { for (let j = 0; j < n; j++) el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); };
  const list = () => $("mePdList") || $("meDobList"), col = () => { const l = list(); return l && l.querySelectorAll(".hd-wheel-li .hd-col")[2]; };
  const vis = (id) => { const e = $(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(300); };
  const her = async (c) => { __seed({ client: true, view: "client", c: { name: "Sam Rivera", first: "Sam", last: "Rivera", email: "c3@example.com", phone: "3105550142", trainerPhone: "3105550100", birthday: "1991-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AG, ...c } }); fns.resetAsked(); await __wait(150); fns.showSettings(); await __wait(250); };
  const open = async () => { if ($("mePersonal")) { $("mePersonal").click(); await __wait(300); } };
  /* her Settings: no box of its own for the date; Personal Details first in the box with Health details, Health & safety and Goals */
  await her({}); { const box = $("meHealth").closest("ul");
    o.settings = { lone: !!$("vSettings").querySelector('[data-k="dob"]'), dobList: !!$("meDobList"), afterHero: $("meHero").nextElementSibling === box, rows: [...box.children].map((li) => T(li.querySelector("span"))), msg: vis("barMsg") }; }
  /* a tap on the row: her Personal Details, the card's look: grey values, no box to type in, the date's row a button; Back says Settings; the Messages circle stays */
  await open(); { const pl = $("vMePersonal") && $("vMePersonal").querySelector("ul");
    o.page = { shown: vis("vMePersonal"), settings: $("vSettings").hidden, title: T($("vMePersonal") && $("vMePersonal").querySelector("h1")), back: T($("backLabel")), msg: vis("barMsg"),
      rows: pl ? [...pl.children].map((li) => [T(li.querySelector("span")), T(li.querySelector(".val, .hd-val"))]) : null, foot: T($("vMePersonal") && $("vMePersonal").querySelector(".list-foot")),
      inputs: $("vMePersonal") ? $("vMePersonal").querySelectorAll("input, textarea, select, [contenteditable]").length : null, buttons: pl ? [...pl.querySelectorAll("button")].map((b) => T(b.querySelector("span"))) : null,
      grey: pl ? [...pl.querySelectorAll(".val")].every((v) => getComputedStyle(v).color === getComputedStyle(pl.querySelector(".hd-val")).color) : null,
      stored: JSON.parse(localStorage.getItem("fiala.trainings.page") || "null"), backKey: fns.backKey(),
      footGap: pl && $("vMePersonal").querySelector(".list-foot") ? Math.round($("vMePersonal").querySelector(".list-foot").getBoundingClientRect().top - pl.getBoundingClientRect().bottom) : null }; }   /* the foot under the card, never over its edge (the coach's Personal Details' room: 20 below the card, the foot's own -12) */
  /* the date saved from there: the wheel under its row, Delete Date of Birth under it; a turn, then a tap on the row closes it and keeps the date (queued for her rule) */
  await her({}); await open(); $("meDobRow").querySelector("button").click(); await __wait(300);
  { const wl = list().querySelector(".hd-wheel-li"); o.wheel = { open: !!wl, under: !!wl && wl.previousElementSibling === $("meDobRow"), del: !!list().querySelector(".hd-del"), page: vis("vMePersonal") }; }
  if (col()) { key(col(), "ArrowUp", 1); await __wait(450); } $("meDobRow").querySelector("button").click(); await __wait(300);
  { const c = maps.clients.get("c1"), q = maps.pendingProfile.get("c1"); o.saved = { birthday: c.birthday, queued: !!q && q.has("birthday"), stamped: !!c.dobAt, row: T($("meDobRow").querySelector(".hd-val")), wheel: !!list().querySelector(".hd-wheel-li") }; }
  /* left with the wheel open: Back goes one step, to Settings, and the date it rests on is kept; a second Back, her page */
  await her({}); await open(); $("meDobRow").querySelector("button").click(); await __wait(300); if (col()) { key(col(), "ArrowUp", 2); await __wait(450); }
  { const before = maps.clients.get("c1").birthday; $("back").click(); await __wait(600); const c = maps.clients.get("c1"), q = maps.pendingProfile.get("c1");
    o.left = { before, birthday: c.birthday, queued: !!q && q.has("birthday"), settings: vis("vSettings"), pageHidden: !$("vMePersonal") || $("vMePersonal").hidden, wheel: !!list().querySelector(".hd-wheel-li") };
    $("back").click(); await __wait(600); o.left.second = { client: vis("vClient"), settingsHidden: $("vSettings").hidden }; }
  /* the swipe back's way out: the same, saved as the page changes (the edge swipe and Safari's both run Back) */
  await her({}); await open(); $("meDobRow").querySelector("button").click(); await __wait(300); if (col()) { key(col(), "ArrowUp", 3); await __wait(450); }
  await fns.goBackNow(); await __wait(400); o.swiped = { birthday: maps.clients.get("c1").birthday, settings: vis("vSettings") };
  /* Delete Date of Birth asks first (his pick B): Cancel keeps it, Delete deletes it */
  await her({}); await open(); $("meDobRow").querySelector("button").click(); await __wait(300);
  { const d = list().querySelector(".hd-del"); if (d) { d.click(); await __wait(450); } }
  o.del = { title: T($("askTitle")), text: T($("askText")) }; $("askNo").click(); await __wait(400); o.del.kept = maps.clients.get("c1").birthday;
  { const d = list().querySelector(".hd-del"); if (d) { d.click(); await __wait(450); $("askYes").click(); await __wait(400); } } o.del.after = maps.clients.get("c1").birthday || null; o.del.row = T($("meDobRow").querySelector(".hd-val"));
  /* under 13 refused, as in her Settings before: the 13-and-up alert, the date as it was */
  await her({}); await open(); $("meDobRow").querySelector("button").click(); await __wait(300);
  if (col()) { for (let k = 0; k < 40; k++) { key(col(), "ArrowDown", 1); await __wait(25); } await __wait(600); }
  o.young = { alerts: [...document.querySelectorAll(".pa-ask")].map((a) => T(a)).join(" | "), birthday: maps.clients.get("c1").birthday }; await closeAlerts();
  { const c = maps.clients.get("c1"); o.young.after = c.birthday; } document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(200);
  /* paused: a tap on the date says so, no wheel */
  await her({ paused: true }); await open(); $("meDobRow").querySelector("button").click(); await __wait(300);
  o.paused = { wheel: !!list().querySelector(".hd-wheel-li"), alert: T(document.querySelector(".pa-title")), page: vis("vMePersonal") }; await closeAlerts();
  /* a sync's redraw: her coach's change shows at once (a name, a phone cleared) */
  await her({}); await open(); maps.clients.set("c1", { ...maps.clients.get("c1"), name: "Samantha Rivera", first: "Samantha", phone: "" }); fns.render(); await __wait(300);
  o.redraw = { first: T($("mePdFirst")), phone: T($("mePdPhone")), shown: vis("vMePersonal") };
  /* a long email stays inside its row (a 375-point phone) */
  await her({ email: "samantha.rivera.longname.for.testing@example-domain.com" }); await open();
  { const r = $("mePdEmail"), li = r && r.closest("li"); o.long = r ? { inside: r.getBoundingClientRect().right <= li.getBoundingClientRect().right + 0.5, oneLine: r.getClientRects().length } : null; }
  fns.leaveSettings(); o.errs = errs; return o; })()`), { width: 375, height: 812 });
