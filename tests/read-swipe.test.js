// v376: one notification read with a swipe (the owner's ask of 12 Dec 2026: "In inbox notifications and coaching notification can we add the swiping
// feature that would have read and delete ? Or should it say just read .. so I can dismiss individual notes"; his pick B, "Ok let's do just read", after
// the picture .claude/mockups/inbox-swipe/Swipe-to-clear.jpg; then "Dojít [do it] in the main page in coaching as well if I don't have it yet"). Read reads the one notification its
// row showed, as it is now, and deletes nothing; the gestures, the looks and the slide off the list are measured on the real page in headless Chrome
// (read-swipe-probe.mjs, in a process of its own). Made-up people only. Every test here fails on v375, which has no Read.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString();
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };   // this computer's own days (tests use local dates)
const BASE = [fns.today(), laToday()].sort()[1], pday = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };   // a package's days, as reminders.test.js counts them
const ex = (id, name, extra) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...(extra || {}) });
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };

function coach() {                                                    // his app: four clients with every kind of notification
  stop(); fns.closeInbox(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }] });
  const seen = { seenFinished: [], seenNotes: [], seenOther: [] };
  for (const [id, name] of [["c1", "Jordan Lee"], ["c2", "Sam Rivera"], ["c3", "Ava Chen"]]) maps.clients.set(id, { id, name, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", notes: { log: [] }, ...seen });
  maps.clients.set("c4", { id: "c4", name: "Noah Brooks", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", notes: { log: [] }, ...seen, plan: { id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: pday(-60), adjust: 8 } });
  maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Push", date: fns.today(), createdAt: ago(3000), completedAt: null, skippedAt: null, rows: [
    ex("r1", "Bench press", { clientNote: "Felt a pinch in my left shoulder", clientNoteBy: "client", clientNoteAt: ago(10), posts: [{ id: "p1", at: ago(20), by: "client", text: "Is this the right depth?" }] }),
    ex("r2", "Incline press", { posts: [{ id: "p2", at: ago(30), by: "client", video: { secs: 21, w: 406, h: 720, type: "mp4" } }] })] });
  maps.trainings.set("t2", { id: "t2", clientId: "c1", title: "Back", date: fns.today(), createdAt: ago(3000), completedAt: ago(40), completedBy: "client", skippedAt: null, rows: [ex("r3", "Lat pulldown", { setsDone: 3, done: true })] });
  maps.trainings.set("t3", { id: "t3", clientId: "c2", title: "Legs", date: fns.today(), createdAt: ago(3000), completedAt: null, skippedAt: ago(50), skipReason: "Sick", rows: [ex("r4", "Squat")] });
  maps.trainings.set("t4", { id: "t4", clientId: "c3", title: "Upper", date: day(-2), createdAt: day(-6) + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("r5", "Push-up")] });
  app.set({ view: { name: "clients" }, renderedTraining: null }); fns.render();
}
const keys = () => fns.inboxItems().map((it) => fns.ibKey(it));
const kinds = () => fns.inboxItems().map((it) => it.c.id + ":" + it.k);

test("Read reads the one notification its row showed, of every kind, and leaves the others new", () => {
  coach();
  assert.deepStrictEqual(kinds().sort(), ["c1:done", "c1:note", "c1:note", "c1:vid", "c2:skip", "c3:miss", "c4:pk"].sort(), "a card note, a note, a video, a finish, a skip, a miss and a package reminder");
  for (const it of fns.inboxItems()) {
    const before = keys(), k = fns.ibKey(it), n0 = Number(document.getElementById("barInboxN").textContent);
    assert.strictEqual(fns.readItem(it.c.id, k), true, it.k + ": read");
    fns.render();
    assert.deepStrictEqual(keys(), before.filter((x) => x !== k), it.k + ": it alone left the list");
    assert.strictEqual(fns.readItem(it.c.id, k), false, it.k + ": a second Read finds it no longer new");
    if (n0 > 1) assert.strictEqual(document.getElementById("barInboxN").textContent, String(n0 - 1), it.k + ": the tray's number one less");
  }
  assert.deepStrictEqual(fns.inboxItems(), [], "all read, one by one");
  assert.strictEqual(document.getElementById("barInboxN").hidden, true, "the tray's number gone");
});

