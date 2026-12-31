// Run by v380-r4.test.js in its own process. v380's check round 4 (checks-v316/v380/findings-r4/R4.txt in the parent folder):
// R4-1: a Mac window with a 15-point scroll bar, About as tall as the window at the full width but taller at the bar's width, its bar kept
//       (the window made shorter and taller again); nothing changes before the swipe back from its conversation (a long one, with its bar):
//       the picture's rows where About lands (round 3's mirror branch widened the picture, the page landing with its bar: 15 points narrower,
//       its rows 20 points lower). (guard) the same with a short conversation (no bar of its own): About lands without its bar, the picture
//       widened with it (round 3's R3-2 kept).
// (trip) About in the same band, another client's message, Back (that client's page, with no bar), the swipe back: Jane's page, with its bar,
//       is drawn on the way, so About lands with its bar: the picture as it lands.
// R4-O1 (older): About in the same band with no bar (the window made shorter from a taller one), its long conversation (with its bar),
//       nothing changed: About lands with the conversation's bar, the picture narrowed with it (it kept the full width: 15 points wider).
// R4-O2 (a): his workout switched to the Client view (his default Coach), read down, another client's message, Back, Back: the workout
//       comes back in the Client view where it was (it came back in the Coach view, at the Client view's scroll).
// In headless Chrome (chrome-page.js), each scene on a fresh page.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SB15 = `(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`;
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return document.documentElement.style.fontSize || "16px"; })()`;
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 478);
const HEALTH = { limits: "Left knee: no deep lunges or jumping\nLower back: no rounded lifts from the floor", conditions: "High blood pressure\nAsthma, with hard exercise", medications: "Lisinopril 10 mg, every morning\nAlbuterol inhaler, two puffs fifteen minutes before warming up for a hard session\nSemaglutide, once a week", allergies: "Penicillin", emergency: "Sam Smith (husband) (310) 555-0137", doctor: "Dr. Priya Shah (310) 555-0110" };
const MAC = { width: 402, height: 1800, scale: 1, mobile: false, touch: false, scrollbars: true };
const out = {}; let release = null;
const scene = async (k, fn, opts = MAC) => { let p = null; try { p = await openPage(opts); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const s = root.querySelector("#vAbout"); if (!s || !s.getClientRects().length) return null; const q = (x) => { const e = root.querySelector(x); if (!e || !e.getClientRects().length) return null; return Math.round(e.getBoundingClientRect().top * 100) / 100; };
  return { title: q("#aboutTitle"), limits: q('#vAbout button[data-f="limits"]'), emergency: q('#vAbout button[data-f="emergency"]'), doctor: q('#vAbout button[data-f="doctor"]'), foot: q("#aboutFoot"), w: Math.round(s.getBoundingClientRect().width), bars: innerWidth - document.documentElement.clientWidth }; })()`;
