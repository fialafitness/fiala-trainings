// Run by push-v398-r16.test.js in its own process: v398's check round 16 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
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
  const messageFor = (id) => ev(`navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "push-test", id: ${JSON.stringify(id)}, at: Date.now() - 5 } })); await __wait(200); return true;`);   // the worker: an alert shown, the page in front
  const noteFor = (id) => ev(`window.__arrived = { id: ${JSON.stringify(id)}, at: Date.now() - 5 }; return true;`);   // the worker's note: an alert shown while the page was away
  await ev(`window.__arrived = null; fns.pushHooks.arrived = () => window.__arrived; fns.pushWait.lead = 2000; fns.pushWait.room = 2000; return true;`);   // the function's 5 s and the alert's 5 s of way, shortened to 2 s each
  const tapTest = async () => { await sleep(1100); await tap("#notifTest"); };
  const said = async () => (await page()).said;
  const waitNow = () => ev(`const w = fns.notifWaitNow(); return w ? { id: w.id, ids: w.ids.slice(), done: w.done } : null;`);
  const reset = () => ev(`fns.pushGone(); window.__arrived = null; await __wait(150); return true;`);
  const asMac = async (on) => { await setUA(on ? UA.mac : UA.iphone); await p.send("Emulation.setTouchEmulationEnabled", on ? { enabled: false, maxTouchPoints: 1 } : { enabled: true, maxTouchPoints: 5 }); };
  const queued = `{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1 }, error: null }`;
  const soon = `{ data: null, error: { message: "too soon", context: { status: 429 } } }`;
  const lost = `{ data: null, error: { message: "Load failed" } }`;
  const allow = async (invoke) => { await reset(); await fresh(); await tap("#notifOn"); await sleep(500); await ev(`window.__invoke = ${invoke}; return true;`); };

  const waiting = () => ev(`return !!fns.notifWaitNow();`);
  const doneNow = async () => { const t = await waitNow(); return t ? t.done : null; };

  // AG2: test 2's answer lost (the look there: the hedged order), test 1's alert set aside in front; at test 2's time it is said and test 2
  // still listens; locked, its own alert rings (the worker's note alone, its message lost): "The alert came." at the unlock
  await allow(queued); await tapTest(); await sleep(200); const a1 = await waitNow();
  await ev(`window.__invoke = ${lost}; return true;`); await tapTest(); await sleep(400); const a2 = await waitNow();
  await messageFor(a1.id); await sleep(4700); out.ag2Time = await said(); out.ag2Done = await doneNow();
  await setHidden(true); await sleep(400); await noteFor(a2.id); await sleep(500); await setHidden(false); await sleep(300); out.ag2 = await said();

  // AG2 on round 14's AD2 road: test 2 queued at test 1's order, test 1's alert in front, test 2's time passes; locked, test 2's own alert (its
  // message heard while the page is away): "The alert came."
  await allow(queued); await tapTest(); await sleep(200); const b1 = await waitNow(); await tapTest(); await sleep(300); const b2 = await waitNow();
  await messageFor(b1.id); await sleep(4700); out.ag2qTime = await said();
  await setHidden(true); await sleep(400); await messageFor(b2.id); await sleep(300); await setHidden(false); await sleep(300); out.ag2q = await said();

  // the same, its own alert in front instead: the same words, the test settled
  await allow(queued); await tapTest(); await sleep(200); const f1 = await waitNow(); await tapTest(); await sleep(300); const f2 = await waitNow();
  await messageFor(f1.id); await sleep(4700); await messageFor(f2.id); await sleep(200); out.ag2Front = await said(); out.ag2FrontDone = await doneNow();

  // AG2: Back and Notifications again once the earlier alert is said keep its words while the test still listens; locked, its own alert
  await allow(queued); await tapTest(); await sleep(200); const c1 = await waitNow(); await tapTest(); await sleep(300); const c2 = await waitNow();
  await messageFor(c1.id); await sleep(4700); await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(450); out.ag2Back = await said();
  await setHidden(true); await sleep(400); await noteFor(c2.id); await sleep(500); await setHidden(false); await sleep(300); out.ag2BackCame = await said();

  // AG3: test 2 queued at test 1's order, its time passes with nothing ("No alert yet"); test 1's alert then lands in front: said at once;
  // locked, test 2's own alert: "The alert came."
  await allow(queued); await tapTest(); await sleep(200); const d1 = await waitNow(); await tapTest(); await sleep(300); const d2 = await waitNow();
  await sleep(4700); out.ag3Late = await said();
  await messageFor(d1.id); await sleep(200); out.ag3 = await said();
  await setHidden(true); await sleep(400); await noteFor(d2.id); await sleep(500); await setHidden(false); await sleep(300); out.ag3Came = await said();
  out.ids = [a1, a2, b1, b2, f1, f2, c1, c2, d1, d2].every((t) => t && t.id);
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
