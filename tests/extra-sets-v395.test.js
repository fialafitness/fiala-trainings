// v395, the owner's add-set build (designed 24-26 Dec 2026 over many pictures in .claude/mockups/add-set/, "Start" on 26 Dec): her own extra sets (the
// round + beside her last planned set, its glass card), the finished cards' one rule ("✓ 3 of 3 sets ✓ 1 of 2 extra sets", green all done, orange some),
// Resume workout on a workout finished early (the old finish kept, the next one dated at her last change, the app's own an hour after it), the finish day
// changed (not In person, the last 7 days, a day picked by hand stays), her 7 days to fix a finished workout. What only a browser shows plays in
// extra-sets-v395-probe.mjs (the real page in headless Chrome). Made-up people only.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { rowStatus, lineText, extraOf, plannedOf, freshRow, resumedFinishAt, resumedRestores, autoFinishAt, atOnDay, lastChangeAt, RESUME_IDLE_MS } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const here = path.dirname(fileURLToPath(import.meta.url));
const $ = (id) => document.getElementById(id);
const H = 3600e3, ago = (h) => new Date(Date.now() - h * H).toISOString();
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const T = (s) => s.replace(/\u00a0/g, " ");
const R = (id, label, sets, sd, extra = {}) => ({ id, label, name: "Squat " + id, sets, reps: "8", setsDone: sd, done: sd >= sets, weights: Array(sd).fill("100"), repsDone: Array(sd).fill("8"), ...extra });
const W = (id, rows, extra = {}) => ({ id, clientId: "c1", title: "Legs", date: day(0), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...extra });
const setup = (clientMode, sb) => { app.reset(); app.set({ ...(sb ? { sb, backend: clientMode ? fns.clientBackend : fns.cloudBackend } : {}), signedIn: true, clientMode, myClientId: clientMode ? "c1" : null, tab: "workouts" }); maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb" }); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
function drawn(fn) {                                                  // the page drawn with its cards (the shared stand-in has no chips for a card's boxes)
  const make = document.createElement, chip = (sel) => (sel === ".chip" ? make("div") : null);
  document.createElement = (tag) => { const e = make(tag); e.closest = chip; e.querySelector = () => { const c = make("input"); c.closest = chip; c.after = () => {}; return c; }; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? [make("div"), make("div")] : []); return e; };
  try { return fn(); } finally { document.createElement = make; }
}

test("the finished card's one rule (his picks, 26 Dec 2026): a checkmark for his sets and one for her extra sets, green all done, orange some, the reason grey on its own line, Skipped a word", () => {
  const L = (r) => rowStatus(r).lines.map((l) => T(lineText(l)));
  const K = (r) => rowStatus(r).lines[0].map((x) => x.k);
  assert.deepStrictEqual([L(R("a", "1", 4, 4)), K(R("a", "1", 4, 4))], [["✓ 4 of 4 sets"], ["ok"]], "your sets, all done: green");
  assert.deepStrictEqual([L(R("a", "1", 4, 2, { earlyReason: "Short on time" })), K(R("a", "1", 4, 2, { earlyReason: "Short on time" }))], [["✓ 2 of 4 sets", "Short on Time"], ["part"]], "stopped early: orange, the reason under it (no \"2 sets not completed\")");
  assert.deepStrictEqual([L(R("a", "1", 5, 5, { extra: 2 })), K(R("a", "1", 5, 5, { extra: 2 }))], [["✓ 3 of 3 sets ✓ 2 of 2 extra sets"], ["ok", "ok"]], "extra sets all done: both green, no plus (his \"maybe no plus ... another checkmark instead\")");
  assert.deepStrictEqual([L(R("a", "1", 5, 4, { extra: 2, earlyReason: "Short on time" })), K(R("a", "1", 5, 4, { extra: 2 }))], [["✓ 3 of 3 sets ✓ 1 of 2 extra sets", "Short on Time"], ["ok", "part"]], "some extra sets: the second orange");
  const none = rowStatus(R("a", "1", 5, 3, { extra: 2 })).lines[0][1]; assert.deepStrictEqual([T(none.t), none.k, !!none.mark], ["0 of 2 extra sets", "part", false], "none of hers done: orange with no checkmark (his \"0 of 2 in orange makes sense\")");
  assert.deepStrictEqual(L(R("a", "1", 3, 0, { done: true, earlyReason: "Discomfort" })), ["Skipped · Discomfort"], "nothing done: Skipped, grey");
  assert.deepStrictEqual(L(R("a", "1", 1, 1)), ["✓ 1 of 1 set"]); assert.deepStrictEqual(L(R("a", "1", 2, 2, { extra: 1 })), ["✓ 1 of 1 set ✓ 1 of 1 extra set"], "one set: \"set\"");
  assert.ok(rowStatus(R("a", "1", 5, 4, { extra: 2 })).lines[0].every((x) => !/ /.test(x.t)), "no ordinary space inside a part: a narrow line breaks only between them");
});

test("her extra sets on the record: extraOf and plannedOf never leave him fewer than one, and every copy (Copy workout, Copy to several days, Save as template, a template used) goes back to his number", () => {
  assert.deepStrictEqual([extraOf({ sets: 5, extra: 2 }), plannedOf({ sets: 5, extra: 2 })], [2, 3]);
  assert.deepStrictEqual([extraOf({ sets: 3, extra: 9 }), plannedOf({ sets: 3, extra: 9 })], [2, 1], "never all of them hers");
  assert.deepStrictEqual([extraOf({ sets: 4 }), extraOf({ sets: 4, extra: "x" }), extraOf(null)], [0, 0, 0]);
  const c = freshRow(R("a", "1", 5, 5, { extra: 2 })); assert.deepStrictEqual([c.sets, "extra" in c, c.setsDone, c.weights.length], [3, false, 0, 0], "a copy: his 3 sets, nothing logged");
  assert.strictEqual(freshRow(R("a", "1", 4, 4)).sets, 4, "no extra: as before");
});

