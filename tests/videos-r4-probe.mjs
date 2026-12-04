// Check round 4 on v337 (lens r4), R4-2: a video note that waited out a pause (R2D-2, R3-1) while the coach's 7-day sweep took its files: once her access is back,
// is the video still there for him? Built on videos-r3-probe.mjs's stand-in server (its header follows). Made-up people only.
// Check round 3 on v337 (lens r3), built on videos-r2-probe.mjs's stand-in server. Check round 2 on v337 (lens r2data): round 1's video fixes (V-1 postsWait, V-4 'paused') where they meet, run in a process of its own
// (it installs the stand-in IndexedDB of videos-r1-idb.js). The fake rules follow supabase/client-videos.sql as it is now: 'not allowed',
// then 'paused', then "already here" (a resend answered with the stored post); the upload refused (row-level security) while paused (video_room).
// Made-up people only (Avery Sample, the coach).
import { idbStore } from "./videos-r1-idb.js";
import { test, assert, tick, runAll } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { videoHooks, addPost, deletePost, flushVideos, forgetVideos , videosBoot } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };
const C = "7b2e4d6f-1111-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-2222-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legs = () => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press")] });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T20:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const NET = () => Object.assign(new Error("Failed to fetch"), { code: "NET" });
const server = (opts = {}) => {
  const sb = makeSupabase(), paused = () => !!sb.tables.ft_clients.get(C).data.paused;
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, legs(), { client_id: C });
  sb.rpcs.client_my_data = async () => { const me = JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)); return { clients: [{ id: C, data: me }], trainings: me.paused ? [] : [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) }; };
  sb.loseNext = 0;
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {     // as client-videos.sql (base337r2): not allowed, paused, row, already here, postsGone, store
    const s = sb.tables.ft_trainings.get(p_training); if (!s) throw P0001("not allowed");
    if (paused() && !(opts.pausedAfterHere && (s.data.rows.find((x) => x.id === p_row) || { posts: [] }).posts?.some((p) => p.id === p_post.id))) throw P0001("paused");
    const r = s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    if ((r.postsGone || []).includes(p_post.id)) throw P0001("post deleted");
    const text = String(p_post.text || "").trim(), v = p_post.video;
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(text ? { text } : {}), ...(v ? { video: { secs: Math.round(v.secs * 10) / 10, w: v.w, h: v.h, type: v.type } } : {}) };
    r.posts.push(p); bump(s);
    if (sb.loseNext > 0) { sb.loseNext--; throw NET(); }              // stored, but the answer never reaches the phone
    return p;
  };
  sb.rpcs.client_row_post_del = async ({ p_training, p_row, p_id }) => { const s = sb.tables.ft_trainings.get(p_training); if (!s && opts.keptDel) { const c = sb.tables.ft_clients.get(C), kid = "post/" + p_training + "/" + p_row + "/" + p_id; if (c.data.notes && Array.isArray(c.data.notes.kept) && c.data.notes.kept.some((k) => k.id === kid)) { c.data.notes.kept = c.data.notes.kept.filter((k) => k.id !== kid); bump(c); } return null; } if (!s) throw P0001("not allowed");   /* keptDel: as R3-2's fixed client-videos.sql (a workout the coach deleted: her post's kept words go from her own record) */ const r = s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found"); r.postsGone = [...(r.postsGone || []).filter((g) => g !== p_id), p_id].slice(-100); r.posts = (r.posts || []).filter((p) => p.id !== p_id); bump(s); return null; };
  const from0 = sb.storage.from.bind(sb.storage);                         // the upload policy: video_room says no for a paused client's folder
  sb.storage.from = (bucket) => { const st = from0(bucket); return { ...st, upload: async (path, body, o) => (paused() && String(path).startsWith(C + "/") ? { data: null, error: { message: "new row violates row-level security policy", statusCode: "403" } } : st.upload(path, body, o)) }; };
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asClient = async (sb) => {
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  await fns.syncDownNow(); await settle();
};
const done = async () => { quiet(); videoHooks.shrink = null; await forgetVideos(); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); idbStore.clear(); };
const mine = (rid) => { const t = maps.trainings.get(W); return t ? (t.rows.find((r) => r.id === rid) || {}).posts || [] : null; };
const srv = (sb, rid) => { const s = sb.tables.ft_trainings.get(W); return s ? (s.data.rows.find((r) => r.id === rid) || {}).posts || [] : null; };
const FILE = { name: "IMG_0002.MOV", type: "video/quicktime", size: 90e6 };
const shrinkTo = (secs, bytes = 4000) => async (file, onp) => { onp(1); return { blob: new Blob(["v".repeat(bytes)], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs, poster: new Blob(["jpg"], { type: "image/jpeg" }) }; };
const vids = () => [...idbStore.keys()].filter((k) => String(k).startsWith("vid:"));
const files = (sb) => [...sb.storage.files.keys()].map((k) => k.replace("videos/" + C + "/", ""));
const pause = (sb, on) => { const s = sb.tables.ft_clients.get(C); s.data.paused = on; bump(s); };
const flushW = async () => { fns.scheduleSave("trainings", W, 0); await settle(); };

test("R5-a (check round 5, replacing round 4's re-upload) her video note waits out a two-week pause, the coach's sweep took its files: access back, her words go alone (the policy's 7 days are over), nothing is uploaded again, and the phone's copy goes", async () => {
  const sb = server(); await asClient(sb);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };   // the signal drops right after the upload
  videoHooks.shrink = shrinkTo(24);
  const pid = addPost(W, "sq", { text: "Is my knee caving in?", file: FILE, meta: { secs: 24, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "uploaded, the note waits"); await settle();
  pause(sb, true); sb.rpcs.client_row_post = net; app.set({ offline: false }); await fns.syncDownNow(); await settle(); await flushVideos(); await settle();   // he pauses her; her signal is back: 'paused', it waits
  const waits = mine("sq").map((p) => p.q);
  const p0 = maps.trainings.get(W).rows.find((r) => r.id === "sq").posts.find((p) => p.id === pid); p0.at = p0.upAt = new Date(Date.now() - 14 * 864e5).toISOString();   // two weeks on (the phone's time of her note, and of its upload)
  for (const k of [...sb.storage.files.keys()]) if (k.includes(pid)) sb.storage.files.delete(k);   // the coach's sweep: "a file no post names", 7 days after it went up (sweepVideos)
  const ups0 = sb.log.filter((x) => x.storage === "upload").length;
  pause(sb, false); for (let i = 0; i < 3; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); }
  const stored = srv(sb, "sq").find((p) => p.id === pid), ups = sb.log.filter((x) => x.storage === "upload").length - ups0;
  console.log("    paused, waits:", JSON.stringify(waits), "| access back: stored:", !!stored, "with a video:", !!(stored && stored.video), "words:", stored && stored.text, "| uploads since:", ups, "| files:", JSON.stringify(files(sb).sort()), "| her phone's copy left:", vids().length, "| hers:", JSON.stringify(mine("sq").map((p) => [!!p.video, p.q || null])));
  assert.deepEqual([waits, !!stored, !!(stored && stored.video), stored && stored.text, ups, files(sb), vids().length, mine("sq").map((p) => [!!p.video, p.q || null])], [["send"], true, false, "Is my knee caving in?", 0, [], 0, [[false, null]]]);
  await done();
});

test("R5-b the same with nothing swept (its files still up after a week and more): her words go alone and its files are removed now", async () => {
  const sb = server(); await asClient(sb);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  videoHooks.shrink = shrinkTo(24);
  const pid = addPost(W, "sq", { text: "Heels lifting?", file: FILE, meta: { secs: 24, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "uploaded, the note waits"); await settle();
  const up = files(sb).sort();
  const p0 = maps.trainings.get(W).rows.find((r) => r.id === "sq").posts.find((p) => p.id === pid); p0.at = p0.upAt = new Date(Date.now() - 8 * 864e5).toISOString();   // her signal came back eight days on
  sb.rpcs.client_row_post = net; app.set({ offline: false }); for (let i = 0; i < 2; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); }
  const stored = srv(sb, "sq").find((p) => p.id === pid);
  console.log("    up:", JSON.stringify(up), "| stored:", !!stored, "with a video:", !!(stored && stored.video), "| files now:", JSON.stringify(files(sb)), "| her phone's copy left:", vids().length);
  assert.deepEqual([up, !!stored, !!(stored && stored.video), files(sb), vids().length], [[pid + ".jpg", pid + ".mp4"], true, false, [], 0]);
  await done();
});

test("R5-c (check round 6, R6-1: was \"goes from her phone\") a video with no words that never went up (paused at once) and waited eight days: it is not sent yet, so it goes up once access is back and is stored with its video (its 7 days from the server's stamp); the phone's copy goes", async () => {
  const sb = server(); await asClient(sb);
  let release = null; videoHooks.shrink = async (file, onp) => { await new Promise((r) => { release = r; }); return shrinkTo(24)(file, onp); };   // still being made smaller when he pauses her
  const pid = addPost(W, "sq", { file: FILE, meta: { secs: 24, w: 1080, h: 1920 } });
  await until(() => !!release, "the shrink began");
  pause(sb, true); app.set({ offline: false }); await fns.syncDownNow(); await settle();
  release(); await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "made smaller, waits to go up (paused: nothing goes up)"); await flushVideos(); await settle();
  const before = [mine("sq").map((p) => p.q), vids().length, files(sb).length];
  const p0 = maps.trainings.get(W).rows.find((r) => r.id === "sq").posts.find((p) => p.id === pid); p0.at = new Date(Date.now() - 8 * 864e5).toISOString();
  pause(sb, false); for (let i = 0; i < 2; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); }
  console.log("    paused:", JSON.stringify(before), "| access back: hers:", JSON.stringify(mine("sq")), "| stored:", srv(sb, "sq").length, "| uploads:", sb.log.filter((x) => x.storage === "upload").length, "| her phone's copy left:", vids().length);
  const st = srv(sb, "sq").find((p) => p.id === pid);
  assert.deepEqual([before, mine("sq").map((p) => [!!p.video, p.q || null]), !!(st && st.video), sb.log.filter((x) => x.storage === "upload").length, files(sb).sort(), vids().length], [[["up"], 1, 0], [[true, null]], true, 2, [pid + ".jpg", pid + ".mp4"], 0]);
  await done();
});

