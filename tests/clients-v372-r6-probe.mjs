// Run by clients-v372-r6.test.js: v372's check round 6 in the real page (headless Chrome, real touch swipes from the left edge): what the picture
// under the finger shows against where the page lands. G-1: after a sign-in, the swipe back from a client's conversation opened from the message
// banner never shows the sign-in page; G-2: the home pictured the evening before is drawn fresh the next day; G-3: the Clients page left in Reorder
// is never pictured in Reorder's look.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const H = `(() => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id);
  window.__day = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  window.__mk = (pre, n) => { for (let k = 0; k < n; k++) { const id = pre + k; maps.clients.set(id, { id, name: pre.toUpperCase() + k + " Name", unit: "lb", sort: k, notes: { log: [] } });
    maps.trainings.set("t" + id, { id: "t" + id, clientId: id, title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name: "Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }); } };
  window.__at = (box) => { box = box || $("clPins"); if (!box) return null; const br = box.getBoundingClientRect(), vis = [...box.children].find((b) => b.getBoundingClientRect().right > br.left + 1); return { x: box.scrollLeft, first: vis ? vis.querySelector("b").textContent : null }; };
  window.__home = async (n = 12, x = 400) => { try { fns.leaveSettings(); } catch (_) {} __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear(); __mk("a", n); i.set({ view: { name: "clients" }, renderedTraining: null, sessionEmail: "a@example.com", syncedOnce: true }); fns.render(); await __wait(150); $("clPins").scrollLeft = x; await __wait(100); };
  window.__secs = () => [...document.querySelectorAll("main > section")].filter((s) => !s.hidden && s.getClientRects().length).map((s) => s.id);
  window.__pin = (name) => { const b = [...$("clPins").children].find((x) => x.querySelector("b").textContent === name); if (!b) throw new Error("no circle " + name + ": " + JSON.stringify({ pins: [...$("clPins").children].map((x) => x.querySelector("b").textContent), view: i.get().view, page: fns.settingsPage(), hidden: $("vClients").hidden })); return b; };
  window.__note = (cid) => { fns.bnNews(); const r = maps.trainings.get("t" + cid).rows[0]; window.__nn = (window.__nn || 0) + 1; r.clientNote = "Felt the left knee on set " + window.__nn; r.clientNoteBy = "client"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); };
  return true; })()`;
async function swipe(p, { cancel = false } = {}) {
  const y = await p.evalJs(`(() => { const NO = "#calView, #week, #weekView, #dpGrid, .tr-chips, .kb-chips, .grip, .sugg, input, textarea, select, [contenteditable], li.swipe-row.swiped, .hd-col, .view-seg";
    for (let y = 220; y < 800; y += 40) { const el = document.elementFromPoint(12, y); if (el && !el.closest(NO) && !el.closest("header") && !el.closest("#dock")) return y; } return 0; })()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 12, y }] });
  for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 12 + k * 14, y }] }); await sleep(16); }
  await sleep(60);
  const held = await p.evalJs(`(() => { const sh = document.querySelector(".swipe-under .nav-shot"), pc = document.querySelector(".swipe-under #clPins"), dt = sh && sh.querySelector("#clDate"), tt = sh && sh.querySelector("#clTitle");
    return sh ? { secs: [...sh.children].filter((c) => c.tagName === "SECTION").map((c) => c.id), row: pc ? __at(pc) : null, date: dt ? dt.textContent : null, title: tt ? tt.textContent : null, grips: sh.querySelectorAll(".grip").length } : null; })()`);
  if (cancel) { for (let k = 11; k >= 0; k--) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 12 + k * 14, y }] }); await sleep(16); } }
  else for (let k = 13; k <= 26; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 12 + k * 14, y }] }); await sleep(16); }
  await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1000);
  const landed = await p.evalJs(`(() => ({ view: window.__i.get().view.name + "/" + (window.__i.get().view.id || ""), secs: __secs(), row: document.getElementById("vClients").hidden ? null : __at(), date: document.getElementById("vClients").hidden ? null : document.getElementById("clDate").textContent, title: document.getElementById("vClients").hidden ? null : document.getElementById("clTitle").textContent }))()`);
  return { held, landed };
}
const out = {};
async function scene(fn) {                                            // each scene on a fresh page (one scene's banners and Reorders never reach the next)
  let p = null; try { p = await openPage({ width: 390, height: 844, scale: 2 }); await p.evalJs(PAGE_HELPERS); await p.evalJs(H); await fn(p, (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`)); }
  catch (e) { out.error = (out.error ? out.error + " | " : "") + String((e && e.message) || e).slice(0, 800); }
  finally { if (p) p.close(); }
}
await scene(async (p, ev) => {
  /* H-3: a workout's Reorder and the Templates page's Reorder, each left by another client's banner: never kept in Reorder's look */
  out.h3 = await ev(`await __home(6, 0); const w5 = maps.trainings.get("ta5"); w5.rows.push({ id: "rb5", label: "2", name: "Lunge", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
    fns.forceSwipe(true); fns.dropShots(); fns.go({ name: "client", id: "a5" }); await __wait(400); fns.go({ name: "training", id: "ta5" }); await __wait(400); fns.startOrder("ta5"); await __wait(300);
    __note("a2"); await __wait(200); const cur1 = !!fns.bnState().cur; await fns.bnGo(); await __wait(400); const keys1 = fns.shotKeys(), view1 = i.get().view.name + "/" + i.get().view.id;
    const ro = fns.shotKeys().filter((k) => k.startsWith("training/ta5")).map((k) => { const sh = fns.shotOf(k); const tr = sh && sh.querySelector("#vTraining"); return !!(tr && tr.classList.contains("ro")); });
    await __home(6, 0); const T = "00000000-0000-4000-8000-0000000000f1"; maps.clients.set(T, { id: T, name: "Templates", notes: { log: [] }, folders: [{ id: "f1", name: "Strength", parent: null, kind: "folder", at: "2026-11-01T10:00:00.000Z" }, { id: "f2", name: "Mobility", parent: null, kind: "folder", at: "2026-11-01T10:00:01.000Z" }] });
    for (let k = 0; k < 3; k++) maps.trainings.set("tp" + k, { id: "tp" + k, clientId: T, title: "Template " + k, date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "rt" + k, label: "1", name: "Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    fns.forceSwipe(true); fns.dropShots(); fns.clientsMenuItems().find((x) => x.label === "Templates").onPick(); await __wait(400); const it = fns.tplMoreItems().find((x) => x.label === "Reorder"); if (it) it.onPick(); await __wait(300); const tplOn = fns.tplOrderOn();
    __note("a3"); await __wait(200); const cur2 = !!fns.bnState().cur; await fns.bnGo(); await __wait(400);
    const tplRo = fns.shotKeys().filter((k) => k.includes(T)).map((k) => { const sh = fns.shotOf(k); return !!(sh && sh.querySelector(".grip")); });
    return { ro, tplOn, tplRo, cur1, cur2, keys1, view1, keys2: fns.shotKeys() };`);
});
await scene(async (p, ev) => {
  /* (check round 8, I-1) a workout in its Reorder, her own banner (her conversation over it, Reorder kept), then another client's banner: the conversation's picture stays, the workout's Reorder picture goes */
  out.i1 = await ev(`await __home(6, 0); const w5 = maps.trainings.get("ta5"); w5.rows.push({ id: "rb5", label: "2", name: "Lunge", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
    fns.forceSwipe(true); fns.dropShots(); fns.go({ name: "client", id: "a5" }); await __wait(400); fns.go({ name: "training", id: "ta5" }); await __wait(400); fns.startOrder("ta5"); await __wait(300);
    __note("a5"); await __wait(200); const c1 = !!fns.bnState().cur; await fns.bnGo(); await __wait(400); const ro1 = fns.roOrdering ? fns.roOrdering() : null;
    __note("a2"); await __wait(200); const c2 = !!fns.bnState().cur; await fns.bnGo(); await __wait(400);
    const keys = fns.shotKeys(), work = fns.shotOf("training/ta5/////||"), tr = work && work.querySelector("#vTraining");
    return { c1, c2, ro1, view: i.get().view.name + "/" + i.get().view.id, conv: keys.filter((k) => k.startsWith("training/ta5") && k.includes("post")).length, workRo: !!(tr && tr.classList.contains("ro")) };`);
});
await scene(async (p, ev) => {
  /* (check round 10, K-1) the note sheet's chat scrolled up: the first sync after midnight draws it anew (the day words) and keeps its place */
  out.k1 = await ev(`window.__RD = window.__RD || window.Date; const RD = window.__RD; window.Date = RD; await __home(6, 0);
    const t = maps.trainings.get("ta5"), now = Date.now(), posts = [], answers = [];
    for (let k = 0; k < 18; k++) { const at = new Date(now - (18 - k) * 60e3).toISOString(), text = "Message " + k + ": " + "the left knee felt a little tight on the way down, then fine by the third set. ".repeat(2); if (k % 2) answers.push({ id: "an" + k, at, text }); else posts.push({ id: "po" + k, at, text }); }
    t.rows.push({ id: "rl", label: "2", name: "Lunge", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts, answers });
    fns.go({ name: "client", id: "a5" }); await __wait(400); const r = t.rows.find((x) => x.id === "rl"); fns.openPosts(t, { rows: [r] }, null); await __wait(600);
    const bd = $("psBody"); bd.scrollTop = Math.round((bd.scrollHeight - bd.clientHeight) / 2); await __wait(200); const before = bd.scrollTop, max = bd.scrollHeight - bd.clientHeight;
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + 86400e3); } static now() { return RD.now() + 86400e3; } } window.Date = FD;
    fns.render(); await __wait(400); const after = bd.scrollTop; window.Date = RD; fns.render(); await __wait(400);
    /* (check round 11, L-1: a known limit, older than v372) the same day: her oldest message deleted on her phone (a sync brings nothing new): the chat goes to its newest, as v371 has it */
    bd.scrollTop = Math.round((bd.scrollHeight - bd.clientHeight) / 2); await __wait(200); const before2 = bd.scrollTop; r.posts.shift(); fns.render(); await __wait(400); const after2 = bd.scrollTop, max2 = Math.round(bd.scrollHeight - bd.clientHeight);
    /* and a new message still goes to the newest */
    r.answers.push({ id: "anew", at: new Date().toISOString(), text: "New message" }); fns.render(); await __wait(400); const newest = bd.scrollTop, max3 = bd.scrollHeight - bd.clientHeight;
    /* (check round 12, M-1) at its newest, the newest message grows with nothing new (its caption in, as a sent video's replaces "Sending…"): the chat stays at its newest */
    r.answers[r.answers.length - 1].text = "New message, now with its caption: " + "the left knee felt a little tight on the way down. ".repeat(4); fns.render(); await __wait(400); const grown = bd.scrollTop, max4 = bd.scrollHeight - bd.clientHeight;
    /* (check round 13, N-1) its newest wholly in sight, the chat 10 points above its end (a finger's small drift): it grows with nothing new: the newest */
    bd.scrollTop = bd.scrollHeight - bd.clientHeight - 10; await __wait(200); const near = Math.round(bd.scrollHeight - bd.clientHeight - bd.scrollTop);
    r.answers[r.answers.length - 1].text += " And one more line about the last set."; fns.render(); await __wait(400); const nearAfter = Math.round(bd.scrollHeight - bd.clientHeight - bd.scrollTop);
    return { before, after, max: Math.round(max), before2, after2, max2, newest: Math.round(newest), max3: Math.round(max3), grown: Math.round(grown), max4: Math.round(max4), near, nearAfter };`);
});
await scene(async (p, ev) => {
  /* G-1: a session ended elsewhere on A5's page (data and page kept), the same account in again, Back to the home, then A5's note: the banner, Show Conversation, the swipe back */
  await ev(`await __home(6); fns.forceSwipe(true); fns.dropShots(); fns.go({ name: "client", id: "a5" }); await __wait(300);
    fns.showLogin("Signed out. Sign in again to keep syncing."); await __wait(150); i.set({ signedIn: true, sessionEmail: "a@example.com", clientMode: false }); fns.go(i.get().view); await __wait(300); return true;`);
  await swipe(p);
  await ev(`__note("a5"); await __wait(200); await fns.bnGo(); await __wait(400); return true;`);
  out.g1 = await swipe(p);
  /* G-2: A5's page up overnight (the same clients train the next day), the swipe back to the home */
  out.g2 = await ev(`window.__RD = window.__RD || window.Date; const RD = window.__RD; window.Date = RD; await __home(); for (const t of [...maps.trainings.values()]) maps.trainings.set("n" + t.id, { ...t, id: "n" + t.id, date: __day(1), rows: t.rows.map((r) => ({ ...r, id: r.id + "n" })) });
    fns.render(); await __wait(150); fns.forceSwipe(true); fns.dropShots(); __pin("A5").click(); await __wait(300);
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + 86400e3); } static now() { return RD.now() + 86400e3; } } window.Date = FD; fns.render(); await __wait(200); return { today: fns.today() };`);
  out.g2.swipe = await swipe(p);
  await ev(`window.Date = window.__RD; return true;`);
  /* G-3: Reorder, then A2's note: the banner's Show Conversation, and the swipes back to the home */
  out.g3 = await ev(`await __home(); fns.forceSwipe(true); fns.dropShots(); fns.clientsMenuItems().find((x) => x.label === "Reorder").onPick(); await __wait(200);
    __note("a2"); await __wait(200); await fns.bnGo(); await __wait(400); const sh = fns.shotOf("clients//////||"); return { homePic: sh ? (sh.querySelector("#clTitle") || {}).textContent : null };`);
  await swipe(p); out.g3.swipe = await swipe(p);
  /* (check round 7) H-1: the date moves on, a swipe back begun and let go back, the date back: the next swipe's picture is where the home lands */
  await ev(`window.__RD = window.__RD || window.Date; const RD = window.__RD; window.Date = RD; await __home(); for (const t of [...maps.trainings.values()]) maps.trainings.set("n" + t.id, { ...t, id: "n" + t.id, date: __day(1), rows: t.rows.map((r) => ({ ...r, id: r.id + "n" })) });
    fns.render(); await __wait(150); fns.forceSwipe(true); fns.dropShots(); __pin("A5").click(); await __wait(300);
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + 86400e3); } static now() { return RD.now() + 86400e3; } } window.Date = FD; fns.render(); await __wait(200); return true;`);
  await swipe(p, { cancel: true });
  await ev(`window.Date = window.__RD; fns.render(); await __wait(200); return true;`);
  out.h1 = await swipe(p);
  /* H-2: the coach's page for a client, pictured the day before, under the next day's swipe back from her workout */
  await ev(`window.Date = window.__RD; await __home(4, 0); fns.forceSwipe(true); fns.dropShots(); __pin("A3").click(); await __wait(400); fns.go({ name: "training", id: "ta3" }); await __wait(400);
    const RD = window.__RD; class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + 86400e3); } static now() { return RD.now() + 86400e3; } } window.Date = FD; fns.render(); await __wait(300); return true;`);
  out.h2 = await swipe(p);
  await ev(`window.Date = window.__RD; return true;`);
  /* (check round 8, I-2) the home drawn before midnight, left after it before any redraw: its picture is of the day it was drawn, so the swipe back draws the home fresh */
  await ev(`const RD = window.__RD; window.Date = RD; await __home(); for (const t of [...maps.trainings.values()]) maps.trainings.set("n" + t.id, { ...t, id: "n" + t.id, date: __day(1), rows: t.rows.map((r) => ({ ...r, id: r.id + "n" })) });
    fns.render(); await __wait(150); $("clPins").scrollLeft = 400; await __wait(150); fns.forceSwipe(true); fns.dropShots();
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + 86400e3); } static now() { return RD.now() + 86400e3; } } window.Date = FD; fns.go({ name: "client", id: "a5" }); await __wait(400); return true;`);
  out.i2 = await swipe(p);
  await ev(`window.Date = window.__RD; return true;`);
  /* (check round 9, J-1) the coach's page for a client, drawn before midnight, redrawn in place after it (Up next's fold), then a workout opened: the swipe back shows that page's picture, never the plain colour */
  out.j1 = await ev(`const RD = window.__RD; window.Date = RD; await __home(4, 0); const W = (id, off) => maps.trainings.set(id, { id, clientId: "a3", title: "W" + off, date: __day(off), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name: "Row", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    W("na3", 1); W("fa6", 6); W("fa7", 7); W("fa8", 8); fns.render(); await __wait(150); fns.forceSwipe(true); fns.dropShots(); fns.go({ name: "client", id: "a3" }); await __wait(400);
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + 86400e3); } static now() { return RD.now() + 86400e3; } } window.Date = FD;
    const f = $("nextList").querySelector("li.more button.fold"); const had = !!f; if (f) f.click(); await __wait(300);
    const b = [...document.querySelectorAll("#vClient li[data-tid] > button")].find((x) => !x.closest("[hidden]")); if (b) b.click(); await __wait(400); const by = await __start(400); return { had, by, view: i.get().view.name };`);   /* (v405: nothing logged, so by its preview) */
  out.j1.swipe = await swipe(p);
  await ev(`window.Date = window.__RD; return true;`);
});
console.log(JSON.stringify(out));
process.exit(0);
