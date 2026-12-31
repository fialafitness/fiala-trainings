// Run by notes-v367-r6.test.js in its own process: v367's check round 6 (the parent folder's checks-v316/v367/findings-r6/R6.txt), on a 402-point phone
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), fingers as CDP's own touches. The Mac window's findings are in
// notes-v367-r6-mac-probe.mjs.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = "Show this drill first: https://youtu.be/Fr2pTqYk3cM\n" + Array.from({ length: 40 }, (_, k) => "Line " + (k + 1) + " of the plan for the next block.").join("\n");
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async ({ view = "training" } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back Squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view, c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX }, { id: "noten00009", at: at(9), text: ${JSON.stringify(LONG)} }] } }, rows: [{ id: "a", label: "1", name: "Back Squat" }, { id: "b", label: "2", name: "Leg Curl" }] });
      const M = __i.maps; M.clients.set("c2", { id: "c2", name: "Mia Lee", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
      M.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: f.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "m", label: "1", name: "Deadlift", sets: 3, reps: "5", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
      i.set({ syncedOnce: true }); f.render(); await __wait(200); f.bnNews(); await __wait(100); return true; };
    window.__miaWrites = async (id) => { const f = __i.fns, t2 = __i.maps.trainings.get("t2"); t2.rows[0].posts.push({ id, at: new Date().toISOString(), by: "client", text: "Is this deep enough?" }); f.bnNews(); await __wait(400); f.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(800); return true; };
    window.__leave = async () => { for (let k = 0; k < 5 && (__i.fns.settingsPage().open || __i.get().view.name !== "client"); k++) { document.getElementById("back").click(); await __wait(450); } return true; };
    return true; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });

  // R6-1: a new note from Videos' note button, on her side; another client's message, Show Conversation, her name at the top: back on Videos, her side, as plain Back
  await own("bannerSide", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileVideos").click(); await __wait(300); document.getElementById("addBtn").click(); await __wait(500); const b = document.getElementById("cNotes"); b.value = "Call her Monday"; b.dispatchEvent(new Event("input", { bubbles: true })); document.getElementById("noteSave").click(); await __wait(300); return true; })()`);
    await p.evalJs(`__miaWrites("miapostB1")`);
    await p.evalJs(`(async () => { document.getElementById("bnCrumb").click(); await __wait(800); return true; })()`);
    const r = await p.evalJs(`({ so: __i.fns.settingsPage().open || "", videosOwn: document.getElementById("vidOwn").classList.contains("on") })`); await p.evalJs(`__leave()`); return r; });

  // R6-2: Notes on his side, another client's message, Show Conversation, Back, Back (that client's Notes, then their page: the owner's rule of 30 Dec 2026); the swipe back to Notes brings in no filter (his side has none)
  await own("swipeFilter", async () => {
    await p.evalJs(`(() => { __i.fns.forceSwipe(true); return true; })()`);
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300); return true; })()`);
    await p.evalJs(`__miaWrites("miapostS2")`); await p.evalJs(`(async () => { for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(800); } return true; })()`);
    await T("touchStart", 6, 500); for (let x = 16; x <= 360; x += 14) { await sleep(16); await T("touchMove", x, 500); }
    const copy = await p.evalJs(`[...document.querySelectorAll("header .bar")].filter((b) => b !== document.querySelector("header .bar")).map((b) => { const f = b.querySelector("#coachFilter"); return !!f && !f.hidden; })`);
    await T("touchEnd"); await sleep(1000);
    const r = { copy, landed: await p.evalJs(`({ so: __i.fns.settingsPage().open || "", notesOwn: document.getElementById("coachOwn").classList.contains("on"), filter: !document.getElementById("coachFilter").hidden })`) };
    await p.evalJs(`(() => { __i.fns.forceSwipe(false); return true; })()`); await p.evalJs(`__leave()`); return r; });

  // R6-4: a note with a link shows its words; a tap on a word of "Line 5" writes there, not at the note's end
  await own("tapCaret", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300); [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Show this drill/.test(x.textContent)).click(); await __wait(600); return true; })()`);
    const target = await p.evalJs(`(() => { const v = document.getElementById("noteView"); if (v.hidden) return null; const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const i = n.data.indexOf("Line 5 of"); if (i >= 0) { const rg = document.createRange(); rg.setStart(n, i + 2); rg.setEnd(n, i + 3); const b = rg.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } } return null; })()`);
    if (!target) return { view: false };
    await T("touchStart", target.x, target.y); await sleep(60); await T("touchEnd"); await sleep(500);
    const r = await p.evalJs(`(() => { const b = document.getElementById("cNotes"), s = b.value.indexOf("Line 5 of"); return { box: !b.hidden, focus: document.activeElement === b, at: b.selectionStart, start: s, end: s + "Line 5 of the plan for the next block.".length, length: b.value.length }; })()`);
    await p.evalJs(`(async () => { document.getElementById("cNotes").blur(); await __wait(200); await __leave(); return true; })()`); return r; });
  return out;
}, { width: 402, height: 874, scale: 2 });
