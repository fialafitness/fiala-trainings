// v346 (the owner's plan of 5 Dec 2026): "once a note or video is added ... coach and client have the same way to chat"; "If the chat gets long
// and I scroll ... it smoothly moves to the top ... with chevrons to switch exercise"; "I don't mind the name cut off with ... as long as when I
// click the chevron it shows the full name"; the top-right button to the conversation in Coaching, for a client too. Check round 11 (G1): a pull
// that began on the send arrow sent the words as it closed the sheet. Round 12 (H3): a touch that scrolled the chat from the exercise's name
// left the keyboard no ring there. No test scrolled the chat, pressed its buttons or touched its arrow and name. Here headless Chrome runs the
// real page (chat-v346-probe.mjs, made-up people) on a 402-point phone, with CDP's own touches and keys.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "chat-v346-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
const LONG = "Single-Arm Dumbbell Romanian Deadlift to Overhead Press with a Pause";
const scene = (k) => { assert.ok(!P.error, P.error); const s = P[k]; assert.ok(s && !s.error, k + ": " + (s && s.error)); return s; };

test("v346: the chat's exercise name heads it (a long name on several lines, its pop-up over the words); scrolled past it, the title is that name, cut short with …, with its switch, whose menu names each exercise whole; scrolled back, the title again", () => {
  const c = scene("compact");
  assert.ok(!c.atEnd.noTitle, "the sheet has a title for the exercise's name");
  const e = c.atEnd; assert.ok(e.room > 100, "a chat long enough to scroll (" + e.room + ")");
  assert.ok(e.scrolled >= e.room - 1, "the chat opens at its newest");
  assert.deepStrictEqual([e.compact, e.hidden, e.inert, e.ctOpacity, e.h3Opacity], [true, "false", false, "1", "0"], "past the name: the title is the name with its switch, the sheet's own title gone");
  assert.ok(e.title && e.title.text === LONG && e.title.cut && e.title.overflow === "ellipsis" && e.title.wrap === "nowrap", "the title: the name on one line, cut short with …: " + JSON.stringify(e.title));
  assert.deepStrictEqual(e.title.options, [LONG, "Plank"], "its switch's menu names each exercise whole");
  const t = c.atTop; assert.deepStrictEqual([t.compact, t.hidden, t.inert, t.h3Opacity], [false, "true", true, "1"], "scrolled back to the name: the sheet's title again, the name's switch out of reach in the title");
  assert.ok(t.head && t.head.lines >= 2, "the long name on " + (t.head && t.head.lines) + " lines in the head");
  assert.ok(t.head.name.y >= t.body.y && t.head.name.b <= t.body.b, "in sight at the top");
  assert.deepStrictEqual([t.head.select.x, t.head.select.y, t.head.select.w, t.head.select.h], [t.head.pick.x, t.head.pick.y, t.head.pick.w, t.head.pick.h], "the pop-up laid over the whole name and its chevron: a tap anywhere on it opens the menu");
  assert.deepStrictEqual(t.head.options, [LONG, "Plank"], "the head's menu: each name whole");
  assert.strictEqual(c.back.compact, true, "scrolled down again: the name's title again");
  assert.deepStrictEqual(c.switched, { rid: "b", chat: false }, "Plank picked in the title's switch: the sheet on Plank (nothing on it yet: its first-note page)");
});

test("v346: the chat's top-right button, Show Conversation, closes the sheet and opens that exercise's conversation page; Back comes back to the workout (his app and hers)", () => {
  for (const [who, me, them] of [["his", "You: Brace first.", "Jane: Felt my lower back round"], ["her", "You: Felt my lower back round", "Michal: Brace first."]]) {
    const s = scene("page_" + who);
    assert.strictEqual(s.before.label, "Show Conversation", who + ": the button VoiceOver hears");
    assert.ok(s.before.box && s.before.box.r > 380 && s.before.box.y < 100, who + ": at the top right (" + JSON.stringify(s.before.box) + ")");
    assert.deepStrictEqual([s.after.sheet, s.after.page, s.after.workout, s.after.name], [false, true, false, "Back Squat"], who + ": the sheet closed, Back Squat's conversation page up");
    assert.ok(s.after.thread.includes(me) && s.after.thread.includes(them), who + ": the conversation, as the chat held it: " + s.after.thread);
    assert.deepStrictEqual([s.back.page, s.back.workout, s.back.view], [false, true, { name: "training", id: "t1" }], who + ": Back: the workout again");
  }
});

