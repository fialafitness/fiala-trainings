// v337 step 2 (the owner's picks of 3 Dec 2026, after the picture Delete-notes-Select.png): the coach deletes notes and videos (Select, like Photos; the page
// itself plays in coaching-probe.mjs). "Gone for both": her note or video he deletes goes from her phone too: its id joins postsGone on his copy, his save's
// merge keeps it there beside the server's (and her newer posts), her phone's sync takes the server's copy, and the rule refuses it again ('post deleted').
// "Notes stay forever": the notes of a workout his Delete takes stay in the client record's notes.kept (private, as notes.log), merged as their own list.
// The bar's Messages stays on every page of one client (his ask: "I just always want the message button to be there"). Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { packNotes, mergeNotes, keptOf, noteEntries } from "../app/notes.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-3333-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-4444-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T19:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const K = (id, text, wid = "w9") => ({ id, at: "2026-10-09T17:05:00.000Z", text, by: "coach", exercise: "Back squat", workout: { id: wid, title: "Lower body", date: "2026-10-09" } });

test("notes.kept: kept as their own list beside the log; a log written again keeps them; a record without any is written as before", () => {
  const notes = packNotes([{ id: "n1", at: null, text: "Mine" }], [K("row/w9/r1", "Belt on")]);
  assert.deepStrictEqual(Object.keys(notes), ["log", "kept"]);
  assert.deepStrictEqual(keptOf(notes).map((k) => [k.id, k.text, k.workout.title]), [["row/w9/r1", "Belt on", "Lower body"]]);
  assert.deepStrictEqual(packNotes(noteEntries({ notes }), keptOf(notes)).kept.length, 1, "his note's page writes the log again: the kept stay");
  assert.deepStrictEqual(Object.keys(packNotes([{ id: "n1", at: null, text: "Mine" }])), ["log"], "no kept: the shape v335 wrote");
  assert.deepStrictEqual(keptOf("Old single note"), [], "the old single note has none");
  assert.deepStrictEqual(keptOf({ log: [], kept: [{ id: "x", text: "no workout" }, null, { id: 5, text: "bad id", workout: { id: "w" } }] }), [], "a damaged entry is passed over");
});

test("notes.kept merge: both devices' kept join; one deleted on either device since the copy last read stays deleted; one deleted here and not yet saved never comes back", () => {
  const base = packNotes([], [K("a", "A"), K("b", "B")]);
  const mine = packNotes([], [K("a", "A"), K("b", "B"), K("c", "C kept here")]);
  const theirs = packNotes([], [K("a", "A"), K("d", "D kept there")]);   // the iPad deleted b
  assert.deepStrictEqual(keptOf(mergeNotes(mine, theirs, new Map(), base)).map((k) => k.id), ["a", "c", "d"]);
  const mine2 = packNotes([], [K("b", "B")]);                             // this device deleted a
  assert.deepStrictEqual(keptOf(mergeNotes(mine2, base, new Map([["a", C]]), base)).map((k) => k.id), ["b"], "his delete here stands");
  assert.deepStrictEqual(keptOf(mergeNotes(mine2, base, new Map(), base)).map((k) => k.id), ["b"], "and with the copy read alone");
  assert.deepStrictEqual(keptOf(mergeNotes(packNotes([]), theirs, new Map(), null)).map((k) => k.id), ["a", "d"], "no copy read: theirs come in");
  const same = packNotes([{ id: "n1", at: null, text: "x" }], [K("a", "A")]);
  assert.equal(mergeNotes(same, JSON.parse(JSON.stringify(same)), new Map(), same), same, "nothing changed: the same object back");
});

const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(-1), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat", { posts: [{ id: "avpost00001", at: "2026-12-02T17:40:00.000Z", by: "client", text: "Is this deep enough?", video: { secs: 9.4, w: 406, h: 720, type: "mp4" } }, { id: "avpost00002", at: "2026-12-02T17:41:00.000Z", by: "client", text: "Knee ok." }] })] }, { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {   // as client-videos.sql (the parts this needs)
    const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    if ((r.postsGone || []).includes(p_post.id)) throw P0001("post deleted");
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(p_post.text ? { text: p_post.text } : {}) }; r.posts.push(p); bump(s); return p;
  };
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };

