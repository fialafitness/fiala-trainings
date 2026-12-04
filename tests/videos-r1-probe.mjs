// Form videos, check round 1 of v337 (V-1 to V-3), run in a process of its own (tests/videos-r1.test.js runs it): it installs a stand-in IndexedDB (videos-r1-idb.js) so the videos waiting on the phone ("vid:<post id>") can be read, which must never reach the other test files (they share one app and run without a database).
// Review round 1 on v337, lens "videos": probes of the client's form-video queue. Made-up people only (Avery Sample, the coach).
import { idbStore } from "./videos-r1-idb.js";
import { test, assert, tick, runAll } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { videoHooks, addPost, flushVideos, forgetVideos, purgeVideos } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };
const C = "7b2e4d6f-1111-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-2222-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legs = () => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press")] });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T19:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const server = ({ rules = true } = {}) => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, legs(), { client_id: C });
  sb.rpcs.client_my_data = async () => { const me = JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)); return { clients: [{ id: C, data: me }], trainings: me.paused ? [] : [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) }; };   // paused: no workouts (client-pause.sql)
  if (rules) {
    sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {
      const s = sb.tables.ft_trainings.get(p_training); if (!s) throw P0001("not allowed"); const r = s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
      const text = String(p_post.text || "").trim(), v = p_post.video;
      r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
      if ((r.postsGone || []).includes(p_post.id)) throw P0001("post deleted");
      const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(text ? { text } : {}), ...(v ? { video: { secs: Math.round(v.secs * 10) / 10, w: v.w, h: v.h, type: v.type } } : {}) };
      r.posts.push(p); bump(s); return p;
    };
    sb.rpcs.client_row_post_del = async ({ p_training, p_row, p_id }) => { const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found"); r.postsGone = [...(r.postsGone || []).filter((g) => g !== p_id), p_id].slice(-100); r.posts = (r.posts || []).filter((p) => p.id !== p_id); bump(s); return null; };
  }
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
const FILE = { name: "IMG_0002.MOV", type: "video/quicktime", size: 90e6 };
const shrinkTo = (secs, bytes = 4000) => async (file, onp) => { onp(1); return { blob: new Blob(["v".repeat(bytes)], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs, poster: new Blob(["jpg"], { type: "image/jpeg" }) }; };
const safe = (f) => async () => { try { await f(); } finally { await done(); } };
const vids = () => [...idbStore.keys()].filter((k) => String(k).startsWith("vid:"));

test("RV-1 her access paused while a video waits to go up: the workout and her post stay on her phone until the post goes or is refused, never lost on the way", async () => {
  const sb = server(); await asClient(sb);
  sb.storage.fail = { op: "upload", times: 1000, message: "Failed to fetch" };   // no signal for the upload
  videoHooks.shrink = shrinkTo(20);
  const pid = addPost(W, "sq", { text: "Is my back rounding here?", file: FILE, meta: { secs: 20, w: 1080, h: 1920 } });
  await until(() => mine("sq")[0] && mine("sq")[0].q === "up", "waiting to go up"); await settle();
  assert.deepEqual(vids(), ["vid:" + pid], "(setup) the video waits in the phone's database");
  const s = sb.tables.ft_clients.get(C); s.data.paused = true; bump(s);     // the coach pauses her access
  await fns.syncDownNow(); await settle();
  console.log("    paused: workout on her phone:", maps.trainings.has(W), "| waiting videos in the database:", vids().length);
  s.data.paused = false; bump(s); sb.storage.fail = null;                  // access back, signal back
  await fns.syncDownNow(); await settle(); await flushVideos(); await settle();
  console.log("    back: her posts on Back squat:", JSON.stringify(mine("sq")), "| server posts:", JSON.stringify(sb.tables.ft_trainings.get(W).data.rows[0].posts || []), "| files:", [...sb.storage.files.keys()].length, "| waiting videos in the database:", vids().length);
  assert.equal(mine("sq").length, 1, "her post (words and video) is still on her phone once the workout is back");
  assert.equal(vids().length, 0, "no video copy left behind in the phone's database");
  await done();
});

test("RV-1b the coach deletes the workout while her video waits to go up: once its send is refused, the phone's copy of the video goes too", async () => {
  const sb = server(); await asClient(sb);
  sb.storage.fail = { op: "upload", times: 1000, message: "Failed to fetch" };
  videoHooks.shrink = shrinkTo(15);
  const pid = addPost(W, "lp", { file: FILE, meta: { secs: 15, w: 1080, h: 1920 } });
  await until(() => mine("lp")[0] && mine("lp")[0].q === "up", "waiting to go up"); await settle();
  sb.tables.ft_trainings.delete(W);                                        // his Delete
  sb.storage.fail = null;
  await fns.syncDownNow(); await settle(); await flushVideos(); await settle();
  console.log("    workout on her phone:", maps.trainings.has(W), "| waiting videos in the database:", JSON.stringify(vids()), "| files on the server:", JSON.stringify([...sb.storage.files.keys()]));
  assert.deepEqual(vids(), [], "the video copy of a post that can never go is removed from the phone");
  await fns.syncDownNow(); await settle();
  assert.deepEqual([maps.trainings.has(W), [...sb.storage.files.keys()]], [false, []], "the deleted workout leaves her phone, and no file of it stays in Storage");
  await done();
});

test("RV-2 before client-videos.sql is run (PGRST202), a workout with her note waiting still takes the coach's changes, her note still waiting", async () => {
  const sb = server({ rules: false }); await asClient(sb);
  const pid = addPost(W, "sq", { text: "Knee caved on rep 6" }); await settle();
  assert.equal(app.get().postMissing, true, "(setup) the rule is missing");
  const s = sb.tables.ft_trainings.get(W); s.data.title = "Legs A"; s.data.rows.push(ex("rdl", "3", "Romanian deadlift")); bump(s);   // the coach renames it and adds an exercise
  await fns.syncDownNow(); await settle(); await fns.syncDownNow(); await settle();
  const t = maps.trainings.get(W);
  console.log("    her phone: title", JSON.stringify(t.title), "| exercises", t.rows.map((r) => r.name).join(", "), "| her post kept:", JSON.stringify(mine("sq").map((p) => [p.id === pid, p.q])), "| dirty:", maps.dirty.size, "| pendingPostRows:", JSON.stringify([...maps.pendingPostRows].map(([k, v]) => [k.slice(0, 8), [...v]])));
  assert.equal(t.title, "Legs A", "the coach's new title reaches her phone");
  assert.equal(t.rows.length, 3, "and his new exercise");
  assert.deepEqual(mine("sq").map((p) => p.q), ["send"], "her note still waits on the phone");
  await done();
});

test("RV-3 the coach's Delete client with no answer from Storage for its folder, then Sign out: the sign-out waits, and the folder's removal is never dropped", async () => {
  const sb = server(); quiet(); app.reset(); localStorage.clear(); sb.auth.signOut = async () => ({ error: null });
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", offline: false, view: { name: "clients" } });
  await fns.syncDownNow(); await settle();
  for (const f of ["a1b2c3d4e5.mp4", "a1b2c3d4e5.jpg"]) sb.storage.files.set("videos/" + C + "/" + f, new Blob(["x"]));
  sb.storage.fail = { op: "list", times: 2, message: "Failed to fetch" };   // the folder's list fails (a signal drop) right as he deletes her
  purgeVideos(C); await flushVideos(); await settle();
  const q0 = JSON.parse(localStorage.getItem("fiala.videos.v1") || "{}");
  assert.deepEqual(q0.purge, [C, "coach/" + C], "(setup) her folder's removal waits (v338: and his own folder on her)");
  await fns.signOut(); await settle();
  const q1 = JSON.parse(localStorage.getItem("fiala.videos.v1") || "null");
  console.log("    signed in after Sign out:", app.get().signedIn, "| purge queue:", JSON.stringify(q1 && q1.purge), "| her files on the server:", JSON.stringify([...sb.storage.files.keys()]));
  assert.ok(app.get().signedIn || [...sb.storage.files.keys()].length === 0, "either the sign-out waits (as for photos) or her folder is emptied first");
  if (app.get().signedIn) { await fns.signOut(); await settle(); assert.deepEqual([app.get().signedIn, [...sb.storage.files.keys()]], [false, []], "with the signal back, Sign out empties her folder, then signs out"); }
  quiet(); app.reset(); localStorage.clear(); idbStore.clear();
});

test("RV-4 the coach's 6-hour sweep over every folder (Storage lists folders as entries with no id, files with created_at)", async () => {
  const sb = server(); quiet(); app.reset(); localStorage.clear();
  const old = new Date(Date.now() - 7 * 864e5 - 60e3).toISOString(), fresh = new Date(Date.now() - 2 * 864e5).toISOString();
  const s = sb.tables.ft_trainings.get(W);
  s.data.rows[0].posts = [{ id: "oldpost0001", at: old, by: "client", text: "Week ago", video: { secs: 10, w: 406, h: 720, type: "mp4" } }, { id: "newpost0001", at: fresh, by: "client", video: { secs: 10, w: 406, h: 720, type: "webm" } }];
  s.data.rows[1].postsGone = ["goneid00001"]; s.data.rows[0].played = { oldpost0001: old }; bump(s);   // (v338: the coach played the week-old one as it came: its 7 days are over)
  const made = new Map();
  const put = (k, at) => { sb.storage.files.set("videos/" + k, new Blob(["x"])); made.set("videos/" + k, at); };
  for (const f of ["oldpost0001.mp4", "oldpost0001.jpg"]) put(C + "/" + f, old);
  for (const f of ["newpost0001.webm", "newpost0001.jpg"]) put(C + "/" + f, fresh);
  put(C + "/goneid00001.mp4", fresh); put(C + "/orphan00001.mp4", old); put(C + "/uploading01.mp4", new Date().toISOString());   // deleted; no post names it (old); going up right now
  put("9c1d0000-0000-4000-8000-00000000abcd/strayold001.jpg", old);                                                                 // a deleted client's old file
  const from0 = sb.storage.from.bind(sb.storage);
  sb.storage.from = (bucket) => { const st = from0(bucket); return { ...st, list: async (prefix) => { if (prefix) { const r = await st.list(prefix); return { data: r.data.map((o) => ({ ...o, id: "x", created_at: made.get(bucket + "/" + prefix + "/" + o.name) })), error: r.error }; } const folders = [...new Set([...sb.storage.files.keys()].filter((k) => k.startsWith(bucket + "/")).map((k) => k.split("/")[1]))]; return { data: folders.map((name) => ({ name, id: null })), error: null }; } }; };
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", offline: false, view: { name: "clients" } });
  await fns.syncDownNow(); await settle();
  const { sweepVideos } = await import("../app/videos.js"); await sweepVideos(true);
  const left = [...sb.storage.files.keys()].map((k) => k.split("/").slice(1).join("/").replace(C, "C")).sort();
  console.log("    left after the coach's sweep:", JSON.stringify(left));
  assert.deepEqual(left, ["C/newpost0001.jpg", "C/newpost0001.webm", "C/uploading01.mp4"]);
  quiet(); app.reset(); localStorage.clear(); idbStore.clear();
});
const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
