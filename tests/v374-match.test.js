// v374, the coach and client match list (his ask of 11 Dec 2026, "Make sure everywhere it can coach and client match ... What do we have so
// many differences ?"; "Build it" after the pictures in .claude/mockups/clients-top/: Match-1-her-settings.jpg, Match-2-your-card.jpg,
// Match-3-privacy.jpg). Her Settings: Personal Details, Health Details and Health & Safety (his card's names and values), Goals with Weights in
// and Appearance, her privacy switches on a Privacy page of their own with her own who-and-when line. His card: Weights in, lb | kg, in place of
// Units of Measure. His Privacy page: her answer first (Store health details), Delete health details right under its line, the intro naming
// sharing in an emergency. Words: the long date and "Session 5 of 10" in his look too (where it fits), New Client's Email before Phone, and
// "Settings → Privacy" in the app's words and both policies. All fail on v373. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const pol = fs.readFileSync(new URL("../policies/privacy.md", import.meta.url), "utf8"), hpol = fs.readFileSync(new URL("../policies/health-privacy.md", import.meta.url), "utf8");
const sec = (id) => html.slice(html.indexOf('<section id="' + id + '"'), html.indexOf("</section>", html.indexOf('<section id="' + id + '"')));
const AT = "2026-11-30T18:00:00.000Z";
/* A moment is read on the reader's clock (main.js's longDate): AT is Nov 30 in Los Angeles and Dec 1 from UTC+6 on, so the day is worked out here as
   the app does, never written as Los Angeles's (the whole suite failed in Tokyo, Sydney and Kiritimati, 17 Dec 2026; no test may depend on the zone). */
const ON = new Date(AT).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const her = (sb, extra) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "sam@example.com", view: { name: "client", id: "c1" } }); maps.clients.set("c1", { id: "c1", name: "Sam Rivera", first: "Sam", last: "Rivera", unit: "lb", choices: { health: { state: "agreed", at: AT, by: "client" } }, ...(extra || {}) }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.setPreview(false); };

