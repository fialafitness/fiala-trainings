// v381: the Congratulations screen's Message and Back to workouts, on the real page in headless Chrome (chrome-page.js), run by cele-back.test.js in a
// process of its own. A workout finished in his app (a client with a phone), the screen up; then a real tap on Message (its sms: link kept from
// opening here by a listener of this probe's, after the app's own) or on Back to workouts. Args: "msg" or "back", the tab the client's page had
// ("workouts" or "notes"), and the press: "one" (a tap), "dbl-touch" (two taps 150 ms apart, a phone, her next workouts planned, no package: Up next
// under the button) or "dbl-mouse" (a double click, a Mac window, a package: the week's chips under it). A double press then waits and taps the
// same spot once more (past the 350 ms the app eats a second press for), which shows the spot opens something (so the eaten press would have).
// Prints where the app is, what it keeps for a reopen (the page and the tab it would open on) and, for a double press, what each press did.
// "finish" (check round 2) double presses Finish workout instead (all five exercises done, so it finishes at once), the page scrolled so the press
// lands where Message (a phone) or Back to workouts (a Mac) then comes up; then the same spot once more, past the 350 ms.
// (v384) In a Mac window the week strip (Monday first) has this week's Thursday under the screen's buttons, so a double click's seed keeps a
// workout on that day: with none there, the later click made a new workout and the test failed on Fridays, Saturdays and Mondays (v382 too).
// Made-up people only.
import { runScene } from "./chrome-page.js";
const HOW = process.argv[2] || "msg", TAB = process.argv[3] || "workouts", MODE = process.argv[4] || "one", MOUSE = MODE === "dbl-mouse", DBL = MODE !== "one";
const OPTS = MOUSE ? { width: 1280, height: 800, scale: 1, mobile: false, touch: false } : { width: 402, height: 874, scale: 2 };
async function finishScene(p, sleep) {
  const seed = `(() => { const { fns } = window.__i, day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
    __seed({ view: "training", c: { phone: "+1 555 0100", plan: { id: "pk", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-30) } }, t: { inPerson: true },
      rows: [1, 2, 3, 4, 5].map((n) => ({ id: "r" + n, label: String(n), name: "Squat " + n, sets: 3, setsDone: 3, done: true })) }); return true; })()`;
  await p.evalJs(seed); await sleep(400);
  await p.evalJs(`(() => { window.__i.fns.setFinished(true); return true; })()`); await sleep(400);   // a dry run: where the screen's button comes up
  const tb = await p.evalJs(`__box(document.getElementById(${JSON.stringify(MOUSE ? "celeBack" : "celeMsg")}))`);
  await p.evalJs(`(() => { document.getElementById("celeBack").click(); return true; })()`); await sleep(300);
  await p.evalJs(seed); await sleep(400);
  const x = tb.x + tb.w / 2, y = tb.y + tb.h / 2;
  await p.evalJs(`(() => { document.body.style.paddingBottom = "600px"; const r = document.getElementById("finishBtn").getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - ${y}); return true; })()`); await sleep(300);   // (v395: room under Finish workout to scroll it there, Skip workout no longer under it)
  const aligned = await p.evalJs(`(() => { const el = document.elementFromPoint(${x}, ${y}); return !!el && !!el.closest("#finishBtn") && document.getElementById("finishBtn").textContent.trim() === "Finish Workout"; })()`);
  await p.evalJs(`(() => { window.__opened = []; document.getElementById("celeMsg").addEventListener("click", (e) => { window.__opened.push(e.defaultPrevented ? "prevented" : document.getElementById("celeMsg").getAttribute("href")); e.preventDefault(); }); return true; })()`);
  const tap = async () => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const click = async (n) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: n }); await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: n }); };
  const state = `({ cele: !document.getElementById("vCelebrate").hidden, view: window.__i.get().view.name, done: !!(window.__i.maps.trainings.get("t1") || {}).completedAt, opened: window.__opened.slice() })`;
  if (MOUSE) { await click(1); await sleep(150); await click(2); } else { await tap(); await sleep(150); await tap(); }
  await sleep(700);
  const after = await p.evalJs(state);
  if (MOUSE) await click(1); else await tap();   // the same spot once more, past the 350 ms: the screen's button there takes it
  await sleep(700);
  const later = await p.evalJs(state);
  return { how: HOW, mode: MODE, at: { x, y }, aligned, after, later };
}
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  if (HOW === "finish") return finishScene(p, sleep);
  const seed = `(() => { const i = window.__i, { fns, maps } = i, day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
    __seed({ view: "training", c: { phone: "+1 555 0100", ...(${MOUSE} ? { plan: { id: "pk", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-30) } } : {}) }, t: { inPerson: true } });
    if (${DBL}) { const R = (id) => ({ id, label: "1", name: "Squat", sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
      for (let n = 0; n < 4; n++) { const d = day(-3 * (n + 1)); maps.trainings.set("p" + n, { id: "p" + n, clientId: "c1", title: "Past " + n, date: d, createdAt: day(-40) + "T10:00:00.000Z", completedAt: new Date(d + "T10:00:00").toISOString(), skippedAt: null, inPerson: true, rows: [{ ...R("rp" + n), setsDone: 3, done: true }] }); }
      for (const [id, k, title] of [["u1", 1, "Lower body"], ["u2", 2, "Upper body B"], ["u3", 4, "Full body"], ["u4", 6, "Conditioning"], ["u5", 8, "Lower body B"]]) maps.trainings.set(id, { id, clientId: "c1", title, date: day(k), createdAt: day(-1) + "T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: true, rows: [R("r" + id)] });
      if (${MOUSE}) { const thu = day(3 - (new Date().getDay() + 6) % 7), at = [...maps.trainings.values()].some((t) => t.clientId === "c1" && t.date === thu); if (!at) { const t = maps.trainings.get(thu < day(0) ? "p0" : "u3"); t.date = thu; if (t.completedAt) t.completedAt = new Date(thu + "T10:00:00").toISOString(); } } }
    i.set({ tab: ${JSON.stringify(TAB)}, renderedTraining: null }); localStorage.setItem("fiala.trainings.tab", JSON.stringify(${JSON.stringify(TAB)})); fns.render(); return true; })()`;
  await p.evalJs(seed);
  await sleep(400);
  await p.evalJs(`(() => { window.__i.fns.setFinished(true); return true; })()`); await sleep(500);
  const before = await p.evalJs(`({ cele: !document.getElementById("vCelebrate").hidden, msg: !document.getElementById("celeMsg").hidden, href: document.getElementById("celeMsg").getAttribute("href"), view: window.__i.get().view.name })`);
  await p.evalJs(`(() => { window.__opened = []; document.getElementById("celeMsg").addEventListener("click", (e) => { window.__opened.push(e.defaultPrevented ? "prevented" : document.getElementById("celeMsg").getAttribute("href")); e.preventDefault(); }); return true; })()`);
  const b = await p.evalJs(`__box(document.getElementById(${JSON.stringify(HOW === "msg" ? "celeMsg" : "celeBack")}))`);
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  const tap = async () => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const click = async (n) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: n }); await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: n }); };
  const state = `(() => { const i = window.__i, v = i.get().view, kept = JSON.parse(localStorage.getItem("fiala.trainings.view") || "null"), keptTab = JSON.parse(localStorage.getItem("fiala.trainings.tab") || "null");
    return { cele: !document.getElementById("vCelebrate").hidden, view: v.name, id: v.id || null, tab: i.get().tab, kept: kept && kept.name, keptId: kept && kept.id, keptTab,
      todayShown: document.getElementById("vClient").dataset.tab === "workouts" && document.getElementById("weekView").getClientRects().length > 0, opened: window.__opened.slice(),
      sheets: [...document.querySelectorAll(".sheet-bg")].filter((s) => !s.hidden).map((s) => s.id), workouts: i.maps.trainings.size }; })()`;
  if (!DBL) { await tap(); await sleep(600); return { how: HOW, tab: TAB, mode: MODE, before, after: await p.evalJs(state) }; }
  if (MOUSE) { await click(1); await sleep(150); await click(2); } else { await tap(); await sleep(150); await tap(); }
  await sleep(700);
  const after = await p.evalJs(state);
  if (MOUSE) await click(1); else await tap();   // the same spot once more, well past the eaten press's 350 ms: it opens what lies there
  await sleep(700);
  const later = await p.evalJs(state);
  return { how: HOW, tab: TAB, mode: MODE, at: { x, y }, before, after, later };
}, OPTS);
