// Run by notes-v367-r7.test.js in its own process: v367's check round 7 (the parent folder's checks-v316/v367/findings-r7/R7.txt), on a 402-point phone
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), fingers as CDP's own touches.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = "Show this drill first: https://youtu.be/Fr2pTqYk3cM\n" + Array.from({ length: 40 }, (_, k) => "Line " + (k + 1) + " of the plan for the next block.").join("\n");
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async ({ view = "client", tab = "notes" } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view, c: { notes: { log: [{ id: "notelong01", at: at(1), text: ${JSON.stringify(LONG)} }] } }, rows: [{ id: "a", label: "1", name: "Back Squat" }] });
      const M = __i.maps; M.clients.set("c2", { id: "c2", name: "Mia Lee", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
      M.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: f.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "m", label: "1", name: "Deadlift", sets: 3, reps: "5", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
      i.set({ syncedOnce: true, tab }); f.render(); await __wait(250); return true; };
    window.__openLong = async () => { document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300); [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Show this drill/.test(x.textContent)).click(); await __wait(600); return !document.getElementById("noteView").hidden; };
    window.__wordAt = (needle, k = 2) => { const v = document.getElementById("noteView"), w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const i = n.data.indexOf(needle); if (i >= 0) { const rg = document.createRange(); rg.setStart(n, i + k); rg.setEnd(n, i + k + 1); const b = rg.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, node: n, i }; } } return null; };
    window.__leave = async () => { for (let k = 0; k < 5 && (__i.fns.settingsPage().open || __i.get().view.name !== "client"); k++) { document.getElementById("back").click(); await __wait(450); } return true; };
    return true; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });

  // R7-1: a long note with a link, the page drawn again (a sync), read scrolled down: a tap on a word of "Line 30" writes there and the page stays put
  await own("tapScrolled", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); await __openLong(); __i.fns.render(); await __wait(300); window.scrollTo(0, 404); await __wait(300); return true; })()`);
    const before = await p.evalJs(`Math.round(scrollY)`), w = await p.evalJs(`(() => { const r = __wordAt("Line 30 of"); return r && { x: r.x, y: r.y }; })()`);
    await T("touchStart", w.x, w.y); await sleep(60); await T("touchEnd"); await sleep(500);
    const r = { before, ...(await p.evalJs(`(() => { const b = document.getElementById("cNotes"), s = b.value.indexOf("Line 30 of"); return { after: Math.round(scrollY), at: b.selectionStart, start: s, end: s + 38 }; })()`)) };
    await p.evalJs(`(async () => { document.getElementById("cNotes").blur(); await __wait(200); await __leave(); return true; })()`); return r; });

  // R7-3: words selected on a link note's words, and the keyboard's place on its link, stay through a sync's redraw
  await own("keepThroughSync", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); await __openLong(); return true; })()`);
    const sel = await p.evalJs(`(async () => { const r = __wordAt("Line 3 of", 0), rg = document.createRange(); rg.setStart(r.node, r.i); rg.setEnd(r.node, r.i + 9); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); const before = String(s); __i.fns.render(); await __wait(300); return { before, after: String(getSelection()), view: !document.getElementById("noteView").hidden }; })()`);
    const link = await p.evalJs(`(async () => { getSelection().removeAllRanges(); const a = document.querySelector("#noteView a.th-link"); a.focus(); const before = document.activeElement === a; __i.fns.render(); await __wait(300); return { before, after: !!document.activeElement && document.activeElement.classList.contains("th-link") && document.getElementById("noteView").contains(document.activeElement) }; })()`);
    const changed = await p.evalJs(`(async () => { const c = __i.maps.clients.get("c1"); c.notes.log[0].text = c.notes.log[0].text.replace("Line 3 of", "Row 3 of"); __i.fns.render(); await __wait(300); return document.getElementById("noteView").textContent.includes("Row 3 of"); })()`);
    await p.evalJs(`__leave()`); return { sel, link, changed }; });

  // R7-2: on her Workouts tab, another client's message, Show Conversation, Back, Back (that client's Notes, then their page, Coaching, the note glyph: the owner's rule of 30 Dec 2026); the swipe back brings in her page's own + with it
  await own("dockGlyph", async () => {
    await p.evalJs(`(() => { __i.fns.forceSwipe(true); return true; })()`);
    await p.evalJs(`(async () => { await __notesSeed({ tab: "workouts" }); __i.fns.bnNews(); await __wait(100); const f = __i.fns, t2 = __i.maps.trainings.get("t2"); t2.rows[0].posts.push({ id: "miapostD1", at: new Date().toISOString(), by: "client", text: "Is this deep enough?" }); f.bnNews(); await __wait(400); f.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(800); for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(900); } return true; })()`);
    const onMia = await p.evalJs(`({ view: __i.get().view.id, note: document.getElementById("addBtn").classList.contains("note") })`);
    await T("touchStart", 6, 500); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 500); }
    const drag = await p.evalJs(`[...document.querySelectorAll(".shot-dock")].filter((d) => getComputedStyle(d).visibility !== "hidden" && !d.hidden).map((d) => { const b = d.querySelector(".dock-add:not([hidden])"); return b ? (b.classList.contains("note") ? "note" : "plus") : "none"; })`);
    await T("touchEnd"); await sleep(1200);
    const landed = await p.evalJs(`({ view: __i.get().view.id, tab: __i.get().tab, note: document.getElementById("addBtn").classList.contains("note") })`);
    await p.evalJs(`(() => { __i.fns.forceSwipe(false); return true; })()`); return { onMia, drag, landed }; });
  return out;
}, { width: 402, height: 874, scale: 2 });
