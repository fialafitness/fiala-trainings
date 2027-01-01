// Run by last-note.test.js in its own process. v421 (the owner's asks of 31 Dec 2026, the picture 6-Clock-on-the-note-button.jpg): the clock on a card's note
// button and the note sheet it opens, on the real page in headless Chrome (chrome-page.js), a 402-point phone, fingers as CDP's own touches: both views and
// the coach's Client view; the last note over one outlined box; the chat of a workout that has notes of its own as it was; pictures picked. Made-up people only.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const tap = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(50); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  await p.evalJs(`(() => {
    const i = __i, { fns, maps } = i, $ = (id) => document.getElementById(id);
    window.__day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
    window.__at = (k) => { const d = new Date(); d.setHours(10, 20, 0, 0); d.setDate(d.getDate() + k); return d.toISOString(); };
    window.__said = (text, k, by = "client") => ({ id: "note" + Math.random().toString(36).slice(2, 12), at: __at(k), by, text });
    window.__when = (k) => { const d = new Date(__day(k) + "T12:00:00"); return d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); };
    // today's workout t1 with the rows given, and last week's t0 (and any more), each row there under the same names
    window.__go = async ({ client = false, preview = false, rows, was = {}, log = [], t = {} }) => {
      if (fns.closePosts) fns.closePosts(); await __wait(60); if (fns.dropDrafts) fns.dropDrafts();   /* (nothing left unsent by the scene before) */
      __seed({ client, view: "client", rows, c: { name: "Alex Moreno", email: "alex@example.com", notes: { log } }, t });
      maps.trainings.set("t0", { id: "t0", clientId: "c1", title: "Upper Body", date: __day(-7), createdAt: __at(-9), completedAt: __at(-7), skippedAt: null, rows: rows.map((r) => ({ id: r.id + "0", label: r.label, name: r.name, sets: 3, reps: "8", weights: ["135", "135", "135"], repsDone: ["8", "8", "8"], setsDone: 3, done: true, note: "", alts: [], ...(was[r.id] || {}) })) });
      fns.setPreview(preview); i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); await __wait(200); return true; };
    window.__btns = () => [...document.querySelectorAll("#rows .add-note")].map((b) => { const c = b.querySelector(".clock"), d = b.querySelector(".badge"), w = b.querySelector(":scope > span:last-child"), ic = b.querySelector(".ico"), shown = !!b.getClientRects().length;
      return { words: w.textContent, aria: b.getAttribute("aria-label"), clock: !!c, dot: d ? (d.classList.contains("read") ? "read" : "new") : "", shown, ...(shown ? { clockBox: __box(c), dotBox: __box(d), icon: __box(ic.querySelector("svg")), wordsBox: __box(w), btn: __box(b), face: c ? [getComputedStyle(c).backgroundColor, __color("var(--text-primary)")] : null } : {}) }; });
    window.__sheet = () => { const b = $("psBody"), kind = (e) => e.classList.contains("ps-foot") ? "foot" : e.classList.contains("ps-field") ? "box" : e.classList.contains("ps-lastsaid") ? "last" : e.classList.contains("ps-lastmore") ? "more" : e.classList.contains("ps-last") ? "lastcap" : e.classList.contains("ps-new") ? "newcap" : e.classList.contains("ps-chat") ? "chat" : e.classList.contains("ps-name") || e.classList.contains("ps-pick") ? "name" : e.classList.contains("gym-hint") ? "hint" : e.classList.contains("ps-bare") ? "own" : e.classList.contains("ps-card") ? "card" : e.className;
      const f = b.querySelector(".ps-field"), ta = b.querySelector(".ps-text"), cap = b.querySelector(".ps-last"), nm = b.querySelector(".ps-name:not(select), .ps-pname"), cs = f && getComputedStyle(f);
      return { up: !$("postSheet").hidden, title: $("psTitle").textContent, seg: !$("psSeg").hidden, order: [...b.children].filter((e) => !e.hidden).map(kind), name: nm ? nm.textContent : null, nameInCard: !!(nm && nm.closest(".ps-card")),
        cap: cap ? { who: cap.querySelector(":scope > span:not(.vh):not(.day)").textContent, day: cap.querySelector(".day").textContent, lock: !!cap.querySelector("svg"), hidden: (cap.querySelector(".vh") || {}).textContent || "" } : null,
        said: (b.querySelector(".ps-lastsaid") || {}).textContent || null, links: [...b.querySelectorAll(".ps-lastsaid a")].map((a) => a.getAttribute("href")),
        fresh: (b.querySelector(".ps-new") || {}).textContent || null, boxes: b.querySelectorAll(".ps-field").length, hint: ta ? ta.placeholder : null, label: ta ? ta.getAttribute("aria-label") : null, foot: (b.querySelector(".ps-foot") || {}).textContent || null,
        edge: cs ? [cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor, __color("var(--brand)")] : null, box: __box(f), text: __box(ta), nameBox: __box(nm), capBox: __box(cap), dayBox: cap ? __box(cap.querySelector(".day")) : null, saidBox: __box(b.querySelector(".ps-lastsaid")), body: __box(b), top: __box($("psX")),
        tools: !$("psTools").hidden, chat: !!b.querySelector(".ps-chat"), rid: (fns.postSheetNow && fns.postSheetNow() || {}).rid, ownRows: b.querySelectorAll(".ps-bare .ps-rows li").length }; };
    window.__open = async (n = 0) => { document.querySelectorAll("#rows .add-note")[n].click(); await __cardHome(); await __wait(150); return __sheet(); };
    window.R5 = [["a", "1", "Barbell Bench Press"], ["b", "2", "Seated Cable Row"], ["c", "3", "Dumbbell Shoulder Press"], ["d", "4", "Back Squat"], ["e", "5", "Plank"]].map(([id, label, name]) => ({ id, label, name }));
    return true; })()`);
  // the buttons: a: a client's note last week; b: none; c: last week a video with no words; d: a note last week and one today; e: last week a note only the coach sees
  const CARDS = (o) => `(async () => { const rows = R5.map((r) => (r.id === "d" ? { ...r, posts: [__said("Knees felt fine.", 0)] } : r));
    await __go({ ...${JSON.stringify(o)}, rows, was: { a: { posts: [__said("Left shoulder felt tight.", -7)] }, c: { posts: [{ id: "film000001", at: __at(-7), by: "client", video: { secs: 9, w: 406, h: 720, type: "mp4" } }] }, d: { posts: [__said("Old words.", -7)] } },
      log: [{ id: "own1", at: __at(-7), text: "Ask about the old injury.", workout: { id: "t0", title: "Upper Body", date: __day(-7) }, ex: { id: "e0", name: "Plank" } }] });
    const one = document.querySelector("#rows .add-note"); one.scrollIntoView({ block: "center" }); await __wait(200); return { btns: __btns(), when: __when(-7), text: document.getElementById("rows").textContent.includes("old injury") }; })()`;
  for (const [k, o] of [["coach", {}], ["client", { client: true }], ["preview", { preview: true }]]) await own("cards_" + k, () => p.evalJs(CARDS(o)));
  // the sheet the first card's button opens: the coach (With, then Only You), the client, the coach's Client view
  const SHEET = (o, by = "client") => `(async () => { await __go({ ...${JSON.stringify(o)}, rows: R5.slice(0, 2), was: { a: { ${by === "client" ? "posts" : "answers"}: [__said("Left shoulder felt tight. See https://example.com/shoulder", -7, "${by}")] } } }); const s = await __open(0); return { ...s, when: __when(-7) }; })()`;
  await own("sheet_with", () => p.evalJs(SHEET({})));
  await own("sheet_only", () => p.evalJs(`(async () => { document.getElementById("psOwn").click(); await __wait(200); return __sheet(); })()`));
  await own("sheet_preview", () => p.evalJs(SHEET({ preview: true })));
  await own("sheet_client", () => p.evalJs(SHEET({ client: true })));
  await own("sheet_client_his", () => p.evalJs(SHEET({ client: true }, "coach")));
  await own("sheet_with_his", () => p.evalJs(SHEET({}, "coach")));
  // a finger anywhere in the outlined box types in it (its left edge, its foot under the words); a finger on the last note does not
  await own("taps", async () => {
    const o = {}; await p.evalJs(SHEET({ client: true })); const s = await p.evalJs(`__sheet()`), blur = () => p.evalJs(`(async () => { document.activeElement.blur(); await __wait(150); return document.activeElement.tagName; })()`), on = () => p.evalJs(`document.activeElement === document.querySelector("#psBody .ps-text")`);
    if (!s.box || !s.saidBox) return { noBox: true };   /* (before v421) */
    await tap(s.box.x + 5, s.box.y + 40); o.edge = await on(); await blur(); const t = await p.evalJs(`__sheet()`); await tap(t.box.x + t.box.w / 2, t.box.b - 5); o.foot = await on(); await blur();
    const u = await p.evalJs(`__sheet()`); await tap(u.saidBox.x + 30, u.saidBox.y + 8); o.note = await on(); return o; });
  // the box to type in fills the outline to its edge: a finger at any edge of it while typing changes nothing (a <label> round a smaller box, as first built, took the caret away and gave it back at such a tap, and iOS slid the sheet up 127 points)
  await own("box", async () => {
    await p.evalJs(SHEET({ client: true })); const s = await p.evalJs(`__sheet()`); if (!s.box) return { noBox: true };
    await tap(s.box.x + s.box.w / 2, s.box.y + 40); const on = await p.evalJs(`(() => { window.__lost = []; document.getElementById("psBody").addEventListener("focusout", (e) => __lost.push(e.target.className)); return document.activeElement === document.querySelector("#psBody .ps-text"); })()`), b = await p.evalJs(`__sheet()`);
    for (const [x, y] of [[b.box.x + 3, b.box.y + 50], [b.box.r - 3, b.box.y + 50], [b.box.x + 60, b.box.y + 3], [b.box.x + 60, b.box.b - 3]]) await tap(x, y);
    return { on, short: ["x", "y", "r", "b"].map((k) => Math.abs(b.text[k] - b.box[k])), ...(await p.evalJs(`({ lost: __lost, still: document.activeElement === document.querySelector("#psBody .ps-text"), label: [...document.querySelector("#psBody .ps-text").labels].map((l) => [l.textContent, l.contains(document.querySelector("#psBody .ps-text")), getComputedStyle(l).pointerEvents]) })`)) }; });
  // a very long last note: ten lines of it with More under them, six on a short screen, so the box to type in is in sight as the sheet opens; More shows the whole, which stays whole when the sheet is drawn again; one of ten lines has no More until a narrower window cuts it
  await own("long", async () => {
    const size = (width, height) => p.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: true }), lines = (n) => Array.from({ length: n }, (_, i) => (i + 1) + ". Kept the elbows closer, it felt good.").join("\n");
    const open = (n) => p.evalJs(`(async () => { await __go({ rows: R5.slice(0, 2), was: { a: { posts: [__said(${JSON.stringify(lines(n))}, -7)] } } }); await __open(0); return __long(); })()`);
    await p.evalJs(`window.__long = () => { const q = (s) => document.querySelector("#psBody " + s), s = q(".ps-lastsaid"), m = q(".ps-lastmore"), up = !!(m && m.getClientRects().length), x = __sheet(); if (!s) return { none: true };
      return { lines: Math.round(s.clientHeight / parseFloat(getComputedStyle(s).lineHeight)), more: up && m.textContent, at: up ? __box(m) : null, whole: x.box.b <= x.body.b, line: x.box.y + 40 <= x.body.b, all: s.textContent.split("\\n").length }; }; true`);
    const o = {}; o.first = await open(30); if (o.first.none) return o;   /* (before v421) */
    const m = o.first.at; if (m) await tap(m.x + m.w / 2, m.y + m.h / 2); o.open = await p.evalJs(`({ ...__long(), inside: document.getElementById("postSheet").contains(document.activeElement) })`);
    // the sheet longer than the screen now: a finger drawn down over the box, then a wheel's turn there, scroll its words, the sheet itself still
    const at = () => p.evalJs(`(() => { const b = document.getElementById("psBody"), r = b.querySelector(".ps-text").getBoundingClientRect(); return { y: Math.round(b.scrollTop), room: b.scrollHeight - b.clientHeight, x: r.left + r.width / 2, mid: r.top + r.height / 2, sheet: b.closest(".sheet").getBoundingClientRect().top }; })()`);
    await p.evalJs(`document.getElementById("psBody").scrollTop = 1e5`); await sleep(200); const a = await at(), finger = (type, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: y == null ? [] : [{ x: a.x, y, id: 2 }] });
    await finger("touchStart", a.mid - 30); for (let k = 1; k <= 10; k++) { await finger("touchMove", a.mid - 30 + k * 8); await sleep(16); } await sleep(60); await finger("touchEnd"); await sleep(400); const f = await at();
    await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: f.x, y: f.mid, deltaX: 0, deltaY: -60 }); await sleep(300); const w = await at(); o.over = { room: a.room, from: a.y, finger: f.y, wheel: w.y, sheet: [a.sheet, f.sheet, w.sheet] };
    await p.evalJs(`document.getElementById("psOwn").click()`); await sleep(250); o.drawn = await p.evalJs(`({ ...__long(), title: document.getElementById("psTitle").textContent })`); o.again = await open(30);
    o.eleven = await open(11); o.ten = await open(10); await size(320, 812); await sleep(500); o.narrow = await p.evalJs(`__long()`);
    await size(375, 553); o.short = await open(30); await size(402, 812); await sleep(300); return o; });
  // the note typed and sent: today's own now, so the button says See Note with its dot, and the sheet is the chat; last week's words are not in it
  const SENT = (client) => `(async () => { await __go({ client: ${client}, rows: R5.slice(0, 2), was: { a: { posts: [__said("Left shoulder felt tight.", -7)] } } }); const before = __btns()[0]; await __open(0);
    const ta = document.querySelector("#psBody .ps-text"), ok = document.getElementById("psOk"), off = ok.disabled; ta.focus(); ta.value = "Better today."; ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); const on = !ok.disabled; await __wait(400); ok.click(); await __wait(900); await __cardHome();
    const r = __i.maps.trainings.get("t1").rows[0], after = __btns()[0], closed = document.getElementById("postSheet").hidden; const s = await __open(0);
    return { before: [before.words, before.clock], off, on, closed, kept: (r.posts || r.answers || []).map((x) => x.text), after: [after.words, after.clock, after.dot], sheet: { order: s.order, chat: s.chat, cap: s.cap, boxes: s.boxes, text: document.getElementById("psBody").textContent.includes("Left shoulder") } }; })()`;
  await own("sent_client", () => p.evalJs(SENT(true)));
  await own("sent_coach", () => p.evalJs(SENT(false)));
  // the coach's own note only the coach sees: last week's with its lock; with one of today the list of them (no last note over it) and the box; With has none of it
  const PRIV = (k) => `(async () => { const n = (id, text, k, w, ex) => ({ id, at: __at(k), text, workout: { id: w, title: "Upper Body", date: __day(k) }, ex: { id: ex, name: "Barbell Bench Press" } });
    await __go({ rows: R5.slice(0, 2), log: [n("own1", "Ask about the old injury.", -7, "t0", "a0")${k ? `, n("own2", "Slept badly.", 0, "t1", "a")` : ""}] }); const b = __btns()[0], s = await __open(0); return { btn: [b.words, b.clock], ...s, when: __when(-7) }; })()`;
  await own("private", () => p.evalJs(PRIV(false)));
  await own("private_today", () => p.evalJs(PRIV(true)));
  // a superset: one button for the two; the sheet opens on the exercise that has the note, its name still the switch between them
  await own("superset", () => p.evalJs(`(async () => { await __go({ client: true, rows: [{ id: "a", label: "1a", name: "Barbell Bench Press" }, { id: "b", label: "1b", name: "Seated Cable Row" }], was: { b: { posts: [__said("Grip gave out.", -7)] } } });
    const b = __btns(), s = await __open(0), sel = document.querySelector("#psBody .ps-pick select"); const names = [...sel.options].map((o) => o.textContent); sel.value = "a"; sel.dispatchEvent(new Event("change", { bubbles: true })); await __wait(200); const o = __sheet(); return { btns: b.map((x) => [x.words, x.clock]), first: { rid: s.rid, order: s.order, said: s.said }, names, other: { rid: o.rid, order: o.order, said: o.said } }; })()`));
  // none before: no mark, the box alone; Record Your Gym: its line, the box, no last note and no caption
  await own("none", () => p.evalJs(`(async () => { await __go({ client: true, rows: R5.slice(0, 2) }); const b = __btns()[0]; return { btn: [b.words, b.clock], ...(await __open(0)) }; })()`));
  await own("gym", () => p.evalJs(`(async () => { await __go({ client: true, rows: R5.slice(0, 2), was: { a: { posts: [__said("Left shoulder felt tight.", -7)] } } }); const g = __i.fns.gymOf("c1"); __i.fns.openPosts(g, { rows: g.rows }); await __cardHome(); await __wait(150); return __sheet(); })()`));
  // a note that reaches an earlier workout while today's is on screen (a sync's redraw, the page's own check of what it drew): the clock comes, and goes with the note
  await own("late", () => p.evalJs(`(async () => { await __go({ rows: R5.slice(0, 2) }); const o = [__btns()[0].clock], t0 = __i.maps.trainings.get("t0");
    t0.rows[0].posts = [__said("Written later, on last week's.", -1)]; __i.fns.render(); await __wait(150); o.push(__btns()[0].clock); delete t0.rows[0].posts; __i.fns.render(); await __wait(150); o.push(__btns()[0].clock); return o; })()`));
  // a picture and a video picked for an exercise, from the library and from the camera's box: in a row inside the outlined box, the ✓ on; in the chat, on its +'s chip
  const PICK = `window.__pic = (name) => new Promise((ok) => { const cv = document.createElement("canvas"); cv.width = 300; cv.height = 400; const x = cv.getContext("2d"); x.fillStyle = "#806040"; x.fillRect(0, 0, 300, 400); cv.toBlob((b) => ok(new File([b], name, { type: "image/jpeg" })), "image/jpeg", 0.9); });
    window.__put = async (id, files) => { const dt = new DataTransfer(); for (const f of files) dt.items.add(f); const el = document.getElementById(id); el.files = dt.files; el.dispatchEvent(new Event("change", { bubbles: true })); await __wait(900); }; true`;
  await p.evalJs(PICK);
  await own("pictures", () => p.evalJs(`(async () => { await __go({ client: true, rows: R5.slice(0, 2), was: { a: { posts: [__said("Left shoulder felt tight.", -7)] } } }); await __open(0); const ok = document.getElementById("psOk"), off = ok.disabled;
    const see = () => ({ n: document.querySelectorAll("#psBody .ps-field .vthumb").length, xs: [...document.querySelectorAll("#psBody .vx")].map((x) => x.getAttribute("aria-label")), ok: !ok.disabled, ask: !document.getElementById("askSheet").hidden });
    await __put("psLib", [await __pic("IMG_1.jpg"), await __pic("IMG_2.jpg")]); const lib = see(); await __put("psCam", [await __pic("IMG_3.jpg")]); const cam = see();
    return { off, lib, cam, accept: ["psLib", "psCam", "chatLib"].map((id) => document.getElementById(id).accept), capture: document.getElementById("psCam").getAttribute("capture"), labels: ["psLibBtn", "psCamBtn", "psPlus", "pcPlus"].map((id) => document.getElementById(id).getAttribute("aria-label")) }; })()`));
  // a picture only the coach sees: on its way the card has its ring and the sheet opens on Only You, where a tap on its row shows it as a picture (the video player had been asked for it); one that could not go: the card says there is something, never the clock, and the sheet opens on it
  await own("private_picture", () => p.evalJs(`(async () => { const V = await import("/app/videos.js"), was = { a: { posts: [__said("Left shoulder felt tight.", -7)] } }, side = () => ({ title: document.getElementById("psTitle").textContent, rows: [...document.querySelectorAll("#psBody .co-row")].map((b) => b.getAttribute("aria-label")) });
    const add = async () => { const id = V.addCoachVideo("t1", "a", { text: "", file: await __pic("IMG_5.jpg"), meta: { photo: true, secs: 0, w: 300, h: 400 }, own: true }); await __wait(900); return id; }, o = {};
    await __go({ rows: R5.slice(0, 2), was }); let id = await add(); o.going = { btn: __btns()[0].words, clock: __btns()[0].clock }; await __open(0); Object.assign(o.going, side());
    const v = document.getElementById("vPlayer"); document.querySelector("#psBody .co-row").click(); await __wait(400); const pic = document.querySelector(".pic-view img"); o.going.shown = [!!pic && pic.naturalWidth > 0, v.getAttribute("src") || ""]; if (document.querySelector(".pic-view")) document.querySelector(".pic-view").click(); V.dropCoachVideo(id);
    const shrink = V.videoHooks.shrink; V.videoHooks.shrink = async () => { throw new Error("refused"); }; await __go({ rows: R5.slice(0, 2), was }); id = await add(); V.videoHooks.shrink = shrink; const b = __btns()[0]; o.lost = { btn: b.words, clock: b.clock, dot: b.dot }; await __open(0); Object.assign(o.lost, side()); V.dropCoachVideo(id); return o; })()`));
  // a superset, the note on its second exercise: words left unsent on the first are what the sheet opens on, not hidden behind the name's switch
  await own("superset_draft", () => p.evalJs(`(async () => { await __go({ client: true, rows: [{ id: "a", label: "1a", name: "Barbell Bench Press" }, { id: "b", label: "1b", name: "Seated Cable Row" }], was: { b: { posts: [__said("Grip gave out.", -7)] } } });
    const first = (await __open(0)).rid, sel = document.querySelector("#psBody .ps-pick select"); sel.value = "a"; sel.dispatchEvent(new Event("change", { bubbles: true })); await __wait(200); const ta = document.querySelector("#psBody .ps-text"); ta.focus(); ta.value = "On the bench"; ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100);
    document.getElementById("psX").click(); await __wait(600); await __cardHome(); const s = await __open(0), words = document.querySelector("#psBody .ps-text").value; __i.fns.dropDrafts(); return { first, again: s.rid, words }; })()`));
  // one that could not go, one on its way: the words say picture
  await own("lost", () => p.evalJs(`(async () => { const pic = (id, extra) => ({ id, at: __at(0), by: "client", video: { secs: 0, w: 300, h: 400, type: "jpg" }, ...extra }), vid = (id, extra) => ({ ...pic(id, extra), video: { secs: 9, w: 300, h: 400, type: "mp4" } });
    const o = {}; for (const [k, posts] of [["prep", [pic("lostpic001", { q: "lost", why: "prep" })]], ["big", [pic("lostpic002", { q: "lost", why: "big" })]], ["video", [vid("lostvid001", { q: "lost", why: "big" })]]]) { await __go({ client: true, rows: [{ ...R5[0], posts }, R5[1]] }); const b = __btns()[0]; await __open(0); o[k] = { btn: b.words, meta: [...document.querySelectorAll("#psBody .ps-meta.bad")].map((e) => e.textContent) }; } return o; })()`));
  return out;
}, { width: 402, height: 812 });
