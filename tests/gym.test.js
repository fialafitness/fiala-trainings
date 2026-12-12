// v351, Record your gym (the owner's asks and picks of 5 Dec 2026: "for when clients travel or maybe when I have a new client so they can send me
// what they have available"; a purple button under the name on the client's page, both views; the sheet "Gym & equipment"; "videos act like any
// other videos and notes"; gym items in copper, and the filter back right of Messages). Each client has one gym workout, in no workout list (kind "gym", row
// "gym", its id from the client's: gymIdOf, as client-videos.sql's ft_gym_id); her first gym note makes it on the server (the stand-in rule below
// does what client-videos.sql does, checked on a real Postgres: checks-v316/tools/pg/gym.mjs). Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { forgetVideos, videoHooks, isPhoto, isImageFile, addCoachVideo, coachVideosOn } from "../app/videos.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "5a1c9e3d-1111-4b2c-8d4e-6f7a8b9c0d1e", W = "5a1c9e3d-2222-4b2c-8d4e-6f7a8b9c0d1e", G = "67796d00" + C.slice(8);
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legs = () => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-01T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat")] });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-05T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" });
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Avery Sample", unit: "lb", email: "avery@x.com", choices: { zone: { state: "deny", at: "2026-12-01T16:00:00.000Z" } } });
  sb.seed("ft_trainings", W, legs(), { client_id: C });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: C, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(C).data)) }], trainings: [...sb.tables.ft_trainings.values()].map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {      // client_row_post, as client-videos.sql writes it (v351: her first gym post makes her gym)
    if (p_row === "gym" && !sb.tables.ft_trainings.get(p_training)) {
      if (p_training !== "67796d00" + C.slice(8)) throw P0001("not allowed");
      if (sb.tables.ft_clients.get(C).data.paused) throw P0001("paused");
      sb.seed("ft_trainings", p_training, { id: p_training, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: new Date().toISOString(), rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0 }] }, { client_id: C });
    }
    const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("not allowed");
    const text = String(p_post.text || "").trim(), v = p_post.video; if (!text && !v) throw P0001("empty post");
    if (v && (!["mp4", "webm", "jpg"].includes(v.type) || (v.type === "jpg" ? v.secs !== 0 : !(v.secs > 0 && v.secs <= 125)))) throw P0001("bad video");   // v351: a picture is type "jpg" with no length
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    if (r.posts.length >= (s.data.kind === "gym" ? 300 : 20)) throw P0001("too many posts");
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(text ? { text } : {}), ...(v ? { video: { secs: v.secs, w: v.w, h: v.h, type: v.type } } : {}) }; r.posts.push(p); bump(s); return p;
  };
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asClient = async (sb) => {
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: C, backend: fns.clientBackend, sessionEmail: "avery@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false, postMissing: false, videoMissing: false });
  await fns.syncDownNow(); await settle();
};
const asCoach = async (sb) => {
  app.reset(); fns.leaveSettings(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: false, myClientId: null, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts", offline: false });
  await fns.syncDownNow(); await settle();
};
const done = async () => { quiet(); await forgetVideos(); app.set({ view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); document.body.classList.remove("client"); };
const $ = (id) => document.getElementById(id);

test("the gym's id is the client's with \"67796d00\" over its first eight digits, as the server reckons it (ft_gym_id); it is in no workout list", async () => {
  assert.strictEqual(fns.gymIdOf(C), G);
  const sb = server(); await asCoach(sb);
  const g = fns.gymOf(C);
  assert.ok(fns.isGym(g) && g.id === G && g.rows.length === 1 && g.rows[0].id === "gym" && g.title === "Gym & equipment");
  assert.deepStrictEqual(fns.clientTrainings(C).map((t) => t.id), [W], "the client's workouts: the gym is none of them (calendar, History, Progress, packages)");
  assert.deepStrictEqual(fns.chatTrainings(C).map((t) => t.id), [W, G], "the notes read the gym too");
  assert.strictEqual(fns.clientNews(maps.clients.get(C)).others.length, 0, "the gym is never a skipped or missed workout");
  await done();
});

test("Record your gym: on the client's page in both views (never on Templates), and a tap opens the sheet \"Gym & equipment\" on her gym, made here until something is sent", async () => {
  const sb = server(); await asCoach(sb);
  app.set({ view: { name: "client", id: C }, tab: "workouts" }); fns.render();
  assert.strictEqual($("gymBtn").hidden, false, "his view");
  const tap = () => { const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows }); };   // what a tap on it does (the click below in the code)
  tap();
  assert.strictEqual($("postSheet").hidden, false); assert.strictEqual($("psTitle").textContent, "Gym & equipment"); assert.strictEqual($("psSeg").hidden, true, "no Only you side");
  assert.ok(maps.trainings.has(G) && !sb.tables.ft_trainings.get(G), "made here, nothing sent yet");
  fns.closePosts && fns.closePosts();
  await done();
  const sb2 = server(); await asClient(sb2); document.body.classList.add("client");
  app.set({ view: { name: "client", id: C }, tab: "workouts" }); fns.render();
  assert.strictEqual($("gymBtn").hidden, false, "her app");
  { const g = fns.gymOf(C); fns.openPosts(g, { rows: g.rows }); } assert.strictEqual($("psTitle").textContent, "Gym & equipment");
  fns.closePosts && fns.closePosts();
  await done();
});