test("a superset's card (his pick of 26 Dec, the picture Superset-checkmarks): each exercise its own lines under its own name; Reorder's one line: the card's own count when all are done, else each exercise's in turn", () => {
  const g = (rows) => fns.groupSummary({ rows });
  const all = g([R("a", "1a", 3, 3), R("b", "1b", 3, 3)]); assert.deepStrictEqual([all.per.map((ls) => ls.map((l) => T(lineText(l)))), all.lines.map(T), all.early], [[["✓ 3 of 3 sets"], ["✓ 3 of 3 sets"]], ["✓ 3 of 3 sets"], false]);
  const one = g([R("a", "2a", 3, 3), R("b", "2b", 3, 2, { earlyReason: "Short on time" })]); assert.deepStrictEqual([one.per.map((ls) => ls.map((l) => T(lineText(l)))), one.lines.map(T), one.early], [[["✓ 3 of 3 sets"], ["✓ 2 of 3 sets", "Short on Time"]], ["✓ 3 of 3 · ✓ 2 of 3"], true]);
  const sk = g([R("a", "3a", 3, 3), R("b", "3b", 3, 0, { done: true, earlyReason: "Discomfort" })]); assert.deepStrictEqual(sk.per.map((ls) => ls.map((l) => T(lineText(l)))), [["✓ 3 of 3 sets"], ["Skipped · Discomfort"]]);
  const ex = g([R("a", "4a", 4, 4, { extra: 1 }), R("b", "4b", 4, 4, { extra: 1 })]); assert.deepStrictEqual(ex.per.map((ls) => ls.map((l) => T(lineText(l)))), [["✓ 3 of 3 sets ✓ 1 of 1 extra set"], ["✓ 3 of 3 sets ✓ 1 of 1 extra set"]]);
  assert.strictEqual(g([R("a", "1", 3, 3)]).per, null, "a single exercise: its lines on the card itself");
});

test("Resume's time rules (his of 26 Dec 2026): finished again at her last change since Resume, else at the old finish as it was; the app's own an hour after her last change or the tap; a day picked by hand stays", () => {
  const now = Date.now(), t = { resumedAt: new Date(now - 30 * 60e3).toISOString(), wasDoneAt: new Date(now - 26 * H).toISOString(), rows: [{ loggedAt: new Date(now - 27 * H).toISOString() }] };
  assert.strictEqual(resumedRestores(t), true, "nothing changed since the tap");
  assert.strictEqual(resumedFinishAt(t), Date.parse(t.wasDoneAt), "the old finish back");
  assert.strictEqual(autoFinishAt(t, now), null, "half an hour after the tap: not yet");
  assert.strictEqual(autoFinishAt(t, now + 31 * 60e3), Date.parse(t.wasDoneAt), "an hour after the tap: the app finishes it, as it was");
  t.rows.push({ editedAt: new Date(now - 10 * 60e3).toISOString() });
  assert.strictEqual(resumedRestores(t), false); assert.strictEqual(lastChangeAt(t), now - 10 * 60e3);
  assert.strictEqual(resumedFinishAt(t), now - 10 * 60e3, "a weight fixed since: dated at that change");
  assert.strictEqual(autoFinishAt(t, now + 45 * 60e3), null, "an hour after the change, not the tap"); assert.strictEqual(autoFinishAt(t, now + 51 * 60e3), now - 10 * 60e3);
  assert.strictEqual(RESUME_IDLE_MS, H);
  const p = { resumedAt: "2026-12-26T10:00:00Z", wasDoneAt: "2026-12-25T09:00:00Z", wasZone: { zone: "America/Los_Angeles", at: "2026-12-25T09:00:00Z" }, dayPicked: true, rows: [{ editedAt: "2026-12-26T10:20:00Z" }] };
  assert.strictEqual(new Date(resumedFinishAt(p)).toISOString(), "2026-12-25T10:20:00.000Z", "the day picked by hand (Dec 25 in Los Angeles) kept, the clock of her change (2:20 am)");
  assert.strictEqual(new Date(atOnDay(Date.parse("2026-11-03T17:00:00Z"), "2026-10-31", "America/Los_Angeles")).toISOString(), "2026-10-31T16:00:00.000Z", "9:00 am across the clock change stays 9:00 am");
});

test("Resume workout in her app (his picks of 24-26 Dec 2026): the finish taken back is kept, no autoOff; her finish again with nothing changed puts it back as it was; his Coach view's Resume is his Undo as before", () => {
  setup(true); const was = ago(3); maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3), R("b", "2", 3, 0)], { completedAt: was, completedBy: "client", completedZone: { zone: "America/Los_Angeles", at: was } }));
  app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.render());
  drawn(() => fns.setFinished(false, true)); const t = maps.trainings.get("w1");
  assert.deepStrictEqual([t.completedAt, t.wasDoneAt, t.wasBy, t.wasZone && t.wasZone.zone, !!t.resumedAt, "autoOff" in t, maps.pendingFinish.has("w1")], [null, was, "client", "America/Los_Angeles", true, false, true]);
  drawn(() => fns.setFinished(true)); const u = maps.trainings.get("w1");
  assert.deepStrictEqual([u.completedAt, u.completedBy, u.completedZone && u.completedZone.zone, "resumedAt" in u, "wasDoneAt" in u], [was, "client", "America/Los_Angeles", false, false], "finished again with nothing changed: the old finish, its zone");
  drawn(() => fns.setFinished(false, true)); const v = maps.trainings.get("w1"); const at = new Date(Date.parse(v.resumedAt) + 1000).toISOString(); v.rows[1].loggedAt = at;
  drawn(() => fns.setFinished(true)); assert.strictEqual(maps.trainings.get("w1").completedAt, at, "a set logged since: dated at it, not at the tap");
  setup(false); maps.trainings.set("w2", W("w2", [R("a", "1", 3, 3)], { completedAt: ago(30 * 24) })); app.set({ view: { name: "training", id: "w2" } }); drawn(() => fns.render());
  drawn(() => fns.setFinished(false)); const c = maps.trainings.get("w2"); assert.deepStrictEqual([c.completedAt, !!c.autoOff, "resumedAt" in c], [null, true, false], "his Coach view: today's Undo");
});

test("the app's own finish of a resumed workout left alone: nothing changed, its old finish back with its maker and zone (no autoAt); a change since, the app's own at that change", () => {
  setup(true); const was = ago(30), z = { zone: "America/New_York", at: was };
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3), R("b", "2", 3, 0)], { resumedAt: ago(2), wasDoneAt: was, wasBy: "client", wasZone: z }));
  fns.autoFinishPass(); const t = maps.trainings.get("w1");
  assert.deepStrictEqual([t.completedAt, t.completedBy, "autoAt" in t, t.completedZone && t.completedZone.zone, "resumedAt" in t], [was, "client", false, "America/New_York", false]);
  maps.trainings.set("w2", W("w2", [R("a", "1", 3, 3, { editedAt: ago(1.5) }), R("b", "2", 3, 0)], { resumedAt: ago(2), wasDoneAt: was, wasBy: "client" }));
  fns.autoFinishPass(); const u = maps.trainings.get("w2");
  assert.deepStrictEqual([Date.parse(u.completedAt) === Date.parse(u.rows[0].editedAt), u.completedBy, !!u.autoAt], [true, "auto", true]);
  maps.trainings.set("w3", W("w3", [R("a", "1", 3, 3), R("b", "2", 3, 0)], { resumedAt: ago(0.5), wasDoneAt: was })); fns.autoFinishPass(); assert.strictEqual(maps.trainings.get("w3").completedAt, null, "within the hour: still open");
});

