// Run by v373-r5.test.js: v373's check round 5 in the real page (headless Chrome). The page Back lands on shows the date the wheel just kept (S-1:
// the coach's card, a paper form signed alone, her own line); a pause that came while her wheel was open keeps the date she had turned to when she
// turns it again, and says why (S-3); a child under 13 by a year kept opens her row only in the year she turns 13, on her own birth year, and keeps
// only a date in it (S-5); a sync's redraw of her Settings repaints her date of birth's row (S-6). Made-up people only.
import { runScene } from "./chrome-page.js";
/* The page on the coach's Mac's clock (Los Angeles), as look-v315-probe.mjs: S-5's wheel opens on today's date in her birth year, which a phone
   whose day is ahead of Los Angeles's (Kiritimati most of the day) refuses as under 13 by the server's day (DAYS(): never less strict than the
   server); the suite failed there on 17 Dec 2026. Its year goes back to the test (o.y): Los Angeles's year, not the computer's. */
await runScene(async (p) => { await p.send("Emulation.setTimezoneOverride", { timezoneId: "America/Los_Angeles" }); return p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, Y = +fns.today().slice(0, 4), T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } };
  const PAPER = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "paper", at: "2026-11-30T18:00:00.000Z", by: "coach" } };
  const key = (el, k, n = 1) => { for (let j = 0; j < n; j++) el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); };
  const turn = async (col, k, n) => { for (let j = 0; j < n; j++) { key(col(), k); await __wait(40); } await __wait(400); };
  const alerts = () => [...document.querySelectorAll(".pa-ask")].map((a) => T(a));
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(300); };
  const card = () => ({ minor: $("cardMinor").getAttribute("aria-checked"), label: T($("cardMinorLabel")), note: T($("cardHealthNote")), paper: T($("cardPaperLabel")), paperOn: $("cardPaper").getAttribute("aria-checked") });
  const coachWheel = async (c) => { __seed({ view: "client", c }); await __wait(100); $("meDisc").click(); await __wait(200); $("cardPersonal").click(); await __wait(300); $("cDobRow").querySelector("button").click(); await __wait(300); return () => $("vPersonal").querySelectorAll(".hd-wheel-li .hd-col")[2]; };
  const her = async (c) => { __seed({ client: true, view: "client", c }); fns.resetAsked(); await __wait(150); fns.showSettings(); await __wait(250); $("mePersonal").click(); await __wait(200); };
  /* S-1: the coach turns an adult's date to a teen's and taps Back: the card as a redraw would draw it, at once */
  { const col = await coachWheel({ birthday: (Y - 36) + "-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AG }); await turn(col, "ArrowDown", 20);
    $("back").click(); await __wait(600); const atOnce = card(); fns.render(); await __wait(300); o.s1 = { atOnce, redrawn: card(), rec: maps.clients.get("c1").birthday }; await fns.goBackNow(); await __wait(200); }
  /* S-1: the same over a paper form signed alone: the switch reads off, waiting for a parent, at once */
  { const col = await coachWheel({ birthday: (Y - 36) + "-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: PAPER }); await turn(col, "ArrowDown", 20);
    $("back").click(); await __wait(600); const atOnce = card(); fns.render(); await __wait(300); o.s1p = { atOnce, redrawn: card() }; await fns.goBackNow(); await __wait(200); }
  /* S-1: her own Settings, her date turned five years back, Back: the line under her name at once */
  { await her({ birthday: (Y - 36) + "-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AG }); const before = T($("cSub")); $("meDobRow").querySelector("button").click(); await __wait(300);
    await turn(() => $("mePdList").querySelectorAll(".hd-wheel-li .hd-col")[2], "ArrowUp", 5); $("back").click(); await __wait(600); $("back").click(); await __wait(600); const atOnce = T($("cSub")); fns.render(); await __wait(300); o.s1me = { before, atOnce, redrawn: T($("cSub")) }; }
  /* S-3: her wheel turned two years back, a pause by sync, then the wheel turned once more */
  { await her({ birthday: (Y - 36) + "-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AG }); $("meDobRow").querySelector("button").click(); await __wait(300); const col = () => $("mePdList").querySelectorAll(".hd-wheel-li .hd-col")[2];
    await turn(col, "ArrowUp", 2); maps.clients.get("c1").paused = true; fns.render(); await __wait(300); await turn(col, "ArrowUp", 1);
    o.s3 = { wheel: fns.wheelState(), alerts: alerts(), rec: maps.clients.get("c1").birthday, queued: [...(maps.pendingProfile.get("c1") || [])] }; await closeAlerts(); fns.leaveSettings(); await __wait(200); }
  /* S-5: a child known to be under 13 by a year kept (11 now): her row stays shut */
  { await her({ minorUntil: Y + 7, choices: { zone: AG.zone } }); o.s5kid = { off: $("meDobRow").querySelector("button").disabled }; fns.leaveSettings(); await __wait(200); }
  /* S-5: in the year she turns 13 (the year kept): her row opens on her own birth year; another year is refused; her birth year's date is kept */
  { await her({ minorUntil: Y + 5, choices: { zone: AG.zone } }); const off = $("meDobRow").querySelector("button").disabled; $("meDobRow").querySelector("button").click(); await __wait(300);
    const col = () => $("mePdList").querySelectorAll(".hd-wheel-li .hd-col")[2], start = T($("meDobRow").querySelector(".hd-val"));
    await turn(col, "ArrowUp", 1); const other = { alerts: alerts(), waiting: fns.dobWaiting(), rec: maps.clients.get("c1").birthday || null }; await closeAlerts();
    if (fns.wheelState() !== "dob") { $("meDobRow").querySelector("button").click(); await __wait(300); }
    await turn(col, "ArrowDown", 1); const w = fns.dobWaiting(); $("meDobRow").querySelector("button").click(); await __wait(400); const c = maps.clients.get("c1");
    o.s5 = { off, start, other, waiting: w && w.v, kept: { birthday: c.birthday || null, minorUntil: c.minorUntil == null ? null : c.minorUntil } }; fns.leaveSettings(); await __wait(200); }
  /* S-6: her Settings open; a sync brings a date the coach entered on his Mac, then one under 13 */
  { await her({ birthday: (Y - 36) + "-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AG }); const before = T($("meDobRow").querySelector(".hd-val"));
    maps.clients.set("c1", { ...maps.clients.get("c1"), birthday: "1985-07-01" }); fns.render(); await __wait(300); const adult = T($("meDobRow").querySelector(".hd-val"));
    maps.clients.set("c1", { ...maps.clients.get("c1"), birthday: (Y - 11) + "-06-05" }); fns.render(); await __wait(300);
    o.s6 = { before, adult, kidOff: $("meDobRow").querySelector("button").disabled }; fns.leaveSettings(); await __wait(200); }
  o.errs = errs; o.y = Y; return o; })()`); });
