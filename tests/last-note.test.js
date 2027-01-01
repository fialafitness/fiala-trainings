// v421 (the owner's asks of 31 Dec 2026: a mark on an exercise that had a note with that client, "I want to be able to always easily see the last note",
// "only last note", "both views"; "the name of the exercise and where I insert text is in the same bubble and its not completely clear where to type";
// "can I also have an option to switch to photo"; the picture 6-Clock-on-the-note-button.jpg, "build it with the clock mark"): the last words written on an
// exercise in an earlier workout of the same client: a clock on the card's note button, and the note itself on the sheet that button opens, over one
// outlined box to type in. Pictures as well as videos on an exercise. Made-up people only. The page itself, in headless Chrome: last-note-probe.mjs.
// Every test here fails on v420.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { noteEntries } from "../app/notes.js";
import { forgetVideos, videoHooks, coachVideosOn, addCoachVideo, dropCoachVideo } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const here = path.dirname(fileURLToPath(import.meta.url));
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const at = (k, h = 10) => { const d = new Date(); d.setHours(h, 20, 0, 0); d.setDate(d.getDate() + k); return d.toISOString(); };
const row = (id, name, extra = {}) => ({ id, label: "1", name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...extra });
const said = (text, k, h) => ({ id: "post" + String(k).replace("-", "m") + (h || 10), at: at(k, h), by: "client", text });
const film = (text, k, type = "mp4") => ({ id: "film" + String(k).replace("-", "m"), at: at(k), by: "client", ...(text ? { text } : {}), video: { secs: type === "jpg" ? 0 : 12, w: 406, h: 720, type } });
const mine = (id, text, k, workout, ex, h) => ({ id, at: at(k, h), text, workout: { id: workout, title: "Upper Body", date: day(k) }, ex: { id: ex, name: "Barbell Bench Press" } });
// one made-up client, today's workout t1 and the earlier ones given: { id, k (its day), rows, ... }
const seed = ({ client = false, rows = [row("a", "Barbell Bench Press"), row("b", "Seated Cable Row")], past = [], log = [], c = {}, t = {} } = {}) => {
  app.reset(); fns.leaveSettings(); fns.setPreview(false); app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, view: { name: "client", id: "c1" }, tab: "workouts", offline: false });
  maps.clients.set("c1", { id: "c1", name: "Alex Moreno", unit: "lb", notes: { log }, ...c });
  maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Upper Body", date: day(0), createdAt: at(-1), completedAt: null, skippedAt: null, rows, ...t });
  for (const { k, ...p } of past) maps.trainings.set(p.id, { clientId: "c1", title: "Upper Body", date: day(k), createdAt: at(k - 2), completedAt: at(k), skippedAt: null, ...p });
  return maps.trainings.get("t1");
};
const last = (t) => Object.fromEntries([...fns.lastNotes(t)].map(([id, n]) => [id, [n.by, n.own, n.text, n.day]]));
const done = () => { fns.setPreview(false); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };

