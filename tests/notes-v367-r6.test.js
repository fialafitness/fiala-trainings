// v367's check round 6 (the parent folder's checks-v316/v367/findings-r6/R6.txt), each fixed and checked here: the message banner's trip back to the
// side a new note was started on (R6-1), no filter brought in by the swipe back to his side (R6-2), a long note's page kept where it is (R6-3), a tap on a
// link note's words writes there and a selection on them stays (R6-4). In headless Chrome: notes-v367-r6-probe.mjs (a phone) and
// notes-v367-r6-mac-probe.mjs (a Mac window). Each check fails on round 6's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
let phone = null, mac = null;
const P = () => phone || (phone = run("notes-v367-r6-probe.mjs")), M = () => mac || (mac = run("notes-v367-r6-mac-probe.mjs"));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R6-1: a new note started with Videos' note button on her side; another client's message, Show Conversation, her name at the top: back on Videos, her side, where plain Back lands", () => {
  assert.deepStrictEqual(ok(P(), "bannerSide"), { so: "cvideos", videosOwn: false });
});

test("R6-2: the swipe back to Notes on his side (from a page the message banner opened) brings in no filter, his side having none", () => {
  const r = ok(P(), "swipeFilter");
  assert.ok(r.copy.length && r.copy.every((x) => x === false), JSON.stringify(r.copy));
  assert.deepStrictEqual(r.landed, { so: "cnotes", notesOwn: true, filter: false });
});

test("R6-3: a long note written at its foot, scrolled down: a click on Delete Note asks at once and the page stays put; leaving its box keeps the page where it is", () => {
  const d = ok(M(), "deleteClick");
  assert.ok(d.before > 100, "scrolled down: " + d.before); assert.strictEqual(d.during, d.before, "the page never moved under the pointer");
  assert.strictEqual(d.asked, "Delete this note?"); assert.strictEqual(d.kept, true, "Cancel keeps it");
  const b = ok(M(), "blurStays"); assert.ok(b.before > 100); assert.strictEqual(b.after, b.before);
});

test("R6-4: a note with a link: a tap on a word writes there (as Apple's text views), not at the note's end; words dragged over with the mouse stay selected", () => {
  const r = ok(P(), "tapCaret");
  assert.deepStrictEqual([r.box, r.focus], [true, true]);
  assert.ok(r.at >= r.start && r.at <= r.end, "the caret in Line 5: " + JSON.stringify(r));
  const s = ok(M(), "selectWords");
  assert.deepStrictEqual([s.view, s.box], [true, false], "the words stay, the box does not take their place");
  assert.ok(/^Keep the bar/.test(s.selected), JSON.stringify(s));
});
