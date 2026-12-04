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
const W2 = "7b2e4d6f-5555-4a3c-9e5b-2d4f6a8c0e1b";
test("U1: Unread read on two devices before either synced (skips read on the iPad and on the Mac, a finish read by opening it): all stay read", async () => {
  const sb = server(); const s0 = sb.tables.ft_trainings.get(W).data; s0.completedAt = null; s0.completedBy = undefined; s0.rows[0].setsDone = 0; s0.rows[0].done = false; s0.skippedAt = "2026-12-02T18:00:00.000Z"; s0.skipReason = "Busy";
  sb.seed("ft_trainings", W2, { id: W2, clientId: C, title: "Push", date: day(-2), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: "2026-12-02T19:00:00.000Z", rows: [ex("bp", "1", "Bench press")] });
  await asCoach(sb);
  const c = maps.clients.get(C), n = fns.clientNews(c); console.log("    unread others here:", JSON.stringify(n.others.map((o) => o.mark)));
  const m1 = n.others.find((o) => o.t.id === W).mark, m2 = n.others.find((o) => o.t.id === W2).mark;
  const sc = sb.tables.ft_clients.get(C); sc.data.seenOther = [m1]; bump(sc);           // the iPad read W's skip, saved
  fns.markOthersSeen(c, [m2]); await settle();                                       // the Mac read W2's skip
  console.log("    server seenOther:", JSON.stringify(sc.data.seenOther), " Mac's:", JSON.stringify(maps.clients.get(C).seenOther));
  assert.deepStrictEqual([...sc.data.seenOther].sort(), [m1, m2].sort());
  await fns.syncDownNow(); await settle(); console.log("    unread after sync:", fns.clientNews(maps.clients.get(C)).others.length);
  assert.equal(fns.clientNews(maps.clients.get(C)).others.length, 0);
  quiet(); app.reset(); localStorage.clear();
});
