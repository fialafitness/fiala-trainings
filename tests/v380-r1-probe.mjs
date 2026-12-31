// Run by v380-r1.test.js in its own process. v380's check round 1 (checks-v316/v380/findings-r1/R1.txt in the parent folder):
// R1-1: the page under a conversation was kept in one place for the whole app (postOver): a second client's message over one of her own pages,
//       during a trip from the first client's conversation, replaced it: through the crumb Jane's conversation said "History", the swipe showed
//       Mia's History and it landed on Jane's History; through Back, Jane's conversation and her card were skipped while the swipe showed the
//       conversation; the same through the conversation's workout;
// R1-2: the page left for another client's page was kept in one place too (bnOver): two other clients' messages in a row, Back skipped the first;
// R1-3: a picture narrowed for one swipe (data-w0) stayed narrowed for the next when fitShotBoxes returned early;
// R1-4: his card's Goals, reached again by a swipe since v380, landed 29.6 points lower than its picture at 24 px on a Mac with classic bars;
// R1-5: the page under a conversation came back at its top through a trip when the conversation emptied or another page was opened on the way.
// In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people), each scene on a fresh page; the Mac scenes style their
// scroll bars (15 points), so they take their room whatever this Mac's own setting.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SB15 = `(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`;
const SIZE = (px) => `(async () => { document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(600); return document.documentElement.style.fontSize || "16px"; })()`;
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 478);
const PHONE = { width: 402, height: 560, scale: 2 }, MAC = { width: 402, height: 874, scale: 1, mobile: false, touch: false, scrollbars: true };
const out = {}; let release = null;
const scene = async (k, fn, opts = PHONE) => { let p = null; try { p = await openPage(opts); await p.evalJs(PAGE_HELPERS); release = p.release; out[k] = await fn(p, (x) => p.evalJs(x)); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } finally { if (p) p.close(); } };

