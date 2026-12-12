// v374, check round 16 (P-1, P-2): an exercise counts as logged in her own app only while it still holds something she logged (P-1: a parent's
// Don't Allow cleared the sets, and a restore brought back the exercise's number alone: the next parent's question named workouts no longer there,
// and they could keep a record of 13 shut); a teen of 13 or older whose client parent was deleted gets her own Phone row back and no dead
// "Choose" row (P-2, v374-r16-probe.mjs). All fail on the code before round 16. Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();

test("v374 round 16 (P-1): exercises her app numbered with nothing of hers left in them (cleared, then a restore's number) are no workouts she logged", () => {
  try {
    app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend });
    maps.clients.set("p1p", { id: "p1p", name: "Dan Lee", first: "Dan", email: "dan@example.com", unit: "lb" });
    maps.clients.set("p1k", { id: "p1k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: (Y - 1) + "-12-01T10:00:00.000Z", parent: { id: "p1p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-12-01T10:00:00.000Z", by: "coach" }] } });   // 13 since Jan 1, no answer
    maps.trainings.set("p1t", { id: "p1t", clientId: "p1k", title: "Her own", date: (Y - 1) + "-11-20", createdAt: (Y - 1) + "-11-20T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 0, weights: [], repsDone: [], done: false, logSeq: 4, loggedAt: (Y - 1) + "-11-20T18:00:00.000Z" }] });
    const c = maps.clients.get("p1k");
    assert.deepStrictEqual([fns.kidLogged(c), fns.canPlan(c)], [false, true], "nothing of hers left: not named, not shut");
    Object.assign(maps.trainings.get("p1t").rows[0], { setsDone: 1, weights: [30], repsDone: [8] });
    assert.deepStrictEqual([fns.kidLogged(c), fns.canPlan(c)], [true, false], "a set of hers there: named, and shut at 13");
  } finally { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); }
});

test("v374 round 16 (P-2) in the real page (v374-r16-probe.mjs): a teen whose client parent was deleted: her own Phone row back; a shut one's parent row plain words, nothing to choose", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r16-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.deepStrictEqual(P.errs, [], "no page errors");
  assert.deepStrictEqual([P.open.phoneRow, P.open.parentList], [true, false], "open: her own Phone row, no parent row");
  assert.deepStrictEqual([P.shut.parentList, P.shut.foot, P.shut.after], [false, null, P.shut.before], "shut: no parent row at all (since check round 17, Q-1: it said Choose), no Choose line");
  assert.deepStrictEqual([P.other.chev, P.other.aria, P.other.after], [false, "true", P.other.before], "someone else: the same");
});