test("her phone sends Resume through her finish rule (p_resume, its own age); a rule without it gets an Undo as before and the flag", async () => {
  const sb = makeSupabase(); setup(true, sb); const calls = []; sb.rpcs.client_finish_training = async (a) => { calls.push({ ...a }); return null; };
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 0)], { resumedAt: new Date(Date.now() - 4000).toISOString(), wasDoneAt: ago(2) }));
  maps.pendingFinish.add("w1"); await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  assert.deepStrictEqual([calls[0].p_finished, calls[0].p_resume, calls[0].p_age >= 3 && calls[0].p_age <= 10], [false, true, true]);
  sb.rpcs.client_finish_training = async (a) => { calls.push({ ...a }); if (a.p_resume) { const e = new Error("no such"); e.code = "PGRST202"; throw e; } return null; };
  maps.pendingFinish.add("w1"); await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  const last = calls[calls.length - 1];
  assert.deepStrictEqual([app.get().resumeMissing, last.p_training, last.p_finished, "p_resume" in last, last.p_age >= 3 && last.p_age <= 10], [true, "w1", false, false, true], "client-finish.sql of v395 not run: a plain Undo, with the tap's own age (check round 2, C4: without it the upload's time became autoOff, and sets she logged offline after her Resume never let the app finish it)");
  await settle();
});

test("her set count goes first through her own rule (client_row_sets), then the row's log; a rule not installed keeps it (S.setsMissing), a refusal drops the mark; his saves are whole", async () => {
  const sb = makeSupabase(); setup(true, sb); const calls = [];
  sb.rpcs.client_row_sets = async (a) => { calls.push(["sets", { ...a }]); return null; };
  sb.rpcs.client_log_set = async (a) => { calls.push(["log", a.p_sets_done]); return a.p_seq || null; };
  maps.trainings.set("w1", W("w1", [R("a", "1", 4, 2, { extra: 1, setsDirty: true })])); maps.pendingWeightRows.set("w1", new Set(["a"]));
  await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  assert.deepStrictEqual(calls.map((c) => c[0]), ["sets", "log"], "the count before the log"); assert.deepStrictEqual(calls[0][1], { p_training: "w1", p_row: "a", p_sets: 4, p_extra: 1 });
  assert.strictEqual("setsDirty" in maps.trainings.get("w1").rows[0], false, "landed: the mark goes");
  delete sb.rpcs.client_row_sets; maps.trainings.get("w1").rows[0].setsDirty = true; maps.pendingWeightRows.set("w1", new Set(["a"]));
  await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  assert.deepStrictEqual([app.get().setsMissing, maps.trainings.get("w1").rows[0].setsDirty, maps.pendingWeightRows.get("w1").has("a")], [true, true, true], "client-sets.sql not run: it waits on her phone, the row still queued for the launch after it is");
  app.set({ setsMissing: false }); sb.rpcs.client_row_sets = async () => { const e = new Error("not allowed"); e.code = "P0001"; throw e; };
  await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  assert.strictEqual("setsDirty" in maps.trainings.get("w1").rows[0], false, "refused for good: dropped");
  await settle();
});

test("+ and − on the record (his rules of 26 Dec 2026): + adds one set at the end and logs nothing, a superset a round on every exercise; − takes away the last of hers, never his; − on the set she is on takes her back to the set before, its numbers kept", async () => {
  setup(true); app.set({ setsReady: true });
  maps.trainings.set("w1", W("w1", [R("a", "1a", 3, 2), R("b", "1b", 2, 2)])); app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.render());
  const t = () => maps.trainings.get("w1"), state = () => t().rows.map((r) => r.sets + "/" + (r.extra || 0) + "/" + r.setsDone + (r.setsDirty ? "*" : ""));
  drawn(() => fns.scAdd(t(), "1")); assert.deepStrictEqual(state(), ["4/1/2*", "3/1/2*"], "every exercise of the superset gets one (his answer), his given-fewer one too; nothing logged");
  assert.ok(maps.pendingWeightRows.get("w1").has("a") && maps.pendingWeightRows.get("w1").has("b"), "queued with the rows' logs");
  drawn(() => fns.scAdd(t(), "1")); drawn(() => fns.scRemove(t(), "1")); await tick(5); assert.deepStrictEqual(state(), ["4/1/2*", "3/1/2*"], "− takes the last one back");
  drawn(() => fns.scRemove(t(), "1")); await tick(5); assert.deepStrictEqual(state(), ["3/0/2*", "2/0/2*"]);
  drawn(() => fns.scRemove(t(), "1")); await tick(5); assert.deepStrictEqual(state(), ["3/0/2*", "2/0/2*"], "never below his number");
  maps.trainings.set("w2", W("w2", [R("a", "1", 4, 3, { extra: 1 })])); app.set({ view: { name: "training", id: "w2" }, renderedTraining: null }); drawn(() => fns.render());
  drawn(() => fns.scRemove(maps.trainings.get("w2"), "1")); await tick(5); const r = maps.trainings.get("w2").rows[0];
  assert.deepStrictEqual([r.sets, r.extra || 0, r.setsDone, r.done, r.weights.length, r.weights[2]], [3, 0, 2, false, 3, "100"], "on her set 4 (nothing typed): it goes, set 3 taken back with its numbers, to press Complete last set");
});

test("the finish day (his ask of 24 Dec, revived 26 Dec): not In person, not skipped, the last 7 days, never a later day; the clock time stays, the date follows, a day picked by hand; hers is queued and news for him, his is no news", () => {
  setup(true); app.set({ setsReady: true }); const fin = new Date(); fin.setDate(fin.getDate() - 1); fin.setHours(18, 30, 0, 0);
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3)], { date: day(-1), completedAt: fin.toISOString(), completedBy: "client" }));
  const t = () => maps.trainings.get("w1");
  assert.strictEqual(fns.canMoveDay(t()), true);
  drawn(() => fns.moveFinishDay("w1", day(-4))); const a = new Date(t().completedAt);
  assert.deepStrictEqual([fns.localIso(a), a.getHours(), a.getMinutes(), t().date, t().dayPicked, t().dayMovedBy, maps.pendingDay.has("w1")], [day(-4), 18, 30, day(-4), true, "client", true]);
  const before = t().completedAt; drawn(() => fns.moveFinishDay("w1", day(1))); drawn(() => fns.moveFinishDay("w1", day(-7))); assert.strictEqual(t().completedAt, before, "a later day or one past the 7 days: nothing");
  maps.trainings.set("w2", W("w2", [R("a", "1", 3, 3)], { completedAt: ago(24), inPerson: true })); assert.strictEqual(fns.canMoveDay(maps.trainings.get("w2")), false, "In person");
  maps.trainings.set("w3", W("w3", [R("a", "1", 3, 3)], { completedAt: ago(24 * 8) })); assert.strictEqual(fns.canMoveDay(maps.trainings.get("w3")), false, "finished 8 days ago");
  app.set({ setsReady: null }); assert.strictEqual(fns.canMoveDay(t()), false, "her rules not on the server yet: no button");
  const news = fns.clientNews(maps.clients.get("c1")); assert.ok(news.others.some((o) => o.k === "day" && o.t.id === "w1"), "news for him");
  setup(false); maps.trainings.set("w4", W("w4", [R("a", "1", 3, 3)], { completedAt: ago(24) })); drawn(() => fns.moveFinishDay("w4", day(-2)));
  const c = maps.trainings.get("w4"); assert.deepStrictEqual(["dayMovedBy" in c, c.dayPicked, maps.trainerState.get("w4").has("completedAt"), maps.pendingDay.has("w4")], [false, true, true, false], "his own: a whole save, no news");
});

