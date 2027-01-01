// v351 (the owner's ask, 5 Dec 2026: "I want to be able to add more than one video and picture at the time", for the gym and the exercise notes,
// the + in a chat too; then "Built as shown" after the picture Several-at-once.jpg): several picked at once wait in a row, each with its ✕, and each
// is sent as its own item, the words once (with the first); up to 10 at a time, never past the exercise's 20 or the gym's 300; pictures only for the
// gym. Made-up people only. (The row's ✕ and the one-after-another making smaller are checked on the iOS simulator: no video or canvas in Node.)
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { forgetVideos, videoHooks, coachVideosOn } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "5a1c9e3d-3333-4b2c-8d4e-6f7a8b9c0d1e", W = "5a1c9e3d-4444-4b2c-8d4e-6f7a8b9c0d1e", G = "67796d00" + C.slice(8);
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-05T19:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const server = ({ gymPosts = null, exPosts = 0 } = {}) => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Rowan Example", unit: "lb", email: "rowan@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  const legs = { id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back Squat")] };
  if (exPosts) legs.rows[0].posts = Array.from({ length: exPosts }, (_, k) => ({ id: "expost" + String(k).padStart(5, "0"), at: "2026-12-05T09:00:00.000Z", by: "client", text: "Set " + k }));
  sb.seed("ft_trainings", W, legs, { client_id: C });
  if (gymPosts) sb.seed("ft_trainings", G, { id: G, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-12-05T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, posts: gymPosts }] }, { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {      // client_row_post, as client-videos.sql writes it
    if (p_row === "gym" && !sb.tables.ft_trainings.get(p_training)) {
      if (p_training !== G) throw P0001("not allowed");
      sb.seed("ft_trainings", p_training, { id: p_training, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: new Date().toISOString(), rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0 }] }, { client_id: C });
    }
    const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("not allowed");
    const text = String(p_post.text || "").trim(), v = p_post.video; if (!text && !v) throw P0001("empty post");
    if (v && (!["mp4", "webm", "jpg"].includes(v.type) || (v.type === "jpg" ? v.secs !== 0 : !(v.secs > 0 && v.secs <= 125)))) throw P0001("bad video");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    if (r.posts.length >= (s.data.kind === "gym" ? 300 : 20)) throw P0001("too many posts");
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(text ? { text } : {}), ...(v ? { video: { secs: v.secs, w: v.w, h: v.h, type: v.type } } : {}) }; r.posts.push(p); bump(s); return p;
  };
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asClient = async (sb) => {
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "rowan@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  await fns.syncDownNow(); await settle();
};
const asCoach = async (sb) => {
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: false, myClientId: null, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false });
  await fns.syncDownNow(); await settle();
};
const done = async () => { quiet(); fns.closePosts(); fns.dropDrafts(); await forgetVideos(); videoHooks.shrink = null; videoHooks.probe = null; app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };
const $ = (id) => document.getElementById(id);
// files as the phone's picker hands them (made up), read as the phone would read them (videoHooks.probe), made smaller as the phone would (videoHooks.shrink)
const pic = (k) => Object.assign(new File(["heic"], "IMG_" + k + ".HEIC", { type: "image/heic" }), { secs: 0 });
const vid = (k, secs = 20) => Object.assign(new File(["mov"], "IMG_" + k + ".MOV", { type: "video/quicktime" }), { secs });
const standIns = () => {
  videoHooks.probe = async (f) => (f.type.startsWith("image/") ? { secs: 0, w: 4032, h: 3024, photo: true } : f.unreadable ? null : { secs: f.secs, w: 1080, h: 1920 });
  videoHooks.shrink = async (f) => (f.type.startsWith("image/") ? { blob: new Blob(["jpegbytes"], { type: "image/jpeg" }), type: "jpg", w: 2048, h: 1536, secs: 0, poster: null } : { blob: new Blob(["mp4bytes"], { type: "video/mp4" }), type: "mp4", w: 406, h: 720, secs: f.secs, poster: new Blob(["poster"], { type: "image/jpeg" }) });
};
const picks = (d) => (d && d.file ? [d.file, ...(d.more || []).map((x) => x.file)] : []).map((f) => f.name);
const answerAll = async (p) => { let over = false; p.then(() => { over = true; }); for (let i = 0; i < 400 && !over; i++) { fns.askClose(); await tick(2); } assert.ok(over, "every alert answered"); };   // OK on each alert in turn

