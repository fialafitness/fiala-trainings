// v357 (the owner's ask of 6 Dec 2026: "sometimes my clients forget to click the last finish workout button ... after 24 hours that workout becomes
// finished ... it shows that it was finished at the time or in our case day when the last set was logged in"; his picks after the pictures in
// .claude/mockups/auto-finish/: the time of each set saved on the server, "Finished automatically" in his view, and "let's give the client another
// 24 hours with undo button"): a workout still open, with at least one exercise or one whole superset logged in full, finishes by itself 24 hours
// after its last set, dated at that set; less stays Missed. Since v397 (the owner's rule of 27 Dec 2026, the picture Unfinished-then-finished.jpg) not
// 24 hours after it but at a midnight: the second one after the last set (the whole next day it is Unfinished), the first when nothing was left to do.
// His app finishes his clients' workouts, her app her own (through her finish rule, p_auto), after each sync. Made-up people only.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { autoFinishAt, lastSetAt, fullCard, freshRow, AUTO_FINISH_MS, hereZone, TEMPLATES_ID } from "../app/model.js";   // (after load.js, whose env.js stand-ins the app needs at import)
import { ui } from "../app/state.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const C = "5a1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W = "7c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d", W2 = "9d3b2c4e-5f6a-4b7c-8d8e-9f0a1b2c3d4e";
const H = 3600e3, ago = (h) => new Date(Date.now() - h * H).toISOString();
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return fns.localIso(d); };   // the app's local day (never UTC)
const on = (n, hh = 18, mm = 0) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(hh, mm, 0, 0); return d.toISOString(); };   // a clock time on that day, here
const row = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const did = (n, at, extra) => ({ weights: Array(n).fill("100"), repsDone: Array(n).fill("10"), setsDone: n, done: n >= 3, ...(at ? { loggedAt: at } : {}), ...(extra || {}) });
const legs = (id, rows, extra = {}) => ({ id, clientId: C, title: "Legs", date: day(-1), createdAt: "2026-11-20T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...extra });

test("v357, the rule (v397, the owner's rule of 27 Dec 2026: at the second midnight after the last set, the first when nothing was left to do): one exercise with all its sets logged: finished, dated at that set; less stays as it is", () => {
  const last = on(-2), earlier = on(-2, 17), now = Date.now(), at = (n, hh, mm) => Date.parse(on(n, hh, mm));
  const full = legs(W, [row("r1", "1", "Back Squat", did(3, earlier)), row("r2", "2", "Leg Curl", did(1, last)), row("r3", "3", "Calf raise")], { date: day(-2) });
  assert.strictEqual(autoFinishAt(full, now), Date.parse(last), "dated at the last set of the workout (Leg curl's), not the full exercise's");
  assert.strictEqual(lastSetAt(full), Date.parse(last)); assert.strictEqual(AUTO_FINISH_MS, 24 * H);
  assert.deepStrictEqual([autoFinishAt(full, at(-1, 18, 1)), autoFinishAt(full, at(-1, 23, 59)), autoFinishAt(full, at(0, 0, 0))], [null, null, Date.parse(last)], "24 hours after the last set: not yet; nor the whole next day; from the midnight after it");
  assert.deepStrictEqual([autoFinishAt({ ...full, date: day(-1) }, now), autoFinishAt({ ...full, date: day(-1) }, at(1, 0, 0))], [null, Date.parse(last)], "begun a day ahead of its day: it waits for that day, then for the next one");
  const whole = legs(W, [row("r1", "1", "Back Squat", did(3, last))], { date: day(-2) });
  assert.deepStrictEqual([autoFinishAt(whole, at(-2, 23, 59)), autoFinishAt(whole, at(-1, 0, 0))], [null, Date.parse(last)], "every set done, only Finish not tapped: at the first midnight");
  assert.strictEqual(autoFinishAt(legs(W, [row("r1", "1", "Back Squat", did(2, last))]), now), null, "2 of 3 sets: stays Missed");
  assert.strictEqual(autoFinishAt(legs(W, [row("a", "1a", "Walking Lunge", did(3, last)), row("b", "1b", "Step-up", did(2, last))]), now), null, "a superset with one exercise short of its sets: not in full");
  assert.strictEqual(autoFinishAt(legs(W, [row("a", "1a", "Walking Lunge", did(3, earlier)), row("b", "1b", "Step-up", did(3, last))]), now), Date.parse(last), "the whole superset logged: finished");
  assert.strictEqual(autoFinishAt(legs(W, [row("r1", "1", "Back Squat", did(2, last, { done: true, earlyReason: "Discomfort" }))]), now), null, "an exercise finished early is not in full");
  assert.strictEqual(autoFinishAt(legs(W, [row("w", "W", "Bike", did(3, last)), row("r1", "1", "Back Squat")]), now), null, "a warm-up is not an exercise of the workout");
  assert.strictEqual(autoFinishAt(legs(W, [row("r1", "1", "Back Squat", did(3))]), now), null, "sets with no time (logged before v357): never");
  assert.strictEqual(autoFinishAt({ ...full, completedAt: last }, now), null, "finished already");
  assert.strictEqual(autoFinishAt({ ...full, skippedAt: last }, now), null, "skipped (or filed as missed after a week)");
  assert.strictEqual(autoFinishAt({ ...full, autoOff: ago(1) }, now), null, "its automatic finish taken back after the last set: not again");
  assert.strictEqual(autoFinishAt({ ...full, autoOff: on(-2, 17, 30) }, now), Date.parse(last), "a set logged after that Undo brings the rule back");
  assert.strictEqual(fullCard(legs(W, [row("r1", "1", "Back Squat", { setsDone: 3, done: true, sets: 3 })])), true, "a full card: every planned set");
});

test("v357, his app after a sync: her workout of two days ago is finished, dated at that set, by \"auto\", and saved to the server; one with 2 of 3 sets stays open", async () => {
  const sb = makeSupabase(); stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts" });
  const last = on(-2);
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" });
  sb.seed("ft_trainings", W, legs(W, [row("r1", "1", "Back Squat", did(3, last)), row("r2", "2", "Leg Curl")], { date: day(-2) }), { client_id: C });
  sb.seed("ft_trainings", W2, legs(W2, [row("r1", "1", "Back Squat", did(2, last))]), { client_id: C });
  await fns.syncDownNow(); await settle();
  const t = maps.trainings.get(W);
  assert.deepStrictEqual([t.completedAt, t.completedBy], [last, "auto"], "finished, dated at her last set");
  assert.ok(Math.abs(Date.parse(t.autoAt) - Date.now()) < 60e3, "autoAt: when the app finished it");
  const server = sb.tables.ft_trainings.get(W).data;
  assert.deepStrictEqual([server.completedAt, server.completedBy, Date.parse(server.autoAt) > Date.now() - 60e3], [last, "auto", true], "and saved");
  assert.strictEqual(maps.trainings.get(W2).completedAt, null, "2 of 3 sets: open, Missed as before");
  assert.strictEqual(sb.tables.ft_trainings.get(W2).data.completedAt, null);
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates" }); maps.trainings.set("tp", { ...legs("tp", [row("r1", "1", "Back Squat", did(3, last))]), clientId: TEMPLATES_ID });
  fns.autoFinishPass(); assert.strictEqual(maps.trainings.get("tp").completedAt, null, "a template never");
  maps.trainings.set("gone", legs("gone", [row("r1", "1", "Back Squat", did(3, last))], { clientId: "no-such-client" }));
  fns.autoFinishPass(); assert.strictEqual(maps.trainings.get("gone").completedAt, null, "a workout whose client is gone never");
  stop(); app.reset();
});

test("v357, her app: the same rule; her phone sends it through her finish rule with p_auto, dated at her last set, in her phone's zone; a rule without p_auto (client-finish.sql not run yet) gets a plain finish of hers", async () => {
  const sb = makeSupabase(); stop(); app.reset(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, tab: "workouts", view: { name: "client", id: C } });
  maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  const last = on(-2), sent = [];
  sb.rpcs.client_finish_training = async (a) => { sent.push(a); return null; };
  maps.trainings.set(W, legs(W, [row("r1", "1", "Back Squat", did(3, last)), row("r2", "2", "Leg Curl")], { date: day(-2) }));
  maps.clients.set("someone-else", { id: "someone-else", name: "Sam Example", unit: "lb" });   // (a second record on her phone: only an account switch leaves one)
  maps.trainings.set(W2, { ...legs(W2, [row("r1", "1", "Back Squat", did(3, last))]), clientId: "someone-else" });
  fns.autoFinishPass();
  const t = maps.trainings.get(W);
  assert.deepStrictEqual([t.completedAt, t.completedBy, maps.pendingFinish.has(W)], [last, "auto", true], "finished here and queued for the server");
  assert.deepStrictEqual(t.completedZone, { zone: hereZone(), at: last }, "the phone's own zone, stamped with this finish's time");
  assert.strictEqual(maps.trainings.get(W2).completedAt, null, "only her own workouts");
  fns.flushOne("trainings", W); await settle();
  const a = sent[sent.length - 1];
  assert.deepStrictEqual(a && [a.p_training, a.p_finished, a.p_at, a.p_zone, a.p_auto], [W, true, last, hereZone(), true], "her rule, with p_auto");
  // the rule from before v357: PostgREST knows no p_auto
  stop(); app.reset(); localStorage.clear();
  const sb2 = makeSupabase(), calls = [];
  app.set({ sb: sb2, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, tab: "workouts", view: { name: "client", id: C }, autoMissing: false });
  maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  sb2.rpcs.client_finish_training = async (args) => { calls.push(args); if ("p_auto" in args) { const e = new Error("Could not find the function"); e.code = "PGRST202"; throw e; } return null; };
  maps.trainings.set(W, legs(W, [row("r1", "1", "Back Squat", did(3, last))]));
  fns.autoFinishPass(); fns.flushOne("trainings", W); await settle();
  assert.deepStrictEqual(calls.map((c) => "p_auto" in c), [true, false], "asked with p_auto, then without it");
  assert.deepStrictEqual([calls[1].p_at, app.get().autoMissing, maps.pendingFinish.has(W)], [last, true, false], "a plain finish of hers at her last set landed; no later finish asks for p_auto until a reload");
  stop(); app.reset();
});

function open(clientMode, extra = {}, rows = []) {                // (the Node page draws no exercise cards: the finish line and its Undo need none)
  app.reset(); app.set({ signedIn: true, clientMode, myClientId: clientMode ? C : null, tab: "workouts" });
  maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  maps.trainings.set(W, legs(W, rows, extra));
  app.set({ view: { name: "training", id: W } }); fns.render();
  return maps.trainings.get(W);
}

test("v357: the app's own finish reads \"Finished automatically\" in his Coach view only; his Client view and her app read a normal finish", () => {
  const auto = { completedAt: ago(25), completedBy: "auto", autoAt: ago(1) };
  open(false, auto); assert.ok($("finishedText").textContent.startsWith("✓ Finished Automatically · "), "his Coach view: " + $("finishedText").textContent);
  fns.setPreview(true); app.set({ renderedTraining: null }); fns.render(); assert.ok($("finishedText").textContent.startsWith("✓ Finished · "), "his Client view: " + $("finishedText").textContent);
  fns.setPreview(false);
  open(true, auto); assert.ok($("finishedText").textContent.startsWith("✓ Finished · "), "her app: " + $("finishedText").textContent);
  open(false, { completedAt: ago(25), completedBy: "client" }); assert.ok($("finishedText").textContent.startsWith("✓ Finished · "), "her own finish, in his view: as before");
});

test("v357: her Undo on the app's own finish stays 24 hours from the moment the app finished it (the finish itself is dated at her last set); his Coach view keeps Undo always (v395: Resume workout, in her app on a workout finished early: undo-window.test.js draws that page)", () => {
  const left = () => fns.undoLeft(maps.trainings.get(W));
  open(true, { completedAt: ago(25), completedBy: "auto", autoAt: ago(1) }); assert.ok(left() > 22.9 * H, "finished by the app an hour ago, her last set 25 hours ago: about 23 hours left");
  open(true, { completedAt: ago(49), completedBy: "auto", autoAt: ago(24.1) }); assert.strictEqual(left(), 0, "24 hours after the app finished it: gone");
  open(true, { completedAt: ago(25), completedBy: "client" }); assert.strictEqual(left(), 0, "her own finish 25 hours ago: gone, as before");
  open(false, { completedAt: ago(49), completedBy: "auto", autoAt: ago(24.1) }); assert.strictEqual(!$("unfinishBtn").hidden, true, "his Coach view: always");
});

test("v357: Undo of a finish (the app's own, or hers: the check round, F2) leaves it open with autoOff, and the app does not finish it again; a set logged after that brings the rule back", () => {
  const t = open(false, { completedAt: ago(25), completedBy: "auto", autoAt: ago(1) });
  fns.setFinished(false);
  assert.deepStrictEqual([t.completedAt, t.completedBy, t.autoAt, Math.abs(Date.parse(t.autoOff) - Date.now()) < 60e3], [null, undefined, undefined, true], "open again, autoOff now, autoAt gone");
  assert.ok(maps.trainerState.get(W) && maps.trainerState.get(W).has("autoOff"), "his change, marked for the merge");
  stop(); maps.dirty.clear();                                          // (as if his save had landed: a copy with changes still to send waits anyway, F4)
  t.rows = [row("r1", "1", "Back Squat", did(3, ago(25)))]; maps.hadLeft.clear();   // her Back squat, all 3 sets, 25 hours ago (before the Undo). (v397: as if it had never asked for more, or the app would leave it alone for ten minutes: check round 5, G-25)
  fns.autoFinishPass(); assert.strictEqual(t.completedAt, null, "not finished again");
  t.autoOff = ago(48); t.rows[0].loggedAt = ago(25);                  // the Undo two days ago, a set logged since, 25 hours ago
  fns.autoFinishPass(); assert.deepStrictEqual([t.completedAt, t.completedBy], [t.rows[0].loggedAt, "auto"], "finished again, at that set");
  const own = open(false, { completedAt: ago(25), completedBy: "client" }); fns.setFinished(false); stop(); maps.dirty.clear();
  assert.ok(Math.abs(Date.parse(own.autoOff) - Date.now()) < 60e3, "his Undo of her own finish leaves autoOff too");
  own.rows = [row("r1", "1", "Back Squat", did(3, ago(25)))]; fns.autoFinishPass();
  assert.strictEqual(own.completedAt, null, "so it sticks: the app does not finish it again (it did, within a minute)");
  stop(); app.reset();
});

test("v357: his save keeps when her last set was logged (her rule writes loggedAt; his copy, read before it, never puts the older one back), and on an exercise both logged, the later time", async () => {
  const sb = makeSupabase(); stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" });
  sb.seed("ft_trainings", W, legs(W, [row("r1", "1", "Back Squat", did(1, ago(3))), row("r2", "2", "Leg Curl", did(1, ago(3)))], { date: day(0) }), { client_id: C });
  await fns.syncDownNow(); await settle();
  const hers = legs(W, [row("r1", "1", "Back Squat", did(2, ago(1))), row("r2", "2", "Leg Curl", did(2, ago(1)))], { date: day(0) });
  await sb.from("ft_trainings").update({ data: hers }).eq("id", W);    // her phone: a second set on each, her rule's time on each
  const t = maps.trainings.get(W); t.title = "Legs A"; t.rows[1].weights = ["105"]; t.rows[1].loggedAt = ago(2);   // his Mac, not synced since: a rename, and his own weight on Leg curl's first set
  if (!maps.trainerTouched.has(W)) maps.trainerTouched.set(W, new Set()); maps.trainerTouched.get(W).add("r2");
  fns.scheduleSave("trainings", W); await settle();
  const server = sb.tables.ft_trainings.get(W).data;
  assert.strictEqual(server.title, "Legs A", "his rename landed");
  assert.deepStrictEqual([server.rows[0].setsDone, server.rows[0].loggedAt], [2, hers.rows[0].loggedAt], "Back squat, which he did not touch: her sets and her time");
  assert.strictEqual(server.rows[1].loggedAt, hers.rows[1].loggedAt, "Leg curl, which both logged: the later time (hers)");
  stop(); app.reset();
});

test("v357: the app's own finish and its Undo are workout state: his save takes her Undo's autoOff and never writes the finish back; restore keeps both as here", async () => {
  const sb = makeSupabase(); stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  const fin = legs(W, [row("r1", "1", "Back Squat", did(3, ago(30)))], { completedAt: ago(30), completedBy: "auto", autoAt: ago(5) });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, fin, { client_id: C });
  await fns.syncDownNow(); await settle();
  const undone = { ...fin, autoOff: ago(1) }; delete undone.completedAt; delete undone.completedBy; delete undone.autoAt;
  await sb.from("ft_trainings").update({ data: undone }).eq("id", W);  // her Undo, through her rule
  const t = maps.trainings.get(W); t.title = "Legs B"; fns.scheduleSave("trainings", W); await settle();   // his rename, from a copy read before it
  const server = sb.tables.ft_trainings.get(W).data;
  assert.deepStrictEqual([server.title, server.completedAt ?? null, server.autoAt ?? null, server.autoOff], ["Legs B", null, null, undone.autoOff], "her Undo stands");
  fns.autoFinishPass(); assert.strictEqual(maps.trainings.get(W).completedAt ?? null, null, "and the app does not finish it again");
  const src = read("app/main.js"), sync = read("app/sync.js");
  assert.ok(/WORKOUT_STATE = \[[^\]]*"autoAt", "autoOff", "lateCancel", "resumedAt", "wasDoneAt", "wasBy", "wasZone", "wasAutoAt", "dayPicked", "dayMovedAt", "dayMovedBy", "dayFrom", "movedAt", "movedBy", "movedFrom"\]/.test(src), "restore keeps the app's own finish and its Undo as here (v395: and Resume's marks, a finish day picked by hand; phone alerts, step 2: and a move of the client's still news)");
  assert.ok(/"lateCancel", "autoAt", "autoOff", "awayOff", "resumedAt", "wasDoneAt", "wasBy", "wasZone", "wasAutoAt", "dayPicked", "dayMovedAt", "dayMovedBy", "dayFrom", "movedAt", "movedBy", "movedFrom"\];   \/\/ the fields with their own merge rules/.test(sync) && /"inPerson", "lateCancel", "autoAt", "autoOff", "awayOff", "resumedAt", "wasDoneAt", "wasBy", "wasZone", "wasAutoAt", "dayPicked", "dayMovedAt", "dayMovedBy", "dayFrom", \.\.\.marks\]\) \{ if \(mine\.has\(f\) && !\(anew && marks\.includes\(f\)\)\) continue;/.test(sync), "his save merges them as workout state (v361: and a time away's awayOff beside them; v395: Resume's marks, a finish day picked by hand; phone alerts, step 2: a move of the client's)");
  stop(); app.reset();
});

