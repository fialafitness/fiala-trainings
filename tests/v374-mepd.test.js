// v374, her own Personal Details (his ask of 11 Dec 2026, "Yes put it on personal details as I told you way before", after the picture
// .claude/mockups/clients-top/DOB-client-personal.jpg): in the client's app the date of birth leaves its own box under the photo (v373) for a
// Personal Details page, the card's page in her app, opened by the first row of the box with Health details, Health & safety and Goals: her name,
// sign-in email and phone grey and read only (her coach changes them), her date of birth hers to change, with v373's wheel and rules (saved when the
// wheel closes or its page changes, Delete Date of Birth asks first, under 13 refused, paused). Back goes one step, to Settings. All fail on v373.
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
const pol = fs.readFileSync(new URL("../policies/privacy.md", import.meta.url), "utf8");
const page = html.slice(html.indexOf('<section id="vMePersonal"'), html.indexOf("</section>", html.indexOf('<section id="vMePersonal"')));
const settings = html.slice(html.indexOf('<section id="vSettings"'), html.indexOf("</section>", html.indexOf('<section id="vSettings"')));
const AGREED = { health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } };
const her = (sb, extra) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "sam@example.com", view: { name: "client", id: "c1" } }); maps.clients.set("c1", { id: "c1", name: "Sam Rivera", first: "Sam", last: "Rivera", email: "c3@example.com", phone: "3105550142", unit: "lb", birthday: "1991-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AGREED, ...(extra || {}) }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.setPreview(false); };

test("v374, her Personal Details: the markup: no date box of its own in her Settings; Personal Details first in the box with Health details; the page's rows, grey and with nothing to type in; the foot's words", () => {
  assert.ok(!html.includes('id="meDobList"') && !settings.includes('data-k="dob"'), "no lone date-of-birth box in her Settings");
  assert.ok(/<ul class="list settings-list client-only">\n      <li><button type="button" id="mePersonal"><span>Personal Details<\/span><span class="sub"><span class="chev">&rsaquo;<\/span><\/span><\/button><\/li>\n      <li><button type="button" id="meHealth">/.test(settings), "Personal Details › first, then Health details");
  assert.ok(page.length > 0, "her own page");
  const ids = ["mePdFirst", "mePdLast", "mePdEmail", "mePdPhone", "meDobRow"].map((id) => page.indexOf('id="' + id + '"'));
  assert.ok(ids.every((n, k) => n > 0 && (k === 0 || n > ids[k - 1])), "First name, Last name, Sign-in email, Phone, Date of birth, in that order");
  for (const [label, id] of [["First name", "mePdFirst"], ["Last name", "mePdLast"], ["Sign-in email", "mePdEmail"], ["Phone", "mePdPhone"]]) assert.ok(page.includes('<li><div class="srow vwrap"><span>' + label + '</span><span class="sub"><span class="val" id="' + id + '"></span></span></div></li>'), label + ": a grey value, no box to type in");
  assert.ok(!/<input|<textarea|<select|contenteditable/.test(page), "nothing to type in on her page");
  assert.ok(page.includes('<li class="hd-row" data-k="dob" id="meDobRow"><button type="button" aria-expanded="false"><span>Date of birth</span><span class="hd-val">Not set</span></button></li>'), "the date's row: v373's, a button that opens the wheel");
  assert.ok(page.includes('<p class="list-foot">Your coach changes your name, email and phone. You can change your date of birth.</p>'), "the foot's words (the approved picture)");
  assert.ok(!page.includes("chatSeg") && !page.includes("Messages via"), "no Messages via row");
});

test("v374, her Personal Details: opened from her Settings only, Back one step to Settings (its picture under the swipe), a redraw keeps it and repaints her values, a reload reopens it; never the coach's", async () => {
  try {
    const sb = makeSupabase(); her(sb); fns.showSettings(); fns.openSub("mepd", "settings", {});
    assert.deepStrictEqual(fns.settingsPage(), { open: "mepd", from: "settings" });
    assert.deepStrictEqual([$("vMePersonal").hidden, $("vSettings").hidden, $("backLabel").textContent], [false, true, "Settings"]);
    assert.deepStrictEqual([$("mePdFirst").textContent, $("mePdLast").textContent, $("mePdEmail").textContent, $("mePdPhone").textContent], ["Sam", "Rivera", "c3@example.com", "(310) 555-0142"], "her values, as her coach entered them");
    assert.strictEqual(fns.backKey(), "client/c1/////|settings|", "Back's picture is her Settings");
    assert.deepStrictEqual(JSON.parse(localStorage.getItem("fiala.trainings.page")), { open: "mepd", from: "settings" }, "a reload reopens it");
    maps.clients.set("c1", { ...maps.clients.get("c1"), name: "Samantha Rivera", first: "Samantha", phone: "", email: "" }); fns.render();
    assert.deepStrictEqual([$("vMePersonal").hidden, $("mePdFirst").textContent, $("mePdPhone").textContent, $("mePdEmail").textContent], [false, "Samantha", "Not set", "sam@example.com"], "a sync's redraw keeps the page and shows her coach's change (no email on her record: the one she signs in with)");
    await fns.goBackNow(); assert.deepStrictEqual([fns.settingsPage().open, $("vSettings").hidden, $("vMePersonal").hidden], ["settings", false, true], "Back: her Settings, one step");
    await fns.goBackNow(); assert.deepStrictEqual([fns.settingsPage(), $("vSettings").hidden], [{ open: false, from: false }, true], "then her page");
    assert.strictEqual(fns.showSub("mepd", "card"), false, "not from anywhere but her Settings");
    app.set({ clientMode: false, backend: fns.cloudBackend }); assert.strictEqual(fns.showSub("mepd", "settings"), false, "never in the coach's app (his card has its own Personal Details)");
  } finally { fns.leaveSettings(); quiet(); app.reset(); }
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(src.includes('mepd: () => showSub("mepd"),'), "the page a reload reopens");
  assert.ok(/const MSG_PAGES = new Set\(\[[^\]]*"mepd"[^\]]*\]\)/.test(src), "the Messages circle stays on it, as on her Settings");
});

