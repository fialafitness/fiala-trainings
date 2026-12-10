// Run by notes-v367-r3.test.js in its own process: v367's check round 3 (the parent folder's checks-v316/v367/findings-r3/R3.txt), on a 402-point phone
// in headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async ({ view = "training", title = "Upper body", rows = null } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view, t: { title }, c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX }, { id: "noten00004", at: at(4), text: "Low energy today, slept 5 hours.", workout: W }] } }, rows: rows || [{ id: "a", label: "1", name: "Back squat" }, { id: "b", label: "2", name: "Leg curl" }] });
      await __wait(250); return true; };
    window.__type = (s) => { const b = document.getElementById("cNotes"); b.value = s; b.dispatchEvent(new Event("input", { bubbles: true })); return true; };
    window.__st = () => { const bt = document.getElementById("barThread"); return { view: __i.get().view.name, from: __i.get().view.from || null, note: !document.getElementById("vNote").hidden, pill: bt.hidden ? null : [document.getElementById("btName").textContent, document.getElementById("btSub").textContent.replace(/ \\u00b7 .*$/, "")], label: document.getElementById("backLabel").textContent, notes: !document.getElementById("vCoachNotes").hidden }; };
    window.__coachNote = async (re) => { __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); [...document.querySelectorAll("#noteList button.co-row")].find((x) => re.test(x.textContent)).click(); await __wait(500); return true; };
    window.__leave = async () => { for (let k = 0; k < 4 && (!document.getElementById("vNote").hidden || !document.getElementById("vCoachNotes").hidden); k++) { document.getElementById("back").click(); await __wait(400); } if (__i.fns.closePosts) __i.fns.closePosts(); await __wait(200); return true; };
    window.__menuRows = async () => { document.getElementById("tMore").click(); await __wait(500); const r = [...document.querySelectorAll("#whenPop .wopt")].map((b) => b.textContent.trim()); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(400); return r; };
    return true; })()`);

  // R3-1: a note from Coaching, its words all deleted, then Done: its name in the bar still opens the workout; Back lands on Notes
  await own("donePill", async () => {
    const r = {};
    for (const [k, re] of [["ex", /Lower back/], ["whole", /Low energy/]]) {
      await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __coachNote(${re}); __type(""); await __wait(150); document.getElementById("noteSave").click(); await __wait(300); return true; })()`);
      const before = await p.evalJs(`__st()`);
      await p.evalJs(`(async () => { document.getElementById("barThread").click(); await __wait(600); return true; })()`); const on = await p.evalJs(`__st()`);
      await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(600); return true; })()`); r[k] = { before: before.pill, on, back: await p.evalJs(`__st()`) }; await p.evalJs(`__leave()`);
    }
    return r; });

  // R3-2: the bar names the exercise as its card is called now (a swap, a new name), the workout's title and day as they are now; the stored name once the card is gone
  await own("names", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); const t = __i.maps.trainings.get("t1"); t.rows[0].name = "Goblet squat"; t.title = "Lower body"; await __coachNote(/Lower back/); return true; })()`);
    const r = { renamed: (await p.evalJs(`__st()`)).pill, aria: await p.evalJs(`document.getElementById("barThread").getAttribute("aria-label")`) }; await p.evalJs(`__leave()`);
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); const t = __i.maps.trainings.get("t1"); t.rows = t.rows.filter((x) => x.id !== "a"); await __coachNote(/Lower back/); return true; })()`);
    r.cardGone = (await p.evalJs(`__st()`)).pill; await p.evalJs(`__leave()`); return r; });

  // R3-3: on a workout opened from a note, the note gone meanwhile (deleted on his other device): Back names Notes and the swipe back's picture is Notes'; the note kept: "Note"
  await own("goneBack", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __coachNote(/Lower back/); document.getElementById("barThread").click(); await __wait(600); return true; })()`);
    const r = { kept: { label: (await p.evalJs(`__st()`)).label, key: await p.evalJs(`__i.fns.backKey()`) } };
    await p.evalJs(`(async () => { const c = __i.maps.clients.get("c1"); c.notes = { log: c.notes.log.filter((x) => x.id !== "noten00001") }; __i.set({ renderedTraining: null }); __i.fns.render(); await __wait(400); return true; })()`);
    r.gone = { label: (await p.evalJs(`__st()`)).label, key: await p.evalJs(`__i.fns.backKey()`) };
    await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(600); return true; })()`); r.back = await p.evalJs(`__st()`); await p.evalJs(`__leave()`); return r; });

  // R3-4: no Add Note on a workout with nothing in it yet; one with a name or an exercise has it
  await own("empty", async () => {
    await p.evalJs(`__notesSeed({ title: "", rows: [] })`); const r = { empty: await p.evalJs(`__menuRows()`) };
    await p.evalJs(`__notesSeed({ title: "Legs", rows: [] })`); r.named = await p.evalJs(`__menuRows()`);
    await p.evalJs(`__notesSeed({ title: "" })`); r.withExercise = await p.evalJs(`__menuRows()`); return r; });
  return out;
}, { width: 402, height: 874, scale: 2 });
