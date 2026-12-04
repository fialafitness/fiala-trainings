// rev5 (check round 5 on v338): "7 days from opening" and the two drafts. Made-up people only. Scratch copy.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { ui } from "../app/state.js";
import { noteEntries } from "../app/notes.js";
import { videoHooks, sweepVideos, forgetVideos, keptUntil, expired, playedAt, markPlayed, flushPlays } from "../app/videos.js";
import { videoHooks as playHooks } from "../app/videos.js"; playHooks.playsFrom = 0;   // (v338: these videos are sent under the new rule, after the release day)
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-5555-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-6666-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const made = new Map();                                   // file -> when it went up (Supabase's created_at)
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(-10), createdAt: "2026-11-20T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("ht", "2a", "Hip thrust"), ex("hc", "2b", "Hamstring curl")] }, { client_id: C });
  // as client_my_data (client-access.sql / client-plan.sql): no workouts for a paused client or a monthly plan past its day
  sb.rpcs.client_my_data = async () => { const cd = sb.tables.ft_clients.get(C).data, hidden = cd.paused === true || (cd.plan && cd.plan.kind === "monthly" && cd.plan.until && cd.plan.until < day(0)); return { clients: [{ id: C, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(cd))) }], trainings: hidden ? [] : [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) }; };
  sb.storage.from = ((orig) => (b) => { const o = orig(b), up = o.upload; o.upload = async (path, ...rest) => { const r = await up(path, ...rest); if (!r.error) made.set(b + "/" + path, made.get(b + "/" + path) || new Date().toISOString()); return r; };
    o.list = async (prefix) => { const head = b + "/" + (prefix ? prefix + "/" : ""), seen = new Map(); for (const k of sb.storage.files.keys()) { if (!k.startsWith(head)) continue; const rest = k.slice(head.length), i = rest.indexOf("/"); if (i < 0) seen.set(rest, { name: rest, id: "f-" + rest, created_at: made.get(k) || new Date().toISOString() }); else seen.set(rest.slice(0, i), { name: rest.slice(0, i), id: null }); } return { data: [...seen.values()], error: null }; }; return o; })(sb.storage.from);
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, videoMissing: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const asClient = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "notes", offline: false, postMissing: false, videoMissing: false }); await fns.syncDownNow(); await settle(); };
const done = async () => { quiet(); videoHooks.shrink = null; await forgetVideos(); fns.closePosts(); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); made.clear(); };
const files = (sb) => [...sb.storage.files.keys()].sort();
const V = { secs: 9, w: 406, h: 720, type: "mp4" };
const seedVideos = (sb) => {                              // her form video and his answer video, both sent 10 days ago; nobody has played either (kept to day 30, the policy)
  const s = sb.tables.ft_trainings.get(W), at = new Date(Date.now() - 10 * 864e5).toISOString();
  s.data.rows[0].posts = [{ id: "herpost00000001", at, by: "client", video: V }];
  s.data.rows[0].answers = [{ id: "hisvideo0000001", at, video: V }];
  for (const f of ["herpost00000001.mp4", "herpost00000001.jpg", "hisvideo0000001.mp4", "hisvideo0000001.jpg"]) { sb.storage.files.set("videos/" + C + "/" + f, new Blob(["x"])); made.set("videos/" + C + "/" + f, at); }
};

test("R5-1 (the contrast): an active client's phone keeps both 10-day-old unplayed videos (30 days, the policy)", async () => {
  const sb = server(); seedVideos(sb); await asClient(sb);
  try {
    await sweepVideos(true);
    assert.strictEqual(files(sb).length, 4, "kept");
  } finally { await done(); }
});

test("R5-1: a paused client opens the app: her phone's sweep keeps the videos the server only hides from her (her unplayed form video and his, inside their 30 days)", async () => {
  const sb = server(); seedVideos(sb); sb.tables.ft_clients.get(C).data.paused = true; await asClient(sb);
  try {
    await sweepVideos(true);
    assert.strictEqual(files(sb).length, 4, "kept (nothing of hers was played; 10 days < 30)");
  } finally { await done(); }
});