test("the gym: two pictures and a video picked at once wait in a row; two more picked join them; ✓ sends five, each its own item, the words with the first", async () => {
  const sb = server(); await asClient(sb); standIns();
  const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows });
  await fns.pickedFiles([pic(1), pic(2), vid(3)]);
  assert.deepStrictEqual(picks(fns.draftNow()), ["IMG_1.HEIC", "IMG_2.HEIC", "IMG_3.MOV"], "in the order picked");
  assert.deepStrictEqual(fns.whyNot(), [], "nothing said");
  await fns.pickedFiles([vid(4, 45), pic(5)]);
  assert.deepStrictEqual(picks(fns.draftNow()), ["IMG_1.HEIC", "IMG_2.HEIC", "IMG_3.MOV", "IMG_4.MOV", "IMG_5.HEIC"], "added to what waits, as Messages");
  fns.postSheetNow().ta.value = "Hotel gym in Tokyo: dumbbells to 50 lb, one cable machine.";
  $("psOk").disabled = false; fns.sendPost({ detail: 0 });
  const mine = () => (maps.trainings.get(G).rows[0].posts || []);
  assert.strictEqual(mine().length, 5, "five items at once on her phone");
  assert.deepStrictEqual(mine().map((p) => p.text || ""), ["Hotel gym in Tokyo: dumbbells to 50 lb, one cable machine.", "", "", "", ""], "the words once, with the first");
  assert.deepStrictEqual(mine().map((p) => p.video.type), ["jpg", "jpg", "mp4", "mp4", "jpg"]);
  for (let i = 0; i < 2000 && !((sb.tables.ft_trainings.get(G) && (sb.tables.ft_trainings.get(G).data.rows[0].posts || []).length) === 5); i++) await tick(3);
  await settle();
  const up = sb.tables.ft_trainings.get(G).data.rows[0].posts;
  assert.deepStrictEqual(up.map((p) => [!!p.text, p.video.type, p.video.secs]), [[true, "jpg", 0], [false, "jpg", 0], [false, "mp4", 20], [false, "mp4", 45], [false, "jpg", 0]], "five on the server, in order");
  const files = [...sb.storage.files.keys()].filter((k) => k.startsWith("videos/" + C + "/"));
  assert.strictEqual(files.length, 3 + 2 * 2, "a picture one file, a video two (its picture)");
  assert.strictEqual(fns.draftNow(), null, "the sheet closed, nothing waiting");
  await done();
});

test("an exercise takes pictures as well as videos (v421, his ask of 31 Dec 2026: \"can I also have an option to switch to photo\"; before, pictures were for the gym alone); a video over 2 minutes is left out and said", async () => {
  const sb = server(); await asClient(sb); standIns();
  const t = maps.trainings.get(W); fns.openPosts(t, { rows: [t.rows[0]] });
  const p = fns.pickedFiles([pic(1), vid(2), pic(3), vid(4, 150), vid(5)]); await answerAll(p);
  assert.deepStrictEqual(picks(fns.draftNow()), ["IMG_1.HEIC", "IMG_2.MOV", "IMG_3.HEIC", "IMG_5.MOV"]);
  assert.deepStrictEqual(fns.whyNot(), ["Video Is Too Long | One video is over 2 minutes, so it wasn’t added. Trim it in Photos (Edit, then drag the ends)."]);
  const one = fns.pickedFiles([vid(6, 200)]); await answerAll(one);
  assert.deepStrictEqual(fns.whyNot(), ["Video Is Too Long | Videos can be up to 2 minutes. Trim it in Photos (Edit, then drag the ends), or film a shorter one."], "one picked: the words as before");
  assert.deepStrictEqual(picks(fns.draftNow()), ["IMG_1.HEIC", "IMG_2.MOV", "IMG_3.HEIC", "IMG_5.MOV"], "what waited stays");
  await done();
});

test("up to 10 at a time: twelve picked, ten wait and the other two are said; the exercise's 20: with 18 there, two of four are taken", async () => {
  const sb = server(); await asClient(sb); standIns();
  const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows });
  const p = fns.pickedFiles(Array.from({ length: 12 }, (_, k) => pic(k + 1))); await answerAll(p);
  assert.strictEqual(picks(fns.draftNow()).length, fns.PICK_MAX); assert.strictEqual(fns.PICK_MAX, 10);
  assert.deepStrictEqual(fns.whyNot(), ["Up to 10 at a Time | 2 weren’t added. Send these, then add the rest."]);
  await done();
  const sb2 = server({ exPosts: 18 }); await asClient(sb2); standIns();
  const t = maps.trainings.get(W); fns.openPosts(t, { rows: [t.rows[0]] });
  assert.ok(fns.postSheetNow().chat, "with notes there, the sheet is the chat: its + picks");
  fns.setChatPick(W + "/sq"); const q = fns.chatPickedAll([vid(1), vid(2), vid(3), vid(4)]); await answerAll(q);
  assert.strictEqual(fns.chatVids().get(W + "/sq").more.length + 1, 2, "two fit");
  assert.deepStrictEqual(fns.whyNot(), ["This exercise holds 20 notes | Not all of them fit: it holds 20 notes, pictures and videos, the most it can."], "(v421: an exercise holds pictures too)");
  await done();
});

