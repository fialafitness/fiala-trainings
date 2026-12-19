// v386 (found by reading every line for a wait with no end, 18 Dec 2026): two places waited on an answer that may never come, with no deadline.
//  - boot draws nothing until the device copy's read has answered (sync.js loadDb). The database's OPEN had a deadline (2 s); its read had none:
//    a database that opens and then never answers left the bare header on screen until the app was started again. The read now has 6 s (15 s
//    with a short queue); past it the launch goes on with no database, as when the open never answers.
//  - an offline start going online again asks the sign-in library for its session (main.js resumeOnline) while S.resuming is set; with no
//    answer the mark stayed, and every later try (each minute, each return to the screen, the network coming back) gave up at once: "Offline"
//    until a relaunch. The ask now has 8 s, as a sync's; the next try asks anew.
// Each scene runs in a process of its own (waits-v386-probe.mjs). "db-hung" and "session-hung" fail on v385.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (scene) => JSON.parse(execFileSync(process.execPath, [path.join(here, "waits-v386-probe.mjs"), scene], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());

test("v386: a device copy whose read never answers holds the launch for its deadline only: the app goes on with no database, and keeps its copy in the phone's other store", () => {
  const r = run("db-hung");
  assert.strictEqual(r.reads, 1, "the copy was asked for");
  assert.strictEqual(r.answered, true, "loadDb answers (v385: never)"); assert.strictEqual(r.value, false, "as a launch with no database");
  assert.ok(r.ms >= 140 && r.ms < 1500, "after the deadline (150 ms in this test): " + r.ms);
  assert.strictEqual(r.inLocalStorage, true, "a later save of the copy goes to localStorage"); assert.strictEqual(r.dbWrites, 0, "and never to the database that did not answer");
});

test("v386: a database that answers is read as before", () => {
  const r = run("db-ok");
  assert.deepStrictEqual({ answered: r.answered, value: r.value, clients: r.clients, trainings: r.trainings }, { answered: true, value: true, clients: 1, trainings: 1 });
  assert.ok(r.ms < 140, "with no wait for the deadline: " + r.ms);
});

test("v386: going online again while the sign-in's answer never comes gives up after its deadline, and the next try asks anew (v385: one ask, then \"Offline\" for the rest of the launch)", () => {
  const r = run("session-hung");
  assert.strictEqual(r.during, true, "trying"); assert.strictEqual(r.after, false, "given up after the deadline (150 ms in this test)");
  assert.strictEqual(r.asked1, 1); assert.strictEqual(r.asked2, 2, "the second try asked the library again"); assert.strictEqual(r.afterSecond, false);
});
