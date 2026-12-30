// v364's check round 10 on the real page in headless Chrome (v364-r10.test.js): the taps that take the page from under the finger, older than v364,
// double-tapped (two touches 110 ms apart, 402 by 874): Delete Client, Undo after Finish, Start this exercise, Resume this exercise, a row of
// Unread, the preview's Start workout, a lifted row, the Alternatives sheet's Done, the Instructions sheet's Cancel. The first tap does its job; the
// second is eaten (askEat), so it never lands on the page then shown: `seen` counts the person's clicks that reach the page.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROWS = `[{ id: "a", label: "1", name: "Bench press", sets: 4, reps: "8", alts: ["Dumbbell bench press"] }, { id: "b", label: "2", name: "Lat pulldown", sets: 3, reps: "10" }, { id: "c", label: "3", name: "Leg press", sets: 3, reps: "12" }]`;
const BEGUN = `[{ id: "a", label: "1", name: "Bench press", sets: 2, reps: "8", setsDone: 2, done: true, repsDone: ["8","8"], weights: ["100","100"] }, { id: "b", label: "2", name: "Lat pulldown", sets: 3, reps: "10" }, { id: "c", label: "3", name: "Leg press", sets: 3, reps: "12" }]`;
const EARLY = `[{ id: "a", label: "1", name: "Barbell bench press", sets: 4, reps: "8", setsDone: 1, done: true, repsDone: ["8"], weights: ["100"], earlyReason: "Tired" }, { id: "b", label: "2", name: "Lat pulldown", sets: 3, reps: "10" }, { id: "c", label: "3", name: "Leg press", sets: 3, reps: "12" }]`;
const DONE2 = `[{ id: "a", label: "1", name: "Bench press", sets: 2, reps: "8", setsDone: 2, done: true, repsDone: ["8","8"], weights: ["100","100"] }, { id: "b", label: "2", name: "Lat pulldown", sets: 2, reps: "10", setsDone: 2, done: true, repsDone: ["10","10"], weights: ["80","80"] }]`;
const HALF2 = `[{ id: "a", label: "1", name: "Bench press", sets: 2, reps: "8", setsDone: 2, done: true, repsDone: ["8","8"], weights: ["100","100"] }, { id: "b", label: "2", name: "Lat pulldown", sets: 2, reps: "10", setsDone: 0 }]`;   // v395
const LIB = `window.__day = (n) => { const d = new Date(window.__i.fns.today() + "T12:00:00"); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); };
  window.__seen = []; document.body.addEventListener("click", (e) => { if (e.isTrusted) window.__seen.push(e.target.id || e.target.className || e.target.tagName); }, true);
  window.__logged = () => [...window.__i.maps.trainings.values()].reduce((n, t) => n + t.rows.reduce((m, r) => m + (r.setsDone || 0), 0), 0);
  window.__marks = () => [...window.__i.maps.trainings.values()].map((t) => (t.inPerson ? "I" : "-") + t.rows.map((r) => (r.ramp ? "r" : "") + (r.pyramid ? "p" : "")).join("")).join(" ");
  window.__base = async (who, o = {}) => {
    for (const v of document.querySelectorAll("[id]")) if (/^v[A-Z]/.test(v.id) && v.id !== "vPlayer") v.hidden = true;
    __seed({ client: who === "her", view: o.view || "client", c: { plan: o.plan === undefined ? { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true, startedOn: __day(-20) } : o.plan }, t: { inPerson: true, ...(o.t || {}) }, rows: o.rows || ${ROWS} });
    const M = window.__i.maps, t1 = M.trainings.get("t1"), T = "00000000-0000-4000-8000-0000000000f1";
    M.clients.set(T, { id: T, name: "Templates", kind: "templates", packages: [{ id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }] });
    const mk = (id, title, d) => M.trainings.set(id, { ...JSON.parse(JSON.stringify(t1)), id, title, date: __day(d), completedAt: null, skippedAt: null, createdAt: "2026-11-0" + (id.length % 9 + 1) + "T10:00:00.000Z", rows: JSON.parse(JSON.stringify(${ROWS})).map((r) => ({ ...r, weights: [], repsDone: [], setsDone: 0, done: false, note: "" })) });
    if (!o.only) { mk("t2", "Lower body", 1); mk("t3", "Core", 2); mk("tm", "Missed legs", -2); }
    if (o.ahead) { mk("t2", "Lower body", 1); mk("t3", "Core", 2); mk("t4", "Full body", 4); }
    window.__i.set({ renderedTraining: null, tab: o.tab || "workouts" }); window.__i.fns.render(); await __wait(450); window.scrollTo(0, 0); await __wait(150); return true;
  }; true`;
