// Run by push-v398-r3.test.js in its own process: v398's check round 3 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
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

  const sent = { data: { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }, error: null };
  await ev(`if (fns.pushWait) fns.pushWait.room = 500; return true;`);   // the alert's way after the function's 5 s shortened (round 8)
  const setHidden = (h) => ev(`Object.defineProperty(document, "visibilityState", { configurable: true, get: () => ${h ? '"hidden"' : '"visible"'} }); document.dispatchEvent(new Event("visibilitychange")); await __wait(150); return true;`);

  // E1: a test on its way, the page opened again (Back, then Notifications): its answer comes, and the button takes the next tap
  await fresh(); await tap("#notifOn"); await sleep(500);
  await ev(`window.__invoke = ${JSON.stringify(sent)}; window.__invokeDelay = 3500; window.__log.splice(0); return true;`);
  await tap("#notifTest"); await sleep(150); await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(400);
  out.reopenSending = await page(); await sleep(3200); out.reopenAnswer = await page();
  await ev(`window.__invokeDelay = 0; return true;`); await sleep(1100); await tap("#notifTest"); await sleep(400); out.reopenNext = await page();
  // the page put away and back on screen while it is on its way (the visibility redraw's look hands over a new object)
  await ev(`window.__invokeDelay = 3000; return true;`); await sleep(1100);
  await tap("#notifTest"); await sleep(150); await setHidden(true); await setHidden(false);
  await sleep(3400); out.backAnswer = await page(); await ev(`window.__invokeDelay = 0; return true;`);
  // allowed with no signal (the test saves first), the page back on screen during that save: the test is still sent
  await fresh(); await ev(`window.__rpcErr = { push_save: { message: "Load failed" } }; return true;`); await tap("#notifOn"); await sleep(500);
  await ev(`window.__rpcErr = {}; window.__rpcDelay = { push_save: 1200 }; window.__log.splice(0); return true;`);
  await tap("#notifTest"); await sleep(150); await setHidden(true); await setHidden(false);
  await sleep(2200); out.presaveBack = await page(); await ev(`window.__rpcDelay = {}; return true;`);

  // E3: "Couldn't sign out" after the server dropped this device, and its address cannot be saved again: the page says not saved
  await fresh(); await tap("#notifOn"); await sleep(500);
  await ev(`window.__rpcErr = { push_save: { message: "Load failed" } }; i.set({ sb: { auth: { signOut: async () => ({ error: Object.assign(new Error("Failed to fetch"), { name: "AuthRetryableFetchError" }) }) } } }); localStorage.setItem("sb-umurkxqswcjmubeucrzw-auth-token", JSON.stringify({ access_token: "made-up" })); window.__log.splice(0); return true;`);
  await ev(`await fns.signOut(); await __wait(700); return true;`);
  await ev(`for (const b of document.querySelectorAll("button")) { if (b.getClientRects().length && b.textContent.trim() === "OK") { b.click(); break; } } await __wait(400); i.set({ sb: null }); localStorage.removeItem("sb-umurkxqswcjmubeucrzw-auth-token"); fns.showNotif(); await __wait(500); return true;`);
  out.stayUnsaved = await page(); await ev(`window.__rpcErr = {}; return true;`);

  // F1: the function not deployed (or under another name): the platform's 404 comes with no CORS headers, so the library gives a fetch error with no status
  await fresh(); await tap("#notifOn"); await sleep(500);
  const fetchError = `{ data: null, error: { name: "FunctionsFetchError", message: "Failed to send a request to the Edge Function", context: new TypeError("Failed to fetch") } }`;
  await ev(`window.__invoke = ${fetchError}; window.__look = ${fetchError}; window.__log.splice(0); return true;`);   // the look too: no function there
  await tap("#notifTest"); await sleep(500); out.notDeployed = await page();
  // the same error with the device offline: the connection's words
  await ev(`Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); return true;`); await sleep(1100);
  await tap("#notifTest"); await sleep(500); out.offlineTest = await page();
  await ev(`Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true }); window.__invoke = ${JSON.stringify(sent)}; window.__look = null; return true;`);

  // the lock: the answer cut short while the page was put away reads as such, not "Couldn't send" (and not "not set up")
  await ev(`window.__invoke = ${fetchError}; window.__invokeDelay = 2400; return true;`); await sleep(1100);   // the answer comes while the page has been put away for 2 s
  await tap("#notifTest"); await setHidden(true); await sleep(2600); await setHidden(false); await sleep(200); out.lockedFetch = await page();
  await ev(`window.__invoke = ${JSON.stringify(sent)}; window.__invokeDelay = 6000; fns.pushWait.net = 2500; return true;`);   // no answer within the app's own wait (2.5 s here), the page put away all along
  await sleep(1100); await tap("#notifTest"); await setHidden(true); await sleep(3000); await setHidden(false); await sleep(200); out.lockedSlow = await page();
  await ev(`window.__invokeDelay = 0; fns.pushWait.net = 20000; return true;`); await sleep(3500);   // the late answer lands on a test long given up: nothing changes
  out.lockedSlowLater = await page();

  // F2: the server's rules not there at Allow, then put there: the words go once the address is saved; opened again before, the same words
  await fresh(); await ev(`window.__rpcErr = { push_save: { code: "PGRST202", message: "Could not find the function" } }; return true;`);
  await tap("#notifOn"); await sleep(500); out.rulesMissing = await page();
  await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(500); out.rulesMissingAgain = await page();
  await ev(`window.__rpcErr = {}; return true;`); await setHidden(true); await setHidden(false); await sleep(500); out.rulesThere = await page();

  // E2: a browser that writes its keys with base64 padding: saved without it
  await fresh(); await ev(`window.__padded = true; const mk = window.__mkSub; window.__mkSub = () => { const s = mk(); const j = s.toJSON; s.toJSON = function () { const o = j.call(this); o.keys = { p256dh: o.keys.p256dh + "=", auth: o.keys.auth + "==" }; return o; }; return s; }; return true;`);
  await tap("#notifOn"); await sleep(500); out.padded = await page();
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
