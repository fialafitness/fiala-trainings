// Run by v374-match.test.js: the coach and client match list in the real page (headless Chrome), made-up people. His ask of 11 Dec 2026
// ("Make sure everywhere it can coach and client match"), "Build it" after the pictures Match-1-her-settings.jpg, Match-2-your-card.jpg and
// Match-3-privacy.jpg in .claude/mockups/clients-top/: her Settings, her Privacy page, his card's Weights in, his Privacy page, the words.
import { runScene, openPage, PAGE_HELPERS } from "./chrome-page.js";
const fits = [];   // his workout's row at the narrowest phone, where "Session" gives way (measured)
for (const w of [320, 402]) { const p = await openPage({ width: w, height: 800 }); try { await p.evalJs(PAGE_HELPERS);
  fits.push(await p.evalJs(`(async () => { const i = window.__i, { fns } = i, $ = (id) => document.getElementById(id);
    __seed({ view: "training", t: { inPerson: true }, c: { plan: { id: "pk1", kind: "sessions", name: "10 sessions", size: 10, startedOn: "2026-11-01" } } }); await __wait(250);
    const t = $("bxText"); return { w: ${w}, text: t.textContent, cut: t.scrollWidth > t.clientWidth + 1 }; })()`)); } finally { p.close(); } }
