// v367, the owner's picks of 8 Dec 2026 ("Build it" on 9 Dec), after the pictures in .claude/mockups/links-more/ (Only-you-one-look.jpg,
// Adding-private-notes.jpg, Links-more-mockup.jpg): "when it's only for me obviously there is no need for it to look like chat since nobody is
// answering"; "one option in the workout in ... button another option add note .. that will be for the whole workout"; "anywhere in coaching the plus
// becomes adding note". His notes only he sees: the Coaching page's rows on the notes sheet too (no Delete under each: a swipe left or a touch and
// hold), each on its own page (its exercise or workout in the bar, a tap opens that workout and Back comes back to the note; its link a link; a tap on
// its words writes), no longer in the client's chat; Add Note in a workout's …; a new note from every Coaching page's foot button; a link in the opened
// message banner. In headless Chrome (notes-v367-probe.mjs). Every check fails on v366.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "notes-v367-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("the notes sheet's Only you side: his notes as rows (no Delete under each), held for Open Link, Copy Link, Copy and Delete, swiped for Delete (asks first)", () => {
  const r = ok(probe(), "sheet");
  assert.deepStrictEqual(r.rows.map((x) => x.title), ["Lower back rounds after rep 6", "Show this hinge drill: https://youtu.be/Fr2pTqYk3cM"], "oldest first, each titled by its first sentence");
  assert.ok(r.rows.every((x) => /\bswipe-row\b/.test(x.cls) && /\bsheet-row\b/.test(x.cls)), "each a row that swipes and holds");
  assert.match(r.rows[0].line, /Drop to 95 lb next time\./, "the rest of the words beside when");
  assert.strictEqual(r.dels, 0, "no Delete under a note"); assert.strictEqual(r.boxes, 0, "no card of the old list");
  assert.deepStrictEqual(r.linkMenu.rows, ["Open Link", "Copy Link", "Copy", "Delete"], "a note holding a link, held");
  assert.deepStrictEqual(r.copiedLink, ["https://youtu.be/Fr2pTqYk3cM"]);
  assert.deepStrictEqual(r.plainMenu.rows, ["Copy", "Delete"], "a note with no link, held");
  assert.deepStrictEqual(r.copied, ["Lower back rounds after rep 6. Drop to 95 lb next time."], "Copy: its words");
  assert.ok(r.swiped && /Lower back/.test(r.swiped.title) && r.swiped.acts.includes("Delete"), "swiped left: Delete " + JSON.stringify(r.swiped));
  assert.deepStrictEqual(r.ask, { up: true, title: "Delete this note?" }, "Delete asks first");
  assert.deepStrictEqual(r.after.rows, ["Show this hinge drill: https://youtu.be/Fr2pTqYk3cM"], "gone from the sheet");
  assert.ok(!r.after.log.includes("noten00001") && r.after.log.includes("noten00002"), "and from his notes: " + JSON.stringify(r.after.log));
  assert.strictEqual(r.after.sheet, true, "the sheet stays");
});

test("a row tapped: its own page over the workout, the exercise and workout in the bar, the link a link (its menu), a tap on the words writes; the bar's exercise goes back to that workout", () => {
  const r = ok(probe(), "page");
  assert.strictEqual(r.opened.page, true, "the note's own page"); assert.strictEqual(r.opened.sheet, false, "the sheet closed");
  assert.strictEqual(r.opened.pill[0], "Back squat"); assert.match(r.opened.pill[1], /^Upper body · \w+day, /, "its workout and day under it: " + r.opened.pill[1]); assert.strictEqual(r.opened.pill[2], false, "a link to its workout");
  assert.strictEqual(r.opened.view, true, "its words shown as words"); assert.deepStrictEqual(r.opened.viewLinks, ["https://youtu.be/Fr2pTqYk3cM"], "the link a link"); assert.strictEqual(r.opened.box, false);
  assert.strictEqual(r.opened.del, true, "Delete Note");
  assert.deepStrictEqual(r.linkMenu.rows, ["Open Link", "Copy Link"], "a tap on the link: its menu"); assert.strictEqual(r.linkMenu.title, "youtu.be/Fr2pTqYk3cM");
  assert.deepStrictEqual(r.opened2, [["https://youtu.be/Fr2pTqYk3cM", "_blank", "noopener,noreferrer"]], "Open Link opens it");
  assert.strictEqual(r.writing.box, true, "a tap on the words: the box"); assert.strictEqual(r.writing.boxFocus, true, "with the caret"); assert.strictEqual(r.writing.view, false);
  assert.strictEqual(r.left.view, true, "the box left: the link a link again"); assert.strictEqual(r.left.box, false);
  assert.strictEqual(r.pill.page, false, "the exercise in the bar: off the note"); assert.deepStrictEqual(r.pill.view0, { name: "training", id: "t1" }, "back on its workout, one step");
});

