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

test("his card's Note opens the sheet hers does (his ask: \"add note the same way as client\"): \"Note to Avery\"; v346 (his plan of 5 Dec 2026): her note on it makes it a chat, his words go from its send bar into the exercise's conversation and the sheet stays", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r = t.rows[0]; fns.openPosts(t, { rows: [r] });
    const ps = fns.postSheetNow(); assert.ok(ps && ps.chat && !ps.ta, "the sheet is up as the chat (her note is on the exercise): no first-note box");
    assert.strictEqual(document.getElementById("psTitle").textContent, "Note to Avery");
    assert.deepStrictEqual([document.getElementById("psChatBar").hidden, document.getElementById("psTools").hidden, document.getElementById("psOk").className, document.getElementById("psChatText").placeholder], [false, true, "pv-x ps-go", "Answer Avery"], "its send bar, no video buttons, the top right opens the conversation's page");
    document.getElementById("psChatText").value = "Brace before you go down."; fns.sendChat(); await settle();
    assert.ok(fns.postSheetNow() && fns.postSheetNow().chat, "sent: the chat stays up, as Messages");
    assert.strictEqual(document.getElementById("psChatText").value, "", "its bar empty again");
    assert.deepStrictEqual(fns.answersOf(maps.trainings.get(W).rows[0]).map((a) => a.text), ["Brace before you go down."], "in the conversation");
    assert.deepStrictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows[0]).map((a) => a.text), ["Brace before you go down."], "and on the server");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0]).map((i) => i.k), ["post", "answer"], "after her note");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});

test("Only you (his pick, after the picture Toggle-With-Only-you.png): his note on an exercise goes with his private notes, never in a conversation (v367: his rows on the sheet's Only you side; before, outlined in his), and never reaches her phone", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r = t.rows[0]; fns.openPosts(t, { rows: [r] });
    fns.psSwitch(true); const ps = fns.postSheetNow(); assert.ok(ps.own && !ps.chat && ps.ta, "Only you: his private notes' side, no chat, its box"); ps.ta.value = "Check her grip width next session."; document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    const c = maps.clients.get(C), n = noteEntries(c).find((x) => x.text === "Check her grip width next session.");
    assert.ok(n && n.ex && n.ex.id === "sq" && n.workout && n.workout.id === W, "with his private notes, on Back squat of Legs");
    assert.strictEqual(fns.answersOf(maps.trainings.get(W).rows[0]).length, 0, "not into the conversation she sees");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0], maps.trainings.get(W)).map((i) => [i.k, !!i.own]), [["post", false]], "v367 (his picks of 8 Dec 2026: \"when it's only for me obviously there is no need for it to look like chat\"): his conversation holds hers alone; his note is one of his rows");
    const saved = sb.tables.ft_clients.get(C).data.notes; assert.ok(saved && saved.log.some((x) => x.text === "Check her grip width next session." && x.ex && x.ex.id === "sq"), "saved with the client record's private notes");
    assert.ok(!JSON.stringify(sb.tables.ft_trainings.get(W).data).includes("grip width"), "nothing of it in the workout her phone gets");
    await asClient(sb);
    assert.ok(!JSON.stringify([...maps.clients.values()]).includes("grip width") && !JSON.stringify([...maps.trainings.values()]).includes("grip width"), "her phone never has it");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0], maps.trainings.get(W)).map((i) => i.k), ["post"], "her conversation: her note alone");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});

