// v372, check round 2 (the Clients page redesign, on top of v371): the findings of reviewers A (logic and data) and B (what he sees), fixed.
// A-1 two devices' name edits both stand; A-2 a one-word client can be one word again; A-3 the Mac's keys and a slow click around the search;
// A-4 / B-2 / B-7 / B-4 the swipe back's pictures; A-5 an alert never closes New Client; B-1 Today's row shows part of the next circle; B-2d only
// paused clients; B-3 the pointer and the ring; B-5 / B-6 the keys up; B-8 the menu leaves cleanly; B-9 a wide window.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const coach = (sb, view = { name: "clients" }) => { stop(); app.reset(); localStorage.clear(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view, tab: "workouts", templateDraft: null }); };
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-r2-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const M = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-r2-mac-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

test("v372 (check round 2, A-1): the iPad changes the last name, the Mac (not synced since) the first: both stand, and the name is joined from them", async () => {
  const sb = makeSupabase(), C = "7f6e5d4c-1111-4a2b-9c8d-7e6f5a4b3c99"; coach(sb);
  sb.seed("ft_clients", C, { id: C, first: "Ava", last: "Example", name: "Ava Example", unit: "lb", email: "ava@example.com", notes: { log: [] } });
  try {
    await fns.syncDownNow(); await settle();
    const s = sb.tables.ft_clients.get(C); s.data.last = "Smith"; s.data.name = "Ava Smith"; s.updated_at = "2026-12-10T21:30:10.000Z";   // the iPad's save, landed
    app.set({ view: { name: "client", id: C } }); fns.showSub("personal", "card"); $("cFirst").value = "Eva"; $("cLast").value = "Example"; fns.setNameParts(); await settle();
    const d = sb.tables.ft_clients.get(C).data, c = maps.clients.get(C);
    assert.deepStrictEqual([d.first, d.last, d.name], ["Eva", "Smith", "Eva Smith"], "the server");
    assert.deepStrictEqual([c.first, c.last, c.name], ["Eva", "Smith", "Eva Smith"], "this device");
  } finally { stop(); fns.leaveSettings(); app.reset(); localStorage.clear(); }
});

test("v372 (check round 2, A-2): a one-word client: a stray letter typed in Last name can be taken out again (one word as Personal Details opened)", () => {
  const was = app.get().view; maps.clients.set("x9", { id: "x9", name: "Cher", unit: "lb" });
  try {
    app.set({ view: { name: "client", id: "x9" }, signedIn: true, clientMode: false }); fns.showSub("personal", "card");
    $("cFirst").value = "Cher"; $("cLast").value = "S"; fns.setNameParts(); assert.strictEqual(maps.clients.get("x9").name, "Cher S");
    $("cLast").value = ""; fns.setNameParts(); assert.deepStrictEqual([maps.clients.get("x9").name, maps.clients.get("x9").last], ["Cher", ""], "one word again");
    maps.clients.set("x8", { id: "x8", first: "Ava", last: "Smith", name: "Ava Smith", unit: "lb" }); app.set({ view: { name: "client", id: "x8" } }); fns.showSub("personal", "card");
    $("cFirst").value = "Ava"; $("cLast").value = ""; fns.setNameParts(); assert.strictEqual(maps.clients.get("x8").name, "Ava Smith", "a client with a last name as the page opened keeps needing one");
  } finally { maps.clients.delete("x9"); maps.clients.delete("x8"); fns.leaveSettings(); app.set({ view: was }); }
});

test("v372 (check round 2, A-5): the kept workout's alert waits while New Client is up, so nothing typed there is lost", async () => {
  const sb = makeSupabase(), C = "6b1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W = "8c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d"; coach(sb, { name: "client", id: C });
  const row = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
  const legs = (extra = {}) => ({ id: W, clientId: C, title: "Legs", date: "2026-11-25", createdAt: "2026-11-18T08:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r1", "1", "Back squat")], ...extra });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, legs(), { client_id: C });
  try {
    await fns.syncDownNow(); await settle();
    await sb.from("ft_trainings").update({ data: legs({ completedAt: "2026-11-25T18:20:00.000Z", completedBy: "client", rows: [row("r1", "1", "Back squat", { weights: ["100", "100", "100"], repsDone: ["10", "10", "10"], setsDone: 3, done: true })] }) }).eq("id", W);
    const p = fns.keptOnTap(W, null);                                    // his Delete: the read of the server's copy is out
    app.set({ view: { name: "clients" } }); fns.render();                // he goes to Clients and starts a new client meanwhile
    $("ncSheet").hidden = true; fns.ncOpen(); $("ncFirst").value = "Jamie"; $("ncFirst").dispatchEvent(new Event("input")); $("ncLast").value = "Santos"; $("ncLast").dispatchEvent(new Event("input"));
    const kept = await p; await settle(); await tick(500);
    assert.deepStrictEqual([kept, !!fns.ncState(), $("ncFirst").value], [true, true, "Jamie"], "New Client still up, what was typed in it");
    fns.ncClose(); await tick(900);
    assert.strictEqual(app.get().asking, true, "and the alert comes once the sheet is gone");
  } finally { stop(); try { fns.ncClose(); } catch (_) {} app.set({ view: { name: "clients" } }); app.reset(); localStorage.clear(); }
});

