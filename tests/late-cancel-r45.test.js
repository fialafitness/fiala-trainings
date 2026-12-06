// v355 Late cancel, check round 45 (made-up client and workouts only). The server's client rules are played as supabase/client-finish.sql,
// client-skip.sql and client-missed.sql write them: none of them knows lateCancel, so a mark the app leaves on the server stays there. His rules:
// "If client skips, it's always free"; a restore keeps a Late cancel he took back taken back, as it keeps a skip taken back.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import * as M from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const PLAN = { id: "pk1", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-30), adjust: 0 };
const W = (id, d, extra = {}) => ({ id, clientId: "c1", title: "Legs", date: day(d), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: true, rows: [], ...extra });
const lateMark = (at) => (M.lateCancelled({ skippedAt: at, lateCancel: true }) ? true : at);   /* his Late cancel as this build's setLate writes it (late-cancel-probe.mjs plays the tap itself) */
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const rules = (sb) => {                                                /* the SQL rules, field for field */
  const d = (id) => sb.tables.ft_trainings.get(id).data, bump = (id) => { sb.tables.ft_trainings.get(id).updated_at = new Date().toISOString(); };
  sb.rpcs.client_finish_training = async (a) => { const x = d(a.p_training); if (a.p_finished) { delete x.skippedAt; delete x.skipReason; delete x.completedZone; x.completedAt = a.p_at || new Date().toISOString(); x.completedBy = "client"; x.missed = false; if (a.p_zone) x.completedZone = { zone: a.p_zone, at: x.completedAt }; } else { delete x.completedAt; delete x.completedBy; delete x.completedZone; } bump(a.p_training); return null; };
  sb.rpcs.client_skip_training = async (a) => { const x = d(a.p_training); if (a.p_skipped && x.completedAt) return null; if (a.p_skipped) { x.skippedAt = a.p_at || new Date().toISOString(); if (a.p_reason) x.skipReason = String(a.p_reason).slice(0, 40); else delete x.skipReason; } else { delete x.skippedAt; delete x.skipReason; } bump(a.p_training); return null; };
  sb.rpcs.client_miss_training = async (a) => { const x = d(a.p_training); if (a.p_missed) { if (!x.completedAt && !x.skippedAt && x.missed !== false) { x.skippedAt = new Date().toISOString(); x.missed = true; } } else x.missed = false; bump(a.p_training); return null; };
  sb.rpcs.client_move_training = async (a) => { d(a.p_training).date = a.p_date; bump(a.p_training); return null; };
};
const herPhone = (sb) => { app.reset(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, view: { name: "training", id: "T" } }); maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb", plan: { ...PLAN } }); };
const pull = (sb) => { const r = sb.tables.ft_trainings.get("T"); fns.mergeDown(maps.trainings, "trainings", [{ id: "T", data: JSON.parse(JSON.stringify(r.data)), updated_at: r.updated_at }], false, Date.now() + 1); };   /* a read begun after the last answer */
const server = (sb) => sb.tables.ft_trainings.get("T").data;

test("v355 round 45: her own skip stays free after his Late cancel went from her phone: her finish made before the phone heard of it (no signal at the gym), her Undo of that finish, then her skip (no client rule removes the mark)", async () => {
  const sb = makeSupabase(); rules(sb);
  sb.seed("ft_trainings", "T", W("T", 0, { skippedAt: day(0) + "T16:05:00.000Z", missed: false, lateCancel: lateMark(day(0) + "T16:05:00.000Z") }), { client_id: "c1" });   /* his Late cancel, on the server */
  herPhone(sb); maps.trainings.set("T", W("T", 0));                     /* her phone's copy from before it */
  fns.setFinished(true); await settle();
  assert.deepStrictEqual([!!server(sb).completedAt, "skippedAt" in server(sb), "lateCancel" in server(sb)], [true, false, true], "her finish stands; the mark stays on the server (no rule removes it)");
  assert.strictEqual(M.planProgress(PLAN, [server(sb)]).used, 1, "one session, as finished");
  pull(sb); fns.setFinished(false); await settle();                     /* her Undo, within the 24 hours */
  assert.strictEqual(M.planProgress(PLAN, [server(sb)]).used, 0, "taken back: nothing counted");
  pull(sb); fns.setSkipped(true, "Sick", "T"); await settle();          /* then she skips it herself */
  const s = server(sb); assert.strictEqual(M.planProgress(PLAN, [s]).used, 0, "her own skip is always free (his rule)");
  pull(sb); assert.deepStrictEqual([M.planProgress(PLAN, [...maps.trainings.values()]).used, M.lateCancelled(maps.trainings.get("T"))], [0, false], "her phone: free, and no Late cancel");
});

test("v355 round 45: her phone still on v354 (no Late cancel there): its 24-hour Undo takes his Late cancel back and leaves the mark on the server; her later skip of it is free", async () => {
  const sb = makeSupabase(); rules(sb);
  sb.seed("ft_trainings", "T", W("T", -1, { skippedAt: day(-1) + "T16:05:00.000Z", missed: false, lateCancel: lateMark(day(-1) + "T16:05:00.000Z") }), { client_id: "c1" });
  await sb.rpc("client_skip_training", { p_training: "T", p_skipped: false, p_reason: "", p_at: null }); await sb.rpc("client_miss_training", { p_training: "T", p_missed: false });   /* v354's Undo: the same two rules */
  assert.ok("lateCancel" in server(sb) && !server(sb).skippedAt, "the mark stays with no skip");
  herPhone(sb); pull(sb); fns.setSkipped(true, "", "T"); await settle();   /* she skips it herself (v355 now, or still v354) */
  assert.strictEqual(M.planProgress(PLAN, [server(sb)]).used, 0, "her own skip is always free (his rule)");
});

