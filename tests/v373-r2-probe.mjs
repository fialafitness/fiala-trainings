// Run by v373-r2.test.js: v373's check round 2, in the real page (headless Chrome). "Delete Date of Birth" sits under its wheel whenever it opens
// (E-1); the client's own Stop storing names a date of birth saved before v373 (E-4); New Client's red line is in sight on a small phone (E-5); at the
// largest Text Size the date's row keeps its height as the wheel turns (E-8); a stop recorded on request keeps its words on the card (E-9).
import { runScene } from "./chrome-page.js";
const metrics = (p, w, h) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
await runScene(async (p) => {
  const out = await p.evalJs(`(async () => {
    const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
    const place = (host) => { const li = host.querySelector(".hd-wheel-li"); if (!li) return null; const del = li.querySelector(".hd-del"), wh = li.querySelector(".hd-wheel"); return { kids: [...li.children].map((e) => e.className), under: !!del && !!wh && del.getBoundingClientRect().top >= wh.getBoundingClientRect().bottom - 1 }; };
    const yearCol = (host) => host.querySelectorAll(".hd-wheel-li .hd-col")[2];
    /* E-1: the coach, a date set, opened; the client's Settings; New Client opened again after a pick */
    __seed({ view: "client", c: { birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250);
    $("cDobRow").querySelector("button").click(); await __wait(250); o.coachOpen = place($("vPersonal"));
    __seed({ client: true, view: "client", c: { birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); fns.showSettings(); await __wait(200); $("mePersonal").click(); await __wait(200);
    $("meDobRow").querySelector("button").click(); await __wait(250); o.meOpen = place($("mePdList")); fns.leaveSettings(); await __wait(100);
    __seed({ view: "clients" }); await __wait(100); fns.ncOpen(); await __wait(450);
    $("ncDobRow").querySelector("button").click(); await __wait(250); yearCol($("ncDobRow").parentElement).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true })); await __wait(250);
    $("ncDobRow").querySelector("button").click(); await __wait(200); $("ncDobRow").querySelector("button").click(); await __wait(250); o.ncReopen = place($("ncDobRow").parentElement); fns.ncClose(); await __wait(300);
    /* E-4: the client's own Stop storing, a date of birth saved before v373 (no stamp) and one since */
    for (const [k, extra] of [["old", {}], ["since", { dobAt: "2026-12-10T10:00:00.000Z" }]]) {
      __seed({ client: true, view: "client", c: { birthday: "1991-03-14", sex: "female", ...extra, choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:00:00.000Z", by: "client" } } } }); fns.resetAsked(); await __wait(150);
      fns.showSettings(); await __wait(200); $("meHealthSw").click(); await __wait(400); o["stop_" + k] = T($("askText")); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300); fns.leaveSettings(); await __wait(100);
    }
    /* E-9: a paper client who allowed it in the app, then asked the coach to stop: the card keeps her answer and its words, never the form's switch */
    const AT = "2026-12-02T18:00:00.000Z";
    __seed({ view: "client", c: { choices: { health: { state: "paper", at: AT, by: "coach" }, share: { state: "deny", at: AT, by: "coach" } } } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPrivacy").click(); await __wait(250);
    o.stopped = { paperRow: !$("cardSharePaperRow").hidden, list: !$("cardShareList").hidden ? T($("cardShareVal")) : null, foot: $("cardShareFoot").hidden ? null : T($("cardShareFoot")) }; await fns.goBackNow(); await __wait(150);
    __seed({ view: "client", c: { choices: { health: { state: "paper", at: AT, by: "coach" }, share: { state: "deny", at: AT, by: "coach", paper: true } } } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPrivacy").click(); await __wait(250);
    o.boxOff = { paperRow: !$("cardSharePaperRow").hidden, list: !$("cardShareList").hidden }; await fns.goBackNow(); await __wait(150);
    /* his pick B (11 Dec 2026): Delete Date of Birth asks first on a saved record (Cancel keeps it, Delete deletes); New Client's form deletes at a tap */
    __seed({ view: "client", c: { birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250);
    $("cDobRow").querySelector("button").click(); await __wait(250); $("vPersonal").querySelector(".hd-del").click(); await __wait(450);
    o.askCoach = { shown: !$("askSheet").hidden, title: T($("askTitle")), text: T($("askText")), yes: T($("askYes")) }; $("askNo").click(); await __wait(400);
    o.afterCancel = maps.clients.get("c1").birthday || null; { const del = $("vPersonal").querySelector(".hd-del"); if (del) { del.click(); await __wait(450); $("askYes").click(); await __wait(400); } } o.afterDelete = maps.clients.get("c1").birthday || null;
    await fns.goBackNow(); await __wait(150);
    __seed({ client: true, view: "client", c: { birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); fns.showSettings(); await __wait(200); $("mePersonal").click(); await __wait(200);
    $("meDobRow").querySelector("button").click(); await __wait(250); $("mePdList").querySelector(".hd-del").click(); await __wait(450); o.askClient = T($("askText")); $("askYes").click(); await __wait(400); o.clientAfter = maps.clients.get("c1").birthday || null; fns.leaveSettings(); await __wait(100);
    /* his question of 11 Dec 2026 (a client under 13): a date under 13 puts back the date the wheel opened on, never a date it only rested on along the way */
    __seed({ view: "client", c: { birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250);
    $("cDobRow").querySelector("button").click(); await __wait(250); { const col = $("vPersonal").querySelectorAll(".hd-wheel-li .hd-col")[2]; for (let k = 0; k < 31; k++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(30); } } await __wait(500);
    o.coachYoung = { asked: $("askSheet").hidden ? null : T($("askTitle")) }; if (!$("askSheet").hidden) { $("askNo").click(); await __wait(450); }   /* (v374, his ask of 11 Dec 2026: a child's date on an adult's card asks first; Cancel keeps the date as it was) */
    Object.assign(o.coachYoung, { birthday: maps.clients.get("c1").birthday || null, row: T($("cDobRow").querySelector(".hd-val")), wheel: !!$("vPersonal").querySelector(".hd-wheel-li") }); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300); await fns.goBackNow(); await __wait(150);
    __seed({ view: "clients" }); await __wait(100); fns.ncOpen(); await __wait(450); $("ncDobRow").querySelector("button").click(); await __wait(250);
    { const col = $("ncDobRow").parentElement.querySelectorAll(".hd-wheel-li .hd-col")[2]; for (let k = 0; k < 25; k++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(30); } } await __wait(500);
    o.ncYoung = { row: T($("ncDobRow").querySelector(".hd-val")), del: !!$("ncDobRow").parentElement.querySelector(".hd-del"), err: $("ncErr").hidden ? null : T($("ncErr")), parent: !$("ncParentList").hidden }; fns.ncClose(); await __wait(300);   /* (v374: a child client) */
    /* E-8: the largest Text Size: the date's row as the month and the day turn */
    document.documentElement.style.fontSize = "21.65px"; window.dispatchEvent(new Event("resize")); await __wait(150);
    __seed({ view: "client", c: { birthday: "1990-05-01", dobAt: "2026-12-10T10:00:00.000Z" } }); await __wait(100); $("meDisc").click(); await __wait(150); $("cardPersonal").click(); await __wait(250);
    $("cDobRow").querySelector("button").click(); await __wait(300);
    { const wl = $("vPersonal").querySelector(".hd-wheel-li"), cols = wl.querySelectorAll(".hd-col"), hs = new Set(), tops = new Set(), texts = new Set();
      const note = () => { hs.add(Math.round($("cDobRow").getBoundingClientRect().height)); tops.add(Math.round(wl.querySelector(".hd-wheel").getBoundingClientRect().top)); texts.add(T($("cDobRow").querySelector(".hd-val"))); };
      note(); for (let m = 0; m < 11; m++) { cols[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(40); note(); }
      for (let d = 0; d < 27; d++) { cols[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(30); note(); }
      o.turn = { heights: hs.size, tops: tops.size, dates: texts.size }; }
    $("cDobRow").querySelector("button").click(); await __wait(250); o.closedMin = $("cDobRow").style.minHeight;
    document.documentElement.style.fontSize = ""; window.dispatchEvent(new Event("resize")); await __wait(150);
    return o; })()`);
  /* E-5: New Client on a 375 x 667 phone: a date under 13 picked with the wheel in sight: the red line in sight too */
  await metrics(p, 375, 667); await new Promise((r) => setTimeout(r, 200));
  Object.assign(out, await p.evalJs(`(async () => {
    const i = window.__i, { fns } = i, $ = (id) => document.getElementById(id), T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
    __seed({ view: "clients" }); await __wait(120); fns.ncOpen(); await __wait(500);
    const ty = (id, t) => { $(id).value = t; $(id).dispatchEvent(new Event("input", { bubbles: true })); }; ty("ncFirst", "Jamie"); ty("ncLast", "Santos");
    $("ncDobRow").querySelector("button").click(); await __wait(300);
    const body = $("ncBody"), wl = $("ncDobRow").parentElement.querySelector(".hd-wheel-li"); { const wr = wl.getBoundingClientRect(), br = body.getBoundingClientRect(); if (wr.bottom > br.bottom) body.scrollTop += wr.bottom - br.bottom; } await __wait(100);
    const col = wl.querySelectorAll(".hd-col")[2]; for (let k = 0; k < 25; k++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); await __wait(30); } await __wait(400);
    const er = $("ncErr"), r = er.getBoundingClientRect(), b2 = body.getBoundingClientRect();
    return { nc: { err: er.hidden ? null : T(er), inSight: !er.hidden && r.top >= b2.top - 0.5 && r.bottom <= Math.min(b2.bottom, innerHeight) + 0.5, row: T($("ncDobRow").querySelector(".hd-val")), parent: !$("ncParentList").hidden } };   /* (v374: a date under 13 makes a child client: no red line) */
  })()`));
  return out;
});
