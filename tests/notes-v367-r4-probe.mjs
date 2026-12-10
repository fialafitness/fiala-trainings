// Run by notes-v367-r4.test.js in its own process: v367's check round 4 (the parent folder's checks-v316/v367/findings-r4/R4.txt), on a 402-point phone
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people). The last scene reloads the page (a release's reload, or iOS
// closing the app and opening it again), so it stays last. The swipe back's check (R4-3) is in notes-v367-r4-mac-probe.mjs.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = Array.from({ length: 30 }, (_, k) => "Line " + (k + 1) + " of the plan for the next block.").join("\n");
const HELP = `(() => {
  window.__notesSeed = async ({ view = "training" } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
    const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
    __seed({ view, c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX },
      { id: "noten00002", at: at(2), text: "Show this hinge drill: https://youtu.be/Fr2pTqYk3cM", workout: W, ex: EX },
      { id: "noten00004", at: at(4), text: "Low energy today, slept 5 hours.", workout: W },
      { id: "noten00005", at: at(5), text: "Depth check", video: { secs: 12, w: 720, h: 1280, type: "mp4" }, workout: W, ex: EX },
      { id: "noten00006", at: at(6), text: ${JSON.stringify(LONG)} }] } }, rows: [{ id: "a", label: "1", name: "Back squat" }, { id: "b", label: "2", name: "Leg curl" }] });
    await __wait(250); return true; };
  window.__open = async (page, re) => { __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById(page === "videos" ? "tileVideos" : "tileNotes").click(); await __wait(300); const b = document.querySelector(page === "videos" ? '#videoSeg button[data-side="own"]' : '#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); const row = [...document.querySelectorAll((page === "videos" ? "#videoList" : "#noteList") + " button.co-row")].find((x) => re.test(x.textContent)); if (!row) return "no row"; row.click(); await __wait(500); return true; };
  window.__side = () => ({ so: __i.fns.settingsPage().open, notesOwn: document.getElementById("coachOwn").classList.contains("on"), videosOwn: document.getElementById("vidOwn").classList.contains("on") });
  window.__leave = async () => { for (let k = 0; k < 4 && __i.fns.settingsPage().open; k++) { document.getElementById("back").click(); await __wait(400); } return true; };
  return true; })()`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(HELP);

  // R4-2: a long note opened right after a note with a link shows all its words (its box measured once it is shown again)
  await own("longAfterLink", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __open("notes", /hinge drill/); document.getElementById("back").click(); await __wait(400); [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Line 1 of the plan/.test(x.textContent)).click(); await __wait(600); return true; })()`);
    const r = await p.evalJs(`(() => { const b = document.getElementById("cNotes"); return { shown: !b.hidden, h: b.clientHeight, full: b.scrollHeight }; })()`); await p.evalJs(`__leave()`); return r; });

  // R4-4: his notes' rows on Coaching name their workout and exercise as they are now (as their pages do); the stored names once the workout is gone
  await own("rowNames", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); const t = __i.maps.trainings.get("t1"); t.title = "Lower body"; t.rows[0].name = "Goblet squat"; __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; })()`);
    const titles = () => p.evalJs(`[...document.querySelectorAll("#noteList .co-t")].map((x) => x.textContent)`);
    const r = { now: await titles() }; await p.evalJs(`__leave()`);
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.maps.trainings.delete("t1"); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; })()`);
    r.gone = await titles(); await p.evalJs(`__leave()`); return r; });

  // R4-1 (last: reloads): after a reload, Back from a note's page or from a workout opened from a note lands on his own side of Notes or Videos
  await own("reloadSides", async () => {
    const reload = async () => {
      await sleep(2500); await p.send("Page.reload", {}); await sleep(2500);
      const v = await p.evalJs(`(/main\\.js\\?v=(\\d+)/.exec(document.documentElement.innerHTML) || [])[1]`);
      await p.evalJs(`(async () => { const m = await import('/app/main.js?v=' + ${JSON.stringify(v)}); window.__i = m.internals(); return true; })()`); await p.evalJs(PAGE_HELPERS); await p.evalJs(HELP); await sleep(1200);
      await p.evalJs(`(async () => { __i.set({ signedIn: true }); __i.fns.render(); await new Promise((res) => setTimeout(res, 600)); return true; })()`);
    };
    const back = async () => { await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(700); return true; })()`); return p.evalJs(`__side()`); };
    const r = {};
    for (const [k, page, re, pill] of [["videoNote", "videos", "/Depth check/", false], ["workoutFromNote", "notes", "/Lower back/", true]]) {
      await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); localStorage.setItem("fiala.trainings.view", JSON.stringify({ name: "client", id: "c1" })); __i.fns.scheduleSave("clients", "c1"); __i.fns.scheduleSave("trainings", "t1"); return true; })()`);
      await p.evalJs(`__open(${JSON.stringify(page)}, ${re})`);
      if (pill) await p.evalJs(`(async () => { document.getElementById("barThread").click(); await __wait(700); return true; })()`);
      await reload();
      const steps = [await back()]; if (pill) steps.push(await back());
      r[k] = steps; await p.evalJs(`__leave()`);
    }
    return r; });
  return out;
}, { width: 402, height: 874, scale: 2 });
