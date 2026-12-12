// v374, check round 6 (F-1 to F-4): a parent's last answer in the log decides once none stands: a Don't Allow kept after Change Parent or Guardian
// keeps the records shut at 13 with the declined card (F-1), an Agree that landed after her 13th birthday (logged by client_set_child) opens them
// (F-3, the rule: pg/child.mjs); what her own app logged counts only from before the server made her a child (coach_make_child's 'made' stamp),
// whatever happens to her date of birth or her sign-in email later (F-2); the policy's words for 13 cover a Don't Allow (F-4). All fail on the code
// before round 6's fixes. Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("r6p", { id: "r6p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" }); maps.clients.set("r6q", { id: "r6q", name: "Dan Lee", first: "Dan", last: "Lee", email: "dan@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const MADE = (at) => ({ kind: "child", answer: "made", at, by: "coach" });
const own = (id, cid, date) => ({ id, clientId: cid, title: "Her own", date, createdAt: date + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [30], repsDone: [8], setsDone: 1, done: false, logSeq: 1 }] });
const his = (id, cid, date) => ({ id, clientId: cid, title: "In person", date, createdAt: date + "T10:00:00.000Z", completedAt: date + "T18:00:00.000Z", completedBy: "coach", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [30, 30, 30], repsDone: [8, 8, 8], setsDone: 3, done: true }] });

test("v374 round 6 (F-1, F-3): Jane's Don't Allow, then Change Parent or Guardian and no answer from Dan: 13 now, still shut, Jane's card; Dan's Agree, even landing late, opens it", () => {
  try {
    coach();
    maps.clients.set("r6a", { id: "r6a", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "r6q" }, choices: { log: [MADE((Y - 2) + "-03-01T10:00:00.000Z"), { kind: "child", answer: "decline", at: (Y - 2) + "-04-01T10:00:00.000Z", got: (Y - 2) + "-04-01T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" }, MADE((Y - 2) + "-05-01T10:00:00.000Z")] } });
    maps.trainings.set("r6t", his("r6t", "r6a", (Y - 2) + "-02-10"));   // his session before she was made a child: what Jane refused
    const c = maps.clients.get("r6a"), w = fns.childWords(c);
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), w.state, w.title, w.btn], [false, false, "declined", "Jane didn’t agree", "Delete Client"], "Jane's Don't Allow still refuses at 13 (F-1)");
    c.choices.log.push({ kind: "child", answer: "agree", at: (Y - 1) + "-12-30T10:00:00.000Z", got: Y + "-01-02T10:00:00.000Z", by: "parent", name: "Dan Lee", via: "app", late: true });
    assert.strictEqual(fns.canPlan(c), true, "Dan's Agree, given at 12 and logged after her birthday: open (F-3)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 6 (F-2): only what her own app logged before she was made a child counts: her sets at 13, in the app he gave her, never shut her record, her date of birth deleted and her email taken off; one from before still does", () => {
  try {
    coach();
    maps.clients.set("r6b", { id: "r6b", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", email: "ava@example.com", minorUntil: Y + 4, parent: { id: "r6p" }, choices: { log: [MADE((Y - 2) + "-06-01T10:00:00.000Z")] } });   // 13 since last year, by the year kept
    maps.trainings.set("r6u", own("r6u", "r6b", (Y - 1) + "-08-05"));   // hers at 13, after he gave her the app
    const c = maps.clients.get("r6b");
    assert.strictEqual(fns.canPlan(c), true, "(the setup: open)");
    c.email = "";
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "her sign-in email taken off: still open, her sets are hers at 13 (F-2)");
    maps.trainings.set("r6v", own("r6v", "r6b", (Y - 2) + "-05-05"));   // one of hers from before she was made a child
    assert.strictEqual(fns.canPlan(c), false, "a set of hers from before: shut");
  } finally { quiet(); app.reset(); }
});

test("v374 round 6 (F-4): the policy's words for 13: a Don't Allow, or no answer with what the child logged in the app before, keeps the records unused until the coach deletes them", () => {
  const pol = fs.readFileSync(new URL("../policies/privacy.md", import.meta.url), "utf8");
  assert.ok(pol.includes("If a parent or guardian didn't agree, or none has answered by the time the child turns 13 and the child logged workouts in the app themselves before we learned they were under 13, their training records stay unused until your coach deletes them."), "the sentence");
  const sql = fs.readFileSync(new URL("../supabase/client-child.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("v_new := ft_log(v_new, jsonb_build_object('kind', 'child', 'answer', 'made', 'at', now(), 'by', 'coach'") && sql.includes("'via', 'app', 'late', true)"), "client-child.sql: the 'made' stamp, the late Agree logged");
});
