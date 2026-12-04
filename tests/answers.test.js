// v339 (step B, the owner's "Build it" of 4 Dec 2026, after the picture Her-Coaching-tab.png): his answers on her notes and videos, and her Coaching tab, as his.
// His answer goes on the exercise (rows[].answers, his alone: none of her rules touches it, each rewrites only its own fields of the exercise) and merges three
// ways by id, as her notes do; her app shows it in the exercise's conversation and in her Unread (read marks of her phone's own) until she opens it. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { noteEntries } from "../app/notes.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-5555-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-6666-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-04T19:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const now = (k = 0) => new Date(Date.now() + k * 1000).toISOString();
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat", { posts: [{ id: "avpost00001", at: now(-600), by: "client", text: "Felt my lower back round. Can you check?" }] }), ex("lp", "2", "Leg press")] }, { client_id: C });
  // as client_my_data: the client record without his private notes
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data))) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {   // as client-videos.sql (the parts this needs): it rewrites the exercise's posts alone
    const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(p_post.text ? { text: p_post.text } : {}) }; r.posts.push(p); bump(s); return p;
  };
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const asClient = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "notes", offline: false, postMissing: false, videoMissing: false }); await fns.syncDownNow(); await settle(); };
const answer = (text) => { const r = maps.trainings.get(W).rows.find((x) => x.id === "sq"); r.answers = [...fns.answersOf(r), { id: "ans" + (++n), text, at: now() }]; fns.scheduleSave("trainings", W); };

test("his answer: on the exercise, after her note in its conversation, saved to the server; her phone gets it in the conversation and in Unread until she opens it", async () => {
  const sb = server(); await asCoach(sb);
  answer("Good catch. Brace before you go down."); await settle();
  const s = sb.tables.ft_trainings.get(W);
  assert.deepStrictEqual(fns.answersOf(s.data.rows[0]).map((a) => a.text), ["Good catch. Brace before you go down."], "on the server");
  assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0]).map((i) => [i.k, i.by]), [["post", "client"], ["answer", "coach"]], "his conversation: her note, then his answer");
  await asClient(sb);
  const r = maps.trainings.get(W).rows[0];
  assert.deepStrictEqual(fns.threadOf(r).map((i) => [i.k, i.text]), [["post", "Felt my lower back round. Can you check?"], ["answer", "Good catch. Brace before you go down."]], "hers: the same");
  const c = maps.clients.get(C);
  assert.deepStrictEqual(fns.herUnread(c).map((x) => [x.k, x.text]), [["answer", "Good catch. Brace before you go down."]], "in her Unread");
  fns.herSaw(fns.herUnread(c).map((x) => x.id));
  assert.deepStrictEqual(fns.herUnread(c), [], "read: gone from Unread (the answer itself stays)");
  assert.strictEqual(fns.threadOf(maps.trainings.get(W).rows[0]).length, 2);
  quiet(); app.reset(); localStorage.clear();
});

test("her rules leave his answers alone: her new note after his answer keeps it, on the server and on his next save", async () => {
  const sb = server(); await asCoach(sb); answer("Try 135 for the last two sets."); await settle();
  await sb.rpc("client_row_post", { p_training: W, p_row: "sq", p_post: { id: "avpost00002", text: "Will do." } });
  const s = sb.tables.ft_trainings.get(W);
  assert.deepStrictEqual([s.data.rows[0].posts.map((p) => p.id), fns.answersOf(s.data.rows[0]).length], [["avpost00001", "avpost00002"], 1]);
  maps.trainings.get(W).title = "Legs A"; fns.scheduleSave("trainings", W); await settle();
  assert.deepStrictEqual([s.data.title, s.data.rows[0].posts.map((p) => p.id), fns.answersOf(s.data.rows[0]).map((a) => a.text)], ["Legs A", ["avpost00001", "avpost00002"], ["Try 135 for the last two sets."]], "his save keeps her new note and his answer");
  quiet(); app.reset(); localStorage.clear();
});

