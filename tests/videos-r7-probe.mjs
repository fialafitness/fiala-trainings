// Check round 7 on v337 (lens r7): round 6's fixes (R6-1 upAt / tooOld; R6-2 `old`, expireOld, oldGone, sync.js's posts loop) where they meet
// older code. Built on videos-r6-probe.mjs's stand-in server (its harness follows unchanged), with two changes that follow client-videos.sql
// (checked on PGlite: SP/rev/r7/pg/r7-sql.mjs): a body with neither words nor a video is refused ('empty post') before anything else, even for a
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

test("T1 upAt: on the post in the queue and the device copy, back after a relaunch; never in a body sent, on the server's copy or on hers once stored", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  await fns.localBackend.loadDb();                                     // the device database, as at a launch
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { text: "Knee ok?", file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle(); await tick(300);
  const up = mine("sq")[0].upAt;
  const qd = JSON.parse(localStorage.getItem("fiala.pending.v1") || "{}"), qr = (qd.recs || []).find((e) => e[0] === "trainings/" + W);
  const inQueue = qr ? (postIn(qr[1], "sq", pid) || {}).upAt : "no rec";
  const dev = idbStore.get("fiala.trainings.v1") || JSON.parse(localStorage.getItem("fiala.trainings.v1") || "null");
  const inCopy = dev ? JSON.stringify(dev).includes('"upAt":"' + up + '"') : "no copy";
  const q = localStorage.getItem("fiala.pending.v1"), ls = localStorage.getItem("fiala.trainings.v1");
  quiet(); app.reset(); localStorage.clear(); if (q) localStorage.setItem("fiala.pending.v1", q); if (ls) localStorage.setItem("fiala.trainings.v1", ls);   // relaunch: only the device copy and the queue are left
  fns.localBackend.load(); await fns.localBackend.loadDb(); fns.restorePending();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  const back = mine("sq")[0] ? [mine("sq")[0].q, mine("sq")[0].upAt === up] : null;
  sb.rpcs.client_row_post = rule; await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid), h = mine("sq").find((p) => p.id === pid);
  console.log("    upAt set:", !!up, "| in the queue:", inQueue === up, "| in the device copy:", inCopy, "| after a relaunch [q, same upAt]:", JSON.stringify(back), "| bodies sent:", JSON.stringify(bodies(sb, pid)), "| server's keys:", s && Object.keys(s).sort().join(","), "| hers:", h && Object.keys(h).sort().join(","));
  assert.deepEqual([!!up, inQueue === up, inCopy, back, [...new Set(bodies(sb, pid))], s && Object.keys(s).sort().join(","), h && Object.keys(h).sort().join(",")], [true, true, true, ["send", true], ["id,text,video"], "at,by,id,text,video", "at,by,id,text,video"]);
  await done();
});

test("T1b `old`: a waiting post marked old (its video up 7 days and an hour ago) keeps the mark through the queue and a relaunch; its body is words only; the server's copy and hers carry neither old nor upAt", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40); await fns.localBackend.loadDb();
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { text: "Hips?", file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  backAt(pid, "sq", 7 * DAY + H); await flushVideos(); await settle(); await tick(300);
  const marked = mine("sq").map((p) => [!!p.video, p.q, p.old || null]);
  const qd = JSON.parse(localStorage.getItem("fiala.pending.v1") || "{}"), qr = (qd.recs || []).find((e) => e[0] === "trainings/" + W);
  const inQueue = qr ? (postIn(qr[1], "sq", pid) || {}).old : "no rec";
  const q = localStorage.getItem("fiala.pending.v1"), ls = localStorage.getItem("fiala.trainings.v1");
  quiet(); app.reset(); localStorage.clear(); if (q) localStorage.setItem("fiala.pending.v1", q); if (ls) localStorage.setItem("fiala.trainings.v1", ls);
  fns.localBackend.load(); await fns.localBackend.loadDb(); fns.restorePending();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  const back = mine("sq").map((p) => [!!p.video, p.q, p.old || null]);
  sb.rpcs.client_row_post = rule; await relaunchish(sb);
  const s = srv(sb, "sq").find((p) => p.id === pid), h = mine("sq").find((p) => p.id === pid);
  console.log("    marked:", JSON.stringify(marked), "| in the queue:", inQueue, "| after a relaunch:", JSON.stringify(back), "| bodies:", JSON.stringify(bodies(sb, pid)), "| server's:", JSON.stringify(s), "| hers:", JSON.stringify(h), "| files:", JSON.stringify(files(sb)));
  assert.deepEqual([marked, inQueue, back, bodies(sb, pid).slice(-1)[0], s && Object.keys(s).sort().join(","), h && Object.keys(h).sort().join(","), files(sb)], [[[false, "send", "mp4"]], "mp4", [[false, "send", "mp4"]], "id,text", "at,by,id,text", "at,by,id,text", []]);
  await done();
});

