// Run by v380-r7.test.js in its own process. v380's check round 7 (checks-v316/v380/findings-r7/R7.txt in the parent folder): round 6's `under`
// read her page's scroll bar as "there" whenever her page's picture ended past the window by any fraction, while the engines (both measured)
// show a page's bar only from half a point past: in the one window height that is her page's end rounded down (its fraction under a half),
// with nothing changed at all, a trip's swipe back to About in its band showed About narrowed by the bar while it landed without one
// (15 points, rows 20 off). The scene looks for her conversation and About's words that put her page's end (a fraction under a half) inside
// About's band, then keeps the window at that end rounded down throughout ("half"), and one point shorter, her page then with its bar ("bar").
// And the same half point in About's own fit (R7-2, round 3's fitsNow): About ending under half a point past the window, her own conversation
// over it, the swipe back ("about").
// In headless Chrome (chrome-page.js) as a Mac window with a styled 15-point scroll bar, each scene on a fresh page.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = {}; let release = null;
const SB15 = `(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`;
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return document.documentElement.style.fontSize || "16px"; })()`;
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 478);
const HEALTH = { limits: "Left knee: no deep lunges or jumping\nLower back: no rounded lifts from the floor", conditions: "High blood pressure\nAsthma, with hard exercise", medications: "Lisinopril 10 mg, every morning\nAlbuterol inhaler, two puffs fifteen minutes before warming up for a hard session\nSemaglutide, once a week", allergies: "Penicillin", emergency: "Sam Smith (husband) (310) 555-0137", doctor: "Dr. Priya Shah (310) 555-0110" };
const ALLERGIES = ["Penicillin\nLatex", "Penicillin", "Penicillin\nLatex\nPeanuts", "Penicillin\nLatex\nPeanuts\nShellfish"];
const CONVS = []; for (const n of [11, 10, 12, 9, 13]) for (const last of ["Ok", null]) CONVS.push({ n, last });
const MAC = { width: 402, height: 1800, scale: 1, mobile: false, touch: false, scrollbars: true };
const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const s = root.querySelector("#vAbout"); if (!s || !s.getClientRects().length) return null; const q = (x) => { const e = root.querySelector(x); if (!e || !e.getClientRects().length) return null; return Math.round(e.getBoundingClientRect().top * 100) / 100; };
  return { title: q("#aboutTitle"), limits: q('#vAbout button[data-f="limits"]'), emergency: q('#vAbout button[data-f="emergency"]'), doctor: q('#vAbout button[data-f="doctor"]'), foot: q("#aboutFoot"), w: Math.round(s.getBoundingClientRect().width), bars: innerWidth - document.documentElement.clientWidth }; })()`;
