// Where nobody can type in a workout's title it is plain words, and a tap on it does nothing (the owner's "Client can't change the name of the workout", 30 Dec 2026, to a picture of the white box with its
// purple ring that opened under a client's finger): in the client's app, in the coach's Client view and in Reorder. The tap had left its mark too: while such a box had the focus, the title or an
// exercise's name, the swipe back from the edge did nothing until a tap somewhere else, and after one on a name the coach's change to that workout did not come in either. The page plays in title-tap-probe.mjs (the real one,
// headless Chrome, real touches and a real mouse). All fail on the release before it but five, which say what was right and stays so: the two with words picked in a name, the two with a video or the box for its link open, and the
// finger's tap near the foot of the day. That one, and on an iPhone the swipe back begun beside the title, failed on a build before this one was done (check round 1; Chrome hands a touch just beside a box to that box, so there
// the swipe fails on the release before too).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const o = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "title-tap-probe.mjs")], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 24 }).trim().split("\n").pop());
const TITLE = "Heavy pulling, gripping and jumping, gym day", NONE = "rgba(0, 0, 0, 0)";
const plain = (x, day, who, focus = "nothing") => { assert.deepStrictEqual([x.focus, x.ro, x.tab], [focus, true, -1], who); assert.deepStrictEqual([x.round, x.fill, x.ring], ["0px", NONE, NONE], who + ": no box"); assert.deepStrictEqual([x.row, x.day], [60, day], who + ": nothing moved"); };
const boxed = (x, day, who) => { assert.deepStrictEqual([x.focus, x.ro, x.tab, x.round, x.row, x.day], ["title", false, 0, "14px", 76, day], who); assert.ok(x.fill !== NONE && x.ring !== NONE, who + ": its box and its ring"); };