test("T2 paused: on one exercise a note whose video went up 7 days and an hour ago, then one whose video went up today; her Delete of a sent note on the next exercise. Old files go, the new one waits with its video, the Delete goes, nothing loops; access back, both go", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const note = addPost(W, "lp", { text: "Leg press felt easy" }); await settle();
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const b = addPost(W, "sq", { text: "B: knees?", file: FILE, meta: META }); await until(() => (mine("sq").find((p) => p.id === b) || {}).q === "send", "B up"); await settle();
  const a = addPost(W, "sq", { text: "A: depth?", file: FILE, meta: META }); await until(() => (mine("sq").find((p) => p.id === a) || {}).q === "send", "A up"); await settle();
  backAt(b, "sq", 7 * DAY + H);
  pause(sb, true); sb.rpcs.client_row_post = rule;
  deletePost(W, "lp", note);
  const c0 = sb.log.filter((x) => x.rpc === "client_row_post").length;
  await relaunchish(sb, 3); await tick(1500); await settle();
  const c1 = sb.log.filter((x) => x.rpc === "client_row_post").length;
  const row = sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === "lp");
  const paused = { files: files(sb).sort(), hers: mine("sq").map((p) => [p.text.slice(0, 1), !!p.video, p.q || null, !!p.old]), lpServer: [(row.posts || []).length, (row.postsGone || []).includes(note)], calls: c1 - c0 };
  pause(sb, false); await relaunchish(sb, 2);
  const sB = srv(sb, "sq").find((p) => p.id === b), sA = srv(sb, "sq").find((p) => p.id === a);
  console.log("    paused:", JSON.stringify(paused), "| access back: B stored video:", !!(sB && sB.video), "A stored video:", !!(sA && sA.video), "| files:", JSON.stringify(files(sb).sort()), "| hers:", JSON.stringify(mine("sq").map((p) => [p.text.slice(0, 1), !!p.video, p.q || null])));
  assert.deepEqual([paused.files, paused.hers, paused.lpServer, paused.calls <= 8], [[a + ".jpg", a + ".mp4"], [["B", false, "send", false], ["A", true, "send", false]], [0, true], true]);
  assert.deepEqual([!!(sB && !sB.video), !!(sA && sA.video), files(sb).sort()], [true, true, [a + ".jpg", a + ".mp4"]]);
  await done();
});

test("T2b paused, the other order: a note without a video waits first on the exercise, then a note whose video went up 7 days and an hour ago: the first 'paused' stops the exercise (R3-1), so that video's files are left to the coach's sweep (a file no post names, 7 days after it went up)", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const n = addPost(W, "sq", { text: "N: sore today" }); await settle();
  const b = addPost(W, "sq", { text: "B: knees?", file: FILE, meta: META }); await until(() => (mine("sq").find((p) => p.id === b) || {}).q === "send", "B up"); await settle();
  backAt(b, "sq", 7 * DAY + H); pause(sb, true); sb.rpcs.client_row_post = rule;
  await relaunchish(sb, 2);
  const paused = { files: files(sb).length, hers: mine("sq").map((p) => [p.text.slice(0, 1), !!p.video, p.q || null, p.old || null]) };
  quiet(); await forgetVideos(); app.reset(); localStorage.clear(); idbStore.clear();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null });
  await fns.syncDownNow(); await settle(); await sweepVideos(true);
  console.log("    paused: files:", paused.files, "| hers:", JSON.stringify(paused.hers), "| the coach's next sweep: files:", JSON.stringify(files(sb)));
  assert.deepEqual([paused.files, paused.hers, files(sb)], [2, [["N", false, "send", null], ["B", false, "send", "mp4"]], []]);
  await done();
});

