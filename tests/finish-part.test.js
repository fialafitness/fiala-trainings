// v334, the owner's ask (2 Dec 2026): "a client has a giant set but after first round 2 of the exercises hurt so he can chose to skip just those 2 and
// continue with the remaining 2 .. and obviously he/ she can skip the whole giant set". His picks after the pictures (Skip-whole-set.png, Skip-colours.png):
// Finish early on a card of several lists its exercises with Apple's selection circles and Select All; a second button "Skip <superset>" (no "whole");
// nothing ticked, Skip is purple and Finish selected Apple's grey; a tick swaps their colours. An exercise finished early sits out the card's later sets.
// The card plays in finish-part-probe.mjs (the real app/main.js, card-sets-probe.mjs's stand-ins).
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "finish-part-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const NONE = (word) => ({ title: "Finish Early", fine: "What you logged stays saved.", go: "words: Select Exercises to Finish", skip: "Skip " + word + " [btn]" });   // v340 (his idea, 4 Dec 2026): nothing ticked, words in the button's place

test("a giant set after 2 rounds: Finish early lists its 4 exercises, nothing ticked; Skip giant set is the purple one, Finish selected grey and does nothing", () => {
  const o = r.opened;
  assert.deepStrictEqual({ title: o.title, fine: o.fine, go: o.go, skip: o.skip }, NONE("Giant Set"));
  assert.deepStrictEqual([o.up, o.list, o.all], [true, ["g1:false", "g2:false", "g3:false", "g4:false"], "Select All"]);
  assert.deepStrictEqual(r.nothingTicked, { sheet: true, rows: ["sq:4:done:4", "g1:2:open:2", "g2:2:open:2", "g3:2:open:2", "g4:2:open:2"] }, "Finish selected with nothing ticked: the sheet stays, nothing changes");
});

test("ticking swaps the colours and the words follow: one, then two exercises", () => {
  assert.deepStrictEqual([r.oneTicked.title, r.oneTicked.fine, r.oneTicked.go, r.oneTicked.skip], ["Finish 1 exercise?", "Romanian Deadlift, Step-Up and Plank keep going. What you logged stays saved.", "Finish Selected [btn]", "Skip Giant Set [btn tint]"]);   // v340 (his pick C): the button always says Finish selected
  assert.deepStrictEqual([r.twoTicked.title, r.twoTicked.fine, r.twoTicked.go, r.twoTicked.skip, r.twoTicked.list], ["Finish 2 exercises?", "Romanian Deadlift and Plank keep going. What you logged stays saved.", "Finish Selected [btn]", "Skip Giant Set [btn tint]", ["g1:false", "g2:true", "g3:true", "g4:false"]]);
});

test("Finish 2 & keep going: only those two finish early, with the reason, queued for the server's rule; the card stays open on set 3, the two greyed with their line", () => {
  const a = r.afterTwo;
  assert.deepStrictEqual(a.rows, ["sq:4:done:4", "g1:2:open:2", "g2:2:done:Discomfort:2", "g3:2:done:Discomfort:2", "g4:2:open:2"]);
  assert.deepStrictEqual([a.up, a.queued, a.cur, a.open], [false, ["g2", "g3"], "3 of 3", true], "the card keeps going: the two left are on set 3");
  const out = { boxes: false, short: "Finished early, ✓ 2 of 3 sets · Discomfort", grey: true }, on = { boxes: true, short: null, grey: false };
  assert.deepStrictEqual(a.look, [on, out, out, on]);
});

test("Complete set logs set 3 for the two still going only; then every exercise is done and the card folds", () => {
  assert.deepStrictEqual(r.afterComplete, { rows: ["sq:4:done:4", "g1:3:done:3", "g2:2:done:Discomfort:2", "g3:2:done:Discomfort:2", "g4:3:done:3"], done: true });
});

test("Skip giant set finishes every exercise at once, ticks or not; Select All, then Finish & move on, the same", () => {
  assert.deepStrictEqual(r.skipWhole, { up: false, rows: ["sq:4:done:4", "g1:2:done:2", "g2:2:done:2", "g3:2:done:2", "g4:2:done:2"] });
  assert.deepStrictEqual([r.selectAll.title, r.selectAll.go, r.selectAll.skip, r.selectAll.all, r.selectAll.list], ["Finish this giant set?", "Finish Selected [btn]", "Skip Giant Set [btn tint]", "Deselect All", ["g1:true", "g2:true", "g3:true", "g4:true"]]);
  assert.deepStrictEqual([r.deselectAll.title, r.deselectAll.go, r.deselectAll.skip, r.deselectAll.all], ["Finish Early", "words: Select Exercises to Finish", "Skip Giant Set [btn]", "Select All"]);
  assert.deepStrictEqual(r.allTicked, ["sq:4:done:4", "g1:2:done:2", "g2:2:done:2", "g3:2:done:2", "g4:2:done:2"]);
});