test("Read deletes nothing: the notes, the video, the finish, the skip and the missed workout all stay where they are", () => {
  coach();
  for (const it of fns.inboxItems()) fns.readItem(it.c.id, fns.ibKey(it));
  const t1 = maps.trainings.get("t1"), t2 = maps.trainings.get("t2"), t3 = maps.trainings.get("t3"), t4 = maps.trainings.get("t4");
  assert.deepStrictEqual([t1.rows[0].clientNote, t1.rows[0].posts.length, t1.rows[1].posts.length], ["Felt a pinch in my left shoulder", 1, 1], "her notes and video");
  assert.deepStrictEqual([!!t2.completedAt, t2.completedBy, !!t3.skippedAt, t3.skipReason, !!t4.completedAt, !!t4.skippedAt], [true, "client", true, "Sick", false, false], "the workouts as they were");
  assert.ok(maps.clients.get("c4").plan && maps.clients.get("c4").plan.id === "pa", "the package as it was");
});

test("Read on one client's Unread reads it in Notifications too (the same mark), and the client's Coaching tab's count drops", () => {
  coach();
  app.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.render();
  const items = fns.unreadOf(fns.clientNews(maps.clients.get("c1"))), done = items.find((x) => x.k === "done");
  assert.strictEqual(document.getElementById("notesBadge").textContent, "4", "her four");
  assert.strictEqual(fns.readItem("c1", fns.ibKey({ ...done, c: maps.clients.get("c1") })), true);
  fns.render();
  assert.strictEqual(document.getElementById("notesBadge").textContent, "3", "three left on her Coaching tab");
  assert.ok(!kinds().includes("c1:done"), "and gone from Notifications");
  assert.deepStrictEqual(maps.clients.get("c1").seenFinished, ["t2"], "read as a tap on it reads it (seenFinished), so his other devices agree");
});

test("a note changed since its row was drawn: that row's Read reads nothing, and the newer note stays new", () => {
  coach();
  const it = fns.inboxItems().find((x) => x.k === "note" && !x.x.post), k = fns.ibKey(it);
  maps.trainings.get("t1").rows[0].clientNoteAt = ago(1); maps.trainings.get("t1").rows[0].clientNote = "Actually it is my elbow";   // a sync brought her new words under the row
  assert.strictEqual(fns.readItem("c1", k), false, "the row's note is no longer the one there");
  assert.ok(fns.inboxItems().some((x) => x.k === "note" && !x.x.post && x.c.id === "c1"), "her newer note is still new");
});

test("her own app: Read reads his note or answer on this phone alone, the other stays", () => {
  stop(); fns.closeInbox(); app.reset(); fns.setPreview(false); localStorage.removeItem("fiala.seen.coach.v1");
  app.set({ signedIn: true, clientMode: true, myClientId: "c1", tab: "notes" });
  maps.clients.set("c1", { id: "c1", name: "Jordan Lee", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z" });
  maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Push", date: fns.today(), createdAt: ago(3000), completedAt: null, skippedAt: null, rows: [
    ex("r1", "Bench press", { clientNote: "Keep your elbows in", clientNoteBy: "coach", clientNoteAt: ago(10) }),
    ex("r2", "Incline press", { posts: [{ id: "p1", at: ago(30), by: "client", text: "Too heavy?" }], answers: [{ id: "a1", at: ago(20), by: "coach", text: "Drop five pounds" }] })] });
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  const ids = () => fns.herUnread(maps.clients.get("c1")).map((x) => x.id);
  const two = ids(); assert.strictEqual(two.length, 2, "his note and his answer");
  assert.strictEqual(fns.readItem("c1", two[0]), true);
  assert.deepStrictEqual(ids(), [two[1]], "the other stays");
  assert.ok(JSON.parse(localStorage.getItem("fiala.seen.coach.v1")).includes(two[0]), "kept on this phone, as her Clear All keeps it");
  assert.strictEqual(fns.readItem("c1", two[0]), false, "a second Read finds it read");
  assert.strictEqual(maps.trainings.get("t1").rows[0].clientNote, "Keep your elbows in", "his note is still on her card");
});

