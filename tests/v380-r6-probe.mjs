// Run by v380-r6.test.js in its own process. v380's check round 6 (checks-v316/v380/findings-r6/R6.txt in the parent folder): a trip's swipe back
// to About in its band (a Mac window with classic scroll bars) after the window changed since her own client page was pictured: round 5 read
// her page's scroll bar from that picture (`under`), and the picture of About was widened or narrowed the wrong way (15 points, rows 20 off):
// (a) her page pictured without a bar (the window taller than her page), the window then made shorter and taller into About's band: About
//     keeps its bar, her page now has one, About lands with it; the picture had been widened;
// (b) her page pictured with a bar (the window shorter than her page), the window made tall and then shorter into the band: About has no
//     bar, nor has her page now, About lands without; the picture had been narrowed.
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
const MAC = { width: 402, height: 1800, scale: 1, mobile: false, touch: false, scrollbars: true };
const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const s = root.querySelector("#vAbout"); if (!s || !s.getClientRects().length) return null; const q = (x) => { const e = root.querySelector(x); if (!e || !e.getClientRects().length) return null; return Math.round(e.getBoundingClientRect().top * 100) / 100; };
  return { title: q("#aboutTitle"), limits: q('#vAbout button[data-f="limits"]'), emergency: q('#vAbout button[data-f="emergency"]'), doctor: q('#vAbout button[data-f="doctor"]'), foot: q("#aboutFoot"), w: Math.round(s.getBoundingClientRect().width), bars: innerWidth - document.documentElement.clientWidth }; })()`;
const H = `(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`;
const BARS = `(innerWidth - document.documentElement.clientWidth)`;
// posts: her conversation's length (her page's height); openH: the window as About is opened (her page pictured); visit: the window's heights
// after that ("short": About's height less 100), before the band's middle
const scene = (posts, openH, visit) => async (p, ev) => {
  const win = async (h) => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(400); };
  await ev(SB15); await win(1800); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(HEALTH)} } }); const i = __i, m = i.maps;
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    const t1 = m.trainings.get("t1"); const ps = []; for (let k = 0; k < ${posts}; k++) ps.push({ id: "q" + k, at: new Date(Date.now() - 7200000 + k * 60000).toISOString(), by: "client", text: "Message number " + k + ": is this deep enough? I felt it in my lower back on the last rep, should I go lighter next week?" }); t1.rows[0].posts = ps;
    i.fns.forceSwipe(true); i.set({ syncedOnce: true, tab: "notes" }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
  const her = await ev(H);
  await ev(`(async () => { document.getElementById("tileGoals").click(); await __wait(700); return true; })()`);
  const full = await ev(H), narrow = await ev(`(async () => { const st = document.createElement("style"); st.textContent = "html { overflow-y: scroll !important; }"; document.head.append(st); await __wait(300); const h = ${H}; st.remove(); await __wait(300); return h; })()`);
  const band = Math.round((full + narrow) / 2);
  await ev(`(async () => { document.getElementById("back").click(); await __wait(800); return true; })()`);
  await win(openH); const herAtOpen = await ev(BARS);
  await ev(`(async () => { document.getElementById("tileGoals").click(); await __wait(700); return true; })()`);
  for (const h of visit) await win(h === "short" ? full - 100 : h);
  await win(band);
  const left = await ev(ROWS("document"));
  const conv = await ev(`(async () => { const t = __i.maps.trainings.get("t2"); t.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }); __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900);
    for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(900); }   /* that client's Notes, then their page (the owner's rule of 30 Dec 2026) */
    return { so: __i.fns.settingsPage().open, v: __i.get().view.id, bars: ${BARS} }; })()`);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  const landed = await ev(ROWS("document")), page = await ev(`__i.fns.settingsPage().open`);
  const herNow = await ev(`(async () => { document.getElementById("back").click(); await __wait(800); return ${BARS}; })()`);
  return { her, full, narrow, band, herAtOpen, left, conv, mid, landed, page, herNow };
};
const sceneMac = async (k, fn) => { let p = null; try { p = await openPage(MAC); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
// (a) her page about 1,750 tall (12 messages), pictured at 1800 (no bar); the window then About's height less 100 (About's bar), then the band
await sceneMac("tallFirst", scene(12, 1800, ["short"]));
// (b) her page about 590 tall (one message), pictured at 500 (its bar); the window then 1800 (About without a bar), then the band
await sceneMac("shortFirst", scene(1, 500, [1800]));
console.log(JSON.stringify({ release, ...out }));
process.exit(0);