test("a superset: the same list of two, Skip superset; one finished early, the other goes on to set 2", () => {
  assert.deepStrictEqual({ title: r.superset.title, fine: r.superset.fine, go: r.superset.go, skip: r.superset.skip }, NONE("Superset"));
  assert.deepStrictEqual([r.supersetOne.title, r.supersetOne.fine, r.supersetOne.go], ["Finish 1 exercise?", "Romanian Deadlift keeps going. What you logged stays saved.", "Finish Selected [btn]"]);
  assert.deepStrictEqual(r.supersetAfter, { rows: ["a:1:open:1", "b:1:done:1"], cur: "2 of 3", b: { boxes: false, short: "Finished early, ✓ 1 of 3 sets", grey: true } });
});

test("unchanged: a single exercise's Finish early has no list and no second button; v340 (his ask, 4 Dec 2026): a card not started has the list from the start, Skip selected, and one exercise skipped leaves the other going, the skipped one greyed \"Skipped\"", () => {
  assert.deepStrictEqual(r.single, { up: true, title: "Finish this exercise?", fine: "What you logged stays saved. The remaining 2 sets will stay incomplete.", list: null, all: null, go: "Finish & Move On [btn]", skip: null });
  assert.deepStrictEqual(r.skipMode, { up: true, title: "Skip Exercises", fine: null, list: ["a:false", "b:false"], all: "Select All", go: "words: Select Exercises to Skip", skip: "Skip Superset [btn]" });
  assert.deepStrictEqual(r.skipOne, { up: true, title: "Skip 1 exercise?", fine: "Romanian Deadlift keeps going.", list: ["a:false", "b:true"], all: "Select All", go: "Skip Selected [btn]", skip: "Skip Superset [btn tint]" });
  assert.deepStrictEqual(r.skipAfter, { rows: ["a:0:open:0", "b:0:done:0"], cur: "1 of 3", b: { boxes: false, short: "Skipped", grey: true } });
});

test("the coach's Client view and the coach's own look get the same list; the coach's pick is his own save", () => {
  assert.deepStrictEqual(r.previewOpened.list, ["g1:false", "g2:false", "g3:false", "g4:false"]);
  assert.deepStrictEqual(r.coachOpened.skip, "Skip Giant Set [btn]");
  assert.deepStrictEqual(r.coachAfter, { rows: ["sq:4:done:4", "g1:2:open:2", "g2:2:done:2", "g3:2:open:2", "g4:2:open:2"], touched: ["g2"] });
});

test("a tri-set of 4, Lunge finished early after round 2: Mark set 3 as not done takes set 3 back from Squat and Row only; Lunge stays finished early", () => {
  assert.deepStrictEqual(r.markBack, { afterRound3: ["a:3:open:3", "b:2:done:2", "c:3:open:3"], asked: { up: true, title: "Mark set 3 as not done?" }, after: ["a:2:open:2", "b:2:done:2", "c:2:open:2"], cur: "3 of 4", lunge: { boxes: false, short: "Finished early, ✓ 2 of 4 sets", grey: true } });
});

test("the sheet's markup and styles: the list, the second button, one size for both buttons, the greyed exercise", () => {
  assert.ok(html.includes('<div class="es-pick" id="esPick" hidden>') && html.includes('<ul class="list settings-list es-list" id="esList" aria-label="Exercises"></ul>'));
  assert.ok(html.includes('<button class="btn" id="esSkipAll" type="button" hidden>Skip Superset</button>'));
  assert.ok(html.includes("#earlySheet .btn.tint { width: 100%; min-height: 50px; padding: 12px 32px; font-size: 1.0625rem; font-weight: 400; letter-spacing: 0.01em; }"), "the grey button the purple one's size: a swap moves nothing");
  assert.ok(html.includes(".group.multi .row.out-early > :not(.setlog-short) { opacity: 0.5; }"));
});

test("the check round (v334, F1): an exercise finished before keeps its own reason when the card's Skip, or the last one finished, ends the rest", () => {
  assert.deepStrictEqual(r.f1skip, { again: ["g1:false", "g4:false"], rows: ["sq:4:done:4", "g1:2:done:2", "g2:2:done:Discomfort:2", "g3:2:done:Discomfort:2", "g4:2:done:2"], queued: ["g1", "g2", "g3", "g4"] }, "Skip giant set with no reason: Walking lunge and Step-up keep Discomfort (it was written over with none)");
  assert.deepStrictEqual(r.f1last, { last: { title: "Finish this giant set?", list: null, skip: null }, rows: ["sq:4:done:4", "g1:2:done:Discomfort:2", "g2:2:done:Discomfort:2", "g3:2:done:Discomfort:2", "g4:2:done:Fatigue:2"] }, "one left: today's sheet, and its Fatigue goes on Plank alone");
});

