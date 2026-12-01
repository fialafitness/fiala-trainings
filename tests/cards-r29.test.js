// Round 29 (the merge lens, M29-4): "Ask first"'s Cancel after a merge under his typed number. Mia's Legs 1 Back squat (done, her note), 2 Leg
// press, 3 Leg curl (her note), 4 Calf raise, 5 Plank. With no signal the Mac puts Plank into Calf raise's card (v328 marks every exercise), edits
// Leg curl's note and types 1 in its number box (Back squat's card, her note); the iPad's Delete of Leg press lands and his save merges it under
// the caret: his copy, the typed 1 in it, had a gap, so the merge did not close up (1 Back squat, 1b Leg curl, 4a Calf raise, 4b Plank). Cancel on
// "Discard what you wrote?" put Leg curl back on 3 and left 1, 3, 4 on the server and her phone (v328 closes up only after the question's
// Discard). Now Cancel closes the numbers up too (main.js askJoin). Read on the real page as cards-follow-probe.mjs draws it (out.r29).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const probeAt = path.join(path.dirname(fileURLToPath(import.meta.url)), "cards-follow-probe.mjs");
let probed = null;
const probe = () => { if (!probed) { try { probed = { r: JSON.parse(execFileSync(process.execPath, [probeAt], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop()) }; } catch (e) { probed = { e }; } } if (probed.e) throw probed.e; return probed.r; };
const r29 = () => { const r = probe(); assert.ok(r.r29, "the probe drew no r29 cases"); return r.r29; };
test("M29-4: Cancel after the iPad's Delete merged under his typed number closes the numbers up: 1 Back squat, 2 Leg curl with his words, 3a Calf raise + 3b Plank, never 1, 3, 4 (with v328's marks); Discard joins and closes up; with no pick before, as before", () => {
  const no = r29()["marks no"]; assert.ok(no && !no.error, String(no && no.error)); assert.ok(no.marks > 0, "(the setup) the pick marked the exercises");
  assert.strictEqual(no.numberBox, "2", "Leg curl's number box");
  for (const at of ["server", "serverAfter"]) assert.deepStrictEqual(no[at].map((x) => x.replace(/ \[.*$/, "")), ["1 Back squat", "2 Leg curl", "3a Calf raise", "3b Plank"], at);
  assert.strictEqual(no.serverAfter[1], "2 Leg curl [coach: Calves tight, stretch first]", "his words saved on Leg curl");
  assert.deepStrictEqual(r29()["marks yes"].serverAfter.map((x) => x.replace(/ \[.*$/, "")), ["1a Back squat", "1b Leg curl", "2a Calf raise", "2b Plank"], "Discard");
  assert.deepStrictEqual(r29()["plain no"].serverAfter, ["1 Back squat [client: Knee ok today]", "2 Leg curl [coach: Calves tight, stretch first]", "3 Calf raise", "4 Plank"], "no pick before: as round 28 left it");
});
test("M29-5: Cancel on \u201cDiscard what you wrote?\u201d puts a warm-up that was alone back first among the warm-ups a merge under his caret brought, so Save note writes his words on it: Bike (W) with his Add note box (Seat one notch higher), 1 typed, the iPad made Calf raise a warm-up too: Wa Bike with his note, Wb Calf raise; two came (Leg curl, Calf raise): Wa Bike first with his note; never his Bike words on Calf raise or Leg curl; Discard as before", () => {
  const r = probe(), one = r.r28 && r.r28["dat6 warm-up no"], two = r.r29v && r.r29v["warm-up, two came"], yes = r.r29v && r.r29v["warm-up yes"];
  for (const [n, o] of [["one came", one], ["two came", two], ["Discard", yes]]) assert.ok(o && !o.error, n + ": " + String(o && o.error));
  assert.strictEqual(one.asked && one.asked.title, "Discard what you wrote?", "(the setup) the question came");
  assert.deepStrictEqual(one.serverAfter, ["Wa Bike [coach: Seat one notch higher]", "Wb Calf raise", "1 Back squat [client: Knee ok today]", "2 Leg curl"], "one came");
  assert.deepStrictEqual(two.serverAfter, ["Wa Bike [coach: Seat one notch higher]", "Wb Leg curl", "Wc Calf raise", "1 Back squat [client: Knee ok today]"], "two came");
  assert.deepStrictEqual(yes.serverAfter, ["W Calf raise", "1a Back squat [client: Knee ok today]", "1b Bike", "2 Leg curl"], "Discard: Bike joins Back squat's card, as typed");
});
