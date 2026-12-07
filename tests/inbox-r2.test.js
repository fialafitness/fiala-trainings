// v358's check round 2 (6 Dec 2026): the coach's Notifications, measured on the real page in headless Chrome (chrome-page.js), the probe in a process
// of its own. R2-1: round 1's rule for the wheel (B8) sat before the sheets' own overscroll none, which weighs the same, so it never applied: on a Mac a
// wheel or trackpad over a row scrolled nothing. R2-3: below 382 points, with Messages in the bar, a workout opened from a notification pushed
// its … 9 points from the screen's edge. R2-4: beside the home circle a conversation's title sat 28 right of centre even when it fit.
// (R2-2, Clear and a paused client, is in inbox.test.js.)
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (name) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r2-" + name + "-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
const run2 = (name, ...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r2-" + name + "-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("R2-1: on a Mac a wheel over a row scrolls the Notifications list (the rows read auto; the list's scroller keeps the sheets' none, for the slide down)", () => {
  const r = run("wheel");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.tall, r.styles, r.scroller], [true, ["auto", "auto", "auto"], "none"]);
  assert.ok(r.scrolled >= 300, "five notches over a row's name scrolled " + r.scrolled);
});

test("R2-3: on a 375-point iPhone, a finished workout opened from a notification keeps its … 16 from the screen's edge when Messages is in the bar (the home circle steps aside below 382, as round 1's B3 at 370)", () => {
  const a = run2("narrow", "375", "phone"), b = run2("narrow", "382", "phone"), c = run2("narrow", "375", "none");
  for (const r of [a, b, c]) assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([a.notif.home, a.notif.more, a.direct.more], [null, 359, 359], "375 with a phone number: no home circle, the … where it is from her page");
  assert.deepStrictEqual([b.notif.home, b.notif.more], [116, 366], "382: room for all of them, the home circle stays");
  assert.deepStrictEqual([c.notif.home, c.notif.more], [116, 359], "375 with no phone number: room for the home circle");
});

test("R2-4: a conversation opened from a notification keeps its title centred while it fits, as from her Coaching tab; a long one stops 4 short of the home circle; a workout's page shows no title", () => {
  const a = run2("title", "402", "Row"), b = run2("title", "402", "Single-arm", "dumbbell", "Romanian", "deadlift"), c = run2("title", "1280", "Back", "squat");
  for (const r of [a, b, c]) assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([a.notif.homeOn, a.notif.off, a.own.off], [true, 0, 0], "Row on a 402-point phone: centred, as from her page");
  assert.deepStrictEqual([c.notif.off, c.own.off], [0, 0], "Back squat on the Mac: centred");
  assert.ok(b.notif.clear >= 4 && b.notif.clear < 5, "a long name moves right only as far as it must: " + b.notif.clear + " from the circle");
  assert.deepStrictEqual([a.workout.homeOn, a.workout.shown], [true, false], "a finished workout from a notification: the home circle, and no title in the bar");
});