test("her first gym note goes through client_row_post, which makes her gym on the server; it comes back with the next sync, and still in no workout list", async () => {
  const sb = server(); await asClient(sb);
  const g = fns.gymOf(C); assert.ok(g && !sb.tables.ft_trainings.get(G));
  const { addPost } = await import("../app/videos.js");
  const pid = addPost(G, "gym", { text: "Hotel gym: dumbbells to 50 lb, one cable machine." }); assert.ok(pid);
  await settle(); await fns.syncDownNow(); await settle();
  const s = sb.tables.ft_trainings.get(G); assert.ok(s && s.data.kind === "gym", "the server made her gym");
  assert.deepStrictEqual(s.data.rows[0].posts.map((p) => p.text), ["Hotel gym: dumbbells to 50 lb, one cable machine."]);
  assert.deepStrictEqual((maps.trainings.get(G).rows[0].posts || []).filter((p) => !p.q).map((p) => p.text), ["Hotel gym: dumbbells to 50 lb, one cable machine."], "back on her phone, sent");
  assert.deepStrictEqual(fns.clientTrainings(C).map((t) => t.id), [W]);
  await done();
});

test("a picture on her gym (\"make sure they can add just pictures as well.. either way it goes into videos\"): one file, <client>/<post>.jpg, sent as a video of type jpg with no length; it lists on the Videos page", async () => {
  const sb = server(); await asClient(sb);
  fns.gymOf(C); assert.ok(isImageFile({ type: "image/jpeg" }) && !isImageFile({ type: "video/quicktime" }));
  videoHooks.shrink = async () => ({ blob: new Blob(["jpegbytes"], { type: "image/jpeg" }), type: "jpg", w: 2048, h: 1536, secs: 0, poster: null });   // (the phone's own drawing: no canvas in Node)
  const { addPost } = await import("../app/videos.js");
  const pid = addPost(G, "gym", { text: "", file: { name: "IMG_0002.HEIC", type: "image/heic", size: 3e6 }, meta: { secs: 0, w: 4032, h: 3024, photo: true } }); assert.ok(pid);
  assert.ok(isPhoto(maps.trainings.get(G).rows[0].posts[0]), "a picture from the start (no length)");
  for (let i = 0; i < 400 && !(sb.tables.ft_trainings.get(G) && (sb.tables.ft_trainings.get(G).data.rows[0].posts || []).length); i++) await tick(5);
  await settle();
  const s = sb.tables.ft_trainings.get(G); assert.ok(s, "her gym made by her picture");
  assert.deepStrictEqual(s.data.rows[0].posts.map((p) => p.video), [{ secs: 0, w: 2048, h: 1536, type: "jpg" }]);
  assert.strictEqual([...sb.storage.files.keys()].filter((k) => k.includes(pid)).length, 1, "one file: the picture is its own small picture");
  assert.ok([...sb.storage.files.keys()].some((k) => k.endsWith(C + "/" + pid + ".jpg")), "named <client>/<post>.jpg");
  videoHooks.shrink = null; await done();
  const sb2 = sb; await asCoach(sb2); const c = maps.clients.get(C);
  fns.gymFilterSet("all", C); assert.deepStrictEqual(fns.coachEntries(c, "videos").map((x) => x.post && x.post.id), [pid], "on the Videos page");
  await done();
});

