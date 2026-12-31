// Run by back-over-v380.test.js in its own process. v380 (the owner's "look if those are still issues and if so fix it", 14 Dec 2026, of the older
// things v371's check rounds had found):
// O-3 and his rule that Back goes one step: a message from the client whose page is open (his card or its pages, About, History, a Progress page;
// her Settings or its pages), Show Conversation, Back: the page it was opened over, then that page's own Back; until v380 only Notes and Videos
// were, every other page went to the client's page. Also the swipe back's picture, a second conversation over the first, and the conversation's workout.
// O-1: Goals scrolled down keeps its place when the page is drawn again (a sync) and while a letter is typed; it jumped to the top.
// In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people) on a 402-point phone.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
const GOAL = ("Lose 8 lb by March without losing strength; deadlift 1.5x bodyweight for a clean single; run a 10K under 55 minutes; sleep 7 hours on training days; " +
  "fix the left shoulder so overhead pressing is pain free; keep two mobility sessions a week; walk 8,000 steps a day and stretch hips every evening before bed; eat protein at every meal; " +
  "squat below parallel with no knee pain; three pull-ups by summer; learn the Turkish Get-Up with a 16 kg bell and keep a training log every week.").slice(0, 480);
const PAGES = [   // [her app?, a name, how it opens]
  [false, "card", `__i.fns.showClientCard();`],
  [false, "card>personal", `__i.fns.showClientCard(); await __wait(300); document.getElementById("cardPersonal").click();`],
  [false, "card>plan", `__i.fns.showClientCard(); await __wait(300); document.getElementById("cardPlanAccess").click();`],
  [false, "card>goals", `__i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click();`],
  [false, "card>safety", `__i.fns.showClientCard(); await __wait(300); document.getElementById("cardSafety").click();`],
  [false, "coaching>about", `__i.set({ tab: "notes" }); __i.fns.render(); await __wait(300); document.getElementById("tileGoals").click();`],
  [false, "history", `__i.fns.showHistory();`],
  [false, "bests", `__i.fns.showBests();`],
  [false, "lift", `__i.fns.showLift("back squat", false, "Back Squat");`],
  [false, "coaching>notes", `__i.set({ tab: "notes" }); __i.fns.render(); await __wait(300); document.getElementById("tileNotes").click();`],   // (as before v380)
  [true, "settings", `__i.fns.showSettings();`],
  [true, "settings>goals", `__i.fns.showSettings(); await __wait(300); document.getElementById("meGoals").click();`],
  [true, "settings>personal", `__i.fns.showSettings(); await __wait(300); document.getElementById("mePersonal").click();`],
  [true, "settings>health", `__i.fns.showSettings(); await __wait(300); document.getElementById("meHealth").click();`],
];
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const W = `({ so: __i.fns.settingsPage().open || "", v: __i.get().view.name, title: ((document.querySelector("main > section:not([hidden]) h1") || {}).textContent || "").trim().slice(0, 30), label: ((document.getElementById("backLabel") || {}).textContent || "") })`;
  const where = async () => { const w = await p.evalJs(W); return (w.so || w.v) + (w.title ? " [" + w.title + "]" : ""); };
  const seed = (client, goals) => p.evalJs(`(async () => { __seed({ client: ${client}, view: "client", c: { goals: ${JSON.stringify(goals || "Deadlift 1.5x bodyweight; run a 10K under 55 minutes.")}, choices: ${JSON.stringify(AG)}, health: { limits: "Left shoulder: no overhead pressing." } } }); const i = __i;
    const t1 = i.maps.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
  const message = (client) => p.evalJs(`(async () => { const t1 = __i.maps.trainings.get("t1"), now = new Date(Date.now() - 2000).toISOString();
    if (${client}) t1.rows[0].answers = [...(t1.rows[0].answers || []), { id: "a" + Date.now(), at: now, text: "Yes, that is deep enough." }]; else t1.rows[0].posts.push({ id: "p" + Date.now(), at: now, by: "client", text: "And this one?" });
    __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
  const back = () => p.evalJs(`(async () => { const b = document.getElementById("back"); if (b && !b.hidden) b.click(); await __wait(900); return true; })()`);
  const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });

  // every page: open it, a message from that client, Show Conversation, Back (and for two, Back twice more)
  for (const [client, name, open] of PAGES) await own((client ? "her " : "his ") + name, async () => {
    await seed(client); await p.evalJs(`(async () => { ${open} await __wait(600); return true; })()`);
    const page = await where(); await message(client); const conv = await p.evalJs(W);
    const backs = []; for (let k = 0; k < (name === "card>goals" || name === "settings>goals" ? 3 : 1); k++) { await back(); backs.push(await where()); }
    return { page, conv: conv.so, label: conv.label, backs };
  });

  // the swipe back from the conversation over his card's Goals: the picture under the finger, then where it lands
  await own("swipe", async () => {
    await seed(false); await p.evalJs(`(async () => { __i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click(); await __wait(600); return true; })()`); await message(false);
    await T("touchStart", 6, 400); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 400); } await sleep(80);
    const picture = await p.evalJs(`(() => { const s = document.querySelector(".swipe-under .nav-shot"); return s ? ((s.querySelector("h1") || {}).textContent || "").trim() : null; })()`);
    await T("touchEnd"); await sleep(1300); return { picture, landed: await where() };
  });

  // a second conversation over the first, and the conversation's workout and back: the page under each time
  await own("again", async () => {
    await seed(false); await p.evalJs(`(async () => { __i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click(); await __wait(600); return true; })()`); await message(false); await message(false);
    await back(); return [await where()];
  });
  await own("workout", async () => {
    await seed(false); await p.evalJs(`(async () => { __i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click(); await __wait(600); return true; })()`); await message(false);
    await p.evalJs(`(async () => { document.getElementById("barThread").click(); await __wait(900); return true; })()`); const opened = await where();
    const backs = []; for (let k = 0; k < 2; k++) { await back(); backs.push(await where()); } return { opened, backs };
  });

  // another client's message over one of his client's pages (his card's Goals, History, About), read in its middle: Show Conversation, Back to that
  // client's Notes and their page, then Back (and for Goals the swipe): the page left, where it was, then its own Back (they all went to the client's page, at its top)
  for (const [name, open, swipe] of [["other card>goals", `__i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click();`, true], ["other history", `__i.fns.showHistory();`, false],
    ["other about", `__i.set({ tab: "notes" }); __i.fns.render(); await __wait(300); document.getElementById("tileGoals").click();`, false]]) await own(name, async () => {
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 600, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    await seed(false, GOAL); await p.evalJs(`(async () => { const i = __i, m = i.maps;
      m.clients.set("c2", { id: "c2", name: "Mia Lopez", email: "mia@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } });
      m.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }] });
      ${open} await __wait(600); window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.5)); await __wait(300); return true; })()`);
    const Y = `({ so: __i.fns.settingsPage().open || "", v: __i.get().view.name + "/" + __i.get().view.id, y: Math.round(scrollY) })`, left = await p.evalJs(Y);
    await p.evalJs(`(async () => { const t2 = __i.maps.trainings.get("t2"); t2.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "Is this deep enough?" }); __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
    await back(); await back(); const other = await p.evalJs(Y); let picture = null;
    if (swipe) { await T("touchStart", 6, 400); for (let x = 16; x <= 250; x += 14) { await sleep(16); await T("touchMove", x, 400); } await sleep(80); picture = await p.evalJs(`(() => { const s = document.querySelector(".swipe-under .nav-shot"); return s ? ((s.querySelector("h1") || {}).textContent || "").trim() : null; })()`); await T("touchEnd"); await sleep(1300); }
    else await back();
    const landed = await p.evalJs(Y); await back(); const next = await p.evalJs(Y);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    return { left, other, picture, landed, next };
  });

  // O-1: Goals scrolled down (a long goal, a short window), the page drawn again; then a letter typed at its end
  await own("goalsPlace", async () => {
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 600, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    await seed(false, GOAL); await p.evalJs(`(async () => { __i.fns.showClientCard(); await __wait(300); document.getElementById("cardGoals").click(); await __wait(600); window.scrollTo(0, document.documentElement.scrollHeight); await __wait(300); return true; })()`);
    const Y = `({ y: Math.round(scrollY), room: document.documentElement.scrollHeight - innerHeight })`;
    const before = await p.evalJs(Y); await p.evalJs(`(async () => { __i.fns.render(); await __wait(400); return true; })()`); const redrawn = await p.evalJs(Y);
    await p.evalJs(`(async () => { window.scrollTo(0, document.documentElement.scrollHeight); await __wait(200); const b = document.getElementById("goalsText"); b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length); await __wait(200); return true; })()`);
    const typingFrom = await p.evalJs(Y); await p.send("Input.insertText", { text: "x" }); await sleep(300); const typed = await p.evalJs(Y);
    await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    return { before, redrawn, typingFrom, typed };
  });
  return out;
}, { width: 402, height: 874, scale: 2 });