test("the check round (F5, the coach's own look): an exercise added mid-way joins at the card's set, not held back by one finished early", () => {
  assert.deepStrictEqual(r.f5, { rows: ["a:3:open:3", "b:3:open:3", "c:2:done:Discomfort:2", "d:3:open:3", "e:3:open:0"], cur: "4 of 4" });
});

test("the check round (F3): past its own sets an exercise finished early still says so, greyed (it said \"2 sets only\")", () => {
  const out = { boxes: false, short: "Finished early, ✓ 1 of 2 sets · Discomfort", grey: true };
  assert.deepStrictEqual(r.f3, { set2: out, set3: out, cur: "3 of 3", rows: ["a:2:open:2", "b:1:done:Discomfort:1", "c:2:open:2"] });
});

test("the second check round: a finished card's added exercise starts at set 1 (one finished early made it start at 2, two sets nobody lifted); Finish selected with nothing ticked eats no press; the folded card names every reason", () => {
  assert.deepStrictEqual(r.r2join, { rows: ["a:3:done:3", "b:3:done:3", "c:1:done:Discomfort:1", "e:0:open:0"], cur: "1 of 3" });
  assert.deepStrictEqual(r.r2tick, ["g1:false", "g2:true", "g3:false", "g4:false"], "a tick 150 ms after the grey button counts");
  assert.deepStrictEqual(r.r2sum, { rows: ["sq:4:done:4", "g1:2:done:Short on time:2", "g2:2:done:Discomfort:2", "g3:2:done:Discomfort:2", "g4:2:done:Short on time:2"], sum: ["Finished early, ✓ 2 of 3 sets / Short on Time", "Finished early, ✓ 2 of 3 sets / Discomfort", "Finished early, ✓ 2 of 3 sets / Discomfort", "Finished early, ✓ 2 of 3 sets / Short on Time"] }, "Discomfort is never hidden behind a later Short on time (the stand-in joins the two lines)");
});

// v336 (the owner's pick, 3 Dec 2026, after the picture Finish-early-leftovers): the three leftovers of v334
test("Resume at the end of a stopped exercise's line while the card runs: it joins again at the card's set, its reason gone, sent as a set log (the client's rule)", () => {
  assert.deepStrictEqual(r.resumeShown, [null, "Resume Walking Lunge", "Resume Step-Up", null], "only on the two stopped, each named for VoiceOver");
  assert.deepStrictEqual(r.resumed, { rows: ["sq:4:done:4", "g1:2:open:2", "g2:2:open:2", "g3:2:done:Discomfort:2", "g4:2:open:2"], cur: "3 of 3", g2: { boxes: true, short: null, grey: false }, queued: ["g2"], early: true });
  assert.deepStrictEqual(r.resumedComplete, ["sq:4:done:4", "g1:3:done:3", "g2:3:done:3", "g3:2:done:Discomfort:2", "g4:3:done:3"], "Complete set logs set 3 for it too");
});

test("the set counter counts only the exercises still going: Set 3 of 3 with one of 4 stopped at 2; back to 4 on its Resume; the card is done after set 3", () => {
  assert.deepStrictEqual(r.counter, { cur: "3 of 3", chips: 3 });
  assert.deepStrictEqual(r.counterResumed, { cur: "3 of 4", chips: 4 });
  assert.deepStrictEqual(r.counterDone, { rows: ["a:3:done:3", "b:2:done:Discomfort:2"], done: true });
});

test("the folded card when some exercises stopped and the others did all their sets: which stopped, how far, why; all stopped together or none: as before", () => {
  assert.deepStrictEqual(r.sum.mixed, ["✓ 3 of 3 sets", "✓ 2 of 3 sets / Discomfort", "✓ 2 of 3 sets / Discomfort", "✓ 3 of 3 sets"]);   // v395 (his pick, 26 Dec 2026, the picture Superset-checkmarks): each exercise its own count under its own name (green all done, orange some), its reason under it
  assert.deepStrictEqual(r.sum.differ, ["✓ 3 of 3 sets", "✓ 2 of 3 sets / Discomfort", "✓ 1 of 3 sets / Fatigue"]);
  assert.deepStrictEqual(r.sum.none, ["✓ 3 of 3 sets", "Skipped · Discomfort"], "v340: one skipped before its first set, the other done (v395: it says Skipped under its own name)");
  assert.deepStrictEqual([r.sum.allStopped, r.sum.allFull, r.sum.skipped], [["✓ 2 of 3 sets / Short on Time", "✓ 2 of 3 sets / Short on Time"], ["✓ 3 of 3 sets", "✓ 3 of 3 sets"], ["Skipped · Injury", "Skipped · Injury"]]);
});