test("the rows: Read behind each, the full swipe's too, and the same Read in its menu; Notifications' rows held inside their own sheet", () => {
  assert.ok(/function readSwipe\(li, key, read, ok, open\)/.test(src), "one helper for every notification row");
  assert.ok(/swipe-act sa-read/.test(src) && /<span class="sa-lbl">Read<\/span>/.test(src), "one grey Read with its title under it");
  assert.ok(/li\._ctx = \(\) => \[\{ label: "Read", icon: MI\.read, onPick: \(\) => readGo\(li, read\) \}\]/.test(src), "held or right-clicked: Read");
  assert.ok(/readSwipe\(li, key, \(\) => readItem\(c\.id, key\)[^\n]*li\.classList\.add\("sheet-row"\)/.test(src), "Notifications' rows, held inside the sheet");
  assert.ok(/urSwipe\(herUnreadEl\(c, it\), c\.id, it\.id\)/.test(src) && /urSwipe\(unreadEl\(c, it\), c\.id, ibKey\(\{ \.\.\.it, c \}\)\)/.test(src), "his and her Unread");
  assert.ok(html.includes(".swipe-act.sa-read .sa-cap { background: var(--swipe-skip); }"), "in Skip's grey, as the picture he picked");
  assert.ok(html.includes(".ib-list li.swipe-row > .swipe-acts { position: absolute; inset: 0;") && html.includes("background: var(--pv-bg); }"), "on the sheet's own ground");
  assert.ok(html.includes("body.ib-up:not(#_) #ctxDim, body.ib-up:not(#_) #ctxLift, body.ib-up:not(#_) #whenBg { z-index: 61; }"), "held or right-clicked: lifted and its menu over the sheet (v386: body.ib-up, kept by main.js upMarks while Notifications are up, where body:has(> #inboxSheet:not([hidden])) stood: has-rules-v386.test.js)");
});

const probe = path.join(here, "read-swipe-probe.mjs");
const run = (...args) => JSON.parse(execFileSync(process.execPath, [probe, ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("a finger on the real page: a notification swiped open shows Read 61 x 37 at the row's end on the sheet's ground; a tap reads it, it slides off and its place closes up; nothing deleted", () => {
  for (const dark of [false, true]) {
    const r = run("finger", dark ? "dark" : "light");
    assert.strictEqual(r.error, undefined, r.error);
    assert.deepStrictEqual(r.rows.map((x) => x.acts), [["Read"], ["Read"], ["Read"]], "each row: Read alone");
    assert.deepStrictEqual([r.open.swiped, r.open.x, r.open.cap.w, r.open.cap.h, Math.round(r.open.capEnd * 10) / 10], [true, -83.34, 61, 37, 10.7], "open 83.34 (11.67 + 61 + 10.67), the capsule 10.67 from the row's end");
    assert.deepStrictEqual([r.open.capBg, r.open.actsBg, r.open.rowBg], dark ? ["rgb(72, 72, 74)", "rgb(28, 28, 30)", "rgb(44, 44, 46)"] : ["rgb(199, 199, 204)", "rgb(245, 245, 245)", "rgb(229, 229, 234)"], "Skip's grey on the sheet's ground, the row in the swiped grey");
    assert.ok(r.slide.some((s) => s.there && s.x < -300 && s.h < 72), "it went on off to the left and its place closed up: " + JSON.stringify(r.slide));
    assert.deepStrictEqual([r.after.rows, r.after.tray, r.after.sheet, r.after.kept], [2, "2", true, true], "two left, the tray's number one less, the sheet still up, her workout still finished");
    assert.deepStrictEqual([r.full.going, r.full.rows, r.full.tray], [true, 1, "1"], "the full swipe reads it the same way");
  }
});

test("a row left open stays open when a sync draws Notifications and Unread anew; the sheet's cross and Clear act at once with a row open", () => {
  const r = run("keep");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.inbox, { swiped: true, x: -83.34, rows: 4 }, "Notifications: a new one came in above it, the row still open");
  assert.deepStrictEqual(r.unread, { swiped: true, x: -83.34 }, "a client's Unread drawn again, the row still open");
  assert.deepStrictEqual(r.clear, { rows: 0, tray: true }, "Clear with a row open: everything read at that tap");
});

test("his Mac: two fingers on the trackpad open a row in the sheet, Escape closes the row alone, a click reads it; a right-click's menu opens over the sheet and reads it; then Escape closes the sheet", () => {
  const r = run("mac");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.wheel, { swiped: true, x: -83.34 }, "two fingers: open, and no further (its Read is clicked)");
  assert.deepStrictEqual(r.escape1, { sheet: true, swiped: 0 }, "Escape: the row closes, the sheet stays");
  assert.deepStrictEqual(r.clickRead, { rows: 2, tray: "2" }, "a click on Read");
  assert.deepStrictEqual([r.menu.shown, r.menu.rows, r.menu.onTop, r.menu.ring], [true, ["Read"], "menu", 1], "the menu over the sheet, taking the click; the row ringed");
  assert.deepStrictEqual(r.menuRead, { rows: 1, tray: "1", menu: false, sheet: true }, "its Read");
  assert.strictEqual(r.escape2.sheet, false, "Escape with nothing out: the sheet closes");
});

test("a finger held on a notification: lifted over the sheet on the row's own colour, its menu's Read reads it; her Unread and a client's Unread read with a swipe", () => {
  const r = run("hold");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.held.lift, r.held.rows, r.held.onTop, r.held.liftBg], [true, ["Read"], "menu", "rgb(255, 255, 255)"], "lifted, the menu on top");
  assert.deepStrictEqual(r.afterHold, { rows: 2, tray: "2", sheet: true }, "read from the menu");
  assert.deepStrictEqual([r.his.open, r.his.left, r.his.badge, r.his.seen], [true, 0, "0", ["t1"]], "a client's Unread: open, read, none left, her finish read (seenFinished)");
  assert.deepStrictEqual([r.her.open, r.her.left, r.her.saw], [true, 0, true], "her own Unread: open, read on this phone");
});

