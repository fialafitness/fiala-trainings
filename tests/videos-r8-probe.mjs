// Check round 8 on v337 (lens r8): round 7's two lines (R7-1: sync.js leaves a too-old video with no words to expireOld; R7-2: sweepVideos
// removes a file whose stored post names no video 7 days after it went up) where they meet older code. The harness is videos-r7-probe.mjs's
// (its stand-in rule refuses an empty body first, as client-videos.sql does; Storage lists files with their created_at). Made-up people only.
// post the server already holds; and Storage lists folders and files with their created_at (the coach's sweep). Made-up people only.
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

// ---------- round 7's additions ----------
import { kvGet } from "../app/sync.js";
const made = new Map();                                                // "videos/<path>" -> when it landed (Storage's created_at)
const srv7 = (opts) => {
  const sb = server(opts); const rule = sb.rpcs.client_row_post;
  sb.rpcs.client_row_post = async (a) => { const pp = (a && a.p_post) || {}; if (!String(pp.text || "").trim() && !pp.video) throw P0001("empty post"); return rule(a); };   // as the SQL: 'empty post' first
  const from1 = sb.storage.from.bind(sb.storage);
  sb.storage.from = (b) => { const st = from1(b); return { ...st,
    upload: async (path, body, o) => { const r = await st.upload(path, body, o); if (!r.error && !made.has(b + "/" + path)) made.set(b + "/" + path, realNow()); return r; },
    list: async (prefix) => { const all = [...sb.storage.files.keys()].filter((k) => k.startsWith(b + "/")).map((k) => k.slice(b.length + 1));
      if (!prefix) return { data: [...new Set(all.map((k) => k.split("/")[0]))].map((name) => ({ name, id: null })), error: null };
      return { data: all.filter((k) => k.startsWith(prefix + "/")).map((k) => ({ name: k.slice(prefix.length + 1), id: k, created_at: new Date(made.get(b + "/" + k) || realNow()).toISOString() })), error: null }; } }; };
  return sb;
};
const META = { secs: 40, w: 1080, h: 1920 };
const signedUrls = (sb) => { const from0 = sb.storage.from.bind(sb.storage); sb.storage.from = (b) => { const st = from0(b); return { ...st, createSignedUrl: async (path) => (sb.storage.files.has(b + "/" + path) ? { data: { signedUrl: "https://files.test/" + path }, error: null } : { data: null, error: { message: "Object not found", statusCode: "404" } }) }; }; };
const bodies = (sb, pid) => sb.log.filter((x) => x.rpc === "client_row_post" && x.args.p_post && x.args.p_post.id === pid).map((x) => Object.keys(x.args.p_post).sort().join(","));
const postIn = (rec, rid, pid) => (((rec && rec.rows) || []).find((r) => r && r.id === rid) || { posts: [] }).posts?.find((p) => p && p.id === pid) || null;
const backAt = (pid, rid, ago) => { const p = maps.trainings.get(W).rows.find((r) => r.id === rid).posts.find((x) => x.id === pid); p.at = p.upAt = new Date(realNow() - ago).toISOString(); for (const e of ["jpg", "mp4"]) if (made.has("videos/" + C + "/" + pid + "." + e)) made.set("videos/" + C + "/" + pid + "." + e, realNow() - ago); };

// ---------- round 8 ----------
const gate = (sb) => { let open = null, hold = null; const g = { pid: null, waiting: false, release: () => { if (open) open(); } }; const from2 = sb.storage.from.bind(sb.storage);
  sb.storage.from = (b) => { const st = from2(b); return { ...st, upload: async (path, body, o) => { if (g.pid && String(path).endsWith(g.pid + ".mp4")) { g.waiting = true; hold = hold || new Promise((r) => { open = r; }); await hold; g.waiting = false; } return st.upload(path, body, o); } }; };
  return g; };
const logSet = (sb) => { sb.rpcs.client_log_set = async ({ p_training, p_row, p_weights, p_reps, p_sets_done, p_done, p_seq }) => { const s = sb.tables.ft_trainings.get(p_training); if (!s) throw P0001("not allowed"); const r = s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found"); Object.assign(r, { weights: p_weights, repsDone: p_reps, setsDone: p_sets_done, done: p_done }); bump(s); return p_seq; }; };
const logOne = (rid) => { const r = maps.trainings.get(W).rows.find((x) => x.id === rid); r.weights = ["100"]; r.repsDone = ["8"]; r.setsDone = 1; if (!maps.pendingWeightRows.has(W)) maps.pendingWeightRows.set(W, new Set()); maps.pendingWeightRows.get(W).add(rid); };   // she logs a set (as the card does)
const empty = (sb, pid) => bodies(sb, pid).filter((b) => b === "id").length;
const rpcs = (sb, name) => sb.log.filter((x) => x.rpc === name).length;
const asCoach = async (sb) => { quiet(); await forgetVideos(); app.reset(); localStorage.clear(); idbStore.clear();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null });
  await fns.syncDownNow(); await settle(); };

