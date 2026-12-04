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

test("A1: her post sent after his last read, then his Delete (keepCheck finds no news): is her new post kept?", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  s.data.rows[0].posts.push({ id: "avpost00002", at: "2026-12-03T18:00:00.000Z", by: "client", text: "Is my knee caving in here?", video: { secs: 9, w: 406, h: 720, type: "mp4" } }); bump(s);
  const news = await fns.keepCheck(W); console.log("    keepCheck says:", JSON.stringify(news));
  fns.deleteRec("trainings", W, "asked"); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.id + " = " + k.text);
  console.log("    server workout still there:", sb.tables.ft_trainings.has(W), " kept on server:", JSON.stringify(kept));
  assert.ok(!sb.tables.ft_trainings.has(W), "deleted");
  assert.ok(kept.some((x) => /avpost00002/.test(x)), "her new post's words are kept (Notes stay forever)");
  quiet(); app.reset(); localStorage.clear();
});

test("A2: her card note typed after his last read, then his Delete: is her note kept?", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  s.data.rows[0].clientNote = "Lower back tight on set 3."; s.data.rows[0].clientNoteBy = "client"; s.data.rows[0].clientNoteAt = "2026-12-03T18:00:00.000Z"; bump(s);
  fns.deleteRec("trainings", W, "asked"); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.id + " = " + k.text);
  console.log("    server workout still there:", sb.tables.ft_trainings.has(W), " kept on server:", JSON.stringify(kept));
  assert.ok(kept.some((x) => /Lower back/.test(x)), "her new card note is kept");
  quiet(); app.reset(); localStorage.clear();
});

test("A3: offline Delete queued, she posts meanwhile, the queue sends later: her post kept?", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  sb.setFail({ table: "ft_trainings", times: 1000, message: "Failed to fetch" });
  fns.deleteRec("trainings", W, "asked"); await settle(); await tick(50);
  s.data.rows[0].posts.push({ id: "avpost00003", at: "2026-12-03T18:30:00.000Z", by: "client", text: "Should my heels lift?" }); bump(s);
  sb.setFail(null); quiet(); fns.flushOne("trainings", W); await settle(); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.id + " = " + k.text);
  console.log("    server workout still there:", sb.tables.ft_trainings.has(W), " kept on server:", JSON.stringify(kept));
  assert.ok(kept.some((x) => /avpost00003/.test(x)), "her post sent while his Delete waited is kept");
  quiet(); app.reset(); localStorage.clear();
});

test("A4: he deleted her card note, then the workout (her post arrived meanwhile): the note he deleted is not brought back as kept", async () => {
  const sb = server(); const s0 = sb.tables.ft_trainings.get(W); s0.data.rows[0].clientNote = "Delete me"; s0.data.rows[0].clientNoteBy = "client"; await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  const lr = maps.trainings.get(W).rows[0]; delete lr.clientNote; delete lr.clientNoteBy; if (!maps.trainerNoted.has(W)) maps.trainerNoted.set(W, new Set()); maps.trainerNoted.get(W).add("sq"); fns.scheduleSave("trainings", W, 5000);
  s.data.rows[0].posts.push({ id: "avpost00004", at: "2026-12-03T18:00:00.000Z", by: "client", text: "New question" }); bump(s);
  fns.deleteRec("trainings", W, "asked"); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.id + " = " + k.text);
  console.log("    kept on server:", JSON.stringify(kept));
  assert.ok(!kept.some((x) => /Delete me/.test(x)), "his deleted note stays deleted");
  assert.ok(kept.some((x) => /New question/.test(x)), "her new post kept");
  quiet(); app.reset(); localStorage.clear();
});
