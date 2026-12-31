// Run by v380-r2.test.js in its own process. v380's check round 2 (checks-v316/v380/findings-r2/R2.txt in the parent folder):
// R2-4: the swipe's picture after the conversation emptied meanwhile, (a) through a trip to another client, (b) through the conversation's workout:
//       the page it was opened over (round 1's backKey lines had no test);
// R2-1: the conversation's workout, then a second conversation's workout: Back from the first workout comes back to its conversation over the page
//       it was opened over (the one memo was replaced: it came back over her page, the card skipped);
// R2-2: a note that fits a Mac window, a larger Text Size on its workout (it still fits), the swipe back: the picture's box and Delete Note where the
//       page lands (measured with the box's own scroll bar, the picture's box was 27 points taller);
// R2-3: Goals, a swipe begun and let go where it ran past the window (its picture narrowed), then a smaller size: the box where it lands (measured at
//       the narrowed width, 24 points taller);
// R2-5: Goals, the window made shorter (no Text Size change): the picture narrowed, its box re-measured too (it kept its height: 24 points short);
// R2-O1: her workout and her page left for another client's message: Back from there lands where they were, as the swipe's picture shows them
//        (they came back at their top).
// In headless Chrome (chrome-page.js), each scene on a fresh page; the Mac scenes style their scroll bars (15 points).
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SB15 = `(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`;
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return document.documentElement.style.fontSize || "16px"; })()`;
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 478);
const NOTE = ["Week 3: squat 3x5 at 185, felt strong; keep the chest up out of the hole.", "Left knee caves on the last rep of each set, cue knees out and slow the descent.", "Deadlift moved well, no rounding.", "Bench: elbows flare at the bottom, tuck them in a little and pause on the chest for one count.", "Ate breakfast this time, energy was much better than last week.", "Mobility homework: hip flexor stretch, 2 x 30 sec each side, every evening before bed.", "Pull-ups: 3 sets of 4 with the green band, try the blue band next session.", "Shoulder felt pinchy on overhead press, switched to landmine press and it was fine.", "Sleep 6 hours, stress at work is high.", "Next block: add a fourth day, Thursday, short conditioning: bike intervals 10 x 30/30.", "Goal check: down 3 lb since October, waist down an inch.", "Remember to bring lifting shoes on Monday.", "Walking 7,500 steps a day on average, aim for 8,000.", "Core: dead bugs and side planks, she likes these, keep them in the warm-up.", "Romanian deadlift 3x8 at 95, hamstrings sore for two days, keep the weight for one more week.", "Asked about creatine, told her to ask her doctor first.", "Ankle mobility is the limiter in the squat, heel wedge helps for now.", "Good session overall, very focused today."].join("\n");
const PHONE = { width: 402, height: 874, scale: 2 }, MAC = { width: 402, height: 874, scale: 1, mobile: false, touch: false, scrollbars: true };
const out = {}; let release = null;
const scene = async (k, fn, opts = PHONE) => { let p = null; try { p = await openPage(opts); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
// Jane (c1) with t1 and t1b, Mia (c2) with t2; each workout's first exercise takes a message
const seed = (ev) => ev(`(async () => { __seed({ view: "client", c: { goals: ${JSON.stringify(GOAL)}, choices: ${JSON.stringify(AG)} } }); const i = __i, m = i.maps;
  const T = (id, cid, title, name) => ({ id, clientId: cid, title, date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
  m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
  m.trainings.set("t2", T("t2", "c2", "Legs", "Back Squat")); m.trainings.set("t1b", T("t1b", "c1", "Lower body", "Deadlift"));
  m.trainings.get("t1").rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
  i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
const msg = (ev, tid) => ev(`(async () => { const t = __i.maps.trainings.get(${JSON.stringify(tid)}); t.rows[0].posts = [...(t.rows[0].posts || []), { id: "p" + Date.now() + Math.random(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }];
  __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
const run = (ev, js) => ev(`(async () => { ${js} await __wait(700); return true; })()`);
const back = (ev) => ev(`(async () => { const b = document.getElementById("back"); if (b && !b.hidden) b.click(); await __wait(900); return true; })()`);
const theirs = async (ev) => { await back(ev); await back(ev); };    // Back from another client's conversation: that client's Notes page, then their page (the owner's rule of 30 Dec 2026)
const W = `({ so: __i.fns.settingsPage().open || "", v: __i.get().view.name + "/" + (__i.get().view.id || ""), label: ((document.getElementById("backLabel") || {}).textContent || ""), bk: __i.fns.backKey() })`;
const at = async (ev) => { const w = await ev(W); return (w.so ? w.so + " " : "") + w.v; };
const swipe = async (p, ev) => { const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 400); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 400); } await sleep(80);
  const picture = await ev(`(() => { const s = document.querySelector(".swipe-under .nav-shot"); if (!s) return null; const secs = [...s.children].filter((c) => c.tagName === "SECTION"); return { h1: ((s.querySelector("section h1") || {}).textContent || "").trim().slice(0, 30), secs: secs.map((c) => c.id).join(",") }; })()`);
  await T("touchEnd"); await sleep(1300); return { picture, landed: await at(ev) };
};
const empty = (ev) => run(ev, `const t1 = __i.maps.trainings.get("t1"); t1.rows[0].posts = []; __i.fns.render();`);

// R2-4 (a): Jane's card, her message (over the card), Mia's message, Back (Mia's page); Jane's conversation emptied by a sync; the swipe from Mia's page
await scene("r4Trip", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showClientCard();`); await msg(ev, "t1"); await msg(ev, "t2"); await theirs(ev);
  const before = await at(ev); await empty(ev); return { before, ...(await swipe(p, ev)) };
});
// R2-4 (b): Jane's card, her message (over the card), the exercise's name (her workout); the conversation emptied; the swipe from the workout
await scene("r4Workout", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showClientCard();`); await msg(ev, "t1"); await run(ev, `document.getElementById("barThread").click();`);
  const before = await at(ev); await empty(ev); return { before, ...(await swipe(p, ev)) };
});
// R2-1: Jane's card, her message (over the card), its workout; her message about her other workout (over the first), its workout; Back x4
await scene("r1Nest", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showClientCard();`); await msg(ev, "t1"); await run(ev, `document.getElementById("barThread").click();`);
  await msg(ev, "t1b"); await run(ev, `document.getElementById("barThread").click();`);
  const before = await at(ev), steps = [];
  for (let k = 0; k < 5; k++) { await back(ev); const w = await ev(W); steps.push({ at: (w.so ? w.so + " " : "") + w.v, label: w.label, bk: w.bk }); }
  return { before, steps };
});
// R2-2: his note of 18 lines tied to a workout, a Mac window 402 x 1300 (it fits: no page bar) at 17 px; the workout by the bar's name; 18 px; the swipe
await scene("r2Note", async (p, ev) => {
  await ev(SB15); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1300, deviceScaleFactor: 1, mobile: false }); await sleep(200); await ev(SIZE("17px"));
  await ev(`(async () => { const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Neutral-Grip Pull-Up" }], t: { title: "Back & Bicep" } });
    const c = __i.maps.clients.get("c1"), t = __i.maps.trainings.get("t1"); c.notes = { log: [{ id: "noteA", at, text: ${JSON.stringify(NOTE)}, workout: { id: "t1", title: t.title, date: t.date } }] };
    __i.fns.forceSwipe(true); __i.set({ tab: "notes", syncedOnce: true }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
    document.querySelector("#noteList button.co-row").click(); await __wait(700); return true; })()`);
  const M = (sel) => `(() => { const root = ${sel}; if (!root) return null; const b = root.querySelector("textarea#cNotes"), d = root.querySelector("#noteDel"); if (!b) return null;
    return { page: __i.fns.settingsPage().open || "", h: Math.round(b.getBoundingClientRect().height * 10) / 10, del: d && d.getClientRects().length ? Math.round(d.getBoundingClientRect().top * 10) / 10 : null, bars: innerWidth - document.documentElement.clientWidth }; })()`;
  const left = await ev(M("document"));
  await run(ev, `document.getElementById("barThread").click();`); const wk = await ev(`__i.get().view.name`); await ev(SIZE("18px"));
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(M(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  return { left, wk, mid, landed: await ev(M("document")) };
}, MAC);
// R2-3: his card's Goals at 19 px, the window just taller than it; Jane's message; 24 px, a swipe begun and let go; 17 px; the swipe back
await scene("r3Stale", async (p, ev) => {
  await ev(SB15); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1400, deviceScaleFactor: 1, mobile: false }); await sleep(200); await ev(SIZE("19px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)} } }); const i = __i, t1 = i.maps.trainings.get("t1");
    t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); i.fns.showClientCard(); await __wait(400); document.getElementById("cardGoals").click(); await __wait(700); return true; })()`);
  const ch = await ev(`(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const b = root.querySelector("#goalsText"), s = root.querySelector("#vGoals"); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect();
    return { top: Math.round(r.top * 100) / 100, end: Math.round(r.bottom * 100) / 100, w: s ? Math.round(s.getBoundingClientRect().width) : null, bars: innerWidth - document.documentElement.clientWidth }; })()`;
  const left = await ev(ROWS("document"));
  await msg(ev, "t1"); const conv = await ev(`__i.fns.settingsPage().open`);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  const go = async (to) => { await T("touchStart", 6, 300); for (let x = 16; x <= to; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80); };
  await ev(SIZE("24px")); await go(60); const first = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(900);
  await ev(SIZE("17px")); await go(250); const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  return { ch, left, conv, first, mid, landed: await ev(ROWS("document")), page: await ev(`__i.fns.settingsPage().open`) };
}, MAC);

// R2-5: his card's Goals at 17 px, the window just taller than it; Jane's message; the window 120 shorter (Goals runs past now); the swipe back
await scene("r5Shorter", async (p, ev) => {
  await ev(SB15); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1400, deviceScaleFactor: 1, mobile: false }); await sleep(200); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)} } }); const i = __i, t1 = i.maps.trainings.get("t1");
    t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); i.fns.showClientCard(); await __wait(400); document.getElementById("cardGoals").click(); await __wait(700); return true; })()`);
  const ch = await ev(`(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const b = root.querySelector("#goalsText"), s = root.querySelector("#vGoals"); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect();
    return { top: Math.round(r.top * 100) / 100, end: Math.round(r.bottom * 100) / 100, w: s ? Math.round(s.getBoundingClientRect().width) : null, inner: b.clientWidth, bars: innerWidth - document.documentElement.clientWidth }; })()`;
  const left = await ev(ROWS("document"));
  await msg(ev, "t1"); const conv = await ev(`__i.fns.settingsPage().open`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2 - 120, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  return { ch, left, conv, mid, landed: await ev(ROWS("document")), page: await ev(`__i.fns.settingsPage().open`) };
}, MAC);