test("her finish day goes through her own rule (client_set_finish_day) after the finish; a rule not installed keeps it (S.dayMissing) across a relaunch; a refusal drops it", async () => {
  const sb = makeSupabase(); setup(true, sb); const calls = []; sb.rpcs.client_set_finish_day = async (a) => { calls.push({ ...a }); return null; };
  const fin = new Date(); fin.setDate(fin.getDate() - 2); fin.setHours(9, 0, 0, 0);
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3)], { completedAt: fin.toISOString(), completedBy: "client", dayPicked: true })); maps.pendingDay.add("w1");
  await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  assert.deepStrictEqual([calls[0], maps.pendingDay.has("w1")], [{ p_training: "w1", p_day: day(-2) }, false]);
  delete sb.rpcs.client_set_finish_day; maps.pendingDay.add("w1"); await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1"))));
  assert.deepStrictEqual([app.get().dayMissing, maps.pendingDay.has("w1")], [true, true]);
  fns.persistPending(); maps.pendingDay.clear(); fns.restorePending(); assert.ok(maps.pendingDay.has("w1"), "kept across a relaunch");
  app.set({ dayMissing: false }); sb.rpcs.client_set_finish_day = async () => { const e = new Error("too late"); e.code = "P0001"; throw e; };
  await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1")))); assert.ok(!maps.pendingDay.has("w1"), "refused for good: dropped");
  await settle();
});

test("a finish he has read stays read after her Resume and finish again (no second news, my default told him on 26 Dec 2026)", () => {
  setup(false); const c = maps.clients.get("c1");
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3)], { completedAt: ago(1), completedBy: "client" }));
  fns.markWorkoutsSeen(c); assert.ok(c.seenFinished.includes("w1"));
  const t = maps.trainings.get("w1"); t.wasDoneAt = t.completedAt; t.resumedAt = ago(0.5); t.completedAt = null; delete t.completedBy;
  maps.trainings.set("w2", W("w2", [R("a", "1", 3, 3)], { completedAt: ago(0.2), completedBy: "client" })); fns.markWorkoutsSeen(c);
  assert.ok(c.seenFinished.includes("w1"), "kept while resumed");
  t.completedAt = t.wasDoneAt; t.completedBy = "client"; delete t.resumedAt;
  assert.ok(!fns.clientNews(c).workouts.some((x) => x.id === "w1"), "finished again: no news");
});

test("on the real page (headless Chrome): the + from his last planned set on and its glass card, both ways ticking; the question for typed numbers; the one bottom button; the locked Skipped page; Resume and the 7 days; Finished on; the Extra swipe", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "extra-sets-v395-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.plusAt, { set1: false, set2: false, set3: true }, "the + only from his last planned set (3 of 3)");
  assert.deepStrictEqual(P.card, { open: true, glass: true, hung: true, text: "3 sets 3 planned", minusDim: true, labels: ["hapticSwitch", "hapticSwitch"] }, "the menu glass, minus dimmed at his number; both buttons labels of the switch (the iPhone's tick, his ask)");
  assert.deepStrictEqual(P.added, { open: true, text: "4 sets 3 planned + 1 extra", chips: "1,2,3 of 4,4", pill: "Complete Set →", grow: true, sets: 4, extra: 1, setsDone: 2 }, "+ adds at the end, logs nothing, the card stays up, the set grows into the bar");
  assert.deepStrictEqual(P.removedBack, { sets: 3, extra: 0, setsDone: 2, chips: "1,2,3 of 3", pill: "Complete Last Set →" });
  assert.deepStrictEqual(P.asked, { title: "Remove set 4?", text: "The weight and reps you entered will be removed.", yes: "Remove Set" }, "a set with her numbers asks first");
  assert.deepStrictEqual(P.afterYes, { sets: 3, extra: 0, setsDone: 2, w: "45|45|45", pill: "Complete Last Set →" }, "on set 4: back on set 3 with its numbers, to press Complete last set");
  assert.deepStrictEqual(P.bottom, { none: ["Skip Workout"], one: ["Finish Early"], all: ["Finish Workout"] }, "one button at the bottom, never two");
  assert.deepStrictEqual(P.skipped, { cards: ["block ahead", "block ahead"], open: 0, button: "Undo Skip" }, "a skipped workout locked, every card folded");
  assert.deepStrictEqual(P.finished, { full: { resume: false, help: true }, early: { resume: true, help: true }, old: { resume: false, help: false, readOnly: true } }, "Resume only finished early; the help line and the fixes for 7 days");
  assert.deepStrictEqual(P.finishedOn, { title: "Finished On", pickable: 7, lastIsToday: true, moved: true, clock: "18:30" }, "the last 7 days, never later; the time stays");
  assert.deepStrictEqual(P.swipe, { extra: ["Extra", "Extra"], open: "translateX(-84px)", after: { sets: 4, extra: 1 } }, "her sets say Extra; a swipe shows the trash; a tap takes the set away");
  assert.deepStrictEqual(P.superset, { lines: [["✓ 3 of 3 sets"], ["✓ 2 of 3 sets", "Short on Time"]], cardSum: "none" }, "each exercise its own lines under its name");
  assert.deepStrictEqual([P.colours.ok, P.colours.part], [P.colours.done, P.colours.partVar], "green is the finished green, orange the new --part");
});

test("v395 check round 1, A1: a finish day she changed is news he can read: read, it goes (Clear All too); a later change is news again", () => {
  setup(false); const c = maps.clients.get("c1");
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3)], { completedAt: ago(5), completedBy: "client", dayPicked: true, dayMovedAt: ago(1), dayMovedBy: "client" }));
  const dayNews = () => fns.clientNews(c).others.filter((x) => x.k === "day");
  assert.strictEqual(dayNews().length, 1, "news");
  fns.markOthersSeen(c, dayNews().map((x) => x.mark));
  assert.strictEqual(dayNews().length, 0, "read, it goes (it came back at every draw: the read mark was let go)");
  maps.trainings.get("w1").dayMovedAt = ago(0.5); assert.strictEqual(dayNews().length, 1, "a later change is news again");
  fns.clearUnread(c); assert.strictEqual(dayNews().length, 0, "Clear All");
});