test("his view: her gym note is news, listed as \"Gym\" in copper with the camera; the filter shows Gym alone, Exercises without it; his answer is saved on her gym", async () => {
  const sb = server();
  sb.seed("ft_trainings", G, { id: G, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-12-05T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, posts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym in Tokyo." }] }] }, { client_id: C });
  const w = sb.tables.ft_trainings.get(W); w.data.rows[0].posts = [{ id: "expost00001", at: "2026-12-05T09:00:00.000Z", by: "client", text: "Knee felt off." }];
  await asCoach(sb);
  const c = maps.clients.get(C), news = fns.clientNews(c).notes.map((x) => x.r.id).sort();
  assert.deepStrictEqual(news, ["gym", "sq"], "her gym note is news, as an exercise's");
  fns.gymFilterSet("all", C); assert.deepStrictEqual(fns.coachEntries(c, "with").map((x) => x.row.id), ["gym", "sq"]);
  fns.gymFilterSet("gym", C); assert.deepStrictEqual(fns.coachEntries(c, "with").map((x) => x.row.id), ["gym"], "Gym");
  fns.gymFilterSet("ex", C); assert.deepStrictEqual(fns.coachEntries(c, "with").map((x) => x.row.id), ["sq"], "Exercises");
  fns.gymFilterSet("all", C);
  const g = maps.trainings.get(G), r = g.rows[0]; r.answers = [{ id: "ans0000001", text: "Got it, dumbbell and cable work.", at: new Date().toISOString() }]; fns.scheduleSave("trainings", G); await settle();
  assert.deepStrictEqual((sb.tables.ft_trainings.get(G).data.rows[0].answers || []).map((a) => a.text), ["Got it, dumbbell and cable work."]);
  assert.deepStrictEqual(sb.tables.ft_trainings.get(G).data.rows[0].posts.map((p) => p.id), ["gympost0001"], "her note kept beside his answer");
  await done();
});

test("Delete client takes her gym with her workouts", async () => {
  const sb = server();
  sb.seed("ft_trainings", G, { id: G, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-12-05T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0 }] }, { client_id: C });
  await asCoach(sb);
  fns.deleteClient(C); await settle();
  assert.ok(!maps.trainings.has(G) && !maps.trainings.has(W));
  assert.ok(!sb.tables.ft_trainings.get(G) && !sb.tables.ft_trainings.get(W), "gone from the server too");
  await done();
});

