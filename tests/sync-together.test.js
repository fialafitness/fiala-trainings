// v378 (the owner's ask, 13 Dec 2026: "as efficient as possible ... without breaking any functionality"). A full read asked the server for the four
// exercise lists, waited for their answers, and only then asked for the records (the coach's two tables, a client's client_my_data): two trips, one
// after the other, at every full read (at launch, after a change, every 15 minutes on the coach's devices, every minute on a client's phone). Both are
// now asked for together. The records were still taken in only once the lists were in (or past their deadline); since v384 (step 7 of the outside
// review's program, "workouts before the optional lists") they are taken in and drawn the moment they come, and the lists are awaited after the drawing
// (lists-after.test.js).
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const CATS = ["ft_exercises", "ft_exercise_videos", "ft_exercise_hidden", "ft_exercise_subtitles"];
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const W = (id) => ({ id, clientId: "c1", title: "Legs", date: day(1), createdAt: new Date().toISOString(), completedAt: null, skippedAt: null, rows: [{ id: "sq", label: "1", name: "Back squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const holdLists = (sb) => {                                            // the four lists answer only once let go; every query notes when it was sent
  let letGo; const gate = new Promise((r) => { letGo = r; }); const sent = [];
  const from = sb.from;
  sb.from = (table) => { const b = from(table), then = b.then; b.then = (res, rej) => { sent.push(table); return (CATS.includes(table) ? gate : Promise.resolve()).then(() => then.call(b, res, rej)); }; return b; };
  return { sent, release: () => letGo(), restore: () => { sb.from = from; } };
};

test("(v378) a full read on the coach's device asks for the clients and the workouts while the four exercise lists are still on their way: one trip, not two; (v384) the records are taken in without waiting for the lists", async () => {
  const sb = makeSupabase(); app.reset(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com" });
  sb.seed("ft_clients", "c1", { id: "c1", name: "Jane Testperson", unit: "lb", email: "jane@x.com" });
  sb.seed("ft_trainings", "w1", W("w1"), { client_id: "c1" });
  const h = holdLists(sb);
  try {
    const done = fns.syncDownNow(); await tick(30);
    assert.ok(CATS.every((x) => h.sent.includes(x)), "the four lists were asked for");
    assert.ok(h.sent.includes("ft_clients") && h.sent.includes("ft_trainings"), "and the records too, while no list had answered (before v378 they waited for the lists)");
    assert.ok(maps.trainings.has("w1") && maps.clients.has("c1"), "v384: the records are in while the lists are still out (until v384 they waited for them)");
    h.release(); assert.strictEqual(await done, true, "and the read ends once the lists are in");
  } finally { h.release(); h.restore(); await settle(); }
});

test("(v378) a client's phone asks for its own workouts (client_my_data) while the four exercise lists are still on their way; (v384) they are taken in without waiting for the lists", async () => {
  const sb = makeSupabase(); app.reset(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com" });
  let asked = 0;
  sb.rpcs.client_my_data = async () => { asked++; return { clients: [{ id: "c1", data: { name: "Jane Testperson", unit: "lb", email: "jane@x.com" } }], trainings: [{ id: "w1", data: W("w1") }] }; };
  const h = holdLists(sb);
  try {
    const done = fns.syncDownNow(); await tick(30);
    assert.ok(CATS.every((x) => h.sent.includes(x)), "the four lists were asked for");
    assert.strictEqual(asked, 1, "and the workouts too, while no list had answered");
    assert.ok(maps.trainings.has("w1"), "v384: her workouts are in while the lists are still out (until v384 they waited for them)");
    h.release(); assert.strictEqual(await done, true, "and the read ends once the lists are in");
  } finally { h.release(); h.restore(); await settle(); }
});

test("(v378) a read of the records that fails while the lists are still out is met as before: the coach's device says it could not sync and keeps its copy", async () => {
  const sb = makeSupabase(); app.reset(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com" });
  maps.trainings.set("mine", W("mine"));
  sb.setFail({ table: "ft_trainings", op: "select", times: 1, message: "server error" });
  const h = holdLists(sb);
  try {
    const done = fns.syncDownNow(); await tick(30);
    h.release(); assert.strictEqual(await done, false, "no sync");
    assert.ok(maps.trainings.has("mine"), "the device copy stays");
  } finally { h.release(); h.restore(); await settle(); }
});
