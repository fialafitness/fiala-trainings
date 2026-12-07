// v358's check round 7 (R7-1): the swipe back FROM a workout opened from a notification's conversation (the exercise's name in its bar) TO that
// conversation, on a 375-point iPhone with Messages in the bar (a client with a phone number): the workout's bar has the round home circle aside by
// CSS alone, so the swipe must count it as absent and fade the conversation's circle in (it popped in as the page landed). Real touch events in
// headless Chrome on the real page: the finger held mid-swipe, then let go. Args: width, "phone" or "none".
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 375), PHONE = process.argv[3] === "phone";
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); fns.forceSwipe(true); fns.dropShots(); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c3", { id: "c3", name: "Sam Rivera", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] }${PHONE ? ', phone: "+1 555 0100"' : ""} });
    const rows = []; for (let k = 1; k <= 4; k++) rows.push({ id: "rd" + k, label: String(k), name: "Exercise " + k, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [],
      posts: k === 1 ? [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Knee felt off" }] : [] });
    maps.trainings.set("td", { id: "td", clientId: "c3", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`);
  await sleep(300);
  await p.evalJs(`(async () => { const f = window.__i.fns; f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "note")); await __wait(700); document.getElementById("barThread").click(); await __wait(800); return 1; })()`);
  const onWorkout = await p.evalJs(`(() => { const h = document.getElementById("barHome"); return { view: window.__i.get().view.name, home: !h.hidden && getComputedStyle(h).display !== "none" }; })()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 40, y: 600 }] });
  for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 40 + k * 15, y: 600 }] }); await sleep(16); }
  const held = await p.evalJs(`window.__i.fns.swipeState()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(900);
  const landed = await p.evalJs(`(() => ({ page: window.__i.fns.settingsPage().open, home: !document.getElementById("barHome").hidden && getComputedStyle(document.getElementById("barHome")).display !== "none" }))()`);
  return { W, phone: PHONE, onWorkout, held: held ? { on: held.on, glassIn: held.glassIn } : null, landed };
}, { width: W, height: 874, scale: 2 });
