// Run by older-v380.test.js in its own process. v380 (his "look if those are still issues and if so fix it", 14 Dec 2026: the re-check of four older swipe-back quirks found in v371's check rounds,
// checks-v316/v380/recheck/RC.txt in the parent folder):
// O-2: a Coaching page (About, Notes) read scrolled down and brought back through another client's message banner (Show Conversation, back to that
//      client's page, the swipe back) landed at its top while the swipe's picture showed it where it was (About 724 points at a phone's size);
// O-4: a failed save's banner that came up between leaving a page and the swipe back to it: the picture had no banner, the page landed 75 lower;
// O-5: a Mac showing classic scroll bars: the note's (and his card's Goals') box measured with its own bar inside at its "auto" height came out
//      taller than its words (74 points for a 40-line note in a 1280-wide window, 24 for Goals at 402 wide), blank under them;
// O-6: About taken where it fitted the window (no scroll bar of the page's own), a larger Text Size, the trip back: the page lands with its bar,
//      its words wrapping narrower, while the picture kept the width it was taken at (Emergency 100 points lower than under the finger).
// In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), each scene on a fresh page. The Mac scenes style their
// scroll bars (15 points, as inperson-bar-sb-probe.mjs), so they take their room whatever this Mac's own setting or mouse.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SB15 = `(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`;   // a classic bar whatever this Mac's own setting (Show scroll bars: Automatically draws overlays, which take no room, on a Mac with no mouse): a styled one always takes its width
const BARW = `(() => { const d = document.createElement("div"); d.style.cssText = "position:absolute;top:0;left:0;width:100px;height:100px;overflow:scroll;visibility:hidden"; document.body.appendChild(d); const w = d.offsetWidth - d.clientWidth; d.remove(); return w; })()`;   // this window's scroll bar width (0 where bars take no room)
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return document.documentElement.style.fontSize || "16px"; })()`;
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const H = { limits: "Left knee: no deep lunges or jumping\nLower back: no rounded lifts from the floor", conditions: "High blood pressure\nAsthma, with hard exercise", medications: "Lisinopril 10 mg, every morning\nAlbuterol inhaler, two puffs fifteen minutes before warming up for a hard session\nSemaglutide, once a week", allergies: "Penicillin", emergency: "Sam Smith (husband) (310) 555-0137", doctor: "Dr. Priya Shah (310) 555-0110" };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 478);
const REAL = ["Week 3: squat 3x5 at 185, felt strong; keep the chest up out of the hole.", "Left knee caves on the last rep of each set, cue knees out and slow the descent.", "Deadlift moved well, no rounding.", "Bench: elbows flare at the bottom, tuck them in a little and pause on the chest for one count.", "Ate breakfast this time, energy was much better than last week.", "Mobility homework: hip flexor stretch, 2 x 30 sec each side, every evening before bed.", "Pull-ups: 3 sets of 4 with the green band, try the blue band next session.", "Shoulder felt pinchy on overhead press, switched to landmine press and it was fine.", "Sleep 6 hours, stress at work is high.", "Next block: add a fourth day, Thursday, short conditioning: bike intervals 10 x 30/30.", "Goal check: down 3 lb since October, waist down an inch.", "Remember to bring lifting shoes on Monday.", "Walking 7,500 steps a day on average, aim for 8,000.", "Core: dead bugs and side planks, she likes these, keep them in the warm-up.", "Romanian deadlift 3x8 at 95, hamstrings sore for two days, keep the weight for one more week.", "Asked about creatine, told her to ask her doctor first.", "Ankle mobility is the limiter in the squat, heel wedge helps for now.", "Good session overall, very focused today."];
const out = {}; let release = null;
const scene = async (k, fn, opts = {}) => { let p = null; try { p = await openPage({ width: 402, height: 874, scale: 2, ...opts }); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
const swiper = (p) => { const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y, id: 9 }] });
  return { T, start: async (y = 300) => { await T("touchStart", 6, y); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, y); } await sleep(80); }, end: async () => { await T("touchEnd"); await sleep(1300); } }; };

// O-2 and O-6: his Coaching > About (or Notes) of a client (c1) read at `at`, a message from another client (c2): the banner opened, Show Conversation,
// two swipes back, to c2's Notes and c2's page, the Text Size `to` chosen there, the swipe back to c1's page: its rows in the picture under the finger and as it lands.
const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const q = (s) => { const e = root.querySelector(s); return e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top * 100) / 100 : null; };
  const last = (() => { const l = [...root.querySelectorAll("#vCoachNotes li")].filter((e) => e.getClientRects().length); return l.length ? Math.round(l[l.length - 1].getBoundingClientRect().top * 100) / 100 : null; })();
  return { page: __i.fns.settingsPage().open || "", view: __i.get().view.name + "/" + (__i.get().view.id || ""), week: q('#vAbout button[data-f="week"]'), goals: q('#vAbout button[data-f="goals"]'), limits: q('#vAbout button[data-f="limits"]'), emergency: q('#vAbout button[data-f="emergency"]'), doctor: q('#vAbout button[data-f="doctor"]'), last,
    y: Math.round(scrollY), bars: innerWidth - document.documentElement.clientWidth }; })()`;
