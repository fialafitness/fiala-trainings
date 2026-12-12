// Run by v373-r3.test.js: v373's check round 3 in the real page (headless Chrome). The date of birth's wheel saves when it closes: a date it only
// rested on along the way is never saved, so a child's year reached through teen years keeps no year (Q-1); a date under 13 being put right keeps
// its last good rest (Q-4); Delete Date of Birth reads the record again after its question (Q-6).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, Y = new Date().getFullYear();
  const key = (col, k, n) => { for (let j = 0; j < n; j++) col.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); };
  const open = async (c) => { __seed({ view: "client", c }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250); $("cDobRow").querySelector("button").click(); await __wait(300); return $("vPersonal").querySelector(".hd-wheel-li"); };
  /* Q-1: no date yet: the year turned one rest at a time through teen years to a child's, the wheel closed */
  { const wl = await open({}); const col = wl.querySelectorAll(".hd-col")[2]; for (let k = 0; k < 25; k++) { key(col, "ArrowDown", 1); await __wait(30); } await __wait(400);
    for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(300);
    if ($("vPersonal").querySelector(".hd-wheel-li")) { $("cDobRow").querySelector("button").click(); await __wait(300); }
    const c = maps.clients.get("c1"); o.q1 = { birthday: c.birthday || null, minorUntil: c.minorUntil === undefined ? null : c.minorUntil, minor: !!c.minor }; await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150); }
  /* Q-4: a date under 13 (12 years old) being put right: a year back (13), then forward again (12): the wheel closed */
  { const wl = await open({ birthday: (Y - 12) + "-01-01", dobAt: "2026-12-10T10:00:00.000Z" }); const col = wl.querySelectorAll(".hd-col")[2];
    key(col, "ArrowUp", 1); await __wait(400); key(col, "ArrowDown", 1); await __wait(400);
    for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(300);
    if ($("vPersonal").querySelector(".hd-wheel-li")) { $("cDobRow").querySelector("button").click(); await __wait(300); }
    o.q4 = { birthday: maps.clients.get("c1").birthday || null, want: (Y - 13) + "-01-01", want12: (Y - 12) + "-01-01" }; await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150); }
  /* Q-6: the date deleted on another device while "Delete Date of Birth?" is up: Delete closes the wheel */
  { const wl = await open({ birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" }); wl.querySelector(".hd-del").click(); await __wait(450);
    const asked = !$("askSheet").hidden; delete maps.clients.get("c1").birthday; delete maps.clients.get("c1").dobAt; $("askYes").click(); await __wait(400);
    o.q6 = { asked, wheel: !!$("vPersonal").querySelector(".hd-wheel-li"), birthday: maps.clients.get("c1").birthday || null }; }
  return o; })()`));
