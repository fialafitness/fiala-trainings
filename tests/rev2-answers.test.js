// check round 2 on v338 (rev2/all): his answers are never copied to another workout (ALL-1), a Restore keeps them as here (ALL-2). Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-5555-4a3c-9e5b-2d4f6a8c0e1b", C2 = "7b2e4d6f-7777-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-6666-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const now = (k = 0) => new Date(Date.now() + k * 1000).toISOString();
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_clients", C2, { id: C2, name: "Blake Other", unit: "lb", email: "blake@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat", { posts: [{ id: "avpost00001", at: now(-600), by: "client", text: "Knee pain?" }], answers: [{ id: "ansold00001", text: "Avery, go light on the knee.", at: now(-300) }] }), ex("lp", "2", "Leg press")] }, { client_id: C });
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const asClient = async (sb, cid, email) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); sb.rpcs.client_my_data = async () => ({ clients: [{ id: cid, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(cid).data)) }], trainings: [...sb.tables.ft_trainings.values()].filter((t) => t.data.clientId === cid).map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) }); app.set({ sb, signedIn: true, clientMode: true, myClientId: cid, backend: fns.clientBackend, sessionEmail: email, view: { name: "client", id: cid }, tab: "notes", offline: false, postMissing: false, videoMissing: false }); await fns.syncDownNow(); await settle(); };
const tryDo = (f) => { try { f(); } catch (_) {} };   // (the headless page lacks a piece the workout's redraw reads: the record is made before it)

test("ALL-1: Copy workout to another client and Save as template never take his answers along (Blake never sees Michal's answer to Avery)", async () => {
  const sb = server(); await asCoach(sb);
  tryDo(() => fns.addTraining(C2, maps.trainings.get(W), day(1))); await settle();
  const copy = [...maps.trainings.values()].find((t) => t.clientId === C2);
  assert.ok(copy, "copied"); assert.deepStrictEqual(copy.rows.map((r) => fns.answersOf(r).length), [0, 0], "no answers on the copy");
  const before = new Set(maps.trainings.keys()); tryDo(() => fns.saveAsTemplate(maps.trainings.get(W))); await settle();
  const tpl = [...maps.trainings.values()].find((t) => !before.has(t.id)); assert.ok(tpl, "template made"); assert.deepStrictEqual(tpl.rows.map((r) => fns.answersOf(r).length), [0, 0], "no answers on the template");
  await asClient(sb, C2, "blake@x.com");
  assert.deepStrictEqual(fns.herUnread(maps.clients.get(C2)), [], "nothing of Avery's in Blake's Unread");
  quiet(); app.reset(); localStorage.clear();
});

test("ALL-2: a Restore keeps his answers as they are now: one he deleted since the backup stays deleted, one written since stays", async () => {
  const sb = server(); await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));
  const lr = maps.trainings.get(W).rows.find((x) => x.id === "sq"); lr.answers = [{ id: "ansnew00001", text: "Written since the backup.", at: now() }]; fns.scheduleSave("trainings", W); await settle();
  const plan = fns.planRestore(file); fns.applyRestore(plan); await settle();
  assert.deepStrictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows[0]).map((a) => a.text), ["Written since the backup."]);
  quiet(); app.reset(); localStorage.clear();
});

