// Check round 29 (lens: data), v351 Record your gym: the gym workout in backups, under a sync while its sheet is open, his first item a video,
// and his first answer racing her first note. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { forgetVideos, videoHooks, addCoachVideo, coachVideosOn } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };
const C = "5a1c9e3d-3333-4b2c-8d4e-6f7a8b9c0d1e", W = "5a1c9e3d-4444-4b2c-8d4e-6f7a8b9c0d1e", G = "67796d00" + C.slice(8);
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const gymDoc = (posts) => ({ id: G, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-12-05T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, ...(posts ? { posts } : {}) }] });
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat")] }, { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {      // as client-videos.sql: her first gym post makes her gym
    if (p_row === "gym" && !sb.tables.ft_trainings.get(p_training)) { if (p_training !== G) throw P0001("not allowed"); sb.seed("ft_trainings", G, gymDoc(null), { client_id: C }); }
    const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("not allowed");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(p_post.text ? { text: p_post.text } : {}) }; r.posts.push(p); s.updated_at = "2026-12-05T23:59:" + String(Math.floor(Math.random() * 50) + 10) + ".000Z"; return p;
  };
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, myClientId: null, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, videoMissing: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const asClient = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false }); await fns.syncDownNow(); await settle(); };
const done = async () => { quiet(); videoHooks.shrink = null; try { fns.closePosts(); } catch (_) {} await forgetVideos(); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); document.body.classList.remove("client"); };
const $ = (id) => document.getElementById(id);
const send = async (text) => { const ps = fns.postSheetNow(); assert.ok(ps && ps.ta, "the sheet is up with its box"); ps.ta.value = text; $("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle(); };

test("R29-DATA-1: a backup holding a client's gym can be restored (the gym's day is empty), and the gym is no workout in Restore's words", async () => {
  const sb = server(); sb.seed("ft_trainings", G, gymDoc([{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym in Tokyo." }]), { client_id: C });
  await asCoach(sb);
  try {
    const d = JSON.parse(JSON.stringify(fns.backupData()));
    assert.ok(d.trainings[G], "(the setup) every backup carries the gym");
    let err = null; try { fns.validateBackup(d); } catch (e) { err = e.message; } assert.strictEqual(err, null, "the file is taken (it was refused whole: That file is not a Fiala backup.)");
    const s = sb.tables.ft_trainings.get(G); s.data.rows[0].posts.push({ id: "gympost0002", at: "2026-12-05T11:00:00.000Z", by: "client", text: "And a rack." }); s.updated_at = "2026-12-05T23:00:00.000Z";
    await fns.syncDownNow(); await settle();
    const plan = fns.planRestore(d); assert.ok(!/workout/.test(plan.text), "her gym note since the backup is no workout to restore: " + plan.text);
  } finally { await done(); }
});

test("R29-DATA-2: her first gym note: a sync while she types (every minute on her phone) leaves her sheet and her note goes", async () => {
  const sb = server(); await asClient(sb); document.body.classList.add("client");
  try {
    const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows });
    await fns.syncDownNow(); await settle();
    assert.ok(maps.trainings.has(G), "her gym is still here after the sync");
    assert.strictEqual($("postSheet").hidden, false, "her sheet is still up");
    if (fns.postSheetNow()) await send("Hotel gym: dumbbells to 50 lb.");
    const s = sb.tables.ft_trainings.get(G); assert.deepStrictEqual(s ? s.data.rows[0].posts.map((p) => p.text) : null, ["Hotel gym: dumbbells to 50 lb."], "her note reached the server");
  } finally { await done(); }
});

test("R29-DATA-2b: his first gym answer: a full sync while he types leaves his sheet and his answer goes", async () => {
  const sb = server(); await asCoach(sb);
  try {
    const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows });
    await fns.syncDownNow(); await settle();
    assert.ok(maps.trainings.has(G), "her gym is still here after the sync");
    assert.strictEqual($("postSheet").hidden, false, "his sheet is still up");
    if (fns.postSheetNow()) await send("Send me the dumbbell rack, please.");
    const s = sb.tables.ft_trainings.get(G); assert.deepStrictEqual(s ? (s.data.rows[0].answers || []).map((a) => a.text) : null, ["Send me the dumbbell rack, please."], "his answer reached the server");
  } finally { await done(); }
});

test("R29-DATA-3: his first gym item a video: a full sync while it goes up does not lose it", async () => {
  const sb = server(); await asCoach(sb);
  try {
    let go; videoHooks.shrink = (file, onp) => new Promise((ok) => { go = () => ok((async () => { onp(1); return { blob: new Blob(["v".repeat(3000)], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs: 9, poster: new Blob(["jpg"], { type: "image/jpeg" }) }; })()); });
    fns.gymOf(C);
    const id = addCoachVideo(G, "gym", { text: "This is the rack I mean.", file: { name: "IMG_1.MOV", type: "video/quicktime", size: 9e6 }, meta: { secs: 9, w: 1080, h: 1920 } }); assert.ok(id);
    await fns.syncDownNow(); await settle();
    go(); await until(() => !coachVideosOn(G, "gym").length, "the video up"); await settle();
    const s = sb.tables.ft_trainings.get(G); assert.deepStrictEqual(s ? (s.data.rows[0].answers || []).map((a) => a.id) : null, [id], "his video is on her gym");
  } finally { await done(); }
});

test("R29-DATA-4: his first gym answer and her first gym note at the same moment: both stay", async () => {
  const sb = server(); await asCoach(sb);
  try {
    const orig = sb.from; let hooked = false;
    sb.from = (table) => { const b = orig(table); if (table !== "ft_trainings" || hooked) return b; const ms = b.maybeSingle; b.maybeSingle = () => { const r = ms(); const th = b.then; b.then = (res, rej) => th.call(b, (out) => { if (!hooked && out && !out.data) { hooked = true; sb.seed("ft_trainings", G, gymDoc([{ id: "gympost0009", at: new Date().toISOString(), by: "client", text: "My first gym note." }]), { client_id: C }); } return res(out); }, rej); return r; }; return b; };
    const g = fns.gymOf(C); g.rows[0].answers = [{ id: "ans0000009", text: "Show me your gym, please.", at: new Date().toISOString() }]; fns.scheduleSave("trainings", G, 0); await settle();
    assert.ok(hooked, "(the setup) her note landed between his read and his write");
    const s = sb.tables.ft_trainings.get(G).data.rows[0];
    assert.deepStrictEqual([(s.posts || []).map((p) => p.text), (s.answers || []).map((a) => a.text)], [["My first gym note."], ["Show me your gym, please."]], "her note and his answer both on the server");
  } finally { sb && null; await done(); }
});

test("R29-DATA-5: Delete client takes her gym from the server even when it came after his last sync (her first gym note a moment before)", async () => {
  const sb = server(); await asCoach(sb);
  try {
    sb.seed("ft_trainings", G, gymDoc([{ id: "gympost0005", at: new Date().toISOString(), by: "client", text: "My home gym: a bench and bands." }]), { client_id: C });
    assert.ok(!maps.trainings.has(G), "(the setup) not on his device yet");
    fns.deleteClient(C); await settle();
    assert.ok(!sb.tables.ft_clients.get(C), "(the setup) she is deleted");
    assert.ok(!sb.tables.ft_trainings.get(G), "her gym notes are gone from the server too");
  } finally { await done(); }
});