test("Reduce Motion: Read takes the row off the list at once, with no slide", () => {
  const r = run("calm");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r, { rows: 2, tray: "2", release: r.release }, "gone at once");
});

test("check round 1, R1-1: a finger already on the next row while the one read is still going keeps it: held, its own menu and no click on the row the list closed up under it; swiped, it follows past the redraw and stays open", () => {
  const r = run("race");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.held, { menu: true, items: ["Read"] }, "the hold opened its menu (the redraw had dropped it)");
  assert.deepStrictEqual([r.afterHold.sheet, r.afterHold.view, r.afterHold.clicks], [true, "clients", []], "its release clicked nothing (it had opened the next client's workout)");
  assert.deepStrictEqual(r.afterHold.rows, ["Sam Rivera", "Ava Chen", "Kim Park"], "the first one gone, the rest as they were");
  assert.deepStrictEqual(r.drag, { rows: ["Ava Chen", "Kim Park"], open: ["Ava Chen"] }, "the row swiped right after a Read stayed under the finger and open (the redraw had shut it mid-drag)");
});

test("check round 1, R1-2: Unread's last one read from the keyboard (or VoiceOver): its place goes to the words that say nothing is unread", () => {
  const r = run("focus");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.menu, { shown: true, focus: "Read" }, "its menu from the keyboard, Read in it");
  assert.deepStrictEqual(r.after, { rows: 0, active: "unreadEmpty" }, "not lost to the top of the page");
});

