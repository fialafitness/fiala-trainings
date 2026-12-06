// rev3 (check round 3 on v338): his own videos and Only you. Made-up people only. Scratch copy.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { readFileSync } from "node:fs";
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
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press"), ex("cr", "3", "Calf raise")] }, { client_id: C });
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

test("R3-3: words written with Only you on and left unsent come back on Only you, never on With Avery (a ✓ keeps them private)", async () => {
  const sb = server(); await asCoach(sb); fns.useCardComposer(false);
  try {
    const t = maps.trainings.get(W), r = t.rows[2];
    fns.openPosts(t, { rows: [r] }); let ps = fns.postSheetNow(); ps.own = true; ps.ta.value = "She is hiding a knee injury from her doctor."; fns.closePosts();
    fns.openPosts(maps.trainings.get(W), { rows: [maps.trainings.get(W).rows[2]] }); ps = fns.postSheetNow();
    assert.strictEqual(!!ps.own, true, "reopened on Only you");
    assert.strictEqual(ps.ta.value, "She is hiding a knee injury from her doctor.", "the words kept");
    document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); await settle();
    assert.strictEqual(fns.answersOf(sb.tables.ft_trainings.get(W).data.rows[2]).length, 0, "nothing for her");
    assert.ok(noteEntries(sb.tables.ft_clients.get(C).data).some((n) => /knee injury/.test(n.text) && n.ex && n.ex.id === "cr"), "with his private notes");
    fns.openPosts(maps.trainings.get(W), { rows: [maps.trainings.get(W).rows[1]] }); ps = fns.postSheetNow();
    assert.strictEqual(!!ps.own, false, "an exercise with no draft opens on With Avery, as before");
  } finally { await done(); }
});

test("R3-6: his Delete of a workout keeps his answers with words, never an empty note for an answer that is a video alone", async () => {
  const sb = server(); await asCoach(sb);
  try {
    const t = maps.trainings.get(W); t.rows[0].answers = [{ id: "answ000001", at: new Date().toISOString(), text: "Brace first." }]; t.rows[1].answers = [{ id: "ansv000002", at: new Date().toISOString(), video: { secs: 5, w: 1, h: 1, type: "mp4" } }];
    fns.deleteRec("trainings", W, "asked");
    assert.deepStrictEqual(fns.keptShownOf(C), ["Brace first."], "the words alone");
  } finally { await done(); }
});

test("R3-1: the two statements a // comment swallowed run again (Save video's button, the library and camera buttons)", async () => {
  const src = readFileSync(new URL("../app/main.js", import.meta.url), "utf8"), code = (l) => l.split("   //")[0];
  const lines = src.split("\n");
  assert.ok(lines.some((l) => code(l).includes('$("psTools").hidden = full; $("psLibBtn").disabled = $("psCamBtn").disabled = full || ps.busy;')), "psLibBtn/psCamBtn disabled in code");
  assert.ok(lines.some((l) => code(l).includes("const blob = await videoBlob(folder || n.t.clientId, n.p); btn.disabled = false; word.textContent = isPhoto(n.p) ? \"Save picture\" : \"Save video\";")), "Save video's button back in code");
});

test("his two devices: the iPad's sweep keeps the Mac's files that are up but not yet on the record; once saved the iPad has the note and keeps its files 7 days from then", async () => {
  const sb = server(); await asCoach(sb);
  try {
    videoHooks.shrink = shrinkTo(6);
    const id = addCoachVideo(W, "sq", { text: "", file: FILE, meta: { secs: 6, w: 1, h: 1 }, own: true });
    await until(() => !coachVideosOn(W, "sq").length, "up"); await settle();
    assert.deepStrictEqual(files(sb).filter((f) => f.includes(id)).length, 2, "his two files up");
    // the iPad: a device whose copy of the record does not have it yet (the client record as the server had it before the Mac's save)
    const c = maps.clients.get(C); const was = c.notes; c.notes = { log: [] };
    await sweepVideos(true);
    assert.strictEqual(files(sb).filter((f) => f.includes(id)).length, 2, "kept: a file no note names, inside its 7 days");
    c.notes = was;
    for (const k of [...made.keys()]) made.set(k, new Date(Date.now() - 8 * 864e5).toISOString());   // its files went up 8 days ago, the note on the record now
    await sweepVideos(true);
    assert.strictEqual(files(sb).filter((f) => f.includes(id)).length, 2, "kept: the note says when (its at), not the file's upload");
  } finally { await done(); }
});