test("the markup and the code: the button under the name line, purple and full width with a camera; copper for the gym; the filter right of Messages; the release is 351", async () => {
  const fs = await import("node:fs"); const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(/<p class="name-sub" id="cSub" hidden><\/p>\s*<button class="btn wide gym-btn" id="gymBtn" type="button" data-tab="workouts" hidden><svg[^]*?<span>Record your gym<\/span><\/button>/.test(html));
  assert.ok(html.includes("--gym: #9a5b34;") && (html.match(/--gym: #e3a274;/g) || []).length === 2 && html.includes("--gold: #7f621a;"), "copper, not gold");
  assert.ok(/id="barMsg"[^]*?<\/a><button class="disc hdr-disc bar-more" id="coachFilter"/.test(html));
  assert.ok(src.includes('const gymIdOf = (cid) => "67796d00" + String(cid || "").slice(8);'));
  assert.ok(src.includes('$("gymBtn").addEventListener("click", (e) => { const c = clients.get(S.view.id); if (!c || isTemplateClient(c.id) || S.view.name !== "client") return; const g = gymOf(c.id); if (g) openPosts(g, { rows: g.rows }, e); });'), "a tap opens the sheet on her gym");
  assert.ok(src.includes('$("gymBtn").hidden = isTpl || (S.clientMode && effPaused(c)) || kidLike(c);'), "both views, never on Templates, not while she is paused (v374: nor for a child under 13, nor a record of 13 still shut)");
  assert.ok(html.includes('import("./app/main.js?v=374")'));
});

test("check round 29 (screens): under Gym with nothing from her gym the page says so; the swipe back's bar brings the filter on her side only; a tile's tap starts the page at All Items", async () => {
  const sb = server(); await asCoach(sb);
  app.set({ view: { name: "client", id: C }, tab: "notes" }); fns.render();
  fns.showSub("cnotes", false); fns.render();
  assert.strictEqual($("coachEmpty").textContent, "Notes written on an exercise, by Avery or by you, show here.");
  fns.gymFilterSet("gym", C); fns.render();
  assert.deepStrictEqual([$("coachEmpty").hidden, $("coachEmpty").textContent], [false, "Notes about Avery’s gym show here."], "Gym, and nothing from her gym yet");
  fns.gymFilterSet("ex", C); fns.render(); assert.strictEqual($("coachEmpty").textContent, "Notes written on an exercise, by Avery or by you, show here.");
  assert.strictEqual(fns.barFor("client/" + C + "|cnotes|").coachFilter, true, "her side: the filter comes in with the page");
  fns.leaveSettings();
  await done();
  const fs = await import("node:fs"); const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(src.includes('coachFilter: !S.clientMode && (sub === "cnotes" ? (landSide("cnotes", id) || (coachFor !== id ? "with" : coachSide)) === "with" : sub === "cvideos" ? (landSide("cvideos", id) || (videoFor !== id ? "with" : videoSide)) === "with" : false)'), "his Only you side: no filter in the swipe back's bar (v367's check round 6, R6-2: the side Back will land on first)");
  assert.ok(src.includes('const openCoachPage = (page, e) => { gymFilterAt = "";'), "a tile's tap: the page starts at All Items (Back from a note keeps the filter)");
  assert.ok(html.includes("#barMsg:not([hidden]) ~ #selBtn { margin-left: 0; }"), "Select 12 from Messages on his Only you side too");
});

test("check round 30 (R30-1): his picture as an answer on her gym stays a picture on the record (type jpg, no length): one file, and her app shows a picture", async () => {
  const sb = server();
  sb.seed("ft_trainings", G, { id: G, clientId: C, kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-12-05T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, posts: [{ id: "gympost0001", at: "2026-12-05T10:00:00.000Z", by: "client", text: "Hotel gym." }] }] }, { client_id: C });
  await asCoach(sb);
  videoHooks.shrink = async () => ({ blob: new Blob(["jpegbytes"], { type: "image/jpeg" }), type: "jpg", w: 2048, h: 1536, secs: 0, poster: null });   // (the phone's own drawing: no canvas in Node)
  const id = addCoachVideo(G, "gym", { text: "", file: { name: "IMG_0003.JPG", type: "image/jpeg", size: 3e6 }, meta: { secs: 0, w: 4032, h: 3024, photo: true }, own: false }); assert.ok(id);
  for (let i = 0; i < 4000 && coachVideosOn(G, "gym").length; i++) await tick(2);
  await settle();
  assert.deepStrictEqual([...sb.storage.files.keys()].filter((k) => k.includes(id)), ["videos/" + C + "/" + id + ".jpg"], "one file in her folder");
  const a = (sb.tables.ft_trainings.get(G).data.rows[0].answers || []).find((x) => x.id === id);
  assert.deepStrictEqual(a && a.video, { secs: 0, w: 2048, h: 1536, type: "jpg" }, "a picture on the record, never an mp4 with nothing to play");
  videoHooks.shrink = null; await done();
  await asClient(sb);
  const r = maps.trainings.get(G).rows[0];
  assert.ok(isPhoto((r.answers || []).find((x) => x.id === id)), "her app: a picture (opened, not played)");
  assert.deepStrictEqual(fns.herUnread(maps.clients.get(C)).map((x) => x.text), ["Picture"], "her Unread: Picture");
  await done();
});
