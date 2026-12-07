// v358's check round 2 (R2-1): on a Mac (a wheel, no touch screen), a wheel over a row of the coach's Notifications scrolls the list; measured on the
// real page in headless Chrome, 30 notifications. Round 1's rule (B8) sat before the sheets' own none, which weighs the same, so it lost: 0 scrolled.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (let k = 1; k <= 10; k++) maps.clients.set("c" + k, { id: "c" + k, name: "Client " + String(k).padStart(2, "0"), unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    const R = (id, posts) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts });
    for (let k = 1; k <= 30; k++) maps.trainings.set("t" + k, { id: "t" + k, clientId: "c" + (((k - 1) % 10) + 1), title: "Legs " + k, date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
      rows: [R("r" + k, [{ id: "p" + k, at: new Date(Date.now() - k * 61e3).toISOString(), by: "client", text: "Message " + k + " about the squat depth" }])] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); fns.openInbox(); return true; })()`);
  await sleep(900);
  const out = {
    tall: await p.evalJs(`(() => { const b = document.getElementById("inboxBody"); return b.scrollHeight > b.clientHeight + 200; })()`),
    styles: await p.evalJs(`(() => { const g = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).overscrollBehaviorY : null; }; return [g("#inboxList"), g("#inboxList .ib-row"), g("#inboxList .ib-name")]; })()`),
    scroller: await p.evalJs(`getComputedStyle(document.getElementById("inboxBody")).overscrollBehaviorY`),
  };
  const pt = await p.evalJs(`(() => { const e = document.querySelectorAll("#inboxList .ib-name")[2].getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; })()`);
  for (let k = 0; k < 5; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt[0], y: pt[1], deltaX: 0, deltaY: 120 }); await sleep(80); }
  await sleep(700);
  out.scrolled = await p.evalJs(`document.getElementById("inboxBody").scrollTop`);
  return out;
}, { width: 1280, height: 800, scale: 2, mobile: false, touch: false });