test("v395 check round 1, A2: − on a superset takes the card's last round; an exercise given fewer sets gives back an extra set she has not touched, and keeps one she has done", async () => {
  setup(true); app.set({ setsReady: true });
  maps.trainings.set("w1", W("w1", [R("a", "1a", 4, 3), R("b", "1b", 3, 3)])); app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.render());
  const t = () => maps.trainings.get("w1"), state = () => t().rows.map((r) => r.sets + "/" + (r.extra || 0) + "/" + r.setsDone + "/" + (r.weights || []).filter((w) => String(w == null ? "" : w).trim()).length);   // the last: weights she entered
  drawn(() => fns.scAdd(t(), "1")); assert.deepStrictEqual(state(), ["5/1/3/3", "4/1/3/3"], "+ gives each its own set at its end");
  drawn(() => fns.scRemove(t(), "1")); await tick(5);
  assert.deepStrictEqual(state(), ["4/0/3/3", "3/0/3/3"], "+ then − at once: both as they were");
  drawn(() => fns.scAdd(t(), "1"));
  for (const r of t().rows) { r.weights[3] = "120"; r.repsDone[3] = "6"; r.setsDone = 4; r.done = r.setsDone >= r.sets; }   // round 4 done on both: 1a's planned set 4, 1b's extra
  drawn(() => fns.scRemove(t(), "1")); await tick(5);
  assert.deepStrictEqual(state(), ["4/0/3/4", "4/1/4/4"], "1a's set 5 goes (she was on it: back on set 4, its numbers kept); 1b's set 4, done, stays with its numbers (it went, with them)");
  assert.strictEqual(t().rows[1].weights[3], "120");
});

test("v395 check round 1, A3: her last change after Resume goes with its own age by her phone's clock (p_edit_age, as a set's p_age); none without one; a rule without it gets the log as before", async () => {
  const sb = makeSupabase(); setup(true, sb); const calls = [];
  sb.rpcs.client_log_set = async (a) => { calls.push({ ...a }); return a.p_seq || null; };
  const send = async () => { maps.pendingWeightRows.set("w1", new Set(["a"])); await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(maps.trainings.get("w1")))); return calls[calls.length - 1]; };
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 2, { editedAt: ago(2) })], { resumedAt: ago(3) }));
  const a = await send(); assert.ok(a.p_edit_age >= 7190 && a.p_edit_age <= 7215, "two hours ago by her clock (the server's time when it landed dated her finish at the upload)");
  delete maps.trainings.get("w1").rows[0].editedAt; assert.strictEqual("p_edit_age" in (await send()), false, "no change of hers since Resume: none, the server stamps none");
  maps.trainings.get("w1").rows[0].editedAt = new Date().toISOString();
  sb.rpcs.client_log_set = async (x) => { calls.push({ ...x }); if ("p_edit_age" in x) { const e = new Error("no such"); e.code = "PGRST202"; throw e; } return x.p_seq || null; };
  const b = await send(); assert.deepStrictEqual([app.get().editAgeMissing, "p_edit_age" in b, b.p_sets_done], [true, false, 2], "client-log-set.sql of v395 not run: the log as before");
  await settle();
});

test("v395 check round 1, A4: his save merges his planned sets and her extra ones each three ways, the count their sum (his planned number never shrinks under both)", async () => {
  const row = (sets, sd) => ({ id: "p", label: "1", name: "Deadlift", sets, reps: "5", rest: "90 sec", tempo: "", weights: Array(sd).fill("45"), repsDone: Array(sd).fill("5"), setsDone: sd, done: sd >= sets, note: "", alts: [] });
  const run = async (id, his, hers) => {
    const sb = makeSupabase(); setup(false, sb);
    const base = W(id, [row(3, 2)]), st = sb.seed("ft_trainings", base.id, base, { client_id: "c1" });
    maps.trainings.set(base.id, JSON.parse(JSON.stringify(base))); maps.seenAt.set("trainings/" + base.id, st); maps.seenDoc.set("trainings/" + base.id, JSON.stringify(base));
    const srv = sb.tables.ft_trainings.get(base.id); Object.assign(srv.data.rows[0], hers); srv.updated_at = "2099-01-01T00:00:00Z";   // her client_row_sets landed meanwhile
    Object.assign(maps.trainings.get(base.id).rows[0], his); maps.trainerTouched.set(base.id, new Set(["p"]));   // he changes his planned sets on the copy from before
    fns.scheduleSave("trainings", base.id, 0); await settle();
    const p = sb.tables.ft_trainings.get(base.id).data.rows[0]; return [p.sets, p.extra || 0, plannedOf(p)];
  };
  assert.deepStrictEqual(await run("T1", { sets: 4 }, { sets: 4, extra: 1 }), [5, 1, 4], "he 3 → 4, she +1: 4 planned + 1 (it saved 4, his change lost)");
  assert.deepStrictEqual(await run("T2", { sets: 4 }, { sets: 5, extra: 2 }), [6, 2, 4], "he 3 → 4, she +2 (it saved 2 planned, under both)");
  assert.deepStrictEqual(await run("T3", { sets: 2, setsDone: 2, done: true }, { sets: 4, extra: 1 }), [3, 1, 2], "he 3 → 2, she +1");
  assert.deepStrictEqual(await run("T4", { reps: "6" }, { sets: 5, extra: 2 }), [5, 2, 3], "he changes something else: her count stands");
});

test("v395 check round 1, A5: while her count waits on her phone (her rule not on the server yet), her copy of that workout stays over the server's at a sync", async () => {
  const sb = makeSupabase(); setup(true, sb); sb.rpcs.client_log_set = async (a) => a.p_seq || null;   // no client_row_sets: PGRST202
  const server = W("w1", [R("a", "1", 5, 5, { extra: 2 })], { completedAt: ago(1), completedBy: "client" });
  maps.trainings.set("w1", JSON.parse(JSON.stringify(server)));
  const r = maps.trainings.get("w1").rows[0]; r.sets = 4; r.extra = 1; r.weights.length = 4; r.repsDone.length = 4; r.setsDone = 4; r.setsDirty = true;   // a set taken away (as the coach's Client view could make one before her rule)
  maps.pendingWeightRows.set("w1", new Set(["a"])); fns.scheduleSave("trainings", "w1", 0); await settle();
  assert.strictEqual(app.get().setsMissing, true);
  const srv = JSON.parse(JSON.stringify(server)); Object.assign(srv.rows[0], { weights: ["100", "100", "100", "100"], repsDone: ["8", "8", "8", "8"], setsDone: 4 });
  fns.mergeDown(maps.trainings, "trainings", [{ id: "w1", data: srv }], true, Date.now() + 1000);
  const x = maps.trainings.get("w1").rows[0];
  assert.deepStrictEqual([x.sets, x.extra, x.setsDone, !!x.setsDirty], [4, 1, 4, true], "her copy kept, the count still to send (the server's put the set back, not done, and the mark went)");
});