test("v374 match list: the markup: her Settings (three boxes as his card), her Privacy page, his card's Weights in, no Units of Measure page, his Privacy page's order, the pages' titles, New Client's order", () => {
  const st = sec("vSettings"), mp = sec("vMePrivacy"), card = sec("vClientCard"), priv = sec("vPrivacy");
  assert.ok(/<ul class="list settings-list client-only">\n      <li><button type="button" id="mePersonal">[^\n]*\n      <li><button type="button" id="meHealth"><span>Health Details<\/span><span class="sub"><span class="val" id="meHealthVal"><\/span>[^\n]*\n      <li><button type="button" id="meSafety"><span>Health &amp; Safety<\/span><span class="sub"><span class="val" id="meSafetyVal"><\/span>[^\n]*\n    <\/ul>/.test(st), "Personal Details, Health Details, Health & Safety: one box, his card's names, with values");
  assert.ok(/<ul class="list settings-list">\n      <li class="client-only"><button type="button" id="meGoals">[^\n]*\n      <li class="client-only"><button type="button" id="meUnits"><span>Units &amp; Time<\/span>/.test(st), "Goals first in the box with Weights in (since v391 the Units & Time row) and Appearance");
  assert.ok(st.indexOf('id="themeSeg"') < st.indexOf('id="mePrivacy"') && st.indexOf('id="mePrivacy"') < st.indexOf('id="meEmail"') && !st.includes('id="meChoices"') && !st.includes('id="meChoicesFoot"'), "Privacy ›, a box of its own after Weights in and Appearance; the switches leave Settings");
  assert.ok(mp.includes('<h1 class="pagetitle">Privacy</h1>') && mp.includes('<p class="page-intro">Your choices about health details, sharing in an emergency and your time zone.</p>') && mp.indexOf('id="meChoices"') > 0 && mp.indexOf('id="meChoicesFoot"') > mp.indexOf('id="meChoices"') && mp.indexOf('id="meHealthNote"') > mp.indexOf('id="meChoicesFoot"'), "her Privacy page: the intro, the switches, their foot, her own line");
  assert.ok(!html.includes('id="vUnits"') && !html.includes('id="cardUnits"') && !html.includes("Units of Measure"), "no Units of Measure page or row");
  assert.ok(/<li><button type="button" id="cardGoals">[^\n]*\n        <li><div class="srow wrap"><span>Weights In<\/span><div class="seg" id="unitSeg" role="radiogroup" aria-label="Weights In">/.test(card), "his card: Weights in, lb | kg, right under Goals");
  { const ids = ['id="cardPrivList"', 'id="cardStoreRow"', 'id="cardMinor"', 'id="cardHealthNote"', 'id="cardHealthDelRow"', 'id="cardShareList"', 'id="cardShareFoot"', 'id="cardZoneList"'].map((x) => priv.indexOf(x)); assert.ok(ids.every((n, k) => n > 0 && (k === 0 || n > ids[k - 1])), "his Privacy page: her answer first, Under 18, the line, Delete health details, then sharing in an emergency and the time zone: " + ids); }
  assert.ok(sec("vHealth").includes("<h1>Health Details</h1>") && sec("vSafety").includes("<h1>Health &amp; Safety</h1>"), "the shared pages' titles, as the rows");
  { const nc = html.slice(html.indexOf('id="ncBody"'), html.indexOf('id="ncFoot"')); assert.ok(nc.indexOf('id="ncEmail"') < nc.indexOf('id="ncPhone"') && nc.indexOf('id="ncPhone"') < nc.indexOf('id="ncDobRow"') && /id="ncEmail"[^>]*enterkeyhint="next"/.test(nc) && /id="ncPhone"[^>]*enterkeyhint="done"/.test(nc), "New Client: Email, Phone, Date of birth, as Personal Details"); }
  assert.ok(/body:not\(\.client\) \.settings-list li\.client-only:first-child \+ li\.client-only \+ li \{ border-top: 0; \}/.test(html), "his Settings: no line over Appearance where her two rows are hidden");
});

test("v374 match list: her Privacy page opens from her Settings only, Back one step, a redraw and a reload keep it; the Units of Measure page is gone", async () => {
  try {
    const sb = makeSupabase(); her(sb); fns.showSettings(); fns.openSub("mepriv", "settings", {});
    assert.deepStrictEqual([fns.settingsPage(), $("vMePrivacy").hidden, $("vSettings").hidden, $("backLabel").textContent, fns.backKey()], [{ open: "mepriv", from: "settings" }, false, true, "Settings", "client/c1/////|settings|"]);
    assert.deepStrictEqual(JSON.parse(localStorage.getItem("fiala.trainings.page")), { open: "mepriv", from: "settings" }, "a reload reopens it");
    fns.render(); assert.strictEqual($("vMePrivacy").hidden, false, "a sync's redraw keeps it");
    await fns.goBackNow(); assert.deepStrictEqual([fns.settingsPage().open, $("vSettings").hidden, $("vMePrivacy").hidden], ["settings", false, true], "Back: her Settings");
    assert.strictEqual(fns.showSub("mepriv", "card"), false); app.set({ clientMode: false, backend: fns.cloudBackend }); assert.strictEqual(fns.showSub("mepriv", "settings"), false, "never in his app");
    app.set({ view: { name: "client", id: "c1" } }); assert.strictEqual(fns.showSub("units", "card"), false, "no Units of Measure page");
  } finally { fns.leaveSettings(); quiet(); app.reset(); }
  assert.ok(src.includes('mepriv: () => showSub("mepriv"),') && /const MSG_PAGES = new Set\(\[[^\]]*"mepriv"[^\]]*\]\)/.test(src) && !/const MSG_PAGES = new Set\(\[[^\]]*"units"/.test(src), "the reload's map, the Messages circle; no units page");
});

