// Run by push-v398-r5.test.js in its own process: v398's check round 5 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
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
  const queued = `{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1 }, error: null }`;
  await ev(`window.__arrived = null; fns.pushHooks.arrived = () => window.__arrived; fns.pushWait.came = 1500; fns.pushWait.lead = 200; fns.pushWait.room = 1300; return true;`);   // the worker's note, as the app reads it; the 20 s and the function's 5 s shortened to 1.5 s and 0.2 s
  const test = async () => { await sleep(1100); await tap("#notifTest"); await sleep(400); return ev(`const w = fns.notifWaitNow(); return w ? w.id : null;`); };

  // J1, K1, J2: queued, the phone locked, the alert comes (the worker notes its number), unlocked: "The alert came."
  await fresh(); await tap("#notifOn"); await sleep(500);
  await ev(`window.__invoke = ${queued}; return true;`);
  const id1 = await test(); out.id1 = id1;
  out.idSent = await ev(`return window.__log.filter((l) => l.startsWith("invoke push ")).map((l) => JSON.parse(l.slice(12)).body.id);`);
  out.queuedWords = (await page()).said;
  await setHidden(true); await ev(`window.__arrived = { id: ${JSON.stringify(id1)}, at: Date.now() }; return true;`); await sleep(300); await setHidden(false); await sleep(300);
  out.came = await page();
  // queued, the phone locked, no alert comes (gone, refused, busy: the function's answer reaches only its logs): unlocked after the wait, the words say what to do
  const id2 = await test(); await ev(`window.__arrived = null; return true;`);
  await setHidden(true); await sleep(1800); await setHidden(false); await sleep(400); out.missed = await page();
  // unlocked before the wait is over: the plain words wait, then say
  await ev(`fns.pushWait.room = 4000; return true;`);   // since round 23 (AU4) a lock is a hide of more than a moment: the lock 1.95 s, the alert's time 4.2 s for room
  const id3 = await test(); await setHidden(true); await sleep(1800); await setHidden(false); await sleep(200); out.early = await page(); await sleep(2500); out.earlyLater = await page();
  await ev(`fns.pushWait.room = 1300; return true;`);
  // a page left open (his Mac): the worker's message comes at once
  const id4 = await test(); await ev(`navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: ${JSON.stringify("x")} } })); await __wait(100); return true;`); out.otherId = await page();   // another test's number: nothing
  await ev(`const w = fns.notifWaitNow(); navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: w ? w.id : "none" } })); await __wait(200); return true;`); out.message = await page();
  // Off while it is awaited: nothing said about it later
  const id5 = await test(); await tap("#notifOn"); await sleep(300); await sleep(1700); out.offWait = await page();
  // the full suite (24 Dec 2026): a sign-out with no alerts allowed on this device waits for nothing
  await seed(); await ev(`localStorage.removeItem(${JSON.stringify(MARK)}); window.__held = null; return true;`);
  out.plainSignOut = await ev(`const t0 = performance.now(); await fns.signOut(); return Math.round(performance.now() - t0);`);
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