test("v395 check round 1, A6: his app finishes her resumed workout only a day after her Resume or last change (her phone may be logging with no signal); her own phone an hour after", () => {
  const mk = (ra) => W("w1", [R("a", "1", 3, 3, { loggedAt: ago(30.5) }), R("b", "2", 3, 1, { loggedAt: ago(30.2), done: false })], { date: day(-2), resumedAt: ago(ra), wasDoneAt: ago(30), wasBy: "client", wasZone: { zone: "America/Los_Angeles", at: ago(30) } });
  setup(false); maps.trainings.set("w1", mk(70 / 60)); fns.autoFinishPass(); assert.strictEqual(maps.trainings.get("w1").completedAt, null, "his app, 70 minutes after her Resume: not yet");
  setup(false); maps.trainings.set("w1", mk(25)); fns.autoFinishPass(); assert.ok(maps.trainings.get("w1").completedAt, "a day on: finished");
  assert.ok(Math.abs(Date.parse(maps.trainings.get("w1").completedAt) - (Date.now() - 30 * H)) < 5000, "nothing changed since: the old finish back");
  setup(true); maps.trainings.set("w1", mk(70 / 60)); fns.autoFinishPass(); assert.ok(maps.trainings.get("w1").completedAt, "her own phone, an hour after: finished");
});

test("v395 check round 1, on the real page (headless Chrome, Chrome's own clicks, touches and keys): B1 a tap on + and − and on the trash ticks; B2 the largest Text Size on a 320-point phone; B3 the keyboard in the card; B4 the card stays when her count lands; B5 no hop; A5 no swipe in her app before her rule", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "extra-sets-v395-r1-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.haptic, { addMouse: 1, addSets: 4, minusMouse: 1, addTouch: 1, minusTouch: 1, sets: 3, trashTouch: 1, trashSets: 4 }, "each tap flips the switch once (the label was out of the page before its click flipped it: no tick)");
  assert.strictEqual(P.hop.afterTap, P.hop.opened, "the card stays where it opened (4 points up after the first tap)");
  assert.deepStrictEqual(P.landed, { open: true, sets: 4 }, "her count landed and a sync drew the page: the card stays up");
  assert.deepStrictEqual(P.keys, { opened: { open: true, inPop: true, on: "Add a set", sets: 4 }, added: { open: true, inPop: true, on: "Add a set", sets: 5 }, removed: { open: true, inPop: true, on: "Remove a set", sets: 4 }, closed: false }, "the keyboard's place goes into the card and stays on its button as it is drawn again");
  assert.deepStrictEqual(P.big, { round: true, wordsInside: true, miss: 0, tapRightOfPlus: { cardOpen: true, setsDone: 2 } }, "at 24 points the words stay inside the pill and the + is round and whole (a tap on its right logged the set)");
  assert.deepStrictEqual(P.swipeGate, { before: 0, after: 2 }, "her app: no swipe on her sets until her rule is on the server");
});

test("v395 check round 2, C1: a finish day her other page sent is let go here with that workout's whole queue (it froze her copy and was sent again)", async () => {
  const QE = () => ({ deliv: [], wd: [], dirty: [], weights: [], done: [], early: [], rownotes: [], profile: [], under: [], held: [], settled: [], choices: [], finish: [], skip: [], move: [], time: [], day: [], miss: [], swap: [], order: [], touched: [], named: [], noted: [], state: [], plans: [], profTouched: [], notesGone: [], packagesGone: [], foldersGone: [], foldersTouched: [], fromFile: [], stamps: [], docs: [], recs: [], gone: [], owner: "jane@x.com", tab: "" });
  const writeQ = (q) => { localStorage.setItem("fiala.pending.v1", JSON.stringify(q)); localStorage.setItem("fiala.pending.answers.v1", JSON.stringify({ wd: [], held: [], settled: [], choices: [], owner: q.owner, tab: q.tab })); localStorage.setItem("fiala.pending.tab", q.tab); };
  const stopTimers = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); };
  const sb = makeSupabase(); app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", setsReady: true, view: { name: "client", id: "c1" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", email: "jane@x.com" });
  const fin = new Date(Date.now() - 2 * 864e5); fin.setHours(9, 0, 0, 0);
  const base = { id: "T", clientId: "c1", title: "Legs", date: fns.localIso(fin), createdAt: "2026-11-20T10:00:00.000Z", completedAt: fin.toISOString(), completedBy: "client", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Back Squat", sets: 3, reps: "8", weights: ["1", "1", "1"], repsDone: ["8", "8", "8"], setsDone: 3, done: true }] };
  sb.seed("ft_trainings", "T", base, { client_id: "c1" });
  const calls = []; sb.rpcs.client_set_finish_day = async (a) => { calls.push({ ...a }); return null; };
  maps.trainings.set("T", JSON.parse(JSON.stringify(base)));
  const moved = JSON.parse(JSON.stringify(base)); const m = new Date(fin); m.setDate(m.getDate() - 1); moved.completedAt = m.toISOString(); moved.date = fns.localIso(m); moved.dayPicked = true; moved.dayMovedBy = "client"; moved.dayMovedAt = new Date().toISOString();
  try {
    writeQ({ ...QE(), tab: "tab-A", dirty: ["trainings/T"], day: ["T"], recs: [["trainings/T", moved]] }); fns.onStorage({ key: "fiala.pending.v1", newValue: "x" });   // her other page moved the day; this page takes its queue
    assert.strictEqual(maps.pendingDay.has("T"), true);
    const late = [...maps.timers.keys()]; stopTimers();                      // this page is suspended before its own save
    writeQ({ ...QE(), tab: "tab-A" });                                       // the other page sent it, and wrote its queue without it
    fns.onStorage({ key: "fiala.pending.v1", newValue: "x" }); for (const k of late) { const [kind, id] = k.split("/"); fns.flushOne(kind, id); } await settle();
    assert.deepStrictEqual([maps.dirty.has("trainings/T"), maps.pendingDay.has("T"), calls.length], [false, false, 0], "let go with the workout's other marks, never sent again from here");
  } finally { stopTimers(); clearTimeout(app.get().syncTimer); app.reset(); localStorage.clear(); }
});

