// Run by v380-r5.test.js in its own process. v380's check round 5 (checks-v316/v380/findings-r5/R5.txt in the parent folder): his workout
// left in the view that is not his default (Coach | Client), another client's message, Show Conversation, Back (her page), then Back or the
// swipe back: the workout comes back in that view (round 4's `pv`) and
// R5-1: the switch's lens is on that side from the first frame (it showed the default side and slid across, 0.35 s, as if tapped);
// R5-2: the swipe shows the workout's picture, taken in that view, and the copy of the bar's switch on that side (no picture: lookBack
//       followed only Settings' view); the copy's side also after the switch was drawn for the other view meanwhile (a fresh switch, as a
//       reload leaves it);
// R5-O1: it lands where it was left, the picture's rows where they land (the first card's name box grew a frame later, 4 points above
//       the screen, and the page settled 4 points off).
// R5-4: a Mac window with a 15-point scroll bar (round 4's band scene): About in its band, another client's message, Back, the swipe back:
//       with its bar and her own page short (no bar), About lands without the bar; without its bar and her page long, with it: the picture
//       as it lands each time (round 4's trip rule kept the picture as taken).
// In headless Chrome (chrome-page.js) as a phone, and as a Mac window for R5-4, each scene on a fresh page.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE = { width: 402, height: 560, scale: 2 };
const out = {}; let release = null;
const scene = async (k, fn) => { let p = null; try { p = await openPage(PHONE); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
const SEED = (def, sw) => `(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith" } }); const i = __i, m = i.maps;
  m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
  m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
  const t1 = m.trainings.get("t1"); for (let k = 0; k < 14; k++) t1.rows.push({ id: "e" + k, label: String(k + 2), name: "Exercise " + k, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] });
  i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.setOpenAs("${def}"); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100);
  i.fns.go({ name: "training", id: "t1" }); await __wait(700); document.querySelector('#viewSeg button[data-view="${sw}"]').click(); await __wait(700);
  window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6)); await __wait(400); return true; })()`;
const TRIP = `(async () => { const t = __i.maps.trainings.get("t2"); t.rows[0].posts = [{ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "Is this deep enough?" }]; __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900);
  for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(900); } return __i.get().view.name + "/" + (__i.get().view.id || "") + "|" + (__i.fns.settingsPage().open || ""); })()`;
const AT = `(() => { const Y = 300, els = [...document.querySelectorAll("main .row, main .block")].filter((e) => { if (!e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.top <= Y && r.bottom > Y && r.height < 400; }), e = els[els.length - 1], sg = document.getElementById("viewSeg");
  return { v: __i.get().view.name + "/" + (__i.get().view.id || ""), client: document.body.classList.contains("client"), on: sg.dataset.on, y: Math.round(scrollY), rowTop: e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null }; })()`;
// every frame for 900 ms after Back: the lens's transform while the workout is on screen
const LENS = `(async () => { const sg = document.getElementById("viewSeg"), seen = []; const t0 = performance.now(); document.getElementById("back").click();
  await new Promise((res) => { const step = () => { if (__i.get().view.name === "training" && !sg.hidden) { const tf = getComputedStyle(sg, "::before").transform; if (!seen.includes(tf)) seen.push(tf); } if (performance.now() - t0 < 900) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  return seen; })()`;
const lensScene = (def, sw) => async (p, ev) => { await ev(SEED(def, sw)); const left = await ev(AT); const mia = await ev(TRIP); const lens = await ev(LENS); await sleep(300); return { left, mia, lens, landed: await ev(AT) }; };
// R5-1: his Client view (his default Coach), and his Coach view (his default Client)
await scene("lensClient", lensScene("coach", "client"));
await scene("lensCoach", lensScene("client", "coach"));
// R5-2 and R5-O1: the swipe back, the picture mid-swipe (its look, its row under the finger's line) and the bar copy's switch, then where it lands;
// fresh: the switch drawn afresh on her page before the swipe (as a reload leaves it: on Coach)
const swipeScene = (def, sw, fresh = false) => async (p, ev) => {
  await ev(SEED(def, sw)); const left = await ev(AT); const mia = await ev(TRIP);
  if (fresh) await ev(`(async () => { const sg = document.getElementById("viewSeg"); sg.removeAttribute("data-for"); sg.dataset.on = "${sw === "client" ? "coach" : "client"}"; return true; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(`(() => { const s = document.querySelector(".swipe-under .nav-shot"), cp = [...document.querySelectorAll("header .bar")][1], sg = cp && cp.querySelector("#viewSeg"); let rowTop = null; if (s) { const Y = 300, els = [...s.querySelectorAll(".row, .block")].filter((e) => { if (!e.getClientRects().length) return false; const r = e.getBoundingClientRect(); return r.top <= Y && r.bottom > Y && r.height < 400; }), e = els[els.length - 1]; rowTop = e ? Math.round(e.getBoundingClientRect().top * 10) / 10 : null; } return { shot: !!s, look: s ? s.dataset.look.split("@")[0] : null, rowTop, copyOn: sg && !sg.hidden ? sg.dataset.on : null }; })()`);
  await T("touchEnd"); await sleep(1300);
  return { left, mia, mid, landed: await ev(AT) };
};
await scene("swipeClient", swipeScene("coach", "client"));
await scene("swipeCoach", swipeScene("client", "coach"));
await scene("swipeFresh", swipeScene("coach", "client", true));
const SB15 = `(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`;
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return document.documentElement.style.fontSize || "16px"; })()`;
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 478);
const HEALTH = { limits: "Left knee: no deep lunges or jumping\nLower back: no rounded lifts from the floor", conditions: "High blood pressure\nAsthma, with hard exercise", medications: "Lisinopril 10 mg, every morning\nAlbuterol inhaler, two puffs fifteen minutes before warming up for a hard session\nSemaglutide, once a week", allergies: "Penicillin", emergency: "Sam Smith (husband) (310) 555-0137", doctor: "Dr. Priya Shah (310) 555-0110" };
const MAC = { width: 402, height: 1800, scale: 1, mobile: false, touch: false, scrollbars: true };
const sceneMac = async (k, fn, opts = MAC) => { let p = null; try { p = await openPage(opts); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const s = root.querySelector("#vAbout"); if (!s || !s.getClientRects().length) return null; const q = (x) => { const e = root.querySelector(x); if (!e || !e.getClientRects().length) return null; return Math.round(e.getBoundingClientRect().top * 100) / 100; };
  return { title: q("#aboutTitle"), limits: q('#vAbout button[data-f="limits"]'), emergency: q('#vAbout button[data-f="emergency"]'), doctor: q('#vAbout button[data-f="doctor"]'), foot: q("#aboutFoot"), w: Math.round(s.getBoundingClientRect().width), bars: innerWidth - document.documentElement.clientWidth }; })()`;
const H = `(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`;
const band = (posts, trip = false, noBar = false, short = false) => async (p, ev) => {
  const win = async (h) => { await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: h, deviceScaleFactor: 1, mobile: false }); await sleep(400); };
  await ev(SB15); await win(1800); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(HEALTH)} } }); const i = __i, m = i.maps;
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    for (let k = 0; k < (${short} ? 0 : 30); k++) { const d = new Date(); d.setDate(d.getDate() - 1 - k); d.setHours(12, 0, 0, 0); m.trainings.set("h" + k, { id: "h" + k, clientId: "c1", title: "Done " + k, date: i.fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: d.toISOString(), skippedAt: null, rows: [{ id: "hy" + k, label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [100, 100, 100], repsDone: [8, 8, 8], setsDone: 3, done: true, note: "", alts: [], posts: [] }] }); }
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

// R5-4 (b): About in its band with its bar, another client's message, Back (her page), the swipe back, her client page short (no bar): About
// lands without its bar (as her page is laid out first), the picture as it lands (it kept the bar: 15 points narrower, rows 20 off)
await sceneMac("tripShort", band(1, true, false, true));
// R5-4 (c): About in its band WITHOUT its bar, the same trip, her client page long (its bar): About lands with the bar, the picture narrowed
await sceneMac("tripNoBar", band(30, true, true));
console.log(JSON.stringify({ release, ...out }));
process.exit(0);
