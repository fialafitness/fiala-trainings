// v372, the Clients page redesign (his asks and picks of 10 Dec 2026, after the pictures in .claude/mockups/clients-top/: "the templates button and add
// client lets move it to the top bar right next to inbox ... the join pill ... dots button that will have options templates and add client", "first name
// last name email and number at least ... 2 different fields and both required", "on the bottom I want to have search bar to search through clients just
// like apple has it in messages and emails", "the big client and the below 15 clients is redundant", his picks B, inbox on the right, Today, Reorder in
// "…"). Every test here fails on v370, which has none of it.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

test("the search finds a client by the first letters of any word of the name, accents and capitals aside", () => {
  assert.strictEqual(typeof fns.csMatch, "function", "v372's search");
  const ws = (q) => fns.csFold(q).split(/\s+/).filter(Boolean);
  assert.deepStrictEqual(["jo", "le", "jordan lee", "le jo", "JOR"].map((q) => fns.csMatch("Jordan Lee", ws(q))), [true, true, true, true, true]);
  assert.deepStrictEqual(["or", "jl", "lee jordanx"].map((q) => fns.csMatch("Jordan Lee", ws(q))), [false, false, false], "a word's start, never its middle");
  assert.strictEqual(fns.csMatch("José Ortega", ws("jose")), true, "José by jose");
});

test("a name from before v372 shows as two boxes split at its first space; the boxes, once filled, are the name", () => {
  assert.deepStrictEqual(fns.nameParts({ name: "Mary Ann Lee" }), ["Mary", "Ann Lee"]);
  assert.deepStrictEqual(fns.nameParts({ name: "  Cher " }), ["Cher", ""]);
  assert.deepStrictEqual(fns.nameParts({ name: "Mary Ann Lee", first: "Mary Ann", last: "Lee" }), ["Mary Ann", "Lee"], "the boxes keep a first name of two words");
  assert.deepStrictEqual(fns.nameParts({ name: "Ava Smith", first: "Eva", last: "Example" }), ["Ava", "Smith"], "(check round 1, A1) parts that no longer make the name (an older app's rename, two devices merged) give way to the name shown everywhere");
});

test("Today: one circle a client, planned while anything is still to do, else finished, else skipped; empty workouts and other days are no circle", () => {
  const day = fns.today(), c = { id: "x1", name: "Pat Doe" }, T0 = (x) => x && { st: x.st, title: x.title };   // (v390 adds its time and when it was done: tests/workout-time-v390.test.js)
  maps.clients.set("x1", c);
  const W = (id, extra) => maps.trainings.set(id, Object.assign({ id, clientId: "x1", title: "Legs", date: day, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: id + "r", label: "1", name: "Squat", sets: 3 }] }, extra || {}));
  try {
    assert.strictEqual(fns.todayOf(c, day), null, "nothing dated today");
    W("y1", { rows: [], title: "" }); assert.strictEqual(fns.todayOf(c, day), null, "an empty workout");
    W("y2", { completedAt: new Date().toISOString(), completedBy: "client" }); assert.deepStrictEqual(T0(fns.todayOf(c, day)), { st: "done", title: "Legs" });
    W("y3", { title: "Pull", createdAt: "2026-11-02T10:00:00.000Z" }); assert.deepStrictEqual(T0(fns.todayOf(c, day)), { st: "plan", title: "Pull" }, "(check round 1, A9) one still to do: planned, named by it, never by the finished one");
    maps.trainings.get("y3").skippedAt = new Date().toISOString(); assert.deepStrictEqual(T0(fns.todayOf(c, day)), { st: "done", title: "Legs" }, "finished beats skipped, named by the finished one");
    maps.trainings.delete("y2"); assert.deepStrictEqual(T0(fns.todayOf(c, day)), { st: "skip", title: "Pull" });
    maps.trainings.get("y3").missed = true; assert.deepStrictEqual(T0(fns.todayOf(c, day)), { st: "miss", title: "Pull" }, "missed reads missed (the calendar's red ✕)");
  } finally { for (const k of ["y1", "y2", "y3"]) maps.trainings.delete(k); maps.clients.delete("x1"); }
});

test("the bar: the pill on his Clients page; Reorder gives its place to Done; nowhere else", () => {
  const was = app.get().view;
  try {
    app.set({ signedIn: true, clientMode: false });
    assert.deepStrictEqual([fns.barFor("clients").barPill, fns.barFor("clients").navDone], [true, false]);
    fns.setReordering(true); assert.deepStrictEqual([fns.barFor("clients").barPill, fns.barFor("clients").navDone], [false, true], "Reorder: Done alone at the right");
    fns.setReordering(false); assert.strictEqual(fns.barFor("client/c1").barPill, false, "not on a client's page");
  } finally { fns.setReordering(false); app.set({ view: was }); }
});