test("S1 R7-1 at a Sign out: a no-words video up 7 days and a minute ago, its rule call still waiting; she logs a set and taps Sign out before any pass. The sign-out is not held; nothing empty is sent; its files: the server does not hold the post, so the coach's next sweep", async () => {
  made.clear(); const sb = srv7(); sb.auth.signOut = async () => ({ error: null }); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  backAt(pid, "sq", 7 * DAY + 60e3); sb.rpcs.client_row_post = rule;
  logSet(sb); logOne("lp"); fns.scheduleSave("trainings", W, 500);   // she logs a set
  const c0 = rpcs(sb, "client_row_post");
  await fns.signOut(); await settle();
  const out = { signedIn: app.get().signedIn, records: maps.trainings.size, rowPostCalls: rpcs(sb, "client_row_post") - c0, empty: empty(sb, pid), logged: (sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "lp").weights || [])[0] || null, server: srv(sb, "sq").map((p) => p.id === pid), files: files(sb).length };
  await asCoach(sb); await sweepVideos(true);
  console.log("    after her Sign out:", JSON.stringify(out), "| the coach's next sweep: files:", JSON.stringify(files(sb)));
  assert.deepEqual([out.signedIn, out.records, out.rowPostCalls, out.empty, out.logged, out.server, out.files, files(sb)], [false, 0, 0, 0, "100", [], 2, []]);
  await done();
});

test("S1b R7-1 at a Sign out when the server already holds that no-words video WITH its video (its answer lost, stamped 4 days ago): the post stays for the coach, plays, and its files go 7 days after its own stamp", async () => {
  made.clear(); const sb = srv7(); sb.auth.signOut = async () => ({ error: null }); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  sb.rpcs.client_row_post = rule; sb.loseNext = 1; await flushW();
  srv(sb, "sq").find((p) => p.id === pid).at = new Date(realNow() - 4 * DAY).toISOString();
  backAt(pid, "sq", 7 * DAY + 60e3);
  fns.scheduleSave("trainings", W, 500);
  await fns.signOut(); await settle();
  const out = { signedIn: app.get().signedIn, empty: empty(sb, pid), server: srv(sb, "sq").map((p) => [p.id === pid, !!p.video]), files: files(sb).length };
  sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "sq").played = { [pid]: srv(sb, "sq").find((p) => p.id === pid).at };   // (v338: the coach played it as it was stamped: its 7 days run from then)
  await asCoach(sb); const s = srv(sb, "sq").find((p) => p.id === pid), m = s ? await mediaOf(C, s) : null;
  shift = 1 * DAY; await sweepVideos(true); const d1 = files(sb).length;
  shift = 3 * DAY + H; await sweepVideos(true); const d3 = files(sb).length; shift = 0;
  console.log("    after her Sign out:", JSON.stringify(out), "| the coach plays it:", !!(m && m.src), "| his sweep 1 day on (its stamp + 5 d):", d1, "| 3 d 1 h on (its stamp + 7 d 1 h):", d3);
  assert.deepEqual([out.signedIn, out.empty, out.server, out.files, !!(m && m.src), d1, d3], [false, 0, [[true, true]], 2, true, 2, 0]);
  await done();
});

test("S2 R7-1 while the pass is busy: another video going up (a slow upload) when the first no-words video turns 7 days old; she logs a set (the save skips it), a sync comes; once the upload ends the same pass deletes it for both, with no empty body and no save loop", async () => {
  made.clear(); const sb = srv7(); const g = gate(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const a = addPost(W, "sq", { file: FILE, meta: META });
  await until(() => (mine("sq").find((p) => p.id === a) || {}).q === "send", "A up, the rule waits"); await settle();
  sb.rpcs.client_row_post = rule;
  const b = await (async () => { g.pid = "__"; const id = addPost(W, "sq", { text: "B: depth?", file: FILE, meta: META }); g.pid = id; return id; })();
  await until(() => g.waiting, "B's upload hangs");
  backAt(a, "sq", 7 * DAY + 60e3);                                       // the mark passes while B goes up
  logSet(sb); logOne("lp"); await flushW();
  const mid = { hers: mine("sq").map((p) => [p.id === a ? "A" : "B", p.q || null, !!p.video]), dirty: maps.dirty.size, queued: [...(maps.pendingPostRows.get(W) || [])], emptyA: empty(sb, a), logged: (sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "lp").weights || [])[0] || null };
  const s0 = sb.log.filter((x) => x.rpc).length;
  await fns.syncDownNow(); await settle(); await tick(200);
  const during = sb.log.filter((x) => x.rpc).length - s0;
  g.release(); await until(() => !mine("sq").some((p) => p.id === a) && (mine("sq").find((p) => p.id === b) || {}).q === undefined, "A gone and B sent"); await settle(); await tick(300); await settle();
  const row = sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "sq");
  const end = { server: (row.posts || []).map((p) => [p.id === a ? "A" : "B", !!p.video]), gone: (row.postsGone || []).includes(a), files: files(sb).map((f) => (f.startsWith(a) ? "A" : "B") + f.slice(f.indexOf("."))).sort(), emptyA: empty(sb, a), dirty: maps.dirty.size, queued: (maps.pendingPostRows.get(W) || new Set()).size };
  console.log("    the save during the pass:", JSON.stringify(mid), "| calls during the hung pass (a sync):", during, "| at the end:", JSON.stringify(end));
  assert.deepEqual([mid.hers, mid.dirty, mid.emptyA, mid.logged, end.server, end.gone, end.files, end.emptyA, end.dirty, end.queued], [[["A", "send", true], ["B", "up", true]], 0, 0, "100", [["B", true]], true, ["B.jpg", "B.mp4"], 0, 0, 0]);
  assert.ok(during <= 4, "a sync during the hung pass made " + during + " calls");
  await done();
});