// three clients (c1 Jane, c2 Mia, c3 Zoe), a workout each whose first exercise takes a message; `many`: 24 finished workouts of Jane's (pages that scroll)
const seed = (ev, many = false) => ev(`(async () => { __seed({ view: "client", c: { goals: ${JSON.stringify(GOAL)}, choices: ${JSON.stringify(AG)}, health: { limits: "Left shoulder: no overhead pressing." } } }); const i = __i, m = i.maps;
  const T = (id, cid, title, name) => ({ id, clientId: cid, title, date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
  m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
  m.clients.set("c3", { id: "c3", name: "Zoe Park", email: "zoe@example.com", phone: "+1 555 0102", unit: "lb", notes: { log: [] } });
  m.trainings.set("t2", T("t2", "c2", "Legs", "Back Squat")); m.trainings.set("t3", T("t3", "c3", "Pull", "Pull-Up"));
  if (${many}) for (let k = 0; k < 24; k++) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 1); d.setMinutes(-k);   /* (v382: all on the Sunday before this week, so History opens their month on any day: dated back from today, Wednesday to Sunday put one in This week, which opened alone, every month closed, and the page had no scroll) */ m.trainings.set("h" + k, { id: "h" + k, clientId: "c1", title: "Session " + k, date: i.fns.localIso(d), createdAt: d.toISOString(), completedAt: d.toISOString(), completedBy: "client", skippedAt: null, rows: [{ id: "x" + k, label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: ["100", "100", "100"], repsDone: ["8", "8", "8"], setsDone: 3, done: true, note: "", alts: [], posts: [] }] }); }
  const t1 = m.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
  i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
const msg = (ev, cid) => ev(`(async () => { const t = __i.maps.trainings.get(${JSON.stringify({ c1: "t1", c2: "t2", c3: "t3" })}[${JSON.stringify(cid)}]);
  t.rows[0].posts = [...(t.rows[0].posts || []), { id: "p" + Date.now() + Math.random(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" }];
  __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
const run = (ev, js) => ev(`(async () => { ${js} await __wait(600); return true; })()`);
const back = (ev) => ev(`(async () => { const b = document.getElementById("back"); if (b && !b.hidden) b.click(); await __wait(900); return true; })()`);
const theirs = async (ev) => { await back(ev); await back(ev); };    // Back from another client's conversation: that client's Notes page, then their page (the owner's rule of 30 Dec 2026)
const crumb = (ev) => ev(`(async () => { const b = document.getElementById("bnCrumb"); if (!b || b.hidden) return false; b.click(); await __wait(900); return true; })()`);
const W = `({ so: __i.fns.settingsPage().open || "", v: __i.get().view.name + "/" + (__i.get().view.id || ""), y: Math.round(scrollY), label: ((document.getElementById("backLabel") || {}).textContent || "") })`;
const at = async (ev) => { const w = await ev(W); return (w.so ? w.so + " " : "") + w.v; };
// the swipe back from the left edge: the picture under the finger (its first title, its sections), then where it lands
const swipe = async (p, ev) => { const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 400); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 400); } await sleep(80);
  const picture = await ev(`(() => { const s = document.querySelector(".swipe-under .nav-shot"); if (!s) return null; const secs = [...s.children].filter((c) => c.tagName === "SECTION"); return { h1: ((s.querySelector("section h1") || {}).textContent || "").trim().slice(0, 30), secs: secs.map((c) => c.id).join(",") }; })()`);
  await T("touchEnd"); await sleep(1300); return { picture, landed: await at(ev) };
};

// R1-1 (a): Jane's card, her message (over the card); Mia's message, Back to Mia's page, her History, Mia's message (over her History); the crumb
await scene("r1Crumb", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showClientCard();`); await msg(ev, "c1"); await msg(ev, "c2"); await theirs(ev);
  await run(ev, `__i.fns.showHistory();`); await msg(ev, "c2"); const before = await at(ev);
  const tapped = await crumb(ev); const conv = await ev(W);
  return { before, tapped, conv: { at: (conv.so ? conv.so + " " : "") + conv.v, label: conv.label }, ...(await swipe(p, ev)) };
});
// R1-1 (b): the same, then Back, Back, the swipe (from Mia's page), Back, Back
await scene("r1Back", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showClientCard();`); await msg(ev, "c1"); await msg(ev, "c2"); await theirs(ev);
  await run(ev, `__i.fns.showHistory();`); await msg(ev, "c2");
  const steps = []; for (let k = 0; k < 2; k++) { await back(ev); steps.push(await at(ev)); }
  const sw = await swipe(p, ev); const label = (await ev(W)).label;
  for (let k = 0; k < 2; k++) { await back(ev); steps.push(await at(ev)); }
  return { steps, swipe: sw, label };
});
// R1-1 (c): Jane's card, her message (over the card), the exercise's name in the bar (her workout), its injuries note (Health & Safety over the
// workout), her next message (over Health & Safety); Back, Back, the swipe (from her workout), Back, Back
await scene("r1Workout", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showClientCard();`); await msg(ev, "c1");
  await run(ev, `document.getElementById("barThread").click();`); await run(ev, `document.getElementById("limitsNote").click();`); await msg(ev, "c1");
  const before = await at(ev), steps = []; for (let k = 0; k < 2; k++) { await back(ev); steps.push(await at(ev)); }
  const sw = await swipe(p, ev); const label = (await ev(W)).label;
  for (let k = 0; k < 2; k++) { await back(ev); steps.push(await at(ev)); }
  return { before, steps, swipe: sw, label };
});
// R1-2: Jane's History, Mia's message, Back to Mia's page, her card, Zoe's message; Back all the way (and the same with Zoe's message from Mia's page itself)
await scene("r2Chain", async (p, ev) => {
  await seed(ev); await run(ev, `__i.fns.showHistory();`); await msg(ev, "c2"); await theirs(ev);
  await run(ev, `__i.fns.showClientCard();`); await msg(ev, "c3");
  const steps = []; for (let k = 0; k < 6; k++) { await back(ev); steps.push(await at(ev)); }
  await seed(ev); await run(ev, `__i.fns.showHistory();`); await msg(ev, "c2"); await theirs(ev); await msg(ev, "c3");
  const plain = []; for (let k = 0; k < 5; k++) { await back(ev); plain.push(await at(ev)); }
  return { steps, plain };
});
// R1-5: Jane's card (or History) scrolled, her message, Mia's message, Back to Mia's page; (emptied) Jane's conversation emptied by a sync, Back;
// (detour) Mia's card scrolled, its Personal Details, Back, Back, then Back to Jane's conversation and Back: where Jane's page lands
await scene("r5Scroll", async (p, ev) => {
  const res = {};
  const unfold = `for (let n = 0; n < 60; n++) { const b = document.querySelector("#histList .month:not(.open) > button"); if (!b) break; b.click(); }`;   // every month of her History open, so it scrolls on any day (in the first days of January all but this week stands folded under last year)
  for (const [k, open, empty] of [["cardEmptied", `__i.fns.showClientCard();`, true], ["historyEmptied", `__i.fns.showHistory(); ${unfold}`, true], ["cardDetour", `__i.fns.showClientCard();`, false]]) {
    await seed(ev, true); await run(ev, `${open} await __wait(300); window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.6));`); const left = await ev(W);
    await msg(ev, "c1"); await msg(ev, "c2"); await theirs(ev);
    if (empty) { await run(ev, `const t1 = __i.maps.trainings.get("t1"); t1.rows[0].posts = []; __i.fns.render();`); await back(ev); }
    else { await run(ev, `document.getElementById("meDisc").click(); await __wait(500); window.scrollTo(0, 120); await __wait(200); document.getElementById("cardPersonal").click();`); await back(ev); await back(ev); await back(ev); await back(ev); }
    const landed = await ev(W); res[k] = { left: { so: left.so, y: left.y }, landed: { so: landed.so, v: landed.v, y: landed.y } };
  }
  return res;
});
// R1-3: a Mac window, his card with a failed save's banner at 17 px (the window just taller than the card), Personal Details; the banner gone and
// 27 px, a swipe let go (the card's picture narrowed: it will land with a bar); the banner back and 17 px, the swipe: the picture's width as it lands
await scene("r3Width", async (p, ev) => {
  await ev(SB15); await ev(SIZE("17px"));
  const BAN = (on) => ev(`(async () => { __i.set({ failed: ${on}, failReason: "the server said no" }); __i.fns.setStatus(); await __wait(250); return !document.getElementById("saveBanner").hidden; })()`);
  const M = (pic) => ev(`(() => { const root = ${pic ? `document.querySelector(".swipe-under .nav-shot")` : "document"}; const sec = root && root.querySelector("#vClientCard"); return sec ? Math.round(sec.getBoundingClientRect().width) : null; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  const go = async (to) => { await T("touchStart", 6, 300); for (let x = 16; x <= to; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80); };
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", birthday: "1982-04-18", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: "Ski all day in March" } }); __i.fns.forceSwipe(true); __i.set({ syncedOnce: true }); __i.fns.render(); await __wait(300); return true; })()`);
  await BAN(true); await run(ev, `__i.fns.showClientCard();`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 300, deviceScaleFactor: 1, mobile: false }); await sleep(300);
  const ch = await ev(`document.documentElement.scrollHeight`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  const card = await M(false), bars0 = await ev(`innerWidth - document.documentElement.clientWidth`);
  await run(ev, `document.getElementById("cardPersonal").click();`); await BAN(false); await ev(SIZE("27px"));
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await go(60); const first = await M(true); await T("touchEnd"); await sleep(900);
  await BAN(true); await ev(SIZE("17px"));
  await go(250); const second = await M(true); await T("touchEnd"); await sleep(1300);
  return { ch, bars0, card, first, second, landed: await M(false), page: (await ev(W)).so };
}, MAC);
// R1-4: a Mac window just taller than his card's Goals at 17 px (no bar of its own), Jane's message over Goals, the Text Size 24 on the conversation,
// the swipe back: Goals' rows under the finger against the page as it lands
await scene("r4Goals", async (p, ev) => {
  await ev(SB15); await ev(SIZE("17px"));
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1400, deviceScaleFactor: 1, mobile: false }); await sleep(200);
  await ev(`(async () => { __seed({ view: "client", c: { name: "Jane Smith", first: "Jane", last: "Smith", choices: ${JSON.stringify(AG)}, goalWeek: 3, goals: ${JSON.stringify(GOAL)} } }); const i = __i, t1 = i.maps.trainings.get("t1");
    t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); i.fns.showClientCard(); await __wait(400); document.getElementById("cardGoals").click(); await __wait(700); return true; })()`);
  const ch = await ev(`(() => { const m = document.querySelector("main"), r = m.getBoundingClientRect(), cs = getComputedStyle(m), bs = getComputedStyle(document.body); return Math.ceil(r.bottom + parseFloat(cs.marginBottom) + parseFloat(bs.paddingBottom) + window.scrollY); })()`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: ch + 2, deviceScaleFactor: 1, mobile: false }); await sleep(400);
  const ROWS = (sel) => `(() => { const root = ${sel}; if (!root) return null; const q = (s, b) => { const e = root.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return Math.round((b ? r.bottom : r.top) * 100) / 100; };
    return { intro: q("#goalsIntro"), week: q("#goalsWeek"), box: q("#goalsText"), boxEnd: q("#goalsText", true), bars: innerWidth - document.documentElement.clientWidth }; })()`;
  const left = await ev(ROWS("document"));
  await msg(ev, "c1"); const conv = (await ev(W)).so; const root = await ev(SIZE("24px"));
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
  await T("touchStart", 6, 300); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 300); } await sleep(80);
  const mid = await ev(ROWS(`document.querySelector(".swipe-under .nav-shot")`)); await T("touchEnd"); await sleep(1300);
  return { ch, left, conv, root, mid, landed: await ev(ROWS("document")), page: (await ev(W)).so };
}, MAC);

console.log(JSON.stringify({ release, ...out }));
process.exit(0);
