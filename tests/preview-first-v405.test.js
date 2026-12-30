// The owner's ask, 29 Dec 2026: "now when we click on a workout from calendar it opens in preview.. can I have it to open in preview oven from today
// and up next ... if the workout has nothing logged in it opens in preview ... if it has at least one set logged it opens as today in progress etc",
// and his "Agree with everything" to the rest: in the client's app and in both of the coach's views, Today, Up next and Missed; a workout with a set
// logged (In progress, Unfinished, a missed one with a set in it) opens itself on its current exercise, as before (v397); one with no exercise in it
// yet opens itself, to be filled. The calendar, the swipes, the menus, History and the coach's circles as they were: the tests of those run on v404
// too, where the ones on the new tap fail. The real page is preview-first-v405-probe.mjs's, in headless Chrome; made-up people only.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app, $ = (id) => document.getElementById(id);
const run = (args) => new Promise((done) => execFile(process.execPath, [path.join(here, "preview-first-v405-probe.mjs"), ...args.split(" ")], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const [tapClient, tapCoach, tapCview, mac] = await Promise.all(["tap client", "tap coach", "tap cview", "mac coach"].map(run)), [tabClient, tabCoach, sameClient, sameCoach, sameCview] = await Promise.all(["tab client", "tab coach", "same client", "same coach", "same cview"].map(run));
const [backClient, backCoach, backHome, newsClient, newsCoach, newsCview] = await Promise.all(["back client", "back coach", "back client home", "news client", "news coach", "news cview"].map(run));
const [overClient, overCoach, slidClient, slidCoach] = await Promise.all(["over client", "over coach", "slid client", "slid coach"].map(run)), [busy, refused] = await Promise.all(["busy coach", "refused coach"].map(run));
const scene = (o) => { assert.ok(o && !o.error, (o && o.error) || "the scene ran"); return o; };
const VIEWS = [["the client's app", tapClient, "client"], ["Coach view", tapCoach, "coach"], ["Client view", tapCview, "client"]];
const FIRST = { today: "todayList", next: "nextList", folded: "nextList", missed: "missList", "missed under the fold": "missList", typed: "todayList", "taken back since": "todayList" };   // nothing logged
const BEGUN = { going: ["todayList", "3"], "warm-up only": ["todayList", "w"], ahead: ["todayList", "1"], unfinished: ["partList", "3"], "missed, a set in it": ["missList", "w"], "a set since": ["todayList", "w"] };   // a set in it, and the exercise it stands on

test("nothing logged: a tap on the workout in Today, Up next (folded away too) and Missed (under its fold too) opens its preview, the page behind where it was; a weight typed without a set is nothing logged; in the client's app and in both of the coach's views", () => {
  for (const [who, o] of VIEWS) { scene(o); for (const [k, list] of Object.entries(FIRST)) { const x = o[k], say = who + ", " + k + ": " + JSON.stringify(x); assert.strictEqual(x.on, list, say); assert.deepStrictEqual([x.open.at, x.open.preview, x.open.still, x.open.y, x.open.sets], ["client", "Upper body, Start Workout", true, x.was.y, x.was.sets], say); } }
});

test("its Start workout goes into the workout, at its top, nothing logged by the way; Back is the client's page where it was, one step, the preview gone", () => {
  for (const [who, o, look] of VIEWS) { scene(o); for (const k of Object.keys(FIRST)) { const x = o[k], say = who + ", " + k + ": " + JSON.stringify(x); assert.deepStrictEqual([x.go.at, x.go.look, x.go.preview, x.go.y, x.go.sets], ["training x", look, "", 0, x.was.sets], say); assert.deepStrictEqual([x.back.at, x.back.preview, x.back.y], ["client", "", x.was.y], say); } }
});

test("a set logged, a warm-up's too: the tap opens the workout itself on its current exercise, right under the top bar, as before: In progress, one begun ahead of its day, Unfinished, a missed one with a set in it; Back is the page where it was", () => {
  for (const [who, o, look] of VIEWS) { scene(o); for (const [k, [list, key]] of Object.entries(BEGUN)) { const x = o[k], say = who + ", " + k + ": " + JSON.stringify(x); if (k !== "a set since") assert.strictEqual(x.on, list, say); assert.deepStrictEqual([x.open.at, x.open.look, x.open.preview, x.open.top, x.open.sets, x.go], ["training x", look, "", key + " 12", x.was.sets, undefined], say); assert.deepStrictEqual([x.back.at, x.back.y], ["client", x.was.y], say); } }
});

test("a new workout with no exercise in it yet opens itself, to be filled, as before", () => {
  for (const [who, o, look] of VIEWS) { const x = scene(o).empty; assert.deepStrictEqual([x.open.at, x.open.look, x.open.preview, x.back.at], ["training x", look, "", "client"], who + ": " + JSON.stringify(x)); }
});

test("on a Mac: a click or Enter on the row opens the preview, a double click too, starting nothing and logging nothing; Escape, and the browser's own Back, give the keyboard its place on the row back, Enter on Start workout goes in; a workout with sets logged opens itself by each of them", () => {
  const { today: a, going: b } = scene(mac), prev = (x) => [x.at, x.preview, x.sets], own = (x) => [x.at, x.preview, x.top, x.sets];
  for (const k of ["click", "double", "enter"]) { assert.deepStrictEqual(prev(a[k]), ["client", "Upper body, Start Workout", 0], k + ": " + JSON.stringify(a[k])); assert.deepStrictEqual(own(b[k]), ["training x", "", "3 12", 11], k + ": " + JSON.stringify(b[k])); }
  assert.deepStrictEqual([prev(a.slow), a.past, prev(a.beside), own(b.slow)], [["client", "Upper body, Start Workout", 0], true, ["client", "", 0], ["training x", "", "3 12", 11]], "(check round 1) a slow double click on the row's arrow, which stands past the card's edge: its second click does not close the card it opened; one click there does: " + JSON.stringify([a.slow, a.beside, b.slow]));
  assert.strictEqual(a.inside, true, "the keyboard is in the preview"); for (const k of ["escape", "back"]) assert.deepStrictEqual([a[k].at, a[k].preview, a[k].focus], ["client", "", "x"], k + ": " + JSON.stringify(a[k])); assert.deepStrictEqual(own(a.start), ["training x", "", "w 180", 0].map((v, k) => (k === 2 ? a.start.top : v)));
});

test("in a phone's own browser, its month open: the preview comes up over the page as it is, the month still open, from a tap and from the lifted row of a touch and hold alike (its menu gone); one begun opens itself, the month folded as the page is left, as before", () => {
  for (const [who, o] of [["the client's app", tabClient], ["Coach view", tabCoach]]) {
    const { today: a, going: b } = scene(o), say = who + ": " + JSON.stringify(o); assert.deepStrictEqual([a.month, b.month, a.menu, b.menu], [true, true, true, true], say);
    for (const x of [a.tap, a.lifted]) assert.deepStrictEqual([x.at, x.preview, x.month], ["client", "Upper body, Start Workout", true], say);
    assert.strictEqual(a.go, "training x", say); assert.strictEqual(a.lifted.menu, false, say);
    for (const x of [b.tap, b.lifted]) assert.deepStrictEqual([x.at, x.preview, x.month], ["training y", "", false], say); assert.strictEqual(b.lifted.menu, false, say);
  }
});

test("as they were: the calendar's workout opens its preview, begun or not; so does Preview in the touch and hold's menu and in a missed workout's \u2026; a workout in History opens itself and Back is History; the coach's circle opens the client's page", () => {
  for (const [who, o] of [["the client's app", sameClient], ["Coach view", sameCoach], ["Client view", sameCview]]) {
    scene(o); const say = (k) => who + ", " + k + ": " + JSON.stringify(o[k]), at = (k) => [o[k].at, o[k].preview];
    assert.deepStrictEqual(at("chip x"), ["client", "Upper body, Start Workout"], say("chip x")); assert.deepStrictEqual(at("chip y"), ["client", "Lower body, Continue Workout"], say("chip y"));
    assert.deepStrictEqual(at("hold"), ["client", "Upper body, Start Workout"], say("hold")); assert.deepStrictEqual(at("holdGoing"), ["client", "Lower body, Continue Workout"], say("holdGoing")); assert.deepStrictEqual(at("dots"), ["client", "Push day, Start Workout"], say("dots"));
    assert.deepStrictEqual([o.hist.at, o.hist.preview, o.histBack], ["training f", "", "history"], say("hist")); if (o.circle) assert.deepStrictEqual(at("circle"), ["client", ""], say("circle"));
  }
  assert.ok(sameCoach.circle && sameCview.circle, "the coach's circles were tapped");
});

// ---- check rounds 1 and 2 (29 Dec 2026): what the workout's own page had done as it opened, and the preview now does ----
// d: the page's own steps (none on a client's first page, one on the coach's: he came from Clients). A place on the browser's own list: the app opens on the second (1), the page before it is not the app
const PHONES = [["the client's app", backClient, overClient, 0], ["Coach view", backCoach, overCoach, 1]];
const is = (x) => [x.at, x.preview, x.still, x.over, x.depth, x.step, x.place], page = (d) => ["client", "", false, "", d, d, d + 1], up = (d, over = "", name = "Upper body, Start Workout") => ["client", name, true, over, d + 1, d + 1, d + 2], own = (d, id, over = "") => ["training " + id, "", false, over, d + 1, d + 1, d + 2];
const CLIENTS = ["clients", "", false, "", 0, 0, 1];
test("the phone's own Back (an Android phone's, a browser's), pressed as a hand presses it, closes the preview, the page under it where it was, and the next Back is that page's own, however the preview was left before it: by Back, its cross, Start workout and back, a workout begun, a sync's redraw under it, time after time", () => {
  for (const [who, o, , d] of PHONES) {
    scene(o); const say = (k) => who + ", " + k + ": " + JSON.stringify(o[k]); assert.deepStrictEqual(is(o.was), page(d), say("was")); for (const k of ["up", "redrawn"]) assert.deepStrictEqual(is(o[k]), up(d), say(k));
    for (const k of ["back", "cross", "goBack", "begunBack", "redrawnBack", "often"]) { assert.deepStrictEqual(is(o[k]), page(d), say(k)); if (d) assert.deepStrictEqual(is(o[k + " then"]), CLIENTS, say(k + " then")); }
    assert.deepStrictEqual([is(o.go), is(o.begun)], [own(d, "x"), own(d, "y")], say("go")); assert.ok(o.often.held <= o.was.held + 1, "no steps pile up: " + JSON.stringify([o.was, o.often]));
  }
  assert.deepStrictEqual(is(backCoach.twice), CLIENTS, "two Backs in a hurry: the preview, then the page: " + JSON.stringify(backCoach.twice)); assert.deepStrictEqual(backClient.last, { at: "out of the app", place: 0, held: backClient.often.held }, "a client's first page has no Back of its own: it leaves the app, as before");
});

test("something over the preview goes first or waits, and Back never leaves the app under it: a menu closes, the preview stays; the days and an alert wait for their own answer, however often Back is pressed; the same on the workout's own page (until v405 a browser's second Back left the app, the sheet still up), and from the calendar's preview", () => {
  for (const [who, , o, d] of PHONES) {
    scene(o); const say = (k) => who + ", " + k + ": " + JSON.stringify(o[k]), all = (keys, want) => { for (const k of keys) assert.deepStrictEqual(is(o[k]), want, say(k)); };
    all(["menu"], up(d, "menu")); all(["menuBack", "daysShut", "chip"], up(d)); all(["days", "daysBack", "daysBack2"], up(d, "datePick"));
    if (d) { all(["alert", "alertBack", "alertBack2"], up(d, "alert", "Upper body, Continue Workout")); all(["alertShut"], up(d, "", "Upper body, Continue Workout")); }
    all(["own", "ownMenuBack", "ownShut"], own(d, "x")); all(["ownMenu"], own(d, "x", "menu")); all(["ownDays", "ownDaysBack", "ownDaysBack2"], own(d, "x", "datePick"));
    for (const k of ["menuBack2", "daysBack3", "chipBack", "ownBack", ...(d ? ["alertBack3"] : [])]) { all([k], page(d)); if (d) all([k + " then"], CLIENTS); }
  }
});

test("a browser that slides the page in itself (Safari's swipe back) finds the preview gone at once, no second slide of the card over it; so does one that says nothing of it, on a phone; where the browser says it did not, the card goes down as at its cross", () => {
  for (const [who, o] of [["the client's app", slidClient], ["Coach view", slidCoach]]) { scene(o); const on = { at: "client", preview: "", still: false }; assert.deepStrictEqual([o.slid, o.silent, o["not slid"]], [{ drawn: false, ...on }, { drawn: false, ...on }, { drawn: true, ...on }], who); }
});

test("an iPhone's home-screen app keeps no steps, so the preview adds none there either", () => {
  assert.deepStrictEqual(scene(backHome).up, { at: "client", preview: "Upper body, Start Workout", still: true, over: "", depth: 0, step: null, place: 1, held: backHome.was.held }); assert.strictEqual(backHome.was.depth, 0);
});

test("two Backs pressed while the page is still drawing (a slow phone): each counts once. The preview goes, then the page; a menu closes, then the preview or the page goes; the days hold both. App and browser stand on the same step, none piles up, and the next Back is one page (the second Back found the app's own way forward dropped: seconds beside the browser, then one Back went two pages)", () => {
  const b = scene(busy), on = (at, preview, over, depth) => ({ at, preview, still: !!preview, over, depth, step: depth, place: depth + 1, held: b.up.held }), PV = "Upper body, Start Workout", clients = on("clients", "", "", 0), client = on("client", "", "", 1);
  assert.deepStrictEqual(b.up, clients); assert.deepStrictEqual([b.menu, b["menu then"]], [client, clients]); assert.deepStrictEqual([b.days, b["days then"]], [on("client", PV, "datePick", 2), client]);
  assert.deepStrictEqual([b.ownMenu, b["ownMenu then"]], [client, clients]); assert.deepStrictEqual([b.ownDays, b["ownDays then"]], [on("training y", "", "datePick", 2), client]);
});

test("Back pressed three times on a template with unsaved changes: its bar comes and it stays each time, the changes with it (until v405 the second Back left the app, and they were gone); Discard lets the Back it held go, one page, and the next is one page", () => {
  const b = scene(refused), on = (at, depth) => ({ at, preview: "", still: false, over: "", depth, step: depth, place: depth + 1, held: b.was.held });
  assert.deepStrictEqual([b.was, b.bar], [on("training t1", 3), true]); assert.deepStrictEqual(b.backs, [b.was, b.was, b.was]); assert.deepStrictEqual([b.kept, b.barStill], ["Day 1, longer", true]);
  assert.deepStrictEqual([b.gone, b.next], [on("client", 2), on("client", 1)]);
});

test("the coach's notification about a workout (missed, or moved by the client) is read as its row's tap shows it, the number on Coaching going down, as when the tap opened the workout itself; the calendar's preview reads none, as before", () => {
  for (const [who, o] of [["Coach view", newsCoach], ["Client view", newsCview]]) for (const [id, left] of [["x", "move m"], ["m", "miss x"]]) {
    const x = scene(o)["read " + id], say = who + ", " + id + ": " + JSON.stringify(x), one = { list: [left], badge: "1" }, both = { list: ["miss x", "move m"], badge: "2" };
    assert.deepStrictEqual([x.was, x.now, x.after, x.left.at], [both, one, one, "client"], say); assert.deepStrictEqual(x.calendar, both, say);
  }
});

test("a message's banner up as the row is tapped goes, its message still unread, so the preview's cross and \u2026 are free (it lay over them, dead); for the client and the coach", () => {
  for (const [who, o] of [["the client's app", newsClient], ["Coach view", newsCoach], ["Client view", newsCview]]) {
    const b = scene(o).banner, say = who + ": " + JSON.stringify(b); assert.deepStrictEqual([b.was.up, b.was.unread], [true, "1"], say);
    assert.deepStrictEqual([b.open.preview, b.now, b.left], ["Upper body, Start Workout", { up: false, cross: "free", more: "free", unread: "1" }, "client"], say);
    assert.deepStrictEqual(b.typed, { was: true, now: true, words: "Thank" }, say + ": a message opened, an answer begun in it, is left as it is");
  }
});

test("the lifted row of a touch and hold tapped: the menu's dim fades as the preview's comes, as from the menu's own Preview (it went in one frame, the whole page bright for a moment between the two)", () => {
  for (const [who, o] of [["the client's app", newsClient], ["Coach view", newsCoach], ["Client view", newsCview]]) for (const how of ["lifted", "menu"]) {
    const x = scene(o)[how], say = who + ", " + how + ": " + JSON.stringify(x), at = (w) => x.order.indexOf(w); assert.deepStrictEqual([x.at, x.preview], ["client", "Upper body, Start Workout"], say);
    assert.ok(at("card up") >= 0 && at("card up") < at("dim gone"), say); assert.ok(at("copy gone") < at("dim gone"), say + ": the copy at once");
  }
});

// ---- by the record alone, the app's own test page ----
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };   // the app's local day (never UTC)
const row = (label, x = {}) => ({ id: "r" + label, label, name: "Row", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...x });
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.closePreview(); };
const put = (id, n, rows, x = {}) => maps.trainings.set(id, { id, clientId: "c1", title: "Upper body", date: day(n), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...x });
function drawn(fn) {                                                  // a workout's page drawn with its cards, as unfinished-v397.test.js (the shared stand-in has no chips for a card's boxes)
  const make = document.createElement, chip = (sel) => (sel === ".chip" ? make("div") : null);
  document.createElement = (tag) => { const e = make(tag); e.closest = chip; e.querySelector = () => { const c = make("input"); c.closest = chip; c.after = () => {}; return c; }; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? [make("div"), make("div")] : []); return e; };
  try { return fn(); } finally { document.createElement = make; }
}
const opened = (id) => { app.set({ view: { name: "client", id: "c1" } }); fns.render(); drawn(() => fns.openAsRow(id)); const v = app.get().view, up = !$("pvSheet").hidden; quiet(); return up ? "preview" : v.name + (v.id === id ? "" : " " + v.id); };