test("T3 a no-words video stored with its video (its answer lost) after its words... its rule call waited days; 7 days and a minute after its upload a save runs before the next pass (she logs a set, or her signal comes back): what the coach and she see", async () => {
  made.clear(); const sb = srv7(); signedUrls(sb); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  sb.rpcs.client_row_post = rule; sb.loseNext = 1; await flushW();     // the rule's call lands (stored with its video), its answer is lost
  const stored0 = srv(sb, "sq").find((p) => p.id === pid);
  stored0.at = new Date(realNow() - 4 * DAY).toISOString();            // the server stamped it 4 days ago (its call had waited 3 days after the upload)
  backAt(pid, "sq", 7 * DAY + 60e3);                                   // her upload landed 7 days and a minute ago
  await flushW();                                                      // a save of this workout before the next pass (expireOld has not run since the mark)
  const s = srv(sb, "sq").find((p) => p.id === pid), coach = s ? await mediaOf(C, s) : null;
  const afterSave = { hers: mine("sq").map((p) => [!!p.video, p.q || null]), server: s ? [!!s.video, expired(s)] : null, files: files(sb), coach };
  await fns.syncDownNow(); await settle(); await flushVideos(); await settle();
  const h = mine("sq").find((p) => p.id === pid), hm = h ? await mediaOf(C, h) : null;
  const row = sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === "sq");
  console.log("    after the save:", JSON.stringify(afterSave), "| bodies:", JSON.stringify(bodies(sb, pid)), "| after the next read and pass: hers:", JSON.stringify(h), "her card's media:", JSON.stringify(hm), "| server's:", JSON.stringify(srv(sb, "sq")), "postsGone:", JSON.stringify(row.postsGone || []), "| files:", JSON.stringify(files(sb)));
  const broken = !!(srv(sb, "sq").find((p) => p.id === pid && p.video && !expired(p))) && files(sb).length === 0;
  assert.equal(broken, false, "a post the server shows with a video has its files");
  assert.deepEqual([srv(sb, "sq").length, (row.postsGone || []).includes(pid), files(sb), mine("sq").length], [0, true, [], 0], "deleted for both, as round 6's F3");
  await done();
});

test("T4 her note whose video went up 7 days and an hour ago: its words are stored (answer lost), then her phone never asks again (another account signs in on it); the coach's sweep a day later and six days later", async () => {
  made.clear(); const sb = srv7(); await asClient(sb); videoHooks.shrink = shrinkTo(40);
  const rule = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { text: "Back rounding?", file: FILE, meta: META });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "send", "up, the rule waits"); await settle();
  backAt(pid, "sq", 7 * DAY + H);
  sb.rpcs.client_row_post = rule; sb.loseNext = 1; await flushVideos(); await settle();   // marked old; its words go alone; stored, the answer lost
  const s = srv(sb, "sq").find((p) => p.id === pid);
  const mid = { stored: s ? [!!s.text, !!s.video] : null, hers: mine("sq").map((p) => [p.q || null, p.old || null]), files: files(sb).length };
  quiet(); await forgetVideos(); app.reset(); localStorage.clear(); idbStore.clear();   // her queue is gone (another account on the phone; or the app removed)
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null });
  await fns.syncDownNow(); await settle();
  shift = 1 * DAY; await sweepVideos(true); const day1 = files(sb).length;
  shift = 6 * DAY + 2 * H; await sweepVideos(true); const day6 = files(sb).length;
  shift = 7 * DAY + 2 * H; await sweepVideos(true); const day7 = files(sb).length; shift = 0;
  console.log("    stored [words, video]:", JSON.stringify(mid.stored), "| hers:", JSON.stringify(mid.hers), "| files then:", mid.files, "| the coach's sweep: 1 day on (8 d 1 h after the upload):", day1, "| 6 d 2 h on (13 d 3 h):", day6, "| 7 d 2 h on (14 d 3 h):", day7);
  assert.deepEqual([mid.stored, mid.files, day1], [[true, false], 2, 0], "files 7 days after their upload that no post's video names go at the next sweep");
  await done();
});

const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
