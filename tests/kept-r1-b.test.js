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

test("B1: his offline Delete refused (her sets since), she deletes her note, he deletes the workout again: does her deleted note come back as kept?", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  sb.setFail({ table: "ft_trainings", times: 1000, message: "Failed to fetch" });
  fns.deleteRec("trainings", W, "asked"); await settle(); await tick(50);
  console.log("    after the offline tap, kept here:", JSON.stringify(keptOf(maps.clients.get(C).notes).map((k) => k.text)));
  s.data.rows.push(ex("lp", "2", "Leg press", { setsDone: 1, weights: ["200"], repsDone: ["10"] })); bump(s);   // her work since: the Delete will be refused
  sb.setFail(null); quiet(); await fns.flushOne("trainings", W); await settle();
  console.log("    refused, workout back here:", maps.trainings.has(W), " on server:", sb.tables.ft_trainings.has(W));
  // her own Delete of her note on her phone (client_row_post_del): gone from the row, its id in postsGone ("It's deleted for you and your coach.")
  s.data.rows[0].posts = []; s.data.rows[0].postsGone = ["avpost00001"]; bump(s);
  await fns.syncDownNow(); await settle();
  console.log("    after his sync: posts on his copy:", JSON.stringify(maps.trainings.get(W).rows[0].posts || []), " kept in his c.notes:", JSON.stringify(keptOf(maps.clients.get(C).notes).map((k) => k.text)), " kept on server:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  fns.deleteRec("trainings", W, "asked"); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.id + " = " + k.text);
  console.log("    after his second Delete, kept on server:", JSON.stringify(kept));
  assert.ok(!kept.some((x) => /Old one/.test(x)), "the note she deleted ('deleted for you and your coach') is not shown to him as kept");
  quiet(); app.reset(); localStorage.clear();
});

test("B2: as B1, but HE deletes her card note in the card's own note box (not Select) while the workout is back, then deletes the workout again", async () => {
  const sb = server(); sb.tables.ft_trainings.get(W).data.rows[0].clientNote = "Knees hurt on the way down."; sb.tables.ft_trainings.get(W).data.rows[0].clientNoteBy = "client"; await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  sb.setFail({ table: "ft_trainings", times: 1000, message: "Failed to fetch" });
  fns.deleteRec("trainings", W, "asked"); await settle(); await tick(50);
  s.data.rows.push(ex("lp", "2", "Leg press", { setsDone: 1, weights: ["200"], repsDone: ["10"] })); bump(s);
  sb.setFail(null); quiet(); await fns.flushOne("trainings", W); await settle();
  const lr = maps.trainings.get(W).rows.find((r) => r.id === "sq"); delete lr.clientNote; delete lr.clientNoteBy; delete lr.clientNoteAt; if (!maps.trainerNoted.has(W)) maps.trainerNoted.set(W, new Set()); maps.trainerNoted.get(W).add("sq");   // what writeNote("") does on his card
  fns.scheduleSave("trainings", W); await settle();
  console.log("    her note on the server's card:", JSON.stringify(s.data.rows[0].clientNote || null));
  fns.deleteRec("trainings", W, "asked"); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.id + " = " + k.text);
  console.log("    after his second Delete, kept on server:", JSON.stringify(kept));
  assert.ok(!kept.some((x) => /Knees hurt/.test(x)), "the card note he deleted does not come back as kept");
  quiet(); app.reset(); localStorage.clear();
});