test("v357, the server's rules (client-log-set.sql, client-finish.sql; run on a real Postgres in checks-v316/tools/pg by pg-autofinish): a new set stamps loggedAt; her finish takes p_auto and her Undo leaves autoOff", () => {
  const log = read("supabase/client-log-set.sql"), fin = read("supabase/client-finish.sql");
  assert.ok(/if p_sets_done > coalesce\(case when jsonb_typeof\(r -> 'setsDone'\) = 'number' then \(r ->> 'setsDone'\)::int end, 0\) then r := jsonb_set\(r, '\{loggedAt\}', to_jsonb\(now\(\) - make_interval\(secs => least\(greatest\(coalesce\(p_age, 0\), 0\), 7776000\)\)\)\); end if;\s*--[^\n]*\n\s*r := jsonb_set\(r, '\{setsDone\}'/.test(log), "a set completed stamps the time, before the count is written (an edit, a set marked not done, a late older request: not)");
  assert.ok(/if not v_stale then[\s\S]*loggedAt[\s\S]*end if;\s*\n\s*end if;/.test(log), "inside the stale check");
  assert.strictEqual((fin.match(/create or replace function client_finish_training\(/g) || []).length, 1);
  assert.ok(fin.includes("client_finish_training(p_training uuid, p_finished boolean, p_at timestamptz default null, p_zone text default null, p_auto boolean default null, p_age int default null, p_resume boolean default null)"), "p_auto and p_age, with defaults (an older app's call still resolves); v395: p_resume too");
  assert.ok(log.includes("client_log_set(p_training uuid, p_row text, p_weights jsonb, p_reps jsonb, p_sets_done int, p_done boolean, p_unit text default null, p_seq int default null, p_age int default null, p_edit_age int default null)") && log.includes("grant execute on function client_log_set(uuid, text, jsonb, jsonb, int, boolean, text, int, int, int) to authenticated;"), "the set's age (round 3), with a default; the eight-argument shape dropped first");
  assert.ok(fin.includes("drop function if exists client_finish_training(uuid, boolean, timestamptz, text);"), "the shape without p_auto is dropped (one function only)");
  assert.ok(fin.includes("case when v_auto then '\"auto\"'::jsonb else '\"client\"'::jsonb end") && fin.includes("jsonb_build_object('autoAt', now())"), "completedBy auto, autoAt now");
  assert.ok(fin.includes("case when data ->> 'completedAt' is not null or p_age is not null then jsonb_build_object('autoOff', case when p_age is not null then now() - make_interval(secs => least(greatest(p_age, 0), 7776000)) else v_at end)"), "her Undo of a finish (the app's own or hers) leaves autoOff, at the time her phone sends (never later than now)");
  assert.ok(fin.includes("and not (v_auto and (data ->> 'completedAt' is not null or data ->> 'skippedAt' is not null));"), "never on a workout finished or skipped meanwhile");
  assert.ok(fin.includes("grant execute on function client_finish_training(uuid, boolean, timestamptz, text, boolean, int, boolean) to authenticated;") && fin.includes("drop function if exists client_finish_training(uuid, boolean, timestamptz, text, boolean, int);") && fin.includes("drop function if exists client_finish_training(uuid, boolean, timestamptz, text, boolean);"));
});

test("v357 (the check rounds, F3 and round 3): her Undo sends how long ago she tapped it (p_age, by her phone's clock; no p_at), so sets logged before it stay before it and sets after it after it, with no signal too", async () => {
  const sb = makeSupabase(); stop(); app.reset(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, tab: "workouts" });
  maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  const sent = []; sb.rpcs.client_finish_training = async (a) => { sent.push(a); return null; };
  maps.trainings.set(W, legs(W, [], { completedAt: ago(25), completedBy: "auto", autoAt: ago(1) }));
  app.set({ view: { name: "training", id: W } }); fns.render();
  fns.setFinished(false); const t = maps.trainings.get(W);
  assert.ok(t.autoOff, "autoOff here"); t.autoOff = ago(2);               // (tapped two hours ago, with no signal)
  fns.flushOne("trainings", W); await settle();
  const a = sent[sent.length - 1];
  assert.deepStrictEqual(a && [a.p_finished, a.p_at, Math.abs(a.p_age - 7200) < 30], [false, null, true], "her Undo, sent with its age: " + JSON.stringify(a));
  stop(); app.reset();
});

test("v357 (the check round, F4): a workout with changes still to send, or held back, waits for the server's copy before the app finishes it", () => {
  stop(); app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts", view: { name: "clients" } });
  maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  const t = legs(W, [row("r1", "1", "Back Squat", did(3, ago(25)))]); maps.trainings.set(W, t);
  maps.dirty.set("trainings/" + W, 1); fns.autoFinishPass(); assert.strictEqual(t.completedAt, null, "changes still to send: waits");
  maps.dirty.delete("trainings/" + W);
  if (typeof maps.heldBack.add === "function") maps.heldBack.add(W); else maps.heldBack.set(W, 1);
  fns.autoFinishPass(); assert.strictEqual(t.completedAt, null, "held back: waits");
  maps.heldBack.delete(W); fns.autoFinishPass(); assert.strictEqual(t.completedBy, "auto", "then it finishes");
  stop(); app.reset();
});

test("v357 (the check round, F4; v418): the workout on screen waits while a box on its cards is typed in, words are picked in a name or a question is up; a name only tapped, which nobody can type in there, holds nothing, and another workout never waits; nor is it finished under a finger that is down on it (a set logged by that press went into a finished workout)", () => {
  const rows = $("rows"), wasIn = rows.contains, wasEl = document.activeElement, wasHand = ui.handOn, box = (o) => ({ tagName: "TEXTAREA", readOnly: true, selectionStart: 2, selectionEnd: 2, blur() {}, ...o }), last = on(-2);
  try {
    for (const [what, el, asking, done] of [["nothing in hand", null, false, true], ["a name tapped", box(), false, true], ["words picked in it", box({ selectionStart: 0 }), false, false], ["a box typed in", box({ tagName: "INPUT", readOnly: false }), false, false], ["a question up", null, true, false], ["a finger down", null, false, false]]) {
      stop(); app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts", view: { name: "training", id: W } }); maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
      for (const id of [W, W2]) maps.trainings.set(id, legs(id, [row("r1", "1", "Back Squat", did(3, last)), row("r2", "2", "Leg Curl")], { date: day(-2) }));
      rows.contains = (x) => !!x && x === el; document.activeElement = el; app.set({ asking }); ui.handOn = () => what === "a finger down"; fns.autoFinishPass();
      assert.deepStrictEqual([W, W2].map((id) => !!maps.trainings.get(id).completedAt), [done, true], what);
    }
  } finally { rows.contains = wasIn; document.activeElement = wasEl; ui.handOn = wasHand; stop(); app.reset(); }
});
test("v357 (the check round, F5): a restore keeps an Undo made here since the backup (the backup's open copy had none, and the next sync finished it again)", () => {
  stop(); app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts" }); maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  const off = ago(2), newer = ago(1), rows = () => [row("r1", "1", "Back Squat", did(3, ago(30)))];
  const here = legs(W, rows(), { autoOff: off });
  const file = legs(W, rows()); fns.keepClientLogs(file, here, null); assert.strictEqual(file.autoOff, off, "the backup's copy takes the Undo made here");
  const file2 = legs(W, rows(), { autoOff: newer }); fns.keepClientLogs(file2, here, null); assert.strictEqual(file2.autoOff, newer, "a later one in the file stays");
  const file3 = legs(W, rows()); fns.keepClientLogs(file3, legs(W, rows()), null); assert.strictEqual("autoOff" in file3, false, "none here: none");
  const file4 = legs(W, rows()); fns.keepClientLogs(file4, legs(W, rows(), { autoOff: off, completedAt: ago(1), completedBy: "client" }), null);
  assert.strictEqual("autoOff" in file4, false, "(check round 2) finished here since its Undo: the old mark does not come with the file's open copy, so the app can still finish it");
  const file5 = legs(W, rows()); fns.keepClientLogs(file5, legs(W, rows(), { autoOff: off, skippedAt: ago(1), skipReason: "Injury" }), null);
  assert.strictEqual(file5.autoOff, off, "(check round 3) skipped here since its Undo: the mark comes along, so the file's open copy is not finished again");
  app.reset();
});

test("v357 (the check round): a copied exercise (Copy workout, a template used, Save as template) carries no set time", () => {
  const x = freshRow(row("r1", "1", "Back Squat", did(3, ago(25))));
  assert.deepStrictEqual(["loggedAt" in x, x.setsDone, x.done], [false, 0, false]);
});

test("v357 (check round 3): her phone sends each set's age (seconds since she completed it, by its own clock), so a set logged with no signal is dated when she did it, not when it uploads; a rule without p_age (client-log-set.sql not run yet) gets the set as before", async () => {
  const sb = makeSupabase(); stop(); app.reset(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, tab: "workouts", logAgeMissing: false });
  maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" });
  const calls = []; sb.rpcs.client_log_set = async (a) => { calls.push(a); return a.p_seq ?? null; };
  const t = legs(W, [row("r1", "1", "Back Squat", did(2, ago(2)))]); maps.trainings.set(W, t);
  maps.pendingWeightRows.set(W, new Set(["r1"])); fns.scheduleSave("trainings", W); fns.flushOne("trainings", W); await settle();
  const a = calls[calls.length - 1];
  assert.ok(a && Math.abs(a.p_age - 7200) < 30, "sent with its age: " + JSON.stringify(a));
  calls.length = 0;
  sb.rpcs.client_log_set = async (x) => { calls.push(x); if ("p_age" in x) { const e = new Error("Could not find the function"); e.code = "PGRST202"; throw e; } return x.p_seq ?? null; };
  t.rows[0].setsDone = 3; t.rows[0].done = true; t.rows[0].loggedAt = ago(1);
  maps.pendingWeightRows.set(W, new Set(["r1"])); fns.scheduleSave("trainings", W); fns.flushOne("trainings", W); await settle();
  assert.deepStrictEqual(calls.map((c) => "p_age" in c), [true, false], "asked with p_age, then without it");
  assert.deepStrictEqual([app.get().logAgeMissing, maps.pendingWeightRows.has(W) && maps.pendingWeightRows.get(W).size], [true, 0], "the set landed; no later set asks for p_age until a reload");
  stop(); app.reset();
});
