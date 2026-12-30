// Run by look-v356.test.js in its own process. v356 (the owner's ask of 6 Dec 2026, "Fix those findings", after the test audit found three
// fixes that never held): History files a workout skipped ahead of its day under today's own workouts (v304, the audit's #22: its sort kept the
// workout's own day for the tie, so the skipped one stayed above today's); Plan & Access opened from the plan card on her page goes back to her
// page in one step (his rule since v339, every Back exactly one step: it went to her card, a page never opened on the way); and his own Coach view
// shows no Resume on a finished workout (v336: "none ... on a finished workout's card"; her app and his Client view hid it, his own look did not).
// Played in headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone: real clicks, the
// browser's own Back, a real finger from the screen's edge, a real reload.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOWN = `(() => [...document.querySelectorAll("main > section")].filter((s) => !s.hidden).map((s) => s.id))()`;
const PLAN = `{ plan: { id: "pm", name: "4-week plan", kind: "monthly", startedOn: window.__i.fns.today(), until: window.__i.fns.today() } }`;
// a superset: Walking lunge stopped after its first set (Discomfort), Step-up on with 2 of 3 done (look-v336-probe.mjs's card)
const ROWS = `[{ id: "a", label: "1a", name: "Walking Lunge", sets: 3, setsDone: 1, done: true, earlyReason: "Discomfort", weights: ["95"], repsDone: ["8"] },
  { id: "b", label: "1b", name: "Step-up", sets: 3, setsDone: 2, weights: ["50", "50"], repsDone: ["10", "10"] },
  { id: "c", label: "2", name: "Plank", sets: 3, reps: "30 sec" }]`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  // History: today's finished and skipped workouts, two skipped ahead of their day (3 and 9 days on), one finished yesterday
  await own("hist", () => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i; __seed({ view: "client" }); await __wait(200);
    const day = (n) => { const x = new Date(fns.today() + "T12:00:00"); x.setDate(x.getDate() + n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    const noon = (n) => new Date(day(n) + "T12:00:00").toISOString(), now = new Date().toISOString();
    const W = (id, title, date, extra) => maps.trainings.set(id, { id, clientId: "c1", title, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [{ id: id + "r", label: "1", name: "Back Squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false }], ...extra });
    maps.trainings.delete("t1");
    W("up", "Upper", day(0), { completedAt: now, createdAt: "2026-11-02T10:00:00.000Z" });
    W("core", "Core", day(0), { skippedAt: now, skipReason: "Busy" });
    W("legs", "Legs", day(3), { skippedAt: now, skipReason: "Travel" });
    W("mob", "Mobility", day(9), { skippedAt: now, skipReason: "Travel" });
    W("pull", "Pull", day(-1), { completedAt: noon(-1) });
    i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(200);
    const hb = document.getElementById("histBtn"); if (hb && hb.getClientRects().length) hb.click(); else fns.showHistory(); await __wait(300);
    const rows = [...document.querySelectorAll("#histList li")].map((li) => { const g = li.closest(".month"), h = g && g.querySelector("button span"); return { title: (li.querySelector(".pri") || {}).textContent, group: h ? h.textContent : null, line: (li.querySelector(".sec") || {}).textContent }; });
    return { page: fns.settingsPage(), rows }; })()`));
  // Plan & Access from the plan card on her page: the Back circle, then the browser's own Back
  const open = `(async () => { const f = window.__i.fns; __seed({ view: "client", c: ${PLAN} }); await __wait(300); window.scrollTo(0, 0);
    document.getElementById("planCard").click(); await __wait(400);
    return { page: f.settingsPage(), shown: ${SHOWN}, backKey: f.backKey(), label: document.getElementById("back").hidden ? null : document.getElementById("backLabel").textContent }; })()`;
  const landed = `(() => { const f = window.__i.fns; return { page: f.settingsPage(), shown: ${SHOWN}, key: f.navState().key }; })()`;
  await own("circle", async () => { const at = await p.evalJs(open); await p.evalJs(`document.getElementById("back").click(), true`); await sleep(700); return { at, after: await p.evalJs(landed) }; });
  await own("browser", async () => { const at = await p.evalJs(open); await p.evalJs("history.back(), true"); await sleep(1200); return { at, after: await p.evalJs(landed) }; });
  // the home-screen app's swipe back from the screen's edge, a real finger
  await own("swipe", async () => {
    await p.evalJs("window.__i.fns.forceSwipe(true), true"); const at = await p.evalJs(open);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 4, y: 420 }] }); await sleep(30);
    for (const dx of [20, 40, 70, 110, 160, 220, 280]) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + dx, y: 422 }] }); await sleep(16); }
    const moving = await p.evalJs("window.__i.fns.swipeState()");
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1000);
    const after = await p.evalJs(landed); await p.evalJs("window.__i.fns.forceSwipe(false), true");
    return { at, moving: moving ? { on: moving.on } : null, after };
  });
  // from her card's own Plan & Access row, Back still goes to her card (one step, as before)
  await own("fromCard", () => p.evalJs(`(async () => { const f = window.__i.fns; __seed({ view: "client", c: ${PLAN} }); await __wait(300);
    f.showClientCard(); await __wait(300); document.getElementById("cardPlanAccess").click(); await __wait(400);
    const at = { page: f.settingsPage(), label: document.getElementById("backLabel").textContent };
    document.getElementById("back").click(); await __wait(600); return { at, after: { page: f.settingsPage(), shown: ${SHOWN} } }; })()`));
  // a reload on Plan & Access opened from her page (a phone's app taken out of memory): it comes back there, and Back still goes to her page
  await own("reload", async () => {
    const r = {};
    r.before = await p.evalJs(`(async () => { const i = window.__i, f = i.fns; __seed({ view: "client", c: ${PLAN} }); await __wait(300);
      localStorage.setItem("fiala.trainings.view", JSON.stringify({ name: "client", id: "c1" }));                          /* (as go() writes it on the way to her page; the seed sets the page without it) */
      localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@example.com", role: "trainer" }));       /* the coach's own device: it reopens as him */
      f.scheduleSave("clients", "c1"); await __wait(300);                                                                  /* her record on the device */
      document.getElementById("planCard").click(); await __wait(900);
      return { page: f.settingsPage() }; })()`);
    await p.send("Page.reload", {}); await sleep(400);
    for (let k = 0; k < 100; k++) { await sleep(100); try { if (await p.evalJs("document.readyState === 'complete'")) break; } catch (_) {} }
    await p.evalJs("(async () => { const m = await import('/app/main.js?v=" + p.release + "'); window.__i = m.internals(); return true; })()");
    for (let k = 0; k < 60; k++) { await sleep(100); if (await p.evalJs("!!(window.__i && window.__i.get().signedIn)")) break; }
    await sleep(600); await p.evalJs(PAGE_HELPERS);
    r.after = await p.evalJs(`(async () => { const f = window.__i.fns; await __wait(200); const r = { page: f.settingsPage(), shown: ${SHOWN} };
      document.getElementById("back").click(); await __wait(700); r.back1 = { page: f.settingsPage(), shown: ${SHOWN} }; return r; })()`);
    return r;
  });
  // Resume on the stopped exercise's line: his own Coach view and his Client view, her app; a finished workout and one still running
  await own("resume", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, vis = (e) => !!e && !!e.getClientRects().length;
    const look = async ({ client = false, preview = false, finished = false } = {}) => {
      __seed({ client, rows: ${ROWS}, t: finished ? { completedAt: new Date().toISOString(), completedBy: "client" } : {} });
      if (preview) { f.setPreview(true); i.set({ renderedTraining: null }); f.render(); } await __wait(300);
      const blk = () => document.querySelector('#rows .block[data-key="1"]'), line = () => blk() && blk().querySelector('.row[data-id="a"] .setlog-short');
      const words = (e) => { const c = e.cloneNode(true); c.querySelectorAll(".vh").forEach((x) => x.remove()); return c.textContent.replace(/Resume$/, "").trim(); };   /* what is in sight (v395: VoiceOver's own words for the checkmark are a .vh) */
      const said = blk() ? [...blk().querySelectorAll('.st-line')].filter(vis).map(words) : [];   /* v395: a finished workout folds every card to its status lines (the agreed picture), Walking Lunge's first */
      if (!vis(line())) { const chev = blk() && [...blk().querySelectorAll("button.card-chev")].find(vis); if (chev) chev.click(); await __wait(300); }   /* a finished card opened for a look */
      const res = blk() && blk().querySelector('.row[data-id="a"] .short-resume');
      return { look: document.body.classList.contains("client") ? "client" : "coach", line: vis(line()) ? words(line()) : null, said, resume: vis(res) }; };
    const r = { coachDone: await look({ finished: true }), coachRun: await look(), clientViewDone: await look({ preview: true, finished: true }), herDone: await look({ client: true, finished: true }) };
    /* his Resume tapped as her finish lands (a sync under his finger): the workout is finished now, so nothing changes */
    __seed({ rows: ${ROWS} }); await __wait(300);
    const res = document.querySelector('#rows .block[data-key="1"] .row[data-id="a"] .short-resume'); r.lateShown = vis(res);
    i.maps.trainings.get("t1").completedAt = new Date().toISOString(); if (res) res.click(); await __wait(300);
    const a = i.maps.trainings.get("t1").rows.find((x) => x.id === "a"); r.late = { done: a.done, setsDone: a.setsDone, reason: a.earlyReason || "", resume: vis(document.querySelector('#rows .block[data-key="1"] .row[data-id="a"] .short-resume')) };
    f.setPreview(false); return r; })()`));
  // a double tap on the plan card (the v356 check round; older, from v335): the first tap opens Plan & Access, and the second must not land on
  // what that page puts under the finger: Access's Paused with a sessions plan, +4 weeks with a monthly one (it paused her, or added 4 weeks,
  // asking nothing). A real finger, two taps 160 ms apart, on a point of the plan card that the control covers once the page is up.
  const SESSIONS = `{ plan: { id: "p10", name: "10 sessions", kind: "sessions", size: 10, startedOn: window.__i.fns.today() } }`;
  const tap = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  await own("dbl", async () => {
    const r = {};
    for (const [k, PL, sel] of [["sessions", SESSIONS, '#accessSeg button[data-access="paused"]'], ["monthly", PLAN, "#planEnd"]]) {   /* (v364: Ends where +4 weeks was) */
      const at = await p.evalJs(`(async () => { const f = window.__i.fns, SEL = ${JSON.stringify(sel)}; __seed({ view: "client", c: ${PL} }); await __wait(300); window.scrollTo(0, 0);
        document.getElementById("planCard").click(); await __wait(400);
        const b = document.querySelector(SEL), R = b && b.getClientRects().length ? b.getBoundingClientRect() : null;
        document.getElementById("back").click(); await __wait(600); window.scrollTo(0, 0); await __wait(100);
        if (!R) return { none: SEL + " not on Plan & Access" };
        const pts = []; for (let y = Math.ceil(R.top) + 2; y < R.bottom - 2; y += 4) for (let x = Math.ceil(R.left) + 2; x < R.right - 2; x += 4) {   /* points the control covers on Plan & Access */
          const h = document.elementFromPoint(x, y); if (h && h.closest("#planCard") && !h.closest("#planMore, .step, .plan-adjust, .plan-actions")) pts.push({ x, y }); }   /* that open the page from her plan card */
        const cx = (R.left + R.right) / 2, cy = (R.top + R.bottom) / 2; pts.sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
        return pts.length ? pts[0] : { none: "no point of the plan card lies under " + SEL }; })()`);
      if (at.none) { r[k] = { error: "the scene no longer holds: " + at.none }; continue; }
      const now = `(() => { const c = window.__i.maps.clients.get("c1"); return { page: window.__i.fns.settingsPage().open, paused: !!c.paused, until: c.plan.until || null, menu: !document.getElementById("whenBg").hidden }; })()`;
      const before = await p.evalJs(now);
      await tap(at.x, at.y); await sleep(120); await tap(at.x, at.y); await sleep(700);
      r[k] = { at, before, after: await p.evalJs(now) };
      await p.evalJs(`(async () => { if (!document.getElementById("back").hidden) document.getElementById("back").click(); await __wait(500); return true; })()`);
    }
    return r;
  });
  return out;
});
