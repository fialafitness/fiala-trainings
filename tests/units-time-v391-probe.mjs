// Run by units-time-v391.test.js in its own process: the real page (index.html, its CSS, the real app code) in headless Chrome at the owner's
// iPhone's home-screen size (402 x 812), made-up people only, driven by real touches where a finger would go. Prints one JSON line.
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); };
  const mid = (sel) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const out = {};
  const seed = (client) => ev(`__seed({ client: ${client}, view: "training", t: { time: "17:30" }, c: { trainerPhone: "+1 555 0101" } });
    i.set({ view: ${client} ? { name: "training", id: "t1" } : { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(500); return true;`);
  const toSettings = () => ev(`$("settingsBtn").click(); await __wait(600); return !$("vSettings").hidden;`);
  const rows = () => ev(`return [...$("vSettings").querySelectorAll("ul.settings-list > li")].filter((li) => li.getClientRects().length && li.closest("ul").getClientRects().length).map((li) => (li.querySelector("span") || li).textContent.trim()).filter((t) => !/^(Privacy|Email|Change password|Privacy Policy|Consumer Health Data Privacy Policy)$/.test(t));`);
  const page = () => ev(`const g = (id) => $(id).getAttribute("aria-checked"), c = (n) => $("clockSeg").querySelector('[data-clock="' + n + '"]').getAttribute("aria-checked"), u = (n) => $("meUnitSeg").querySelector('[data-unit="' + n + '"]').getAttribute("aria-checked");
    return { open: fns.settingsPage().open || null, title: $("vUnitsTime").querySelector("h1").textContent, weights: !!$("meUnitSeg").getClientRects().length, note: !!document.querySelector(".ut-note").getClientRects().length, lb: u("lb"), kg: u("kg"), c12: c("12"), c24: c("24"), ex12: $("clockEx12").textContent, ex24: $("clockEx24").textContent, back: $("backLabel").textContent, msg: !$("barMsg").hidden };`);
  // her app
  await ev(`localStorage.removeItem("fiala.clock"); return true;`);
  await seed(true); await toSettings();
  out.herRows = await rows(); out.herSettingsWeights = await ev(`return !!$("vSettings").querySelector("[data-unit]");`);
  await tap("#meUnits"); await sleep(300); out.herPage = await page();
  await tap('#meUnitSeg [data-unit="kg"]'); await sleep(300);
  out.herKg = await ev(`const u = (n) => $("meUnitSeg").querySelector('[data-unit="' + n + '"]').getAttribute("aria-checked"); return { unit: maps.clients.get("c1").unit, queued: !!(maps.pendingProfile.get("c1") && maps.pendingProfile.get("c1").has("unit")), lb: u("lb"), kg: u("kg") };`);
  await tap('#clockSeg [data-clock="24"]'); await sleep(300);
  out.her24 = await ev(`const c = (n) => $("clockSeg").querySelector('[data-clock="' + n + '"]').getAttribute("aria-checked"); return { stored: JSON.parse(localStorage.getItem("fiala.clock")), c12: c("12"), c24: c("24") };`);
  await tap("#back"); await sleep(600);
  out.herBack = await ev(`return { settings: !$("vSettings").hidden, open: fns.settingsPage().open || null };`);
  await seed(true); await sleep(300);
  out.herWorkout = await ev(`return { words: $("tTimeText").textContent };`);
  await tap("#tTime"); await sleep(600);
  Object.assign(out.herWorkout, await ev(`const cols = [...$("whenPop").querySelectorAll(".hd-col")]; const hrs = cols[0] ? [...cols[0].querySelectorAll("[data-v], .hd-it, li, div")].map((x) => x.textContent.trim()).filter((t) => /^\\d+$/.test(t)) : []; return { ampm: cols.length > 2, top: hrs.length ? hrs[hrs.length - 1] : null };`));
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(350); return true;`);
  // his app
  await seed(false); await toSettings(); out.hisRows = await rows();
  await tap("#setUnits"); await sleep(300);
  out.hisPage = await ev(`return { open: fns.settingsPage().open || null, weights: !!$("meUnitSeg").getClientRects().length, note: !!document.querySelector(".ut-note").getClientRects().length, c24: $("clockSeg").querySelector('[data-clock="24"]').getAttribute("aria-checked") };`);
  await tap('#clockSeg [data-clock="12"]'); await sleep(300);
  await tap("#back"); await sleep(500); await tap("#back"); await sleep(700);   /* Back to Settings, Back to the Clients page: drawn anew, in the clock just picked */
  out.hisHome = await ev(`return { clients: !$("vClients").hidden, open: fns.settingsPage().open || null };`);
  out.hisCircle = await ev(`const b = $("clPins").querySelector(".cl-pin small"); return b ? b.textContent : null;`);
  // a reload: the device's pick read before anything is drawn; a reload on the page lands back on it, ticked
  const reload = async () => { await p.send("Page.reload", {}); for (let k = 0; k < 100 && !(await p.evalJs("document.readyState === 'complete'").catch(() => false)); k++) await sleep(100);
    await p.evalJs("(async () => { const m = await import('/app/main.js?v=" + p.release + "'); window.__i = m.internals(); return true; })()");
    for (let k = 0; k < 100 && !(await p.evalJs("!!(window.__i && window.__i.get().backend)")); k++) await sleep(50); await sleep(400); await p.evalJs(PAGE_HELPERS); };
  const c24 = () => ev(`return $("clockSeg").querySelector('[data-clock="24"]').getAttribute("aria-checked");`);
  await ev(`localStorage.setItem("fiala.clock", JSON.stringify("24")); return true;`);
  await reload(); const words = await ev(`return fns.fmtTime("17:30");`);
  await seed(false); await toSettings(); await tap("#setUnits"); await sleep(300);
  await ev(`localStorage.setItem("fiala.clock", JSON.stringify("24")); return true;`); await reload();   /* (the harness's seed clears the device's store: put the pick back, as a phone keeps it) */
  await ev(`__seed({ client: false, view: "clients" }); await __wait(600); return true;`);   /* signed in again (the harness has no session): the first drawing lands back on the page left */
  out.reload = { words, open: await ev(`return fns.settingsPage().open || null;`), c24: await c24() };
  return out;
}, { width: 402, height: 812, scale: 1, mobile: true, touch: true });
