// v358's check round 6 (R6-1, R6-2): the bar the swipe back brings in for a workout opened from the coach's Notifications (barCopy, what the swipe fades
// in and out): its round home circle aside wherever index.html puts the workout's aside, so the swipe fades it out instead of carrying it through the
// slide and blinking it out at the landing: beside the switch at 370 points and less, at 381 and less beside Messages (a client with a phone number),
// and beside a warning at 384-519, the warning carried from a settings page that blanked the words (Health & safety, her limits note) on a full phone.
// Measured on the real page in headless Chrome. Args: width, "phone" or "none", "calm" or "full".
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 402), PHONE = process.argv[3] === "phone", FULL = process.argv[4] === "full";
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c3", { id: "c3", name: "Sam Rivera", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] }${PHONE ? ', phone: "+1 555 0100"' : ""} });
    maps.trainings.set("td", { id: "td", clientId: "c3", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 30e3).toISOString(), completedBy: "client", skippedAt: null,
      rows: [{ id: "rd1", label: "1", name: "Bench press", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`);
  await sleep(300);
  await p.evalJs(`(async () => { const f = window.__i.fns; f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "done")); await __wait(500); return true; })()`);
  if (FULL) await p.evalJs(`(async () => { Storage.prototype.setItem = function () { throw new DOMException("full", "QuotaExceededError"); };
    IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = function () { throw new DOMException("full", "QuotaExceededError"); };
    await __wait(700); window.__i.set({ deviceFull: true }); try { await window.__i.fns.localBackend.save(); } catch (_) {} await __wait(300); window.__i.fns.setStatus(); return true; })()`);
  const onWorkout = await p.evalJs(`(() => { const h = document.getElementById("barHome"); return { home: !h.hidden && getComputedStyle(h).display !== "none" }; })()`);
  const opened = await p.evalJs(`(async () => { const ok = window.__i.fns.showSub("safety", false); await __wait(300); return ok; })()`);
  const copy = await p.evalJs(`(() => { const b = window.__i.fns.barCopy("training/td"), h = b && b.querySelector("#barHome"), st = b && b.querySelector("#status"); return { homeHidden: h ? h.hidden : null, words: st ? st.textContent : null }; })()`);
  return { W, phone: PHONE, full: FULL, onWorkout, opened, copy };
}, { width: W, height: 874, scale: 3 });
