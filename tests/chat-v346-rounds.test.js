// v346 (the owner's plan of 5 Dec 2026: "once a note or video is added ... coach and client have the same way to chat"; a dot on See note,
// "red new, purple read"): its check rounds 10 to 12 found that the dot stayed red after a chat read and switched away from (round 10 F1), her
// "Not sent" video stayed on screen after she deleted it (F3), See note opened an empty sheet when his only note on a superset was a private one
// on the second exercise (F4), words and a picked video left in the first-note box went out of sight once the other person wrote (F5, round 11
// G2) and again when the chat emptied (round 12 H1), and a sent video's picked-file address was never let go (G3). None of them was driven by a
// test. Here headless Chrome runs the real page (chat-v346-rounds-probe.mjs, made-up people) on a 402-point phone.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "chat-v346-rounds-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
const scene = (k) => { assert.ok(!P.error, P.error); const s = P[k]; assert.ok(s && !s.error, k + ": " + (s && s.error)); return s; };

test("v346 (check round 10, F1): on a superset's card, the red dot of See note turns purple once its chat is read, even when the sheet was switched to the other exercise before it was closed (his app and hers)", () => {
  for (const who of ["his", "her"]) {
    const s = scene("f1_" + who);
    assert.deepStrictEqual([s.before && s.before.text, s.before && s.before.dot, s.before && s.before.ink], ["See note", "red", s.red], who + ": something new: See note with a red dot");
    assert.deepStrictEqual(s.opened, { rid: "a", chat: true, own: false }, who + ": See note opened Back squat's chat");
    assert.deepStrictEqual([s.switched && s.switched.rid, s.switched && s.switched.chat], ["b", false], who + ": switched to Leg curl (nothing on it)");
    assert.deepStrictEqual([s.after && s.after.dot, s.after && s.after.ink], ["purple", s.purple], who + ": closed: the dot purple, read");
  }
});

test("v346 (check round 10, F3): in her chat, a video that could not go (\"Not sent\") goes from the screen once she deletes it", () => {
  const s = scene("f3");
  assert.deepStrictEqual([s.before.notSent.length, s.before.deletes], [1, 1], "her chat shows the video that could not go, with Delete");
  assert.strictEqual(s.ask, "Delete this video?", "asked first");
  assert.deepStrictEqual(s.after.posts, ["herpost0001"], "deleted");
  assert.deepStrictEqual([s.after.notSent, s.after.deletes, s.sheet], [[], 0, true], "gone from her chat at once, the chat still up");
});

test("v346 (check round 10, F4): See note on a superset whose only note is his private one on the second exercise opens that note (Leg curl, Only you), not an empty sheet on the first", () => {
  const s = scene("f4");
  assert.deepStrictEqual([s.card && s.card.text, s.card && s.card.dot], ["See note", "purple"], "the card: See note, a purple dot");
  assert.deepStrictEqual(s.ps, { rid: "b", chat: false, own: true }, "the sheet on Leg curl, his Only you side");
  assert.deepStrictEqual([s.pick, s.side, s.title], ["b", ["own"], "Private note"], "Leg curl picked, Only you on, titled Private note");
  assert.ok(s.body.includes("Watch her left knee."), "his note shown: " + s.body.slice(0, 160));
});

test("v346 (check rounds 10 F5, 11 G2, 12 H1): words and a video left in the first-note box come into the chat's box when the other person writes on that exercise, and back into the first-note box when the chat empties (his app and hers)", () => {
  for (const who of ["his", "her"]) {
    const s = scene("f5_" + who);
    assert.deepStrictEqual(s.first, { chat: false, box: true }, who + ": nothing on the exercise yet: the first-note box");
    assert.deepStrictEqual(s.inChat, { chat: true, box: "Knee felt fine on these.", chip: true, videos: 1, len: "0:09" }, who + ": the other person wrote: the chat, its box holding the words and the video (" + JSON.stringify(s.inChat) + ")");
    assert.deepStrictEqual(s.emptied, { chat: false, box: "Knee felt fine on these.", thumb: true, remove: "Remove video" }, who + ": the chat emptied: the first-note box holds them again (" + JSON.stringify(s.emptied) + ")");
  }
});

test("v346 (check round 11, G3): a video picked with the chat's + and sent with the arrow lets go of its picked file's address (the phone keeps no copy of the file referenced) (his app and hers)", () => {
  for (const who of ["his", "her"]) {
    const s = scene("g3_" + who); assert.ok(!s.noChatVideos, who + ": the chat takes a video");
    assert.deepStrictEqual([s.before.alive, s.before.chip], [true, true], who + ": the picked video waits in the box, its address readable");
    assert.deepStrictEqual([s.after.chip, s.after.waiting], [false, false], who + ": sent: the box empty");
    assert.strictEqual(s.after.alive, false, who + ": its address let go once sent");
  }
});