test("R5-1: a monthly plan past its day: the same", async () => {
  const sb = server(); seedVideos(sb); sb.tables.ft_clients.get(C).data.plan = { kind: "monthly", until: day(-1) }; await asClient(sb);
  try {
    await sweepVideos(true);
    assert.strictEqual(files(sb).length, 4, "kept");
  } finally { await done(); }
});

test("R5-2: on Only you in a superset's sheet, the exercise on screen gone (his other device): the next one stays on Only you when nothing waits there (his next words stay private)", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = () => maps.trainings.get(W), row = (id) => t().rows.find((r) => r.id === id);
    fns.openPosts(t(), { rows: [row("ht"), row("hc")] }); fns.psSwitch(true); let ps = fns.postSheetNow();
    assert.deepStrictEqual([ps.rid, !!ps.own], ["ht", true], "(the setup) Hip thrust, Only you");
    t().rows = t().rows.filter((r) => r.id !== "ht"); ui.postsChanged(W); ps = fns.postSheetNow();
    assert.deepStrictEqual([ps.rid, !!ps.own], ["hc", true], "Hamstring curl, still Only you");
    ps.ta.value = "She is hiding a knee injury from her doctor."; document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    assert.strictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === "hc")).length, 0, "nothing for her");
    assert.ok(noteEntries(sb.tables.ft_clients.get(C).data).some((n) => /knee injury/.test(n.text) && n.ex && n.ex.id === "hc"), "with his private notes");
  } finally { await done(); }
});

test("R5-3: a Restore from a backup made before she played his video keeps her play (its 7 days run from it, never 30 days from sending again)", async () => {
  const sb = server(); const s = sb.tables.ft_trainings.get(W), at = new Date(Date.now() - 3 * 864e5).toISOString();
  s.data.rows[0].answers = [{ id: "hisvideo0000001", at, video: V }]; s.data.rows[0].posts = [{ id: "herpost00000001", at, by: "client", video: V }];
  await asCoach(sb);
  try {
    const backup = JSON.parse(JSON.stringify({ app: "fiala-trainings", format: 1, exported: new Date().toISOString(), clients: Object.fromEntries(maps.clients), trainings: Object.fromEntries(maps.trainings) }));
    const herPlay = new Date(Date.now() - 2 * 864e5).toISOString(), hisPlay = new Date(Date.now() - 2 * 864e5 + 60e3).toISOString();
    s.data.rows[0].played = { hisvideo0000001: herPlay, herpost00000001: hisPlay }; s.data.title = "Legs (moved)"; s.updated_at = new Date(Date.now() + 1000).toISOString();   // both plays landed, and a change since the backup
    await fns.syncDownNow(); await settle();
    const a = () => maps.trainings.get(W).rows[0].answers[0];
    assert.strictEqual(keptUntil(a()).getTime(), Date.parse(herPlay) + 7 * 864e5, "(the setup) 7 days from her play");
    const plan = fns.planRestore(backup); fns.applyRestore(plan); await settle();
    assert.deepStrictEqual(sb.tables.ft_trainings.get(W).data.rows[0].played, { hisvideo0000001: herPlay, herpost00000001: hisPlay }, "both plays on the server's row");
    assert.strictEqual(keptUntil(a()).getTime(), Date.parse(herPlay) + 7 * 864e5, "still 7 days from her play");
  } finally { await done(); }
});

test("R5-6: his Mac's clock 10 days behind when he plays her day-old video: the play stamped before she even sent it must not delete it at once (her phone's sweep, right clock)", async () => {
  const sb = server(); const s = sb.tables.ft_trainings.get(W), at = new Date(Date.now() - 1 * 864e5).toISOString();
  s.data.rows[0].posts = [{ id: "herpost00000001", at, by: "client", video: V }];
  s.data.rows[0].played = { herpost00000001: new Date(Date.now() - 10 * 864e5).toISOString() };   // his play, as his save carries it: his device's clock
  for (const f of ["herpost00000001.mp4", "herpost00000001.jpg"]) { sb.storage.files.set("videos/" + C + "/" + f, new Blob(["x"])); made.set("videos/" + C + "/" + f, at); }
  await asClient(sb);
  try {
    const p = maps.trainings.get(W).rows[0].posts[0];
    assert.strictEqual(expired(p), false, "not shown as deleted");
    await sweepVideos(true);
    assert.strictEqual(files(sb).length, 2, "kept");
  } finally { await done(); }
});
