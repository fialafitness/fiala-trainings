// v367's check round 1 (the parent folder's checks-v316/v367/findings-r1/R1.txt), each fixed and checked here: the note page's bar for a client with a
// phone (R1-1), the swipe back's picture of the note (R1-2), a whole-workout note kept at its first words (R1-3), his video on its way as a row (R1-4),
// the empty list's words (R1-5), the banner's link with Escape and a finger's swipe (R1-7), a hold while typing in the sheet (R1-8), a new whole-workout
// note's box empty (R1-9), the same menu on Coaching (R1-10), a hold after the sheet is drawn anew (R1-11), and the sheet's rows oldest first. In headless
// Chrome: notes-v367-r1-probe.mjs (a phone) and notes-v367-r1-mac-probe.mjs (a Mac window). Each check fails on round 1's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
let phone = null, mac = null;
const P = () => phone || (phone = run("notes-v367-r1-probe.mjs")), M = () => mac || (mac = run("notes-v367-r1-mac-probe.mjs"));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R1-1: a note's own page, client with a phone: Messages beside Done, the exercise's whole name opens the workout (phone and Mac window); the conversation's bar as before", () => {
  const r = ok(P(), "bar"), n = r.note;
  assert.deepStrictEqual(n.hits.slice(0, 3), ["pill", "pill", "pill"], "every point of the name is the pill's: " + JSON.stringify(n.hits));
  assert.ok(!n.hits.includes("barMsg"), "no point of the name or the line under it is Messages");
  assert.strictEqual(n.msgHit, "barMsg", "Messages takes its own taps");
  assert.ok(n.barMsg && n.noteSave && n.noteSave.x - (n.barMsg.x + n.barMsg.w) <= 13 && n.barMsg.x > n.pill.x + n.pill.w, "Messages beside Done, right of the pill: " + JSON.stringify([n.pill, n.barMsg, n.noteSave]));
  assert.strictEqual(n.subCut, false, "the line under the name whole on a 402-point phone: " + n.sub);
  // The line under the name ends with today's date, so how far the pill must move changes with the day (30 Dec 2026: 12.06 on "Wednesday, Dec 30", over the 12 allowed here).
  // So the rule itself: centred, or moved left until the line ends at the 56 points kept for Messages, no further.
  const off = n.w / 2 - (n.pill.x + n.pill.w / 2), room = n.barThread.r - 56 - n.subBox.r;
  assert.ok(Math.abs(off) <= 1 || (off > 0 && off <= 20 && Math.abs(room) <= 1), "the pill near the centre, moved left only as it must: " + JSON.stringify([off, room, n.sub]));
  const q = r.post; assert.deepStrictEqual([q.hits.slice(0, 3), q.msgHit, q.barMsg.x + q.barMsg.w], [["pill", "pill", "pill"], "barMsg", q.w - 16], "the conversation's bar: Messages at the edge, as before");
  const z = r.noPhone; assert.deepStrictEqual([z.barMsg, z.hits.slice(0, 3)], [null, ["pill", "pill", "pill"]], "no phone: no Messages, the pill as wide as before");
  assert.ok(Math.abs(z.pill.x + z.pill.w / 2 - z.w / 2) <= 1, "and centred");
  const m = ok(M(), "bar"); assert.deepStrictEqual(m.hits, ["pill", "pill", "pill"], "the Mac window: " + JSON.stringify(m));
  assert.ok(m.barMsg.x > m.pill.x + m.pill.w && m.noteSave.x - (m.barMsg.x + m.barMsg.w) <= 13, "Messages beside Done there too");
});

test("R1-2: the swipe back from a workout opened by a note's exercise shows the note with its words, and its exercise in the bar", () => {
  const r = ok(M(), "swipe");
  assert.deepStrictEqual(r.onWorkout, { name: "training", from: "note" });
  assert.ok(r.mid, "the swipe began");
  assert.strictEqual(r.mid.words, "Lower back rounds after rep 6. Drop to 95 lb next time.", "the picture of the note holds its words");
  assert.ok(r.mid.bars.some((b) => b.includes("barThread")) && r.mid.pill.includes("Back Squat"), "the incoming bar holds the note's exercise: " + JSON.stringify(r.mid));
});

