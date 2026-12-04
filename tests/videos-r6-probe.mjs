// Check round 6 on v337 (lens r6): round 5's tooOld / expireOld / oldGone (videos.js) and sync.js's tooOld / oldGone, where they meet the older code.
// Built on videos-r4-probe.mjs's stand-in server (its header follows). Time: a post's "at" is set back (her tap that many days ago); the sweep runs
// with Date.now moved ahead. Made-up people only.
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
import { videoHooks, addPost, deletePost, flushVideos, forgetVideos, videosBoot, sweepVideos, expired, keptUntil, mediaOf } from "../app/videos.js";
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

const DAY = 864e5, H = 36e5;
const realNow = Date.now; let shift = 0; Date.now = () => realNow() + shift;   // (only sweepVideos / expired / keptUntil read it while shifted)
const ups = (sb) => sb.log.filter((x) => x.storage === "upload").length;
const removes = (sb) => sb.log.filter((x) => x.storage === "remove").length;
const noSignalUploads = (sb, on) => { sb.storage.fail = on ? { op: "upload", times: 1e9, message: "Failed to fetch" } : null; };
const setTap = (pid, ago, upAgo) => { const p = maps.trainings.get(W).rows.find((r) => r.id === "sq").posts.find((x) => x.id === pid); p.at = new Date(realNow() - ago).toISOString(); if (upAgo != null && p.q === "send") p.upAt = new Date(realNow() - upAgo).toISOString(); };   // (upAgo: its upload landed that long ago, check round 6's upAt)
const relaunchish = async (sb, n = 2) => { app.set({ offline: false }); for (let i = 0; i < n; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); } };