test("check round 1, R1-3: in a phone's browser tab a held notification's lifted copy, tapped, opens it, as a tap on the row does", () => {
  const r = run("lifttap");
  assert.strictEqual(r.error, undefined, r.error);
  assert.strictEqual(r.coarse, true, "a phone (a coarse pointer)");
  assert.deepStrictEqual([r.after.sheet, r.after.view.name, r.after.view.id, r.after.post, r.after.menu], [false, "client", "c2", true, false], "the sheet gone, her conversation open (nothing opened before)");
});

test("check round 2, R2-1: a quick tap on the next row while the one read closes up, its finger down on one row and up on the row moved under it, opens nothing (as an iPhone drops such a tap)", () => {
  const r = run("taprace");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.atDown, r.atUp], ["Sam Rivera", "Ava Chen"], "down on Sam's row, up over Ava's: the list closed up under the finger");
  assert.deepStrictEqual(r.after, { sheet: true, view: "clients", clicks: [], rows: ["Sam Rivera", "Ava Chen", "Kim Park"] }, "nothing opened (Ava's skipped workout had)");
});

test("check round 2, R2-2: on the note sheet, Escape with one of his notes swiped open (two fingers on a Mac) puts the row back, and only the next Escape closes the sheet", () => {
  const r = run("noteesc");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.open, r.esc1, r.esc2], [{ swiped: 1, sheet: true }, { swiped: 0, sheet: true }, { swiped: 0, sheet: false }]);
});

test("check round 3, R3-1: a double tap on Read reads that one alone; its second press, on the row that slid up under it, opens nothing", () => {
  const r = run("dbltap");
  assert.strictEqual(r.error, undefined, r.error);
  for (const o of r.out) {
    assert.strictEqual(o.error, undefined, o.error);
    assert.deepStrictEqual(o, { gap: o.gap, under: "Sam Rivera", sheet: true, view: "clients", stillNew: ["Sam Rivera", "Ava Chen"] }, o.gap + " ms: the second press landed on Sam's row and went nowhere (it had opened his note and read it)");
  }
});

test("check round 4, R4-1: a swipe begun where the row just read still lies, on its way out, takes no hold of it: it goes on off the list, and nothing else is read", () => {
  const r = run("regrab");
  assert.strictEqual(r.error, undefined, r.error);
  assert.strictEqual(r.going, true, "the second finger came down while the first row was still going");
  assert.ok(r.frames > 3 && r.back <= -300, "never pulled back under the finger: its furthest right " + r.back + " (it came back into view)");
  assert.deepStrictEqual([r.rows, r.stillNew], [["Sam Rivera", "Ava Chen"], ["Sam Rivera", "Ava Chen"]], "gone; the next ones still new");
});

test("check round 5, R5-1: a quick tap where the row just read still lies (it takes no press, so the press lands on its list) opens nothing, though the next row slides up under it", () => {
  const r = run("pressgap");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.atDown, r.atUp], ["inboxList", "Sam Rivera"], "the press fell through the row going to its list, and was let go over Sam's row as it slid up");
  assert.deepStrictEqual([r.sheet, r.view, r.stillNew], [true, "clients", ["Sam Rivera", "Ava Chen"]], "nothing opened, Sam's note still new (it had opened and been read)");
});

test("check round 6, R6-1: at the foot of a client's Coaching tab scrolled to its end, two quick full swipes read both notes (the page drawn back as the first one's place closes up is no scroll under the second finger)", () => {
  const r = run("clamp");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.n, r.scrolled, r.sy1 < r.sy0], [10, true, true], "ten notes, scrolled to the end, then drawn back as the page grew shorter");
  assert.deepStrictEqual(r.rows, ["Exercise 1", "Exercise 2", "Exercise 3", "Exercise 4", "Exercise 5", "Exercise 6", "Exercise 7", "Exercise 8"], "both read (the second swipe had been dropped)");
});

