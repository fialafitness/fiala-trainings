// Round 29 (the merge lens, M29-2): the Mac, not synced since, makes a pick with the number picker (a join, a move to the end, a warm-up) AND
// deletes an exercise with the card's "…" > Delete exercise in one save (no signal, or both inside one save), crossing the iPad's change of a card
// and/or Ava's Start this exercise and a set. The Delete closed up the gap the pick left (as the release before's Delete did), and main.js's
// markDeleted marked every exercise with that closed-up number: the merge (sync.js mergeServerRows, fix L's `closed`, which simulates only the
// Delete on the copy read) read the numbers the pick closed as his own. The iPad's warm-up or join went, and with her Start and a set it was
// R28-DAT-1 again: 1a Back squat 1/3 + 1b Leg press 1/3 + 1c Calf raise 1/3, a superset nobody made, a set marked done on Back squat and Leg
// press that nobody did. Now a Delete closes the marked numbering up only at the place the deleted exercise held there. Every route: online,
// no signal then his waiting save, no signal then a sync first, no signal then the app closed and opened again. Made-up people only.
import { test, assert } from "./assert.js";
import * as H from "./r29m-h.js";
import { crossed, M } from "./r29m-run.js";
const o = H.other;
const holds = async (name, theirs, mine, want, more) => {
  const out = await crossed(H.FIVE(), theirs, mine);
  for (const [route, l] of Object.entries(out)) {
    assert.ok(!l.error, route + ": " + l.error);
    assert.deepStrictEqual(l.server, want, name + " (" + route + ")");
    assert.deepStrictEqual([l.mac, l.after], [l.server, l.server], name + " (" + route + "): the Mac after its save and after its next sync shows what the server holds");
    if (more) more(l, route);
  }
};
test("M29-2: Leg press into Back squat's card, then Leg curl deleted, on the Mac; the iPad made Plank the warm-up and Ava started Calf raise and logged a set: W Plank, 1 Calf raise with her set, 2a Back squat + 2b Leg press; never Calf raise in Back squat's card, never a set marked done on Back squat or Leg press that nobody did (1a Back squat 1/3 + 1b Leg press 1/3 + 1c Calf raise 1/3, 2 Plank)", async () => {
  await holds("P7", o.all(o.pick("pk", "W"), o.start("cr"), o.set("cr")), M.seq(M.pick(["lp", 1]), M.del("lc")), ["W Plank", "1 Calf raise 1/3 [30]", "2a Back squat + 2b Leg press"], (l, route) => {
    for (const id of ["bs", "lp"]) assert.strictEqual(Number((l.rows.find((x) => x.id === id) || {}).setsDone) || 0, 0, route + ": no set marked done on " + id);
  });
});
test("M29-2 with the iPad on this release (its warm-up closes the numbers up too): Plank or Calf raise the warm-up there, her Start and a set, the Mac's join (or move to the end) and Delete: her card first with her set, his superset whole, the warm-up kept, no set marked done that nobody did", async () => {
  await holds("Q7", o.all(o.pick("pk", "W", true), o.start("cr"), o.set("cr")), M.seq(M.pick(["lp", 1]), M.del("lc")), ["W Plank", "1 Calf raise 1/3 [30]", "2a Back squat + 2b Leg press"], (l, route) => { for (const id of ["bs", "lp"]) assert.strictEqual(Number((l.rows.find((x) => x.id === id) || {}).setsDone) || 0, 0, route + ": no set marked done on " + id); });
  await holds("Q7b", o.all(o.pick("cr", "W", true), o.start("pk"), o.set("pk")), M.seq(M.pick(["lp", 1]), M.del("lc")), ["W Calf raise", "1 Plank 1/3 [30]", "2a Back squat + 2b Leg press"]);
  await holds("Q7c", o.all(o.pick("cr", "W", true), o.start("pk"), o.set("pk")), M.seq(M.pick(["bs", 6]), M.del("lc")), ["W Calf raise", "1 Plank 1/3 [30]", "2 Leg press", "3 Back squat"]);
});
test("M29-2: the iPad's warm-up or join after the exercise the Mac deleted stands when the Mac also joined or moved one: W Plank; Plank into Calf raise's card; with Back squat moved to the end too; and with her set on Leg curl, Leg curl comes back finished early in its place", async () => {
  await holds("P1", o.pick("pk", "W"), M.seq(M.pick(["lp", 1]), M.del("lc")), ["W Plank", "1a Back squat + 1b Leg press", "2 Calf raise"]);
  await holds("P3", o.pick("pk", 4), M.seq(M.pick(["lp", 1]), M.del("lc")), ["1a Back squat + 1b Leg press", "2a Calf raise + 2b Plank"]);
  await holds("P4", o.pick("pk", "W"), M.seq(M.pick(["bs", 6]), M.del("lc")), ["W Plank", "1 Leg press", "2 Calf raise", "3 Back squat"]);
  await holds("P5", o.pick("pk", 4), M.seq(M.pick(["bs", 6]), M.del("lc")), ["1 Leg press", "2a Calf raise + 2b Plank", "3 Back squat"]);
  await holds("P2", o.all(o.set("lc"), o.pick("pk", "W")), M.seq(M.pick(["lp", 1]), M.del("lc")), ["W Plank", "1a Back squat + 1b Leg press", "2 Leg curl 1/3 done [30]", "3 Calf raise"]);
});
test("M29-2: a warm-up made and two exercises deleted on the Mac, or a move to the end and the last one deleted, crossing the iPad's warm-up or join: each stands", async () => {
  await holds("P9", o.pick("pk", 2), M.seq(M.pick(["cr", "W"]), M.del("lc")), ["W Calf raise", "1 Back squat", "2a Leg press + 2b Plank"]);
  await holds("P10", o.pick("lc", "W"), M.seq(M.pick(["lp", 1]), M.del("cr"), M.del("pk")), ["W Leg curl", "1a Back squat + 1b Leg press"]);
  await holds("P13", o.pick("cr", "W"), M.seq(M.pick(["bs", 6]), M.del("pk")), ["W Calf raise", "1 Leg press", "2 Leg curl", "3 Back squat"]);
});
test("M29-2's guards: a Delete alone (fix L), a Delete before the pick, a 0 typed then a Delete, the deleted exercise the one joined into: as before", async () => {
  await holds("P8", o.pick("pk", "W"), M.del("lc"), ["W Plank", "1 Back squat", "2 Leg press", "3 Calf raise"]);
  await holds("P11", o.pick("pk", "W"), M.seq(M.del("lc"), M.pick(["lp", 1])), ["W Plank", "1a Back squat + 1b Leg press", "2 Calf raise"]);
  await holds("P14", o.pick("cr", "W"), M.seq(M.pick(["pk", 0]), M.del("lc")), ["W Calf raise", "1 Plank", "2 Back squat", "3 Leg press"]);
  await holds("P15", o.all(o.pick("pk", "W"), o.start("cr")), M.seq(M.pick(["lp", 1]), M.del("bs")), ["W Plank", "1 Calf raise", "2 Leg press", "3 Leg curl"]);
  await holds("P6", o.all(o.start("pk"), o.set("pk")), M.seq(M.pick(["lp", 1]), M.del("lc")), ["1 Plank 1/3 [30]", "2a Back squat + 2b Leg press", "3 Calf raise"]);
});
test("M29-2 (the verifier): a Delete made before his first pick in the same save, then a join and another Delete, crossing the iPad's warm-up and her set on Back squat: W Plank, his superset with her set, never the warm-up lost (the first mark read the numbers the earlier Delete had closed up as his own)", async () => {
  await holds("X2", o.all(o.pick("pk", "W"), o.set("bs")), M.seq(M.del("lc"), M.pick(["lp", 1]), M.del("cr")), ["W Plank", "1a Back squat 1/3 [30] + 1b Leg press"]);
});
test("M29-2's guards (the verifier): his own picked exercise deleted after the pick (a 0 typed for Plank then Plank deleted; Leg press joined into 1 then Back squat and Leg press deleted; Back squat to the end then Leg press and Back squat deleted; Leg press into Calf raise's card then both deleted), crossing the iPad's warm-up and her Start and a set: the warm-up and her order stand, as the release did before (a Delete that closed up only its marked place left the picked exercise's own place open and lost them)", async () => {
  await holds("X13", o.all(o.pick("lp", "W"), o.start("cr"), o.set("cr")), M.seq(M.pick(["pk", 0]), M.del("pk")), ["W Leg press", "1 Calf raise 1/3 [30]", "2 Back squat", "3 Leg curl"]);
  await holds("X16", o.all(o.pick("pk", "W"), o.start("cr"), o.set("cr")), M.seq(M.pick(["lp", 1]), M.del("bs"), M.del("lp")), ["W Plank", "1 Calf raise 1/3 [30]", "2 Leg curl"]);
  await holds("X17", o.all(o.pick("pk", "W"), o.start("cr"), o.set("cr")), M.seq(M.pick(["bs", 6]), M.del("lp"), M.del("bs")), ["W Plank", "1 Calf raise 1/3 [30]", "2 Leg curl"]);
  await holds("X18", o.all(o.pick("pk", "W"), o.start("lc"), o.set("lc")), M.seq(M.pick(["lp", 4]), M.del("cr"), M.del("lp")), ["W Plank", "1 Leg curl 1/3 [30]", "2 Back squat"]);
});
test("M29-3: a Delete, then a move to the end, in one save on the stale Mac, crossing the iPad on a release before this one (its warm-up leaves a number out): never the moved exercise in the card of the one the server numbered past the gap (2a Plank + 2b Leg curl, a superset nobody made); with her Start and a set too", async () => {
  await holds("P18c", o.pick("cr", "W"), M.seq(M.del("bs"), M.pick(["lc", 5])), ["W Calf raise", "1 Leg press", "2 Plank", "3 Leg curl"]);
  await holds("P18g", o.pick("lp", "W"), M.seq(M.del("lc"), M.pick(["bs", 5])), ["W Leg press", "1 Calf raise", "2 Plank", "3 Back squat"]);
  await holds("P18h", o.all(o.start("cr"), o.set("cr"), o.pick("lp", "W")), M.seq(M.del("lc"), M.pick(["bs", 5])), ["W Leg press", "1 Calf raise 1/3 [30]", "2 Plank", "3 Back squat"]);
});
