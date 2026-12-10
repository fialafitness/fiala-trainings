// v338 (the owner's picks of 4 Dec 2026, after the picture Toggle-With-Only-you.png: "Yes and this way maybe I will need in coaches view same toggle
// for video on my coaching"): his own videos on an exercise. With <first>: an answer with a video, its files in her folder so her phone may read them;
// Only you: one of his private notes with a video, its files under "coach/<client id>/", a folder her rules never let her read. Each waits on his device
// until its files are up (nothing half sent reaches her phone or his other device), is kept 7 days (the sweep), and its files go with his Delete and with
// Delete client. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { noteEntries } from "../app/notes.js";
import { videoHooks, addCoachVideo, dropCoachVideo, coachVideosOn, flushVideos, sweepVideos, purgeVideos, forgetVideos, ownFolder } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };
const C = "7b2e4d6f-7777-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-8888-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };   // the app's local day (never UTC)
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press")] }, { client_id: C });
  // as client_my_data: the client record without his private notes
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data))) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, videoMissing: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const asClient = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "notes", offline: false, postMissing: false, videoMissing: false }); await fns.syncDownNow(); await settle(); };
const done = async () => { quiet(); videoHooks.shrink = null; await forgetVideos(); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };
const FILE = { name: "IMG_0002.MOV", type: "video/quicktime", size: 90e6 };
const shrinkTo = (secs) => async (file, onp) => { onp(1); return { blob: new Blob(["v".repeat(3000)], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs, poster: new Blob(["jpg"], { type: "image/jpeg" }) }; };
const files = (sb) => [...sb.storage.files.keys()].sort();
const row = (sb, rid) => sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === rid);

test("his video With Avery: it waits on his device until its files are up in her folder (nothing on the record before), then goes on the exercise as his answer; her phone shows it", async () => {
  const sb = server(); await asCoach(sb);
  try {
    let go; videoHooks.shrink = (file, onp) => new Promise((ok) => { go = () => ok(shrinkTo(14.2)(file, onp)); });
    const id = addCoachVideo(W, "sq", { text: "Watch my knees here.", file: FILE, meta: { secs: 14.2, w: 1080, h: 1920 } });
    assert.ok(id, "taken");
    assert.deepStrictEqual(coachVideosOn(W, "sq").map((x) => [x.q, !!x.own]), [["prep", false]], "waiting here, being made smaller");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[0], maps.trainings.get(W)).map((i) => [i.k, i.text]), [["mine", "Watch my knees here."]], "his conversation shows it on its way");
    await settle();
    assert.strictEqual(fns.answersOf(row(sb, "sq")).length, 0, "nothing on the server's record while it is being made smaller");
    go(); await until(() => !coachVideosOn(W, "sq").length, "the video up"); await settle();
    assert.deepStrictEqual(files(sb), ["videos/" + C + "/" + id + ".jpg", "videos/" + C + "/" + id + ".mp4"], "its picture and video in her folder");
    const a = fns.answersOf(row(sb, "sq"))[0];
    assert.ok(a && a.id === id && a.text === "Watch my knees here." && a.video && a.video.secs === 14.2 && a.video.w === 406 && a.video.type === "mp4", "his answer on the server, with its video");
    await asClient(sb);
    const r = maps.trainings.get(W).rows[0];
    assert.deepStrictEqual(fns.threadOf(r).map((i) => [i.k, i.by, !!(i.a && i.a.video)]), [["answer", "coach", true]], "in her conversation, with its video");
    assert.deepStrictEqual(fns.herUnread(maps.clients.get(C)).map((x) => x.text), ["Watch my knees here."], "in her Unread");
    assert.deepStrictEqual(fns.coachEntries(maps.clients.get(C), "videos").map((n) => n.id.split("/").pop()), [id], "on her Videos page");
  } finally { await done(); }
});

