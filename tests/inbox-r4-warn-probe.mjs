// v358's check round 4 (R4-1): a finished workout opened from the coach's Notifications on a 384-499-point phone (his 402 iPhone), the home circle and
// the Coach | Client switch in the bar: a warning that has nowhere else to show ("Not saved on this device · free up space") is drawn, the home circle
// stepping aside; with no warning the home circle stays and "Saved" is not drawn; after a page over it and Back the warning is back (round 5). Measured on
// the real page in headless Chrome.
import { runScene } from "./chrome-page.js";
const W = Number(process.argv[2] || 402);
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i;
    __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c3", { id: "c3", name: "Sam Rivera", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] } });
    maps.trainings.set("td", { id: "td", clientId: "c3", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 30e3).toISOString(), completedBy: "client", skippedAt: null,
      rows: [{ id: "rd1", label: "1", name: "Bench press", sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, tab: "workouts" }); fns.render(); return true; })()`);
  await sleep(300);
  await p.evalJs(`(async () => { const f = window.__i.fns; f.openInbox(); await __wait(400); f.inboxTap(f.inboxItems().find((x) => x.k === "done")); await __wait(500); return true; })()`);
  const read = `(() => { const s = document.getElementById("status"), cs = getComputedStyle(s), r = s.getBoundingClientRect(), h = document.getElementById("barHome"), v = document.getElementById("viewSeg").getBoundingClientRect();
    return { text: s.textContent, err: s.classList.contains("err"), home: !h.hidden && getComputedStyle(h).display !== "none", drawn: cs.visibility !== "hidden" && r.width > 0, whole: s.scrollWidth <= s.clientWidth + 1, clear: Math.round(v.left - r.right) }; })()`;
  const calm = await p.evalJs(`(() => { window.__i.fns.setStatus(); return ${read}; })()`);
  const full = await p.evalJs(`(async () => {   /* a phone that stays full: every write to the device refused (localStorage and the database), so no save clears the mark */
    Storage.prototype.setItem = function () { throw new DOMException("full", "QuotaExceededError"); };
    IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = function () { throw new DOMException("full", "QuotaExceededError"); };
    await __wait(700);   /* (round 5's note) a device write already out when the phone filled lands first: it worked, and would clear the mark set before it */
    window.__i.set({ deviceFull: true }); try { await window.__i.fns.localBackend.save(); } catch (_) {} await __wait(300); window.__i.fns.setStatus(); await __wait(100); return ${read}; })()`);
  // (round 5, R5-1) a page over the workout (Health & safety, from her limits note) blanks the bar's words; Back brings the warning back with them, and
  // the home circle steps aside only while there are words (it went with a blank status, nothing in its place, until the next sync)
  const sub = await p.evalJs(`(async () => { const f = window.__i.fns; const opened = f.showSub("safety", false); await __wait(300); const on = ${read}; await f.goBackNow(); await __wait(400); return { opened, on, back: ${read} }; })()`);
  // (round 5, R5-2) the bar the swipe back brings in for this workout, a warning up: its home circle aside, as the page will show it (so the live one fades
  // out as the warning fades in); with no warning it stays
  const copyFull = await p.evalJs(`(() => { const b = window.__i.fns.barCopy("training/td"); const h = b && b.querySelector("#barHome"); return h ? h.hidden : null; })()`);
  const blank = await p.evalJs(`(async () => { const s = document.getElementById("status"); s.textContent = ""; await __wait(50); return ${read}; })()`);
  const copyCalm = await p.evalJs(`(() => { const st = document.getElementById("status"); st.className = ""; st.textContent = ""; const b = window.__i.fns.barCopy("training/td"); const h = b && b.querySelector("#barHome"); return h ? h.hidden : null; })()`);
  return { W, calm, full, sub, blank, copyFull, copyCalm };
}, { width: W, height: 900, scale: 3 });