test("v395 check round 2, C2 and C3: the finish day is read on one clock with her rule (the finish's own zone, else this device's, sent as p_zone), and never moved to a moment still to come", async () => {
  const sb = makeSupabase(); setup(true, sb); app.set({ setsReady: true }); const calls = []; sb.rpcs.client_set_finish_day = async (a) => { calls.push({ ...a }); return null; };
  const fin = new Date(Date.now() - 3 * 864e5); fin.setHours(23, 0, 0, 0);   // 11 PM three days ago (her own clock)
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3)], { date: fns.localIso(fin), completedAt: fin.toISOString(), completedBy: "client" }));
  app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.moveFinishDay("w1", day(0)));
  const t = maps.trainings.get("w1");
  assert.ok(Date.parse(t.completedAt) <= Date.now() + 1000, "today, with 11 PM still to come: never later than now (it read Today 11:00 PM in the morning)");
  assert.deepStrictEqual([typeof t.completedZone.zone, t.completedZone.at === t.completedAt], ["string", true], "stamped with the clock it was read on, as her rule stamps it");
  await fns.clientBackend.set("trainings", "w1", JSON.parse(JSON.stringify(t)));
  assert.deepStrictEqual([calls.length, calls[0].p_day, calls[0].p_zone], [1, day(0), t.completedZone.zone], "her phone says which clock (the server read a finish with no stamp in Los Angeles, a day off for a client in New York)");
  maps.trainings.set("w2", W("w2", [R("a", "1", 3, 3)], { date: day(-2), completedAt: ago(48), completedBy: "client", completedZone: { zone: "Asia/Tokyo", at: ago(48) } }));
  maps.trainings.get("w2").completedZone.at = maps.trainings.get("w2").completedAt;
  drawn(() => fns.moveFinishDay("w2", day(-3)));
  assert.strictEqual(maps.trainings.get("w2").completedZone.zone, "Asia/Tokyo", "a finish stamped where it was made keeps that clock");
  await settle();
});

test("v395 check round 2, C5: nothing changed since Resume, the old finish comes back as it was: his (no maker), the app's own (its own time), hers", async () => {
  for (const [wasBy, wasAutoAt] of [[null, null], ["auto", ago(20)], ["client", null]]) {
    setup(true); const extra = { resumedAt: ago(2), wasDoneAt: ago(30), wasBy, wasZone: { zone: "America/Los_Angeles", at: ago(30) } }; if (wasAutoAt) extra.wasAutoAt = wasAutoAt;
    maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3, { loggedAt: ago(31) }), R("b", "2", 3, 1, { done: false, loggedAt: ago(31) })], extra));
    fns.autoFinishPass(); const t = maps.trainings.get("w1");
    assert.deepStrictEqual([t.completedBy || null, t.autoAt || null, Math.abs(Date.parse(t.completedAt) - (Date.now() - 30 * H)) < 5000, "wasAutoAt" in t], [wasBy, wasAutoAt, true, false], "back as it was: " + wasBy + " (his came back as the app's, the app's with a new time)");
  }
  setup(true); maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3, { loggedAt: ago(5) }), R("b", "2", 3, 1, { done: false })], { completedAt: ago(4), completedBy: "auto", autoAt: ago(1) }));
  app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.setFinished(false, true));
  assert.ok(Math.abs(Date.parse(maps.trainings.get("w1").wasAutoAt) - (Date.now() - H)) < 5000, "Resume keeps the app's own time");
  drawn(() => fns.setFinished(true)); const t = maps.trainings.get("w1");
  assert.deepStrictEqual([t.completedBy, Math.abs(Date.parse(t.autoAt) - (Date.now() - H)) < 5000, Math.abs(Date.parse(t.completedAt) - (Date.now() - 4 * H)) < 5000], ["auto", true, true], "her Finish with nothing changed: the app's own finish back, its 24 hours and 7 days as they were (it wrote hers)");
});

test("v395 check round 2, C6: his save with no copy read takes her extra sets with the server's count (they had become his planned sets)", async () => {
  const sb = makeSupabase(); setup(false, sb);
  const row = { id: "p", label: "1", name: "Deadlift", sets: 3, reps: "5", rest: "90 sec", tempo: "", weights: ["45", "45"], repsDone: ["5", "5"], setsDone: 2, done: false, note: "", alts: [] };
  const base = W("N1", [row]); sb.seed("ft_trainings", base.id, base, { client_id: "c1" });
  maps.trainings.set(base.id, JSON.parse(JSON.stringify(base)));   // his device copy, no copy read this launch
  const srv = sb.tables.ft_trainings.get(base.id); Object.assign(srv.data.rows[0], { sets: 5, extra: 2, setsDone: 5, done: true, weights: ["45", "45", "45", "50", "50"], repsDone: ["5", "5", "5", "5", "5"] }); srv.updated_at = "2099-01-01T00:00:00Z";
  maps.trainings.get(base.id).title = "Legs A"; fns.scheduleSave("trainings", base.id, 0); await settle();
  const p = sb.tables.ft_trainings.get(base.id).data.rows[0];
  assert.deepStrictEqual([p.sets, p.extra, plannedOf(p), p.setsDone], [5, 2, 3, 5]);
});

test("v395 check round 2, C7: his save keeps her last change after Resume (editedAt), and a copy carries neither it nor a count still to send", async () => {
  const sb = makeSupabase(); setup(false, sb);
  const row = { id: "p", label: "1", name: "Deadlift", sets: 3, reps: "5", weights: ["45", "45", "45"], repsDone: ["5", "5", "5"], setsDone: 3, done: true, note: "", alts: [] };
  const base = W("E1", [row], { resumedAt: ago(2) }), st = sb.seed("ft_trainings", base.id, base, { client_id: "c1" });
  maps.trainings.set(base.id, JSON.parse(JSON.stringify(base))); maps.seenAt.set("trainings/" + base.id, st); maps.seenDoc.set("trainings/" + base.id, JSON.stringify(base));
  const srv = sb.tables.ft_trainings.get(base.id); Object.assign(srv.data.rows[0], { weights: ["45", "50", "45"], editedAt: ago(1) }); srv.updated_at = "2099-01-01T00:00:00Z";
  maps.trainings.get(base.id).title = "Legs A"; fns.scheduleSave("trainings", base.id, 0); await settle();
  assert.strictEqual(typeof sb.tables.ft_trainings.get(base.id).data.rows[0].editedAt, "string", "kept (gone, her finish went back to the old one though she changed a weight)");
  const x = freshRow({ ...row, editedAt: ago(1), setsDirty: true }); assert.deepStrictEqual(["editedAt" in x, "setsDirty" in x], [false, false]);
});

