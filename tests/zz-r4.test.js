// rev4 (check round 4 on v338): the sheet's side after round 3's fixes. Made-up people only. Scratch copy.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { readFileSync } from "node:fs";
import { ui } from "../app/state.js";
import { noteEntries } from "../app/notes.js";
import { videoHooks, addCoachVideo, coachVideosOn, flushVideos, sweepVideos, forgetVideos, ownFolder } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };
const C = "7b2e4d6f-9999-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-aaaa-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const made = new Map();                                   // file -> when it went up (Supabase's created_at)
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back Squat"), ex("ht", "2a", "Hip thrust"), ex("hc", "2b", "Hamstring Curl")] }, { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data))) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.storage.from = ((orig) => (b) => { const o = orig(b), up = o.upload; o.upload = async (path, ...rest) => { const r = await up(path, ...rest); if (!r.error) made.set(b + "/" + path, made.get(b + "/" + path) || new Date().toISOString()); return r; };
    o.list = async (prefix) => { const head = b + "/" + (prefix ? prefix + "/" : ""), seen = new Map(); for (const k of sb.storage.files.keys()) { if (!k.startsWith(head)) continue; const rest = k.slice(head.length), i = rest.indexOf("/"); if (i < 0) seen.set(rest, { name: rest, id: "f-" + rest, created_at: made.get(k) || new Date().toISOString() }); else seen.set(rest.slice(0, i), { name: rest.slice(0, i), id: null }); } return { data: [...seen.values()], error: null }; }; return o; })(sb.storage.from);
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb, keep) => { quiet(); app.reset(); fns.leaveSettings(); if (!keep) localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, videoMissing: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const done = async () => { quiet(); videoHooks.shrink = null; await forgetVideos(); fns.closePosts(); fns.useCardComposer(true); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); made.clear(); };
const FILE = { name: "IMG_0002.MOV", type: "video/quicktime", size: 90e6 };
const shrinkTo = (secs) => async (file, onp) => { onp(1); return { blob: new Blob(["v".repeat(3000)], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs, poster: new Blob(["jpg"], { type: "image/jpeg" }) }; };
const files = (sb) => [...sb.storage.files.keys()].sort();


test("R4-1: a superset's exercise on screen deleted on his other device: the sheet moves to the other exercise on that exercise's draft side (his private words never go to her)", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = () => maps.trainings.get(W), row = (id) => t().rows.find((r) => r.id === id);
    fns.openPosts(t(), { rows: [row("hc")] }); let ps = fns.postSheetNow(); ps.own = true; ps.ta.value = "She is hiding a knee injury from her doctor."; fns.closePosts();
    fns.openPosts(t(), { rows: [row("ht")] }); ps = fns.postSheetNow(); ps.ta.value = "Nice depth"; fns.closePosts();   // v421: a superset's sheet opens where words wait, so some wait on Hip thrust too, the first of the two
    fns.openPosts(t(), { rows: [row("ht"), row("hc")] }); ps = fns.postSheetNow();
    assert.deepStrictEqual([ps.rid, !!ps.own], ["ht", false], "(the setup) the sheet opens on Hip thrust, With Avery");
    ps.ta.value = "Nice depth today.";
    t().rows = t().rows.filter((r) => r.id !== "ht");                // his iPad's Delete of Hip thrust, arrived by sync
    ui.postsChanged(W); ps = fns.postSheetNow();
    assert.deepStrictEqual([ps.rid, !!ps.own, ps.ta.value], ["hc", true, "She is hiding a knee injury from her doctor."], "on Hamstring curl, Only you, its own words");
    document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    assert.strictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows.find((r) => r.id === "hc")).length, 0, "nothing for her");
    assert.ok(noteEntries(sb.tables.ft_clients.get(C).data).some((n) => /knee injury/.test(n.text) && n.ex && n.ex.id === "hc"), "with his private notes");
  } finally { await done(); }
});
