// Run by notes-v367.test.js in its own process. v367 (the owner's picks of 8 Dec 2026, "Build it" on 9 Dec after the pictures in
// .claude/mockups/links-more/: Only-you-one-look.jpg, Adding-private-notes.jpg, Links-more-mockup.jpg): his notes only he sees are notes, not a chat
// ("when it's only for me obviously there is no need for it to look like chat since nobody is answering"): the notes sheet's Only you side lists them as
// the Coaching page's rows (no Delete under each; a swipe left or a touch and hold), each opens its own page (the exercise or the workout named in the bar,
// a tap on it opens that workout and Back comes back, its link a link, a tap on its words writes), the client's chat no longer holds them, the workout's
// … has Add Note (a note on the whole workout), every Coaching page's foot button writes one ("anywhere in coaching the plus becomes adding note"),
// and the opened message banner's words hold their links. In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people)
// on a 402-point phone, fingers as CDP's own touches; the clipboard and window.open are stood in for.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => { window.__copied = []; window.__opened = [];
    try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (s) => { __copied.push(String(s)); return Promise.resolve(); } } }); } catch (e) {}
    window.open = (u, t, f) => { __opened.push([String(u), String(t), String(f)]); return null; };
    window.__notesSeed = async ({ view = "training", client = false, video = false } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      const log = [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX },
        { id: "noten00002", at: at(2), text: "Show this hinge drill: https://youtu.be/Fr2pTqYk3cM", workout: W, ex: EX },
        { id: "noten00003", at: at(3), text: "Prefers morning sessions. Old left knee injury." },
        { id: "noten00004", at: at(4), text: "Low energy today, slept 5 hours.", workout: W },
        ...(video ? [{ id: "noten00005", at: at(5), text: "Depth check", video: { secs: 12, w: 720, h: 1280, type: "mp4" }, workout: W, ex: EX }] : [])];
      __seed({ client, view, c: { notes: { log } }, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(5), by: "client", text: "Felt my lower back round. Can you check?" }], answers: [{ id: "ans0000001", text: "Brace first.", at: at(6) }] }, { id: "b", label: "2", name: "Leg curl" }] });
      await __wait(250); return true; };
    window.__menu = () => ({ up: !document.getElementById("whenBg").hidden, title: (document.querySelector("#whenPop .mtitle") || {}).textContent || "", rows: [...document.querySelectorAll("#whenPop .wopt")].map((b) => b.textContent.trim()), box: __box(document.getElementById("whenPop")) });
    window.__noteState = () => { const v = document.getElementById("vNote"), bt = document.getElementById("barThread"), box = document.getElementById("cNotes"), view = document.getElementById("noteView"), vid = document.getElementById("noteVid");
      return { page: !!v && !v.hidden, pill: bt && !bt.hidden ? [document.getElementById("btName").textContent, document.getElementById("btSub").textContent, bt.classList.contains("plain")] : null, box: !!box && !box.hidden, boxFocus: document.activeElement === box, view: !!view && !view.hidden, viewLinks: view ? [...view.querySelectorAll("a.th-link")].map((a) => a.textContent) : [], video: !!vid && !vid.hidden && !!vid.firstElementChild, del: !document.getElementById("noteDelRow").hidden, sheet: !document.getElementById("postSheet").hidden, view0: { ...__i.get().view } }; };
    window.__rows = (sel) => [...document.querySelectorAll(sel)].map((li) => ({ title: (li.querySelector(".co-t") || {}).textContent || "", line: (li.querySelector(".co-l") || {}).textContent || "", cls: li.className, box: __box(li) }));
    return true; })()`);
  const touch = async (x, y, ms, id = 1) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const swipe = async (x0, x1, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y, id: 7 }] }); for (let k = 1; k <= 8; k++) { await sleep(25); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * k) / 8, y, id: 7 }] }); } await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  const hold = async (b) => { await touch(b.x + Math.min(40, b.w / 2), b.y + b.h / 2, 700); await sleep(450); return p.evalJs(`__menu()`); };
  const tapRow = async (label) => { const r = await p.evalJs(`__box([...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === ${JSON.stringify(label)}))`); if (!r) return false; await touch(r.x + r.w / 2, r.y + r.h / 2, 60, 3); await sleep(500); return true; };
  const closeMenu = async () => { if (await p.evalJs(`!document.getElementById("whenBg").hidden`)) { await p.evalJs(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400); } };
  const ownSheet = async () => { await p.evalJs(`(async () => { await __notesSeed(); const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b) b.click(); await __wait(400); return true; })()`); };

  // the notes sheet's Only you side: rows, no Delete under each, held, copied, swiped, tapped
  await own("sheet", async () => {
    await ownSheet(); const r = { rows: await p.evalJs(`__rows("#psBody .ps-rows li")`), dels: await p.evalJs(`document.querySelectorAll("#psBody .ps-del").length`), boxes: await p.evalJs(`document.querySelectorAll("#psBody .ps-post").length`) };
    const linkRow = r.rows.find((x) => /hinge/.test(x.title)), plainRow = r.rows.find((x) => /Lower back/.test(x.title));
    if (linkRow) { r.linkMenu = await hold(linkRow.box); await tapRow("Copy Link"); r.copiedLink = await p.evalJs(`__copied.slice(-1)`); }
    if (plainRow) { r.plainMenu = await hold(plainRow.box); await tapRow("Copy"); r.copied = await p.evalJs(`__copied.slice(-1)`); }
    if (plainRow) { await swipe(plainRow.box.x + plainRow.box.w - 20, plainRow.box.x + plainRow.box.w - 170, plainRow.box.y + plainRow.box.h / 2); r.swiped = await p.evalJs(`(() => { const li = document.querySelector("#psBody .ps-rows li.swiped"); return li ? { title: li.querySelector(".co-t").textContent, acts: [...li.querySelectorAll(".swipe-act")].map((b) => b.textContent.trim()) } : null; })()`);
      const del = await p.evalJs(`__box(document.querySelector("#psBody .ps-rows li.swiped .swipe-act"))`); if (del) { await touch(del.x + del.w / 2, del.y + del.h / 2, 60, 4); await sleep(500); r.ask = await p.evalJs(`({ up: !document.getElementById("askSheet").hidden, title: document.getElementById("askTitle").textContent })`); await p.evalJs(`(() => { const b = [...document.querySelectorAll("#askSheet button")].find((x) => x.textContent.trim() === "Delete"); if (b) b.click(); return true; })()`); await sleep(500); r.after = await p.evalJs(`({ rows: __rows("#psBody .ps-rows li").map((x) => x.title), log: __i.maps.clients.get("c1").notes.log.map((x) => x.id), sheet: !document.getElementById("postSheet").hidden })`); } }
    return r; });

  // a row tapped: the note's own page over the workout; its link; its words written; its exercise in the bar (from that workout: one step back to it)
  await own("page", async () => {
    await ownSheet(); const rows = await p.evalJs(`__rows("#psBody .ps-rows li")`), row = rows.find((x) => /hinge/.test(x.title)); if (!row) return { rows };
    await touch(row.box.x + 40, row.box.y + row.box.h / 2, 60, 5); await sleep(600); const r = { opened: await p.evalJs(`__noteState()`) };
    const a = await p.evalJs(`__box(document.querySelector("#noteView a.th-link"))`); if (a) { await touch(a.x + 20, a.y + a.h / 2, 60, 6); await sleep(450); r.linkMenu = await p.evalJs(`__menu()`); await tapRow("Open Link"); r.opened2 = await p.evalJs(`__opened.slice(-1)`); }
    const v = await p.evalJs(`__box(document.getElementById("noteView"))`); if (v) { await touch(v.x + 6, v.y + 6, 60, 8); await sleep(400); r.writing = await p.evalJs(`__noteState()`); await p.evalJs(`document.getElementById("cNotes").blur()`); await sleep(300); r.left = await p.evalJs(`__noteState()`); }
    await p.evalJs(`document.getElementById("barThread").click()`); await sleep(600); r.pill = await p.evalJs(`__noteState()`);
    return r; });

  // Coaching, Notes, Only you: his notes as rows; a note on an exercise opens its own page (no longer the chat); its exercise opens the workout, Back comes back to the note, then to Notes
  await own("coach", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; })()`);
    const r = { rows: await p.evalJs(`__rows("#noteList li").map((x) => x.title)`) };
    await p.evalJs(`(() => { const b = [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)); if (b) b.click(); return !!b; })()`); await sleep(500);
    r.opened = await p.evalJs(`({ ...__noteState(), post: !document.getElementById("vPost").hidden })`);
    await p.evalJs(`document.getElementById("barThread").click()`); await sleep(600);
    r.workout = await p.evalJs(`({ view: { ...__i.get().view }, label: document.getElementById("backLabel").textContent, note: !document.getElementById("vNote").hidden })`);
    await p.evalJs(`document.getElementById("back").click()`); await sleep(600); r.back1 = await p.evalJs(`__noteState()`);
    await p.evalJs(`document.getElementById("back").click()`); await sleep(600); r.back2 = await p.evalJs(`({ note: !document.getElementById("vNote").hidden, notes: !!document.querySelector("#noteList li"), side: (document.querySelector("#coachSeg .on") || {}).dataset ? document.querySelector("#coachSeg .on").dataset.side : null })`);
    await p.evalJs(`(() => { const b = [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Upper body/.test(x.querySelector(".co-t").textContent) && !/Back squat/.test(x.textContent)); if (b) b.click(); return !!b; })()`); await sleep(500);
    r.wholeWorkout = await p.evalJs(`__noteState()`);
    return r; });

  // the client's chat: hers and his answers, none of his notes only he sees
  await own("chat", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.fns.openPost("t1", "a", null, null, false); await __wait(500); return true; })()`);
    return p.evalJs(`({ bubbles: [...document.querySelectorAll("#postThread .th-b")].map((b) => [b.className, b.textContent.slice(0, 30)]), own: document.querySelectorAll("#postThread .th-b.own").length, lock: [...document.querySelectorAll("#postThread .th-cap")].filter((x) => /Only you/.test(x.textContent)).length })`); });

  // the workout's …: Add Note, a note on the whole workout; kept with the workout named, no exercise
  await own("add", async () => {
    await p.evalJs(`__notesSeed()`); await p.evalJs(`document.getElementById("tMore").click()`); await sleep(500);
    const r = { menu: await p.evalJs(`__menu()`) }; await sleep(300); await tapRow("Add Note"); await sleep(300);
    r.opened = await p.evalJs(`__noteState()`);
    await p.evalJs(`(() => { const b = document.getElementById("cNotes"); b.value = "Short on sleep, keep it light."; b.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await p.evalJs(`document.getElementById("noteSave").click()`); await sleep(300);
    r.kept = await p.evalJs(`(() => { const n = __i.maps.clients.get("c1").notes.log.find((x) => x.text === "Short on sleep, keep it light."); return n ? { workout: n.workout, ex: n.ex || null } : null; })()`);
    r.after = await p.evalJs(`__noteState()`);
    await p.evalJs(`document.getElementById("back").click()`); await sleep(500); r.back = await p.evalJs(`({ view: { ...__i.get().view }, note: !document.getElementById("vNote").hidden })`);
    await p.evalJs(`(async () => { await __notesSeed({ client: true }); return true; })()`); await p.evalJs(`document.getElementById("tMore").hidden ? null : document.getElementById("tMore").click()`); await sleep(500);
    r.herMenu = await p.evalJs(`__menu()`); await closeMenu();
    return r; });

  // Coaching's foot button: a note only he sees on Coaching, its Notes (either side) and its Videos; a workout's + on Workouts and Progress
  await own("dock", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); return true; })()`);
    const st = await p.evalJs(`(async () => { const out = []; for (const tab of ["workouts", "progress", "notes"]) { __i.set({ tab }); __i.fns.render(); await __wait(200); const a = document.getElementById("addBtn"); out.push([tab, a.hidden, a.classList.contains("note"), a.getAttribute("aria-label"), getComputedStyle(a.querySelector(".dk-note") || a).display]); } return out; })()`);
    const r = { tabs: st };
    await p.evalJs(`document.getElementById("addBtn").click()`); await sleep(400); r.coachNew = await p.evalJs(`({ ...__noteState(), focus: document.activeElement === document.getElementById("cNotes") })`);
    await p.evalJs(`(() => { const b = document.getElementById("cNotes"); b.value = "Wants to run a 10K in May."; b.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await p.evalJs(`document.getElementById("back").click()`); await sleep(400);
    r.coachBack = await p.evalJs(`({ view: { ...__i.get().view }, tab: __i.get().tab, kept: (() => { const n = __i.maps.clients.get("c1").notes.log.find((x) => /10K/.test(x.text)); return n ? { workout: n.workout || null } : null; })() })`);
    await p.evalJs(`(async () => { document.getElementById("tileNotes").click(); await __wait(300); return true; })()`);
    r.notesWith = await p.evalJs(`(() => { const a = document.getElementById("addBtn"); return { side: document.querySelector("#coachSeg .on").dataset.side, hidden: a.hidden, note: a.classList.contains("note"), label: a.getAttribute("aria-label") }; })()`);
    await p.evalJs(`document.getElementById("addBtn").click()`); await sleep(400);
    await p.evalJs(`(() => { const b = document.getElementById("cNotes"); b.value = "Ask about new shoes."; b.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await p.evalJs(`document.getElementById("back").click()`); await sleep(400);
    r.notesBack = await p.evalJs(`({ side: document.querySelector("#coachSeg .on").dataset.side, rows: __rows("#noteList li").map((x) => x.title).slice(0, 2), note: !document.getElementById("vNote").hidden })`);
    await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(300); document.getElementById("tileVideos").click(); await __wait(300); return true; })()`);
    r.videos = await p.evalJs(`(() => { const a = document.getElementById("addBtn"); return { hidden: a.hidden, note: a.classList.contains("note"), label: a.getAttribute("aria-label") }; })()`);
    await p.evalJs(`document.getElementById("addBtn").click()`); await sleep(400); r.videosNew = await p.evalJs(`__noteState()`);
    return r; });

  // his private video: its own page shows the video above its words (from the Videos page's Only you)
  await own("video", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client", video: true }); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileVideos").click(); await __wait(300); const b = document.querySelector('#videoSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; })()`);
    const r = { rows: await p.evalJs(`__rows("#videoList li").map((x) => x.title)`) };
    await p.evalJs(`(() => { const b = document.querySelector("#videoList button.co-row"); if (b) b.click(); return !!b; })()`); await sleep(500);
    r.opened = await p.evalJs(`({ ...__noteState(), post: !document.getElementById("vPost").hidden })`);
    return r; });

  // the opened message banner: its words' link a link, a tap gives its menu over the banner
  await own("banner", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ syncedOnce: true }); const f = __i.fns, t = __i.maps.trainings.get("t1"); f.bnNews(); t.rows[0].posts.push({ id: "herpost0009", at: new Date().toISOString(), by: "client", text: "Is my form close to this one? https://youtu.be/Fr2pTqYk3cM" }); f.bnNews(); await __wait(300); f.bnExpand(); await __wait(500); return true; })()`);
    const r = { banner: await p.evalJs(`({ open: document.getElementById("msgBanner").classList.contains("open"), links: [...document.querySelectorAll("#mbFull a.th-link")].map((a) => a.textContent) })`) };
    const a = await p.evalJs(`__box(document.querySelector("#mbFull a.th-link"))`); if (a) { await touch(a.x + 20, a.y + a.h / 2, 60, 9); await sleep(500); r.menu = await p.evalJs(`__menu()`); r.onTop = await p.evalJs(`(() => { const b = __box(document.getElementById("whenPop")); if (!b) return null; const el = document.elementFromPoint(b.x + b.w / 2, b.y + b.h - 12); return !!(el && el.closest && el.closest("#whenPop")); })()`); await tapRow("Copy Link"); r.copied = await p.evalJs(`__copied.slice(-1)`); r.stillOpen = await p.evalJs(`document.getElementById("msgBanner").classList.contains("open")`); }
    return r; });
  return out;
}, { width: 402, height: 874, scale: 2 });