test("his video Only you: its files under coach/<client>/ (a folder her rules never let her read), kept with his private notes on the exercise; never in her data", async () => {
  const sb = server(); await asCoach(sb);
  try {
    videoHooks.shrink = shrinkTo(8);
    const id = addCoachVideo(W, "lp", { text: "", file: FILE, meta: { secs: 8, w: 720, h: 1280 }, own: true });
    await until(() => !coachVideosOn(W, "lp").length, "the video up"); await settle();
    assert.deepStrictEqual(files(sb), ["videos/coach/" + C + "/" + id + ".jpg", "videos/coach/" + C + "/" + id + ".mp4"], "in his own folder, never hers");
    const n = noteEntries(sb.tables.ft_clients.get(C).data).find((x) => x.id === id);
    assert.ok(n && n.video && n.video.secs === 8 && n.ex && n.ex.id === "lp" && n.workout && n.workout.id === W && n.text === "", "with his private notes on Leg press");
    assert.strictEqual(fns.answersOf(row(sb, "lp")).length, 0, "nothing on the workout her phone gets");
    const c = maps.clients.get(C);
    assert.deepStrictEqual(fns.coachEntries(c, "ownvideos").map((x) => x.id), [id], "his Videos page, Only you");
    assert.deepStrictEqual(fns.coachEntries(c, "own").map((x) => x.id), [], "not on his Notes page");
    assert.deepStrictEqual(fns.coachEntries(c, "videos").map((x) => x.id), [], "not on With Avery");
    assert.deepStrictEqual(fns.threadOf(maps.trainings.get(W).rows[1], maps.trainings.get(W)).map((i) => [i.k, !!i.own, !!(i.n && i.n.video)]), [], "v367 (his picks of 8 Dec 2026): never in a conversation; his rows on the sheet's Only you side and on Videos");
    await asClient(sb);
    assert.ok(!JSON.stringify([...maps.clients.values(), ...maps.trainings.values()]).includes(id), "her phone never has it");
  } finally { await done(); }
});

test("his Delete: one still on its way never reaches the record; a sent answer's and a private video's files go from the server", async () => {
  const sb = server(); await asCoach(sb);
  try {
    let go; videoHooks.shrink = (file, onp) => new Promise((ok) => { go = () => ok(shrinkTo(5)(file, onp)); });
    const id0 = addCoachVideo(W, "sq", { text: "first take", file: FILE, meta: { secs: 5, w: 1, h: 1 } });
    await tick(2); assert.ok(dropCoachVideo(id0), "deleted while being made smaller"); go(); await settle(); await flushVideos();
    assert.deepStrictEqual([coachVideosOn(W, "sq").length, fns.answersOf(row(sb, "sq")).length, files(sb).length], [0, 0, 0], "nothing anywhere");
    videoHooks.shrink = shrinkTo(5);
    const a1 = addCoachVideo(W, "sq", { text: "", file: FILE, meta: { secs: 5, w: 1, h: 1 } }), p1 = addCoachVideo(W, "lp", { text: "mine", file: FILE, meta: { secs: 5, w: 1, h: 1 }, own: true });
    await until(() => !coachVideosOn(W, "sq").length && !coachVideosOn(W, "lp").length, "both up"); await settle();
    assert.strictEqual(files(sb).length, 4, "both up");
    const c = maps.clients.get(C);
    fns.dropEntries(c, fns.coachEntries(c, "videos").filter((n) => n.answer && n.answer.id === a1)); await settle(); await flushVideos();
    assert.deepStrictEqual([fns.answersOf(row(sb, "sq")).length, files(sb).filter((f) => f.includes(a1)).length], [0, 0], "his answer and its files gone");
    fns.dropEntries(c, fns.coachEntries(c, "ownvideos")); await settle(); await flushVideos();
    assert.deepStrictEqual([noteEntries(sb.tables.ft_clients.get(C).data).length, files(sb).length], [0, 0], "his private video and its files gone");
  } finally { await done(); }
});

