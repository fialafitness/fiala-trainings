// Run by push-v398-r7.test.js in its own process: v398's check round 7 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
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
  await ev(`window.__arrived = null; fns.pushHooks.arrived = () => window.__arrived; fns.pushWait.lead = 300; fns.pushWait.room = 2000; return true;`);   // the function's 5 s shortened to 0.3 s: the alert's own time is then the ask's moment + 2.3 s
  const tapTest = async () => { await sleep(1100); await tap("#notifTest"); };
  const noteNow = () => ev(`const w = fns.notifWaitNow(); window.__arrived = w ? { id: w.id, at: Date.now() - 5 } : null; return !!w;`);
  const message = () => ev(`const w = fns.notifWaitNow(); navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: w ? w.id : "none", at: Date.now() } })); await __wait(200); return true;`);
  const said = async () => (await page()).said;
  const queued = `{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1 }, error: null }`;

  // N2, P6: the first save of an address never saved takes 3 s: the alert's time counts from the ask after it, so no "No alert yet" before it
  await fresh(); await ev(`window.__rpcErr = { push_save: { message: "Load failed" } }; return true;`); await tap("#notifOn"); await sleep(500);
  await ev(`window.__rpcErr = {}; window.__rpcDelay = { push_save: 3000 }; window.__invoke = ${queued}; return true;`);
  await tapTest(); await sleep(3300); out.slowSaveAsked = await said();   // asked just now
  await sleep(1200); out.slowSaveBefore = await said(); await sleep(1600); out.slowSaveAfter = await said(); await ev(`window.__rpcDelay = {}; return true;`);

  // N6, P1: unlocked before the alert's time: the order to lock stands until then, then "No alert yet"; the note later: "The alert came."
  await ev(`fns.pushWait.room = 4000; return true;`);   // since round 23 (AU4) a lock is a hide of more than a moment: the lock 1.75 s, the alert's time 4.3 s for room
  await tapTest(); await sleep(300); await setHidden(true); await sleep(1600); await setHidden(false); out.earlyUnlock = await said();
  await sleep(2600); out.earlyLater = await said();
  await setHidden(true); await noteNow(); await setHidden(false); await sleep(300); out.earlyCame = await said();
  await ev(`fns.pushWait.room = 2000; return true;`);

  // P2: his Mac shows the alert while the page is in front: "The alert came." (no phone to lock)
  await setUA(UA.mac); await p.send("Emulation.setTouchEmulationEnabled", { enabled: false, maxTouchPoints: 1 });
  await tapTest(); await sleep(400); await message(); out.macCame = await said();
  await setUA(UA.iphone); await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });

  // P7: the worker says it came while the answer is still out: the words at once, and the late answer changes nothing
  await ev(`window.__invokeDelay = 2500; return true;`);
  await tapTest(); await sleep(300); await setHidden(true); await message(); await setHidden(false); out.cameWhileSending = await said(); out.testingThen = await ev(`return fns.notifState().testing;`);
  await sleep(2600); out.cameAfterAnswer = await said(); await ev(`window.__invokeDelay = 0; return true;`);

  // P5: a tap within the 5 s pace (429): nothing sent for it, said so; the lost first ask's alert (the browser's resend) still heard
  await ev(`window.__invoke = { data: null, error: { message: "too soon", context: { status: 429 } } }; return true;`);
  await tapTest(); await sleep(400); out.soon = await said(); await setHidden(true); await message(); await setHidden(false); out.soonCame = await said();
  await ev(`window.__invoke = ${queued}; return true;`);

  // N3: the phone locked during the look (the first answer lost, the function asked again): the lock's words, not "Couldn't reach the push function"
  await ev(`window.__invoke = { data: null, error: { name: "FunctionsFetchError", message: "x", context: new TypeError("Failed to fetch") } }; window.__look = window.__invoke; window.__userErr = null; return true;`);
  await ev(`const inv = fns.pushHooks.sb.functions.invoke; window.__slowLook = inv; fns.pushHooks.sb.functions.invoke = (name, o) => (o && o.body && o.body.kind === "look" ? new Promise((r) => setTimeout(() => r(inv(name, o)), 2200)) : inv(name, o)); return true;`);
  await tapTest(); await sleep(200); await setHidden(true); await sleep(2600); await setHidden(false); await sleep(8500); out.lockDuringLook = await said();   // read once the look sent at the unlock (2.2 s here) and its one more, 1.5 s on (round 19, AN1), are back: the verdict waits for them (round 18, AK2)
  await ev(`fns.pushHooks.sb.functions.invoke = window.__slowLook; window.__look = null; window.__invoke = ${queued}; return true;`);

  // N5: a test five minutes old is forgotten: the page opened again shows its plain words, and nothing comes back by itself at a later unlock
  await tapTest(); await sleep(400); await ev(`const w = fns.notifWaitNow(); if (w) { w.tapAt -= 360000; if (w.asked) w.asked -= 360000; } return true;`);
  await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(400); await setHidden(true); await setHidden(false); await sleep(400);
  out.forgotten = await said(); out.forgottenWait = await ev(`return !!fns.notifWaitNow();`);

  // N1: Allow while a look gives up an address with no record: shown off at once; Allow waits for the give-up; the new address keeps its record
  await seed(); await ev(`window.__perm = "granted"; window.__held = window.__mkSub(); localStorage.removeItem(${JSON.stringify(MARK)}); const h = window.__held, un = h.unsubscribe; h.unsubscribe = function () { window.__log.push("unsubscribe slow"); return new Promise((r) => setTimeout(() => { un.call(h); r(true); }, 1200)); }; window.__log.splice(0); return true;`);
  await toNotif(); out.lookingOff = await page();
  await tap("#notifOn"); await sleep(1800); out.allowAfterGiveUp = await page();

  // N4: Off whose give-up fails, then Sign out: the record (off) says an address is still here, so the sign-out drops it and gives it up
  await ev(`const h = window.__held; if (h) { const un = h.unsubscribe; h.unsubscribe = function () { window.__log.push("unsubscribe failed"); return Promise.resolve(false); }; window.__restore = () => { h.unsubscribe = un; }; } return true;`);
  await tap("#notifOn"); await sleep(600); out.offFailed = await page();
  await ev(`window.__restore && window.__restore(); window.__log.splice(0); await fns.signOut(); await __wait(500); return true;`); out.signOutAfter = await page();
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