test("R5-d at a launch, the phone's copy of a video whose post is sent (the page ended before its copy went) or marked lost goes; a copy of a post still waiting, or of one not on the phone, stays", async () => {
  const sb = server(); await asClient(sb);
  const t = maps.trainings.get(W), r = t.rows.find((x) => x.id === "sq");
  r.posts = [{ id: "sentvid0001", at: new Date().toISOString(), by: "client", video: { secs: 9, w: 406, h: 720, type: "mp4" } }, { id: "lostvid0001", at: new Date().toISOString(), by: "client", q: "lost", video: { secs: 9, w: 406, h: 720, type: "mp4" } }, { id: "waitvid0001", at: new Date().toISOString(), by: "client", q: "up", video: { secs: 9, w: 406, h: 720, type: "mp4" } }];
  for (const id of ["sentvid0001", "lostvid0001", "waitvid0001", "elsewhere01"]) idbStore.set("vid:" + id, { blob: new Blob(["v"]), type: "mp4" });
  videosBoot(); for (let i = 0; i < 50; i++) await tick(2);
  console.log("    left:", JSON.stringify(vids().sort()));
  assert.deepEqual(vids().sort(), ["vid:elsewhere01", "vid:waitvid0001"]);
  await done();
});

test("R4-2b the same video note sent a day later (no pause, nothing swept): nothing goes up twice", async () => {
  const sb = server(); await asClient(sb);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  videoHooks.shrink = shrinkTo(24);
  const pid = addPost(W, "sq", { text: "Is my back rounding?", file: FILE, meta: { secs: 24, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "uploaded, the note waits"); await settle();
  const ups0 = sb.log.filter((x) => x.storage === "upload").length;
  sb.rpcs.client_row_post = net; app.set({ offline: false }); for (let i = 0; i < 2; i++) { await fns.syncDownNow(); await settle(); }
  const ups = sb.log.filter((x) => x.storage === "upload").length - ups0, lists = sb.log.filter((x) => x.storage === "list").length;
  console.log("    stored:", srv(sb, "sq").some((p) => p.id === pid), "| uploads after the upload:", ups, "| lists:", lists, "| her phone's copy left:", vids().length);
  assert.deepEqual([srv(sb, "sq").some((p) => p.id === pid), ups, vids().length], [true, 0, 0]);
  await done();
});
const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