test("the 7-day sweep takes his videos too (his answers' in her folder, his own under coach/), and Delete client empties his folder on her as well", async () => {
  const sb = server(); await asCoach(sb);
  try {
    videoHooks.shrink = shrinkTo(5);
    const a1 = addCoachVideo(W, "sq", { text: "x", file: FILE, meta: { secs: 5, w: 1, h: 1 } }), p1 = addCoachVideo(W, "lp", { text: "y", file: FILE, meta: { secs: 5, w: 1, h: 1 }, own: true });
    await until(() => !coachVideosOn(W, "sq").length && !coachVideosOn(W, "lp").length, "both up"); await settle();
    const st = sb.storage.from("videos"), real = st.list;   // Supabase's list: a folder's own entries (a folder: no id)
    sb.storage.from = ((orig) => (b) => { const o = orig(b); o.list = async (prefix) => { const head = "videos/" + (prefix ? prefix + "/" : ""), seen = new Map(); for (const k of sb.storage.files.keys()) { if (!k.startsWith(head)) continue; const rest = k.slice(head.length), i = rest.indexOf("/"); if (i < 0) seen.set(rest, { name: rest, id: "f-" + rest, created_at: new Date().toISOString() }); else seen.set(rest.slice(0, i), { name: rest.slice(0, i), id: null }); } return { data: [...seen.values()], error: null }; }; return o; })(sb.storage.from);
    await sweepVideos(true);
    assert.strictEqual(files(sb).length, 4, "inside their 7 days: kept");
    const old = new Date(Date.now() - 8 * 864e5).toISOString();
    const r = maps.trainings.get(W).rows[0]; r.answers[0].at = old; r.played = { [a1]: old }; const c = maps.clients.get(C); c.notes.log[0].at = old;   // (v338: Avery played his answer 8 days ago; his own counts from when he added it)
    await sweepVideos(true);
    assert.deepStrictEqual(files(sb), [], "8 days on: both gone, hers and his own");
    const p2 = addCoachVideo(W, "lp", { text: "z", file: FILE, meta: { secs: 5, w: 1, h: 1 }, own: true }); await until(() => !coachVideosOn(W, "lp").length, "up"); await settle();
    assert.ok(files(sb).some((f) => f.startsWith("videos/" + ownFolder(C) + "/")), "his folder on her");
    purgeVideos(C); await flushVideos();
    assert.deepStrictEqual(files(sb), [], "Delete client: his folder on her goes too");
    void a1; void p1; void p2; void real;
  } finally { await done(); }
});

// v338 (his pick of 4 Dec 2026, "7 days from opening"): the 7 days start at the first play by the person it was sent to
import { markPlayed, playedAt, keptUntil, expired, flushPlays } from "../app/videos.js";
import { videoHooks as playHooks } from "../app/videos.js"; playHooks.playsFrom = 0;   // (v338: these videos are sent under the new rule, after the release day)
const playRule = (sb, calls) => { sb.rpcs.client_video_played = async ({ p_training, p_row, p_id }) => {   // as client-video-played.sql (checked on PGlite: checks-v316/tools/pg/played.mjs)
  calls.push(p_id); const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw Object.assign(new Error("row not found"), { code: "P0001" });
  if (!(r.answers || []).some((a) => a.id === p_id && a.video)) throw Object.assign(new Error("no such video"), { code: "P0001" });
  r.played = r.played || {}; if (!r.played[p_id]) { r.played[p_id] = new Date().toISOString(); s.updated_at = new Date(Date.now() + 1000).toISOString(); } return r.played[p_id];
}; };

test("7 days from the first play: his play of her video goes on the row with his save; her phone reads it; never played, 30 days from sending", async () => {
  const sb = server(); const s = sb.tables.ft_trainings.get(W), v = { secs: 9, w: 406, h: 720, type: "mp4" }, sent = new Date(Date.now() - 3 * 864e5).toISOString();
  s.data.rows[0].posts = [{ id: "herpost0001", at: sent, by: "client", video: v }];
  await asCoach(sb);
  try {
    const p = maps.trainings.get(W).rows[0].posts[0];
    assert.deepStrictEqual([playedAt(p), keptUntil(p).getTime()], [null, Date.parse(sent) + 30 * 864e5], "not played yet: 30 days from sending");
    assert.strictEqual(markPlayed(p), true, "his first play"); await settle();
    const at = row(sb, "sq").played && row(sb, "sq").played.herpost0001;
    assert.ok(at && Math.abs(Date.parse(at) - Date.now()) < 60e3, "on the server's row");
    assert.strictEqual(keptUntil(p).getTime(), Date.parse(at) + 7 * 864e5, "7 days from his play");
    assert.strictEqual(markPlayed(p), false, "a second play changes nothing");
    await asClient(sb);
    assert.strictEqual(keptUntil(maps.trainings.get(W).rows[0].posts[0]).getTime(), Date.parse(at) + 7 * 864e5, "her phone counts from his play too");
  } finally { await done(); }
});