test("the markup: the pill last in the bar, the old page top gone, the search and New Client in the page, Personal Details' two boxes", () => {
  assert.match(html, /<div class="bar-pill" id="barPill" role="group" aria-label="Clients" hidden><button class="bp-half bp-more" id="barMore" type="button" aria-label="More" aria-haspopup="menu">/);
  for (const id of ["clientForm", "clientName", "tplCard", "clientBar", "clientCount", "reorderBtn", "cNameField"]) assert.ok(!html.includes('id="' + id + '"'), id + " is gone");
  for (const id of ["clTop", "clDate", "clTitle", "clPins", "cSearch", "cSearchIn", "cSearchX", "csNone", "ncSheet", "ncFirst", "ncLast", "ncEmail", "ncPhone", "ncOk", "cFirst", "cLast"]) assert.ok(html.includes('id="' + id + '"'), id);
  assert.ok(html.includes("  .bar-pill { position: relative; flex: none; display: inline-flex; align-items: stretch; width: 102px; height: 44px; border-radius: 22px;"), "Apple's measured pill");
  assert.ok(html.includes("  .csearch { position: fixed; z-index: 44; left: max(28px,"), "the search 28 from the sides");
});

test("in the browser: the pill and its menu, Today's circles, the search, Reorder from the menu, New Client and Personal Details", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.bar.pill, r.bar.inbox, r.bar.halves], [true, true, ["barMore", "barInbox"]]);
  assert.deepStrictEqual([Math.round(r.bar.box.w), Math.round(r.bar.box.h), Math.round(402 - r.bar.box.x - r.bar.box.w)], [102, 44, 16], "102 by 44, 16 in from the edge");
  assert.deepStrictEqual(r.old, { form: false, tpl: false, count: false, reorderBtn: false, foot: false, h1: ["Today"] });
  assert.deepStrictEqual([r.top.title, r.top.date, r.top.none], ["Today", true, false]);
  assert.deepStrictEqual(r.top.pins, ["plan|Alex|Legs|Alex, Legs, planned", "done|Sam|Upper body|Sam, Upper body, finished", "skip|Maya|Push|Maya, Push, skipped"], "list order; Jordan's empty workout is no circle");
  assert.deepStrictEqual(r.pinTap, { name: "client", id: "c1" }, "a circle opens that client");
  assert.deepStrictEqual([r.menu, r.menuSeps], [["Add Client", "Templates", "Reorder", "Settings", "Catalog", "Data"], 2]);
  assert.deepStrictEqual(r.menuNoCat, ["Add Client", "Templates", "Reorder", "Settings", "Data"], "(check round 1, A8) a page v370 hid stays out of the menu");
  assert.deepStrictEqual(r.flick, { on: false, focused: false }, "(check round 1, A7) a flick from the search bar scrolls, it opens nothing");
  assert.deepStrictEqual([Math.round(r.searchAt.h), Math.round(r.searchAt.x)], [48, 28], "48 tall, 28 in");
  assert.deepStrictEqual(r.jo, { names: ["Jordan Lee", "José Ortega"], bold: ["Jo", "Jo"], top: false });
  assert.deepStrictEqual([r.jose, r.multi, r.caps], [["José Ortega"], ["Jordan Lee"], ["José Ortega"]]);
  assert.deepStrictEqual(r.paused, { names: [], inactive: ["Grace Kim"], bar: true }, "a paused client is found too");
  assert.deepStrictEqual(r.none, { shown: true, words: "No Results for “zzz”", list: false });
  assert.deepStrictEqual(r.searching, { on: true, header: "0", x: true });
  assert.deepStrictEqual(r.ended, { on: false, value: "", rows: 5, none: false });
  assert.deepStrictEqual(r.shotPlain, { search: true, words: "", x: false, ids: 0 }, "(check round 1, B3) the swipe back's picture brings the search in with its page");
  assert.deepStrictEqual(r.shotSearch, { words: "jo", x: true, top: "none" }, "(B4) searching: its words, its ✕, no Today above the results");
  assert.deepStrictEqual(r.order, { done: true, pill: false, search: false, title: "Reorder", pins: false, grips: 5 });
  assert.deepStrictEqual(r.orderEnd, { pill: true, done: false, search: true, title: "Today" });
  assert.deepStrictEqual(r.nc0, { open: true, title: "New Client", ok: false, foot: "Your client signs in to the app with this email." });
  assert.deepStrictEqual([r.ncRows, r.ncExtras], [["ncFirst", "ncLast", "ncEmail", "ncPhone"], []], "the basic details only (his ask: no picture, no weights); v374 (the match list): email before phone, as Personal Details");
  assert.deepStrictEqual(r.nc1, { ok: false, foot: "Jamie signs in to the app with this email." }, "one name: the ✓ still waits");
  assert.deepStrictEqual(r.nc2, { ok: true });
  assert.deepStrictEqual(r.dup, { open: true, err: "Another client already uses this email." });
  assert.strictEqual(r.errRed, true, "(check round 1, B2) in red, never the foot note's grey");
  assert.deepStrictEqual(r.bad, { open: true, err: "That email doesn’t look complete." });
  assert.deepStrictEqual(r.saved, { closed: true, view: "client", onIt: true, rec: { first: "Jamie", last: "Santos", name: "Jamie Santos", email: "jamie.santos@example.com", phone: "(310) 555-0142", plan: null, unit: null }, dirty: true });
  assert.deepStrictEqual(r.pd, { first: "José", last: "Ortega", labels: ["First name", "Last name", "Sign-in email", "Phone"] });
  assert.deepStrictEqual(r.pdEmpty, { name: "José Ortega" }, "an emptied box stores nothing");
  assert.strictEqual(r.pdBack, "Ortega", "and comes back on leaving");
  assert.deepStrictEqual(r.pdSet, { first: "José Luis", last: "Ortega", name: "José Luis Ortega", card: "José Luis Ortega" });
});