test("R1-3: a whole-workout note (Add Note) is a note at its first words, the page remembered on it; typing more changes that one note; Back keeps it", () => {
  const r = ok(P(), "kept");
  assert.deepStrictEqual(r.typed, [{ text: "Short on sleep", workout: "t1", ex: null }], "kept as typed, on the workout, before Done or Back");
  assert.strictEqual(r.remembered, true, "the page remembered on that note (iOS closing the app, a release's reload or another window bring it back)");
  assert.deepStrictEqual(r.more, [{ text: "Short on sleep, keep it light.", workout: "t1", ex: null }], "one note, changed as typed");
  assert.deepStrictEqual(r.back, r.more, "Back keeps it, still one");
});

test("R1-4: his video only he sees on its way: a row as his others (its state as its line), no card and no red Delete under it; held: Copy, Delete", () => {
  const r = ok(P(), "uploading");
  assert.strictEqual(r.added, true);
  assert.deepStrictEqual(r.rows[r.rows.length - 1], ["Watch the knees here", "Getting the video ready…"], JSON.stringify(r.rows));
  assert.deepStrictEqual([r.cards, r.dels], [0, 0], "no card, no Delete under it");
  assert.deepStrictEqual(r.menu, ["Copy", "Delete"]);
});

test("R1-5: the empty Only you list names the note button", () => {
  assert.deepStrictEqual(ok(P(), "empty"), { text: "Notes only you see. Tap the note button to write one.", shown: true, button: true });
});

test("R1-7: the opened banner: a finger's swipe up from its link takes it away and opens no menu (a message that is only a link too); a tap on the link gives its menu; on a Mac, Escape over the link's menu closes the menu alone", () => {
  const r = ok(P(), "bannerSwipe");
  assert.deepStrictEqual([r.onLink, r.onlyLink], [{ open: false, menu: false }, { open: false, menu: false }]);
  assert.deepStrictEqual(r.tap, { open: true, menu: true, rows: ["Open Link", "Copy Link"] });
  const m = ok(M(), "bannerEsc");
  assert.deepStrictEqual(m, { menu: true, afterEsc: { menu: false, open: true }, secondEsc: { open: false } }, "Escape: the menu, then the message");
});

test("R1-8: while he types in the sheet's own box, a touch and hold on one of his rows gives its menu and opens nothing", () => {
  assert.deepStrictEqual(ok(P(), "holdTyping"), { menu: ["Copy", "Delete"], page: false, sheet: true });
});

test("R1-9: a new whole-workout note's box starts empty, whatever the hidden box held; nothing of it kept", () => {
  assert.deepStrictEqual(ok(P(), "stale"), { box: "", kept: 0 });
});

test("R1-10: his note held on Coaching, Notes, Only you gives the sheet's menu: its link's two, Copy, Delete", () => {
  const r = ok(P(), "coachHold");
  assert.deepStrictEqual(r.link, ["Open Link", "Copy Link", "Copy", "Delete"]); assert.deepStrictEqual(r.copied, ["https://youtu.be/Fr2pTqYk3cM"]);
  assert.deepStrictEqual(r.plain, ["Copy", "Delete"]);
});

test("R1-11: a row left swiped as the sheet is drawn anew: the next touch and hold gives its menu at once", () => {
  const r = ok(P(), "redraw"); assert.strictEqual(r.swiped, true);
  assert.deepStrictEqual(r.firstHold, ["Open Link", "Copy Link", "Copy", "Delete"]);
});

test("the sheet lists his notes oldest first, whatever order the log holds after a merge of his two devices", () => {
  assert.deepStrictEqual(ok(P(), "order"), ["First of all.", "Middle one.", "Newest one."]);
});
