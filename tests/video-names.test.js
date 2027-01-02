// v423. The owner's "Repair the videos" (1 Jan 2027): from Single Kettlebell Shoulder Press to Suitcase Carry the built-in videos stood one line off, so Skipping played
// skull crushers and Suitcase Carry a sumo deadlift (the sheet the list was made from had them so, 1 Oct 2026), and 39 pointed at videos YouTube no longer has.
// video-titles.json holds each video's title as YouTube gave it on the day in "asked" (`python3 tools/video_titles.py` asks again and adds new ones), "read" the pairs
// whose title does not name the exercise in its own words, or fits a neighbour in the list better, and that were read by eye, "gone" the videos YouTube had no more. On v422 the last three tests fail.
import fs from "node:fs"; import { test, assert } from "./assert.js";
import { NAMES, VIDEOS, ALIASES } from "../app/catalog.js"; import { strays } from "./video-fit.js";
const here = new URL(".", import.meta.url), json = (f) => JSON.parse(fs.readFileSync(new URL(f, here), "utf8")), K = json("video-titles.json");

test("the catalog the app loads is the three source lists, letter for letter (python3 tools/embed.py after any change to them)", () => {
  assert.deepStrictEqual(NAMES, fs.readFileSync(new URL("../exercises.txt", here), "utf8").split("\n").map((l) => l.trim()).filter(Boolean));
  const videos = json("../exercise-videos.json"); assert.deepStrictEqual(Object.entries(VIDEOS), Object.entries(videos), "the videos, in the list's own order");
  assert.deepStrictEqual(ALIASES, json("../exercise-aliases.json"));
  for (const id of Object.values(VIDEOS)) assert.ok(/^[\w-]{11}$/.test(id), "a YouTube id: " + id);
});

test("every built-in video's title names its exercise and no neighbour's better, or the pair was read by eye: names and videos never stand a line apart again", () => {
  const unasked = [...new Set(Object.values(VIDEOS))].filter((id) => typeof K.titles[id] !== "string" || !K.titles[id]);
  assert.ok(!unasked.length, unasked.length + " video(s) with no title kept (python3 tools/video_titles.py, then read what this test lists): " + unasked.join(" "));
  const off = strays(VIDEOS, K.titles).filter(([name, id]) => K.read[name] !== id).map(([name, , why]) => name + " " + why);
  assert.ok(!off.length, off.length + " to watch; then the right video goes on the exercise, or the pair into \"read\" of tests/video-titles.json: " + off.join("; "));
  const stale = Object.entries(K.read).filter(([name, id]) => VIDEOS[name] !== id).map(([name]) => name);
  assert.ok(!stale.length, "\"read\" holds only pairs that still stand: " + stale.join("; "));
});

test("the stretch that had slipped: each of these plays its own exercise", () => {
  const plays = (name) => K.titles[VIDEOS[name]] || "";
  for (const [name, own, not] of [["Skipping", /skipping/i, /skull/i], ["Skull Crusher", /skull ?crusher/i, /skipping/i], ["Suitcase Carry", /suitcase/i, /sumo/i], ["Static Lunge", /static lunge/i, /step down/i], ["Sled Push", /sled push/i, /bodysaw/i],
    ["Single-Arm Dumbbell Row", /single arm dumbbell row/i, /z press/i], ["Single-Arm Dumbbell Press", /dumbbell press/i, /row/i], ["Sissy Squat", /sissy/i, /\b\B/], ["Stir-the-Pot", /stir the pot/i, /straddle/i], ["Strict Overhead Press", /strict press/i, /suitcase/i],
    ["Smith Machine Squat", /smith machine squat/i, /calf/i], ["Single-Leg Glute Bridge", /glute bridge/i, /hamstring curl/i], ["Stretch \u2013 Child's Pose", /child/i, /cobra/i], ["Step Down", /step down/i, /step up/i]]) {
    assert.ok(own.test(plays(name)), name + " plays \u201c" + plays(name) + "\u201d"); assert.ok(!not.test(plays(name)), name + " no longer plays its neighbour's");
  }
  assert.notStrictEqual(VIDEOS["Skipping"], VIDEOS["Skull Crusher"]);
});

test("no exercise points at a video YouTube no longer has; one whose video is gone has none", () => {
  const gone = new Set(K.gone); assert.ok(gone.size >= 39);
  const dead = Object.entries(VIDEOS).filter(([, id]) => gone.has(id)).map(([name]) => name); assert.ok(!dead.length, "their video is gone from YouTube: " + dead.join("; "));
  for (const name of ["Ab Wheel Iso", "Single Kettlebell Shoulder Press", "Standing Oblique Crunch"]) { assert.ok(NAMES.includes(name), name + " is still an exercise"); assert.strictEqual(VIDEOS[name], undefined); }
  assert.ok(VIDEOS["Barbell Curl"] && /barbell curl/i.test(K.titles[VIDEOS["Barbell Curl"]]), "Barbell Curl has the list's other barbell curl video");
});