test("a chat's +: several wait in its box, more picked join them; Send makes each its own item (the words with the first) and empties the box", async () => {
  const sb = server({ gymPosts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym." }] }); await asClient(sb); standIns();
  const g = maps.trainings.get(G); fns.openPosts(g, { rows: g.rows }); assert.ok(fns.postSheetNow().chat);
  const key = G + "/gym"; fns.setChatPick(key);
  await fns.chatPickedAll([pic(1), vid(2)]); await fns.chatPickedAll([pic(3)]);
  const v = fns.chatVids().get(key); assert.deepStrictEqual([v.file.name, ...v.more.map((x) => x.file.name)], ["IMG_1.HEIC", "IMG_2.MOV", "IMG_3.HEIC"]);
  $("psChatText").value = "The second gym, near the office."; fns.sendChat();
  const mine = maps.trainings.get(G).rows[0].posts;
  assert.deepStrictEqual(mine.map((p) => [p.text || "", p.video ? p.video.type : null]), [["Hotel gym.", null], ["The second gym, near the office.", "jpg"], ["", "mp4"], ["", "jpg"]]);
  assert.ok(!fns.chatVids().has(key), "the box is empty again");
  await settle();
  await done();
});

test("his view: two pictures picked on her gym go as two answers, the words with the first", async () => {
  const sb = server({ gymPosts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym." }] }); await asCoach(sb); standIns();
  const g = maps.trainings.get(G); fns.openPosts(g, { rows: g.rows }); assert.ok(fns.postSheetNow().chat);
  fns.setChatPick(G + "/gym"); await fns.chatPickedAll([pic(1), pic(2)]);
  $("psChatText").value = "Use the cable machine for rows."; fns.sendChat();
  assert.strictEqual(coachVideosOn(G, "gym").length, 2, "both wait here until their files are up");
  for (let i = 0; i < 4000 && coachVideosOn(G, "gym").length; i++) await tick(2);
  await settle();
  const ans = sb.tables.ft_trainings.get(G).data.rows[0].answers || [];
  assert.deepStrictEqual(ans.map((a) => [a.text || "", a.video && a.video.type]), [["Use the cable machine for rows.", "jpg"], ["", "jpg"]]);
  await done();
});

test("the markup: the library picks several (the sheet's and the chat's); the camera takes one, a picture or a video (v421)", async () => {
  const fs = await import("node:fs"); const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes('<input type="file" id="chatLib" accept="image/*,video/*" multiple hidden>'));
  assert.ok(html.includes('<input type="file" id="psLib" accept="image/*,video/*" multiple hidden>'));
  assert.ok(html.includes('<input type="file" id="psCam" accept="image/*,video/*" capture="environment" hidden>'));
  assert.ok(html.includes(".pick-row.many .vthumb.big { width: 92px; height: 122px; border-radius: 12px; }"), "several: 92 by 122, as the picture he approved");
});

test("check round 33 (R33-4): a second + pick while the first is still being read: together never past the exercise's 20 (none dropped silently at Send), nor past 10", async () => {
  const sb = server({ exPosts: 18 }); await asClient(sb); standIns();
  const slow = videoHooks.probe; videoHooks.probe = async (f) => { await tick(10); return slow(f); };   // a phone reads each file in its own time
  const t = maps.trainings.get(W); fns.openPosts(t, { rows: [t.rows[0]] }); assert.ok(fns.postSheetNow().chat);
  const key = W + "/sq"; fns.setChatPick(key);
  const a = fns.chatPickedAll([vid(1), vid(2)]), b = fns.chatPickedAll([vid(3), vid(4)]); await answerAll(Promise.all([a, b]));
  assert.deepStrictEqual(picks(fns.chatVids().get(key)), ["IMG_1.MOV", "IMG_2.MOV"], "two fit: 18 there");
  assert.deepStrictEqual(fns.whyNot(), ["This exercise holds 20 notes | They don’t fit: it holds 20 notes, pictures and videos, the most it can."], "the other two said");
  await done();
  const sb2 = server({ gymPosts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym." }] }); await asClient(sb2); standIns();
  const slow2 = videoHooks.probe; videoHooks.probe = async (f) => { await tick(10); return slow2(f); };
  const g = maps.trainings.get(G); fns.openPosts(g, { rows: g.rows }); assert.ok(fns.postSheetNow().chat); const gk = G + "/gym"; fns.setChatPick(gk);
  const c = fns.chatPickedAll(Array.from({ length: 8 }, (_, k) => pic(k + 1))), d = fns.chatPickedAll(Array.from({ length: 8 }, (_, k) => pic(k + 11))); await answerAll(Promise.all([c, d]));
  assert.strictEqual(picks(fns.chatVids().get(gk)).length, fns.PICK_MAX, "ten at most");
  assert.deepStrictEqual(fns.whyNot(), ["Up to 10 at a Time | 6 weren’t added. Send these, then add the rest."]);
  await done();
});

test("check round 33 (R33-6): picked at once, they reach the coach in the order picked (a picture made smaller in a second waits for the video picked before it), the words with the first", async () => {
  const sb = server(); await asClient(sb); standIns();
  const quick = videoHooks.shrink; videoHooks.shrink = async (f, onP, job) => { if (!f.type.startsWith("image/")) await tick(300); return quick(f, onP, job); };   // a video takes its length to make smaller, a picture a moment
  const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows });
  await fns.pickedFiles([vid(1, 30), pic(2), pic(3)]);
  fns.postSheetNow().ta.value = "The squat rack, then the dumbbells."; $("psOk").disabled = false; fns.sendPost({ detail: 0 });
  for (let i = 0; i < 3000 && !((sb.tables.ft_trainings.get(G) && (sb.tables.ft_trainings.get(G).data.rows[0].posts || []).length) === 3); i++) await tick(3);
  await settle();
  const up = sb.tables.ft_trainings.get(G).data.rows[0].posts;
  assert.deepStrictEqual(up.map((p) => [p.text || "", p.video.type]), [["The squat rack, then the dumbbells.", "mp4"], ["", "jpg"], ["", "jpg"]], "on the server (and so for the coach, by its times) in the order picked");
  await done();
});

test("check round 33 (R33-6): his, picked at once, go on the record in the order picked", async () => {
  const sb = server({ gymPosts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym." }] }); await asCoach(sb); standIns();
  const quick = videoHooks.shrink; videoHooks.shrink = async (f, onP, job) => { if (!f.type.startsWith("image/")) await tick(300); return quick(f, onP, job); };
  const g = maps.trainings.get(G); fns.openPosts(g, { rows: g.rows }); fns.setChatPick(G + "/gym"); await fns.chatPickedAll([vid(1, 30), pic(2)]);
  $("psChatText").value = "Rows on the cable, then this."; fns.sendChat();
  for (let i = 0; i < 4000 && coachVideosOn(G, "gym").length; i++) await tick(2);
  await settle();
  const ans = sb.tables.ft_trainings.get(G).data.rows[0].answers || [];
  assert.deepStrictEqual(ans.map((a) => [a.text || "", a.video && a.video.type]), [["Rows on the cable, then this.", "mp4"], ["", "jpg"]]);
  await done();
});

test("check round 33 (R33-2): a video waiting its turn stays paused when the app comes back to the screen, and records from its start", async () => {
  const { execFileSync } = await import("node:child_process"); const path = await import("node:path"); const { fileURLToPath } = await import("node:url");
  const r = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "several-vis-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
  assert.strictEqual(r.playingAtOnceAfterShow, 1, "back on the screen: only the one being made smaller plays");
  assert.ok(r.bFirstRecordedFrame !== null && r.bFirstRecordedFrame <= 0.25, "the second recorded from its start (it began at " + r.bFirstRecordedFrame + " s)");
});

test("check round 34 (R34-1): a video picked first that can't be got ready, or is deleted while it is: the pictures picked after it go at once (not at the next minute's sync)", async () => {
  for (const how of ["lost", "deleted"]) {
    const sb = server(); await asClient(sb); standIns();
    const quick = videoHooks.shrink; videoHooks.shrink = async (f, onP, job) => { if (!f.type.startsWith("image/")) { for (let i = 0; i < 150 && !job.cancelled; i++) await tick(2); throw new Error(job.cancelled ? "cancelled" : "stalled"); } return quick(f, onP, job); };   // the video never gets ready (stalls, marked lost) or is deleted meanwhile; the pictures are ready at once
    const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows });
    await fns.pickedFiles([vid(1, 30), pic(2), pic(3)]);
    fns.postSheetNow().ta.value = "The rack."; $("psOk").disabled = false; fns.sendPost({ detail: 0 });
    const mine = () => maps.trainings.get(G).rows[0].posts || [];
    for (let i = 0; i < 200 && mine().filter((p) => p.q === "up").length < 2; i++) await tick(2);
    if (how === "deleted") { const { deletePost } = await import("../app/videos.js"); deletePost(G, "gym", mine().find((p) => p.video.type === "mp4").id); }
    for (let i = 0; i < 600 && ((sb.tables.ft_trainings.get(G) || { data: { rows: [{}] } }).data.rows[0].posts || []).length < 2; i++) await tick(3);
    await settle();
    const st = sb.tables.ft_trainings.get(G);
    assert.strictEqual(st ? (st.data.rows[0].posts || []).length : 0, 2, how + ": both pictures reached the server without another sync");
    await done();
  }
});

test("check round 34 (R34-1): his video picked first deleted while it is got ready: his picture picked after it goes at once", async () => {
  const sb = server({ gymPosts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym." }] }); await asCoach(sb); standIns();
  const quick = videoHooks.shrink; videoHooks.shrink = async (f, onP, job) => { if (!f.type.startsWith("image/")) { for (let i = 0; i < 2000 && !job.cancelled; i++) await tick(2); throw new Error("cancelled"); } return quick(f, onP, job); };
  const g = maps.trainings.get(G); fns.openPosts(g, { rows: g.rows }); fns.setChatPick(G + "/gym"); await fns.chatPickedAll([vid(1, 30), pic(2)]);
  $("psChatText").value = "Rows."; fns.sendChat();
  for (let i = 0; i < 300 && !coachVideosOn(G, "gym").some((x) => x.q === "up"); i++) await tick(2);
  const { dropCoachVideo } = await import("../app/videos.js"); dropCoachVideo(coachVideosOn(G, "gym").find((x) => x.video.type === "mp4").id);
  for (let i = 0; i < 600 && coachVideosOn(G, "gym").length; i++) await tick(3);
  await settle();
  assert.strictEqual((sb.tables.ft_trainings.get(G).data.rows[0].answers || []).length, 1, "his picture is on the record without another sync");
  await done();
});

test("check round 34 (R34-2): a video whose turn comes while the app is away waits for the screen, then records from its start", async () => {
  const { execFileSync } = await import("node:child_process"); const path = await import("node:path"); const { fileURLToPath } = await import("node:url");
  const r = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "several-hidden-turn-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
  assert.ok(r.aEnded, "the first ended as she left");
  assert.strictEqual(r.bPlayingWhileHidden, false, "away: the second does not play"); assert.strictEqual(r.bRecorderWhileHidden, "inactive", "away: nothing is recorded");
  assert.ok(r.bFirst !== undefined && r.bFirst <= 0.25, "back: the second recorded from its start (its first picture at " + r.bFirst + " s)");
});

test("check round 35 (R35-1): a video whose start is cut by the page leaving (she leaves as it begins, or comes back and leaves at once) is not lost: it records from its start on her return; a sign-out while it waits ends it", async () => {
  const { execFileSync } = await import("node:child_process"); const path = await import("node:path"); const { fileURLToPath } = await import("node:url");
  const run = (...a) => JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "several-play-start-probe.mjs"), ...a], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
  const s = run("start", "30"); assert.ok(s.caught, "she left while its play() was starting"); assert.deepStrictEqual(s.posts, ["up"], "not lost"); assert.strictEqual(s.aFirst, 0, "recorded from its start");
  const f = run("flick", "30"); assert.deepStrictEqual(f.away2.posts, ["up", "prep"], "away again: still being got ready"); assert.strictEqual(f.away2.bRec, "paused", "away again: nothing recorded");
  assert.deepStrictEqual(f.end.posts, ["up", "up"], "back: it goes"); assert.strictEqual(f.end.bFirst, 0, "from its start"); assert.strictEqual(f.end.listeners, 0, "its listener gone");
  const c = run("cancel"); assert.strictEqual(c.after.listeners, 0, "signed out while it waited: its listener gone"); assert.strictEqual(c.after.bSrc, "", "its file let go"); assert.strictEqual(c.after.bRec, "inactive");
});