test("the last note on an exercise: the newest words in an earlier workout of that client, whoever wrote them, the same in both views; an exercise with none has none", () => {
  const past = [
    { id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press", { posts: [said("Left shoulder felt tight.", -7)], answers: [{ id: "ans1", text: "Keep the elbows closer next time.", at: at(-6) }] }), row("x2", "Seated Cable Row")] },
    { id: "tm", k: -14, rows: [row("y1", "Barbell Bench Press", { posts: [said("Older words.", -14)] }), row("y2", "Seated Cable Row", { posts: [said("Used the wide grip.", -14)] })] },
  ];
  for (const client of [false, true]) {
    const t = seed({ client, past });
    assert.deepStrictEqual(last(t), { a: ["coach", false, "Keep the elbows closer next time.", day(-6)], b: ["client", false, "Used the wide grip.", day(-14)] }, (client ? "the client's app" : "the coach's") + ": the coach's answer is the newer, dated by the day it was written; the row's from two weeks ago");
    assert.deepStrictEqual(fns.lastNote(t, t.rows[1]).text, "Used the wide grip.", "asked for one exercise alone: the same");
  }
  assert.deepStrictEqual(last(seed({ past: [{ id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press"), row("x2", "Goblet Squat", { posts: [said("Not this one.", -7)] })] }] })), {}, "nothing said on these exercises: no mark");
  assert.deepStrictEqual(last(seed({ past: [{ id: "t0", k: -7, clientId: "c2", rows: [row("x1", "Barbell Bench Press", { posts: [said("Another client's.", -7)] })] }] })), {}, "another client's note never shows (\"with that specific client\")");
  done();
});

test("an earlier workout counts however it ended: skipped, missed or left in the middle, its words are the last note as a finished one's are", () => {
  const words = (o) => last(seed({ past: [{ id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press", { posts: [said("Left shoulder felt tight.", -7)] })], ...o }, { id: "tm", k: -14, rows: [row("y1", "Barbell Bench Press", { posts: [said("Older words.", -14)] })] }] })).a;
  for (const [how, o] of [["finished", {}], ["skipped", { completedAt: null, skippedAt: at(-7) }], ["missed", { completedAt: null, missed: true }], ["left in the middle", { completedAt: null, rows: [row("x1", "Barbell Bench Press", { setsDone: 1, repsDone: [8], posts: [said("Left shoulder felt tight.", -7)] })] }]]) assert.deepStrictEqual(words(o), ["client", false, "Left shoulder felt tight.", day(-7)], how);
  done();
});

test("earlier only: an older workout opened again looks back from its own day, never at what came after it; two on one day by which was made first", () => {
  const t = seed({ past: [
    { id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press", { posts: [said("A week ago.", -7)] })] },
    { id: "tm", k: -14, rows: [row("y1", "Barbell Bench Press", { posts: [said("Two weeks ago.", -14)] })] },
  ], rows: [row("a", "Barbell Bench Press", { posts: [said("Today.", 0)] })] });
  assert.deepStrictEqual(last(t), { a: ["client", false, "A week ago.", day(-7)] }, "today's: last week's (its own words of today are the chat's, not the last note)");
  assert.deepStrictEqual(last(maps.trainings.get("t0")), { x1: ["client", false, "Two weeks ago.", day(-14)] }, "last week's: the week before");
  assert.deepStrictEqual(last(maps.trainings.get("tm")), {}, "the first: nothing before it");
  const two = seed({ past: [{ id: "am", k: 0, createdAt: at(-3), rows: [row("x1", "Barbell Bench Press", { posts: [said("This morning.", 0, 7)] })] }, { id: "pm", k: 0, createdAt: at(-1, 23), rows: [row("y1", "Barbell Bench Press", { posts: [said("This evening.", 0, 19)] })] }] });
  assert.deepStrictEqual(last(two), { a: ["client", false, "This morning.", day(0)] }, "the same day: the one made before it, as Last time's weights");
  done();
});

test("only words count: a video or a picture sent with none says nothing here, one sent with words says them; blanks are no words; the exercise twice in a workout: the newer of the two", () => {
  const past = (rows) => [{ id: "t0", k: -7, rows }, { id: "tm", k: -14, rows: [row("y1", "Barbell Bench Press", { posts: [said("The words before it.", -14)] })] }];
  assert.deepStrictEqual(last(seed({ past: past([row("x1", "Barbell Bench Press", { posts: [film("", -7), film("", -6, "jpg"), { id: "blank", at: at(-7), by: "client", text: "  " }] })]) })), { a: ["client", false, "The words before it.", day(-14)] });
  assert.deepStrictEqual(last(seed({ past: past([row("x1", "Barbell Bench Press", { posts: [film("How does my back look?", -7)] })]) })), { a: ["client", false, "How does my back look?", day(-7)] });
  assert.deepStrictEqual(last(seed({ past: past([row("x1", "Barbell Bench Press", { posts: [said("The first time round.", -7, 9)] }), row("x2", "Barbell Bench Press", { posts: [said("The second.", -7, 11)] })]) })), { a: ["client", false, "The second.", day(-7)] });
  assert.deepStrictEqual(last(seed({ past: past([row("x1", "Barbell Bench Press", { clientNote: "From before the chat.", clientNoteBy: "client", clientNoteAt: at(-7) })]) })), { a: ["client", false, "From before the chat.", day(-7)] }, "a note of the old kind (before v337) counts too");
  done();
});

test("words sent with a video that never went are not the last note: the coach's screen and the client's app show the same one", async () => {
  const past = [{ id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press", { posts: [said("Left shoulder felt tight.", -7)] })] }], t = seed({ past });
  videoHooks.shrink = async () => { throw new Error("refused"); };
  try { const id = addCoachVideo("t0", "x1", { text: "Never sent.", file: new Blob(["mov"], { type: "video/mp4" }), meta: { secs: 5, w: 406, h: 720 }, own: false }); for (let i = 0; i < 600 && (coachVideosOn("t0", "x1")[0] || {}).q !== "lost"; i++) await tick(3);
    assert.strictEqual(coachVideosOn("t0", "x1")[0].q, "lost"); assert.deepStrictEqual(last(t), { a: ["client", false, "Left shoulder felt tight.", day(-7)] }); dropCoachVideo(id);
  } finally { videoHooks.shrink = null; await forgetVideos(); done(); }
});

test("the coach's note only the coach sees is the last note on the coach's own screens alone: never in the client's app, nor in the coach's Client view, which show the last one both can see, or none", () => {
  const shared = { id: "tm", k: -14, rows: [row("y1", "Barbell Bench Press", { posts: [said("Felt strong today.", -14)] })] }, bare = { id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press")] };
  const log = [mine("n1", "Ask about the old shoulder injury.", -7, "t0", "x1"), { id: "n2", at: at(-2), text: "Moves house in March." }, { id: "n3", at: at(-1), text: "On the whole workout.", workout: { id: "t0", title: "Upper Body", date: day(-7) } }];
  let t = seed({ past: [bare, shared], log });
  assert.deepStrictEqual(last(t), { a: ["coach", true, "Ask about the old shoulder injury.", day(-7)] }, "the coach's screen: the private one, marked so (not the one on the client, nor on the whole workout)");
  fns.setPreview(true); assert.deepStrictEqual(last(t), { a: ["client", false, "Felt strong today.", day(-14)] }, "Client view: the last one the client can see"); fns.setPreview(false);
  t = seed({ client: true, past: [bare, shared], log }); assert.deepStrictEqual(last(t), { a: ["client", false, "Felt strong today.", day(-14)] }, "the client's app the same, even were the private notes there (the server never sends them)");
  t = seed({ client: true, past: [bare], log }); assert.deepStrictEqual(last(t), {}, "none that the client can see: no mark at all");
  t = seed({ past: [bare], log }); fns.setPreview(true); assert.deepStrictEqual(last(t), {}); fns.setPreview(false);
  t = seed({ past: [{ ...bare, rows: [row("x1", "Barbell Bench Press", { answers: [{ id: "ans1", text: "Shared, the same day, later.", at: at(-7, 18) }] })] }], log });
  assert.deepStrictEqual(last(t), { a: ["coach", false, "Shared, the same day, later.", day(-7)] }, "one of each on the same workout: the newer");
  done();
});

test("an exercise given a new name since is still itself; the gym, the coach's templates and a child's workout have no last note", () => {
  const t = seed({ rows: [row("a", "Barbell Single-Arm Row")], past: [{ id: "t0", k: -7, rows: [row("x1", "Barbell one-arm row", { posts: [said("Grip gave out first.", -7)] })] }] });
  assert.deepStrictEqual(last(t), { a: ["client", false, "Grip gave out first.", day(-7)] }, "logged under its old name");
  const g = { ...fns.gymOf("c1") }; g.rows = [row("gym", "Barbell Single-Arm Row")]; assert.deepStrictEqual(last(g), {}, "Record Your Gym has its own page of notes");
  const y = new Date().getFullYear(), past = [{ id: "t0", k: -7, rows: [row("x1", "Barbell Bench Press", { posts: [said("A child's.", -7)] })] }];
  assert.deepStrictEqual(last(seed({ past, c: { birthday: (y - 9) + "-05-02", parent: { name: "Chris Lee", phone: "1" }, choices: { child: { state: "agreed", at: at(-20) } } } })), {}, "a child's workout has no note sheet at all");
  const tpl = "00000000-0000-4000-8000-0000000000f1"; seed(); maps.clients.set(tpl, { id: tpl, name: "Templates", unit: "lb" }); const T = (id, k, extra) => ({ id, clientId: tpl, title: "Upper Body", date: day(k), createdAt: at(k), completedAt: null, skippedAt: null, rows: [row(id + "a", "Barbell Bench Press", extra)] });
  maps.trainings.set("p0", T("p0", -7, { answers: [{ id: "ans1", text: "On a template.", at: at(-7) }] })); maps.trainings.set("p1", T("p1", 0)); assert.deepStrictEqual(last(maps.trainings.get("p1")), {});
  done();
});

// ---- pictures on an exercise, end to end: the phone's own reading and shrinking stood in for (several.test.js the same) ----
const C = "9d1b4c7e-5555-4a3c-9e5b-2d4f6a8c0e1b", W = "9d1b4c7e-6666-4a3c-9e5b-2d4f6a8c0e1b"; let n = 0;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 3000 && !ok(); i++) await tick(3); assert.ok(ok(), what); };
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Rowan Example", unit: "lb", email: "rowan@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(0), createdAt: at(-3), completedAt: null, skippedAt: null, rows: [row("sq", "Back Squat")] }, { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data))) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {      // as client-videos.sql has it since v351: a picture on any exercise, never only the gym's
    const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row), v = p_post.video; if (!r) throw new Error("not allowed");
    if (v && (!["mp4", "webm", "jpg"].includes(v.type) || (v.type === "jpg" ? v.secs !== 0 : !(v.secs > 0 && v.secs <= 125)))) throw new Error("bad video");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(p_post.text ? { text: p_post.text } : {}), ...(v ? { video: { secs: v.secs, w: v.w, h: v.h, type: v.type } } : {}) }; r.posts.push(p); s.updated_at = "2026-12-31T19:10:" + String(10 + n++) + ".000Z"; return p;
  };
  return sb;
};
const sign = async (sb, client) => {
  app.reset(); fns.leaveSettings(); localStorage.clear(); fns.setPreview(false);
  app.set({ sb, signedIn: true, clientMode: client, myClientId: client ? C : null, backend: client ? fns.clientBackend : fns.cloudBackend, sessionEmail: client ? "rowan@x.com" : "coach@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false, templateDraft: null });
  await fns.syncDownNow(); await settle();
  videoHooks.probe = async (f) => (f.type.startsWith("image/") ? { secs: 0, w: 4032, h: 3024, photo: true } : { secs: 20, w: 1080, h: 1920 });
  videoHooks.shrink = async (f) => (f.type.startsWith("image/") ? { blob: new Blob(["jpegbytes"], { type: "image/jpeg" }), type: "jpg", w: 2048, h: 1536, secs: 0, poster: null } : { blob: new Blob(["mp4bytes"], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs: 20, poster: new Blob(["poster"], { type: "image/jpeg" }) });
};
const signOff = async () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); fns.closePosts(); fns.dropDrafts(); await forgetVideos(); videoHooks.shrink = null; videoHooks.probe = null; done(); };
const PHOTO = () => new File(["heic"], "IMG_1.HEIC", { type: "image/heic" }), CLIP = () => new File(["mov"], "IMG_2.MOV", { type: "video/quicktime" });
const send = async (files, words, own) => {
  const t = maps.trainings.get(W); fns.openPosts(t, { rows: t.rows }); if (own) fns.psSwitch(true);
  let over = false; fns.pickedFiles(files).then(() => { over = true; }); for (let i = 0; i < 400 && !over; i++) { fns.askClose(); await tick(2); }   // OK on an alert, were one up (before v421: "Can't Use These Pictures")
  assert.deepStrictEqual([over, fns.whyNot()], [true, []], "taken, nothing refused"); fns.postSheetNow().ta.value = words;
  document.getElementById("psOk").disabled = false; fns.sendPost({ detail: 0 }); assert.strictEqual(fns.postSheetNow(), null, "sent: the sheet closed");
};
const onServer = (sb) => sb.tables.ft_trainings.get(W).data.rows[0], filesOf = (sb) => [...sb.storage.files.keys()].map((k) => k.replace(C, "C").replace(/[^/]+\.(\w+)$/, "*.$1")).sort();

test("a picture on an exercise, from the client: sent with its words as a video is, up on the server as one picture file, no refusal and no \"Pictures go with Record Your Gym\"", async () => {
  const sb = server(); await sign(sb, true);
  try {
    await send([PHOTO(), CLIP()], "Is my grip right?");
    await until(() => (onServer(sb).posts || []).length === 2, "both on the server"); await settle();
    assert.deepStrictEqual(onServer(sb).posts.map((p) => [p.text || "", p.video.type, p.video.secs]), [["Is my grip right?", "jpg", 0], ["", "mp4", 20]]);
    assert.deepStrictEqual(filesOf(sb), ["videos/C/*.jpg", "videos/C/*.jpg", "videos/C/*.mp4"], "the picture one file, the video two (its own picture)");
  } finally { await signOff(); }
});

test("a picture from the coach: With the client it goes into the conversation; Only You it stays a picture among the private notes, in the folder the client can never read", async () => {
  const sb = server(); await sign(sb, false);
  try {
    await send([PHOTO()], "Hands here.");
    await until(() => !coachVideosOn(W, "sq").length, "up"); await settle();
    assert.deepStrictEqual((onServer(sb).answers || []).map((a) => [a.text, a.video.type, a.video.secs]), [["Hands here.", "jpg", 0]]); assert.deepStrictEqual(filesOf(sb), ["videos/C/*.jpg"]);
    await send([PHOTO()], "For my own records.", true);
    await until(() => !coachVideosOn(W, "sq").length, "up"); await settle();
    const log = noteEntries(sb.tables.ft_clients.get(C).data); assert.deepStrictEqual(log.map((x) => [x.text, x.ex && x.ex.id, x.video && x.video.type]), [["For my own records.", "sq", "jpg"]], "read back as the picture it is (v420 read it as a video)");
    assert.deepStrictEqual(filesOf(sb), ["videos/C/*.jpg", "videos/coach/C/*.jpg"]); assert.strictEqual((onServer(sb).answers || []).length, 1, "nothing of it on the workout the client reads");
  } finally { await signOff(); }
});

test("a private picture another device still on v420 has written back as a video is a picture again: it has no length, and a video always has", () => {
  const kind = (video) => noteEntries({ notes: { log: [{ id: "n1", at: at(0), text: "For my own records.", video }] } })[0].video.type;
  assert.deepStrictEqual([kind({ secs: 0, w: 2048, h: 1536, type: "mp4" }), kind({ secs: 0, w: 2048, h: 1536, type: "jpg" }), kind({ secs: 0.1, w: 406, h: 720, type: "mp4" }), kind({ secs: 12, w: 406, h: 720, type: "webm" })], ["jpg", "jpg", "mp4", "webm"]);
});

// ---- the page itself (last-note-probe.mjs, once for all of these) ----
let page = null; const look = () => page || (page = JSON.parse(execFileSync(process.execPath, [path.join(here, "last-note-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop()));
const scene = (k) => { const s = look()[k]; assert.ok(s, look().error || k); assert.ok(!s.error, k + ": " + s.error); return s; };

test("the card's note button says the same in both views, and has the clock when an earlier workout has a note and today's has none; today's own dot wins; the private note's clock is on the coach's screen alone", () => {
  const marks = (k) => scene(k).btns.map((b) => [b.words, b.clock, b.dot]), none = ["Note or Video", false, ""], clock = ["Note or Video", true, ""];
  assert.deepStrictEqual(marks("cards_coach"), [clock, none, none, ["See Note", false, "new"], clock], "the coach: a note last week; none; a video with no words; a note today; a private one");
  assert.deepStrictEqual(marks("cards_client"), [clock, none, none, ["See Note", false, "read"], none], "the client: the same, and not a sign of the private one");
  assert.deepStrictEqual(marks("cards_preview"), [clock, none, none, ["See Note", false, "new"], none], "the coach's Client view: as the client's");
  for (const [k, whom] of [["cards_coach", "Alex"], ["cards_client", "your coach"], ["cards_preview", "Alex"]]) {
    const s = scene(k), b = s.btns[0]; assert.strictEqual(b.aria, "Note or Video for " + whom + ", last note " + s.when, "VoiceOver says there is one, and its day"); assert.strictEqual(s.btns[1].aria, "Note or Video for " + whom); assert.strictEqual(s.text, false, "no note's words on the page itself: a tap on the button shows them");
    assert.deepStrictEqual([b.clockBox.w, b.clockBox.h], [14, 14]); assert.ok(b.clockBox.r > b.icon.r && b.clockBox.y < b.icon.y, "on the icon's top right corner, where the dot is"); assert.ok(b.wordsBox.x - b.clockBox.r >= 2.5, "clear of the words (" + (b.wordsBox.x - b.clockBox.r).toFixed(2) + ")");
    assert.strictEqual(b.face[0], b.face[1], "in the text's own colour, not the dot's red or purple (\"different than purple badge\")"); assert.ok(b.btn.r <= 402 && b.wordsBox.r <= b.btn.r, "the button whole on a 402-point phone");
  }
});

test("the sheet that button opens, both views: the name on its own, then the last note with whose it was and its day, then one outlined box, the only place to type", () => {
  const line = ["name", "lastcap", "last", "newcap", "box", "foot"], NOTE = "Left shoulder felt tight. See https://example.com/shoulder";
  for (const [k, title, who, fresh, label] of [["sheet_with", "Note to Alex", "Last Note from Alex", "New Note", "Note to Alex"], ["sheet_only", "Private Note", "Last Note from Alex", "New Private Note", "Private Note"], ["sheet_preview", "Note to Alex", "Last Note from Alex", "New Note", "Note to Alex"], ["sheet_with_his", "Note to Alex", "Your Last Note", "New Note", "Note to Alex"], ["sheet_client", "Note to Your Coach", "Your Last Note", "New Note", "Note to Your Coach"], ["sheet_client_his", "Note to Your Coach", "Last Note from Michal", "New Note", "Note to Your Coach"]]) {
    const s = scene(k); assert.deepStrictEqual([s.up, s.title, s.order, s.name, s.nameInCard], [true, title, line, "Barbell Bench Press", false], k);
    assert.deepStrictEqual(s.cap, { who, day: scene("sheet_with").when, lock: false, hidden: "" }, k); assert.strictEqual(s.said, NOTE, k + ": its words, whole"); assert.deepStrictEqual(s.links, ["https://example.com/shoulder"], "its link a link");
    assert.deepStrictEqual([s.fresh, s.boxes, s.hint, s.label, s.tools], [fresh, 1, "Type your note here", label, true], k);
    assert.strictEqual(s.edge[1], "solid"); assert.strictEqual(s.edge[2], s.edge[3], "the box's edge in the app's purple"); assert.ok(parseFloat(s.edge[0]) >= 1);
    assert.ok(s.top.b < s.nameBox.y && s.nameBox.b < s.capBox.y && s.capBox.b <= s.saidBox.y && s.saidBox.b < s.box.y && s.box.b < s.body.b, k + ": one under the other, clear of the bar"); assert.ok(s.text.x > s.box.x && s.text.r < s.box.r && s.text.y > s.box.y && s.text.b < s.box.b, "the words typed inside the box"); assert.ok(Math.abs(s.dayBox.r - s.saidBox.r) < 0.6 && Math.abs(s.nameBox.x - s.saidBox.x) < 0.6, "the day at the right, everything else on one left edge");
  }
  assert.deepStrictEqual(scene("taps"), { edge: true, foot: true, note: false }, "a finger anywhere in the outlined box types in it; one on the last note does not");
  const b = scene("box"); assert.ok(b.short && b.short.every((d) => d <= 2), "the typing box fills the outline to its edge (" + b.short + " short of it)"); assert.deepStrictEqual([b.on, b.lost, b.still], [true, [], true], "typing, a finger at any edge of it: the caret never leaves the box, not even for a moment");
  assert.deepStrictEqual(b.label, [["New Note", false, "none"]], "the caption is the box's own label, so iOS never reads the last note's words for what the box is for (a \"last\" in them had it offer AutoFill Contact, measured on the iOS 27.2 simulator), and takes no tap itself");
});

test("a very long last note shows ten lines, six on a short screen, and More under them, so the box to type in is in sight as the sheet opens; More shows the whole; a note that fits has no More", () => {
  const s = scene("long"), seen = (x) => [x.lines, x.more, x.all];
  assert.deepStrictEqual(seen(s.first), [10, "More", 30], "thirty lines"); assert.ok(s.first.whole, "the whole box to type in is on screen"); assert.ok(s.first.at.h >= 44, "a thumb's height");
  assert.deepStrictEqual([...seen(s.open), s.open.inside], [30, false, 30, true], "More: every line, no More left, the keyboard's place still on the sheet"); assert.deepStrictEqual([...seen(s.drawn), s.drawn.title], [30, false, 30, "Private Note"], "the sheet drawn again (Only You): still whole"); assert.deepStrictEqual(seen(s.again), [10, "More", 30], "opened anew: ten lines again");
  assert.deepStrictEqual([seen(s.eleven), seen(s.ten)], [[10, "More", 11], [10, false, 10]], "cut only past ten lines"); assert.deepStrictEqual(seen(s.narrow), [10, "More", 10], "a window made narrower, so its lines wrap: More comes");
  assert.deepStrictEqual(seen(s.short), [6, "More", 30]); assert.ok(s.short.line, "a short screen: where to type is in sight");
});

test("a sheet longer than the screen scrolls under a finger or a wheel over the box too, itself still: the box fills its outline, so on a small phone most of the sheet is the box", () => {
  const o = scene("long").over; assert.ok(o.room > 200 && o.from > 200, "a long last note opened whole: " + JSON.stringify(o));
  assert.ok(o.from - o.finger >= 40, "a finger drawn down over the box, " + JSON.stringify(o)); assert.ok(o.finger - o.wheel >= 40, "a wheel's turn over it, " + JSON.stringify(o)); assert.ok(o.sheet.every((y) => y === o.sheet[0]), "the sheet stood still, " + JSON.stringify(o));
});

test("a note typed there and sent is today's own: the clock goes, and the sheet is the chat as it was, with none of last week's words; none before: the box alone", () => {
  const c = scene("sent_client"), h = scene("sent_coach");
  for (const s of [c, h]) { assert.deepStrictEqual([s.before, s.off, s.on, s.closed, s.kept], [["Note or Video", true], true, true, true, ["Better today."]]); assert.strictEqual(s.after[1], false, "no clock now"); assert.deepStrictEqual(s.sheet, { order: ["card", "chat"], chat: true, cap: null, boxes: 0, text: false }); }
  assert.deepStrictEqual(h.after, ["See Note", false, "read"]);
  const n = scene("none"); assert.deepStrictEqual([n.btn, n.order, n.cap, n.said, n.boxes], [["Note or Video", false], ["name", "newcap", "box", "foot"], null, null, 1]);
});

test("the coach's private note: last week's under its lock, said to VoiceOver too; one of today: the list of today's, then the box; a superset opens on the exercise with the note; Record Your Gym has the box and no last note", () => {
  const p = scene("private"); assert.deepStrictEqual([p.btn, p.cap, p.said], [["Note or Video", true], { who: "Your Last Note", day: p.when, lock: true, hidden: "Only you see it." }, "Ask about the old injury."]);
  const t = scene("private_today"); assert.deepStrictEqual([t.btn, t.title, t.order, t.ownRows, t.fresh, t.said], [["See Note", false], "Private Note", ["name", "own", "newcap", "box", "foot"], 1, "New Private Note", null]);
  const s = scene("superset"), all = ["name", "lastcap", "last", "newcap", "box", "foot"]; assert.deepStrictEqual(s, { btns: [["Note or Video", true]], first: { rid: "b", order: all, said: "Grip gave out." }, names: ["Barbell Bench Press", "Seated Cable Row"], other: { rid: "a", order: ["name", "newcap", "box", "foot"], said: null } });
  const g = scene("gym"); assert.deepStrictEqual([g.title, g.order, g.boxes, g.hint, g.fresh, g.cap], ["Gym & Equipment", ["hint", "box", "foot"], 1, "Describe your gym, or add a picture or video of it", null, null]);
});

test("a picture only the coach sees, still on this device: the card says so and the sheet opens on Only You, on its way or not sent, and a tap on it shows a picture, never the video player", () => {
  const s = scene("private_picture"); assert.deepStrictEqual(s.going, { btn: "Picture", clock: false, title: "Private Note", rows: ["Picture, Sending\u2026"], shown: [true, ""] });
  assert.deepStrictEqual(s.lost, { btn: "See Note", clock: false, dot: "read", title: "Private Note", rows: ["Picture, Not sent: the server didn’t take this picture. Delete it, then try again."] });
});

test("a superset whose second exercise has the last note: words left unsent on the first are there again when the sheet is opened again", () => { assert.deepStrictEqual(scene("superset_draft"), { first: "b", again: "a", words: "On the bench" }); });

test("the clock follows the notes: one that reaches an earlier workout while today's is on screen brings it, one deleted there takes it away", () => { assert.deepStrictEqual(scene("late"), [false, true, false]); });

test("pictures on an exercise: the library's and the camera's boxes and the chat's + take both, what is picked waits inside the outlined box, and the words for one that could not go say picture", () => {
  const s = scene("pictures"); assert.deepStrictEqual([s.accept, s.capture], [["image/*,video/*", "image/*,video/*", "image/*,video/*"], "environment"], "the camera opens with its own Photo and Video");
  assert.deepStrictEqual(s.labels, ["Choose pictures or videos", "Take a picture or video", "Add pictures or videos", "Add pictures or videos"]);
  assert.deepStrictEqual([s.off, s.lib, s.cam], [true, { n: 2, xs: ["Remove picture", "Remove picture"], ok: true, ask: false }, { n: 3, xs: ["Remove picture", "Remove picture", "Remove picture"], ok: true, ask: false }], "two from the library, then one from the camera: a row of three, the ✓ on, nothing refused");
  assert.deepStrictEqual(scene("lost"), { prep: { btn: "Not Sent", meta: ["Not sent: the app closed before the picture was ready. Delete it, then add the picture again."] }, big: { btn: "Not Sent", meta: ["Not sent: this picture is too large. Try another one."] }, video: { btn: "Not Sent", meta: ["Not sent: this video is too large. Film a shorter one."] } });
});

test("the words that go with it: the app and both policies, texts and pages, say pictures as well as videos on an exercise", () => {
  const read = (f) => fs.readFileSync(path.join(here, "..", f), "utf8").replace(/&#39;|&rsquo;|\u2019/g, "'"), src = read("app/main.js");
  assert.ok(!src.includes("Pictures go with Record Your Gym"), "the refusal is gone"); assert.ok(!/most it can[^\n]{0,40}notes and videos|notes and videos, the most it can/.test(src));
  for (const f of ["policies/privacy.md", "privacy.html"]) for (const w of ["a video of your form of up to 2 minutes with a small picture taken from it, or a picture, when you sent each", "words, a video of up to 2 minutes with a small picture taken from it, or a picture, when each was sent", "videos and pictures your coach keeps for themselves on an exercise", "A video or picture your coach keeps for themselves is in a folder only your coach can open"]) assert.ok(read(f).includes(w), f + ": " + w);
  for (const f of ["policies/health-privacy.md", "health-privacy.html"]) for (const w of ["Notes, videos and pictures that mention or show your health", "a video or picture of your form you send your coach (deleted 7 days after your coach first opens it, or 30 days after you send it)"]) assert.ok(read(f).includes(w), f + ": " + w);
});