test("S3 R7-1 on a workout the coach deleted: her no-words video up 7 days and a minute ago waits there (it holds the workout on her phone); the next sync sends it as her deletion, its files go, the workout leaves her phone", async () => {
  made.clear(); const sb = srv7({ keptDel: true }); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  backAt(pid, "sq", 7 * DAY + 60e3); sb.rpcs.client_row_post = rule;
  sb.tables.ft_trainings.delete(W);                                     // the coach deletes the workout
  await relaunchish(sb, 3);
  console.log("    empty bodies:", empty(sb, pid), "| dels:", rpcs(sb, "client_row_post_del"), "| files:", JSON.stringify(files(sb)), "| on her phone:", maps.trainings.has(W), "| queued:", (maps.pendingPostRows.get(W) || new Set()).size);
  assert.deepEqual([empty(sb, pid), rpcs(sb, "client_row_post_del") >= 1, files(sb), maps.trainings.has(W)], [0, true, [], false]);
  await done();
});

test("S4 R7-1 for a paused client: her no-words video up 7 days and a minute ago; paused, the pass deletes it (her Delete goes while paused), its files go", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  backAt(pid, "sq", 7 * DAY + 60e3); sb.rpcs.client_row_post = rule; pause(sb, true);
  await relaunchish(sb, 2);
  const row = sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "sq");
  console.log("    empty bodies:", empty(sb, pid), "| postsGone:", (row.postsGone || []).includes(pid), "| files:", JSON.stringify(files(sb)), "| hers:", JSON.stringify(mine("sq")));
  assert.deepEqual([empty(sb, pid), (row.postsGone || []).includes(pid), files(sb), (mine("sq") || []).length], [0, true, [], 0]);
  await done();
});

test("S5 R7-2 a post stored WITH its video whose words waited 3 days after its upload: her sweep and the coach's keep its files until its own stamp + 7 days (not 7 days after the upload)", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const a = addPost(W, "sq", { text: "A: knees?", file: FILE, meta: META });
  await until(() => (mine("sq").find((p) => p.id === a) || {}).q === "send", "A up"); await settle();
  backAt(a, "sq", 3 * DAY);                                              // went up 3 days ago, its words waited
  sb.rpcs.client_row_post = rule; await flushW();
  sb.tables.ft_trainings.get(W).data.rows.find((x) => x.id === "sq").played = { [a]: srv(sb, "sq").find((p) => p.id === a).at }; await fns.syncDownNow(); await settle();   // (v338: the coach played it as it was stamped)
  const sA = srv(sb, "sq").find((p) => p.id === a), hA = mine("sq").find((p) => p.id === a);
  const st = [!!(sA && sA.video), !!(hA && hA.video && !hA.q)];
  shift = 4 * DAY + H; await sweepVideos(true); const hers4 = files(sb).length; shift = 0;   // 7 d 1 h after the upload, 4 d 1 h after its stamp
  await asCoach(sb);
  shift = 4 * DAY + H; await sweepVideos(true); const his4 = files(sb).length;
  shift = 7 * DAY + H; await sweepVideos(true); const his7 = files(sb).length; shift = 0;
  console.log("    stored with its video [server, hers]:", JSON.stringify(st), "| her sweep at upload + 7 d 1 h:", hers4, "| his at upload + 7 d 1 h:", his4, "| his at its stamp + 7 d 1 h:", his7);
  assert.deepEqual([st, hers4, his4, his7], [[true, true], 2, 2, 0]);
  await done();
});

const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