test("Coaching, Notes, Only you: a note on an exercise opens its own page, never the chat; its exercise opens the workout and Back comes back to the note, then to Notes", () => {
  const r = ok(probe(), "coach");
  assert.ok(r.rows.includes("Upper body"), "a note on the whole workout titled with its workout: " + JSON.stringify(r.rows));
  assert.ok(r.rows.includes("Back squat · Upper body") && r.rows.includes("Prefers morning sessions"), JSON.stringify(r.rows));
  assert.strictEqual(r.opened.page, true, "its own page"); assert.strictEqual(r.opened.post, false, "not the chat");
  assert.strictEqual(r.opened.pill[0], "Back squat");
  assert.strictEqual(r.workout.note, false); assert.deepStrictEqual({ name: r.workout.view.name, id: r.workout.view.id, from: r.workout.view.from, nfrom: r.workout.view.nfrom }, { name: "training", id: "t1", from: "note", nfrom: "cnotes" }, "the workout, opened from the note");
  assert.strictEqual(r.workout.label, "Note", "Back says where it goes");
  assert.strictEqual(r.back1.page, true, "Back: the note again"); assert.strictEqual(r.back1.pill[0], "Back squat");
  assert.deepStrictEqual(r.back2, { note: false, notes: true, side: "own" }, "Back again: Notes, his side");
  assert.strictEqual(r.wholeWorkout.page, true, "a note on the whole workout: its own page"); assert.strictEqual(r.wholeWorkout.pill[0], "Upper body", "its workout in the bar"); assert.match(r.wholeWorkout.pill[1], /^\w+day, /, "and its day");
});

test("the client's chat holds what the coach and the client send each other, none of his notes only he sees", () => {
  const r = ok(probe(), "chat");
  assert.deepStrictEqual(r.bubbles.map((b) => b[1].replace(/^\w+: /, "").slice(0, 12)), ["Felt my lowe", "Brace first."], JSON.stringify(r.bubbles));
  assert.strictEqual(r.own, 0, "no dashed bubble of his"); assert.strictEqual(r.lock, 0, "no Only you mark");
});

test("a workout's …: Add Note under Reorder, a note on the whole workout (its workout in the bar, ready to type), kept with the workout and no exercise; never in the client's app", () => {
  const r = ok(probe(), "add");
  const rows = r.menu.rows; assert.ok(rows.includes("Add Note"), JSON.stringify(rows));
  assert.strictEqual(rows.indexOf("Add Note"), rows.indexOf("Reorder") + 2, "under Reorder and (v394) Add Template: " + JSON.stringify(rows));
  assert.strictEqual(r.opened.page, true); assert.strictEqual(r.opened.pill[0], "Upper body", "the workout in the bar"); assert.strictEqual(r.opened.boxFocus, true, "ready to type"); assert.strictEqual(r.opened.del, false, "a new note: no Delete yet");
  assert.ok(r.kept && r.kept.workout && r.kept.workout.id === "t1" && r.kept.workout.title === "Upper body" && !r.kept.ex, "kept on the whole workout: " + JSON.stringify(r.kept));
  assert.strictEqual(r.after.page, true, "Done keeps the page"); assert.strictEqual(r.after.pill[0], "Upper body");
  assert.deepStrictEqual(r.back, { view: { name: "training", id: "t1" }, note: false }, "Back: the workout");
  assert.ok(!r.herMenu.rows.includes("Add Note"), "her app: no Add Note " + JSON.stringify(r.herMenu.rows));
});

test("Coaching's foot button writes a note only he sees (Coaching, its Notes on either side, its Videos); on Workouts and Progress it adds a workout", () => {
  const r = ok(probe(), "dock");
  assert.deepStrictEqual(r.tabs.map((x) => x.slice(0, 4)), [["workouts", false, false, "New workout"], ["progress", false, false, "New workout"], ["notes", false, true, "New note"]]);
  assert.strictEqual(r.tabs[2][4], "block", "Apple's note glyph shows on Coaching");
  assert.strictEqual(r.coachNew.page, true, "a new note"); assert.strictEqual(r.coachNew.focus, true, "ready to type"); assert.strictEqual(r.coachNew.pill, null, "on no exercise or workout");
  assert.strictEqual(r.coachBack.view.name, "client"); assert.strictEqual(r.coachBack.tab, "notes", "Back: Coaching"); assert.deepStrictEqual(r.coachBack.kept, { workout: null }, "kept, on nothing");
  assert.deepStrictEqual(r.notesWith, { side: "with", hidden: false, note: true, label: "New note" }, "on Notes, his client's side too");
  assert.strictEqual(r.notesBack.side, "own", "Back: Notes on his side"); assert.strictEqual(r.notesBack.rows[0], "Ask about new shoes.", "the new note first"); assert.strictEqual(r.notesBack.note, false);
  assert.deepStrictEqual(r.videos, { hidden: false, note: true, label: "New note" }, "on Videos");
  assert.strictEqual(r.videosNew.page, true, "a new note from Videos");
});

test("his private video: a row on the Videos page's Only you, its own page with the video above its words", () => {
  const r = ok(probe(), "video");
  assert.deepStrictEqual(r.rows, ["Back squat"], "a bar named by its exercise, as the Videos page names one");
  assert.strictEqual(r.opened.page, true, "its own page"); assert.strictEqual(r.opened.post, false, "not the chat"); assert.strictEqual(r.opened.video, true, "the video on it"); assert.strictEqual(r.opened.pill[0], "Back squat");
});

test("the opened message banner: its words' link a link; a tap gives Open Link and Copy Link over the banner, which stays", () => {
  const r = ok(probe(), "banner");
  assert.strictEqual(r.banner.open, true); assert.deepStrictEqual(r.banner.links, ["https://youtu.be/Fr2pTqYk3cM"]);
  assert.deepStrictEqual(r.menu.rows, ["Open Link", "Copy Link"]); assert.strictEqual(r.menu.title, "youtu.be/Fr2pTqYk3cM");
  assert.strictEqual(r.onTop, true, "the menu over the banner, not under it");
  assert.deepStrictEqual(r.copied, ["https://youtu.be/Fr2pTqYk3cM"]); assert.strictEqual(r.stillOpen, true, "the banner stays open");
});