test("v372 (check round 2, B-1): Today's row shows part of the next circle whenever it scrolls (320 to 440 points, 6 and 12 clients today); five fit without scrolling from 390", () => {
  assert.deepStrictEqual(P.errors, []);
  for (const [w, byN] of Object.entries(P.pins)) for (const [n, r] of Object.entries(byN)) {
    if (r.scrolls) assert.ok(r.peek >= 12 && r.peek <= 50, w + " points, " + n + " today: part of the next circle in sight (" + r.peek + ", gap " + r.gap + ")");
    if (+n === 5 && +w >= 390) assert.strictEqual(r.scrolls, false, w + " points, 5 today: no sideways play");
  }
});

test("v372 (check round 2, A-4, B-2a, B-2b, B-7, B-4): the swipe back's pictures", () => {
  assert.deepStrictEqual(P.fieldCopy, { size: true, bg: true, border: true, ml: true, value: "jo" }, "the search's copy keeps the field's look (styled by class, its ids taken off)");
  assert.deepStrictEqual(P.pinsCopy, { live: 200, copy: 200 }, "Today's row where it was scrolled");
  assert.deepStrictEqual([P.onClient, P.fresh.top, P.fresh.y, P.landed.searching], ["client", "none", P.landed.y, true], "the home drawn fresh while words are typed: no top, the first row where Back lands it");
  assert.deepStrictEqual([P.emptyOn, P.emptyLeft], [true, { view: "client", on: false }], "an empty search ends before a row is left (pictured and landed in the page's own look)");
  assert.strictEqual(P.ncShot, true, "the new client's row is in the picture of the page left");
  assert.deepStrictEqual(P.onlyPaused, { none: true, words: "No workouts today", inactive: true }, "only paused clients: the words under Today too");
});

test("v372 (check round 2, A-3, B-3, B-9): his Mac: the hidden bar out of the Tab order while searching, Tab to the ✕ keeps the search, a slow press opens its row; the pointer and the ring; the row in the column", () => {
  assert.deepStrictEqual(M.errors, []);
  assert.deepStrictEqual(M.afterClick, { on: true, a: "cSearchIn" });
  assert.deepStrictEqual([M.tab1.a, M.tab1.on, M.tab1.ring], ["cSearchX", true, "solid rgb(111, 107, 153)"], "Tab: the ✕, the search still on, the app's ring");
  assert.strictEqual(M.tab2.on, false, "Tab again: out of the search, which ends (nothing typed), and the bar is back"); assert.ok(!(M.tab2.inHeader && M.tab2.on), "never into the bar while it is hidden");
  assert.strictEqual(M.shiftTab.inHeader, false, "Shift-Tab from the field never reaches the hidden bar");
  assert.strictEqual(M.headerAfter, false, "the bar takes keys again once the search ends");
  assert.deepStrictEqual(M.slowPress, { view: "client", id: "c1" }, "a press held 900 ms right after clicking into the empty search opens its row");
  assert.strictEqual(M.hover, "0.85", "the pill's halves dim under the pointer, as the bar's other buttons");
  assert.deepStrictEqual(M.edges.row, [M.edges.list[0] - 4, M.edges.list[1] + 4], "Today's row keeps to the page's column in a wide window (check round 3, C-3: 4 either side for a circle's ring)");
});

test("v372 (check round 2, B-5, B-6, B-2c, B-2f, B-8): the keys up keep the column and room for No Results; the circles' ring is never cut; a Mac's mouse gets the row's scroll bar; the menu's pages leave cleanly", () => {
  assert.ok(html.includes("html.cs-kb .csearch { left: max(8px, calc((100% - 680px) / 2 + 8px)); right: max(8px, calc((100% - 680px) / 2 + 8px));"), "keys up: the page's column (an iPad)");
  assert.ok(html.includes("html.cs-kb .cs-none:not([hidden]) { position: fixed;") && html.includes("-webkit-line-clamp: 3;"), "keys up: No Results in the room above the field (check round 3, C-5; clients-v372-r3.test.js measures it)");
  assert.ok(/\.cl-pins \{[^}]*margin: 14px -16px 0; padding: 4px 16px 4px; \}/.test(html), "4 points around the circles: the ring's 2 + 2 outside them stay in");
  assert.ok(html.indexOf("  .cl-pins::-webkit-scrollbar { display: none; }") < html.indexOf("@media (hover: hover) and (pointer: fine) { .cl-pins { scrollbar-width: thin; }"), "the Mac's scroll bar rule after the one it overrides");
  assert.ok(!/#cSearchIn \{/.test(html) && html.includes(".csearch .cs-field input { position: relative;"), "the field styled by class");
  assert.ok(src.includes('onPick: () => leaveClean(() => go({ name: "client", id: TEMPLATES_ID') && src.includes("onPick: () => leaveClean(() => $(id).click())"), "Templates, Settings, Catalog and Data leave once the page is drawn without the menu");
});