test("v374 match list: his Privacy page's first row in his Share row's words; her own line in the second person, the card's cases", () => {
  const c = (ch, extra) => ({ id: "x", name: "Sam Rivera", first: "Sam", unit: "lb", choices: ch, ...(extra || {}) });
  const Y = new Date().getFullYear();
  assert.deepStrictEqual([
    fns.storeWords(c({ health: { state: "agreed", at: AT, by: "client" } })), fns.storeWords(c({ health: { state: "paper", at: AT, by: "coach" } })), fns.storeWords(c({ health: { state: "declined", at: AT, by: "client" } })),
    fns.storeWords(c({})), fns.storeWords(c({ health: { state: "legacy", at: AT } })), fns.storeWords(c({ health: { state: "agreed", at: AT, by: "client" } }, { birthday: (Y - 15) + "-01-01" }))],
    ["Agreed", "Paper Form", "Not Agreed", "Not Asked Yet", "Not Asked Yet", "Waiting for a Parent"]);
  assert.deepStrictEqual([
    fns.meHealthNote(c({ health: { state: "agreed", at: AT, by: "client" } })),
    fns.meHealthNote(c({ health: { state: "agreed", at: AT, by: "client", parent: { name: "Jane Smith", at: AT } } }, { birthday: (Y - 15) + "-01-01" })),
    fns.meHealthNote(c({ health: { state: "paper", at: AT, by: "coach" } })),
    fns.meHealthNote(c({ health: { state: "declined", at: AT, by: "client" } })),
    fns.meHealthNote(c({ health: { state: "declined", at: AT, by: "parent" } })),
    fns.meHealthNote(c({ health: { state: "declined", at: AT, by: "coach" } })),
    fns.meHealthNote(c({})),
    fns.meHealthNote(c({ health: { state: "agreed", at: AT, by: "client" } }, { birthday: (Y - 15) + "-01-01", paused: true }))],
    ["You agreed in the app · " + ON, "You and Jane Smith (parent) agreed · " + ON, "You signed a paper form · " + ON, "You chose not to store health details.", "A parent or guardian chose not to store your health details.", "Your health details were deleted on request · " + ON, "You haven’t answered yet.", "Waiting for a parent or guardian to agree. Access is paused, so the app doesn’t ask."]);
});