const trip = ({ page = "about", at = "end", to = null, notes = 0, mac = false } = {}) => async (p, ev) => {
  if (mac) await ev(SB15);
  const barw = await ev(BARW);
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(H)} } }); const i = __i, m = i.maps;
    for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); }
    if (${notes}) { const log = []; for (let k = 0; k < ${notes}; k++) log.push({ id: "n" + k, at: new Date(Date.now() - (k + 1) * 3600e3).toISOString(), text: "Note " + k + ": cue the hips back on the hinge, keep the ribs down, slow the lowering to three seconds." }); m.clients.get("c1").notes = { log }; }
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    i.fns.forceSwipe(true); i.set({ syncedOnce: true, tab: "notes" }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100);
    if (${JSON.stringify(page)} === "cnotes") { document.getElementById("tileNotes").click(); await __wait(400); document.querySelector('#coachSeg button[data-side="own"]').click(); } else document.getElementById("tileGoals").click();
    await __wait(600); const room = document.documentElement.scrollHeight - innerHeight; window.scrollTo(0, ${JSON.stringify(at)} === "end" ? room : 0); await __wait(300); return true; })()`);
  const left = await ev(ROWS("document"));
  await ev(`(async () => { const t2 = __i.maps.trainings.get("t2"); t2.rows[0].posts.push({ id: "p1", at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "Is this deep enough?" }); __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
  const conv = await ev(`({ page: __i.fns.settingsPage().open || "", view: __i.get().view.name + "/" + (__i.get().view.id || "") })`);
  const s = swiper(p); for (let k = 0; k < 2; k++) { await s.start(); await s.end(); }
  const other = await ev(`({ page: __i.fns.settingsPage().open || "", view: __i.get().view.name + "/" + (__i.get().view.id || "") })`);
  const root = to ? await ev(SIZE(to)) : null;
  await s.start(); const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await s.end();
  return { barw, left, conv, other, root, mid, landed: await ev(ROWS("document")) };
};
await scene("o2About", trip({ page: "about", at: "end" }));                       // a phone's size, the standard Text Size: About 1,598 tall, read at its end (724)
await scene("o2Notes", trip({ page: "cnotes", at: "end", notes: 20 }));           // Coaching > Notes, Only you, 20 notes, read at its end (969)
await scene("o6About", trip({ page: "about", at: "top", to: "21px", mac: true }), { width: 402, height: 1650, scale: 1, mobile: false, touch: false, scrollbars: true });   // a Mac window About fits at 17 px; 21 px on the other client's page

// O-4: a long note on a workout read in its middle, its workout opened from the bar's pill, a save refused there (the banner comes), the swipe back
const NOTE = (sel) => `(() => { const root = ${sel}; if (!root) return null; const d = root.querySelector("#noteDelRow"), b = root.querySelector("#saveBanner:not([hidden])") || root.querySelector(".shot-ban"); const r = (e) => e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top * 100) / 100 : null;
  return { page: __i.fns.settingsPage().open || "", view: __i.get().view.name, del: r(d), banner: r(b), y: Math.round(scrollY) }; })()`;
await scene("o4Note", async (p, ev) => {
  const LONG = Array.from({ length: 26 }, (_, k) => "Row " + (k + 1) + " of the plan: keep the bar close to the shins and brace hard before each pull from the floor.").join("\n");
  await ev(`(async () => { const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Neutral-Grip Pull-Up" }], t: { title: "Back & Bicep" } });
    const c = __i.maps.clients.get("c1"), t = __i.maps.trainings.get("t1"); c.notes = { log: [{ id: "noteA", at, text: ${JSON.stringify(LONG)}, workout: { id: "t1", title: t.title, date: t.date } }] };
    __i.fns.forceSwipe(true); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
    document.querySelector("#noteList button.co-row").click(); await __wait(600); window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) / 2)); await __wait(300); return true; })()`);
  const note = await ev(NOTE("document"));
  await ev(`(async () => { document.getElementById("barThread").click(); await __wait(700); __i.set({ failed: true, failReason: "the server said no" }); __i.fns.setStatus(); await __wait(250); return true; })()`);
  const workout = await ev(`({ view: __i.get().view.name, banner: !document.getElementById("saveBanner").hidden })`);
  const s = swiper(p); await s.start(520); const mid = await ev(NOTE(`document.querySelector(".swipe-under .nav-shot")`)); await s.end();
  return { note, workout, mid, landed: await ev(NOTE("document")) };
});

// O-5: a Mac window showing classic scroll bars: the page's own box against the height its words need (a hidden copy of the box at its width, no bar)
const BOX = (id) => `(() => { const ta = document.getElementById("${id}"); if (!ta || !ta.getClientRects().length) return { page: __i.fns.settingsPage().open || "", none: true };
  const m = ta.cloneNode(); m.value = ta.value; m.style.position = "absolute"; m.style.visibility = "hidden"; m.style.left = "0"; m.style.top = "0"; m.style.height = "0"; m.style.minHeight = "0"; m.style.overflow = "hidden"; m.style.width = ta.offsetWidth + "px"; ta.parentNode.appendChild(m); const need = m.scrollHeight; m.remove();
  return { page: __i.fns.settingsPage().open || "", h: ta.clientHeight, full: ta.scrollHeight, need, len: ta.value.length }; })()`;
await scene("o5Wide", async (p, ev) => {   // a 1280 x 800 window (the page's column at its 680 cap), a 40-line note
  await ev(SB15); const barw = await ev(BARW);
  await ev(`(async () => { const at = new Date(Date.now() - 60000).toISOString(); __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Neutral-Grip Pull-Up" }], t: { title: "Back & Bicep" } });
    const c = __i.maps.clients.get("c1"), t = __i.maps.trainings.get("t1"); c.notes = { log: [{ id: "noteA", at, text: ${JSON.stringify(Array.from({ length: 40 }, (_, k) => REAL[k % REAL.length]).join("\n"))}, workout: { id: "t1", title: t.title, date: t.date } }] };
    __i.set({ tab: "notes" }); __i.fns.render(); await __wait(250); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
    document.querySelector("#noteList button.co-row").click(); await __wait(900); return true; })()`);
  return { barw, box: await ev(BOX("cNotes")) };
}, { width: 1280, height: 800, scale: 1, mobile: false, touch: false, scrollbars: true });
await scene("o5Goals", async (p, ev) => {   // a 402-point Mac window, his card's Goals with a 478-character goal (its page fits the window)
  await ev(SB15); const barw = await ev(BARW);
  await ev(`(async () => { __seed({ view: "client", c: { goalWeek: 3, goals: ${JSON.stringify(GOAL)} } }); await __wait(200); __i.fns.showClientCard(); await __wait(400); document.getElementById("cardGoals").click(); await __wait(900); return true; })()`);
  return { barw, box: await ev(BOX("goalsText")) };
}, { width: 402, height: 874, scale: 2, mobile: false, touch: false, scrollbars: true });

console.log(JSON.stringify({ release, ...out }));
process.exit(0);
