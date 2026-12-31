// Run by v380-r3.test.js in its own process. v380's check round 3 (checks-v316/v380/findings-r3/R3.txt in the parent folder):
// R3-1: a trip begun on a page that does not come back as itself lands the page that does where IT was, as the swipe's picture shows it
//       (it landed at the other page's scroll): (B) his note opened from Notes: Notes; (C) a conversation opened from Notes, emptied meanwhile:
//       Notes; (A) a conversation over her page, emptied meanwhile: her page;
// R3-O1: a long conversation left for another client's message comes back where it was (it came back at its top, her oldest message);
// R3-2: O-6 the other way round, a Mac window with a 15-point scroll bar: a picture taken with the page's own bar, the page then fitting the
//       window, lands without it: (goals) Goals left in a window shorter than it, the window then made just taller; (about) About at a larger
//       Text Size, another client's message, the Text Size smaller there: the picture's rows where the page lands.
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
const PHONE = { width: 402, height: 560, scale: 2 }, MAC = { width: 402, height: 874, scale: 1, mobile: false, touch: false, scrollbars: true };
const out = {}; let release = null;
const scene = async (k, fn, opts = PHONE) => { let p = null; try { p = await openPage(opts); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };
// Jane (c1) with t1, Mia (c2) with t2; each workout's first exercise takes a message
const seed = (ev, extra = "") => ev(`(async () => { __seed({ view: "client", c: { goals: ${JSON.stringify(GOAL)}, choices: ${JSON.stringify(AG)} } }); const i = __i, m = i.maps;
  const T = (id, cid, title, name) => ({ id, clientId: cid, title, date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
  m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
  m.trainings.set("t2", T("t2", "c2", "Legs", "Back Squat"));
  const t1 = m.trainings.get("t1"); const ps = []; for (let k = 0; k < 30; k++) ps.push({ id: "q" + k, at: new Date(Date.now() - 7200000 + k * 60000).toISOString(), by: "client", text: "Message number " + k + ": is this deep enough? I felt it in my lower back on the last rep, should I go lighter next week?" }); t1.rows[0].posts = ps;
  ${extra}
  i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
const msg = (ev, tid) => ev(`(async () => { const t = __i.maps.trainings.get(${JSON.stringify(tid)}); t.rows[0].posts = [...(t.rows[0].posts || []), { id: "p" + Date.now() + Math.random(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }];
  __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
const back = (ev) => ev(`(async () => { const b = document.getElementById("back"); if (b && !b.hidden) b.click(); await __wait(900); return true; })()`);
const theirs = async (ev) => { await back(ev); await back(ev); };    // Back from another client's conversation: that client's Notes page, then their page (the owner's rule of 30 Dec 2026)
const LIVE = `(() => { const s = [...document.querySelectorAll("main > section")].find((x) => !x.hidden && x.getClientRects().length); return s ? { id: s.id, top: Math.round(s.getBoundingClientRect().top), y: Math.round(scrollY), so: __i.fns.settingsPage().open || "", v: __i.get().view.name + "/" + (__i.get().view.id || "") } : null; })()`;
const PIC = `(() => { const sh = document.querySelector(".swipe-under .nav-shot"); if (!sh) return null; const s = [...sh.children].find((x) => x.tagName === "SECTION" && getComputedStyle(x).display !== "none"); return s ? { id: s.id, top: Math.round(s.getBoundingClientRect().top) } : null; })()`;
const swipe = async (p, ev, sel = PIC) => { const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const pic = await ev(sel); await T("touchEnd"); await sleep(1300); return pic; };
const plans = `for (let k = 0; k < 24; k++) { const d = new Date(); d.setDate(d.getDate() + 1 + k); d.setHours(12, 0, 0, 0); m.trainings.set("f" + k, { id: "f" + k, clientId: "c1", title: "Plan " + k, date: i.fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "y" + k, label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] }); }`;
const notesLog = `{ const c = m.clients.get("c1"), now = Date.now(), log = []; for (let j = 0; j < 30; j++) log.push({ id: "n" + j, at: new Date(now - j * 3600000).toISOString(), text: "Note " + j + "\\nShoulder felt better today, keep the landmine press for two more weeks and then try overhead again with the empty bar." });
  log[0].text = "Long note\\n" + Array.from({ length: 60 }, (_, q) => "Line " + q + " of a long note about her squat, her knees and her sleep.").join("\\n"); c.notes = { log }; }`;
const chats = `for (let k = 0; k < 30; k++) { const d = new Date(); d.setDate(d.getDate() - 1 - k); d.setHours(12, 0, 0, 0); m.trainings.set("w" + k, { id: "w" + k, clientId: "c1", title: "Session " + k, date: i.fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "z" + k, label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: Array.from({ length: 15 }, (_, q) => ({ id: "pz" + k + "_" + q, at: new Date(Date.now() - (k + 2) * 3600000 + q * 60000).toISOString(), by: "client", text: "Question " + k + "." + q + " about the squat depth, the bar path and her lower back on the last rep." })) }] }); }`;
const openNotes = (ev, side) => ev(`(async () => { __i.set({ tab: "notes" }); __i.fns.render(); await __wait(300); document.getElementById("tileNotes").click(); await __wait(400); document.querySelector('#coachSeg button[data-side="${side}"]').click(); await __wait(400);
  window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.5)); await __wait(300); return true; })()`);

// R3-1 (B): Notes (Only you) read down, his long note read down, Mia's message, Back (Mia's page), the swipe back: Notes where it was
await scene("r1Note", async (p, ev) => {
  await seed(ev, notesLog); await openNotes(ev, "own"); const notes = await ev(LIVE);
  await ev(`(async () => { const b = [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Long note/.test(x.textContent)); b.click(); await __wait(700); window.scrollTo(0, 900); await __wait(300); return true; })()`);
  const note = await ev(LIVE); await msg(ev, "t2"); await theirs(ev); const mia = await ev(LIVE);
  const pic = await swipe(p, ev); return { notes, note, mia, pic, landed: await ev(LIVE) };
});
// R3-1 (C): Notes (With Jane) read down, one conversation opened (at its newest), Mia's message, Back, that conversation emptied, the swipe back
await scene("r1Chat", async (p, ev) => {
  await seed(ev, chats); await openNotes(ev, "with"); const notes = await ev(LIVE);
  await ev(`(async () => { const b = [...document.querySelectorAll("#noteList button.co-row")].find((x) => { const r = x.getBoundingClientRect(); return r.top > 80 && r.bottom < innerHeight - 80; }); b.click(); await __wait(900); const n = __i.fns.postNow(); window.__ptid = n && n.t.id; return true; })()`);
  const conv = await ev(LIVE); await msg(ev, "t2"); await theirs(ev); const mia = await ev(LIVE);
  await ev(`(async () => { const t = __i.maps.trainings.get(window.__ptid); for (const r of t.rows || []) { r.posts = []; r.answers = []; } __i.fns.render(); await __wait(400); return true; })()`);
  const pic = await swipe(p, ev); return { notes, conv, mia, pic, landed: await ev(LIVE) };
});
// R3-1 (A): her page read down, her message (over her page, at its newest), Mia's message, Back, Jane's conversation emptied, the swipe back
await scene("r1Page", async (p, ev) => {
  await seed(ev, plans); await ev(`(async () => { window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6)); await __wait(300); return true; })()`);
  const page = await ev(LIVE); await msg(ev, "t1"); const conv = await ev(LIVE); await msg(ev, "t2"); await theirs(ev); const mia = await ev(LIVE);
  await ev(`(async () => { const t1 = __i.maps.trainings.get("t1"); t1.rows[0].posts = []; __i.fns.render(); await __wait(400); return true; })()`);
  const pic = await swipe(p, ev); return { page, conv, mia, pic, landed: await ev(LIVE) };
});
// R3-O1: her long conversation (over her page, at its newest), Mia's message, Back (Mia's page), the swipe back: the conversation where it was
await scene("o1Chat", async (p, ev) => {
  await seed(ev); await msg(ev, "t1"); const conv = await ev(LIVE); await msg(ev, "t2"); await theirs(ev); const mia = await ev(LIVE);
  const pic = await swipe(p, ev); return { conv, mia, pic, landed: await ev(LIVE) };
});
// R3-2 (goals): his card's Goals at 17 px in a window 120 shorter than it (its bar as left), Jane's message, the window just taller, the swipe back
await scene("r2Goals", async (p, ev) => {
  await ev(SB15); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1400, deviceScaleFactor: 1, mobile: false }); await sleep(200); await ev(SIZE("17px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)} } }); const i = __i, t1 = i.maps.trainings.get("t1");
    t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); i.fns.showClientCard(); await __wait(400); document.getElementById("cardGoals").click(); await __wait(700); return true; })()`);
  const ch = await ev(`(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2 - 120, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const b = root.querySelector("#goalsText"), s = root.querySelector("#vGoals"); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect();
    return { top: Math.round(r.top * 100) / 100, end: Math.round(r.bottom * 100) / 100, w: s ? Math.round(s.getBoundingClientRect().width) : null, bars: innerWidth - document.documentElement.clientWidth }; })()`;
  const left = await ev(ROWS("document")); await msg(ev, "t1"); const conv = await ev(`__i.fns.settingsPage().open`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const mid = await swipe(p, ev, ROWS(`document.querySelector(".swipe-under .nav-shot")`));
  return { ch, left, conv, mid, landed: await ev(ROWS("document")), page: await ev(`__i.fns.settingsPage().open`) };
}, MAC);
// R3-2 (about): Coaching > About at 21 px in a 402 x 1700 window (it runs past: its bar as left), Mia's message, Back (Mia's page), 17 px (About
// fits), the swipe back: About's rows in the picture where the page lands
await scene("r2About", async (p, ev) => {
  await ev(SB15); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1700, deviceScaleFactor: 1, mobile: false }); await sleep(200); await ev(SIZE("21px"));
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)}, health: ${JSON.stringify(HEALTH)} } }); const i = __i, m = i.maps;
    m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
    m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
    i.fns.forceSwipe(true); i.set({ syncedOnce: true, tab: "notes" }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); document.getElementById("tileGoals").click(); await __wait(600); window.scrollTo(0, 0); await __wait(200); return true; })()`);
  const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const q = (s) => { const e = root.querySelector(s); if (!e || !e.getClientRects().length) return null; return Math.round(e.getBoundingClientRect().top * 100) / 100; };
    const s = root.querySelector("#vAbout"); return s && s.getClientRects().length ? { title: q("#aboutTitle"), limits: q('#vAbout button[data-f="limits"]'), emergency: q('#vAbout button[data-f="emergency"]'), doctor: q('#vAbout button[data-f="doctor"]'), foot: q("#aboutFoot"), w: Math.round(s.getBoundingClientRect().width), bars: innerWidth - document.documentElement.clientWidth } : null; })()`;
  const left = await ev(ROWS("document")); await msg(ev, "t2"); await theirs(ev); const mia = await ev(LIVE); await ev(SIZE("17px"));
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const mid = await swipe(p, ev, ROWS(`document.querySelector(".swipe-under .nav-shot")`));
  return { left, mia, mid, landed: await ev(ROWS("document")), page: await ev(`__i.fns.settingsPage().open`) };
}, MAC);

console.log(JSON.stringify({ release, ...out }));
process.exit(0);
