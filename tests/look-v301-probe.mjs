// Run by look-v301.test.js in its own process: the Last time bubble on an exercise logged in pounds before the client switched to kilograms
// (v301: the bubble's "Logged as 135 lb × 5" line, under the numbers and the day, grey, on one line, as the approved picture), laid out by
// headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client's workout, as units-probe.mjs seeds it).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i;
  const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
  __seed({ client: true, c: { unit: "kg" }, rows: [{ id: "a", label: "1", name: "Barbell bench press", sets: 3, reps: "5" }] });
  maps.trainings.set("p1", { id: "p1", clientId: "c1", title: "Upper body", date: day(-13), createdAt: "2026-11-01T10:00:00.000Z", completedAt: day(-13) + "T18:00:00.000Z", skippedAt: null,
    rows: [{ id: "p", label: "1", name: "Barbell bench press", sets: 3, reps: "5", weights: ["135", "135", "135"], repsDone: ["5", "5", "5"], setsDone: 3, done: true, unit: "lb" }] });
  i.set({ renderedTraining: null }); fns.render(); await __wait(300);
  const last = document.querySelector('#rows .row[data-id="a"] .lift.last'); if (!last) return { opened: false };
  last.click(); await __wait(400); const pop = document.getElementById("whenPop"); if (document.getElementById("whenBg").hidden) return { opened: false };
  const rows = [...pop.querySelectorAll(".wrow")].map((r) => { const q = (s) => r.querySelector(s), bx = (e) => __box(e);
    return { k: q(".wk") && q(".wk").textContent, v: q("b") && q("b").textContent, d: q(".wd") && q(".wd").textContent, nums: bx(q("b")), day: bx(q(".wd")), key: bx(q(".wk")),
      o: q(".wo") ? { text: q(".wo").textContent, box: bx(q(".wo")), lines: q(".wo").getClientRects().length, color: getComputedStyle(q(".wo")).color, h: q(".wo").getBoundingClientRect().height, lh: parseFloat(getComputedStyle(q(".wo")).lineHeight) || null } : null }; });
  return { opened: true, rows, grey: __color("var(--text-secondary)"), pop: __box(pop) }; })()`));