test("v395 check round 2, C8: + on a superset leaves an exercise she finished early alone (it read \"0 of 1 extra set\")", () => {
  setup(true); app.set({ setsReady: true });
  maps.trainings.set("w1", W("w1", [R("a", "1a", 3, 2, { done: false }), R("b", "1b", 3, 1, { done: true, earlyReason: "Knee" })])); app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.render());
  const t = () => maps.trainings.get("w1"); drawn(() => fns.scAdd(t(), "1"));
  assert.deepStrictEqual(t().rows.map((r) => [r.sets, r.extra || 0]), [[4, 1], [3, 0]]);
});

test("v395 check round 2, C9: a finish-day change he read stays read through her Resume and her finish again", () => {
  setup(false); const c = maps.clients.get("c1");
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3), R("b", "2", 3, 1, { done: false })], { date: day(-2), completedAt: ago(30), completedBy: "client", dayPicked: true, dayMovedAt: ago(1), dayMovedBy: "client" }));
  maps.trainings.set("w2", W("w2", [R("a", "1", 3, 0)], { date: day(-1), skippedAt: ago(5), skipReason: "Sick" }));
  const dayNews = () => fns.clientNews(c).others.filter((x) => x.k === "day").length;
  fns.markOthersSeen(c, fns.clientNews(c).others.filter((x) => x.k === "day").map((x) => x.mark)); assert.strictEqual(dayNews(), 0);
  const t = maps.trainings.get("w1"); t.wasDoneAt = t.completedAt; t.wasBy = "client"; t.resumedAt = ago(0.5); t.completedAt = null; delete t.completedBy;   // her Resume
  fns.markOthersSeen(c, fns.clientNews(c).others.filter((x) => x.k === "skip").map((x) => x.mark));   // he reads her skip of another workout meanwhile
  t.completedAt = t.wasDoneAt; t.completedBy = "client"; delete t.resumedAt; delete t.wasDoneAt; delete t.wasBy;   // she finishes again
  assert.strictEqual(dayNews(), 0, "read once, read for good");
});

test("v395 check round 2, C10: his count on an exercise she added sets to sets the total, her extra sets the ones past his number (his 2 copied as 1)", () => {
  setup(false); maps.trainings.set("w1", W("w1", [R("a", "1", 5, 0, { extra: 2 })])); const T = maps.trainings.get("w1"), r = T.rows[0];
  fns.setsTo(T, r, 2); assert.deepStrictEqual([r.sets, r.extra || 0, freshRow(r).sets], [2, 0, 2], "2: his 2, none of hers, copies 2");
  r.sets = 5; r.extra = 2; fns.setsTo(T, r, 4); assert.deepStrictEqual([r.sets, r.extra, plannedOf(r)], [4, 1, 3], "4: his 3 and one of hers");
  r.sets = 5; r.extra = 2; fns.setsTo(T, r, 6); assert.deepStrictEqual([r.sets, r.extra, plannedOf(r)], [6, 2, 4], "6: his 4 and her 2");
});

test("v395 check round 2, C12: a finish day moved on restarts none of her windows (24 hours of Resume, 7 days of fixes, the 7 days to move it)", () => {
  setup(true); app.set({ setsReady: true });
  const fin = new Date(); fin.setDate(fin.getDate() - 6); fin.setHours(7, 0, 0, 0);
  maps.trainings.set("w1", W("w1", [R("a", "1", 3, 3), R("b", "2", 3, 1, { done: false })], { date: day(-6), completedAt: fin.toISOString(), completedBy: "client" }));
  const t = () => maps.trainings.get("w1"), editBefore = fns.editLeft(t());
  drawn(() => fns.moveFinishDay("w1", day(0)));
  assert.deepStrictEqual([fns.undoLeft(t()), Math.abs(fns.editLeft(t()) - editBefore) < 60e3, t().dayFrom], [0, true, fin.toISOString()], "Resume stays gone, her 7 days count from the finish as it was made (it gave her a fresh 24 hours and 7 days)");
  app.set({ view: { name: "training", id: "w1" } }); drawn(() => fns.setFinished(false)); assert.strictEqual("dayFrom" in t(), false, "an Undo ends it");
});

test("v395 check round 2, on the real page (headless Chrome): D1 the sets card stays up at the foot of the page through + and −; D2 the counts wrap between them at the largest Text Size; D3 Undo skip only under Skipped; D4 no Skip once a set is logged, and a skipped workout shows what was logged; D5 the trash by the keyboard and a trackpad; D6 \"set →\" together, and the space before it drawn; D7 the card through her send's bookkeeping; D9 the new count said", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "extra-sets-v395-r2-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.foot, { single: { afterAdd: true, afterMinus: true }, superset: { afterAdd: true, afterMinus: true } }, "the card stays up at the foot of the page (a frame's shorter page clamped the scroll and closed it)");
  assert.strictEqual(P.said, "4 sets, 3 planned + 1 extra", "VoiceOver hears the new count (the frame-later re-place emptied its live region)");
  assert.strictEqual(P.bookkeeping, true, "her send's number and the server's set time draw no card anew");
  assert.deepStrictEqual(P.skipItems, { preview: 0, row: 0, fresh: 1 }, "a begun workout offers no Skip on its rows or its preview; one with nothing logged does");
  assert.deepStrictEqual(P.skippedShows, ["✓ 1 of 3 sets", ""], "a skipped workout shows what was logged (it was out of sight for good)");
  assert.deepStrictEqual(P.undo, { skipped: "Undo Skip", missed: "Undo" }, "under Missed his Undo says Undo, as before");
  assert.deepStrictEqual(P.trash, { wheel: ["translateX(-84px)", "none"], focused: ["none", "translateX(-84px)"], afterEnter: 4 }, "a trackpad's swipe opens it; the keyboard's place on the trash slides it open and Enter takes the set away");
  assert.deepStrictEqual([P.wrap.wrapped, P.wrap.overDisc, P.wrap.inCard], [true, false, true], "at 24 points on 320 the second count goes to the next line, never under the disc or off the card");
  assert.deepStrictEqual(P.arrow, { rects: 1, text: "Set →" }, "the arrow never alone on a line");
  for (const [at, w] of Object.entries(P.words)) {   // the words' text was right all along: only what is drawn shows the space (fails on v395, "Completeset →": a flex box drops the space its first words end in)
    const last = / last/.test(at); assert.deepStrictEqual([w.text, w.plus, w.whole, w.middle], [last ? "Complete Last Set →" : "Complete Set →", / last$/.test(at), true, true], at + ": \"set →\" in one piece, each line in the button's middle: " + JSON.stringify(w));
    assert.strictEqual(w.one, !/^(320|360|390) 24 last/.test(at), at + ": one line, but on a phone narrower than his at the largest Text Size (390 points since v415: its capitals are wider)"); if (w.one) assert.ok(w.space > 0.2 && w.space < 0.4, at + ": a space between Complete and set, " + w.space + " of the letters' size");
  }
});
