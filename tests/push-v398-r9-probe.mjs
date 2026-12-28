// Run by push-v398-r9.test.js in its own process: v398's check round 9 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only; the browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), each
// getSubscription and subscribe handing over a new object, as a browser does (round 3, E1). Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = {
  iphone: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1", platform: "iPhone" },
  mac: { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", platform: "MacIntel" },
};
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); };
  const mid = (sel, scroll = true) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; ${scroll ? `el.scrollIntoView({ block: "center" });` : ""} const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const setUA = (u) => p.send("Emulation.setUserAgentOverride", { userAgent: u.userAgent, platform: u.platform });
  await setUA(UA.iphone);
  const out = {};
  // the stand-ins (as push-v398-r1-probe.mjs), and per rule a delay (__rpcDelay = { push_save: ms }) and an error (__rpcErr = { push_save: {...} })
  await ev(`window.__perm = "default"; window.__answer = "granted"; window.__log = []; window.__subs = 0; window.__held = null; window.__hang = {}; window.__invokeDelay = 0; window.__rpcDelay = {}; window.__rpcErr = {};
    window.Notification = class { static get permission() { return window.__perm; } static requestPermission() { window.__log.push("ask"); window.__perm = window.__answer; return Promise.resolve(window.__perm); } };
    window.__wrap = (h) => (h ? { endpoint: h.endpoint, toJSON: () => h.toJSON(), unsubscribe: () => h.unsubscribe() } : null);   /* a new object each time, as a browser hands over (check round 3, E1) */
    window.__mkSub = () => { const n = ++window.__subs; return { endpoint: "https://web.push.apple.com/made-up-" + n, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }; }, unsubscribe() { window.__log.push("unsubscribe " + this.endpoint); if (window.__held === this) window.__held = null; return Promise.resolve(true); } }; };
    window.__reg = { pushManager: { getSubscription: () => Promise.resolve(window.__wrap(window.__held)), subscribe: () => { window.__log.push("subscribe"); if (window.__perm === "default") { window.__log.push("ask"); window.__perm = window.__answer; } if (window.__perm !== "granted") return Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" })); window.__held = window.__held || window.__mkSub(); return Promise.resolve(window.__wrap(window.__held)); } } };
    window.__here = true; window.__invoke = { data: { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }, error: null };
    fns.pushHooks.here = () => window.__here; fns.pushHooks.reg = () => (window.__here ? window.__reg : null);
    fns.pushHooks.sb = { auth: { getUser: () => Promise.resolve(window.__userErr ? { data: null, error: window.__userErr } : { data: { user: { id: "u1" } }, error: null }) }, rpc: (name, args) => { const a = { data: null, error: window.__rpcErr[name] || null }, ms = window.__rpcDelay[name] || 0; return new Promise((r) => setTimeout(() => { window.__log.push("answered " + name + " " + JSON.stringify(args)); r(a); }, ms)); },
      functions: { invoke: (name, o) => { if (o && o.body && o.body.kind === "look") { window.__log.push("look"); return Promise.resolve(window.__look || { data: null, error: { message: "unknown", context: { status: 400 } } }); } window.__log.push("invoke " + name + " " + JSON.stringify(o)); const a0 = window.__invoke, a = a0 && a0.data && a0.data.queued && a0.data.id === undefined && !window.__noEcho ? { ...a0, data: { ...a0.data, id: o && o.body && o.body.id } } : a0; return window.__invokeDelay ? new Promise((r) => setTimeout(() => r(a), window.__invokeDelay)) : Promise.resolve(a); } } };
    return true;`);
  const MARK = await ev(`return fns.PUSH_MARK || "fiala.push.saved";`);
  const seed = (email = "coach@example.com") => ev(`__seed({ client: false, view: "clients", c: { trainerPhone: "+1 555 0101" } }); i.set({ view: { name: "clients" }, renderedTraining: null, sessionEmail: ${JSON.stringify(email)} }); fns.render(); await __wait(500); return true;`);
  const toNotif = async () => { await ev(`$("settingsBtn").click(); await __wait(600); window.scrollTo(0, 0); return true;`); await tap("#setNotif"); await sleep(450); };
  const page = () => ev(`const sw = $("notifOn"), s = fns.notifState(); return { checked: sw.getAttribute("aria-checked"), disabled: sw.getAttribute("aria-disabled"), busy: sw.getAttribute("aria-busy"), foot: $("notifFoot").textContent, more: !$("notifMore").hidden, said: $("notifSaid").textContent,
    held: window.__held ? window.__held.endpoint : null, mark: JSON.parse(localStorage.getItem(${JSON.stringify(MARK)}) || "null"), sub: s.sub ? s.sub.endpoint : null, saved: s.saved, testing: s.testing, log: window.__log.splice(0) };`);
  const fresh = async (email) => { await seed(email); await ev(`window.__perm = "default"; window.__answer = "granted"; window.__held = null; window.__rpcDelay = {}; window.__rpcErr = {}; window.__invokeDelay = 0; window.__log.splice(0); return true;`); await toNotif(); };

  const setHidden = (h) => ev(`Object.defineProperty(document, "visibilityState", { configurable: true, get: () => ${h ? '"hidden"' : '"visible"'} }); document.dispatchEvent(new Event("visibilitychange")); await __wait(150); return true;`);
  await ev(`window.__arrived = null; fns.pushHooks.arrived = () => window.__arrived; fns.pushWait.lead = 1500; fns.pushWait.room = 1500; return true;`);   // the function's 5 s and the alert's 5 s of way, shortened to 1.5 s each
  const tapTest = async () => { await sleep(1100); await tap("#notifTest"); };
  const said = async () => (await page()).said;
  const queued = `{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1 }, error: null }`;
  const soon = `{ data: null, error: { message: "too soon", context: { status: 429 } } }`;

  // T1: a test older than five minutes is settled before it is forgotten: never "Lock your iPhone now" for good after a long lock
  await fresh(); await tap("#notifOn"); await sleep(500); await ev(`window.__invoke = ${queued}; return true;`);
  await tapTest(); await sleep(300); out.longLockBefore = await said();
  await ev(`const w = fns.notifWaitNow(); if (w) { w.tapAt -= 310000; if (w.asked) w.asked -= 310000; w.base -= 310000; } return true;`);
  await setHidden(true); await setHidden(false); await sleep(400); out.longLockAfter = await said(); out.longLockWait = await ev(`return !!fns.notifWaitNow();`);

  // S2: locked as told and back before the alert's time: no order to lock again ("Checking…"), then "No alert yet" once its time has passed
  await tapTest(); await sleep(300); out.lockOrder = await said(); await setHidden(true); await sleep(1500); await setHidden(false); await sleep(100); out.backDue = await said();   // back once the function has sent it (round 10, U4: before that the order to lock stands, push-v398-r10); the lock 1.65 s, more than a moment (round 23, AU4)
  await sleep(1600); out.backLater = await said();

  // S1, T2: a 429 (his tap's first ask lost and resent by the browser, or a second tap): an alert likely on its way: on a phone, the order to lock
  await ev(`window.__invoke = ${soon}; return true;`); await tapTest(); await sleep(300); out.soonPhone = await said();
  await setHidden(true); await sleep(1500); await setHidden(false); await sleep(100); out.soonBack = await said();   // back once it is due (the lock 1.65 s, more than a moment: round 23, AU4)
  await ev(`window.__invoke = ${queued}; return true;`);
  await setUA(UA.mac); await p.send("Emulation.setTouchEmulationEnabled", { enabled: false, maxTouchPoints: 1 });
  await ev(`window.__invoke = ${soon}; return true;`); await tapTest(); await sleep(300); out.soonMac = await said();
  await setUA(UA.iphone); await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 }); await ev(`window.__invoke = ${queued}; return true;`);

  // S5: allowed with no signal; the test's first save fails while the phone is locked: never asked, so nothing awaited (no "No alert yet", no reload held)
  await fresh(); await ev(`window.__rpcErr = { push_save: { message: "Load failed" } }; return true;`); await tap("#notifOn"); await sleep(500);
  await ev(`window.__rpcDelay = { push_save: 2000 }; return true;`);
  await tapTest(); await sleep(100); await setHidden(true); await sleep(2400); await setHidden(false); await sleep(400);
  out.saveFailedLocked = await said(); out.saveFailedWait = await ev(`return !!fns.notifWaitNow();`); await sleep(3500); out.saveFailedLater = await said();
  await ev(`window.__rpcErr = {}; window.__rpcDelay = {}; return true;`);

  // S4: Off whose give-up takes longer than the page's own wait, then Allow: the address still being given up is never taken back
  await fresh(); await tap("#notifOn"); await sleep(600);
  await ev(`fns.pushWait.net = 800; const h = window.__held, un = h.unsubscribe; h.unsubscribe = function () { window.__log.push("unsubscribe slow"); return new Promise((r) => setTimeout(() => { un.call(h); r(true); }, 2500)); }; return true;`);
  await tap("#notifOn"); await sleep(1300); await tap("#notifOn"); await sleep(700); out.allowDuringGiveUp = await page();
  await sleep(1500); await tap("#notifOn"); await sleep(700); out.allowAfterGiveUp = await page(); await ev(`fns.pushWait.net = 20000; return true;`);
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
