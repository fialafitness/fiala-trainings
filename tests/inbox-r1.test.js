// v358's check round 1 (lens A, 6 Dec 2026): the coach's Notifications, measured on the real page in headless Chrome (chrome-page.js), each probe in a
// process of its own (inbox-r1-*-probe.mjs, the reviewer's). A1: inboxTap hid every page before go(), so the Clients page's place was recorded as 0.
// A2: two page changes in one turn left her page with no picture for the swipe back. A3: the swipe back's copy of the bar kept the tray's old number.
// A4: Back to a conversation passes through her page, which ended the trip (no home button any more). A6: the whole sheet scrolled, its cross and
// Clear with it. (A5, a paused client's "missed" notifications, is in inbox.test.js.)
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (name) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r1-" + name + "-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("A1: Back from a notification's trip, step by step, and the home button, put the Clients list back where it was (600 stays 600, as from its own row)", () => {
  const r = run("scroll");
  assert.deepStrictEqual([r.list.yBack, r.inbox.yBack, r.home.yBack], [600, 600, 600]);
});
test("A2: her page is pictured for the swipe back from what a notification opened (a note, a finished workout), as from her own Unread", () => {
  const r = run("shot");
  assert.ok(r.inboxNote.shots.includes(r.inboxNote.backTo), "the note's trip");
  assert.ok(r.inboxDone.shots.includes(r.inboxDone.backTo), "the workout's trip");
});
test("A3: the bar the swipe back brings in shows the tray's number as it is now, not the one it last showed", () => {
  const r = run("badge");
  assert.deepStrictEqual([r.onHer.copyText, r.onHer.newNow, r.landed.text], ["1", 1, "1"]);
});
test("A4: the conversation a notification opened keeps its home button after its workout and Back, and so does her Notes page under it; Back to her Coaching tab ends the trip", () => {
  const r = run("post"), at = [0, 1, 2, 3, 4];
  assert.deepStrictEqual(at.map((k) => r[k].page), ["post", false, "post", "cnotes", false]);
  assert.deepStrictEqual([...at.map((k) => r[k].home), r[3].trail, r[4].trail], [true, true, true, true, false, "c2", null]);
});
test("A6: with many notifications the sheet's head stays (the cross and Clear at its top); only the list scrolls", () => {
  const r = run("many");
  assert.deepStrictEqual([r.before.sheetOverflowY, r.after.x.y, r.after.clear.y], ["hidden", 16, 16]);   // (41 before 28 Dec 2026: the card stood 24 lower on a phone, with a 1-point line along its top)
});
