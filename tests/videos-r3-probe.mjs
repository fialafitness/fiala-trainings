// Check round 3 on v337 (lens r3), built on videos-r2-probe.mjs's stand-in server. Check round 2 on v337 (lens r2data): round 1's video fixes (V-1 postsWait, V-4 'paused') where they meet, run in a process of its own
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


test("R3-1 'paused' on her note on one exercise holds back her deletion on a later exercise of the same workout (the rule takes a paused client's Delete)", async () => {
  const sb = server(); sb.tables.ft_trainings.get(W).data.rows[1].posts = [{ id: "avpost000l1", at: "2026-12-02T18:00:00.000Z", by: "client", text: "I think I tore something in my hip" }]; bump(sb.tables.ft_trainings.get(W));
  await asClient(sb);
  assert.deepEqual(mine("lp").map((p) => p.id), ["avpost000l1"], "(setup) her sent post on Leg press is on her phone");
  const net = sb.rpcs.client_row_post, del0 = sb.rpcs.client_row_post_del; sb.rpcs.client_row_post = async () => { throw NET(); }; sb.rpcs.client_row_post_del = async () => { throw NET(); };   // no signal
  addPost(W, "sq", { text: "Lower back tight on the last set" }); await settle();   // a new note on Back squat waits
  deletePost(W, "lp", "avpost000l1"); await settle();                         // "It's deleted for you and your coach." waits
  console.log("    waiting: rows queued:", JSON.stringify([...(maps.pendingPostRows.get(W) || [])]), "| postsDel on Leg press:", JSON.stringify(maps.trainings.get(W).rows.find((r) => r.id === "lp").postsDel));
  pause(sb, true); sb.rpcs.client_row_post = net; sb.rpcs.client_row_post_del = del0;   // he pauses her; her signal comes back (still paused)
  app.set({ offline: false }); for (let i = 0; i < 3; i++) { await fns.syncDownNow(); await settle(); await flushVideos(); await settle(); }
  const dels = sb.log.filter((x) => x.rpc === "client_row_post_del").length;
  console.log("    paused, signal back: her deleted post on the server (the coach sees it):", JSON.stringify(srv(sb, "lp").map((p) => p.text)), "| client_row_post_del calls:", dels, "| her note waits:", JSON.stringify(mine("sq").map((p) => p.q)));
  assert.deepEqual(srv(sb, "lp"), [], "her deletion reaches the server while she is paused (client_row_post_del takes it), as before round 2's R2D-2");
  await done();
});

test("R3-2 paused with her note waiting, then the coach deletes that workout during the pause; access back: the workout leaves her phone, nothing left queued", async () => {
  const sb = server(); await asClient(sb);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  addPost(W, "sq", { text: "Knees hurt" }); await settle();
  pause(sb, true); sb.rpcs.client_row_post = net; app.set({ offline: false }); await fns.syncDownNow(); await settle();
  const waited = mine("sq").map((p) => p.q);
  sb.tables.ft_trainings.delete(W); await fns.syncDownNow(); await settle();
  const stillPaused = maps.trainings.has(W);
  pause(sb, false); for (let i = 0; i < 3; i++) { await fns.syncDownNow(); await settle(); }
  console.log("    waited:", JSON.stringify(waited), "| kept on her phone while paused:", stillPaused, "| access back: workout on her phone:", maps.trainings.has(W), "| queued rows:", [...maps.pendingPostRows.values()].filter((v) => v.size).length, "| dirty:", maps.dirty.size);
  assert.deepEqual([waited, stillPaused, maps.trainings.has(W), [...maps.pendingPostRows.values()].filter((v) => v.size).length, maps.dirty.size], [["send"], true, false, 0, 0]);
  await done();
});

test("R3-3 paused with her note waiting: the queue on the device holds it (a relaunch puts it back), and nothing is sent twice once access is back", async () => {
  const sb = server(); await asClient(sb);
  const net = sb.rpcs.client_row_post; sb.rpcs.client_row_post = async () => { throw NET(); };
  const pid = addPost(W, "sq", { text: "Lower back tight" }); await settle();
  pause(sb, true); sb.rpcs.client_row_post = net; app.set({ offline: false }); await fns.syncDownNow(); await settle();
  const q = JSON.parse(localStorage.getItem("fiala.pending.v1") || "{}");
  console.log("    paused: queue on the device: posts", JSON.stringify(q.posts || null), "| dirty", JSON.stringify(q.dirty || null));
  assert.deepEqual((q.posts || []).map((e) => e[0]), [W], "the waiting row is in the device's queue");
  pause(sb, false); await fns.syncDownNow(); await settle(); await fns.syncDownNow(); await settle();
  const calls = sb.log.filter((x) => x.rpc === "client_row_post" && x.args.p_post && x.args.p_post.id === pid).length;
  console.log("    access back: on the server:", JSON.stringify(srv(sb, "sq").map((p) => p.text)), "| client_row_post calls for it:", calls, "| her phone:", JSON.stringify(mine("sq").map((p) => p.q || "sent")));
  assert.deepEqual([srv(sb, "sq").map((p) => p.id), mine("sq").map((p) => p.q || "sent")], [[pid], ["sent"]]);
  await done();
});

