// Run by about-v377.test.js: the About page in the real page (headless Chrome). His picks of 12 Dec 2026, after the pictures in
// .claude/mockups/client-brief/: Coaching's first tile is About ("About Alex" in his app, "About You" in hers), one page with the goals and Health & Safety,
// the Settings list he likes with the Coaching tiles' purple circle on every row and every line in full ("like icons"); her Settings and his card keep
// Goals and Health & Safety as they are ("in settings it stays as is"). Made-up people only.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => { const o = await p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
  const H = { limits: "Left knee: no deep lunges or jumping\\nLower back: no rounded lifts from the floor", conditions: "High blood pressure\\nAsthma, with hard exercise", medications: "Lisinopril 10 mg, every morning\\nAlbuterol inhaler, two puffs fifteen minutes before warming up for a hard session\\nSemaglutide, once a week", allergies: "Penicillin", emergency: "Sam Smith (husband) (310) 555-0137", doctor: "Dr. Priya Shah (310) 555-0110" };
  const vis = (id) => { const e = $(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(150); };
  const seed = async (c = {}, client = false) => { __seed({ client, view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: AG, goalWeek: 3, goals: "Ski all day in March\\nLose 10 lb by June", health: { ...H }, ...c } }); i.set({ tab: "notes" }); fns.render(); await __wait(250); await closeAlerts(); };
  const rows = () => [...$("vAbout").querySelectorAll("button.ab-row")].map((b) => ({ f: b.dataset.f, name: T(b.querySelector(".ab-two > span")), sub: b.querySelector(".ab-sub") ? b.querySelector(".ab-sub").textContent : null, val: b.querySelector(".ab-val") ? T(b.querySelector(".ab-val")) : null, off: b.disabled }));
  const row = (f) => $("vAbout").querySelector('button[data-f="' + f + '"]');
  const type = async (v) => { await __wait(400); $("textField").value = v; $("textField").dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); $("textOk").click(); await __wait(400); };
  /* his app: the tile, then the page */
  await seed(); { const t = $("tileGoals"); o.tile = { label: T(t.querySelector(".tw")), aria: t.getAttribute("aria-label"), card: !!t.querySelector(".ti svg rect"), target: !!t.querySelector(".ti svg circle[r='8.2']") }; t.click(); await __wait(400); }
  o.page = { shown: vis("vAbout"), others: ["vGoals", "vSafety", "vClient", "vClientCard"].filter(vis), title: T($("aboutTitle")), intro: T($("aboutIntro")), back: T($("backLabel")), msg: vis("barMsg"), rows: rows(),
    heads: [...$("vAbout").querySelectorAll(".kicker")].map(T), foot: T($("aboutFoot")), calls: [...$("vAbout").querySelectorAll(".call-disc")].map((a) => [a.getAttribute("href"), a.getAttribute("aria-label")]),
    preg: (() => { const s = $("vAbout").querySelector(".ios-switch"); return s ? { label: T(s.closest("li")), on: s.getAttribute("aria-checked"), off: s.disabled } : null; })(), icons: $("vAbout").querySelectorAll(".ab-ic").length,
    disc: (() => { const d = $("vAbout").querySelector(".ab-ic"), s = getComputedStyle(d); return { w: Math.round(d.getBoundingClientRect().width), round: s.borderRadius, fill: s.backgroundColor === __color("var(--brand-fill)") }; })(),
    stored: JSON.parse(localStorage.getItem("fiala.trainings.page") || "null") };
  { const B = (el) => el.getBoundingClientRect(); o.gaps = { goals: Math.round(B($("aboutTraining").previousElementSibling).top - B($("aboutGoals")).bottom), foot: Math.round(B($("aboutFoot")).top - B($("aboutTraining")).bottom), emergency: Math.round(B($("aboutEmergency").previousElementSibling).top - B($("aboutMedical")).bottom), policy: Math.round(B($("vAbout").querySelector(".list-foot a")).top - B($("aboutEmergency")).bottom) };
    const em = row("emergency").querySelector(".ab-sub"); o.phoneLine = { lines: Math.round(B(em).height / parseFloat(getComputedStyle(em).lineHeight)), text: em.textContent }; }   /* the lists apart from the headings under them, the number on a line of its own and never broken */
  { const subs = [...$("vAbout").querySelectorAll(".ab-sub")], meds = row("medications").querySelector(".ab-sub"), lh = parseFloat(getComputedStyle(meds).lineHeight);
    o.whole = { clamp: subs.map((u) => getComputedStyle(u).webkitLineClamp), hidden: subs.filter((u) => getComputedStyle(u).overflow === "hidden").length, medLines: Math.round(meds.getBoundingClientRect().height / lh) }; }
  /* the largest Text Size (the app's root font-size, 1.5 times): the lines keep their room and the circle stays on the first line (seen on the iOS 27.2 simulator: fixed 20 px lines squeezed together) */
  document.documentElement.style.fontSize = "24px"; await __wait(200);
  { const t = row("goals").querySelector(".ab-two > span"), u = row("goals").querySelector(".ab-sub"), ic = row("goals").querySelector(".ab-ic"), cs = getComputedStyle(u), ct = getComputedStyle(t), B = (el) => el.getBoundingClientRect();
    o.bigText = { sub: +(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2), title: +(parseFloat(ct.lineHeight) / parseFloat(ct.fontSize)).toFixed(2), iconOff: Math.round(Math.abs((B(ic).top + B(ic).height / 2) - (B(t).top + B(t).height / 2))) }; }
  document.documentElement.style.fontSize = ""; await __wait(200);
  /* a tap on Goals: the sheet the health rows use; Save keeps the words and the page shows them */
  row("goals").click(); await __wait(50); o.goalsSheet = { up: !$("textSheet").hidden, title: T($("textTitle")), lead: T($("textLead")), value: $("textField").value, ok: T($("textOk")) };
  await type("Ski all day in March\\nRun a 10K"); o.goalsSaved = { goals: maps.clients.get("c1").goals, up: !$("textSheet").hidden, row: row("goals").querySelector(".ab-sub").textContent, page: vis("vAbout"), dirty: maps.dirty.has("clients/c1") };
  /* Workouts a Week: today's sheet; Set shows the new number */
  row("week").click(); await __wait(400); o.week = { up: !$("goalSheet").hidden, num: T($("goalNum")) }; $("goalPlus").click(); await __wait(50); $("goalSet").click(); await __wait(300);
  o.weekSet = { goalWeek: maps.clients.get("c1").goalWeek, val: T(row("week").querySelector(".ab-val")), up: !$("goalSheet").hidden };
  /* a health row: Health & Safety's own sheet; Save shows it here */
  row("allergies").click(); await __wait(50); o.hSheet = { up: !$("textSheet").hidden, title: T($("textTitle")), lead: T($("textLead")), value: $("textField").value };
  await type("Penicillin\\nShellfish"); o.hSaved = { allergies: maps.clients.get("c1").health.allergies, row: row("allergies").querySelector(".ab-sub").textContent, page: vis("vAbout") };
  { const s = $("vAbout").querySelector(".ios-switch"); s.click(); await __wait(200); o.preg = { on: s.getAttribute("aria-checked"), stored: maps.clients.get("c1").health.pregnant === true, kept: $("vAbout").querySelector(".ios-switch") === s }; }
  /* a sync that changes the goals shows at once */
  maps.clients.set("c1", { ...maps.clients.get("c1"), goals: "Hike Whitney in August" }); fns.render(); await __wait(200); o.synced = { row: row("goals").querySelector(".ab-sub").textContent, shown: vis("vAbout") };
  /* Back: Coaching, where it was */
  $("back").click(); await __wait(500); o.back = { client: vis("vClient"), about: vis("vAbout"), tab: i.get().tab, tiles: vis("coachTiles"), stored: JSON.parse(localStorage.getItem("fiala.trainings.page") || "null") };
  /* his card keeps Goals and Health & Safety, each its own page as before */
  await seed(); fns.showClientCard(); await __wait(300);
  o.card = { goals: T($("cardGoals")), safety: T($("cardSafety")) }; $("cardGoals").click(); await __wait(300); o.card.goalsPage = { goals: vis("vGoals"), about: vis("vAbout") };
  $("back").click(); await __wait(400); $("cardSafety").click(); await __wait(300); o.card.safetyPage = { safety: vis("vSafety"), about: vis("vAbout") };
  /* nothing agreed yet: the goals as ever, the health rows greyed, Not set, no tap, the line under Training says why */
  await seed({ choices: { zone: AG.zone }, health: undefined }); $("tileGoals").click(); await __wait(400);
  o.waiting = { rows: rows().map((r) => [r.f, r.sub || r.val, r.off]), greyed: ["aboutGoals", "aboutTraining", "aboutMedical", "aboutEmergency"].map((k) => $(k).classList.contains("ab-off")), foot: T($("aboutFoot")), preg: $("vAbout").querySelector(".ios-switch").disabled, calls: $("vAbout").querySelectorAll(".call-disc").length,
    dim: getComputedStyle(row("limits")).opacity, swOpacity: getComputedStyle($("vAbout").querySelector(".ios-switch")).opacity };
  /* her app: About You, no call buttons, her words */
  await seed({}, true); o.herTile = T($("tileGoals").querySelector(".tw")); $("tileGoals").click(); await __wait(400); await closeAlerts();
  o.her = { shown: vis("vAbout"), title: T($("aboutTitle")), intro: T($("aboutIntro")), foot: T($("aboutFoot")), calls: $("vAbout").querySelectorAll(".call-disc").length, rows: rows().map((r) => [r.f, r.off]), back: T($("backLabel")) };
  row("goals").click(); await __wait(50); o.herSheet = { title: T($("textTitle")), lead: T($("textLead")) }; await type("Run a 5K"); o.herSaved = { goals: maps.clients.get("c1").goals, queued: !!maps.pendingProfile.get("c1") && maps.pendingProfile.get("c1").has("goals") };
  /* check round 1 (F1): goals of 260 emoji come back whole from About's Goals sheet, never cut in two (500 as the rule counts: code points) */
  await seed({ goals: "\u{1F3CB}".repeat(260) }); $("tileGoals").click(); await __wait(400); row("goals").click(); await __wait(450); $("textOk").click(); await __wait(400);
  o.emoji = { len: Array.from(maps.clients.get("c1").goals || "").length };
  await seed({ goals: "a" + "\u{1F3CB}".repeat(260) }); $("tileGoals").click(); await __wait(400); row("goals").click(); await __wait(450); $("textOk").click(); await __wait(400);
  o.emoji.lone = /[\ud800-\udbff](?![\udc00-\udfff])/.test(maps.clients.get("c1").goals || ""); o.emoji.len2 = Array.from(maps.clients.get("c1").goals || "").length;
  /* (F2) Workouts a Week set from the keys: the focus comes back on its row */
  await seed(); $("tileGoals").click(); await __wait(400); row("week").focus(); row("week").click(); await __wait(400); $("goalPlus").click(); await __wait(50); $("goalSet").click(); await __wait(300);
  o.weekFocus = (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.f) || (document.activeElement && document.activeElement.tagName);
  /* (F3) her app, health not answered yet: the rows look as they act (a tap asks her), nothing greyed */
  await seed({ choices: { zone: AG.zone } }, true); $("tileGoals").click(); await __wait(400); await closeAlerts();
  o.herAsk = { greyed: ["aboutTraining", "aboutMedical", "aboutEmergency"].map((k) => $(k).classList.contains("ab-off")), off: row("limits").disabled, dim: getComputedStyle(row("limits")).opacity };
  row("limits").click(); await __wait(700); o.herAsk.asked = !!document.querySelector(".hq-sheet"); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(400);
  /* (F4) a teen not asked yet: the line names the parent in both its sentences */
  await seed({ birthday: "2010-06-01", choices: { zone: AG.zone }, health: undefined }); $("tileGoals").click(); await __wait(400); o.teen = T($("aboutFoot"));
  /* (F5) a number written after a dot or a comma: the name's line ends with the name */
  await seed({ health: { ...H, emergency: "Sam Smith (husband) \u00b7 (310) 555-0137", doctor: "Dr. Priya Shah, 310-555-0110" } }); $("tileGoals").click(); await __wait(400);
  o.seps = [row("emergency").querySelector(".ab-sub").textContent, row("doctor").querySelector(".ab-sub").textContent];
  /* (R2-2) his app, details he can see but not change (saved before v316, not answered yet): shown at full strength, closed, as on Health & Safety */
  await seed({ choices: { zone: AG.zone, health: { state: "legacy", at: "2026-11-25T08:00:00.000Z", by: "client" } } }); $("tileGoals").click(); await __wait(400);
  o.legacy = { greyed: ["aboutTraining", "aboutMedical", "aboutEmergency"].map((k) => $(k).classList.contains("ab-off")), off: row("allergies").disabled, value: row("allergies").querySelector(".ab-sub").textContent, dim: getComputedStyle(row("allergies")).opacity, chev: getComputedStyle(row("allergies").querySelector(".chev")).display, title: getComputedStyle(row("allergies").querySelector(".ab-two > span")).color === __color("var(--label-off)"), preg: getComputedStyle($("abPregLabel")).color === __color("var(--label-off)") };
  /* (R2-3) a sync that draws About again while the goal sheet is up: closing it puts the focus back on the row drawn anew */
  await seed(); $("tileGoals").click(); await __wait(400); row("week").focus(); row("week").click(); await __wait(400);
  maps.clients.set("c1", { ...maps.clients.get("c1"), goals: "Changed on the phone" }); fns.render(); await __wait(200); $("goalX").click(); await __wait(300);
  o.syncFocus = { f: (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.f) || (document.activeElement && document.activeElement.tagName), up: !$("goalSheet").hidden };
  /* a child's records are never shown (SHUT_PAGES): a client under 13 whose parent has not agreed */
  fns.leaveSettings(); await seed({ birthday: "2018-05-01", email: "", phone: "", parent: { name: "Sam Smith", phone: "3105550100" }, choices: {}, goals: undefined, goalWeek: undefined, health: undefined }); o.child = { opened: fns.showSub("about", false), page: vis("vAbout") };
  fns.leaveSettings(); o.errs = errs; return o; })()`);
  /* check rounds 2 and 3 (R2-1, R3-1, R3-2), typed for real (CDP's text input, as a keyboard): the Goals sheet's own limit refuses what goes past it, keeps the end of the goals and keeps Undo; an emoji is never left in half */
  const J = (src) => p.evalJs(src), type = (text) => p.send("Input.insertText", { text });
  const open = (goals, caret) => J(`(async () => { const i = window.__i, $ = (id) => document.getElementById(id); __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", goals: ${JSON.stringify(goals)}, choices: { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" } } } }); i.set({ tab: "notes" }); i.fns.render(); await __wait(250);
    $("tileGoals").click(); await __wait(400); document.querySelector('#vAbout button[data-f="goals"]').click(); await __wait(450); const f = $("textField"); f.focus(); f.setSelectionRange(${caret}, ${caret}); return true; })()`);
  const read = () => J(`(() => { const f = document.getElementById("textField"); return { v: f.value, caret: f.selectionEnd }; })()`);
  const full = "A" + "b".repeat(498) + "Z", near = "c".repeat(490), one = "d".repeat(499), thumb = "\u{1F44D}\u{1F3FD}";
  await open(full, 1); await type("x"); const t1 = await read(); await type("hello world"); const t2 = await read();
  await open(near, 490); await type("xyz"); await type("0123456789"); const t3 = await read(); await J(`document.execCommand("undo")`); await J(`document.execCommand("undo")`); const t4 = await read();
  await open(one, 499); await type(thumb); const t5 = await read();
  await J(`(async () => { document.getElementById("textNo").click(); await __wait(300); return true; })()`);
  o.real = { typed: t1.v === full, pasted: t2.v === full, cut: t3.v.length, undone: t4.v === near, emoji: t5.v === one || t5.v === one + thumb, lone: /[\ud800-\udbff](?![\udc00-\udfff])/.test(t5.v) };
  return o; }, { width: 402, height: 874 });
