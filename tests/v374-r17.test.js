// v374, check round 17 (Q-1 to Q-5): what counts as logged under 13 is the list of exercises her own app had numbered when the server last made
// her a child (coach_make_child's stamp, `rows`), so a weight she types at 13 on an old workout, or corrects on his old session, never shuts her
// (Q-4; the server's side: pg/child.mjs); a client parent known since to be under 18 is asked nothing, and her card offers Choose (Q-5; the
// server refuses their answer); a shut teen whose parent was deleted has no parent row (Q-1), the line under a child's name wraps (Q-2), and her
// Personal Details' values and the parent's go under their words when there is no room (Q-3) (v374-r17-probe.mjs). All fail on the code before
// round 17. Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };

test("v374 round 17 (Q-4): made a child (the stamp lists her exercises), 13 now with the app, no answer: a weight she types on an old workout, or corrects on his old session, never shuts her; a listed exercise does", () => {
  try {
    coach(); maps.clients.set("q4p", { id: "q4p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("q4k", { id: "q4k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia@example.com", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: "q4p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 3) + "-06-01T18:00:00.000Z", by: "coach", rows: [] }] } });   // made a child at 11 with nothing of hers logged; 13 since last year, given the app
    maps.trainings.set("q4o", { id: "q4o", clientId: "q4k", title: "Old one", date: (Y - 3) + "-05-20", createdAt: (Y - 3) + "-05-20T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 0, weights: [25], repsDone: [], logSeq: 1 }] });   // she typed a weight on it at 13: numbered, no time
    maps.trainings.set("q4h", { id: "q4h", clientId: "q4k", title: "His session", date: (Y - 3) + "-04-10", createdAt: (Y - 3) + "-04-10T10:00:00.000Z", completedAt: (Y - 3) + "-04-10T18:00:00.000Z", completedBy: "coach", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 3, weights: [30, 30, 32], repsDone: [8, 8, 8], done: true, logSeq: 1, loggedAt: (Y - 3) + "-04-10T18:00:00.000Z" }] });   // she corrected a weight at 13: numbered, his old time
    const c = maps.clients.get("q4k");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "open: neither was hers when she was made a child");
    c.choices.log[0].rows = ["q4h/r1"];
    assert.strictEqual(fns.canPlan(c), false, "one listed: shut");
  } finally { quiet(); app.reset(); }
});

test("v374 round 17 (Q-5): a client parent known since to be under 18: the card offers Choose, and their app is asked nothing", () => {
  try {
    coach();
    maps.clients.set("q5p", { id: "q5p", name: "Alex Lee", first: "Alex", last: "Lee", email: "alex@example.com", unit: "lb", minor: true });
    maps.clients.set("q5k", { id: "q5k", name: "Ivy Smith", first: "Ivy", last: "Smith", unit: "lb", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "q5p" }, choices: { log: [] } });
    const w = fns.childWords(maps.clients.get("q5k"));
    assert.deepStrictEqual([w.state, w.btn], ["none", "Choose Parent or Guardian"], "the card: Choose");
    fns.kidsPass();
    assert.deepStrictEqual((maps.clients.get("q5p").kids || []).map((k) => k.id), [], "Alex's app asks nothing");
  } finally { quiet(); app.reset(); }
});

test("v374 round 17 (Q-1 to Q-3) in the real page at 320 points, the largest Text Size (v374-r17-probe.mjs)", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r17-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.deepStrictEqual(P.errs, [], "no page errors");
  assert.ok(P.sub.parts === 2 && P.sub.right <= P.sub.width + 0.5 && /years old, Elizabeth Johnson/.test(P.sub.aria), "Q-2: the line under her name within the screen: " + JSON.stringify(P.sub));
  assert.deepStrictEqual([P.pd.parent, P.pd.phone, P.pd.email, P.mine.email], [true, true, true, true], "Q-3: every value whole: " + JSON.stringify([P.pd, P.mine]));
  assert.strictEqual(P.shutGone.parentList, false, "Q-1: no parent row");
});