test("what the tap opens, by the workout as it is at that moment: every set in it counts, on any exercise; an exercise finished early with no set logged is nothing logged; a finished or skipped one, and one gone meanwhile, as before", () => {
  try {
    for (const client of [true, false]) {
      quiet(); app.reset(); app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" }); maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" });
      const is = (rows, x, n = 0) => { put("w", n, rows, x); return opened("w"); }, who = client ? "client" : "coach", done = new Date().toISOString();
      assert.deepStrictEqual([is([row("1"), row("2")]), is([row("1")], {}, 5), is([row("1")], {}, -5)], ["preview", "preview", "preview"], who + ": nothing logged, today, ahead, missed");
      assert.deepStrictEqual([is([row("1"), row("2", { setsDone: 1 })]), is([row("1", { setsDone: 3, done: true })]), is([row("W", { setsDone: 1 }), row("1")])], ["training", "training", "training"], who + ": a set anywhere in it");
      assert.strictEqual(is([row("1", { done: true, earlyReason: "Tired" }), row("2")]), "preview", who + ": finished early with no set in it");
      assert.strictEqual(is([]), "training", who + ": no exercise in it");
      assert.deepStrictEqual([is([row("1", { setsDone: 3, done: true })], { completedAt: done }), is([row("1")], { skippedAt: done })], ["training", "training"], who + ": finished, skipped");
      assert.strictEqual(is([row("1")], { time: "17:30" }), "preview", who + ": with a time");
    }
  } finally { quiet(); app.reset(); }
});

test("a client's own tap on a workout they missed leaves the coach's notification about it alone (read only as he looks at it)", () => {
  try {
    for (const client of [true, false]) {
      quiet(); app.reset(); app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" }); maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" }); put("w", -2, [row("1")]);
      assert.strictEqual(opened("w"), "preview"); assert.strictEqual(!!maps.clients.get("c1").seenOther, !client, (client ? "client: " : "coach: ") + JSON.stringify(maps.clients.get("c1").seenOther || null));
    }
  } finally { quiet(); app.reset(); }
});