test("v355 round 45: a restore keeps a Late cancel he took back on a missed workout filed after a week taken back (only the mark came off, the skip stayed), as it keeps a skip taken back", async () => {
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const C = "3d6f1a2b-4c5d-4e6f-8a7b-9c0d1e2f3a4b", LEGS = "5e7a2b3c-6d4e-4f5a-9b8c-0d1e2f3a4b5c", UPPER = "6f8b3c4d-7e5f-4a6b-8c9d-1e2f3a4b5c6d";   /* made-up ids */
  const sb = makeSupabase(); app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" } });
  const X = day(-12) + "T09:00:00.000Z";
  const row = { id: "q1", label: "1", name: "Back squat", sets: 3, reps: "8", rest: "", tempo: "", weights: ["", "", ""], repsDone: ["", "", ""], setsDone: 0, done: false, note: "", unit: "lb" };
  sb.seed("ft_clients", C, { id: C, name: "Jane Testperson", unit: "lb", plan: { ...PLAN } });
  sb.seed("ft_trainings", LEGS, { id: LEGS, clientId: C, title: "Legs", date: day(-20), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: X, missed: true, lateCancel: lateMark(X), inPerson: true, rows: [row] }, { client_id: C });   /* filed, then his Late cancel */
  sb.seed("ft_trainings", UPPER, { id: UPPER, clientId: C, title: "Upper", date: day(-9), createdAt: "2026-10-01T10:00:00.000Z", completedAt: day(-9) + "T17:00:00.000Z", skippedAt: null, inPerson: true, rows: [{ ...row, id: "u1", name: "Bench press", weights: ["95", "95", "95"], repsDone: ["8", "8", "8"], setsDone: 3, done: true }] }, { client_id: C });
  await fns.syncDownNow(); await settle();
  const used = () => M.planProgress(PLAN, [...maps.trainings.values()].filter((t) => t.clientId === C)).used;
  assert.strictEqual(used(), 2, "Upper and the Late cancel");
  const backup = clone(fns.backupData());
  { const s = sb.tables.ft_trainings.get(LEGS); delete s.data.lateCancel; delete s.data.skipReason; s.updated_at = new Date().toISOString(); } await fns.syncDownNow(); await settle();   /* his Undo (undoLate on a filed one, here from his iPad): only the count comes off */
  assert.deepStrictEqual([used(), !!maps.trainings.get(LEGS).skippedAt, maps.trainings.get(LEGS).missed], [1, true, true], "taken back: 1 of 10, still Missed");
  { const p0 = fns.planRestore(clone(backup)); assert.deepStrictEqual([p0.ts.length, p0.held], [0, 1], "alone: nothing to restore, and the words say a rule kept something as here"); }
  fns.deleteRec("trainings", UPPER); await settle(); await fns.syncDownNow(); await settle();   /* Upper deleted by mistake: what the restore is for */
  const plan = fns.planRestore(clone(backup));
  assert.deepStrictEqual(plan.ts.map((t) => t.title), ["Upper"], "only Upper comes back; Legs stays as here");
  fns.applyRestore(plan); await settle();
  const s = sb.tables.ft_trainings.get(LEGS).data;
  assert.ok(!M.lateCancelled(s), "the Late cancel he took back stays taken back");
  assert.strictEqual(used(), 1, "Upper back (1 of 10); his taken-back Late cancel stays taken back, as a skip taken back does");
  app.reset(); localStorage.clear();
});

test("v355 round 45: a Late cancel of a day still to come takes its number by its day, after a session planned before it, so that session keeps its number once finished (her pill read Session 5, then her finish said Session 4 while the card read 5 of 10)", () => {
  const at = new Date().toISOString(), done = (n) => ({ completedAt: day(n) + "T18:00:00.000Z" });
  const list = [W("d1", -20, done(-20)), W("d2", -15, done(-15)), W("d3", -10, done(-10)), W("mon", 1), W("wed", 3, { skippedAt: at, missed: false, lateCancel: lateMark(at) })];
  const n = (l, id) => M.sessionNo(PLAN, l, l.find((t) => t.id === id)).n;
  assert.deepStrictEqual([n(list, "mon"), n(list, "wed"), M.planProgress(PLAN, list).used], [4, 5, 4], "Monday reads Session 4, Wednesday's Late cancel 5; 4 used");
  const after = list.map((t) => (t.id === "mon" ? { ...t, ...done(1) } : t));
  assert.deepStrictEqual([n(after, "mon"), n(after, "wed"), M.planProgress(PLAN, after).used], [4, 5, 5], "Monday finished: still Session 4; 5 used");
  const past = [...list.filter((t) => t.id !== "wed"), W("wed", -3, { skippedAt: at, missed: false, lateCancel: lateMark(at) })];
  assert.deepStrictEqual([n(past, "wed"), n(past, "mon")], [4, 5], "one of a day gone by: among the done ones by its day, as before");
});
