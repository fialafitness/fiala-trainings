// Run by push-v398-r6.test.js in its own process: v398's check round 6 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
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
  const queuedFor = (echo) => `{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1${echo ? ', id: (fns.notifWaitNow() || {}).id' : ""} }, error: null }`;
  await ev(`window.__arrived = null; fns.pushHooks.arrived = () => window.__arrived; fns.pushWait.came = 1500; fns.pushWait.lead = 200; fns.pushWait.room = 1300; return true;`);   // 20 s and 5 s shortened to 1.5 s and 0.2 s
  // the stand-in function echoes the test's number as the real one does (round 6, M3): its answer made at the moment of the call
  await ev(`const inv = fns.pushHooks.sb.functions.invoke; fns.pushHooks.sb.functions.invoke = (name, o) => { if (o && o.body && /^test/.test(o.body.kind) && window.__echo !== undefined) { window.__invoke = { data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1, ...(window.__echo ? { id: o.body.id } : {}) }, error: null }; } return inv(name, o); }; return true;`);
  const tapTest = async () => { await sleep(1100); await tap("#notifTest"); };
  const noteNow = () => ev(`const w = fns.notifWaitNow(); window.__arrived = w ? { id: w.id, at: Date.now() - 5 } : null; return !!w;`);
  const message = () => ev(`const w = fns.notifWaitNow(); navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: w ? w.id : "none" } })); await __wait(200); return true;`);

  // L1, M2: "No alert came" said, then the alert comes after all (a slow push service): its note turns the words
  await fresh(); await tap("#notifOn"); await sleep(500); await ev(`window.__echo = true; return true;`);
  await tapTest(); await sleep(400); out.queued = await page();
  await sleep(1900); out.missedFirst = await page();
  await setHidden(true); await noteNow(); await setHidden(false); await sleep(300); out.lateNote = await page();   // the alert came while the phone was locked
  // the same with the worker's message on a page left open (his Mac)
  await tapTest(); await sleep(400); await sleep(1900); out.missedAgain = await page(); await message(); out.lateMessage = await page();

  // L2, M1: the answer read while the phone was locked, no alert yet: back from the lock, no order to lock: checking, then the verdict
  await ev(`window.__invokeDelay = 700; return true;`);
  await tapTest(); await setHidden(true); await sleep(1600); await setHidden(false); await sleep(100); out.unlockChecking = await page();   // the answer read while locked (a lock: since round 21 a hide under 1.5 s is a brief look away, judged at its return); unlocked once the alert is due (the function has sent it), before its time is up (back before it is due, the order to lock again: round 11, W1, X1)
  await sleep(1500); out.unlockVerdict = await page(); await ev(`window.__invokeDelay = 0; return true;`);

  // L3, M4: the worker said it came while the answer was still out, and the answer then stalled: "The alert came.", not "Couldn't send"
  await ev(`window.__invokeDelay = 6000; fns.pushWait.net = 1500; return true;`);
  await tapTest(); await sleep(300); await message(); await sleep(1800); out.cameDuringStall = await page();
  await ev(`window.__invokeDelay = 0; fns.pushWait.net = 20000; return true;`); await sleep(5000);
  // an unsure answer (offline) listened for: the alert noted later turns it
  await ev(`window.__echo = undefined; window.__invoke = { data: null, error: { name: "FunctionsFetchError", message: "x", context: new TypeError("Failed to fetch") } }; Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); return true;`);
  await tapTest(); await sleep(500); out.offline = await page(); await message(); out.offlineCame = await page();
  await ev(`Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true }); return true;`);

  // M3: an older copy of the function (no number echoed, none in its alert): its own words, never "No alert came"
  await ev(`window.__echo = false; window.__noEcho = true; return true;`);
  await tapTest(); await sleep(500); out.oldFn = await page(); await sleep(1900); out.oldFnLater = await page();

  // L4: a device holding an address with no record of whose (a give-up cut short, Off's that failed): the next look gives it up, the record kept until it is
  await seed("mia@example.com"); await ev(`window.__echo = undefined; window.__noEcho = false; window.__perm = "granted"; window.__held = window.__mkSub(); localStorage.removeItem(${JSON.stringify(MARK)}); window.__log.splice(0); await fns.notifLook(); await __wait(200); return true;`);
  out.noRecord = await page();
  // another sign-in's address whose give-up fails: the record kept, so the next look tries again
  await ev(`window.__held = window.__mkSub(); const h = window.__held, un = h.unsubscribe; h.unsubscribe = function () { window.__log.push("unsubscribe failed"); return Promise.resolve(false); }; localStorage.setItem(${JSON.stringify(MARK)}, JSON.stringify({ ep: h.endpoint, who: "coach@example.com", saved: true })); window.__log.splice(0); await fns.notifLook(); await __wait(200); window.__unsubAgain = () => { h.unsubscribe = un; }; return true;`);
  out.failedGiveUp = await page();
  await ev(`window.__unsubAgain(); window.__log.splice(0); await fns.notifLook(); await __wait(200); return true;`); out.retriedGiveUp = await page();
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