test("the check round (v336): Resume joins at the card's set though the exercise stopped earlier (the card never goes back); no Resume when it has no set left there; the coach's sets menu counts the card's most as shown", () => {
  assert.deepStrictEqual([r.joinBefore, r.joinAfter], ["3 of 3", { cur: "3 of 3", rows: ["sq:4:done:0", "g1:2:open:2", "g2:2:open:1", "g3:2:open:2"] }], "Walking lunge's missed set 2 counts as passed, as an exercise added mid-way joins");
  assert.deepStrictEqual(r.noSetLeft, { cur: "3 of 4", resume: false }, "2 sets, stopped after 1, the card already on set 3: no set left for it to join, so no Resume");
  assert.deepStrictEqual(r.setMenu, ["sq:4", "a:5", "b:4"], "5 sets: the exercise still going moves to 5, the stopped one keeps its own 4");
});

test("the check round (v336, round 2): a weight typed on a set the exercise never did is no lift after Resume; the coach's sets menu asks before a stopped exercise's logged sets go", () => {
  assert.deepStrictEqual(r.typedCleared, { weights: ["30", "", ""], setsDone: 2 }, "set 2's 45 goes (no reps); the drawing keeps an empty slot for set 3");
  assert.deepStrictEqual(r.dropAsked, { up: true, title: "Drop sets 5 and 6?" });
});

test("the markup: Resume in the stopped line, the app's purple, hidden on a finished workout", () => {
  assert.ok(fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8").includes('<div class="setlog-short" hidden><span class="short-text"></span><button type="button" class="short-resume" hidden>Resume</button></div>'));
  assert.ok(html.includes(".setlog-short .short-resume[hidden], #rows.locked .setlog-short .short-resume, .block.peek .setlog-short .short-resume { display: none; }"), "and not on a card still to come opened for a look");
});

test("the v340 check round: an exercise skipped before its first set never makes a card with sets logged read Skipped (F1), reads \"skipped\" in the mixed line (F2), and the coach's own look never gives it a set nobody lifted (F5)", () => {
  assert.deepStrictEqual(r.v340sum.stoppedAndSkipped, ["✓ 1 of 3 sets / Fatigue", "Skipped · Discomfort"]);
  assert.deepStrictEqual(r.v340sum.mixedSkip, ["✓ 1 of 3 sets / Fatigue", "✓ 3 of 3 sets", "Skipped · Discomfort"]);
  assert.deepStrictEqual(r.v340coachOpens, { rows: ["a:1:open:1", "b:0:done:Discomfort:0"], b: { boxes: false, short: "Skipped · Discomfort", grey: true } });
  assert.deepStrictEqual(r.v340coachInPerson, { rows: ["a:1:open:1", "b:0:done:0"], b: { boxes: false, short: "Skipped", grey: true } });
});

test("detail check A (4 Dec 2026): Mark set 2 as not done on the set where Lunge stopped, Squat still going: Lunge stays finished early (1 of 3, Discomfort kept), and the next Complete set logs Squat alone; both views", () => {
  const want = { after: { rows: ["a:1:open:1", "b:1:done:Discomfort:1"], cur: "2 of 3", b: { boxes: false, short: "Finished early, ✓ 1 of 3 sets · Discomfort", grey: true } }, next: ["a:2:open:2", "b:1:done:Discomfort:1"] };
  assert.deepStrictEqual(r.markStopClient, want); assert.deepStrictEqual(r.markStopCoach, want);
  assert.deepStrictEqual(r.markStopOne, { rows: ["a:0:open:0", "b:0:done:Discomfort:0", "c:0:done:Fatigue:0"], cur: "1 of 3", btn: "Skip Tri-Set", b: { boxes: false, short: "Skipped · Discomfort", grey: true } }, "set 1 marked not done: the two stopped read Skipped, with their reasons");
});
test("detail check A (4 Dec 2026): a v341 banner up when Skip superset opens its sheet goes, unread (it stood over the sheet's foot)", () => {
  assert.deepStrictEqual(r.bannerSheet.up, { cur: r.bannerSheet.up.cur, shown: true }); assert.ok(r.bannerSheet.up.cur, "(the setup) the banner is up");
  assert.deepStrictEqual(r.bannerSheet.after, { cur: null, shown: false, sheet: true, read: false });
});
