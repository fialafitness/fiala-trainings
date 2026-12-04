// coachdata probe A: his Delete of a workout lands after her note/post reached the server, not yet synced to his device: are her words kept?
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { keptOf } from "../app/notes.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-3333-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-4444-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T19:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", email: "ava@x.com" });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(-3), createdAt: "2026-12-01T16:00:00.000Z", completedAt: "2026-12-01T18:00:00.000Z", completedBy: "client", skippedAt: null, rows: [ex("sq", "1", "Back squat", { setsDone: 3, done: true, weights: ["100", "100", "100"], repsDone: ["8", "8", "8"], posts: [{ id: "avpost00001", at: "2026-12-02T17:40:00.000Z", by: "client", text: "Old one" }] })] });
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const K = (id, text, wid = "w9") => ({ id, at: "2026-10-09T17:05:00.000Z", text, by: "client", exercise: "Back squat", workout: { id: wid, title: "Lower body", date: "2026-10-09" } });

test("R1: a backup holding a kept note he deleted since: Restore never brings it back, and says the notes stay as here", async () => {
  const sb = server(); sb.tables.ft_clients.get(C).data.notes = { log: [], kept: [K("post/w9/sq/avpost00007", "Her words A"), K("post/w9/sq/avpost00008", "Her words B")] };
  await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData ? fns.backupData() : null));
  const c = maps.clients.get(C); c.notes = { log: [], kept: [K("post/w9/sq/avpost00008", "Her words B")] }; maps.deletedNotes.set("post/w9/sq/avpost00007", C); fns.scheduleSave("clients", C); await settle();
  console.log("    server kept after his delete:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  const plan = fns.planRestore(file); console.log("    sheet:", plan.text);
  fns.applyRestore(plan); await settle();
  console.log("    server kept after Restore:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  assert.deepStrictEqual(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text), ["Her words B"], "a kept note he deleted since the backup never comes back (\u201cIt can\u2019t be brought back.\u201d)");
  assert.ok(plan.held && !plan.cs.length, "nothing else to restore: the sheet says what stays (notes from deleted workouts among them)");
  quiet(); app.reset(); localStorage.clear();
});
test("R2: kept notes made after the backup (a workout made and deleted since): Restore of that file keeps them", async () => {
  const sb = server(); await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));
  delete file.trainings[W];   // the workout was made after the backup
  fns.deleteRec("trainings", W, "asked"); await settle();
  console.log("    kept on server after his Delete:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  const plan = fns.planRestore(file); console.log("    sheet:", plan.text);
  fns.applyRestore(plan); await settle();
  console.log("    kept on server after Restore:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  assert.deepStrictEqual(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text), ["Old one"], "a note kept since the backup (its workout is not in the file) is never dropped");
  quiet(); app.reset(); localStorage.clear();
});