test("a sync while his answer video goes on the record: her new note on the server and his answer both stand", async () => {
  const sb = server(); await asCoach(sb);
  try {
    let go; videoHooks.shrink = (file, onp) => new Promise((ok) => { go = () => ok(shrinkTo(4)(file, onp)); });
    const id = addCoachVideo(W, "sq", { text: "Knees out.", file: FILE, meta: { secs: 4, w: 1, h: 1 } });
    const s = sb.tables.ft_trainings.get(W); s.data.rows[0].posts = [{ id: "herpost0001", at: new Date().toISOString(), by: "client", text: "Is this deep enough?" }]; s.updated_at = new Date(Date.now() + 1000).toISOString();
    await until(() => typeof go === "function", "the making smaller started"); go(); await until(() => !coachVideosOn(W, "sq").length, "up"); await settle(); await fns.syncDownNow(); await settle();
    const r = sb.tables.ft_trainings.get(W).data.rows[0];
    assert.deepStrictEqual([(r.posts || []).map((p) => p.id), fns.answersOf(r).map((a) => a.id)], [["herpost0001"], [id]], "both on the server");
  } finally { await done(); }
});

test("the workout deleted while his video is made smaller: nothing reaches a record, its files go", async () => {
  const sb = server(); await asCoach(sb);
  try {
    let go; videoHooks.shrink = (file, onp) => new Promise((ok) => { go = () => ok(shrinkTo(4)(file, onp)); });
    const id = addCoachVideo(W, "lp", { text: "x", file: FILE, meta: { secs: 4, w: 1, h: 1 }, own: true });
    fns.deleteRec("trainings", W, "asked"); await settle();
    go(); await until(() => !coachVideosOn(W, "lp").length, "done"); await settle(); await flushVideos();
    assert.deepStrictEqual([files(sb).filter((f) => f.includes(id)), noteEntries(sb.tables.ft_clients.get(C).data).filter((n) => n.id === id).length], [[], 0], "no files, no note");
  } finally { await done(); }
});

test("his pick of 4 Dec 2026 (\"everything I type on only me stays with only me\"): each side of the switch keeps its own words; With Avery never shows what was typed on Only you", async () => {
  const sb = server(); await asCoach(sb);
  try {
    const t = maps.trainings.get(W), r = t.rows.find((x) => x.id === "sq");
    fns.openPosts(t, { rows: [r] }); let ps = fns.postSheetNow();
    fns.psSwitch(true); ps = fns.postSheetNow();
    assert.strictEqual(!!ps.own, true, "(the setup) Only you");
    ps.ta.value = "She is hiding a knee injury from her doctor.";
    fns.psSwitch(false); ps = fns.postSheetNow();
    assert.deepStrictEqual([!!ps.own, ps.ta.value], [false, ""], "With Avery: an empty box");
    ps.ta.value = "Brace before you go down.";
    fns.psSwitch(true); ps = fns.postSheetNow();
    assert.deepStrictEqual([!!ps.own, ps.ta.value], [true, "She is hiding a knee injury from her doctor."], "Only you: its own words, still there");
    fns.closePosts(); fns.openPosts(t, { rows: [r] }); ps = fns.postSheetNow();
    assert.deepStrictEqual([!!ps.own, ps.ta.value], [false, "Brace before you go down."], "reopened with both waiting: on With Avery, with its own words");
    fns.psSwitch(true); ps = fns.postSheetNow();
    assert.strictEqual(ps.ta.value, "She is hiding a knee injury from her doctor.", "the private words wait on Only you");
  } finally { fns.closePosts(); quiet(); app.reset(); localStorage.clear(); }
});