await runScene(async (p) => {
  await p.evalJs(LIB);
  const touch = async (x, y, hold = 40) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(hold); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const ctr = (expr, scroll = true) => p.evalJs(`(async () => { const e = (() => { ${expr} })(); if (!e || !e.getClientRects().length) return null; ${scroll ? `e.scrollIntoView({ block: "center" }); await __wait(350);` : ""} const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const vis = (sel) => `return [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== "hidden");`;
  const out = {};
  const run = async (name, setup, target, check, opts = {}) => {
    try {
      await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(200); ${setup} return 1; })()`);
      if (opts.pre) { const q = await ctr(opts.pre); if (!q) { out[name] = "no pre"; return; } await touch(q.x, q.y, opts.hold || 40); await sleep(opts.hold ? 700 : 700); }
      const q = opts.point ? await p.evalJs(`(async () => { ${opts.point} })()`) : await ctr(target, !opts.noScroll);
      if (!q) { out[name] = "no target"; return; }
      await p.evalJs("window.__seen = []; 1");
      await touch(q.x, q.y); await sleep(110); await touch(q.x, q.y); await sleep(900);
      out[name] = { seen: await p.evalJs("window.__seen.length"), ...(await p.evalJs(`(() => { ${check} })()`)) };
    } catch (e) { out[name] = "error " + String(e.message || e).slice(0, 200); }
  };
  // R10-1: his view, her card's Delete Client, the double tap where the question's red Delete comes up (the page given room to stand there)
  await run("delClient", `await __base("his"); window.__i.fns.showClientCard(); await __wait(400); document.getElementById("delClient").scrollIntoView({ block: "center" }); await __wait(300);`, null,
    `return { client: window.__i.maps.clients.has("c1"), up: !document.getElementById("askSheet").hidden && document.getElementById("askTitle").textContent === "Delete Jane Smith?", over: window.__over };`,
    { point: `const b = document.getElementById("delClient"), at = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }; b.click(); await __wait(600); const y = at(document.getElementById("askYes")); document.getElementById("askNo").click(); await __wait(900);
      document.body.style.paddingBottom = "900px"; window.scrollTo(0, window.scrollY + at(b).y - y.y); await __wait(200); const c = at(b); window.__over = Math.abs(c.x - y.x) < 40 && Math.abs(c.y - y.y) < 4; return c;` });
  await p.evalJs(`document.body.style.paddingBottom = "", document.getElementById("askNo").click(), 1`);
  // R10-2: her app, a finished workout: Undo
  await run("undo", `await __base("her", { view: "training", only: true, t: { completedAt: new Date().toISOString() }, rows: ${HALF2} });`, vis("#unfinishBtn"),   // (v395: finished early, an exercise left: her app resumes only those, Resume workout)
    `return { finished: !!window.__i.maps.trainings.get("t1").completedAt };`);
  // R10-3: her app, Exercise 2 opened for a look: Start this exercise
  await run("startNow", `await __base("her", { view: "training" });`, `return [...document.querySelectorAll("#rows .start-now")].find((x) => x.getClientRects().length);`,
    `return { logged: window.__logged() };`, { pre: `return [...document.querySelectorAll("#rows .block.ahead")].find((x) => x.getClientRects().length);` });
  // R10-4: her app, Exercise 1 finished early after 1 of 4 sets, its card opened: Resume this exercise
  await run("resume", `await __base("her", { view: "training", rows: ${EARLY} });`, vis("#rows button.resume"),
    `return { logged: window.__logged() };`, { pre: `return [...document.querySelectorAll("#rows .block.done .group")].find((b) => b.getClientRects().length);` });
  // R10-5: his view, her Coaching tab: Unread's row of her missed workout
  await run("unread", `await __base("his", { tab: "notes" });`, `return [...document.querySelectorAll("#unreadList button")].find((b) => b.getClientRects().length && /Missed legs/.test(b.textContent));`,
    `return { view: JSON.stringify(window.__i.get().view), logged: window.__logged(), marks: window.__marks() };`);
  // R10-6: his view, a workout begun (Exercise 1 done) in its preview: Start workout
  await run("pvGo", `await __base("his", { rows: ${BEGUN} }); window.__i.fns.openPreview("t1"); await __wait(700);`, vis("#pvGo"),
    `return { view: JSON.stringify(window.__i.get().view), logged: window.__logged() };`, { noScroll: true });
  // R10-7: her app, today's row held until its menu shows, then the lifted row: its preview (v405); with sets logged, the workout
  for (const [name, more] of [["lift", ""], ["liftBegun", ", rows: " + BEGUN]]) await run(name, `window.__i.fns.closePreview(); await __base("her", { plan: null, only: true, ahead: true${more} });`, `return [...document.querySelectorAll("#todayList li > button, #nextList li > button")].find((x) => x.getClientRects().length && /Upper body/.test(x.textContent));`,
    `return { view: JSON.stringify(window.__i.get().view), preview: document.getElementById("pvSheet").hidden ? "" : document.getElementById("pvGo").textContent, logged: window.__logged() };`, { noScroll: true, hold: 700, pre: `return [...document.querySelectorAll("#todayList li > button, #nextList li > button")].find((x) => x.getClientRects().length && /Upper body/.test(x.textContent));` });
  // R10-8: his view, the Alternatives sheet's Done; the Instructions sheet's Cancel (since v389 the X at its top, Cancel's id)
  await run("alts", `await __base("his", { view: "training" }); window.__i.fns.editAlts("t1", "a"); await __wait(600);`, vis("#altDone"),
    `return { sheet: !document.getElementById("altSheet").hidden, logged: window.__logged(), marks: window.__marks() };`, { noScroll: true });
  await run("note", `await __base("his", { view: "training" }); window.__i.fns.editNote("t1", "a"); await __wait(600);`, `return document.getElementById("noteNo");`,
    `return { sheet: !document.getElementById("noteSheet").hidden, logged: window.__logged(), marks: window.__marks() };`, { noScroll: true });
  return out;
});