const H = `(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`;
const band = (posts, trip = false, noBar = false) => async (p, ev) => {
  const win = async (h) => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(400); };
  await ev(SB15); await win(1800); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(HEALTH)} } }); const i = __i, m = i.maps;
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    for (let k = 0; k < 30; k++) { const d = new Date(); d.setDate(d.getDate() - 1 - k); d.setHours(12, 0, 0, 0); m.trainings.set("h" + k, { id: "h" + k, clientId: "c1", title: "Done " + k, date: i.fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: d.toISOString(), skippedAt: null, rows: [{ id: "hy" + k, label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [100, 100, 100], repsDone: [8, 8, 8], setsDone: 3, done: true, note: "", alts: [], posts: [] }] }); }
    const t1 = m.trainings.get("t1"); const ps = []; for (let k = 0; k < ${posts}; k++) ps.push({ id: "q" + k, at: new Date(Date.now() - 7200000 + k * 60000).toISOString(), by: "client", text: "Message number " + k + ": is this deep enough? I felt it in my lower back on the last rep, should I go lighter next week?" }); t1.rows[0].posts = ps;
    i.fns.forceSwipe(true); i.set({ syncedOnce: true, tab: "notes" }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); document.getElementById("tileGoals").click(); await __wait(700); return true; })()`);
  const full = await ev(H), narrow = await ev(`(async () => { const st = document.createElement("style"); st.textContent = "html { overflow-y: scroll !important; }"; document.head.append(st); await __wait(300); const h = ${H}; st.remove(); await __wait(300); return h; })()`);
  const vh = Math.round((full + narrow) / 2); if (!noBar) await win(full - 100); await win(vh);
  const left = await ev(ROWS("document"));
  const conv = await ev(`(async () => { const t = __i.maps.trainings.get("${trip ? "t2" : "t1"}"); t.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }); __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900);
    if (${trip}) for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(900); }   /* that client's Notes page, then their page */ return { so: __i.fns.settingsPage().open, v: __i.get().view.id, bars: innerWidth - document.documentElement.clientWidth }; })()`);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  return { full, narrow, vh, left, conv, mid, landed: await ev(ROWS("document")), page: await ev(`__i.fns.settingsPage().open`) };
};
// R4-1: About kept its bar in the band, its long conversation (with its bar), nothing changed, the swipe back
await scene("r1Band", band(30));
// guard: the same with a short conversation (no bar): About lands without its bar, as round 3's R3-2 widens the picture
await scene("r1Short", band(1));
// R4-1 (a trip): the same About, another client's message, Back (her page, with no bar), the swipe back: Back draws Jane's page on the way
// (with its bar), and About lands with its bar
await scene("r1Trip", band(30, true));
// R4-O1 (older): About in the same band WITHOUT its bar (the window made shorter from a taller one: it fits at the full width), its long
// conversation (with its bar), nothing changed: About is drawn from the conversation's bar and keeps it, so the picture narrows with it
await scene("o1NoBar", band(30, false, true));

// R4-O2 (a): his workout switched to the Client view (his default Coach), read down, another client's message, Back (her page), Back: the
// workout comes back in the Client view where it was (it came back in the Coach view at the Client view's scroll). A phone, in his app.
const PHONE = { width: 402, height: 560, scale: 2 };
await scene("o2Look", async (p, ev) => {
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith" } }); const i = __i, m = i.maps;
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    const t1 = m.trainings.get("t1"); for (let k = 0; k < 14; k++) t1.rows.push({ id: "e" + k, label: String(k + 2), name: "Exercise " + k, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] });
    i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100);
    i.fns.go({ name: "training", id: "t1" }); await __wait(700); document.querySelector('#viewSeg button[data-view="client"]').click(); await __wait(600);
    window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6)); await __wait(300); return true; })()`);
  const AT = `(() => { const Y = 300, els = [...document.querySelectorAll("main li, main .block, main .row, main h2, main .card")].filter((e) => { if (!e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.top <= Y && r.bottom > Y && r.height < 400 && (e.textContent || "").trim(); }), e = els[els.length - 1];
    return { v: __i.get().view.name + "/" + (__i.get().view.id || ""), client: document.body.classList.contains("client"), y: Math.round(scrollY), max: Math.round(document.documentElement.scrollHeight - innerHeight), row: e ? (e.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 40) : null, rowTop: e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null }; })()`;
  const left = await ev(AT);
  const mia = await ev(`(async () => { const t = __i.maps.trainings.get("t2"); t.rows[0].posts = [{ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "Is this deep enough?" }]; __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900);
    for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(900); } return __i.get().view.name + "/" + (__i.get().view.id || "") + "|" + (__i.fns.settingsPage().open || ""); })()`);
  await ev(`(async () => { document.getElementById("back").click(); await __wait(1200); return true; })()`);
  return { left, mia, landed: await ev(AT) };
}, PHONE);

console.log(JSON.stringify({ release, ...out }));
process.exit(0);
