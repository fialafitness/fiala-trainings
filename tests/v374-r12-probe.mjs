// Run by v374-r12.test.js: v374's check round 12 in the real page (headless Chrome, real touch swipes from the left edge), made-up people. L-4:
// the swipe back's pictures of pages taken while Mia's record was open are dropped once it shuts. Mia (14, a parent linked, made a child at 11,
// her own app) has a workout today ("Upper body") and a 10-session package; he opens her page from the Clients list, then her card; her parent's
// late Don't Allow lands; he swipes back to her page, then to the Clients list: no picture shows her workouts or her Today circle.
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
    const held = await p.evalJs(`(() => { const sh = document.querySelector(".swipe-under .nav-shot") || document.querySelector(".swipe-under"); return sh ? { secs: [...sh.querySelectorAll("section")].filter((c) => c.parentElement === sh).map((c) => c.id), text: (sh.innerText || sh.textContent || "").replace(/\\s+/g, " ").slice(0, 400),
      upper: /Upper body/.test(sh.textContent || ""), plan: (sh.querySelector("#planCard") && !sh.querySelector("#planCard").hidden) ? (sh.querySelector("#planCard").textContent || "").replace(/\\s+/g, " ").slice(0, 80) : null, childCard: !!(sh.querySelector("#childCard") && !sh.querySelector("#childCard").hidden), pins: [...sh.querySelectorAll("#clPins .cl-pin")].map((b) => b.getAttribute("aria-label")) } : null; })()`);
    for (let k = 13; k <= 26; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 12 + k * 14, y }] }); await sleep(16); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1000);
    const landed = await p.evalJs(`(() => { const $ = (id) => document.getElementById(id), v = window.__i.get().view; return { view: v.name + "/" + (v.id || ""), page: window.__i.fns.settingsPage().open || null, childCard: !$("childCard").hidden && $("childCard").getClientRects().length > 0, upperOnPage: /Upper body/.test(($("vClient").hidden ? "" : $("vClient").innerText) + ($("vClients").hidden ? "" : $("vClients").innerText)), pins: [...$("clPins").querySelectorAll(".cl-pin")].map((b) => b.getAttribute("aria-label")) }; })()`);
    return { y, held, landed };
  }
  await ev(`const Y = new Date().getFullYear();
    __seed({ view: "clients", c: { name: "Mia Smith", first: "Mia", last: "Smith", email: "mia@example.com", phone: "", birthday: (Y - 14) + "-01-15", dobAt: (Y - 3) + "-06-01T10:00:00.000Z", parent: { id: "pj" },
      plan: { id: "pk1", kind: "sessions", size: 10, name: "10 Sessions", startedOn: "2026-11-01" }, notes: { log: [] }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 3) + "-06-01T10:00:00.000Z", by: "coach" }] } } });
    maps.clients.set("pj", { id: "pj", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" });
    maps.trainings.set("t0", { id: "t0", clientId: "c1", title: "Lower body", date: fns.localIso(new Date(Date.now() - 864e5)), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 864e5).toISOString(), completedBy: "coach", inPerson: true, skippedAt: null, rows: [{ id: "z", label: "1", name: "Squat", sets: 3, reps: "8", weights: [40, 40, 40], repsDone: [8, 8, 8], setsDone: 3, done: true, alts: [] }] });
    i.set({ view: { name: "clients" }, renderedTraining: null, syncedOnce: true, tab: "workouts" }); fns.render(); await __wait(200);
    fns.forceSwipe(true); fns.dropShots(); document.dispatchEvent(new Event("pointerdown")); return true;`);
  out.clients = await ev(`return { pins: [...$("clPins").querySelectorAll(".cl-pin")].map((b) => b.getAttribute("aria-label")), row: ($("clientList").innerText || "").replace(/\\s+/g, " ").slice(0, 80) };`);
  await ev(`[...$("clPins").querySelectorAll(".cl-pin")][0].click(); await __wait(500); return true;`);
  out.herPage = await ev(`return { view: i.get().view, upper: /Upper body/.test($("vClient").innerText), plan: $("planCard").hidden ? null : ($("planCard").innerText || "").replace(/\\s+/g, " ").slice(0, 60) };`);
  await ev(`$("meDisc").click(); await __wait(500); return true;`);
  out.card = await ev(`return { page: fns.settingsPage().open, shots: fns.shotKeys(), backKey: fns.backKey() };`);
  await ev(`maps.clients.get("c1").choices.log.push({ kind: "child", answer: "decline", at: (new Date().getFullYear() - 2) + "-12-30T03:00:00.000Z", got: new Date().toISOString(), by: "parent", name: "Jane Smith", via: "app", late: true }); fns.render(); await __wait(300); return true;`);
  out.shut = await ev(`return { canPlan: fns.canPlan(maps.clients.get("c1")), page: fns.settingsPage().open };`);
  out.swipeToHerPage = await swipe();
  out.swipeToClients = await swipe();
} catch (e) { out.error = String((e && e.message) || e).slice(0, 800); }
finally { p.close(); }
console.log(JSON.stringify(out)); process.exit(0);
