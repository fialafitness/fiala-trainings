// v351 (the owner's asks and picks of 5 Dec 2026, after the pictures in .claude/mockups/gym/): "for when clients travel or maybe when I have a new
// client so they can send me what they have available"; the button "under the name and info, above the package", his pick the purple full-width
// button with a camera, "Record your gym" ("Put it there for me too"); "make sure they can add just pictures as well"; "I want to be able to add
// more than one video and picture at the time"; the filter "right to the message button". Its check rounds 29-33 fixed the bar's spacing on his
// Only you side (29 F1), the words for pictures (30 R30-4, R30-5; 31 R31-2), the template chooser's rows (33 R33-1) and the ✕'s tap (33 R33-3).
// gym.test.js and several.test.js read the markup and CSS as text and stand in for the drawing ("no canvas in Node"). Here headless Chrome runs
// the real page (look-v351-probe.mjs, a made-up client) on a 402-point phone: its layout, its canvas, CDP's own touches.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v351-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
const scene = (k) => { assert.ok(!P.error, P.error); const s = P[k]; assert.ok(s && !s.error, k + ": " + (s && s.error)); return s; };
const near = (a, b, what) => assert.ok(typeof a === "number" && Math.abs(a - b) < 0.5, what + " (" + a + ", wanted " + b + ")");

test("v351: Record your gym on the client's page (his view and hers): a purple button as wide as the cards, white words with a camera before them, under the name and its line, above the sessions card", () => {
  for (const who of ["his", "her"]) {
    const b = scene("button_" + who); assert.ok(b.shown, who + ": the button is on the page");
    assert.strictEqual(b.text, "Record your gym", who + ": its words");
    assert.deepStrictEqual([b.bg, b.ink], [b.brand, b.white], who + ": the app's purple, white words");
    assert.ok(b.icon && b.icon.w >= 20 && b.icon.r <= b.box.x + b.box.w / 2, who + ": the camera before the words (" + JSON.stringify(b.icon) + ")");
    assert.ok(b.plan, who + ": (the setup) the sessions card shows");
    near(b.box.x, b.plan.x, who + ": as wide as the cards (left)"); near(b.box.r, b.plan.r, who + ": (right)");
    assert.ok(b.box.y >= (b.line || b.name).b, who + ": under the name" + (b.line ? " and its line" : ""));
    assert.ok(b.box.b <= b.plan.y, who + ": above the sessions card");
    assert.ok(b.box.h >= 44, who + ": a tap target of at least 44");
  }
});

test("v351: a phone's photo sent to her gym (4032 by 3024, its GPS position in the Exif) is drawn on the phone at most 2048 on its long side, as a JPEG with no Exif left", () => {
  const s = scene("picture"); assert.ok(!s.noGym && !s.noPost, "her gym took the picture: " + JSON.stringify(s));
  assert.ok(s.photo.exif, "(the setup) the photo carries Exif with a GPS position");
  assert.deepStrictEqual(s.post.video, { secs: 0, w: 2048, h: 1536, type: "jpg" }, "the post: a picture, 2048 by 1536");
  assert.deepStrictEqual(s.drawn, { type: "image/jpeg", jpeg: true, exif: false, w: 2048, h: 1536 }, "the file kept to send: a JPEG 2048 by 1536, no Exif (no GPS)");
});

test("v351 (check round 29, F1): on the Notes page's Only you side, Messages and Select stand 12 apart, the bar's spacing, as Messages, the filter and Select do on the With side", () => {
  const s = scene("bar"); assert.ok(!s.noTile && !s.noOwn, "the Notes page and its Only you side: " + JSON.stringify(s));
  const w = s.withSide; assert.ok(w.msg && w.filter && w.select, "With: Messages, the filter, Select");
  near(w.filter.x - w.msg.r, 12, "With: Messages to the filter"); near(w.select.x - w.filter.r, 12, "With: the filter to Select");
  const o = s.ownSide; assert.ok(o.msg && o.select && !o.filter, "Only you: Messages and Select, no filter");
  near(o.select.x - o.msg.r, 12, "Only you: Messages to Select");
  near(o.select.r, w.select.r, "Select at the bar's end on both sides");
});

