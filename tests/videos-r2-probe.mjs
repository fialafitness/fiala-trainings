// Check round 2 on v337 (lens r2data): round 1's video fixes (V-1 postsWait, V-4 'paused') where they meet, run in a process of its own
// (it installs the stand-in IndexedDB of videos-r1-idb.js). The fake rules follow supabase/client-videos.sql as it is now: 'not allowed',
// then 'paused', then "already here" (a resend answered with the stored post); the upload refused (row-level security) while paused (video_room).
// Made-up people only (Avery Sample, the coach).
import { idbStore } from "./videos-r1-idb.js";
import { test, assert, tick, runAll } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { videoHooks, addPost, deletePost, flushVideos, forgetVideos } from "../app/videos.js";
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
  sb.rpcs.client_row_post_del = async ({ p_training, p_row, p_id }) => { const s = sb.tables.ft_trainings.get(p_training); if (!s) throw P0001("not allowed"); const r = s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found"); r.postsGone = [...(r.postsGone || []).filter((g) => g !== p_id), p_id].slice(-100); r.posts = (r.posts || []).filter((p) => p.id !== p_id); bump(s); return null; };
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

test("R2D-1 her video is stored but the answer is lost; he pauses her before the resend: the post he has keeps its files", async () => {
  const sb = server(); await asClient(sb);
  videoHooks.shrink = shrinkTo(20); sb.loseNext = 1;
  const pid = addPost(W, "sq", { text: "Is my knee caving in?", file: FILE, meta: { secs: 20, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q !== "prep" && mine("sq")[0].q !== "up", "uploaded, rule called"); await settle();
  assert.deepEqual([srv(sb, "sq").map((p) => p.id), mine("sq").map((p) => p.q), files(sb).sort()], [[pid], ["send"], [pid + ".jpg", pid + ".mp4"]], "(setup) stored on the server, its answer lost: still 'send' on her phone");
  pause(sb, true);                                                            // the coach pauses her
  app.set({ offline: false }); await fns.syncDownNow(); await settle(); await flushVideos(); await settle();
  console.log("    after the pause: server posts:", JSON.stringify(srv(sb, "sq").map((p) => [p.id === pid, !!p.video])), "| files of it on the server:", JSON.stringify(files(sb)), "| her phone:", JSON.stringify(mine("sq") && mine("sq").map((p) => p.q || "sent")));
  assert.deepEqual(files(sb).sort(), [pid + ".jpg", pid + ".mp4"], "the video he already has keeps its files");
  await done();
});

test("R2D-2a her note waits (no signal) when he pauses her; signal back while paused: the note is still there when her access is back (V-1's promise)", async () => {
  const sb = server(); await asClient(sb);
  sb.setFail && null; app.set({ offline: true });
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };   // no signal for the send
  const pid = addPost(W, "sq", { text: "Lower back tight on the last set" }); await settle();
  assert.deepEqual(mine("sq").map((p) => p.q), ["send"], "(setup) her note waits");
  pause(sb, true); sb.rpcs.client_row_post = net;                              // paused; then the signal is back (still paused)
  app.set({ offline: false }); await fns.syncDownNow(); await settle(); await fns.syncDownNow(); await settle();
  console.log("    paused, signal back: workout on her phone:", maps.trainings.has(W), "| her note:", JSON.stringify(mine("sq")));
  pause(sb, false); await fns.syncDownNow(); await settle(); await fns.syncDownNow(); await settle();
  console.log("    access back: her note on her phone:", JSON.stringify(mine("sq").map((p) => [p.id === pid, p.q || "sent"])), "| on the server:", JSON.stringify(srv(sb, "sq").map((p) => p.text)));
  assert.deepEqual(srv(sb, "sq").map((p) => p.id), [pid], "her note reaches the coach once her access is back");
  await done();
});

test("R2D-2b her video waits to go up (no signal) when he pauses her; signal back while paused: the video is still there when her access is back", async () => {
  const sb = server(); await asClient(sb);
  sb.storage.fail = { op: "upload", times: 1000, message: "Failed to fetch" };
  videoHooks.shrink = shrinkTo(20);
  const pid = addPost(W, "sq", { text: "Is my back rounding?", file: FILE, meta: { secs: 20, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "waiting to go up"); await settle();
  pause(sb, true); sb.storage.fail = null;                                      // paused; signal back (still paused)
  await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); await fns.syncDownNow(); await settle();
  console.log("    paused, signal back: workout on her phone:", maps.trainings.has(W), "| her post:", JSON.stringify(mine("sq") && mine("sq").map((p) => [p.q, p.why])), "| waiting videos:", vids().length);
  pause(sb, false); await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); await fns.syncDownNow(); await settle();
  console.log("    access back: her post on her phone:", JSON.stringify(mine("sq").map((p) => [p.id === pid, p.q || "sent"])), "| on the server:", JSON.stringify(srv(sb, "sq").map((p) => p.id === pid)), "| files:", JSON.stringify(files(sb)));
  assert.deepEqual(srv(sb, "sq").map((p) => p.id), [pid], "her video reaches the coach once her access is back");
  await done();
});

test("R2D-3 she deletes a sent note with no signal; he deletes the workout; her signal comes back: the deleted workout leaves her phone", async () => {
  const sb = server(); await asClient(sb);
  const pid = addPost(W, "lp", { text: "Seat too low?" }); await settle();
  assert.deepEqual([srv(sb, "lp").map((p) => p.id), mine("lp").map((p) => p.q || "sent")], [[pid], ["sent"]], "(setup) her note is on the server");
  const del0 = sb.rpcs.client_row_post_del; sb.rpcs.client_row_post_del = async () => { throw NET(); };   // no signal
  deletePost(W, "lp", pid); await settle();
  assert.deepEqual(mine("lp").length, 0, "(setup) gone from her sheet, waiting to be sent");
  sb.tables.ft_trainings.delete(W);                                             // the coach deletes the workout
  sb.rpcs.client_row_post_del = del0; app.set({ offline: false });             // signal back: a sync first (resumeOnline), which flushes the queue after
  for (let i = 0; i < 4; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); }
  const t = maps.trainings.get(W);
  console.log("    after 4 syncs: the deleted workout on her phone:", !!t, "| postsDel:", JSON.stringify(t && t.rows.map((r) => r.postsDel || null)), "| dirty:", JSON.stringify([...maps.dirty.keys()]), "| pendingPostRows:", JSON.stringify([...maps.pendingPostRows].map(([k, v]) => [k.slice(0, 8), [...v]])));
  assert.equal(maps.trainings.has(W), false, "a workout the coach deleted leaves her phone");
  await done();
});
test("R2D-1b the same with client_row_post answering a post already here before 'paused' (the SQL fix): his post keeps its files, her phone shows it sent", async () => {
  const sb = server({ pausedAfterHere: true }); await asClient(sb);
  videoHooks.shrink = shrinkTo(20); sb.loseNext = 1;
  const pid = addPost(W, "sq", { text: "Is my knee caving in?", file: FILE, meta: { secs: 20, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q !== "prep" && mine("sq")[0].q !== "up", "uploaded, rule called"); await settle();
  pause(sb, true); app.set({ offline: false }); await fns.syncDownNow(); await settle(); await flushVideos(); await settle();
  console.log("    paused: files:", JSON.stringify(files(sb).length), "| her phone:", JSON.stringify(mine("sq") && mine("sq").map((p) => p.q || "sent")), "| waiting videos:", vids().length);
  assert.deepEqual([files(sb).length, vids().length], [2, 0], "files kept; the phone's copy goes once the server answers it has it");
  await done();
});

test("R2D-3b her note waits (no signal); he deletes the workout; her signal comes back: the workout leaves her phone, nothing of it left", async () => {
  const sb = server(); await asClient(sb);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  addPost(W, "sq", { text: "Knees hurt" }); await settle();
  sb.tables.ft_trainings.delete(W); sb.rpcs.client_row_post = net; app.set({ offline: false });
  for (let i = 0; i < 2; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); }
  console.log("    after 2 syncs: the deleted workout on her phone:", maps.trainings.has(W), "| rows still queued:", [...maps.pendingPostRows.values()].filter((v) => v.size).length, "| dirty:", maps.dirty.size);
  assert.deepEqual([maps.trainings.has(W), [...maps.pendingPostRows.values()].filter((v) => v.size).length, maps.dirty.size], [false, 0, 0]);
  await done();
});

test("R2D-2c paused with her note waiting, she signs out: the sign-out is not held (the note waits outside the save queue)", async () => {
  const sb = server(); await asClient(sb); sb.auth.signOut = async () => ({ error: null });
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  addPost(W, "sq", { text: "Lower back tight" }); await settle();
  pause(sb, true); sb.rpcs.client_row_post = net; app.set({ offline: false }); await fns.syncDownNow(); await settle();
  await fns.signOut(); await settle();
  console.log("    signed in after Sign out:", app.get().signedIn, "| dirty:", maps.dirty.size);
  assert.equal(app.get().signedIn, false, "she is signed out");
  await done();
});
test("R2D-7 Sign out with a video file removal waiting while Storage never answers (one bar of signal): the sign-out still ends (here: the coach's Delete client)", async () => {
  const sb = server(); quiet(); app.reset(); localStorage.clear(); sb.auth.signOut = async () => ({ error: null });
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", offline: false, view: { name: "clients" } });
  await fns.syncDownNow(); await settle();
  sb.storage.files.set("videos/" + C + "/a1b2c3d4e5.mp4", new Blob(["x"]));
  const from0 = sb.storage.from.bind(sb.storage); let hang = true;
  sb.storage.from = (bucket) => { const st = from0(bucket); return { ...st, list: (...a) => (hang ? new Promise(() => {}) : st.list(...a)), remove: (...a) => (hang ? new Promise(() => {}) : st.remove(...a)) }; };   // asked, never answered
  const { purgeVideos } = await import("../app/videos.js"); purgeVideos(C); await tick(20);
  const t0 = Date.now(); let over = false; fns.signOut().then(() => { over = true; });
  for (let i = 0; i < 7000 && !over; i++) await tick(10);
  console.log("    Sign out over after", Math.round((Date.now() - t0) / 1000), "s:", over, "| still signed in:", app.get().signedIn, "| status:", JSON.stringify(app.ui ? "" : ""));
  hang = false; sb.storage.from = from0;
  assert.ok(over, "the sign-out ends (signed out, or Couldn't sign out) instead of staying at Signing out...");
  for (let i = 0; i < 500 && !over; i++) await tick(10);
  quiet(); app.reset(); localStorage.clear(); idbStore.clear();
});
const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
