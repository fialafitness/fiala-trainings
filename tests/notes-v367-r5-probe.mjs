// Run by notes-v367-r5.test.js in its own process: v367's check round 5 (the parent folder's checks-v316/v367/findings-r5/R5.txt), on a 402-point phone
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), fingers as CDP's own touches. The last scene reloads the page.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HELP = `(() => {
  window.__notesSeed = async ({ view = "training", extra = [] } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
    const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back Squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
    __seed({ view, c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX },
      { id: "noten00005", at: at(5), text: "Depth check", video: { secs: 12, w: 720, h: 1280, type: "mp4" }, workout: W, ex: EX }, ...extra] } },
      rows: [{ id: "a", label: "1", name: "Back Squat", posts: [{ id: "herpost0001", at: at(5), by: "client", text: "Felt my lower back round. Can you check?" }] }, { id: "b", label: "2", name: "Leg Curl" }] });
    await __wait(250); return true; };
  window.__mia = () => { const M = __i.maps, f = __i.fns; M.clients.set("c2", { id: "c2", name: "Mia Lee", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    M.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: f.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "m", label: "1", name: "Deadlift", sets: 3, reps: "5", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); return true; };
  window.__miaWrites = async (id) => { const f = __i.fns, t2 = __i.maps.trainings.get("t2"); t2.rows[0].posts.push({ id, at: new Date().toISOString(), by: "client", text: "Is this deep enough?" }); f.bnNews(); await __wait(400); f.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(800); return true; };
  window.__own = async (page, re) => { __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById(page === "videos" ? "tileVideos" : "tileNotes").click(); await __wait(300); document.querySelector(page === "videos" ? '#videoSeg button[data-side="own"]' : '#coachSeg button[data-side="own"]').click(); await __wait(300); if (!re) return true; const row = [...document.querySelectorAll((page === "videos" ? "#videoList" : "#noteList") + " button.co-row")].find((x) => re.test(x.textContent)); row.click(); await __wait(500); return true; };
  window.__leave = async () => { for (let k = 0; k < 5 && (__i.fns.settingsPage().open || __i.get().view.name === "training"); k++) { document.getElementById("back").click(); await __wait(450); } return true; };
  return true; })()`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(HELP);

  // R5-1: Videos, Only you names his video by its card and workout as they are now (as Notes' rows and its page)
  await own("videoNames", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); const t = __i.maps.trainings.get("t1"); t.title = "Lower body"; t.rows[0].name = "Goblet Squat"; await __own("videos"); return true; })()`);
    const r = await p.evalJs(`[...document.querySelectorAll("#videoList button.co-row")].map((b) => ({ t: (b.querySelector(".co-t") || {}).textContent, aria: b.getAttribute("aria-label") }))`); await p.evalJs(`__leave()`); return r; });

  // R5-2: on his video's page opened from Videos, another client's message, Show Conversation, then the crumb: back on Videos, his side
  await own("bannerTrip", async () => {
    const st = () => p.evalJs(`({ so: __i.fns.settingsPage().open || "", videosOwn: document.getElementById("vidOwn").classList.contains("on"), notesOwn: document.getElementById("coachOwn").classList.contains("on") })`);
    const r = {};
    for (const [k, page, re] of [["fromVideos", "videos", "/Depth check/"], ["fromNotes", "notes", "/Lower back/"]]) {
      await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __mia(); __i.set({ syncedOnce: true }); __i.fns.render(); await __wait(200); __i.fns.bnNews(); await __wait(100); await __own(${JSON.stringify(page)}, ${re}); return true; })()`);
      await p.evalJs(`__miaWrites("miapost" + ${JSON.stringify(k)})`);
      await p.evalJs(`(async () => { document.getElementById("bnCrumb").click(); await __wait(800); return true; })()`); r[k] = await st(); await p.evalJs(`__leave()`);
    }
    return r; });

  // R5-4: a page the message banner opened, Back to it from the conversation (through that client's Notes: the owner's rule of 30 Dec 2026); the swipe back to the conversation it left brings in that conversation's exercise in the bar
  await own("swipeCopy", async () => {
    const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
    await p.evalJs(`(() => { __i.fns.forceSwipe(true); return true; })()`);
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __mia(); __i.set({ syncedOnce: true, tab: "notes" }); __i.fns.render(); await __wait(200); __i.fns.bnNews(); await __wait(100);
      document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="with"]').click(); await __wait(300);
      [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Back Squat/.test(x.textContent)).click(); await __wait(600); return true; })()`);
    await p.evalJs(`__miaWrites("miapostS1")`); await p.evalJs(`(async () => { for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(800); } return true; })()`);
    const live = await p.evalJs(`document.getElementById("btName").textContent`);
    await T("touchStart", 6, 500); for (let x = 16; x <= 360; x += 14) { await sleep(16); await T("touchMove", x, 500); }
    const copy = await p.evalJs(`[...document.querySelectorAll("header .bar")].filter((b) => b !== document.querySelector("header .bar")).map((b) => { const bt = b.querySelector("#barThread"); return bt && !bt.hidden ? b.querySelector("#btName").textContent : null; }).filter(Boolean)`);
    await T("touchEnd"); await sleep(900);
    const r = { live, copy, landed: await p.evalJs(`({ so: __i.fns.settingsPage().open || "", name: document.getElementById("btName").textContent })`) };
    await p.evalJs(`(() => { __i.fns.forceSwipe(false); return true; })()`); await p.evalJs(`__leave()`); return r; });

  // R5-5: his video gone after 7 days, with words: its row on the sheet's Only you side says the video is gone (as Videos and its page)
  await own("goneVideo", async () => {
    const old = new Date(Date.now() - 9 * 864e5).toISOString();
    await p.evalJs(`(async () => { await __notesSeed({ extra: [{ id: "notegone01", at: ${JSON.stringify(old)}, text: "Knees cave on rep 4. Cue: spread the floor.", video: { secs: 12, w: 720, h: 1280, type: "mp4" }, workout: { id: "t1", title: "Upper body" }, ex: { id: "a", name: "Back Squat" } }, { id: "notegone02", at: ${JSON.stringify(old)}, text: "", video: { secs: 9, w: 720, h: 1280, type: "mp4" }, workout: { id: "t1", title: "Upper body" }, ex: { id: "a", name: "Back Squat" } }] });
      const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); document.querySelector('#psSeg button[data-side="own"]').click(); await __wait(400); return true; })()`);
    const r = await p.evalJs(`[...document.querySelectorAll("#psBody .ps-rows li")].map((li) => ({ t: (li.querySelector(".co-t") || {}).textContent, l: (li.querySelector(".co-l") || {}).textContent, aria: li.querySelector("button.co-row").getAttribute("aria-label") })).filter((x) => /Knees|^Video$/.test(x.t))`);
    await p.evalJs(`(async () => { __i.fns.closePosts(); await __wait(200); return true; })()`); return r; });

  // R5-3 (last: reloads): after a reload on a note's page opened from the exercise's sheet, Notes opened later by its tile is on her side, as without the reload
  await own("reloadTiles", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); localStorage.setItem("fiala.trainings.view", JSON.stringify({ name: "training", id: "t1" })); __i.fns.scheduleSave("clients", "c1"); __i.fns.scheduleSave("trainings", "t1");
      const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); document.querySelector('#psSeg button[data-side="own"]').click(); await __wait(400); document.querySelector("#psBody .ps-rows button.co-row").click(); await __wait(600); return true; })()`);
    await sleep(2500); await p.send("Page.reload", {}); await sleep(2500);
    const v = await p.evalJs(`(/main\\.js\\?v=(\\d+)/.exec(document.documentElement.innerHTML) || [])[1]`);
    await p.evalJs(`(async () => { const m = await import('/app/main.js?v=' + ${JSON.stringify(v)}); window.__i = m.internals(); return true; })()`); await p.evalJs(PAGE_HELPERS); await p.evalJs(HELP); await sleep(1200);
    await p.evalJs(`(async () => { __i.set({ signedIn: true }); __i.fns.render(); await new Promise((res) => setTimeout(res, 600)); return true; })()`);
    const back = await p.evalJs(`({ so: __i.fns.settingsPage().open || "" })`);
    return { back, ...(await p.evalJs(`(async () => { await __leave(); __i.set({ view: { name: "client", id: "c1" }, tab: "notes" }); __i.fns.render(); await __wait(300); document.getElementById("tileNotes").click(); await __wait(300); return { notesOwn: document.getElementById("coachOwn").classList.contains("on") }; })()`)) }; });
  return out;
}, { width: 402, height: 874, scale: 2 });