test("F1a (weekly client) her video with words never went up (no signal / the app closed mid-upload); she opens the app 7 days and an hour after her tap", async () => {
  const sb = server(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  noSignalUploads(sb, true);
  const pid = addPost(W, "sq", { text: "Is my knee caving in?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "made smaller, waits to go up"); await flushVideos(); await settle();
  const before = { q: mine("sq")[0].q, phoneCopy: vids().length, uploadsTried: ups(sb) };
  setTap(pid, 7 * DAY + H); noSignalUploads(sb, false); const u0 = ups(sb);
  await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid), h = mine("sq").find((p) => p.id === pid);
  console.log("    before:", JSON.stringify(before), "| after: stored:", !!s, "with video:", !!(s && s.video), "| uploads:", ups(sb) - u0, "| her phone: video:", !!(h && h.video), "q:", h && (h.q || null), "| her phone's copy:", vids().length);
  assert.deepEqual([!!s, !!(s && s.video), ups(sb) - u0, files(sb).length, vids().length], [true, true, 2, 2, 0], "not sent yet: it goes now, with its video");
  await done();
});

test("F1b the same with no words (round 5: it went from her phone and nothing reached the coach)", async () => {
  const sb = server(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  noSignalUploads(sb, true);
  const pid = addPost(W, "sq", { file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "waits to go up"); await flushVideos(); await settle();
  setTap(pid, 7 * DAY + H); noSignalUploads(sb, false); const u0 = ups(sb);
  await relaunchish(sb);
  console.log("    stored:", srv(sb, "sq").length, "| uploads:", ups(sb) - u0, "| hers:", JSON.stringify(mine("sq")), "| her phone's copy:", vids().length);
  assert.deepEqual([srv(sb, "sq").length, !!(srv(sb, "sq")[0] || {}).video, mine("sq").length, vids().length], [1, true, 1, 0], "not sent yet: it goes now, with its video");
  await done();
});

test("F1c the other clock: her video waited 6 days 23 hours (same cause), goes up now; the server stamps it now and the sweep keeps it 7 days from that stamp (13 days 22 hours after her tap)", async () => {
  const sb = server(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  noSignalUploads(sb, true);
  const pid = addPost(W, "sq", { text: "Heels lifting?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "waits to go up"); await flushVideos(); await settle();
  const tap = realNow() - (6 * DAY + 23 * H); setTap(pid, 6 * DAY + 23 * H); noSignalUploads(sb, false);
  await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid);
  shift = 6 * DAY + 22 * H; await sweepVideos(true); const kept = files(sb).sort(); const exp = expired(mine("sq")[0]); shift = 0;
  const daysAfterTap = (Date.parse(keptUntil(s)) - tap) / DAY;
  console.log("    stored with video:", !!(s && s.video), "| server's at - her tap (h):", Math.round((Date.parse(s.at) - tap) / H), "| her sweep 6 d 22 h later (13 d 21 h after her tap): files", JSON.stringify(kept), "expired:", exp, "| kept until (days after her tap):", daysAfterTap.toFixed(2));
  assert.deepEqual([!!(s && s.video), kept.length, exp], [true, 2, false]);
  await done();
});

const signedUrls = (sb) => { const from0 = sb.storage.from.bind(sb.storage); sb.storage.from = (b) => { const st = from0(b); return { ...st, createSignedUrl: async (path) => (sb.storage.files.has(b + "/" + path) ? { data: { signedUrl: "https://files.test/" + path }, error: null } : { data: null, error: { message: "Object not found", statusCode: "404" } }) }; }; };

test("F2a a lost answer: her note with its video is stored (with its video) but the answer is lost; the phone's save is retried 7 days and a minute after her tap, before any read", async () => {
  const sb = server(); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  sb.loseNext = 1;                                                    // stored, its answer lost
  const pid = addPost(W, "sq", { text: "Ok?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => srv(sb, "sq").some((p) => p.id === pid), "stored on the server"); await settle();
  const q0 = mine("sq")[0].q;
  setTap(pid, 7 * DAY + 60e3, 7 * DAY + 60e3);                       // (the server's stamp is now: as if the rule's call itself had waited ~7 days after the upload, e.g. the page stopped between the two)
  await flushW();                                                     // the retry of the save
  await flushVideos(); await settle();
  const s = srv(sb, "sq").find((p) => p.id === pid);
  const coach = await mediaOf(C, s);
  console.log("    her phone before the retry: q", q0, "| server's post: video:", !!(s && s.video), "expired:", expired(s), "| its files:", JSON.stringify(files(sb)), "| the coach's thumbnail/video:", JSON.stringify(coach));
  assert.deepEqual([!!(s && s.video), expired(s), files(sb).length > 0], [true, false, true], "a stored video, not expired, has its files");
  await done();
});

test("F2b the same retried by a read first (the order at a launch with signal)", async () => {
  const sb = server(); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  sb.loseNext = 1;
  const pid = addPost(W, "sq", { text: "Ok?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => srv(sb, "sq").some((p) => p.id === pid), "stored on the server"); await settle();
  setTap(pid, 7 * DAY + 60e3, 7 * DAY + 60e3);
  await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid);
  console.log("    server's post: video:", !!(s && s.video), "expired:", expired(s), "| its files:", JSON.stringify(files(sb)), "| hers:", JSON.stringify(mine("sq").map((p) => [!!p.video, p.q || null])));
  assert.deepEqual([!!(s && s.video), expired(s), files(sb).length > 0], [true, false, true], "a stored video, not expired, has its files");
  await done();
});

test("F2c the 7 days pass while the rule's answer is on its way (the body had its video; the answer comes after the mark)", async () => {
  const sb = server(); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { text: "Ok?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  sb.rpcs.client_row_post = async (a) => { await new Promise((r) => setTimeout(r, 400)); return rule(a); };
  setTap(pid, 7 * DAY - 200, 7 * DAY - 200); await flushW(); await flushVideos(); await settle();
  const s = srv(sb, "sq").find((p) => p.id === pid);
  console.log("    server's post: video:", !!(s && s.video), "expired:", expired(s), "| its files:", JSON.stringify(files(sb)), "| the coach's thumbnail/video:", JSON.stringify(await mediaOf(C, s)));
  assert.deepEqual([!!(s && s.video), expired(s), files(sb).length > 0], [true, false, true], "a stored video, not expired, has its files");
  await done();
});

test("F3 (fixed) a no-words video stored with its answer lost, retried 7 days after its upload: deleted for both (the server's copy goes), its files removed", async () => {
  const sb = server(); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  sb.loseNext = 1;
  const pid = addPost(W, "sq", { file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => srv(sb, "sq").some((p) => p.id === pid), "stored on the server"); await settle();
  { const p = mine("sq")[0]; p.at = p.upAt = new Date(realNow() - 7 * DAY - 60e3).toISOString(); }
  await relaunchish(sb);
  const row = sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === "sq");
  console.log("    server's posts:", JSON.stringify(srv(sb, "sq")), "| postsGone:", JSON.stringify(row.postsGone || []), "| files:", JSON.stringify(files(sb)), "| hers:", JSON.stringify(mine("sq")), "| her phone's copy:", vids().length);
  assert.deepEqual([srv(sb, "sq").length, (row.postsGone || []).includes(pid), files(sb), mine("sq").length, vids().length], [0, true, [], 0, 0]);
  await done();
});

test("F4 (fixed) her note with a video up but its words held by a pause, 7 days after the upload: 'paused' says the server does not hold it, so its files go now; access back, her words go alone", async () => {
  const sb = server(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  pause(sb, true); await fns.syncDownNow(); await settle();
  const rule = sb.rpcs.client_row_post; let calls = 0; sb.rpcs.client_row_post = async (a) => { calls++; return rule(a); };
  sb.storage.from = ((f0) => (b) => { const st = f0(b); return st; })(sb.storage.from.bind(sb.storage));
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  pause(sb, false); await fns.syncDownNow(); await settle();
  const pid = addPost(W, "sq", { text: "Knees ok?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  pause(sb, true); sb.rpcs.client_row_post = net;
  { const p = mine("sq")[0]; p.at = p.upAt = new Date(realNow() - 7 * DAY - H).toISOString(); }
  await relaunchish(sb);
  const whilePaused = { files: files(sb).length, hers: mine("sq").map((p) => [!!p.video, p.q || null, !!p.old]), copy: vids().length };
  pause(sb, false); await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid);
  console.log("    while paused:", JSON.stringify(whilePaused), "| access back: stored:", !!s, "video:", !!(s && s.video), "words:", s && s.text, "| files:", JSON.stringify(files(sb)), "| hers:", JSON.stringify(mine("sq").map((p) => [!!p.video, p.q || null])));
  assert.deepEqual([whilePaused, !!s, !!(s && s.video), files(sb), mine("sq").map((p) => [!!p.video, p.q || null])], [{ files: 0, hers: [[false, "send", false]], copy: 0 }, true, false, [], [[false, null]]]);
  await done();
});

test("F5 (fixed) the coach's view of F1a's video, delivered late: it plays (both files there), kept until 7 days after the server's stamp", async () => {
  const sb = server(); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  noSignalUploads(sb, true);
  const pid = addPost(W, "sq", { text: "Is my knee caving in?", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "waits to go up"); await flushVideos(); await settle();
  setTap(pid, 7 * DAY + H); noSignalUploads(sb, false);
  await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid); const m = await mediaOf(C, s);
  console.log("    stored:", JSON.stringify(s), "| the coach's thumbnail/video:", JSON.stringify(m));
  assert.ok(s && s.video && m.poster && m.src, "it plays");
  await done();
});

test("F6 (fixed) two notes with videos up on one exercise, both held by a pause past 7 days from their uploads: both videos' files go", async () => {
  const sb = server(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const a = addPost(W, "sq", { text: "First", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "first up"); await settle();
  const b = addPost(W, "sq", { text: "Second", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[1] && mine("sq")[1].q === "send", "second up"); await settle();
  pause(sb, true); sb.rpcs.client_row_post = net;
  for (const p of mine("sq")) p.at = p.upAt = new Date(realNow() - 7 * DAY - H).toISOString();
  await relaunchish(sb);
  console.log("    while paused: files:", JSON.stringify(files(sb)), "| hers:", JSON.stringify(mine("sq").map((p) => [p.text, !!p.video, p.q || null, !!p.old])));
  assert.deepEqual([files(sb), mine("sq").map((p) => [!!p.video, p.q || null, !!p.old])], [[], [[false, "send", false], [false, "send", false]]]);
  await done();
});

test("F7 (fixed) her Delete of a note whose too-old video was taken off (its words still waiting): its files go and the deletion goes to the server", async () => {
  const sb = server(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { text: "Delete me", file: FILE, meta: { secs: 40, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  { const p = mine("sq")[0]; p.at = p.upAt = new Date(realNow() - 7 * DAY - H).toISOString(); }
  await flushVideos(); await settle();
  const marked = mine("sq").map((p) => [!!p.video, p.q || null, p.old || null]);
  sb.storage.fail = { op: "remove", times: 1e9, message: "Failed to fetch" }; await flushVideos(); await settle();   // (no signal for the removal yet)
  deletePost(W, "sq", pid); sb.storage.fail = null; sb.rpcs.client_row_post = net; await flushW(); await flushVideos(); await settle();
  const row = sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === "sq");
  console.log("    marked:", JSON.stringify(marked), "| after her Delete: files:", JSON.stringify(files(sb)), "| postsGone:", JSON.stringify(row.postsGone || []), "| hers:", JSON.stringify(mine("sq")));
  assert.deepEqual([marked, files(sb), (row.postsGone || []).includes(pid), mine("sq").length], [[[false, "send", "mp4"]], [], true, 0]);
  await done();
});

const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