test("v346 (check round 11, G1): a tap on the chat's send arrow sends at once and the box keeps the focus, so the keyboard stays up; a pull begun on the arrow sends nothing and the words stay in the box (his app and hers)", () => {
  for (const who of ["his", "her"]) {
    const s = scene("send_" + who), list = who === "his" ? "answers" : "posts"; assert.ok(!s.noBar, who + ": the chat has its send bar");
    assert.deepStrictEqual(s.tap[list].slice(-1), ["Will do, thanks!"], who + ": the tap sent the words (" + JSON.stringify(s.tap[list]) + ")");
    assert.deepStrictEqual([s.tap.box, s.tap.focus, s.tap.sheet], ["", "psChatText", true], who + ": the box emptied and still focused, the sheet up");
    assert.deepStrictEqual(s.pull[list], s.tap[list], who + ": the pull from the arrow sent nothing");
    assert.deepStrictEqual([s.pull.box, s.pull.draft], ["Second thought", "Second thought"], who + ": the words stay, as the chat's draft");
  }
});

test("v346 (check round 12, H3): the exercise name's focus ring is the keyboard's only: none on a pop-up focused as a finger focuses it; after a finger scrolled the chat from the name, the keyboard's Tab back to it shows the ring", () => {
  const r = scene("ring"); assert.ok(!r.noPick, "the superset's name, a pop-up, heads the chat");
  assert.deepStrictEqual([r.touched.tapped, r.touched.focused], [true, false], "a finger landed on the name and scrolled: marked as touched, never focused");
  assert.ok(r.tabbed, "Tab reaches the name's pop-up");
  assert.deepStrictEqual([r.tabbed.tapped, r.tabbed.visible, r.tabbed.outline], [false, true, "solid"], "the keyboard's place on it: the ring shows (" + r.tabbed.tabs + " Tabs)");
  assert.deepStrictEqual([r.webkit.tapped, r.webkit.visible, r.webkit.outline], [true, true, "none"], "focused as WebKit focuses a tapped pop-up (focus-visible): no ring");
});

test("v346: the chat's + opens the phone's own picker for pictures and videos (pictures on an exercise since v421; several at once, no camera forced: on an iPhone Photo Library, Take Photo or Video, Choose File); the picked video waits in the box as a chip with its picture, its length and its ✕, which takes it out; the gym's + the same (v351)", () => {
  const s = scene("plus"); assert.ok(!s.noPlus, "the chat has its +");
  assert.strictEqual(s.label, "Add pictures or videos", "VoiceOver: Add pictures or videos");
  assert.deepStrictEqual(s.opened, { accept: "image/*,video/*", multiple: true, capture: null, type: "file" }, "the + opens the phone's picker for pictures and videos, several at once, the camera not forced");
  assert.strictEqual(s.video.shown, true, "the picked video waits in the box");
  assert.deepStrictEqual(s.video.items.map((v) => [v.media, v.src, v.len, v.x]), [["video", true, "0:09", "Remove video"]], "its chip: the video's own picture, its length, its ✕");
  assert.ok(s.video.items[0].box.w >= 60 && s.video.items[0].box.h >= 80, "a chip big enough to see (" + JSON.stringify(s.video.items[0].box) + ")");
  assert.deepStrictEqual(s.removed, { shown: false, items: [], waiting: false }, "the ✕ took it out");
  assert.strictEqual(s.gymLabel, "Add pictures or videos", "the gym's +: pictures or videos");
  assert.deepStrictEqual(s.gymOpened, { accept: "image/*,video/*", multiple: true, capture: null, type: "file" }, "the gym's + offers pictures too");
  assert.deepStrictEqual(s.picture.items.map((v) => [v.media, v.src, v.len, v.x]), [["img", true, "", "Remove picture"]], "a picture's chip: the picture itself, no length, its ✕");
});