test("Gone for both: his Delete of her note lands on the server as postsGone, beside her post sent meanwhile; her phone's copy loses it; her late resend is refused", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  const row = maps.trainings.get(W).rows[0]; row.posts = row.posts.filter((p) => p.id !== "avpost00002"); row.postsGone = ["avpost00002"];   // what the page's Delete does (dropEntries)
  s.data.rows[0].posts.push({ id: "avpost00003", at: "2026-12-03T18:00:00.000Z", by: "client", text: "New one" }); bump(s);   // her post reached the server meanwhile
  fns.scheduleSave("trainings", W); await settle();
  assert.deepStrictEqual(s.data.rows[0].posts.map((p) => p.id), ["avpost00001", "avpost00003"], "his delete stands, her newer post stays");
  assert.deepStrictEqual(s.data.rows[0].postsGone, ["avpost00002"]);
  assert.deepStrictEqual(maps.trainings.get(W).rows[0].posts.map((p) => p.id), ["avpost00001", "avpost00003"], "and his copy has hers");
  await sb.rpc("client_row_post", { p_training: W, p_row: "sq", p_post: { id: "avpost00002", text: "Knee ok." } }).then((x) => { assert.ok(x.error && /post deleted/.test(x.error.message), "refused: " + JSON.stringify(x)); });
  quiet(); app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  await fns.syncDownNow(); await settle();
  assert.deepStrictEqual(maps.trainings.get(W).rows[0].posts.map((p) => p.id), ["avpost00001", "avpost00003"], "her phone: gone there too");
  quiet(); app.reset(); localStorage.clear();
});

test("Gone for both: a post either side deleted stays gone in the merge, whichever saved first (her Delete on the server, his here)", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  const row = maps.trainings.get(W).rows[0]; row.posts = row.posts.filter((p) => p.id !== "avpost00001"); row.postsGone = ["avpost00001"];
  s.data.rows[0].posts = s.data.rows[0].posts.filter((p) => p.id !== "avpost00002"); s.data.rows[0].postsGone = ["avpost00002"]; bump(s);   // her own Delete of the other one
  maps.trainings.get(W).title = "Legs A"; fns.scheduleSave("trainings", W); await settle();
  assert.deepStrictEqual([s.data.title, s.data.rows[0].posts || [], [...s.data.rows[0].postsGone].sort()], ["Legs A", [], ["avpost00001", "avpost00002"]]);
  quiet(); app.reset(); localStorage.clear();
});

test("Notes stay forever: his Delete of a workout keeps its notes in the client record on the server; the tidying of an empty one keeps nothing", async () => {
  const sb = server(); sb.tables.ft_trainings.get(W).data.rows[0].clientNote = "Brace first."; sb.tables.ft_trainings.get(W).data.rows[0].clientNoteBy = "coach";
  await asCoach(sb);
  fns.deleteRec("trainings", W, "asked"); await settle();
  const kept = keptOf(sb.tables.ft_clients.get(C).data.notes);
  assert.deepStrictEqual(kept.map((k) => [k.id, k.by, k.text, k.workout.title]), [["row/" + W + "/sq", "coach", "Brace first.", "Legs"], ["post/" + W + "/sq/avpost00001", "client", "Is this deep enough?", "Legs"], ["post/" + W + "/sq/avpost00002", "client", "Knee ok.", "Legs"]]);
  assert.ok(!sb.tables.ft_trainings.has(W), "the workout itself went");
  const sb2 = server(); sb2.tables.ft_trainings.get(W).data.rows[0].clientNote = "x"; await asCoach(sb2);
  fns.deleteRec("trainings", W); await settle();
  assert.deepStrictEqual(keptOf(sb2.tables.ft_clients.get(C).data.notes), [], "the tidying (no person's Delete) keeps nothing");
  quiet(); app.reset(); localStorage.clear();
});

