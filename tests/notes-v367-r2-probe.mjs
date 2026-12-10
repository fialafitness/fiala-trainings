// Run by notes-v367-r2.test.js in its own process: v367's check round 2 (the parent folder's checks-v316/v367/findings-r2/R2.txt), on a 375-point phone
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), fingers as CDP's own touches. The page is reloaded in the
// last scene (a release's reload, or iOS closing the app and opening it again), so it stays last.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async ({ view = "training" } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view, c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX }, { id: "noten00003", at: at(3), text: "Prefers morning sessions. Old left knee injury." }, { id: "noten00004", at: at(4), text: "Low energy today, slept 5 hours.", workout: W }] } }, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(5), by: "client", text: "Felt my lower back round. Can you check?" }] }, { id: "b", label: "2", name: "Leg curl" }] });
      await __wait(250); return true; };
    window.__type = (s) => { const b = document.getElementById("cNotes"); b.value = s; b.dispatchEvent(new Event("input", { bubbles: true })); return true; };
    window.__st = () => { const bt = document.getElementById("barThread"); return { view: { ...__i.get().view }, note: !document.getElementById("vNote").hidden, pill: bt.hidden ? null : document.getElementById("btName").textContent }; };
    window.__mine = (re) => __i.maps.clients.get("c1").notes.log.filter((x) => re.test(x.text)).map((x) => ({ text: x.text, workout: x.workout ? x.workout.id : null, ex: x.ex ? x.ex.id : null }));
    window.__addNote = async () => { document.getElementById("tMore").click(); await __wait(500); const b = [...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === "Add Note"); b.click(); await __wait(500); return true; };
    window.__ownSheetRow = async (re) => { const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b && !b.classList.contains("on")) b.click(); await __wait(400); const r = [...document.querySelectorAll("#psBody .ps-rows li button.co-row")].find((x) => re.test(x.textContent)); r.click(); await __wait(600); return true; };
    window.__leave = async () => { for (let k = 0; k < 4 && !document.getElementById("vNote").hidden; k++) { document.getElementById("back").click(); await __wait(400); } if (__i.fns.closePosts) __i.fns.closePosts(); await __wait(200); return true; };
    return true; })()`);

  // R2-1: a note's own page on a notification's trail (the round home button up), client with a phone: the pill and its line keep clear of the home circle
  await own("home", async () => {
    await p.evalJs(`(() => { window.__bar = () => { const o = {}; for (const id of ["back", "barHome", "barMsg", "noteSave"]) { const el = document.getElementById(id); o[id] = el && !el.hidden && el.getClientRects().length && getComputedStyle(el).display !== "none" ? __box(el) : null; }
      const ht = document.querySelector("#barThread .ht"), bt = document.getElementById("barThread"); o.pill = ht && !bt.hidden ? __box(ht) : null; const sb = __box(document.getElementById("btSub"));
      const ov = (a, b) => a && b ? Math.max(0, Math.min(a.r, b.r) - Math.max(a.x, b.x)) : 0; o.over = [ov(o.pill, o.barHome), ov(sb, o.barHome), ov(o.pill, o.barMsg), ov(sb, o.barMsg), ov(o.pill, o.back)];
      const h = o.barHome && document.elementFromPoint(o.barHome.x + o.barHome.w / 2, o.barHome.y + o.barHome.h / 2); o.homeHit = !!(h && h.closest("#barHome")); return o; }; return true; })()`);
    const r = {};
    for (const kind of ["ex", "whole"]) {
      await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.fns.inboxTap({ c: { id: "c1" }, t: { id: "t1" } }); await __wait(500); return true; })()`);
      if (kind === "ex") await p.evalJs(`__ownSheetRow(/Lower back/)`); else await p.evalJs(`__addNote()`);
      r[kind] = await p.evalJs(`__bar()`); await p.evalJs(`__leave()`);
    }
    return r; });

  // R2-2: a note's words all deleted on its own page: its workout or exercise in the bar still opens the workout, and the words typed next make a note in the same place
  await own("emptied", async () => {
    const r = {};
    await p.evalJs(`(async () => { await __notesSeed(); await __addNote(); __type("S"); await __wait(150); __type(""); await __wait(150); document.getElementById("barThread").click(); await __wait(600); return true; })()`);
    r.addPill = await p.evalJs(`__st()`); await p.evalJs(`__leave()`);
    await p.evalJs(`(async () => { await __notesSeed(); await __addNote(); __type("S"); await __wait(150); __type(""); await __wait(150); document.getElementById("noteSave").click(); await __wait(300); return true; })()`);
    r.addDone = await p.evalJs(`__st()`);
    await p.evalJs(`(async () => { __type("Tired today"); await __wait(150); document.getElementById("back").click(); await __wait(500); return true; })()`); r.addKept = await p.evalJs(`__mine(/Tired today/)`); await p.evalJs(`__leave()`);
    await p.evalJs(`(async () => { await __notesSeed(); await __ownSheetRow(/Lower back/); __type(""); await __wait(150); document.getElementById("noteSave").click(); await __wait(300); return true; })()`);
    r.exDone = await p.evalJs(`__st()`);
    await p.evalJs(`(async () => { __type("Fresh words on the squat"); await __wait(150); document.getElementById("back").click(); await __wait(500); return true; })()`); r.exKept = await p.evalJs(`__mine(/Fresh words/)`); await p.evalJs(`__leave()`);
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)).click(); await __wait(500); __type(""); await __wait(150); document.getElementById("barThread").click(); await __wait(600); return true; })()`);
    r.coachPill = await p.evalJs(`({ ...__st(), from: __i.get().view.from, gone: !__i.maps.clients.get("c1").notes.log.some((x) => x.id === "noten00001") })`);
    await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(600); return true; })()`);
    r.coachBack = await p.evalJs(`({ ...__st(), page: !document.getElementById("vCoachNotes").hidden })`); await p.evalJs(`__leave()`);
    return r; });

  // R2-3: his video that can't go, a row: its reason and what to do, whole
  await own("lost", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); const t = __i.maps.trainings.get("t1"); __i.fns.openPosts(t, { rows: [t.rows[0]] }); await __wait(400); const b = document.querySelector('#psSeg button[data-side="own"]'); if (b && !b.classList.contains("on")) b.click(); await __wait(400); return true; })()`);
    for (const why of ["prep", "big", "refused"]) await p.evalJs(`(async () => { const v = await import("/app/videos.js"), st = await import("/app/state.js"); v.videoHooks.shrink = () => new Promise(() => {}); const f = new File([new Uint8Array(10)], "a.mp4", { type: "video/mp4" }); const id = String(v.addCoachVideo("t1", "a", { text: "Knees ${why}", file: f, meta: { secs: 12, w: 720, h: 1280, type: "mp4" }, own: true })); const x = v.coachVideosOn("t1", "a").find((y) => y.id === id); x.q = "lost"; x.why = "${why}"; st.ui.postsChanged("t1"); await __wait(300); return true; })()`);
    const r = await p.evalJs(`[...document.querySelectorAll("#psBody .ps-rows .co-l.bad")].map((l) => ({ text: l.textContent, cut: l.scrollWidth > l.clientWidth + 1 || l.getBoundingClientRect().height < 30 }))`);
    await p.evalJs(`(async () => { const v = await import("/app/videos.js"); for (const x of v.coachVideosOn("t1", "a")) v.dropCoachVideo(x.id); __i.fns.closePosts(); await __wait(200); return true; })()`); return r; });

  // R2-4 (last: the page is reloaded): Add Note left before its first letter; the page reloaded: the note page back on its workout, and the words typed then kept there
  await own("reload", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); localStorage.setItem("fiala.trainings.view", JSON.stringify({ name: "training", id: "t1" })); await __addNote(); document.getElementById("cNotes").blur(); await __wait(2500); return true; })()`);
    const r = { before: await p.evalJs(`(() => { const pg = JSON.parse(localStorage.getItem("fiala.trainings.page") || "null"); return { open: pg && pg.open, workout: pg && pg.workout ? pg.workout.id : null, pill: __st().pill }; })()`) };
    await p.send("Page.reload", {}); await sleep(2500);
    const v = await p.evalJs(`(/main\\.js\\?v=(\\d+)/.exec(document.documentElement.innerHTML) || [])[1]`);
    await p.evalJs(`(async () => { const m = await import('/app/main.js?v=' + ${JSON.stringify(v)}); window.__i = m.internals(); return true; })()`); await p.evalJs(PAGE_HELPERS); await sleep(1200);
    await p.evalJs(`(async () => { __i.set({ signedIn: true }); __i.fns.render(); await new Promise((res) => setTimeout(res, 600)); return true; })()`);
    r.after = await p.evalJs(`(() => { const bt = document.getElementById("barThread"); return { view: { ...__i.get().view }, note: !document.getElementById("vNote").hidden, pill: bt.hidden ? null : document.getElementById("btName").textContent }; })()`);
    await p.evalJs(`(async () => { const b = document.getElementById("cNotes"); b.focus(); b.value = "Came back and typed"; b.dispatchEvent(new Event("input", { bubbles: true })); await new Promise((res) => setTimeout(res, 150)); document.getElementById("back").click(); await new Promise((res) => setTimeout(res, 500)); return true; })()`);
    r.kept = await p.evalJs(`__i.maps.clients.get("c1").notes.log.filter((x) => /Came back/.test(x.text)).map((x) => ({ text: x.text, workout: x.workout ? x.workout.id : null, ex: x.ex ? x.ex.id : null }))`);
    return r; });
  return out;
}, { width: 375, height: 812, scale: 2 });