test("R3-4 she deletes her sent note with no signal; he deletes that workout before her signal is back: is her note still kept for him?", async () => {
  const { keptOf } = await import("../app/notes.js");
  const sb = server({ keptDel: process.env.R3_KEPTDEL !== "0" }); sb.tables.ft_trainings.get(W).data.rows[1].posts = [{ id: "avpost000k1", at: "2026-12-02T18:00:00.000Z", by: "client", text: "Ignore my last message, personal stuff" }]; bump(sb.tables.ft_trainings.get(W));
  const before = JSON.parse(JSON.stringify(sb.tables.ft_trainings.get(W).data));
  // his Mac: synced, then Delete workout (asked): his app keeps the notes on its cards (ui.keepNotes)
  quiet(); app.reset(); localStorage.clear(); idbStore.clear(); sb.rpcs.client_my_data_off = true;
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null });
  await fns.syncDownNow(); await settle(); fns.deleteRec("trainings", W, "asked"); await settle();
  const keptAfterHis = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text);
  const hisCopy = JSON.parse(JSON.stringify(maps.clients.get(C))), hisSeen = [maps.seenAt.get("clients/" + C), maps.seenDoc.get("clients/" + C)];
  // her phone (it holds Legs as it last read it, her note on Leg press sent): no signal, she deletes the note ("It's deleted for you and your coach.")
  quiet(); app.reset(); localStorage.clear(); idbStore.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: true, postMissing: false, videoMissing: false });
  maps.clients.set(C, JSON.parse(JSON.stringify((({ notes, ...rest }) => rest)(sb.tables.ft_clients.get(C).data)))); maps.trainings.set(W, before);
  const del0 = sb.rpcs.client_row_post_del; sb.rpcs.client_row_post_del = async () => { throw NET(); };
  deletePost(W, "lp", "avpost000k1"); await settle();
  const waits = JSON.stringify(maps.trainings.get(W).rows.find((r) => r.id === "lp").postsDel);
  sb.rpcs.client_row_post_del = del0; app.set({ offline: false });            // her signal is back
  for (let i = 0; i < 3; i++) { await fns.syncDownNow(); await settle(); }
  const tries = sb.log.filter((x) => x.rpc === "client_row_post_del").length;
  console.log("    kept for him after his Delete:", JSON.stringify(keptAfterHis), "| her deletion waiting:", waits, "| her signal back: workout on her phone:", maps.trainings.has(W), "| her deletion sent:", tries, "times | kept for him now:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  assert.deepEqual(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text), [], "the note she deleted (\"deleted for you and your coach\") is not kept for him");
  quiet(); app.reset(); localStorage.clear(); idbStore.clear();               // his Mac again: its copy of her record still holds the kept note; it syncs, then writes her record (a note of his own)
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null });
  await fns.syncDownNow(); await settle(); maps.clients.set(C, JSON.parse(JSON.stringify(hisCopy))); maps.seenAt.set("clients/" + C, hisSeen[0]); maps.seenDoc.set("clients/" + C, hisSeen[1]);   // (as his Mac held her record before her deletion landed)
  const c = maps.clients.get(C); c.notes = { ...(c.notes || {}), log: [{ id: "n9", at: new Date().toISOString(), text: "Call her Monday" }] }; fns.scheduleSave("clients", C); await settle(); await fns.syncDownNow(); await settle();
  console.log("    his Mac after a sync and a save of her record: kept here:", JSON.stringify(keptOf(maps.clients.get(C).notes).map((k) => k.text)), "| on the server:", JSON.stringify(keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text)));
  assert.deepEqual([keptOf(maps.clients.get(C).notes).length, keptOf(sb.tables.ft_clients.get(C).data.notes).length], [0, 0], "his app never writes her deleted words back");
  await done();
});
const { pass, fail } = await runAll(); console.log("\n" + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