test("(check round 1, A2) a client added with one word keeps one word: the first name alone renames it", () => {
  const was = app.get().view; maps.clients.set("x2", { id: "x2", name: "Cher", unit: "lb" });
  try {
    app.set({ view: { name: "client", id: "x2" }, signedIn: true, clientMode: false }); fns.showSub("personal", "card");   // (check round 2, A-2) one word as Personal Details opens
    document.getElementById("cFirst").value = "Cheryl"; document.getElementById("cLast").value = ""; fns.setNameParts();
    assert.deepStrictEqual([maps.clients.get("x2").name, maps.clients.get("x2").first], ["Cheryl", "Cheryl"]);
    maps.clients.set("x3", { id: "x3", name: "Ava Smith", unit: "lb" }); app.set({ view: { name: "client", id: "x3" } }); fns.showSub("personal", "card");
    document.getElementById("cFirst").value = "Ava"; document.getElementById("cLast").value = ""; fns.setNameParts();
    assert.strictEqual(maps.clients.get("x3").name, "Ava Smith", "a client with a last name keeps needing one");
  } finally { maps.clients.delete("x2"); maps.clients.delete("x3"); app.set({ view: was }); }
});

test("(check round 1, A3, A6) the search's words: never into the next sign-in; the swipe back's picture of a searching page has no bar", () => {
  try {
    app.set({ signedIn: true, clientMode: false }); fns.csSetQ("jo");
    assert.deepStrictEqual([fns.barFor("clients").brand, fns.barFor("clients").barPill], [false, false], "it lands with no bar");
    fns.showLogin(); assert.strictEqual(fns.csState().q, "", "signed out: no words left");
  } finally { fns.csSetQ(""); app.set({ signedIn: true }); }
});

test("(check round 1, A4, A5, B1) on his Mac: a click on a client right after clicking into the empty search opens it; Escape anywhere ends a search; the logo is never squeezed", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "clients-v372-mouse-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
  assert.strictEqual(r.error, undefined, r.error);
  assert.strictEqual(r.searching, true);
  assert.deepStrictEqual(r.opened, { name: "client", id: "c3" }, "Sam Rivera opened");
  assert.deepStrictEqual([r.kept, r.esc], [{ on: true, q: "jo" }, { on: false, q: "" }]);
  assert.deepStrictEqual(r.bar, { brandShrink: "0", statusSize: "13px" });
});

test("(check round 1, A10, B5) the bold covers the letters typed in any script; Reorder's title sits where every title does", () => {
  assert.deepStrictEqual([fns.csCut("\uAE40\uBBFC\uC218", fns.csFold("\uAE40")), fns.csCut("Jose\u0301", "jose"), fns.csCut("Jordan", "jo")], [1, 5, 2], "김 bolds one letter of 김민수; a decomposed é keeps its accent inside");
  assert.ok(html.includes("  body.cl-order #clTitle { margin-top: 20px; }"));
});