test("v374 match list: the words send her to Settings → Privacy, in the app and in both policies", () => {
  her(makeSupabase(), { choices: { health: { state: "declined", at: AT, by: "client" } } });
  try {
    assert.strictEqual(fns.healthLockLine(maps.clients.get("c1")), "You chose not to store health details. Turn it on in Settings → Privacy.");
    maps.clients.get("c1").paused = true; maps.clients.get("c1").choices = { health: { state: "agreed", at: AT, by: "client" } }; maps.clients.get("c1").sex = "male";
    assert.strictEqual(fns.healthLockLine(maps.clients.get("c1")), "Your coach has paused your access, so these can’t change now. To delete them, turn off Store Health Details in Settings → Privacy.");
  } finally { quiet(); app.reset(); }
  for (const w of ["turn off Store Health Details in Settings \\u2192 Privacy, which deletes them.", "You can change this anytime in Settings \\u2192 Privacy.\"]", "\\u2019s Settings \\u2192 Privacy deletes them.", " can share it again in Settings \\u2192 Privacy\""]) assert.ok(src.includes(w), w);
  assert.ok(!/in Settings\."\]|Store Health Details in Settings[.,]/.test(src.replace(/Settings \\u2192 Privacy/g, "")), "no word left sending her to Settings for a switch");
  for (const w of ["with the Share in an Emergency switch in Settings → Privacy:", "turn off Store Health Details in Settings → Privacy, which is as easy as agreeing", "with the Share Time Zone with Coach switch in Settings → Privacy (while", "Either of you can turn it off in Settings → Privacy;", "Turn off Store Health Details in Settings → Privacy on your phone,", "in Settings → Privacy, turn off Store Health Details to delete all your health details.", "Share Time Zone with Coach in Settings → Privacy, or remove your photo.", "- **Health Details:** your sex, height and body weight", "- **Health & Safety:** your injuries"]) assert.ok(pol.includes(w), w);
  for (const w of ["under Health Details and Health & Safety, where you can see and change them.", "Turning off Store Health Details in Settings → Privacy withdraws your consent"]) assert.ok(hpol.includes(w), w);
  const built = fs.readFileSync(new URL("../privacy.html", import.meta.url), "utf8"); assert.ok(built.includes("Settings → Privacy"), "the page built from it");
});

const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-match-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v374 match list in the real page (v374-match-probe.mjs): her Settings and Privacy page, his Settings, his card's Weights in, his Privacy page, his workout's date and row, New Client", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.settings, { box1: [["Personal Details", null], ["Health Details", "5′ 10″ · 172 lb"], ["Health & Safety", "Left knee"]], box2: ["Goals", "Units & Time", "Appearance"], goalsVal: "3 a week", box3: [["Privacy", null]], order: true, choicesHere: false, msg: true }, "her Settings: " + JSON.stringify(P.settings));
  assert.deepStrictEqual({ ...P.priv, links: null }, { shown: true, title: "Privacy", back: "Settings", intro: "Your choices about health details, sharing in an emergency and your time zone.", sw: [[true, "true"], [true, "true"], [true, "false"]], foot: true, links: null, note: "You agreed in the app · " + ON, msg: true, stored: { open: "mepriv", from: "settings" }, backKey: "client/c1/////|settings|", zoneOn: "true", noteBelow: true, after: { settings: true, page: false } }, "her Privacy page: " + JSON.stringify(P.priv));
  assert.deepStrictEqual(P.priv.links, ["privacy.html", "health-privacy.html"], "the foot's two policies");
  assert.deepStrictEqual(P.notStored, ["", ""], "no values while nothing is stored");
  assert.deepStrictEqual(P.his, { first: true, line: "0px" }, "his Settings: Appearance first, no line over it");
  assert.deepStrictEqual(P.card, { box: ["Goals", "Weights In"], on: "lb", units: false, after: { unit: "kg", on: "kg", card: true } }, "his card: " + JSON.stringify(P.card));
  assert.deepStrictEqual(P.cardPriv, { intro: "Sam’s choices about health details, sharing in an emergency and their time zone.", first: ["Store Health Details", "Agreed"], order: true, del: true, share: "Allowed", paper: "Paper Form", declined: "Not Agreed", none: "Not Asked Yet", waiting: "Waiting for a Parent" }, "his Privacy page: " + JSON.stringify(P.cardPriv));
  assert.deepStrictEqual(P.titles, ["Health Details", "Health & Safety"]);
  const nov4 = "Wednesday, Nov 4" + (new Date().getFullYear() === 2026 ? "" : ", 2026"); assert.deepStrictEqual([P.workout.date, P.workout.tap, P.workout.her.date], [nov4, true, nov4], "the long date in his look too, still his to tap (another year's with its year)");
  assert.ok(/^In Person · Session \d+ of 10$/.test(P.workout.row) && /^In Person · Session \d+ of 10$/.test(P.workout.her.row), JSON.stringify(P.workout));
  assert.deepStrictEqual(P.fits.map((f) => [f.w, /Session/.test(f.text), f.cut]), [[320, false, false], [402, true, false]], "a 320-point phone: the count alone, never cut; a 402: Session: " + JSON.stringify(P.fits));
  assert.deepStrictEqual(P.nc, { order: ["ncFirst", "ncLast", "ncEmail", "ncPhone"], foot: "ncParentList", next: "ncPhone" }, "New Client: " + JSON.stringify(P.nc));
  assert.deepStrictEqual(P.errs, [], "no errors");
});