test("the client's app: a tap on the workout's title opens no box, takes no key and moves nothing, and Tab passes it by; it leaves the title no focus either (with one, an iPhone shows its own AutoFill bubble at the next tap); brought to it by code, as a Mac's VoiceOver does, it looks the same", () => {
  assert.ok(!o.error, o.error); assert.deepStrictEqual(o.errs, []);
  for (const k of ["before", "tapped", "key"]) { plain(o.client[k], 149, k); assert.deepStrictEqual([o.client[k].title, o.client[k].says], [TITLE, TITLE], k); }
  plain(o.client.led, 149, "led", "title");
});
test("right after such a tap the swipe back from the edge goes back; and after a tap on an exercise's name, which takes the focus and no keyboard (each did nothing until a tap somewhere else)", () => {
  assert.deepStrictEqual(o.client.swipe, { under: true, on: "client" }, "the title"); assert.deepStrictEqual(o.name.focus, ["TEXTAREA", true, true], "the name has the focus"); assert.deepStrictEqual(o.name.swipe, { under: true, on: "client" }, "the name");
});
test("with words picked in an exercise's name the swipe back waits, as it did: their handles may stand by the edge", () => { assert.deepStrictEqual(o.picked, { under: false, on: "training" }); });
test("the coach changes an exercise while the client's finger has just been on its name: the next sync brings it and the card shows it (the sync passed the workout over, and the card kept the old one, until a tap somewhere else)", () => { assert.deepStrictEqual(o.plan, [true, "front squat", "front squat"]); });
test("with that exercise's video open the sync leaves the workout for later, as it did after a tap on its name, so the video is not closed under the finger; after a tap somewhere else the change comes", () => { assert.deepStrictEqual(o.video, [true, [true, "goblet squat", "goblet squat"], true, [false, "front squat", "front squat"]]); });
test("a button of the cards that was only tapped does not hold the coach's change back either (in Chrome it keeps the focus: a client who had watched a video and closed it saw the old plan until a tap somewhere else); while a menu hangs from the cards, a keyboard stands on a button there, or a mouse holds one down, the change waits as before", () => {
  assert.deepStrictEqual(o.button, { closed: [true, false], tapped: ["vid-btn", false, "side plank"], menu: ["name-pop", true, "plank"], keyboard: ["name-pop", false, "plank"], held: ["vid-btn", false, "plank", true] });
});
test("the coach's box for a video's link, a wrong one typed in it and Save tapped: it stays open for mending, so a change to another exercise waits, as it did, and does not close it with the link in it; once it is closed the change comes", () => {
  const LINK = "https://example.com/hop"; assert.deepStrictEqual(o.link, { refused: [true, LINK], held: ["BUTTON", false, "plank"], after: [true, LINK], closed: [false, "BODY", false, "side plank"] });
});
test("with words picked in that name the sync leaves the workout for later, as it did, so they are not dropped under the finger", () => { assert.deepStrictEqual(o.planPicked, [true, "goblet squat", "goblet squat"]); });
test("the Coach view: the title typed in as before; switched to Client with its box still open it is plain words there, a tap does nothing, and back in the Coach view it opens again, at a tap and never by itself", () => {
  plain({ ...o.coach.before, ro: true, tab: -1 }, 209, "before"); assert.deepStrictEqual([o.coach.before.ro, o.coach.before.tab], [false, 0]); boxed(o.coach.tapped, 225, "tapped"); boxed(o.coach.typed, 225, "typed"); assert.ok(o.coach.typed.title.length === TITLE.length + 2 && o.coach.typed.title === o.coach.typed.says, o.coach.typed.title);
  plain(o.coach.look, 149, "Client"); plain(o.coach.lookTapped, 149, "Client, tapped"); assert.strictEqual(o.coach.look.title, o.coach.typed.title, "what was typed stays"); assert.deepStrictEqual([o.coach.back.focus, o.coach.back.ro, o.coach.back.tab, o.coach.back.ring], ["nothing", false, 0, NONE]); boxed(o.coach.again, 225, "Coach again");
});
test("words picked in the title in the Client view, or the caret that a click there leaves in Safari, are let go as the Coach view comes, or the next key would be typed into the title with nothing open (Safari on a Mac: they stayed through that click); words picked elsewhere on the page stay", () => { assert.deepStrictEqual(o.let, [[1, 0, false], [1, 1, true], [1, 0, false]]); });
test("Reorder: the title is plain words while the exercises are put in order, a tap does nothing; after Done it opens again", () => {
  for (const k of ["on", "tapped"]) plain(o.order[k], o.order[k].day, k); const { focus, ro, tab, round } = o.order.done; assert.deepStrictEqual([focus, ro, tab, round], ["title", false, 0, "14px"]);
});
test("the client's app: a tap on the title's words is its row's down to its last line's foot, never the calendar's or the time's under it (a phone hands a tap on a thing that takes none to the nearest that does)", () => { assert.deepStrictEqual(o.under, Array(6).fill("nothing")); });
test("the Coach view, the title just typed in: a tap near the foot of the day or of the time under it is still that button's (the title's box goes with the press, and what is under it moves up only after the tap)", () => {
  assert.deepStrictEqual(o.foot, { tDate: [76, "tDate", false, 60], tTime: [76, "tTime", false, 60] });
});
test("the same by a mouse, which a hand holds down for a tenth of a second: the title's row keeps its place until the click has come, then gives its room back; under a press held for longer than any click it gives it back too (on a Mac the lower third of the day took no click)", () => {
  assert.deepStrictEqual([o.press.day, o.press.time], [["tDate", 76, 76, 60], ["tTime", 76, 76, 60]]); assert.deepStrictEqual(o.press.long.slice(1), [76, 60, 60]);
});
test("the Coach view: the swipe back begins beside the title's words, above them and under them, where its box reaches at rest; on the words it does not, as before", () => { assert.deepStrictEqual(o.beside, { left: "client", above: "client", under: "client", on: "training" }); });
