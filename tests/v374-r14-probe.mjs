// Run by v374-r14.test.js: v374's check round 14 in the real page (headless Chrome, real touch swipes from the left edge), made-up people. N-1:
// the swipe back's pictures of the settings pages over the Clients page (Catalog, Exercises), which hold nothing of a child, stay when a parent's
// Agree for that child lands. Jane Smith (an adult client) is Mia's (9) parent; Mia waits for Jane's answer. He opens Catalog, Exercises, then
// Bench press from the Clients page; Jane agrees in her own app; he swipes back to Exercises, then to Catalog.
import { openPage, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const p = await openPage({ width: 402, height: 874 }); let out = {};
try {
  await p.evalJs(PAGE_HELPERS);
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  async function swipe() {
    const y = await p.evalJs(`(() => { const NO = "#calView, #week, #weekView, #dpGrid, .tr-chips, .kb-chips, .grip, .sugg, input, textarea, select, [contenteditable], li.swipe-row.swiped, .hd-col, .view-seg, #clPins";
      for (let y = 220; y < 800; y += 40) { const el = document.elementFromPoint(12, y); if (el && !el.closest(NO) && !el.closest("header") && !el.closest("#dock")) return y; } return 0; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 12, y }] });
    for (let k = 1; k <= 12; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 12 + k * 14, y }] }); await sleep(16); }
    await sleep(60);
    const held = await p.evalJs(`(() => { const sh = document.querySelector(".swipe-under .nav-shot") || document.querySelector(".swipe-under"); return sh ? { secs: [...sh.querySelectorAll("section")].filter((c) => c.parentElement === sh).map((c) => c.id), text: (sh.innerText || sh.textContent || "").replace(/\\s+/g, " ").slice(0, 120) } : null; })()`);
    for (let k = 13; k <= 26; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 12 + k * 14, y }] }); await sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1000);
    const landed = await p.evalJs(`(() => { const v = window.__i.get().view, s = window.__i.fns.settingsPage(); return { view: v.name + "/" + (v.id || ""), page: s.open }; })()`);
    return { y, held, landed };
  }
  await ev(`const Y = new Date().getFullYear();
    __seed({ view: "clients", c: { name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+1 555 0100", birthday: (Y - 40) + "-02-02", notes: { log: [] } }, t: { title: "Upper body" } });
    maps.clients.set("mia", { id: "mia", name: "Mia Smith", first: "Mia", last: "Smith", email: "", phone: "", birthday: (Y - 9) + "-05-05", parent: { id: "c1" }, notes: { log: [] }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-06-01T10:00:00.000Z", by: "coach" }] } });
    maps.clients.get("c1").kids = [{ id: "mia", first: "Mia" }];
    i.set({ view: { name: "clients" }, renderedTraining: null, syncedOnce: true, tab: "workouts" }); fns.render(); await __wait(200);
    fns.forceSwipe(true); fns.dropShots(); document.dispatchEvent(new Event("pointerdown")); return true;`);
  out.start = await ev(`return { miaCanPlan: fns.canPlan(maps.clients.get("mia")) };`);
  await ev(`$("catalogBtn").click(); await __wait(400); $("myExercises").click(); await __wait(400); fns.showExercise("Bench Press", "benchpress"); await __wait(500); return true;`);
  out.onExercise = await ev(`return { view: i.get().view, page: fns.settingsPage(), shots: fns.shotKeys() };`);
  await ev(`const m = maps.clients.get("mia"), at = new Date().toISOString(); m.choices.child = { state: "agreed", name: "Jane Smith", at, via: "app" }; m.choices.log.push({ kind: "child", answer: "agree", at, by: "parent", name: "Jane Smith", via: "app" }); fns.render(); await __wait(300); return true;`);
  out.agreed = await ev(`return { miaCanPlan: fns.canPlan(maps.clients.get("mia")), shots: fns.shotKeys() };`);
  out.swipeToExercises = await swipe();
  out.swipeToCatalog = await swipe();
} catch (e) { out.error = String((e && e.message) || e).slice(0, 800); }
finally { p.close(); }
console.log(JSON.stringify(out)); process.exit(0);
