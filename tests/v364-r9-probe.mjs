// v364's check round 9 on the real page in headless Chrome (v364-r9.test.js): a double tap (two touches 110 ms apart, 402 by 874) on what is no
// menu: a workout's row on her page (R9-3: since v405 one with nothing logged opens its preview, one begun the workout), a day of the day picker in Reschedule (R9-1), a row of the list sheet ("Also on", R9-2). The first tap
// does its pick; the second is eaten (askEat), so it never lands on the page then under the finger (her Complete set, his signs).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const touch = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const double = async (c) => { await p.evalJs("window.__seen = []; 1"); await touch(c.x, c.y); await sleep(110); await touch(c.x, c.y); await sleep(900); };
  const at = (expr) => p.evalJs(`(() => { const e = ${expr}; if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const ROWS = `[{ id: "a", label: "1", name: "Barbell bench press", sets: 4, reps: "8" }, { id: "b", label: "2", name: "Lat Pulldown", sets: 3, reps: "10" }, { id: "c", label: "3", name: "Leg Press", sets: 3, reps: "12" }]`;
  const logged = `[...window.__i.maps.trainings.values()].reduce((n, t) => n + t.rows.reduce((m, r) => m + (r.setsDone || 0), 0), 0)`;
  const listen = `if (!window.__lis) { window.__lis = true; document.body.addEventListener("click", (e) => { if (e.isTrusted) (window.__seen = window.__seen || []).push(e.target.className || e.target.id || e.target.tagName); }, true); }`;
  const more = (id, title, day) => `{ const t1 = window.__i.maps.trainings.get("t1"); window.__i.maps.trainings.set("${id}", { ...JSON.parse(JSON.stringify(t1)), id: "${id}", title: "${title}", date: ${day}, createdAt: "2026-11-0${id.slice(1)}T10:00:00.000Z" }); }`;
  const later = (n) => `(() => { const d = new Date(window.__i.fns.today() + "T12:00:00"); d.setDate(d.getDate() + ${n}); return window.__i.fns.localIso(d); })()`;
  // R9-3: her page, no package card above: a double tap on today's row
  await p.evalJs(`(async () => { __seed({ client: true, view: "client", rows: ${ROWS} }); ${more("t2", "Lower body", later(1))} ${more("t3", "Core", later(2))} ${more("t4", "Full body", later(4))}
    window.__i.set({ renderedTraining: null }); window.__i.fns.render(); await __wait(500); window.scrollTo(0, 0); await __wait(250); ${listen} return 1; })()`);
  const row = await at(`[...document.querySelectorAll("li[data-tid]")].filter((li) => li.dataset.tid === "t1").map((li) => li.querySelector("button")).find((b) => b && b.getClientRects().length)`);
  const up = `document.getElementById("pvSheet").hidden ? "" : document.getElementById("pvTitle").textContent + ", " + document.getElementById("pvGo").textContent`;
  out.row = row ? null : "no row";
  if (row) { await double(row); out.row = { view: await p.evalJs(`JSON.stringify(window.__i.get().view)`), preview: await p.evalJs(up), logged: await p.evalJs(logged), clicks: await p.evalJs("window.__seen.length") }; }
  // the same row with a set logged: the workout itself (v405)
  await p.evalJs(`(async () => { window.__i.fns.closePreview(); await __wait(700); __seed({ client: true, view: "client", rows: ${ROWS}.map((r, k) => (k ? r : { ...r, setsDone: 1, weights: ["100"], repsDone: ["8"], loggedAt: new Date().toISOString() })) }); await __wait(500); window.scrollTo(0, 0); await __wait(250); return 1; })()`);
  const begun = await at(`[...document.querySelectorAll("li[data-tid]")].filter((li) => li.dataset.tid === "t1").map((li) => li.querySelector("button")).find((b) => b && b.getClientRects().length)`);
  out.begun = begun ? null : "no row";
  if (begun) { await double(begun); out.begun = { view: await p.evalJs(`JSON.stringify(window.__i.get().view)`), preview: await p.evalJs(up), logged: await p.evalJs(logged), clicks: await p.evalJs("window.__seen.length") }; }
  // R9-1: her app, the workout's "…" > Reschedule, a double tap on a later day
  await p.evalJs(`(async () => { __seed({ client: true, rows: ${ROWS} }); await __wait(400); window.scrollTo(0, 0); await __wait(200); return 1; })()`);
  const tm = await at(`document.getElementById("tMore")`);
  if (tm) { await touch(tm.x, tm.y); await sleep(500); }
  const rs = await at(`[...document.querySelectorAll("#whenPop .wopt")].find((o) => /Reschedule/.test(o.textContent))`);
  if (rs) { await touch(rs.x, rs.y); await sleep(800); }
  const later2 = `(() => { const t0 = window.__i.fns.today(), pages = [...document.querySelector("#dpGrid .dp-track").children], pg = pages.find((x) => { const r = x.getBoundingClientRect(); return r.left >= -1 && r.left < innerWidth / 2; });
    const b = pg && [...pg.querySelectorAll("button[data-day]:not(:disabled)")].filter((x) => x.dataset.day > t0 && x.getBoundingClientRect().top > 0).pop(); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, day: b.dataset.day }; })()`;
  let dayAt = await p.evalJs(later2);
  if (!dayAt) { const nx = await at(`document.getElementById("dpNext")`); if (nx) { await touch(nx.x, nx.y); await sleep(700); dayAt = await p.evalJs(later2); } }   /* (R14: today is its month's last day: the later days are on the next month's page) */
  out.day = dayAt ? null : { menu: !!tm, reschedule: !!rs };
  if (dayAt) { await double(dayAt); out.day = { moved: await p.evalJs(`window.__i.maps.trainings.get("t1").date === ${JSON.stringify(dayAt.day)}`), logged: await p.evalJs(logged), clicks: await p.evalJs("window.__seen.length") }; }
  // R9-2: his view, a workout with two more on its day: "Also on", a double tap on Lower body
  await p.evalJs(`(async () => { __seed({ rows: ${ROWS} }); ${more("t2", "Lower body", "window.__i.fns.today()")} ${more("t3", "Core", "window.__i.fns.today()")}
    window.__i.set({ renderedTraining: null }); window.__i.fns.render(); await __wait(500); window.scrollTo(0, 0); await __wait(250); return 1; })()`);
  const pill = await at(`document.getElementById("dayMore")`);
  if (pill) { await touch(pill.x, pill.y); await sleep(700); }
  const lr = await at(`[...document.querySelectorAll("button[data-id]")].find((b) => b.getClientRects().length && /Lower body/.test(b.textContent))`);
  out.list = lr ? null : { pill: !!pill };
  if (lr) { await double(lr); out.list = { view: await p.evalJs(`JSON.stringify(window.__i.get().view)`), clicks: await p.evalJs("window.__seen.length"), signs: await p.evalJs(`[...window.__i.maps.trainings.values()].map((t) => t.rows.map((r) => (r.ramp ? "r" : "") + (r.pyramid ? "p" : "")).join("")).join("")`) }; }
  return out;
});
