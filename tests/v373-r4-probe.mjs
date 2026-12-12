// Run by v373-r4.test.js: v373's check round 4 in the real page (headless Chrome). The date of birth's wheel keeps its date waiting through a
// redraw of its page (R-1); Delete Date of Birth after a first pick (R-2); a 13-year-old under 13 by a year kept can enter her date again (R-3);
// a sign-out keeps the waiting date in her own queue (R-4); a pause that came while her wheel was open keeps the date waiting on the phone (R-6).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, Y = new Date().getFullYear();
  const key = (col, k, n) => { for (let j = 0; j < n; j++) col.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); };
  const coach = async (c) => { __seed({ view: "client", c }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250); $("cDobRow").querySelector("button").click(); await __wait(300); return $("vPersonal").querySelector(".hd-wheel-li"); };
  const her = async (c) => { __seed({ client: true, view: "client", c: { choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:00:00.000Z", by: "client" } }, ...c } }); fns.resetAsked(); await __wait(150); fns.showSettings(); await __wait(250); $("mePersonal").click(); await __wait(200); $("meDobRow").querySelector("button").click(); await __wait(300); return $("mePdList").querySelector(".hd-wheel-li"); };
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(250); };
  /* R-1: an adult's date turned year by year, a sync's redraw on the way, then on to a child's year, the wheel closed */
  { const wl = await coach({ birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" }); const col = wl.querySelectorAll(".hd-col")[2];
    for (let k = 0; k < 8; k++) { key(col, "ArrowDown", 1); await __wait(30); } await __wait(400); fns.render(); await __wait(300); o.r1 = { afterRender: maps.clients.get("c1").birthday, open: !!$("vPersonal").querySelector(".hd-wheel-li") };
    for (let k = 0; k < 25; k++) { key(col, "ArrowDown", 1); await __wait(25); } await __wait(400); await closeAlerts(); if ($("vPersonal").querySelector(".hd-wheel-li")) { $("cDobRow").querySelector("button").click(); await __wait(300); }
    o.r1.afterClose = maps.clients.get("c1").birthday; await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150); }
  /* R-2: no date yet, a first pick: Delete Date of Birth there, and it takes the pick back with no question */
  { const wl = await coach({}); key(wl.querySelectorAll(".hd-col")[2], "ArrowDown", 1); await __wait(400); const del = $("vPersonal").querySelector(".hd-del"); o.r2 = { del: !!del };
    if (del) { del.click(); await __wait(400); } o.r2.asked = !$("askSheet").hidden; o.r2.wheel = !!$("vPersonal").querySelector(".hd-wheel-li"); o.r2.birthday = maps.clients.get("c1").birthday || null;
    if (o.r2.asked) { $("askNo").click(); await __wait(300); } await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150); }
  /* R-3: a 13-year-old (born 1 January, 13 years back) deletes her own date: under 13 by the year kept, her row still opens */
  { const wl = await her({ birthday: (Y - 13) + "-01-01", dobAt: "2026-12-10T10:00:00.000Z" }); wl.querySelector(".hd-del").click(); await __wait(450); $("askYes").click(); await __wait(400);
    fns.leaveSettings(); await __wait(150); fns.showSettings(); await __wait(250); $("mePersonal").click(); await __wait(200); const c = maps.clients.get("c1"); o.r3 = { birthday: c.birthday || null, minorUntil: c.minorUntil || null, rowOff: $("meDobRow").querySelector("button").disabled }; fns.leaveSettings(); await __wait(150); }
  /* R-4: her session ends elsewhere with the wheel open on a new date: the date goes to her own queue */
  { const wl = await her({ birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" }); key(wl.querySelectorAll(".hd-col")[2], "ArrowDown", 1); await __wait(400);
    fns.showLogin("Signed out. Sign in again to keep syncing."); await __wait(300); const q = maps.pendingProfile.get("c1"); o.r4 = { queued: !!q && q.has("birthday"), birthday: (maps.clients.get("c1") || {}).birthday || null }; }
  /* R-6: a pause reaches her phone while her wheel is open: a tap on the row closes it, says Access is paused, and the date waits on the phone */
  { const wl = await her({ birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" }); key(wl.querySelectorAll(".hd-col")[2], "ArrowDown", 1); await __wait(400);
    maps.clients.get("c1").paused = true; fns.render(); await __wait(300); $("meDobRow").querySelector("button").click(); await __wait(400);
    const q = maps.pendingProfile.get("c1"); o.r6 = { wheel: !!$("mePdList").querySelector(".hd-wheel-li"), alert: !!document.querySelector(".pa-ask"), queued: !!q && q.has("birthday"), birthday: maps.clients.get("c1").birthday }; await closeAlerts(); }
  return o; })()`));