// R2-O1: a page left for another client's message with no settings page up: (workout) Jane's workout of 11 exercises read half way down, Mia's message,
// Show Conversation, Back (Mia's page), the swipe back: the picture's first row under the bar and where it lands; (page) Jane's page read down, Mia's
// message, Back, Back: where her page lands
await scene("o1Place", async (p, ev) => {
  const FIRST = (sel) => `(() => { const root = ${sel}; if (!root) return null; const r = root.querySelector("#rows"); if (!r) return null; const e = [...r.children].filter((x) => x.classList.contains("block") && x.getClientRects().length).find((x) => { const b = x.getBoundingClientRect(); return b.top <= 300 && b.bottom > 300; }); return e ? (e.dataset.key || "?") + "@" + Math.round(e.getBoundingClientRect().top) : null; })()`;   /* the exercise card under the middle of the screen, and its top */
  const Y = `({ at: __i.get().view.name + "/" + (__i.get().view.id || ""), so: __i.fns.settingsPage().open || "", y: Math.round(scrollY) })`;
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  const res = {};
  await seed(ev);
  await run(ev, `const t1 = __i.maps.trainings.get("t1"); for (let k = 0; k < 10; k++) t1.rows.push({ id: "e" + k, label: String(k + 2), name: "Exercise " + k, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }); __i.fns.render();`);
  await run(ev, `__i.fns.go({ name: "training", id: "t1" });`);
  await run(ev, `window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.5));`);
  const left = { ...(await ev(Y)), row: await ev(FIRST("document")) };
  await msg(ev, "t2"); await theirs(ev); const mia = await ev(Y);
  await T("touchStart", 6, 400); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 400); } await sleep(80);
  const pic = await ev(FIRST(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  res.workout = { left, mia, pic, landed: { ...(await ev(Y)), row: await ev(FIRST("document")) } };
  await seed(ev);
  await run(ev, `const i = __i, m = i.maps; for (let k = 0; k < 24; k++) { const d = new Date(); d.setDate(d.getDate() + 1 + k); d.setHours(12, 0, 0, 0); m.trainings.set("f" + k, { id: "f" + k, clientId: "c1", title: "Plan " + k, date: i.fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "y" + k, label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); } i.fns.render();`);
  await run(ev, `window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6));`);
  const pLeft = await ev(Y);
  await msg(ev, "t2"); await theirs(ev); const pMia = await ev(Y); await back(ev);
  res.page = { left: pLeft, mia: pMia, landed: await ev(Y) };
  return res;
}, { width: 402, height: 560, scale: 2 });

console.log(JSON.stringify({ release, ...out }));
process.exit(0);
