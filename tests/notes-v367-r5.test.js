// v367's check round 5 (the parent folder's checks-v316/v367/findings-r5/R5.txt), each fixed and checked here: Videos' rows named as they are now
// (R5-1), the message banner's trip back to Videos or Notes on his side (R5-2, and the side from Notes, older than v367), Notes on her side after a
// reload on a note's page not opened from Notes (R5-3), the swipe back's pill from a page the banner opened (R5-4), his gone video with words on the
// sheet (R5-5). In headless Chrome (notes-v367-r5-probe.mjs, a 402-point phone; its last scene reloads the page). Each check fails on round 5's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "notes-v367-r5-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R5-1: Coaching, Videos, Only you names his video by its card and workout as they are now (VoiceOver too)", () => {
  const r = ok(P(), "videoNames");
  assert.strictEqual(r.length, 1); assert.strictEqual(r[0].t, "Goblet squat"); assert.match(r[0].aria, /^Video, Goblet squat, Lower body, /);
});

test("R5-2: on his note's page opened from Videos (or Notes), another client's message, Show Conversation, then her name at the top: back on Videos (or Notes), his side", () => {
  const r = ok(P(), "bannerTrip");
  assert.deepStrictEqual([r.fromVideos.so, r.fromVideos.videosOwn], ["cvideos", true]);
  assert.deepStrictEqual([r.fromNotes.so, r.fromNotes.notesOwn], ["cnotes", true], "Notes on his side too (it came back on hers, before v367 as well)");
});

test("R5-3: after a reload on a note's page opened from the exercise's sheet, Notes opened later by its tile is on her side, as without the reload", () => {
  const r = ok(P(), "reloadTiles");
  assert.deepStrictEqual(r, { back: { so: "note" }, notesOwn: false });
});

test("R5-4: the swipe back from a page the message banner opened, to the conversation it left, brings in that conversation's exercise in the bar", () => {
  const r = ok(P(), "swipeCopy");
  assert.strictEqual(r.live, "Deadlift", "the other client's conversation painted the bar's pill last");
  assert.ok(r.copy.length && r.copy.every((x) => x === "Back squat"), JSON.stringify(r.copy));
  assert.deepStrictEqual(r.landed, { so: "post", name: "Back squat" });
});

test("R5-5: his video gone after 7 days, with words: its row on the sheet's Only you side says so (VoiceOver too); one with no words says it once", () => {
  const r = ok(P(), "goneVideo"), w = r.find((x) => /Knees/.test(x.t)), n = r.find((x) => x.t === "Video");
  assert.match(w.l, /Video deleted after 7 days · Cue: spread the floor\.$/); assert.match(w.aria, /Video deleted after 7 days/);
  assert.ok(!/^Video, Video,/.test(n.aria), n.aria);
});