test("v374, her Personal Details: the policy says where she changes or deletes her date of birth", () => {
  assert.ok(pol.includes("- **Correct it.** In Settings → Personal Details, change your date of birth. In Settings, change your health details,"), "Correct it");
  assert.ok(pol.includes("- **Delete it.** In Settings → Personal Details, delete your date of birth (Delete Date of Birth, under its wheel). In Settings, clear any Health & Safety entry or set Sex back to"), "Delete it");
  const built = fs.readFileSync(new URL("../privacy.html", import.meta.url), "utf8");
  assert.ok((built.match(/Settings → Personal Details/g) || []).length === 2, "the page built from it");
});

const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-mepd-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v374, her Personal Details in the real page (v374-mepd-probe.mjs, headless Chrome, a 375-point phone): her Settings, the page, the date saved from there (also when left with the wheel open), Delete asks first, under 13 refused, paused", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.settings, { lone: false, dobList: false, afterHero: true, rows: ["Personal Details", "Health Details", "Health & Safety"], msg: true }, "her Settings: no date box; Personal Details first under the photo (the match list: Goals moved down, the names as his card's)");
  assert.deepStrictEqual({ ...P.page, rows: null }, { shown: true, settings: true, title: "Personal Details", back: "Settings", msg: true, rows: null, foot: "Your coach changes your name, email and phone. You can change your date of birth.", inputs: 0, buttons: ["Date of birth"], grey: true, stored: { open: "mepd", from: "settings" }, backKey: "client/c1/////|settings|", footGap: 8 }, "the page (the foot 8 under the card, as on his Personal Details): " + JSON.stringify(P.page));
  assert.deepStrictEqual(P.page.rows.slice(0, 4), [["First name", "Sam"], ["Last name", "Rivera"], ["Sign-in email", "c3@example.com"], ["Phone", "(310) 555-0142"]], "name, email and phone: grey, read only");
  assert.ok(P.page.rows[4][0] === "Date of birth" && /^Mar 14, 1991 \(\d+\)$/.test(P.page.rows[4][1]), JSON.stringify(P.page.rows[4]));
  assert.deepStrictEqual(P.wheel, { open: true, under: true, del: true, page: true }, "the wheel right under her row, Delete Date of Birth under it");
  assert.deepStrictEqual({ ...P.saved, row: null }, { birthday: "1990-03-14", queued: true, stamped: true, row: null, wheel: false }, "a turn, then a tap on the row: the date kept, for her rule");
  assert.ok(/^Mar 14, 1990/.test(P.saved.row), P.saved.row);
  assert.deepStrictEqual(P.left, { before: "1991-03-14", birthday: "1989-03-14", queued: true, settings: true, pageHidden: true, wheel: false, second: { client: true, settingsHidden: true } }, "left with the wheel open: Back lands on Settings with the date kept; a second Back, her page");
  assert.deepStrictEqual(P.swiped, { birthday: "1988-03-14", settings: true }, "the swipe back's way out keeps it too");
  assert.deepStrictEqual(P.del, { title: "Delete Date of Birth?", text: "Your date of birth is deleted. You can enter it again at any time.", kept: "1991-03-14", after: null, row: "Not set" }, "Delete Date of Birth asks first: Cancel keeps it, Delete deletes it");
  assert.ok(/13 and up/.test(P.young.alerts) && P.young.birthday === "1991-03-14" && P.young.after === "1991-03-14", "under 13 refused, the date as it was: " + JSON.stringify(P.young));
  assert.deepStrictEqual(P.paused, { wheel: false, alert: "Access is paused", page: true }, "paused: nothing new stored, and she is told why");
  assert.deepStrictEqual(P.redraw, { first: "Samantha", phone: "Not set", shown: true }, "a sync's redraw shows her coach's change at once");
  assert.deepStrictEqual(P.long, { inside: true, oneLine: 1 }, "a long sign-in email stays inside its row");
  assert.deepStrictEqual(P.errs, [], "no errors");
});