test("v351 (check rounds 30 R30-4, R30-5 and 31 R31-2): the gym's words name pictures: her sheet and his, a full gym, a picture's line in the chat, Save picture, and a touch and hold on it asks \"Delete this picture?\"", () => {
  const her = scene("sheet_her"); assert.ok(!her.noGym, "her gym's sheet");
  assert.strictEqual(her.title, "Gym & equipment");
  assert.strictEqual(her.hint, "Show your coach where you train: a short video or pictures of the equipment, or a few words.", "her sheet invites pictures");
  assert.strictEqual(her.placeholder, "Describe your gym, or add a picture or video of it");
  assert.ok(her.text.includes("pictures and videos are deleted 7 days after your coach opens them"), "her foot: " + her.text);
  const his = scene("sheet_his");
  assert.strictEqual(his.hint, "Where Jane trains: a short video or pictures of the equipment, or a few words.");
  assert.strictEqual(his.placeholder, "Describe the gym, or add a picture or video of it");
  assert.ok(his.text.includes("Jane sees your notes, pictures and videos in the Coaching tab."), "his foot says what Jane sees (R31-2): " + his.text);
  assert.strictEqual(scene("full").full, "Your gym holds 300 notes, pictures and videos, the most it can. Delete one to add another.", "a full gym counts pictures too (R31-2)");
  const hp = scene("pic_his"); assert.ok(hp.thumb, "his chat shows her picture");
  assert.deepStrictEqual([hp.label, hp.caption, hp.save], ["Open picture", "Deletes 7 days after you open it", "Save picture"], "his: a picture's words");
  assert.deepStrictEqual(hp.hold, { up: true, title: "Delete this picture?" }, "his touch and hold on it: its menu's Delete asks about a picture (v363: Delete in the hold's menu)");
  const sp = scene("pic_her"); assert.ok(sp.thumb, "her chat shows her picture");
  assert.deepStrictEqual([sp.label, sp.caption], ["Open picture", "Deletes 7 days after your coach opens it"], "hers: a picture's words");
  assert.deepStrictEqual(sp.hold, { up: true, title: "Delete this picture?" }, "her touch and hold on it: its menu's Delete asks about a picture (v363)");
});

test("v351 (check round 33, R33-1): the template chooser's rows (From template, for a client) touch as before, each card with its Use right beside it, nothing clipped", () => {
  const s = scene("chooser"); assert.ok(!s.noFill, "From template on the empty workout");
  assert.ok(s.rows.length === 3, "three templates to choose from: " + JSON.stringify(s.rows.map((r) => r.text)));
  near(s.rows[0].box.y - s.list.y, 1, "the first row at the list's top");
  for (let k = 1; k < s.rows.length; k++) near(s.rows[k].box.y, s.rows[k - 1].box.b, "row " + (k + 1) + " right under row " + k);
  for (const r of s.rows) { near(r.use.x, r.card.r, r.text + ": Use right beside its card"); assert.strictEqual(r.overflow, "visible visible", r.text + ": nothing clipped"); }
});

test("v351 (check round 33, R33-3): the ✕ of a video waiting in the chat's box, and in the note sheet's box, takes a finger landing 4 or 9 points above it (its whole 44-point tap)", () => {
  const s = scene("xtap"); assert.ok(!s.noChatVideos, "the chat takes a video");
  for (const k of ["chat", "sheet"]) {
    const x = s[k]; assert.ok(x && x.box, k + ": the ✕ is there");
    assert.strictEqual(x.label, "Remove video", k + ": VoiceOver: Remove video");
    assert.deepStrictEqual([x.above4, x.above9], ["the ✕", "the ✕"], k + ": a finger 4 and 9 above it lands on the ✕");
  }
});

test("v351: the gym in copper (his pick: \"as long as copper is different from gold\"): \"Gym\" with a camera in his Notes, a copper mark on a gym picture in his Videos, the camera on copper in his Unread and hers, and \"Gym\" in the message banner", () => {
  const s = scene("copper"); assert.ok(!s.noGym, "the gym");
  assert.strictEqual(s.copper, "rgb(154, 91, 52)", "(the setup) copper is #9a5b34");
  assert.deepStrictEqual(s.notes, [{ text: "Gym", color: s.copper, svg: true }], "his Notes: \"Gym\" in copper with a camera before it");
  assert.ok(s.videos.length === 1 && s.videos[0].bg === s.copper && s.videos[0].svg && s.videos[0].box.w === 18, "his Videos: a copper mark with a camera on the picture: " + JSON.stringify(s.videos));
  for (const k of ["hisUnread", "herUnread"]) assert.deepStrictEqual(s[k], [{ bg: s.copper, ink: s.white, svg: true }], k + ": the camera on copper");
  assert.ok(s.banner.up && s.banner.msg === "Gym: Found a squat rack too.", "the banner: \"Gym\" where an exercise stands: " + JSON.stringify(s.banner));
  assert.ok(/^Gym & equipment · /.test(s.banner.where), "opened: the gym's sheet named, no workout: " + s.banner.where);
});
