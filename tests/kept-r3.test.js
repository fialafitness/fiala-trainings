// Check round 3 on v337 (lens r3), built on kept-r2.test.js. Check round 2 on v337 (lens r2data): round 1's kept-notes fixes (CD-2: at his tap a workout's kept notes become exactly those on its cards)
// where they meet Restore. Made-up people only (Ava Example, the coach).
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { keptOf, noteEntries } from "../app/notes.js";
const noteText = (n) => noteEntries({ notes: n }).map((x) => x.text);
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-5555-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-6666-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T21:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", email: "ava@x.com" });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(-3), createdAt: "2026-12-01T16:00:00.000Z", completedAt: "2026-12-01T18:00:00.000Z", completedBy: "client", skippedAt: null, rows: [ex("sq", "1", "Back squat", { setsDone: 3, done: true, weights: ["100", "100", "100"], repsDone: ["8", "8", "8"], posts: [{ id: "avpost00001", at: "2026-12-02T17:40:00.000Z", by: "client", text: "Old one" }] })] });
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const keptSrv = (sb) => keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text);
const shown = () => { const c = maps.clients.get(C), t = maps.trainings.get(W); const onCards = t ? t.rows.flatMap((r) => [...(r.posts || []).map((p) => p.text), ...(r.clientNote ? [r.clientNote] : [])]) : []; return [...onCards, ...(fns.keptShownOf ? fns.keptShownOf(C) : keptOf(c && c.notes).filter((k) => !maps.trainings.has(k.workout.id)).map((k) => k.text))]; };   // what his Notes page shows (keptShown), beside the cards


test("R3-5 after a Restore of an older backup (her newer words kept, R2D-5), his second Delete goes offline and is refused (her sets since): her newer words stay kept", async () => {
  const sb = server(); await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));                       // Monday's backup: the workout with her first post only
  const s0 = sb.tables.ft_trainings.get(W); s0.data.rows[0].posts.push({ id: "avpost00002", at: "2026-12-03T18:00:00.000Z", by: "client", text: "Is my knee caving in here?" }); bump(s0);
  await fns.syncDownNow(); await settle();
  fns.deleteRec("trainings", W, "asked"); await settle();                         // Wednesday: he deletes it (both her notes kept)
  fns.applyRestore(fns.planRestore(file)); await settle(); await fns.syncDownNow(); await settle();   // he restores Monday's backup: the workout is back without her Tuesday post
  const afterRestore = { kept: keptSrv(sb), shown: shown() };
  sb.setFail({ table: "ft_trainings", times: 1000, message: "Failed to fetch" });
  fns.deleteRec("trainings", W, "asked"); await settle(); await tick(50);          // he deletes it again with no signal (or keepCheck gets no answer)
  const s = sb.tables.ft_trainings.get(W); s.data.rows.push(ex("lp", "2", "Leg press", { setsDone: 1, weights: ["200"], repsDone: ["10"] })); bump(s);   // meanwhile she logs a set on it: his Delete will be refused
  sb.setFail(null); quiet(); await fns.flushOne("trainings", W); await settle(); await fns.syncDownNow(); await settle();
  console.log("    after Restore: kept on server:", JSON.stringify(afterRestore.kept), "| shown:", JSON.stringify(afterRestore.shown));
  console.log("    his Delete refused: workout back:", maps.trainings.has(W), "| on its card:", JSON.stringify((maps.trainings.get(W) || { rows: [{}] }).rows[0].posts.map((p) => p.text)), "| kept on server:", JSON.stringify(keptSrv(sb)), "| shown to him anywhere:", JSON.stringify(shown()));
  assert.ok(shown().includes("Is my knee caving in here?"), "her Tuesday words are still in front of him (kept, the card lacks them)");
  quiet(); app.reset(); localStorage.clear();
});
