// Run by units-time-v391.test.js in its own process: check round 1's findings on the real page in headless Chrome (402 x 812, a finger), made-up
// people only. U-2: the swipe back's picture of her page kept after a tap under Time; U-3: 20 points between her Weights and the Time heading;
// U-4: a double tap on her Units & Time row changes nothing on the page that opens; U-5: a conversation opened from Units & Time comes back
// to it, then Settings. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INIT = `try { Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); } catch (_) {}`;   // the home-screen app: the edge swipe on
const AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" }, share: { state: "allow", at: "2026-11-30T18:01:00.000Z", by: "client" } };
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const touch = (type, pts) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
  const tapAt = async (pt) => { await touch("touchStart", [{ x: pt.x, y: pt.y, id: 1 }]); await sleep(40); await touch("touchEnd", []); await sleep(350); };
  const tap = async (sel) => { const pt = await ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (pt) await tapAt(pt); return !!pt; };
  const out = {};
  // U-2: her page, its workout, Back, Settings, Units & Time, a tap under Time (the row ticked, then the other), Back, the edge swipe to her page
  for (const pick of ["12", "24"]) {
    await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: true, view: "client", t: { time: "17:30" }, c: { trainerPhone: "+1 555 0101" } }); await __wait(600); return true;`);
    await tap("#vClient li[data-tid] button"); await sleep(700); const by = await ev("return __start(700);"), at = await ev("return i.get().view.name;"); await tap("#back"); await sleep(800); await tap("#meDisc"); await sleep(800);   // (v405: nothing logged: by its preview)
    await tap("#meUnits"); await sleep(700); await tap('#clockSeg [data-clock="' + pick + '"]'); await sleep(400);
    const stored = await ev(`return localStorage.getItem("fiala.clock");`);
    await tap("#back"); await sleep(900);
    await touch("touchStart", [{ x: 8, y: 450, id: 1 }]); await sleep(30);
    for (let k = 1; k <= 6; k++) { await touch("touchMove", [{ x: 8 + k * 25, y: 450, id: 1 }]); await sleep(25); }
    const under = await ev(`const u = document.querySelector(".swipe-under"); if (!u) return "no swipe"; const b = u.querySelector("body"); return !!b;`);
    await touch("touchEnd", []); await sleep(900);
    out["u2_" + pick] = { by, at, stored, under };
  }
  // U-3: the gap between her Weights card and the Time heading
  await ev(`__seed({ client: true, view: "training" }); await __wait(300); fns.showUnitsTime(); await __wait(300); return true;`);
  out.u3 = await ev(`return Math.round($("utClockHead").getBoundingClientRect().top - $("meUnitSeg").getBoundingClientRect().bottom);`);
  // U-4: a double tap on her row, 120 ms apart, Settings scrolled so a tick row comes under the finger
  for (const y of [358, 225]) {
    await ev(`localStorage.removeItem("fiala.clock"); (await import("/app/util.js")).setClockPick(null); __seed({ client: true, view: "client", t: { time: "17:30" } }); await __wait(500); $("meDisc").click(); await __wait(700); window.scrollTo(0, ${y}); await __wait(300); return true;`);
    const pt = await ev(`const r = $("meUnits").getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };`);
    await touch("touchStart", [{ x: pt.x, y: pt.y, id: 1 }]); await sleep(40); await touch("touchEnd", []); await sleep(120);
    await touch("touchStart", [{ x: pt.x, y: pt.y, id: 2 }]); await sleep(40); await touch("touchEnd", []); await sleep(600);
    out["u4_" + y] = await ev(`return { open: fns.settingsPage().open, stored: localStorage.getItem("fiala.clock"), unit: maps.clients.get("c1").unit, queued: !!(maps.pendingProfile.get("c1") && maps.pendingProfile.get("c1").has("unit")) };`);
  }
  // U-5: her coach's answer opened from the banner over Units & Time, then Back twice
  const where = () => ev(`const h = document.querySelector("main > section:not([hidden]) h1"); return (fns.settingsPage().open || i.get().view.name) + " [" + ((h && h.textContent) || "").trim().slice(0, 30) + "]";`);
  await ev(`__seed({ client: true, view: "client", c: { choices: ${JSON.stringify(AG)} } }); const t1 = maps.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
    fns.forceSwipe(true); i.set({ syncedOnce: true }); fns.render(); await __wait(250); fns.bnNews(); await __wait(100); fns.showSettings(); await __wait(300); $("meUnits").click(); await __wait(600); return true;`);
  const page = await where();
  await ev(`const t1 = maps.trainings.get("t1"); t1.rows[0].answers = [...(t1.rows[0].answers || []), { id: "a" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), text: "Yes, that is deep enough." }];
    fns.bnNews(); await __wait(400); fns.bnExpand(); await __wait(500); $("mbGo").click(); await __wait(900); return true;`);
  const backs = []; for (let k = 0; k < 2; k++) { await ev(`const b = $("back"); if (b && !b.hidden) b.click(); await __wait(900); return true;`); backs.push(await where()); }
  out.u5 = { page, backs };
  return out;
}, { width: 402, height: 812, scale: 1, mobile: true, touch: true, init: INIT });