test("check round 7, R7-1: a touch and hold right after a Read at the foot of a page scrolled to its end brings its menu (the page drawn back as the read row's place closes up is no scroll of the finger's), and its release opens nothing", () => {
  const r = run("holdclamp");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.atLift, { menu: true, items: ["Read"] }, "its menu came (the hold had been dropped)");
  assert.deepStrictEqual(r.after, { menu: true, post: false, seen: 1 }, "the menu stays after the lift, nothing opened, one note read");
});

test("check round 7, R7-2: his Mac: a right-click right after a Read at the foot of a page scrolled to its end keeps its menu up", () => {
  const r = run("menuclamp");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.menu, r.seen], [{ shown: true, items: ["Read"] }, 1], "still up 0.7 s later (it closed by itself as the page was drawn back)");
});

test("check round 7, R7-3: Notifications scrolled to their end: pulled down by the bar right after a Read, the sheet closes", () => {
  const r = run("pullclamp");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r, { release: r.release, scrolled: true, n: 12, sheet: false }, "closed (it sprang back and stayed open)");
});

test("check round 7: the iPhone home-screen app's swipe back right after a Read at the foot of a page scrolled to its end goes back", () => {
  const r = run("swbackclamp");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.st, { view: "client", back: true, sy: r.st.sy }, "on her page, scrolled");
  assert.ok(r.st.sy > 0, "scrolled to its end");
  assert.strictEqual(r.view, "clients", "back on the Clients page (it never started, or was undone)");
});

test("check round 8, R8-1: a row held right after a Read below it, its list drawn back at its end: the lifted copy and its menu sit on the row, not where it was", () => {
  const r = run("liftfollow");
  assert.strictEqual(r.error, undefined, r.error);
  assert.ok(r.menu && r.moved > 40, "its menu came, and the row moved " + r.moved + " points under the finger");
  assert.ok(Math.abs(r.liftCy - r.rowCy) <= 2, "the copy on the row: " + r.liftCy + " against " + r.rowCy + " (it stayed where the row had been)");
});

test("check round 8, R8-2: his Mac: a right-click's menu right after a Read closes as he turns the wheel, as at any other time", () => {
  const r = run("menuwheel");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.before, r.after], [true, false], "up, then gone with his wheel (it stayed up while the list moved)");
});

test("check round 9, R9-1 and R9-2: his Mac: a right-click's menu right after a Read closes as his own wheel over the menu, or PageDown, scrolls the page", () => {
  const r = run("menuover");
  assert.strictEqual(r.error, undefined, r.error);
  for (const how of ["wheel", "key"]) assert.deepStrictEqual(r[how], { before: true, after: false, scrolled: true }, how + ": the page scrolled and the menu went with it (it stayed up, its row gone from under it)");
});

test("check round 9, R9-3: his Mac: a right-clicked notification half under the Notifications bar keeps its ring under the bar", () => {
  const r = run("ringbar");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r, { release: r.release, ring: true, half: true, under: true }, "ringed, half under the bar, the ring drawn under it (it ran over the cross and Clear)");
});

test("check round 10, R10-1: the page short of its end by less than a row (30 points): a hold right after a Read brings its menu and opens nothing, and a second quick swipe reads its note too", () => {
  const r = run("band");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.hold, { gap: 30, menu: true, post: false, seen: 1 }, "the hold's menu (no menu, and its release opened and read the note)");
  assert.deepStrictEqual(r.swipe, { gap: 30, seen: 2 }, "both read (the second swipe was dropped)");
});

test("check round 11, R11-1: two quick Reads 150 points short of the page's end, then a hold: its menu comes and nothing opens (the two rows closing up together reach the end)", () => {
  const r = run("double");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r, { release: r.release, menu: true, post: false, seen: 2 }, "the hold's menu, two read (the hold was dropped and its release opened the third note)");
});
