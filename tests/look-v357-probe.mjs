// Run by look-v357.test.js in its own process. v357 (auto-finish, the owner's ask of 6 Dec 2026): Complete set records when the set was completed
// (loggedAt), in his Coach view and in her app; and on the real page, the app's own finish reads "Finished automatically" in his Coach view, a
// normal finish in his Client view and her app, with her Undo for 24 hours from the moment the app finished it. Played in headless Chrome
// (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone, with real clicks. v397 (the owner's rule of 27 Dec 2026):
// the app finishes one with exercises left at the second midnight after its last set, so that set, and the workout's day, are two days back here.
import { runScene } from "./chrome-page.js";
const TWO = `d2 = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - 2, 18), last = d2.toISOString(), then = f.localIso(d2)`;   // 6 pm two days ago, and its day
const ROWS = `[{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8" }, { id: "b", label: "2", name: "Leg curl", sets: 3, reps: "10" }]`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  // Complete set: the first set of Back squat, a real click, in his Coach view and in her app
  const complete = (client) => p.evalJs(`(async () => { const i = window.__i; __seed({ client: ${client}, rows: ${ROWS} }); await __wait(300);
    const b = document.querySelector('#rows .block[data-key="1"] .btn.complete'); if (!b) return { error: "no Complete set" };
    const before = Date.now(); b.click(); await __wait(400);
    const r = i.maps.trainings.get("t1").rows.find((x) => x.id === "a"), at = Date.parse(r.loggedAt || "");
    return { setsDone: r.setsDone, stamped: !isNaN(at) && at >= before - 1000 && at <= Date.now() + 1000, other: i.maps.trainings.get("t1").rows.find((x) => x.id === "b").loggedAt || null,
      queued: !!(i.maps.pendingWeightRows && i.maps.pendingWeightRows.get("t1") && i.maps.pendingWeightRows.get("t1").has("a")) }; })()`);
  await own("coach", () => complete(false));
  await own("client", () => complete(true));
  // the app's own finish, done by the pass on the real page: his Coach view, his Client view, her app
  const auto = (client, preview) => p.evalJs(`(async () => { const i = window.__i, f = i.fns, ${TWO};
    __seed({ client: ${client}, rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", setsDone: 3, done: true, weights: ["135", "135", "135"], repsDone: ["8", "8", "8"], loggedAt: last }, { id: "b", label: "2", name: "Walking lunge", sets: 3, reps: "10", setsDone: 0 }], t: { date: then } }); await __wait(300);   // (v395: an exercise left, so the app's finish is one finished early: her app resumes only those)
    f.autoFinishPass(); if (${preview}) f.setPreview(true); i.set({ renderedTraining: null }); f.render(); await __wait(300);
    const t = i.maps.trainings.get("t1"), line = document.getElementById("finishedText"), undo = document.getElementById("unfinishBtn");
    const res = { by: t.completedBy, at: t.completedAt === last, line: line ? line.textContent.replace(/ \\u00b7 .*/, "") : null, undo: !!undo && !undo.hidden && !!undo.getClientRects().length };
    if (${preview}) f.setPreview(false); return res; })()`);
  await own("autoCoach", () => auto(false, false));
  await own("autoClientView", () => auto(false, true));
  await own("autoHer", () => auto(true, false));
  // (the check round, F1) typing on one workout while the app finishes another: the box keeps its place and its focus (the page was drawn anew)
  await own("typingOther", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns;
    __seed({ rows: ${ROWS} }); await __wait(300);
    const box = [...document.querySelectorAll("#rows input")].find((x) => x.getClientRects().length); if (!box) return { error: "no box" };
    box.focus(); box.value = "12"; await __wait(50);
    const t1 = i.maps.trainings.get("t1"), last = new Date(Date.now() - 25 * 3600e3).toISOString();
    i.maps.trainings.set("t2", { ...JSON.parse(JSON.stringify(t1)), id: "t2", title: "Pull", rows: [{ id: "x", label: "1", name: "Seated row", sets: 3, reps: "10", weights: ["90", "90", "90"], repsDone: ["10", "10", "10"], setsDone: 3, done: true, loggedAt: last }] });
    f.autoFinishPass(); f.render(); await __wait(300);
    return { other: i.maps.trainings.get("t2").completedBy || null, focused: document.activeElement === box, connected: box.isConnected, value: box.value }; })()`));
  // (the check round, F4) the workout on screen, due, while a box on it is typed in: it waits; once the box is left, it finishes
  await own("typingSame", () => p.evalJs(`(async () => { const i = window.__i, f = i.fns, ${TWO};
    __seed({ t: { date: then }, rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", setsDone: 3, done: true, weights: ["135", "135", "135"], repsDone: ["8", "8", "8"], loggedAt: last }, { id: "b", label: "2", name: "Leg curl", sets: 3, reps: "10" }] }); await __wait(300);
    const box = [...document.querySelectorAll("#rows input")].find((x) => x.getClientRects().length); if (!box) return { error: "no box" };
    box.focus(); await __wait(30); i.maps.dirty.clear();                  /* (nothing waiting to send: only the box being typed in holds it) */
    f.autoFinishPass(); const typing = i.maps.trainings.get("t1").completedBy || null;
    box.blur(); await __wait(50); i.maps.dirty.clear();                    /* (leaving the box saves it: as if that save had landed; a copy with changes still to send waits, F4) */
    f.autoFinishPass(); return { typing, after: i.maps.trainings.get("t1").completedBy || null }; })()`));
  return out;
});