await runScene(async (p) => ({ fits, ...(await p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0;
  const rows = (ul) => [...ul.children].filter(vis).map((li) => [T(li.querySelector("span")), T(li.querySelector(".val"))]);
  const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:00:00.000Z", by: "client" } };
  const SAM = { name: "Sam Rivera", first: "Sam", last: "Rivera", email: "c3@example.com", phone: "3105550142", trainerPhone: "3105550100", birthday: "1991-03-14", dobAt: "2026-12-10T10:00:00.000Z", sex: "male", height: { v: 70, u: "in" }, bodyWeight: { v: 172, u: "lb" }, health: { limits: "Left knee" }, goalWeek: 3, choices: AG };
  /* her Settings: Personal Details, Health Details and Health & Safety with his card's values; Goals with Weights in (since v391 the Units & Time row) and Appearance; Privacy in a box of its own */
  __seed({ client: true, view: "client", c: SAM }); fns.resetAsked(); await __wait(150); fns.showSettings(); await __wait(300);
  { const box1 = $("meHealth").closest("ul"), box2 = $("meUnits").closest("ul"), box3 = $("mePrivacy").closest("ul");
    o.settings = { box1: rows(box1), box2: [...box2.children].filter(vis).map((li) => T(li.querySelector("span"))), goalsVal: T($("meGoalsVal")), box3: rows(box3), order: box1.compareDocumentPosition(box2) === 4 && box2.nextElementSibling === box3, choicesHere: !!$("vSettings").querySelector("#meChoices"), msg: vis($("barMsg")) }; }
  /* her Privacy page: the intro, her switches and their foot, her own line; a switch works there; Back, Settings */
  $("mePrivacy").click(); await __wait(300);
  o.priv = { shown: vis($("vMePrivacy")), title: T($("vMePrivacy").querySelector("h1")), back: T($("backLabel")), intro: T($("vMePrivacy").querySelector(".page-intro")), sw: ["meHealthSw", "meShareSw", "meZoneSw"].map((id) => [vis($(id)), $(id).getAttribute("aria-checked")]), foot: /Turning off Store health details/.test(T($("meChoicesFoot"))) && vis($("meChoicesFoot")), links: [...$("meChoicesFoot").querySelectorAll("a")].map((a) => a.getAttribute("href")), note: vis($("meHealthNote")) ? T($("meHealthNote")) : null, msg: vis($("barMsg")), stored: JSON.parse(localStorage.getItem("fiala.trainings.page") || "null"), backKey: fns.backKey() };
  $("meZoneSw").click(); await __wait(300); o.priv.zoneOn = $("meZoneSw").getAttribute("aria-checked");
  { const n = $("vMePrivacy").querySelector(".list-foot#meHealthNote"), f = $("meChoicesFoot"); o.priv.noteBelow = n.getBoundingClientRect().top >= f.getBoundingClientRect().bottom - 0.5; }
  $("back").click(); await __wait(500); o.priv.after = { settings: vis($("vSettings")), page: vis($("vMePrivacy")) };
  /* the values only when stored: no agreement, nothing shown */
  __seed({ client: true, view: "client", c: { ...SAM, choices: {} } }); fns.resetAsked(); await __wait(150); fns.showSettings(); await __wait(300);
  o.notStored = [T($("meHealthVal")), T($("meSafetyVal"))];
  /* his Settings: the box beginning with her two rows has no line over Appearance */
  __seed({ view: "clients" }); await __wait(150); fns.showSettings(); await __wait(300);
  { const li = $("themeSeg").closest("li"); o.his = { first: [...li.parentElement.children].filter(vis)[0] === li, line: getComputedStyle(li).borderTopWidth }; }
  /* his card: Weights in, lb | kg, second in the Goals box; a tap there changes her unit */
  __seed({ view: "client", c: SAM }); await __wait(150); $("meDisc").click(); await __wait(300);
  { const box = $("cardGoals").closest("ul"); o.card = { box: [...box.children].filter(vis).map((li) => T(li.querySelector("span"))), on: T($("unitSeg").querySelector("button.on")), units: !!$("cardUnits") };
    $("unitSeg").querySelector('button[data-unit="kg"]').click(); await __wait(300); o.card.after = { unit: maps.clients.get("c1").unit, on: T($("unitSeg").querySelector("button.on")), card: vis($("vClientCard")) }; }
  /* his Privacy page: her answer first, read only; Delete health details right under the line about it; the intro */
  maps.clients.get("c1").unit = "lb"; $("cardPrivacy").click(); await __wait(300);
  { const ids = ["cardPrivList", "cardHealthNote", "cardHealthDelRow", "cardShareList", "cardShareFoot"]; o.cardPriv = { intro: T($("privacyIntro")), first: rows($("cardPrivList"))[0], order: ids.every((id, k) => k === 0 || $(ids[k - 1]).compareDocumentPosition($(id)) === 4), del: vis($("cardHealthDelRow")), share: T($("cardShareVal")) }; }
  for (const [st, ch] of [["paper", { health: { state: "paper", at: "2026-11-30T18:00:00.000Z", by: "coach" } }], ["declined", { health: { state: "declined", at: "2026-11-30T18:00:00.000Z", by: "client" } }], ["none", {}], ["waiting", { health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } }]]) {
    maps.clients.set("c1", { ...maps.clients.get("c1"), choices: ch, ...(st === "waiting" ? { birthday: (new Date().getFullYear() - 15) + "-01-01" } : { birthday: "1991-03-14" }) }); fns.showSub("privacy", "card"); await __wait(150); o.cardPriv[st] = rows($("cardPrivList"))[0][1]; }
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(200);
  /* the shared pages' titles */
  o.titles = [T($("vHealth").querySelector("h1")), T($("vSafety").querySelector("h1"))];
  /* his workout: the long date, as hers, still his to tap; In person with "Session" */
  __seed({ view: "training", t: { inPerson: true, date: "2026-11-04" }, c: { plan: { id: "pk1", kind: "sessions", name: "10 sessions", size: 10, startedOn: "2026-11-01" } } }); await __wait(300);
  o.workout = { date: T($("tDate")), tap: !$("tDate").disabled, row: T($("bxText")) };
  fns.setPreview(true); i.set({ renderedTraining: null }); fns.render(); await __wait(300); o.workout.her = { date: T($("tDate")), row: T($("bxText")) }; fns.setPreview(false);
  /* New Client: Email, then Phone; Return goes from Email to Phone */
  __seed({ view: "clients" }); await __wait(100); fns.ncOpen(); await __wait(450);
  { const ins = [...$("ncBody").querySelectorAll("input.nc-in")].filter(vis).map((x) => x.id); o.nc = { order: ins.slice(0, 4), foot: $("ncFoot").previousElementSibling && $("ncFoot").previousElementSibling.id }; $("ncEmail").focus(); $("ncEmail").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await __wait(100); o.nc.next = document.activeElement && document.activeElement.id; }
  fns.ncClose(); await __wait(300);
  o.errs = errs; return o; })()`)) }), { width: 402, height: 874 });
