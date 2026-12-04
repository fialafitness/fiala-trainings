// v337 (form videos, step A; the owner's picks of 3 Dec 2026): a client sends her coach a note or a short video on an exercise ("Note or video"
// on the card). The post goes on the exercise at once (rows[].posts, q "send", or "prep" then "up" for a video), the video is made smaller (a
// stand-in here: Node has no video or canvas, videoHooks.shrink), goes up to the private bucket "videos" ("<client>/<post>.mp4" and its picture
// ".jpg"), then the rule client_row_post writes the post with the server's time; her Delete goes through client_row_post_del and her files go
// from Storage. The stand-in rules below do what client-videos.sql does (checked on a real Postgres: checks-v316/tools/pg/videos.mjs).
// Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { videoHooks, addPost, deletePost, expired, keptUntil, sweepVideos, purgeVideos, flushVideos, forgetVideos, MAX_POSTS, MAX_TEXT, MAX_SECS } from "../app/videos.js";
import { videoHooks as playHooks } from "../app/videos.js"; playHooks.playsFrom = 0;   // (v338: these videos are sent under the new rule, after the release day)
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };
const C = "7b2e4d6f-1111-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-2222-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };   // the app's local day (never UTC)
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legs = () => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press")] });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const server = ({ rules = true } = {}) => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, legs(), { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  if (rules) {
    sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {      // client_row_post, as client-videos.sql writes it
      const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
      if (!/^[a-z0-9]{10,32}$/.test(String(p_post.id || ""))) throw P0001("bad id");
      const text = String(p_post.text || "").trim(); if (text.length > 500) throw P0001("note too long");
      const v = p_post.video; if (v && (!(v.secs > 0 && v.secs <= 125) || !["mp4", "webm"].includes(v.type))) throw P0001("bad video");
      if (!text && !v) throw P0001("empty post");
      r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
      if ((r.postsGone || []).includes(p_post.id)) throw P0001("post deleted");
      if (r.posts.length >= 20) throw P0001("too many posts");
      const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(text ? { text } : {}), ...(v ? { video: { secs: Math.round(v.secs * 10) / 10, w: v.w, h: v.h, type: v.type } } : {}) };
      r.posts.push(p); bump(s); return p;
    };
    sb.rpcs.client_row_post_del = async ({ p_training, p_row, p_id }) => {
      const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
      r.postsGone = [...(r.postsGone || []).filter((g) => g !== p_id), p_id].slice(-100); r.posts = (r.posts || []).filter((p) => p.id !== p_id); bump(s); return null;
    };
  }
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asClient = async (sb) => {
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  await fns.syncDownNow(); await settle();
};
const done = async () => { quiet(); videoHooks.shrink = null; await forgetVideos(); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };
const mine = (rid) => (maps.trainings.get(W).rows.find((r) => r.id === rid).posts || []);
const theirs = (sb, rid) => (sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === rid).posts || []);
const FILE = { name: "IMG_0001.MOV", type: "video/quicktime", size: 153e6 };       // what the picker hands over (the stand-in shrink reads nothing of it)
const shrinkTo = (secs, bytes = 4000) => async (file, onp) => { onp(0.5); onp(1); return { blob: new Blob(["v".repeat(bytes)], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs, poster: new Blob(["jpg"], { type: "image/jpeg" }) }; };
const files = (sb) => [...sb.storage.files.keys()].sort();

test("form videos: words alone go to the server through client_row_post, with the server's time, and nothing stays queued", async () => {
  const sb = server(); await asClient(sb);
  const pid = addPost(W, "sq", { text: "  Felt my lower back round. Can you check?  " });
  assert.ok(/^[a-z0-9]{10,32}$/.test(pid), "the post's id fits the rule's pattern: " + pid);
  assert.equal(mine("sq")[0].q, "send", "on the card at once, waiting to send");
  await settle();
  const call = sb.log.find((l) => l.rpc === "client_row_post");
  assert.ok(call, "client_row_post was called");
  assert.deepEqual(call.args, { p_training: W, p_row: "sq", p_post: { id: pid, text: "Felt my lower back round. Can you check?" } });
  assert.equal(theirs(sb, "sq").length, 1, "the server holds it");
  assert.equal(mine("sq")[0].q, undefined, "the phone's copy is the server's now (no q)");
  assert.equal(mine("sq")[0].at, theirs(sb, "sq")[0].at, "with the server's time");
  assert.ok(!maps.pendingPostRows.get(W) || !maps.pendingPostRows.get(W).size, "nothing left to send");
  await done();
});

test("form videos: a video is made smaller, its picture and file go up to <client>/<post>, then the rule writes the post", async () => {
  const sb = server(); await asClient(sb);
  videoHooks.shrink = shrinkTo(9.44);
  const pid = addPost(W, "sq", { text: "Squat, side view", file: FILE, meta: { secs: 9.44, w: 1080, h: 1920 } });
  assert.equal(mine("sq")[0].q, "prep", "being made smaller");
  await until(() => theirs(sb, "sq").length === 1, "the post reached the server");
  await settle();
  assert.deepEqual(files(sb), ["videos/" + C + "/" + pid + ".jpg", "videos/" + C + "/" + pid + ".mp4"], "the picture and the video, in her folder");
  const ups = sb.log.filter((l) => l.storage === "upload").map((l) => l.path.split(".").pop());
  assert.deepEqual(ups, ["jpg", "mp4"], "the picture first, then the video");
  const call = sb.log.find((l) => l.rpc === "client_row_post");
  assert.deepEqual(call.args.p_post, { id: pid, text: "Squat, side view", video: { secs: 9.4, w: 406, h: 720, type: "mp4" } }, "the size made, not the size picked");
  assert.ok(sb.log.findIndex((l) => l.rpc === "client_row_post") > sb.log.findIndex((l) => l.storage === "upload" && l.path.endsWith(".mp4")), "the rule only once the video is up");
  assert.equal(mine("sq")[0].q, undefined, "sent");
  await done();
});

test("form videos: her Delete removes the post through client_row_post_del and its files from Storage; a late copy is refused", async () => {
  const sb = server(); await asClient(sb);
  videoHooks.shrink = shrinkTo(30);
  const pid = addPost(W, "lp", { file: FILE, meta: { secs: 30, w: 1920, h: 1080 } });
  await until(() => theirs(sb, "lp").length === 1, "sent"); await settle();
  assert.equal(files(sb).length, 2);
  assert.ok(deletePost(W, "lp", pid), "deleted");
  assert.equal(mine("lp").length, 0, "gone from the card at once");
  await settle(); await flushVideos(); await settle();
  assert.ok(sb.log.some((l) => l.rpc === "client_row_post_del" && l.args.p_id === pid), "client_row_post_del was called");
  assert.equal(theirs(sb, "lp").length, 0, "gone from the server");
  assert.deepEqual(files(sb), [], "both files removed");
  assert.equal(maps.trainings.get(W).rows.find((r) => r.id === "lp").postsDel, undefined, "nothing left to send");
  await assert.rejects(() => sb.rpcs.client_row_post({ p_training: W, p_row: "lp", p_post: { id: pid, video: { secs: 30, w: 1, h: 1, type: "mp4" } } }), /post deleted/, "a late copy never brings it back");
  await done();
});

test("form videos: deleted while it is still being made smaller, nothing is sent and nothing goes up", async () => {
  const sb = server(); await asClient(sb);
  let go; videoHooks.shrink = (file, onp, job) => new Promise((ok) => { go = () => ok(shrinkTo(12)(file, onp)); });
  const pid = addPost(W, "sq", { file: FILE, meta: { secs: 12, w: 720, h: 1280 } });
  await until(() => !!go, "the shrink started");
  deletePost(W, "sq", pid); go(); await settle(); await flushVideos(); await settle();
  assert.equal(sb.log.filter((l) => l.storage === "upload").length, 0, "nothing went up");
  assert.equal(sb.log.filter((l) => l.rpc && l.rpc.startsWith("client_row_post")).length, 0, "no rule called");
  assert.equal(mine("sq").length, 0);
  await done();
});

test("form videos: a refusal (P0001) drops the post from the phone and its files from Storage; the next posts still go", async () => {
  const sb = server(); await asClient(sb);
  const rule = sb.rpcs.client_row_post; let once = true;
  sb.rpcs.client_row_post = async (a) => { if (once) { once = false; throw P0001("too many posts"); } return rule(a); };
  videoHooks.shrink = shrinkTo(20);
  const a = addPost(W, "sq", { file: FILE, meta: { secs: 20, w: 720, h: 1280 } });
  await until(() => sb.log.some((l) => l.rpc === "client_row_post"), "the rule was called"); await settle(); await flushVideos(); await settle();
  assert.ok(!mine("sq").some((p) => p.id === a), "the refused post is off the phone");
  assert.deepEqual(files(sb), [], "its files removed");
  addPost(W, "sq", { text: "Second try, words only" }); await settle();
  assert.deepEqual(theirs(sb, "sq").map((p) => p.text), ["Second try, words only"]);
  await done();
});

test("form videos: before the owner runs client-videos.sql (PGRST202) the post waits on the phone, and the rest of the workout still syncs", async () => {
  const sb = server({ rules: false }); await asClient(sb);
  const pid = addPost(W, "sq", { text: "Knee caved on rep 6" }); await settle();
  assert.equal(app.get().postMissing, true, "the flag is set");
  assert.equal(mine("sq")[0].q, "send", "kept, still waiting");
  assert.ok(maps.pendingPostRows.get(W).has("sq"), "still queued");
  await fns.syncDownNow(); await settle();
  assert.deepEqual(mine("sq").map((p) => p.id), [pid], "a sync keeps it on the phone's copy (carryPosts)");
  await done();
});

test("form videos: a sync while a video is going up keeps it on the card, and the server's posts come in beside it", async () => {
  const sb = server(); await asClient(sb);
  sb.storage.delayMs = 120;
  videoHooks.shrink = shrinkTo(15);
  const pid = addPost(W, "sq", { file: FILE, meta: { secs: 15, w: 720, h: 1280 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "going up");
  const s = sb.tables.ft_trainings.get(W); s.data.rows[0].posts = [{ id: "olderpost01", at: "2026-12-03T17:00:00.000Z", by: "client", text: "From her other phone" }]; bump(s);
  await fns.syncDownNow();
  assert.deepEqual(mine("sq").map((p) => p.id), ["olderpost01", pid], "hers from the server, and the one going up");
  sb.storage.delayMs = 0; await until(() => theirs(sb, "sq").length === 2, "sent"); await settle();
  assert.deepEqual(mine("sq").map((p) => [p.id, p.q]), [["olderpost01", undefined], [pid, undefined]]);
  await done();
});

test("form videos: the coach's save never drops her posts (mergeServerRows takes the server's)", async () => {
  const sb = server(); const s = sb.tables.ft_trainings.get(W);
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null });
  await fns.syncDownNow(); await settle();
  s.data.rows[0].posts = [{ id: "avpost00001", at: "2026-12-03T17:40:00.000Z", by: "client", text: "Is this deep enough?", video: { secs: 9.4, w: 406, h: 720, type: "mp4" } }]; s.data.rows[1].postsGone = ["avpost00000"]; bump(s);
  const t = maps.trainings.get(W); t.title = "Legs A"; fns.scheduleSave("trainings", W); await settle();
  assert.equal(s.data.title, "Legs A", "his rename landed");
  assert.deepEqual(s.data.rows[0].posts.map((p) => p.id), ["avpost00001"], "her video stays on the server");
  assert.deepEqual(s.data.rows[1].postsGone, ["avpost00000"], "and her deletions' ids");
  assert.deepEqual(maps.trainings.get(W).rows.find((r) => r.id === "sq").posts.map((p) => p.text), ["Is this deep enough?"], "and his copy has it");
  quiet(); app.reset(); localStorage.clear();
});

test("form videos (v338, his pick \"7 days from opening\"): 7 days after the coach first plays her video its files go; one he never played goes 30 days after it was sent; its words stay; a newer one stays", async () => {
  const sb = server(); await asClient(sb);
  const old = new Date(Date.now() - 8 * 864e5).toISOString(), fresh = new Date(Date.now() - 6 * 864e5).toISOString(), month = new Date(Date.now() - 30 * 864e5 - 60e3).toISOString(), playedOld = new Date(Date.now() - 7 * 864e5 - 60e3).toISOString();
  const s = sb.tables.ft_trainings.get(W), v = (type) => ({ secs: 10, w: 406, h: 720, type });
  s.data.rows[0].posts = [{ id: "oldpost0001", at: old, by: "client", text: "Week ago", video: v("mp4") }, { id: "newpost0001", at: fresh, by: "client", video: v("webm") }, { id: "unplayed001", at: old, by: "client", video: v("mp4") }, { id: "monthold001", at: month, by: "client", video: v("mp4") }];
  s.data.rows[0].played = { oldpost0001: playedOld, newpost0001: fresh }; bump(s);   // (the coach played the first two: the week-old one just over 7 days ago)
  for (const f of ["oldpost0001.mp4", "oldpost0001.jpg", "newpost0001.webm", "newpost0001.jpg", "unplayed001.mp4", "monthold001.mp4", "goneid00001.mp4"]) sb.storage.files.set("videos/" + C + "/" + f, new Blob(["x"]));
  s.data.rows[1].postsGone = ["goneid00001"];
  await fns.syncDownNow(); await settle();
  const [a, b, c, d] = mine("sq");
  assert.deepEqual([expired(a), expired(b), expired(c), expired(d)], [true, false, false, true], "played over 7 days ago: gone; played 6 days ago: kept; never played, 8 days old: kept; never played, 30 days old: gone");
  assert.equal(keptUntil(b).getTime(), Date.parse(fresh) + 7 * 864e5, "7 days from its first play");
  assert.equal(keptUntil(c).getTime(), Date.parse(old) + 30 * 864e5, "never played: 30 days from when it was sent");
  await sweepVideos(true);
  assert.deepEqual(files(sb), ["videos/" + C + "/newpost0001.jpg", "videos/" + C + "/newpost0001.webm", "videos/" + C + "/unplayed001.mp4"], "the played week-old files, the month-old unplayed one and a deleted post's file went");
  assert.equal(a.text, "Week ago", "its words stay");
  await done();
});

test("form videos: the coach's Delete client empties her video folder", async () => {
  const sb = server(); quiet(); app.reset(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", offline: false });
  for (const f of ["a1b2c3d4e5.mp4", "a1b2c3d4e5.jpg"]) sb.storage.files.set("videos/" + C + "/" + f, new Blob(["x"]));
  sb.storage.files.set("videos/other-client-0000/keepme0001.mp4", new Blob(["x"]));
  purgeVideos(C); await flushVideos(); await settle();
  assert.deepEqual(files(sb), ["videos/other-client-0000/keepme0001.mp4"]);
  assert.deepEqual((JSON.parse(localStorage.getItem("fiala.videos.v1")) || {}).purge, [], "nothing left to remove");
  await done();
});

test("form videos: the app's limits are the rule's", () => {
  assert.equal(MAX_TEXT, 500); assert.equal(MAX_POSTS, 20); assert.equal(MAX_SECS, 120);
});
