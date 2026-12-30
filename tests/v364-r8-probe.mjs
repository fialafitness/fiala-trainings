// v364's check round 8 on the real page in headless Chrome (v364-r8.test.js): R8-2 and R8-3, a double tap on a menu row lying over the card's
// Complete set: the sets count's menu (his view) and an alternative in the exercise name's menu (her app). The second tap is eaten (askEat in every
// menu pick, showMenu's own), so nothing is logged.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = Number(process.argv[2] || 402), H = Number(process.argv[3] || 874);
await runScene(async (p) => {
  const out = {};
  const touch = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const box = (sel) => p.evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; })()`);
  // a row of the menu up lying over Complete set (the box measured before the menu came up), and a point inside both
  const rowOver = (cs, from) => p.evalJs(`(() => { const cs = ${JSON.stringify(cs)}, pop = document.getElementById("whenPop").getBoundingClientRect();
    for (const [k, o] of [...document.querySelectorAll("#whenPop .wopt")].entries()) { if (k < ${from}) continue; const r = o.getBoundingClientRect(), l = Math.max(r.left, cs.l) + 4, rr = Math.min(r.right, cs.r) - 4, t = Math.max(r.top, cs.t, pop.top) + 4, b = Math.min(r.bottom, cs.b, pop.bottom) - 4;
      if (rr > l && b > t) return { k, label: o.textContent.trim(), x: (l + rr) / 2, y: (t + b) / 2 }; }
    return null; })()`);
  const done = () => p.evalJs(`(() => { const t = window.__i.maps.trainings.get("t1"); return t.rows.reduce((n, r) => n + (r.setsDone || 0), 0); })()`);
  const watch = `window.__through = []; if (!window.__watching) { window.__watching = true; document.body.addEventListener("click", (e) => { if (e.isTrusted && !e.target.closest("#whenBg")) window.__through.push(e.target.className || e.target.id || e.target.tagName); }, true); }`;
  // R8-2: his view, the sets count's menu ("4" at the end of the set bar), a double tap on the row over Complete set
  await p.evalJs(`(async () => { __seed({ rows: [{ id: "a", label: "1", name: "Barbell bench press", sets: 4, reps: "8" }, { id: "b", label: "2", name: "Lat Pulldown", sets: 3, reps: "10" }, { id: "c", label: "3", name: "Leg Press", sets: 3, reps: "12" }] }); await __wait(400);
    document.querySelector("#rows .tr-count").scrollIntoView({ block: "center" }); await __wait(250); ${watch} return 1; })()`);
  const cs1 = await box("#rows .btn.complete"), cb = await box("#rows .tr-count");
  await touch((cb.l + cb.r) / 2, (cb.t + cb.b) / 2); await sleep(500);
  const r1 = await rowOver(cs1, 0);
  out.sets = { row: r1 && r1.label };
  if (r1) { await p.evalJs("window.__through = []; 1"); await touch(r1.x, r1.y); await sleep(110); await touch(r1.x, r1.y); await sleep(800); out.sets.logged = await done(); out.sets.through = await p.evalJs("window.__through.length"); }
  // R8-3: her app, an exercise with 8 alternatives, its name's menu, a double tap on the alternative over Complete set
  await p.evalJs(`(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300);
    __seed({ client: true, rows: [{ id: "a", label: "1", name: "Barbell bench press", sets: 4, reps: "8", alts: ["Dumbbell Bench Press", "Push-Up", "Machine chest press", "Cable fly", "Incline dumbbell press", "Dip", "Floor Press", "Pec deck"] }, { id: "b", label: "2", name: "Lat Pulldown", sets: 3, reps: "10" }] }); await __wait(400); window.scrollTo(0, 0); await __wait(250); ${watch} return 1; })()`);
  const cs2 = await box("#rows .btn.complete"), nb = await box("#rows .name-pop");
  if (nb) { await touch(nb.r - 14, (nb.t + nb.b) / 2); await sleep(500); }
  const r2 = nb ? await rowOver(cs2, 1) : null;
  out.alts = { pop: !!nb, row: r2 && r2.label };
  if (r2) { await p.evalJs("window.__through = []; 1"); await touch(r2.x, r2.y); await sleep(110); await touch(r2.x, r2.y); await sleep(800); out.alts.logged = await done(); out.alts.through = await p.evalJs("window.__through.length"); out.alts.swapped = await p.evalJs(`window.__i.maps.trainings.get("t1").rows[0].name.toLowerCase() === ${JSON.stringify(r2.label.toLowerCase())}`); }
  return out;
}, { width: W, height: H });
