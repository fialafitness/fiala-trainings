// Run by push-v398-r14.test.js in its own process: v398's check round 14 (25 Dec 2026, two reviewers) on the real page in headless Chrome,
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

  // AC1: "Not saved on the server yet" (the first save failed), then Send and a lock at once; the save's answer held through a lock of more than
  // five minutes (made so by moving the tap back), the ask then goes out on screen: the order to lock, never "No alert yet" at once, and its alert heard
  await reset(); await fresh(); await ev(`window.__rpcErr = { push_save: { message: "boom", code: "XX000" } }; return true;`); await tap("#notifOn"); await sleep(700);
  out.ac1Foot = (await page()).foot;
  await ev(`window.__rpcErr = {}; window.__rpcDelay = { push_save: 2600 }; window.__invoke = ${queued}; window.__invokeDelay = 0; return true;`);
  await tapTest(); await setHidden(true); await sleep(1500); await ev(`const w = fns.notifWaitNow(); if (w) w.tapAt -= 360000; return true;`);
  await setHidden(false); await sleep(1100); out.ac1 = await said(); out.ac1Wait = await waiting();
  { const t = await waitNow(); if (t) await messageFor(t.id); } await sleep(200); out.ac1Came = await said();
  await ev(`window.__rpcDelay = {}; return true;`);

  // AC2: a dead line: the ask lost, the look with no answer at all, a 2 s lock during it long over at its end, then the sign-in's own read
  // fails on screen: the connection's words, never an order to lock nor "off and on"
  await allow(lost);
  await ev(`const inv = fns.pushHooks.sb.functions.invoke; window.__inv = inv; fns.pushHooks.sb.functions.invoke = (name, o) => (o && o.body && o.body.kind === "look" ? new Promise(() => {}) : inv(name, o)); window.__userErr = { message: "Load failed" }; return true;`);
  await tapTest(); await setHidden(true); await sleep(2000); await setHidden(false); await sleep(4600); out.ac2 = await said();
  await ev(`fns.pushHooks.sb.functions.invoke = window.__inv; window.__userErr = null; return true;`);
  // AD1: "Not saved on the server yet", then Send while the data service refuses (push_save answers 503): the server's words, not the connection's
  await reset(); await fresh(); await ev(`window.__rpcErr = { push_save: { message: "boom", code: "XX000" } }; return true;`); await tap("#notifOn"); await sleep(700);
  await ev(`const rpc = fns.pushHooks.sb.rpc; window.__rpc0 = rpc; fns.pushHooks.sb.rpc = (name, args) => (name === "push_save" ? Promise.resolve({ data: null, error: { message: "Service Unavailable", code: "" }, status: 503 }) : rpc(name, args)); window.__rpcErr = {}; window.__invoke = ${queued}; return true;`);
  await tapTest(); await sleep(400); out.ad1 = await said(); out.ad1Wait = await waiting();
  await ev(`fns.pushHooks.sb.rpc = window.__rpc0; return true;`);

  // AD2: a second test queued while the first's alert is still coming (a weak line): on his iPhone the first's alert, landing during the second's
  // "Sending…" or after its answer, ends nothing; the order stands; locked as told, the second's own alert: "The alert came."; on his Mac any alert counts
  await allow(queued); await tapTest(); await sleep(200); let a1 = await waitNow();
  await ev(`window.__invokeDelay = 1500; return true;`); await tapTest(); await sleep(300); await messageFor(a1.id);   // the first's alert during the second's "Sending…"
  await sleep(1500); out.ad2Sending = await said(); const a2 = await waitNow(); await ev(`window.__invokeDelay = 0; return true;`);
  await setHidden(true); await sleep(400); await noteFor(a2.id); await sleep(500); await setHidden(false); await sleep(300); out.ad2Came = await said();
  await allow(queued); await tapTest(); await sleep(200); a1 = await waitNow(); await tapTest(); await sleep(300); await messageFor(a1.id); await sleep(200); out.ad2After = await said();
  await asMac(true); await allow(queued); await tapTest(); await sleep(200); a1 = await waitNow(); await tapTest(); await sleep(300); await messageFor(a1.id); await sleep(200); out.ad2Mac = await said(); await asMac(false);
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
