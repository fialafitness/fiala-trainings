// Run by notes-v367-r1.test.js in its own process: v367's check round 1 (findings in the parent folder's checks-v316/v367/findings-r1/R1.txt), on a
// 402-point phone in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), fingers as CDP's own touches; the clipboard
// and window.open stood in for. The Mac window's findings are in notes-v367-r1-mac-probe.mjs.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => { window.__copied = []; window.__opened = [];
    try { Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: (s) => { __copied.push(String(s)); return Promise.resolve(); } } }); } catch (e) {}
    window.open = (u, t, f) => { __opened.push([String(u), String(t), String(f)]); return null; };
    window.__notesSeed = async ({ view = "training", log = null, phone = true } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      const L = log || [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX },
        { id: "noten00002", at: at(2), text: "Show this hinge drill: https://youtu.be/Fr2pTqYk3cM", workout: W, ex: EX },
        { id: "noten00003", at: at(3), text: "Prefers morning sessions. Old left knee injury." },
        { id: "noten00004", at: at(4), text: "Low energy today, slept 5 hours.", workout: W }];
      __seed({ view, c: { notes: { log: L }, ...(phone ? {} : { phone: "" }) }, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(5), by: "client", text: "Felt my lower back round. Can you check?" }] }, { id: "b", label: "2", name: "Leg curl" }] });
      await __wait(250); return true; };
    window.__menu = () => ({ up: !document.getElementById("whenBg").hidden, rows: [...document.querySelectorAll("#whenPop .wopt")].map((b) => b.textContent.trim()) });
    window.__noteState = () => { const v = document.getElementById("vNote"), bt = document.getElementById("barThread"), box = document.getElementById("cNotes");
      return { page: !!v && !v.hidden, pill: bt && !bt.hidden ? [document.getElementById("btName").textContent, document.getElementById("btSub").textContent] : null, box: box ? box.value : null, boxFocus: document.activeElement === box }; };
    window.__rows = (sel) => [...document.querySelectorAll(sel)].map((li) => ({ title: (li.querySelector(".co-t") || {}).textContent || "", line: (li.querySelector(".co-l") || {}).textContent || "", bad: !!li.querySelector(".co-l.bad"), box: __box(li) }));
    window.__coachOwn = async () => { __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; };
    window.__barHits = () => { const o = { w: innerWidth }; for (const id of ["back", "barThread", "barMsg", "noteSave"]) { const el = document.getElementById(id); o[id] = el && !el.hidden && el.getClientRects().length ? __box(el) : null; }
      const ht = document.querySelector("#barThread .ht"); o.pill = ht ? __box(ht) : null; o.hits = [];
      for (const id of ["btName", "btSub"]) { const el = document.getElementById(id), b = el && __box(el); if (!b) continue; for (const fx of [0.1, 0.5, 0.9]) { const h = document.elementFromPoint(b.x + b.w * fx, b.y + b.h / 2); o.hits.push(h && h.closest("#barThread") ? "pill" : h && h.closest("#barMsg") ? "barMsg" : h ? h.id || h.tagName : null); } }
      const m = o.barMsg; if (m) { const h = document.elementFromPoint(m.x + m.w / 2, m.y + m.h / 2); o.msgHit = h && h.closest("#barMsg") ? "barMsg" : h ? h.id || h.tagName : null; }
      const sub = document.getElementById("btSub"); o.subCut = !!sub && sub.scrollWidth > sub.clientWidth + 1; o.sub = sub ? sub.textContent : ""; o.subBox = sub ? __box(sub) : null; return o; };
    return true; })()`);
  const touch = async (x, y, ms, id = 1) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const drag = async (pts, id = 7, step = 25) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pts[0][0], y: pts[0][1], id }] }); for (let k = 1; k < pts.length; k++) { await sleep(step); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: pts[k][0], y: pts[k][1], id }] }); } await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  const line = (x0, y0, x1, y1, n = 8) => Array.from({ length: n + 1 }, (_, k) => [x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  const hold = async (b) => { await touch(b.x + Math.min(40, b.w / 2), b.y + b.h / 2, 700); await sleep(450); return p.evalJs(`__menu()`); };
  const tapRow = async (label) => { const r = await p.evalJs(`__box([...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === ${JSON.stringify(label)}))`); if (!r) return false; await touch(r.x + r.w / 2, r.y + r.h / 2, 60, 3); await sleep(500); return true; };
  const closeMenu = async () => { if (await p.evalJs(`!document.getElementById("whenBg").hidden`)) { await p.evalJs(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`); await sleep(400); } };
  const ownSheet = async (seed = {}) => { await p.evalJs(`(async () => { await __notesSeed(${JSON.stringify(seed)}); const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b && !b.classList.contains("on")) b.click(); await __wait(400); return true; })()`); };
  const leave = () => p.evalJs(`(async () => { for (let k = 0; k < 3 && __i.get().settingsOpen; k++) { document.getElementById("back").click(); await __wait(400); } if (__i.fns.closePosts) __i.fns.closePosts(); await __wait(200); return true; })()`);

  // R1-1: the note page of a client with a phone: Messages beside Done, never under the pill; every point of the name opens the workout
  await own("bar", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __coachOwn(); const x = [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)); x.click(); await __wait(500); return true; })()`);
    const r = { note: await p.evalJs(`__barHits()`) };
    await leave(); await p.evalJs(`(async () => { __i.fns.openPost("t1", "a", null, null, false); await __wait(500); return true; })()`); r.post = await p.evalJs(`__barHits()`); await leave();
    await p.evalJs(`(async () => { await __notesSeed({ view: "client", phone: false }); await __coachOwn(); const x = [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)); x.click(); await __wait(500); return true; })()`);
    r.noPhone = await p.evalJs(`__barHits()`); await leave(); return r; });

  // R1-3: a whole-workout note (Add Note) is a note at its first words: kept at once, changed as he types, one note
  await own("kept", async () => {
    await p.evalJs(`__notesSeed()`); await p.evalJs(`document.getElementById("tMore").click()`); await sleep(600); await tapRow("Add Note"); await sleep(300);
    const type = (s) => p.evalJs(`(() => { const b = document.getElementById("cNotes"); b.value = ${JSON.stringify(s)}; b.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    const mine = () => p.evalJs(`__i.maps.clients.get("c1").notes.log.filter((x) => /^Short on sleep/.test(x.text)).map((x) => ({ text: x.text, workout: x.workout ? x.workout.id : null, ex: x.ex || null }))`);
    await type("S"); await sleep(100); await type("Short on sleep"); await sleep(200);
    const r = { typed: await mine() };
    r.remembered = await p.evalJs(`(() => { const n = __i.maps.clients.get("c1").notes.log.find((x) => /^Short on sleep/.test(x.text)); let pg = null; try { pg = JSON.parse(localStorage.getItem("fiala.trainings.page")); } catch (e) {} return !!n && !!pg && pg.open === "note" && pg.note === n.id; })()`);
    await type("Short on sleep, keep it light."); await sleep(200); r.more = await mine();
    await p.evalJs(`document.getElementById("back").click()`); await sleep(500); r.back = await mine();
    return r; });

  // R1-4: his video only he sees, on its way: a row as his others (no red Delete under it), Delete in its hold
  await own("uploading", async () => {
    await p.evalJs(`__notesSeed()`);
    const added = await p.evalJs(`(async () => { const v = await import("/app/videos.js"); v.videoHooks.shrink = () => new Promise(() => {}); const f = new File([new Uint8Array(10)], "a.mp4", { type: "video/mp4" }); try { return String(v.addCoachVideo("t1", "a", { text: "Watch the knees here", file: f, meta: { secs: 12, w: 720, h: 1280, type: "mp4" }, own: true })); } catch (e) { return "err " + e.message; } })()`);
    await sleep(300); await p.evalJs(`(async () => { const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b && !b.classList.contains("on")) b.click(); await __wait(400); return true; })()`);
    const r = { added: !/^err/.test(added), rows: await p.evalJs(`__rows("#psBody .ps-rows li").map((x) => [x.title, x.line])`), cards: await p.evalJs(`document.querySelectorAll("#psBody .ps-post").length`), dels: await p.evalJs(`document.querySelectorAll("#psBody .ps-del").length`) };
    const row = await p.evalJs(`__rows("#psBody .ps-rows li").find((x) => /Watch the knees/.test(x.title))`);
    if (row) { r.menu = (await hold(row.box)).rows; await closeMenu(); }
    await leave(); await p.evalJs(`(async () => { const v = await import("/app/videos.js"); v.dropCoachVideo(${JSON.stringify(added)}); return true; })()`); return r; });

  // R1-5: the empty Only you list names the button there now
  await own("empty", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client", log: [] }); await __coachOwn(); return true; })()`);
    const r = await p.evalJs(`({ text: document.getElementById("coachEmpty").textContent, shown: !document.getElementById("coachEmpty").hidden, button: document.getElementById("addBtn").classList.contains("note") })`);
    await leave(); return r; });

  // R1-7 (b): the opened banner: a finger's swipe up that starts on its link takes it away (as from its words), and opens no menu; a tap on the link still gives its menu
  await own("bannerSwipe", async () => {
    const openWith = (text) => p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ syncedOnce: true }); const f = __i.fns, t = __i.maps.trainings.get("t1"); f.bnNews(); t.rows[0].posts.push({ id: "herpost" + Math.random().toString(36).slice(2, 8), at: new Date().toISOString(), by: "client", text: ${JSON.stringify(text)} }); f.bnNews(); await __wait(300); f.bnExpand(); await __wait(500); return true; })()`);
    const st = () => p.evalJs(`({ open: document.getElementById("msgBanner").classList.contains("open") && !document.getElementById("msgBanner").hidden, menu: !document.getElementById("whenBg").hidden })`);
    const reset = () => p.evalJs(`(async () => { if (!document.getElementById("whenBg").hidden) document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(300); if (!document.getElementById("msgBanner").hidden) document.getElementById("mbClose").click(); await __wait(400); return true; })()`);
    const r = {};
    for (const [k, text] of [["onLink", "Is my form close to this one? https://youtu.be/Fr2pTqYk3cM"], ["onlyLink", "https://youtu.be/Fr2pTqYk3cM"]]) {
      await openWith(text); const a = await p.evalJs(`__box(document.querySelector("#mbFull a.th-link"))`); const x = a.x + Math.min(30, a.w / 2), y = a.y + a.h / 2;
      await drag(line(x, y, x, y - 160, 8), 21, 16); await sleep(500); r[k] = await st(); await reset();
    }
    await openWith("Is my form close to this one? https://youtu.be/Fr2pTqYk3cM"); const a = await p.evalJs(`__box(document.querySelector("#mbFull a.th-link"))`);
    await touch(a.x + 20, a.y + a.h / 2, 60, 9); await sleep(500); r.tap = { ...(await st()), rows: (await p.evalJs(`__menu()`)).rows }; await reset();
    return r; });

  // R1-8: while he types in the sheet's own box, a touch and hold on one of his rows gives its menu (as a chat's message), and opens nothing
  await own("holdTyping", async () => {
    await ownSheet(); await p.evalJs(`(() => { const t = document.querySelector("#psBody textarea.ps-text"); t.focus(); t.value = "Check his hips on the next set"; t.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`); await sleep(200);
    const rows = await p.evalJs(`__rows("#psBody .ps-rows li")`), m = await hold(rows[0].box);
    const r = { menu: m.rows, page: (await p.evalJs(`__noteState()`)).page, sheet: await p.evalJs(`!document.getElementById("postSheet").hidden`) }; await closeMenu(); await leave(); return r; });

  // R1-9: a new whole-workout note starts empty, whatever the hidden note box held
  await own("stale", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); document.getElementById("cNotes").value = "Words from another note"; return true; })()`);
    await p.evalJs(`document.getElementById("tMore").click()`); await sleep(600); await tapRow("Add Note"); await sleep(300);
    const r = { box: (await p.evalJs(`__noteState()`)).box };
    await p.evalJs(`document.getElementById("back").click()`); await sleep(500);
    r.kept = await p.evalJs(`__i.maps.clients.get("c1").notes.log.filter((x) => /another note/.test(x.text)).length`); return r; });

  // R1-10: his note held on Coaching, Notes, Only you: the same menu as on the sheet
  await own("coachHold", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __coachOwn(); return true; })()`);
    const row = await p.evalJs(`__rows("#noteList li").find((x) => /hinge drill/.test(x.line + x.title))`), r = {};
    if (row) { r.link = (await hold(row.box)).rows; await tapRow("Copy Link"); r.copied = await p.evalJs(`__copied.slice(-1)`); }
    const plain = await p.evalJs(`__rows("#noteList li").find((x) => /Prefers morning/.test(x.title))`);
    if (plain) { r.plain = (await hold(plain.box)).rows; await closeMenu(); }
    await leave(); return r; });

  // R1-11: a row left swiped when the sheet is drawn anew: the next touch and hold gives its menu at once
  await own("redraw", async () => {
    await ownSheet(); let rows = await p.evalJs(`__rows("#psBody .ps-rows li")`); const b = rows[0].box;
    await drag(line(b.x + b.w - 20, b.y + b.h / 2, b.x + b.w - 170, b.y + b.h / 2)); await sleep(200);
    const r = { swiped: await p.evalJs(`!!document.querySelector("#psBody .ps-rows li.swiped")`) };
    await p.evalJs(`(async () => { const st = await import("/app/state.js"); const t = __i.maps.trainings.get("t1"); t.rows[0].posts.push({ id: "herpost0077", at: new Date().toISOString(), by: "client", text: "New from her" }); st.ui.postsChanged("t1"); await __wait(400); return true; })()`);
    rows = await p.evalJs(`__rows("#psBody .ps-rows li")`); r.firstHold = (await hold(rows[1].box)).rows; await closeMenu(); await leave(); return r; });

  // the note of check round 1: the sheet lists his notes oldest first, whatever order the log holds after a merge
  await own("order", async () => {
    const at = (m) => new Date(Date.now() - m * 60000).toISOString(), W = { id: "t1", title: "Upper body" }, EX = { id: "a", name: "Back squat" };
    await ownSheet({ log: [{ id: "noteo00001", at: at(90), text: "First of all.", workout: W, ex: EX }, { id: "noteo00002", at: at(10), text: "Newest one.", workout: W, ex: EX }, { id: "noteo00003", at: at(30), text: "Middle one.", workout: W, ex: EX }] });
    const r = await p.evalJs(`__rows("#psBody .ps-rows li").map((x) => x.title)`); await leave(); return r; });
  return out;
}, { width: 402, height: 874, scale: 2 });