test("v346 (his plan of 5 Dec 2026): once an exercise holds a note, its sheet is a chat for both: the card's dot red while something is new and read once the chat is seen; his words and hers go from its send bar, the sheet stays; one draft per chat; 20 notes: no bar", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    let t = maps.trainings.get(W), r = t.rows[0];
    assert.deepStrictEqual(fns.cardChat(t, { rows: [r] }), { has: true, unread: true }, "his card: her note is new (a red dot)");
    fns.chatKeep(W + "/sq", "Half a thought");
    fns.openPosts(t, { rows: [r] });
    assert.deepStrictEqual(fns.psState(), { tid: W, rid: "sq", chat: true, own: false }, "his sheet opens as the chat");
    assert.strictEqual(document.getElementById("psChatText").value, "Half a thought", "its bar holds the chat's draft (the banner's and the page's too)");
    assert.deepStrictEqual(fns.cardChat(t, { rows: [r] }), { has: true, unread: false }, "seen in the chat: read (the dot turns purple)");
    document.getElementById("psChatText").value = "Brace first."; fns.sendChat(); await settle();
    assert.ok(fns.psState() && fns.psState().chat, "sent: the chat stays up");
    assert.strictEqual(fns.chatDraft(W + "/sq"), "", "the draft goes with the send");
    assert.deepStrictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows[0]).map((a) => a.text), ["Brace first."], "his answer on the server");
    fns.closePosts();
    await asClient(sb); t = maps.trainings.get(W); r = t.rows[0];
    assert.deepStrictEqual(fns.cardChat(t, { rows: [r] }), { has: true, unread: true }, "her card: his answer is new");
    fns.openPosts(t, { rows: [r] });
    assert.deepStrictEqual([fns.psState().chat, document.getElementById("psChatText").placeholder, document.getElementById("psChatBar").hidden, document.getElementById("psTools").hidden], [true, "Answer Michal", false, true], "her sheet: the chat, \"Answer Michal\", no video buttons");
    assert.deepStrictEqual(fns.cardChat(t, { rows: [r] }), { has: true, unread: false }, "seen: read");
    document.getElementById("psChatText").value = "Will do."; fns.sendChat(); await settle();
    assert.ok(fns.psState() && fns.psState().chat, "her sheet stays up too");
    assert.deepStrictEqual(sb.tables.ft_trainings.get(W).data.rows[0].posts.map((p) => p.text), ["Felt my lower back round. Can you check?", "Will do."], "her words a note on the exercise, through client_row_post");
    fns.closePosts();
    const lr = maps.trainings.get(W).rows[0]; lr.posts = Array.from({ length: 20 }, (_, k) => ({ id: "full" + String(k).padStart(7, "0"), at: now(-100 + k), by: "client", text: "n" + k }));
    fns.openPosts(maps.trainings.get(W), { rows: [lr] });
    assert.deepStrictEqual([fns.psState().chat, document.getElementById("psChatBar").hidden], [true, true], "20 on it: the chat, no bar (it says why)");
    document.getElementById("psChatText").value = "One more"; fns.sendChat(); await settle();
    assert.strictEqual(maps.trainings.get(W).rows[0].posts.length, 20, "nothing a server would refuse");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});

test("round 12 H4: her first note sent with the check never comes back as an unsent draft in the chat's box (one tap would send it twice)", async () => {
  const sb = server(); await asClient(sb); fns.useCardComposer(false);
  try {
    let t = maps.trainings.get(W), r = t.rows.find((x) => x.id === "lp");
    fns.openPosts(t, { rows: [r] }); let ps = fns.postSheetNow(); assert.ok(ps && !ps.chat && ps.ta, "nothing on Leg press: the first-note sheet");
    ps.ta.value = "Knee felt fine on these."; fns.closePosts();
    fns.openPosts(maps.trainings.get(W), { rows: [maps.trainings.get(W).rows.find((x) => x.id === "lp")] }); ps = fns.postSheetNow();
    assert.strictEqual(ps.ta.value, "Knee felt fine on these.", "her words kept as the first note's draft");
    document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    assert.deepStrictEqual((sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "lp").posts || []).map((p) => p.text), ["Knee felt fine on these."], "sent once");
    assert.strictEqual(fns.chatDraft(W + "/lp"), "", "nothing left waiting in the chat's box");
    fns.closePosts(); t = maps.trainings.get(W); r = t.rows.find((x) => x.id === "lp");
    fns.openPosts(t, { rows: [r] });
    assert.deepStrictEqual([fns.psState().chat, document.getElementById("psChatText").value, document.getElementById("psChatSend").disabled], [true, "", true], "See note: the chat, its box empty, the arrow off");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});

test("round 13 I1: an exercise holding only his private note opens on Only you, but on With Avery once his words for her wait there (never hidden behind the switch)", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const lp = () => maps.trainings.get(W).rows.find((x) => x.id === "lp");
    fns.openPosts(maps.trainings.get(W), { rows: [lp()] }); fns.psSwitch(true); let ps = fns.postSheetNow(); ps.ta.value = "Watch her left knee."; document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    fns.openPosts(maps.trainings.get(W), { rows: [lp()] }); ps = fns.postSheetNow();
    assert.strictEqual(!!ps.own, true, "his private note alone on it: Only you, as See note promises");
    fns.psSwitch(false); ps = fns.postSheetNow(); ps.ta.value = "Try a slower lowering."; fns.closePosts();
    fns.openPosts(maps.trainings.get(W), { rows: [lp()] }); ps = fns.postSheetNow();
    assert.deepStrictEqual([!!ps.own, ps.ta && ps.ta.value], [false, "Try a slower lowering."], "his words for her waiting: With Avery, his words in the box");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});

test("v346: an exercise with nothing on it keeps the first-note sheet (words or a video, the check); a card with no chat says Add note", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r2 = { id: "lc", label: "2", name: "Leg curl", sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "" }; t.rows.push(r2);
    assert.deepStrictEqual(fns.cardChat(t, { rows: [r2] }), { has: false, unread: false }, "no chat on it");
    fns.openPosts(t, { rows: [r2] });
    const ps = fns.postSheetNow(); assert.ok(ps && !ps.chat && ps.ta, "the first-note sheet, its box");
    assert.deepStrictEqual([document.getElementById("psChatBar").hidden, document.getElementById("psTools").hidden], [true, false], "the photo and camera buttons, no send bar");
  } finally { fns.closePosts(); fns.useCardComposer(true); quiet(); app.reset(); localStorage.clear(); }
});