test("her play of his video goes through client_video_played (queued on the phone until it lands; a missing rule keeps it); his next save keeps it", async () => {
  const sb = server(); const calls = []; playRule(sb, calls);
  const s = sb.tables.ft_trainings.get(W); s.data.rows[0].answers = [{ id: "hisvideo000001", at: new Date().toISOString(), video: { secs: 9, w: 406, h: 720, type: "mp4" } }];
  await asClient(sb);
  try {
    const off = sb.rpcs.client_video_played; sb.rpcs.client_video_played = async () => { throw Object.assign(new Error("Could not find the function"), { code: "PGRST202" }); };
    const a = maps.trainings.get(W).rows[0].answers[0];
    assert.strictEqual(markPlayed(a), true, "her first play"); await flushPlays(); await settle();
    assert.ok(app.get().playedMissing && JSON.parse(localStorage.getItem("fiala.played.v1")).length === 1, "the rule missing: kept on the phone");
    sb.rpcs.client_video_played = off; app.set({ playedMissing: false }); await flushPlays(); await settle();
    assert.deepStrictEqual([calls, JSON.parse(localStorage.getItem("fiala.played.v1")), !!row(sb, "sq").played.hisvideo000001], [["hisvideo000001"], [], true], "sent once the rule is there; the queue empties");
    const herAt = row(sb, "sq").played.hisvideo000001;
    const keep = JSON.parse(JSON.stringify(row(sb, "sq").played)); delete row(sb, "sq").played;
    await asCoach(sb);                                                                   // his copy read before her play reached the server
    row(sb, "sq").played = keep; s.updated_at = new Date(Date.now() + 5000).toISOString();   // her play lands meanwhile
    const r = maps.trainings.get(W).rows[0]; r.note = "Brace."; fns.scheduleSave("trainings", W); await settle();   // his edit, saved over it (a conflict, then the merge)
    assert.deepStrictEqual([row(sb, "sq").played && row(sb, "sq").played.hisvideo000001, row(sb, "sq").note], [herAt, "Brace."], "his save keeps her play");
  } finally { await done(); }
});

test("a copied workout or a template never carries the plays (freshRow)", async () => {
  const { freshRow } = await import("../app/model.js");
  const x = freshRow({ id: "sq", name: "Back squat", played: { a: "2026-12-04T10:00:00.000Z" }, answers: [{ id: "a", text: "x" }] });
  assert.deepStrictEqual([x.played, x.answers], [undefined, undefined]);
});

test("a video sent before v338 keeps the promise it was sent under: 7 days from sending, unless it was played (then 7 days from the play)", async () => {
  const sb = server(); const s = sb.tables.ft_trainings.get(W), v = { secs: 9, w: 406, h: 720, type: "mp4" }, sent = new Date(Date.now() - 8 * 864e5).toISOString();
  s.data.rows[0].posts = [{ id: "oldvideo001", at: sent, by: "client", video: v }];
  playHooks.playsFrom = Date.now();                                   // the release day: today
  await asCoach(sb);
  try {
    const p = maps.trainings.get(W).rows[0].posts[0];
    assert.deepStrictEqual([keptUntil(p).getTime(), expired(p)], [Date.parse(sent) + 7 * 864e5, true], "sent before the release, never played: 7 days from sending, as its policy said");
  } finally { playHooks.playsFrom = 0; await done(); }
});

test("v346 (his ask, 5 Dec 2026: \"the plus next to the chat ... option to add video\"): a video picked with the chat's + goes with his words from the send bar, as his answer once its files are up; the sheet stays and its box is empty again", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r = t.rows[0]; r.answers = [{ id: "ansfirst001", text: "Try a pause at the bottom.", at: new Date().toISOString() }];
    fns.openPosts(t, { rows: [r] }); assert.ok(fns.psState() && fns.psState().chat, "the chat (his answer is on it)");
    videoHooks.shrink = shrinkTo(9);
    fns.chatVids().set(W + "/sq", { file: FILE, meta: { secs: 9, w: 1080, h: 1920 }, url: "" });
    document.getElementById("psChatText").value = "Like this."; fns.sendChat();
    assert.ok(fns.psState() && fns.psState().chat, "the sheet stays");
    assert.deepStrictEqual([fns.chatVids().has(W + "/sq"), document.getElementById("psChatText").value], [false, ""], "the box empty again, the video gone from it");
    await until(() => !coachVideosOn(W, "sq").length, "the video up"); await settle();
    const a = fns.answersOf(row(sb, "sq")).find((x) => x.video);
    assert.ok(a && a.text === "Like this." && a.video.secs === 9, "his answer on the server, his words with the video");
  } finally { fns.closePosts(); fns.useCardComposer(true); await done(); }
});
