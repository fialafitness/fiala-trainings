// v338 (the owner's asks and picks of 4 Dec 2026, after pictures: his answers and videos in each exercise's conversation, "toggle there shared and
// private" (With <client> | Only you), "Yes I want it 7 days From opening", then "Release" after 7 check rounds) and its check rounds' fixes. Until now
// these were pinned as source text (zz-r3, sheet-pull, screens-r1) or not tested. Here headless Chrome plays them on the real page
// (look-v338-probe.mjs, made-up people): real clicks and keys, Chrome's accessibility tree, computed styles.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v338-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + (P[k] && P[k].error)); return P[k]; };

test("v338 (his pick of 4 Dec 2026, \"7 days From opening\"; round 6, R6-2): under each video the conversation says how long it stays, in both views; one gone says after how long", () => {
  const r = ok("captions");
  assert.strictEqual(r.coachPage, "post");
  assert.deepStrictEqual(r.coach.filter((x) => x !== "Save video"), ["Deletes in 5 days", "Deletes 7 days after you play it", "Deletes in 7 days", "Deletes 7 days after Jane plays it"],
    "his view: hers sent before the release (7 days from sending), hers not played yet, hers he played, his answer she has not played");
  assert.deepStrictEqual(r.client, ["Deletes in 5 days", "Deletes 7 days after your coach plays it", "Deletes in 7 days", "Deletes 7 days after you play it"], "her view of the same");
  assert.deepStrictEqual(r.gone, ["Video deleted after 7 days", "Video deleted after 30 days", "Video deleted after 7 days"], "gone: sent before the release and never played (7 days), never played (30 days), played (7 days)");
});

test("v338 (check round 2, ALL-6): VoiceOver hears who wrote each bubble: \"Jane:\" before her words, \"You:\" before his", () => {
  const r = ok("who");
  assert.deepStrictEqual(r.her.texts, ["Jane:", "Is this deep enough?"]);
  assert.deepStrictEqual(r.his.texts, ["You:", "Go a little lower"]);
});

test("v338 (check round 2, ALL-7): his words left in a conversation's Answer box never survive a sign-out", () => {
  const r = ok("drafts");
  assert.strictEqual(r.typed, "Her knee: tell her physio");
  assert.deepStrictEqual([r.signedIn, r.login, r.alert], [false, true, null], "signed out");
  assert.strictEqual(r.boxAfter, "", "the box emptied");
  assert.deepStrictEqual(r.reopened, { page: "post", box: "" }, "signed in again, the same conversation: nothing kept");
});

test("v338 (check round 3, R3-5; round 2 ALL-8 and round 3 R3-8): his sheet's Only you box is named \"Private note\" for VoiceOver (With Jane's \"Note to Jane\"); after his Delete there, from the keyboard, the place stays in the sheet", () => {
  const r = ok("ownDel");
  assert.deepStrictEqual(r.open, { up: true, own: true, title: "Private note", row: true }, "his sheet on Only you, his note listed (v367: a row; Delete on it from the keyboard)");
  assert.strictEqual(r.box.name, "Private note", "the box's name on Only you");
  assert.strictEqual(r.asked, "Delete this note?");
  assert.deepStrictEqual(r.after.notes, [], "deleted");
  assert.ok(r.after.inSheet, "the keyboard's place in the sheet: " + r.after.active);
  assert.strictEqual(r.withAx.name, "Note to Jane", "on With Jane, named for her");
});

test("v338 (check round 3, R3-1): Save video in his conversation, with no server: it says why, then the button comes back, ready to try again", () => {
  const r = ok("save");
  assert.deepStrictEqual(r.ready, { words: "Save video", disabled: false });
  for (const k of ["first", "second"]) {
    assert.ok(r[k] && /^Couldn.t get the video/.test(r[k].alert || ""), k + ": " + JSON.stringify(r[k]));
    assert.deepStrictEqual([r[k].words, r[k].disabled], ["Save video", false], k + ": the button back, never stuck on \"Getting video…\"");
  }
});

test("v338 (check round 3, R3-7): his Only you note on an exercise since taken out of the workout opens on its own page, its words there; since v367 one still on its exercise too (never the conversation)", () => {
  const r = ok("exGone");
  assert.deepStrictEqual(r.gone, { row: true, page: "note", words: "Calf raise hurt her Achilles: keep it out" });
  assert.deepStrictEqual(r.here, { row: true, page: "note", words: "Squat depth is fine now" }, "v367 (his picks of 8 Dec 2026): every note only he sees opens its own page");
});

test("v338 (check round 4, R4-4): his Only you video whose workout is gone opens on its note page from Videos; its Delete calls it a video and queues its two files for removal from the server", () => {
  const r = ok("vidGone");
  assert.deepStrictEqual([r.row, r.page], [true, "note"]);
  assert.strictEqual(r.asked, "Delete this video?");
  assert.deepStrictEqual(r.notes, [], "gone from his notes");
  assert.strictEqual(r.trash, 2, "its video and its picture to be removed from the server");
});

test("v338 (check round 3, R3-9; round 4, R4-5): his video that couldn't go: in his conversation its \"Not sent\" line is red, with its own Delete, which asks and takes it away", () => {
  const r = ok("lost");
  assert.strictEqual(r.ready.line, "Not sent: this video is too large. Film a shorter one.");
  assert.ok(r.ready.red, "red (the app's danger colour), not the grey of a time stamp: " + r.ready.color);
  assert.ok(r.ready.del, "its own Delete");
  assert.strictEqual(r.asked, "Delete this video?");
  assert.deepStrictEqual(r.after, { mine: 0, page: "post", lines: 0 }, "gone; the conversation stays");
});

test("v338 (check round 5, R5-5; round 6, R6-1): a tap on her video starts its 7 days only once it really plays; the same video tapped again after it could not load is loaded afresh", () => {
  const r = ok("play");
  assert.deepStrictEqual(r.first, { ev: "loadstart,error", error: true, played: [] }, "the address answers nothing playable: no play, nothing marked");
  assert.deepStrictEqual(r.again, { ev: "loadstart,error,loadstart,error", error: true, played: [] }, "tapped again: loaded afresh (a second load), still nothing marked");
  assert.ok(/playing$/.test(r.plays.ev) && !r.plays.error, "a video that plays: " + r.plays.ev);
  assert.deepStrictEqual(r.plays.played, ["pv"], "marked played once it plays");
});

test("v338: a sheet's part that scrolls is held at its top (overscroll none: WebKit's bounce there would start the sheet's slide down), free once it has scrolled (contain); the sheet keeps its own layer", () => {
  const r = ok("overscroll");
  assert.ok(r.scrolls, "her sheet's list longer than the sheet");
  assert.deepStrictEqual([r.top, r.scrolled, r.sheetLayer], ["none", "contain", "transform"]);
});