const H = `(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`;
const BARS = `(innerWidth - document.documentElement.clientWidth)`;
// her page's end as the browser lays it out at the full width (no bar): main's foot, its margin and the body's room, unrounded
const END = `(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY; })()`;
const POSTS = (n, last) => `(() => { const t1 = __i.maps.trainings.get("t1"); const ps = []; for (let k = 0; k < ${n}; k++) ps.push({ id: "q" + k, at: new Date(Date.now() - 7200000 + k * 60000).toISOString(), by: "client", text: k === ${n} - 1 && ${JSON.stringify(last)} != null ? ${JSON.stringify(last)} : "Message number " + k + ": is this deep enough? I felt it in my lower back on the last rep, should I go lighter next week?" }); t1.rows[0].posts = ps; __i.set({ tab: "notes" }); __i.fns.render(); return true; })()`;
const scene = (dh) => async (p, ev) => {
  const win = async (h) => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(400); };
  await ev(SB15); await win(1800); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(HEALTH)} } }); const i = __i, m = i.maps;
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    i.fns.forceSwipe(true); i.set({ syncedOnce: true, tab: "notes" }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
  // her page's end for each conversation (the window tall: no bar)
  await win(2600); const ends = [];
  for (const c of CONVS) { await ev(POSTS(c.n, c.last)); await sleep(150); ends.push({ ...c, end: await ev(END) }); }
  // About's band for each allergies (the window 1800: About fits; a bar forced: its height at the bar's width); the first that holds an end
  await win(1800); let pick = null;
  for (const a of ALLERGIES) {
    await ev(`(async () => { __i.maps.clients.get("c1").health.allergies = ${JSON.stringify(a)}; __i.fns.render(); await __wait(200); document.getElementById("tileGoals").click(); await __wait(600); return true; })()`);
    const full = await ev(H), narrow = await ev(`(async () => { const st = document.createElement("style"); st.textContent = "html { overflow-y: scroll !important; }"; document.head.append(st); await __wait(300); const h = ${H}; st.remove(); await __wait(300); return h; })()`);
    await ev(`(async () => { document.getElementById("back").click(); await __wait(700); return true; })()`);
    const e = ends.find((x) => x.end % 1 > 0.02 && x.end % 1 < 0.48 && Math.floor(x.end) - 1 > full && Math.floor(x.end) + 1 < narrow);
    if (e) { pick = { ...e, allergies: a, full, narrow }; break; }
  }
  if (!pick) return { error: "no conversation put her page's end inside About's band", ends };
  await ev(POSTS(pick.n, pick.last));
  const h0 = Math.floor(pick.end) + dh; await win(h0);
  const herAt = await ev(BARS);
  await ev(`(async () => { document.getElementById("tileGoals").click(); await __wait(700); return true; })()`);
  const left = await ev(ROWS("document"));
  const conv = await ev(`(async () => { const t = __i.maps.trainings.get("t2"); t.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }); __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900);
    for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(900); } return { so: __i.fns.settingsPage().open, v: __i.get().view.id, bars: ${BARS} }; })()`);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  const landed = await ev(ROWS("document")), page = await ev(`__i.fns.settingsPage().open`);
  const herNow = await ev(`(async () => { document.getElementById("back").click(); await __wait(800); return ${BARS}; })()`);
  return { pick, h: h0, herAt, left, conv, mid, landed, page, herNow };
};
// R7-2: About's own end a fraction under a half past the window (rounded down), her page short, nothing changed: her OWN conversation over
// About (Jane's message, Show Conversation), the swipe back; round 3's fitsNow() said About runs past (unrounded) and narrowed its picture
const sceneAbout = async (p, ev) => {
  const win = async (h) => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(400); };
  await ev(SB15); await win(1800); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(HEALTH)} } });
    __i.fns.forceSwipe(true); __i.set({ syncedOnce: true, tab: "notes" }); __i.fns.render(); await __wait(250); __i.fns.bnNews(); await __wait(100); return true; })()`);
  await ev(POSTS(1, null)); await sleep(200);
  let pick = null;
  for (const a of ["Penicillin\nLatex\nPeanuts", "Penicillin", "Penicillin\nLatex", "Penicillin\nLatex\nPeanuts\nShellfish", "Penicillin, and latex gloves at the gym"]) {
    await ev(`(async () => { __i.maps.clients.get("c1").health.allergies = ${JSON.stringify(a)}; __i.fns.render(); await __wait(200); document.getElementById("tileGoals").click(); await __wait(600); return true; })()`);
    const end = await ev(END), narrow = await ev(`(async () => { const st = document.createElement("style"); st.textContent = "html { overflow-y: scroll !important; }"; document.head.append(st); await __wait(300); const h = ${H}; st.remove(); await __wait(300); return h; })()`);
    await ev(`(async () => { document.getElementById("back").click(); await __wait(700); return true; })()`);
    if (end % 1 > 0.02 && end % 1 < 0.48 && Math.floor(end) + 1 < narrow) { pick = { allergies: a, end, narrow }; break; }
  }
  if (!pick) return { error: "no About ending a fraction under a half" };
  const h0 = Math.floor(pick.end); await win(h0);
  const herAt = await ev(BARS);
  await ev(`(async () => { document.getElementById("tileGoals").click(); await __wait(700); return true; })()`);
  const left = await ev(ROWS("document"));
  const conv = await ev(`(async () => { const t = __i.maps.trainings.get("t1"); t.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }); __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900);
    return { so: __i.fns.settingsPage().open, v: __i.get().view.name, bars: ${BARS} }; })()`);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  const landed = await ev(ROWS("document")), page = await ev(`__i.fns.settingsPage().open`);
  return { pick, h: h0, herAt, left, conv, mid, landed, page };
};
const sceneMac = async (k, fn) => { let p = null; try { p = await openPage(MAC); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
// the window at her page's end rounded down: she has no bar (under half a point past), nor has About in its band
await sceneMac("half", scene(0));
// one point shorter: her page has its bar, and About keeps it
await sceneMac("bar", scene(-1));
// About itself ending a fraction under a half past the window: it fits and has no bar
await sceneMac("about", sceneAbout);
console.log(JSON.stringify({ release, ...out }));
process.exit(0);
