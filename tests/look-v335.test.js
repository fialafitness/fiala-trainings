// v335 (the owner's asks and picks of 2 Dec 2026, each after pictures: "settings organized as Apple ones .. personal details -> that opens name email etc",
// "the clients should see the goals as well ... and should be able to change the goals", "Notes ... more Apple like", the Notes tab renamed Coaching)
// and the fixes of its check rounds. Until now these were pinned as markup text or not tested at all. Here headless Chrome plays them on the real
// page (look-v335-probe.mjs, a made-up client): real clicks, a real Enter key, a real finger from the screen's edge, a real reload.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v335-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + (P[k] && P[k].error)); return P[k]; };

test("v335: the plan card on her page (\"Tap to change the date\") opens Plan & Access at once, her plan in it, Back named for her (v356: Back goes to her page, where the tap was: look-v356.test.js)", () => {
  const r = ok("plan");
  assert.ok(r.before.card && r.before.shown.includes("vClient"), "the plan card on her page");
  assert.strictEqual(r.page.open, "plan", "one tap: Plan & Access");
  assert.deepStrictEqual(r.shown, ["vPlanAccess"]); assert.strictEqual(r.title, "Plan & Access");
  assert.strictEqual(r.plan, "4-Week Plan", "her plan in its Plan row");
  assert.strictEqual(r.back, "Jane Smith", "Back says where it goes");
});

test("v335: the words he sees: Coaching in the tab bar; her card's rows as Fitness's Account (Personal Details to Privacy); Delete Client, red on red, a button of its own at the foot", () => {
  const r = ok("words");
  assert.strictEqual(r.tabWords, "Coaching", "the Notes tab renamed");
  assert.deepStrictEqual(r.rows.map((x) => x.text), ["Personal Details", "Health Details", "Health & Safety", "Goals", "Plan & Access", "Privacy"]);   /* (v374, the match list: Weights in, lb | kg, on the card itself in place of Units of Measure: v374-match.test.js) */
  const { del } = r; assert.deepStrictEqual([del.text, del.color, del.bg], ["Delete Client", r.red[0], r.red[1]], "Delete Client in his red on red (his pick of 29 Dec 2026; a red row of a list until then)");
  for (const x of r.rows) assert.notStrictEqual(x.color, r.danger, x.text + ": not red");
  assert.ok(r.rows.every((x) => del.box.y >= x.box.b), "at the foot, below every other row");
  assert.ok(r.rows.every((x) => Math.abs(x.box.w - r.rows[0].box.w) < 0.5 && x.box.h >= 44) && del.box.h >= 44, "every row full width, a tap target of 44 at least"); assert.ok(Math.abs(del.box.x + del.box.w / 2 - (r.rows[0].box.x + r.rows[0].box.w / 2)) < 0.5 && del.box.w >= r.rows[0].box.w - 34, "the button as wide as Settings' buttons, in the middle of the lists");
});

test("v335 (check round F3): goals in words are cut at 500 as the server's rule counts them (code points), never through an emoji; 500 with emoji is kept whole", () => {
  const r = ok("goals");
  assert.ok(r.box, "the Goals page's box shows (" + JSON.stringify(r.page) + ")");
  assert.deepStrictEqual(r.over, { units: 501, cps: 500, last: "1f44d", lone: false, saved: true, savedCps: 500 }, "502 code points typed: 500 kept, the thumbs-up whole (its skin tone, past 500, goes), and that is what is saved");
  assert.deepStrictEqual(r.exact, { units: 502, cps: 500, last: "1f600", lone: false, saved: true, savedCps: 500 }, "500 code points (502 of the browser's units): nothing cut");
});

test("v335: the health question asks itself only on her two health pages: her Goals page asks nothing", () => {
  const r = ok("ask");
  assert.ok(r.goalsOpened && r.onGoals.page.open === "goals", "her Goals page, from her Settings");
  assert.deepStrictEqual(r.onGoals.sheets, [], "no question over Goals");
  assert.ok(r.healthOpened && r.onHealth.page.open === "health");
  assert.ok(r.onHealth.sheets.some((s) => /^hq-ask/.test(s) && /health details/i.test(s)), "Health Details asks: " + JSON.stringify(r.onHealth.sheets));
});

