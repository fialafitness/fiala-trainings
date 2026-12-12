// v374, check round 7 (G-1 to G-5): a converted child restored from a backup (written anew: no answers, so no 'made' stamp) still keeps what her own
// app logged before her 13th birthday unused at 13 (G-1); a parent's Don't Allow landing after her 13th birthday is logged by client_set_child
// (G-2, the rule: pg/child.mjs; here its source); a teen made a child by a wrong date, put right, then her date deleted, is never shut by her
// sets at 14 (G-4: with only the year kept, the end of the year she turns 13 caps the stamp); a parent's list of children is compared field by field, so his app never re-saves the parent's
// record because the server's jsonb ordered the keys its own way (G-3); the policies say a child's records are used only with a parent's
// agreement (G-5). All fail on the code before round 7's fixes. Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };

test("v374 round 7 (G-1): a converted child restored from a backup (no stamp: a record written anew keeps no answers), 13 now, no answer: what her own app logged before 13 stays unused", () => {
  try {
    coach(); maps.clients.set("r7p", { id: "r7p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("r7k", { id: "r7k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "r7p" } });
    maps.trainings.set("r7t", { id: "r7t", clientId: "r7k", title: "Her own", date: (Y - 1) + "-11-30", createdAt: (Y - 1) + "-11-30T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, weights: [30], repsDone: [8], logSeq: 2 }] });
    const c = maps.clients.get("r7k");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), fns.childWords(c).state], [false, false, "closed"], "shut, by her 13th birthday");
    maps.trainings.get("r7t").date = Y + "-02-02";   // a set of hers at 13 (the app given her since): no stamp, her birthday decides
    assert.strictEqual(fns.canPlan(c), true, "hers at 13: open");
  } finally { quiet(); app.reset(); }
});

test("v374 round 7 (G-4): a teen made a child by a wrong date, put right, then her date deleted (the year kept): her sets at 14 never shut her; one she logged at 12 still does", () => {
  try {
    coach(); maps.clients.set("r7p", { id: "r7p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("r7e", { id: "r7e", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", minorUntil: Y + 3, parent: { id: "r7p" }, choices: { log: [{ kind: "child", answer: "made", at: Y + "-11-01T10:00:00.000Z", by: "coach" }] } });   // 15 this year: 13 in Y-2, made a child (wrongly) this November
    maps.trainings.set("r7f", { id: "r7f", clientId: "r7e", title: "Her own", date: (Y - 1) + "-06-01", createdAt: (Y - 1) + "-06-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, weights: [30], repsDone: [8], logSeq: 1 }] });
    const c = maps.clients.get("r7e");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "her sets at 14: open");
    maps.trainings.get("r7f").date = (Y - 3) + "-06-01";   // at 12, before the year she turned 13
    assert.strictEqual(fns.canPlan(c), false, "a set of hers at 12: shut");
  } finally { quiet(); app.reset(); }
});

test("v374 round 7 (G-3): the server's own key order in a parent's list of children (jsonb: {id, asked, first}) never makes his app save the parent's record again; Link keeps the child's asked mark", () => {
  try {
    coach();
    maps.clients.set("r7q", { id: "r7q", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb", kids: [{ id: "r7m", asked: "2026-12-01T10:00:00.000Z", first: "Mia" }] });
    maps.clients.set("r7m", { id: "r7m", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: "2026-12-01T10:00:00.000Z", parent: { id: "r7q" }, choices: { log: [] } });
    quiet(); fns.kidsPass();
    assert.deepStrictEqual([maps.dirty.has("clients/r7q"), maps.timers.has("clients/r7q")], [false, false], "the same list, keys in another order: nothing to save");
    fns.linkKid("r7m", "r7q", "");
    assert.deepStrictEqual([maps.dirty.has("clients/r7q") || maps.timers.has("clients/r7q"), maps.clients.get("r7q").kids[0].asked], [false, "2026-12-01T10:00:00.000Z"], "Link: the same entry, its asked mark kept, nothing saved");
  } finally { quiet(); app.reset(); }
});

test("v374 round 7 (G-2, G-5): client-child.sql logs a late Don't Allow as a late Agree; the policies say a child's records are used only with a parent's agreement", () => {
  const sql = fs.readFileSync(new URL("../supabase/client-child.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("jsonb_build_object('kind', 'child', 'answer', p_answer, 'at', v_at, 'got', v_now, 'by', 'parent', 'name', v_name, 'via', 'app', 'late', true)") && !sql.includes("if p_answer = 'agree' and not exists (select 1 from jsonb_array_elements("), "a late answer, either one, logged");
  const pp = fs.readFileSync(new URL("../policies/privacy.md", import.meta.url), "utf8"), hp = fs.readFileSync(new URL("../policies/health-privacy.md", import.meta.url), "utf8");
  assert.ok(pp.includes("the workouts they logged in it, used only with a parent's or guardian's agreement: see below)") && !pp.includes("kept only with a parent's or guardian's agreement"), "privacy.md");
  assert.ok(hp.includes("is used only after you, as their parent or guardian, agree in the app (if you don't agree, it stays unused until your coach deletes it)") && !hp.includes("is kept only after you"), "health-privacy.md");
});