test("two of his devices: an answer sent from the iPad meanwhile joins his Mac's; one deleted on the iPad since the Mac last read it goes, one deleted here never comes back", async () => {
  const sb = server(); await asCoach(sb); answer("First answer."); await settle();
  const s = sb.tables.ft_trainings.get(W), first = fns.answersOf(s.data.rows[0])[0];
  s.data.rows[0].answers = [...s.data.rows[0].answers, { id: "ipad0000001", text: "From the iPad.", at: new Date(Date.parse(first.at) + 1).toISOString() }]; bump(s);   // the iPad's answer, saved meanwhile
  answer("From the Mac."); await settle();
  assert.deepStrictEqual(fns.answersOf(s.data.rows[0]).map((a) => a.text), ["First answer.", "From the iPad.", "From the Mac."], "both devices' answers, oldest first");
  s.data.rows[0].answers = s.data.rows[0].answers.filter((a) => a.id !== first.id); bump(s);   // the iPad deletes the first
  maps.trainings.get(W).title = "Legs B"; fns.scheduleSave("trainings", W); await settle();
  assert.deepStrictEqual(fns.answersOf(s.data.rows[0]).map((a) => a.text), ["From the iPad.", "From the Mac."], "the iPad's Delete stands");
  const lr = maps.trainings.get(W).rows[0]; lr.answers = fns.answersOf(lr).filter((a) => a.id !== "ipad0000001"); fns.scheduleSave("trainings", W); await settle();
  assert.deepStrictEqual(fns.answersOf(s.data.rows[0]).map((a) => a.text), ["From the Mac."], "his own Delete here stands too");
  quiet(); app.reset(); localStorage.clear();
});

test("the Notes page lists his answers (his, \"You\"); deleting one there takes it from the conversation and the server", async () => {
  const sb = server(); await asCoach(sb); answer("Keep the bar close."); await settle();
  const c = maps.clients.get(C), entries = fns.coachEntries(c, "with"), a = entries.find((x) => x.answer);
  assert.ok(a && a.by === "coach" && a.text === "Keep the bar close.", "listed as his");
  fns.dropEntries(c, [a]); await settle();
  assert.deepStrictEqual([fns.answersOf(maps.trainings.get(W).rows[0]).length, fns.answersOf(sb.tables.ft_trainings.get(W).data.rows[0]).length], [0, 0]);
  quiet(); app.reset(); localStorage.clear();
});

test("his card's Note opens the sheet hers does (his ask: \"add note the same way as client\"): \"Note to Avery\", his notes there with Delete, and ✓ puts his words into the exercise's conversation", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r = t.rows[0]; fns.openPosts(t, { rows: [r] });
    const ps = fns.postSheetNow(); assert.ok(ps && ps.ta, "the sheet is up with its box");
    assert.strictEqual(document.getElementById("psTitle").textContent, "Note to Avery");
    ps.ta.value = "Brace before you go down."; document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    assert.strictEqual(fns.postSheetNow(), null, "sent: the sheet closes");
    assert.deepStrictEqual(fns.answersOf(maps.trainings.get(W).rows[0]).map((a) => a.text), ["Brace before you go down."], "in the conversation");
    assert.deepStrictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows[0]).map((a) => a.text), ["Brace before you go down."], "and on the server");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0]).map((i) => i.k), ["post", "answer"], "after her note");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});

test("Only you (his pick, after the picture Toggle-With-Only-you.png): his note on an exercise goes with his private notes, shows outlined in his conversation, never in hers, and never reaches her phone", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r = t.rows[0]; fns.openPosts(t, { rows: [r] });
    const ps = fns.postSheetNow(); ps.own = true; ps.ta.value = "Check her grip width next session."; document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    const c = maps.clients.get(C), n = noteEntries(c).find((x) => x.text === "Check her grip width next session.");
    assert.ok(n && n.ex && n.ex.id === "sq" && n.workout && n.workout.id === W, "with his private notes, on Back squat of Legs");
    assert.strictEqual(fns.answersOf(maps.trainings.get(W).rows[0]).length, 0, "not into the conversation she sees");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0], maps.trainings.get(W)).map((i) => [i.k, !!i.own]), [["post", false], ["own", true]], "his conversation shows it, as his own");
    const saved = sb.tables.ft_clients.get(C).data.notes; assert.ok(saved && saved.log.some((x) => x.text === "Check her grip width next session." && x.ex && x.ex.id === "sq"), "saved with the client record's private notes");
    assert.ok(!JSON.stringify(sb.tables.ft_trainings.get(W).data).includes("grip width"), "nothing of it in the workout her phone gets");
    await asClient(sb);
    assert.ok(!JSON.stringify([...maps.clients.values()]).includes("grip width") && !JSON.stringify([...maps.trainings.values()]).includes("grip width"), "her phone never has it");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0], maps.trainings.get(W)).map((i) => i.k), ["post"], "her conversation: her note alone");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});