test("v335 (check round UI #6): his note's Delete Note asks, deletes, and goes back one step to his notes as Back does, no step added to the browser's history; the browser's Back then goes to her page", () => {
  const r = ok("del");
  assert.strictEqual(r.note.words, "Call her physio on Monday"); assert.strictEqual(r.note.nav.depth, r.list.depth + 1, "the note one step past his notes");
  assert.ok(r.asked, "asked first");
  assert.deepStrictEqual(r.after.notes, ["n2"], "that note deleted, the other kept");
  assert.deepStrictEqual(r.after.page, { open: "cnotes", from: false }); assert.deepStrictEqual(r.after.shown, ["vCoachNotes"]);
  assert.ok(r.after.own, "on his own side (Only you)"); assert.strictEqual(r.after.rows.length, 1);
  assert.deepStrictEqual([r.after.nav.depth, r.after.nav.state], [r.list.depth, r.list.state], "the app's steps and the browser's: as before the note opened");
  assert.deepStrictEqual([r.browserBack.page.open, r.browserBack.shown, r.browserBack.nav.depth], [false, ["vClient"], r.client.depth], "one browser Back: her page, never the deleted note");
});

test("v335 (check round UI #12): in the home-screen app a finger from the screen's edge swipes back from a note's page, whose words fill it; inside the words it does not", () => {
  const r = ok("swipe");
  assert.deepStrictEqual(r.at.page, { open: "note", from: "cnotes" });
  assert.strictEqual(r.edge.hit, "cNotes", "the finger lands on the note's box, 4 points in from its edge (" + JSON.stringify(r.at.edge) + ")");
  assert.ok(r.edge.moving && r.edge.moving.on, "the swipe follows the finger");
  assert.deepStrictEqual(r.edge.page, { open: "cnotes", from: false }, "let go: back on his notes");
  assert.strictEqual(r.mid.hit, "cNotes"); assert.ok(!(r.mid.moving && r.mid.moving.on), "from the middle of the words: no swipe (the box keeps its touch)");
  assert.deepStrictEqual(r.mid.page, { open: "note", from: "cnotes" });
});

test("v335 (check round UI #8, round 2 R2-3): Privacy from the keyboard: after Stop sharing time zone, or a teen's Delete health details, the keyboard's place lands on the page's next control, never lost", () => {
  const r = ok("privacy");
  assert.deepStrictEqual(r.zoneSetup.page, { open: "privacy", from: "card" });
  assert.ok(r.zone.focused && r.zone.asked && /time zone/.test(r.zone.title), "Enter on Stop sharing time zone asks first");
  assert.deepStrictEqual(r.zone.after.calls, ["coach_withdraw:zone"], "Stop sharing: the server's rule");
  assert.ok(!r.zone.after.ready.includes("cardZoneStop"), "its row is gone");
  assert.strictEqual(r.zone.after.active, "cardHealthDel", "the place on the next row, Delete health details");
  assert.ok(r.teen.focused && r.teen.asked && /health details/.test(r.teen.title), "a client under 18 by her date of birth: Enter on Delete health details asks first");
  assert.deepStrictEqual(r.teen.after.calls, ["coach_withdraw:health"]);
  assert.ok(!r.teen.after.ready.includes("cardHealthDel"), "its row is gone");
  assert.ok(r.teen.after.activeShown && r.teen.after.ready.includes(r.teen.after.active), "the place on a control the page still shows: " + r.teen.after.active);
  assert.deepStrictEqual(r.teen.after.page, { open: "privacy", from: "card" });
});

test("v335: a restore from a backup keeps a client's goals as they are in the app (she changes them too); the file's other changes come in", () => {
  const r = ok("restore");
  assert.deepStrictEqual(r.a, { name: "Alex R. Moreno", goalWeek: 4, goals: "Run a 10k in March" }, "the file's name, the goals as here");
  assert.deepStrictEqual(r.b, { name: "Sam J. Lee", goalWeek: "none", goals: "none" }, "no goals here: none from the file either");
});

test("v335 (check round UI #4, #5): Done on a new note of his, then a reload: that note comes back (not a blank one), and Back goes to his own side, where it is listed", () => {
  const r = ok("reload");
  assert.deepStrictEqual(r.before.notes, ["Bring the band next week"], "Done kept it");
  assert.deepStrictEqual(r.after.page, { open: "note", from: "cnotes" }); assert.deepStrictEqual(r.after.shown, ["vNote"]);
  assert.strictEqual(r.after.words, "Bring the band next week", "the same note, its words");
  assert.strictEqual(r.after.back, "Notes");
  assert.deepStrictEqual(r.after.back1.page, { open: "cnotes", from: false }); assert.ok(r.after.back1.own, "his own side (Only you)");
  assert.ok(r.after.back1.rows.some((x) => /Bring the band/.test(x)), "the note listed there");
});
