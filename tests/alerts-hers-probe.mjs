// Run by alerts-hers.test.js, each part in its own process: the client's side of the phone alerts on the real page (index.html, its CSS, the real app
// code) in headless Chrome at an iPhone's home-screen size (402 x 812), made-up people only, real touches where a finger would go.
//   alerts-hers-probe.mjs page     Settings' row and the Notifications page: what the server says, the switches, the Alert menu, no signal
//   alerts-hers-probe.mjs kinds    each kind of alert tapped, from Workouts, from Coaching and from another workout, and Back
//   alerts-hers-probe.mjs states   over what was open: a sheet, a set's weight half typed, "Nice work", a closed page; whose alert it is
//   alerts-hers-probe.mjs tab      a phone that keeps the app's steps (Android's own Back, any browser's tab): that Back after each tap, wherever it was tapped
//   alerts-hers-probe.mjs closed   Fiala closed, away or signed out: the real sign-in library, a stand-in for the server, the page started by the tap
// The browser's push parts stand in through the app's own hooks (fns.pushHooks), so nothing leaves the computer. Prints one JSON line. SHOTS=<folder>
// also saves pictures of the page.
import { mkdirSync, writeFileSync } from "node:fs";
import { runScene, PAGE_HELPERS } from "./chrome-page.js";
import { hereZone } from "../app/model.js";
const PART = process.argv[2] || "page", SHOTS = process.env.SHOTS || ""; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
const HELPERS = `window.__ago = (min) => new Date(Date.now() - min * 60e3).toISOString();
  window.__day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); };
  window.__row = (id, label, name, x) => ({ id, label, name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...x });
  window.__work = (id, title, day, rows, x) => ({ id, clientId: "c1", title, date: day, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...x });
  window.__jane = (x) => ({ id: "c1", name: "Jane Smith", email: "jane@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", trainerPhone: "+1 555 0101", notes: { log: [] }, ...x });
  window.__works = () => [__work("t1", "Upper Body", __day(0), [__row("a1", "1", "Bench Press"), __row("a2", "2", "Row")], { time: "17:30" }),
    __work("t2", "Conditioning", __day(1), [__row("b1", "1", "Bike", { done: true, setsDone: 3, repsDone: ["8", "8", "8"] }), __row("b2", "2", "Rower")], { time: "09:00" }),
    __work("t3", "Lower Body", __day(-2), [__row("c1", "1", "Back Squat", { done: true, setsDone: 3, repsDone: ["8", "8", "8"] })], { completedAt: __ago(2900), completedBy: "client" }),
    __work("t4", "Full Body", __day(2), [__row("d1", "1", "Lat Pulldown", { posts: [{ id: "q1", at: __ago(90), by: "client", text: "Is this right?" }], answers: [{ id: "p1", at: __ago(3), text: "Great set." }] }), __row("d2", "2", "Leg Press", { clientNote: "Keep your heels down", clientNoteBy: "coach", clientNoteAt: __ago(5) })]),
    ...Array.from({ length: 24 }, (_, n) => __work("n" + n, "Day " + (n + 1), __day(3 + n), [__row("n" + n + "r", "1", "Squat")]))];
  window.__left = (x = {}, n = 3, more = 2) => __work("t5", "Upper Body", __day(0), [1, 2, 3, 4, 5, 6].map((k) => { const m = k <= n ? 4 : k === n + 1 ? more : 0; return __row("e" + k, String(k), "Exercise " + k, { sets: 4, setsDone: m, done: m === 4, repsDone: Array(m).fill("8"), weights: Array(m).fill("60"), ...(m ? { loggedAt: __ago(1) } : {}) }); }), x);
  window.__fresh = ({ view = null, tab = "workouts", coach = false, c = {}, more = [] } = {}) => { const i = window.__i, { fns, maps } = i; try { fns.leaveSettings(); } catch (_) {} __seed({ client: !coach, view: "client" }); maps.clients.clear(); maps.trainings.clear();
    maps.clients.set("c1", __jane(c)); for (const t of [...__works(), ...more]) maps.trainings.set(t.id, t);
    i.set({ sessionEmail: coach ? "coach@example.com" : "jane@example.com", view: view || (coach ? { name: "clients" } : { name: "client", id: "c1" }), renderedTraining: null, tab }); fns.render(); window.scrollTo(0, 0); return true; };
  window.__here = () => { const i = window.__i, $ = (id) => document.getElementById(id), g = i.get(), s = i.fns.settingsPage(), shown = (id) => { const e = $(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
    const lit = document.querySelector("#vClient li.flash"), r = lit && lit.getBoundingClientRect(), work = shown("vTraining"), cur = work ? document.querySelector("#rows .block:not(.done)") : null, fin = work && $("finishBtn").getClientRects().length ? $("finishBtn").getBoundingClientRect() : null;
    return { view: g.view.name + (g.view.id ? "/" + g.view.id : ""), tab: g.tab, page: s.open || "", sheet: [...document.querySelectorAll(".sheet-bg:not([hidden])")].map((x) => x.id).join(), y: Math.round(scrollY), asking: !!g.asking,
      up: [...document.querySelectorAll("section[id^=v]")].filter((x) => shown(x.id)).map((x) => x.id).join("+"), chat: shown("vPost") ? $("postThread").innerText.replace(/\\s+/g, " ").trim() : "", preview: shown("pvSheet") ? $("pvTitle").textContent : "", title: shown("vTraining") ? $("tTitle").value || $("tTitle").textContent : "",
      lit: lit ? { id: lit.dataset.tid, mid: Math.round(r.top + r.height / 2) } : null, end: Math.round(document.documentElement.scrollHeight - innerHeight - scrollY) <= 1,
      cur: cur ? [cur.dataset.key, Math.round(cur.getBoundingClientRect().top - document.querySelector("header").getBoundingClientRect().bottom)] : null, finish: fin ? [$("finishBtn").textContent.trim(), Math.round(fin.top), Math.round(fin.bottom)] : null }; };
  window.__look = async (ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms && !document.querySelector("#vClient li.flash")) await __wait(16); if (performance.now() - t0 < ms) await __wait(80); await __cardHome(); return __here(); };   /* what is there after ms, or a moment after a row is lit: read in the page, so a busy computer never comes back once the light is out */
  window.__n = 0; window.__tap = (open, back = 0) => window.__i.fns.alertIn({ open, at: Date.now() + (++window.__n) - back }); true`;
const K = { soon: { k: "soon", c: "c1", t: "t1" }, begun: { k: "soon", c: "c1", t: "t2" }, over: { k: "soon", c: "c1", t: "t3" }, say: { k: "say", c: "c1", t: "t4", r: "d1", p: "p1" }, card: { k: "say", c: "c1", t: "t4", r: "d2", p: null }, fresh: { k: "new", c: "c1", t: "n4" }, far: { k: "new", c: "c1", t: "n22" }, shift: { k: "shift", c: "c1", t: "n1" }, today: { k: "shift", c: "c1", t: "t1" }, pack: { k: "pack", c: "c1" }, left: { k: "left", c: "c1", t: "t5" } };
const tools = (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  const mid = (sel) => ev(`await __cardHome(); const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; const r0 = el.getBoundingClientRect(); if (r0.top < 60 || r0.bottom > innerHeight - 20) el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const here = () => ev(`await __cardHome(); return __here();`), fresh = (o = "{}") => ev(`return __fresh(${o});`);
  const alert = async (open, ms = 450) => ev(`__tap(${JSON.stringify(open)}); return __look(${ms});`);
  const shot = async (name) => { if (!SHOTS) return; await sleep(350); const r = await p.send("Page.captureScreenshot", { format: "png" }); writeFileSync(SHOTS + "/" + name + ".png", Buffer.from(r.result.data, "base64")); };
  // the browser's OWN Back, a mouse's back button, as a hand presses it (preview-first-v405-probe.mjs says why not history.back()); where the page is then, its place among the browser's steps and the app's own count of them
  const at = async () => { const place = async () => (await p.send("Page.getNavigationHistory")).result.currentIndex; try { await ev(`for (let k = 0; k < 60 && (history.state ? history.state.fiala : 0) !== fns.navState().depth; k++) await __wait(50); return true;`); return { ...(await here()), depth: await ev(`return fns.navState().depth;`), place: await place() }; } catch (_) { return { view: "out of the app", place: await place() }; } };
  const press = async () => { await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 200, y: 300, button: "back", buttons: 0, clickCount: 1 }); await sleep(450); return at(); };
  return { ev, tap, tapAt, here, fresh, alert, shot, at, press, back: async () => { await tap("#back"); return here(); } };
};
// a browser with push (its question answered Allow at the first tap), the worker's registration, and a server that keeps the switches as alerts.sql does
const PUSH = `window.__perm = "default"; window.__log = []; window.__held = null; window.__n0 = 0;
  window.Notification = class { static get permission() { return window.__perm; } static requestPermission() { window.__perm = "granted"; return Promise.resolve("granted"); } };
  window.__mk = () => { const n = ++window.__n0, ep = "https://web.push.apple.com/made-up-" + n; return { endpoint: ep, toJSON: () => ({ endpoint: ep, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }), unsubscribe: () => { window.__held = null; return Promise.resolve(true); } }; };
  window.__reg = { pushManager: { getSubscription: () => Promise.resolve(window.__held), subscribe: () => { window.__perm = "granted"; window.__held = window.__held || window.__mk(); return Promise.resolve(window.__held); } } };
  window.__srv = { set: { soon: true, lead: 60, left: true, new: true, say: true, pack: true }, err: null, hold: null };
  fns.pushHooks.here = () => true; fns.pushHooks.reg = () => window.__reg; fns.pushHooks.open = () => Promise.resolve(null);
  fns.pushHooks.sb = { auth: { getUser: () => Promise.resolve({ data: { user: { id: "u1" } }, error: null }) }, functions: { invoke: () => Promise.resolve({ data: null, error: null }) },
    rpc: async (name, args) => { window.__log.push([name, JSON.parse(JSON.stringify(args || {}))]); if (name !== "client_alerts") return window.__srv.deaf ? { data: null, error: { message: "Failed to fetch" } } : { data: null, error: null }; const s = window.__srv; if (s.hold) await s.hold; if (s.err) return { data: null, error: s.err }; Object.assign(s.set, args.p_set || {}); return { data: { ...s.set }, error: null }; } };
  return true;`;

if (PART === "page") await runScene(async (p) => {
  const { ev, tap, fresh, shot, here } = tools(p); await p.send("Emulation.setUserAgentOverride", { userAgent: IPHONE, platform: "iPhone" }); await p.evalJs(HELPERS); const out = {};
  await ev(PUSH);
  const settings = () => ev(`$("settingsBtn").click(); await __wait(500); window.scrollTo(0, 0); return true;`);
  const cards = () => ev(`return [...$("vSettings").querySelectorAll("ul.settings-list")].filter((ul) => ul.getClientRects().length).map((ul) => [...ul.children].filter((li) => li.getClientRects().length).map((li) => (li.querySelector("span") || li).textContent.trim()));`);
  const words = () => ev(`return $("vNotif").innerText.split("\\n").map((x) => x.trim()).filter(Boolean);`);
  const sw = () => ev(`return Object.fromEntries([["allow", $("notifOn")], ...[...$("notifHers").querySelectorAll("button[data-her]")].map((b) => [b.dataset.her, b])].filter(([, b]) => b.getClientRects().length).map(([k, b]) => [k, b.getAttribute("aria-checked") === "true"]));`);
  const log = () => ev(`return window.__log.splice(0).filter((x) => x[0] !== "push_save" || true);`), say = (js = "") => ev(`${js} const r = await fns.herSay(); await __wait(50); return r;`);
  // before the server has said how the switches stand, and where it has no such rule yet: no row, no page
  await fresh(); await settings(); out.before = [await cards(), await ev(`return fns.showNotif();`)];
  out.noRule = [await say(`window.__srv.err = { code: "PGRST202", message: "Could not find the function" };`), await cards(), await ev(`return fns.herIs().none;`), (await log()).map((x) => x[0])];
  out.askedOnce = [await say(), (await log()).length];             // not asked again until the next start
  // back on screen: once more; there by then: the row comes, with no new start
  const shown = () => ev(`document.dispatchEvent(new Event("visibilitychange")); await __wait(80); return true;`); await shown(); out.askedOnce.push((await log()).length, await ev(`return fns.herIs().none;`)); await ev(`window.__srv.err = null; return true;`); await shown(); out.ruleSince = [(await log()).length, await cards()]; await shown(); out.ruleSince.push((await log()).length);
  // it answers: the row comes while Settings is open, on a card of its own
  await ev(`window.__srv.err = null; fns.herAlertsGone(); return true;`); out.row = [await say(), await cards(), await log()]; await shot("01-settings");
  await tap("#setNotif"); out.off = { at: await here(), words: await words(), sw: await sw(), title: await ev(`return [$("vNotif").querySelector("h1").textContent, $("backLabel").textContent];`) }; await shot("02-off"); await log();
  // Allow Notifications: the address, then the switches with this device's zone; everything under it comes
  await tap("#notifOn"); await sleep(300); out.allowed = { words: await words(), sw: await sw(), log: await log(), zone: hereZone() }; await shot("03-on");
  // a switch each: at once, and to the server
  await tap('[data-her="new"]'); out.newOff = [await sw(), await log()]; await tap('[data-her="new"]'); out.newOn = [await sw(), await log()];
  await tap('[data-her="left"]'); out.leftOff = [await sw(), await log()]; await tap('[data-her="left"]'); out.leftOn = [await sw(), await log()];
  // Alert: Calendar's list, the one in force ticked; one picked
  await tap("#notifLead"); out.menu = await ev(`const m = [...document.querySelectorAll('#whenPop [role^="menuitem"], #whenPop button')].filter((b) => b.getClientRects().length); return m.map((b) => [b.textContent.trim(), b.getAttribute("aria-current") === "true"]);`); await shot("04-menu");
  await ev(`const b = [...document.querySelectorAll("#whenPop button")].find((x) => x.textContent.trim() === "30 minutes before"); const r = b.getBoundingClientRect(); window.__pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; return true;`); { const pt = await ev(`return window.__pt;`); await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500); }
  out.lead = [await ev(`return [$("notifLead").textContent.trim(), $("notifLead").value];`), await log()];
  // no reminders: no time for them; on again, the time as it was
  await tap('[data-her="soon"]'); out.soonOff = [await ev(`return !$("notifLeadRow").getClientRects().length;`), await sw(), await log()]; await shot("05-no-reminders"); await sleep(400); await tap('[data-her="soon"]'); out.soonOn = [await ev(`return [!!$("notifLeadRow").getClientRects().length, $("notifLead").textContent.trim()];`), await log()];
  // no signal: the switch stays as tapped, said under Allow Notifications; the next sync brings it over
  await ev(`window.__srv.err = { message: "Failed to fetch" }; return true;`); await sleep(400); await tap('[data-her="say"]'); out.noSignal = [await sw(), await ev(`return $("notifFoot").textContent;`), await ev(`return window.__srv.set.say;`)]; await shot("06-no-signal"); await log();
  await ev(`fns.herAfter(); await __wait(80); return true;`); out.still = [(await log()).length, await ev(`return $("notifFoot").textContent;`)]; await ev(`window.__srv.err = null; fns.herAfter(); await __wait(80); return true;`); out.sent = [await sw(), await ev(`return $("notifFoot").textContent;`), await log(), await ev(`return window.__srv.set.say;`)]; await ev(`fns.herAfter(); await __wait(80); return true;`); out.quiet = (await log()).length;
  // turned back while the first is on its way: the last one stands, here and there
  await ev(`window.__srv.hold = new Promise((r) => { window.__let = r; }); return true;`); await sleep(400); await tap('[data-her="pack"]'); await sleep(400); await tap('[data-her="pack"]'); out.twice = [await sw(), (await log()).length]; await ev(`window.__srv.hold = null; window.__let(); await __wait(200); return true;`); out.twice.push(await sw(), await log(), await ev(`return window.__srv.set.pack;`));
  // refused for good: the page as the server has it
  await ev(`window.__srv.err = { code: "P0001", message: "not allowed" }; return true;`); await sleep(400); await tap('[data-her="pack"]'); out.refused = [await sw(), await ev(`return [$("notifFoot").textContent, fns.herKept().want === undefined];`)]; await ev(`window.__srv.err = null; return true;`); await log();
  // turned off: the switches go from the page (they stay as they are on the server), and no zone is said any more
  await sleep(400); await tap("#notifOn"); await sleep(300); out.allowOff = { sw: await sw(), log: (await log()).map((x) => x[0]) }; await say(); out.allowOff.next = await log();
  // turned off with no signal: the address is taken off the server once it can be, after the next sync, and only that one, once
  { const drops = () => ev(`return JSON.parse(localStorage.getItem("fiala.push.drops"));`), again = async () => { await ev(`fns.dropsAgain(); await __wait(60); return true;`); return (await log()).filter((x) => x[0] === "push_drop").map((x) => x[1].p_endpoint); };
    await sleep(400); await tap("#notifOn"); await sleep(300); const ep = await ev(`return window.__held.endpoint;`); await log(); await ev(`window.__srv.deaf = true; return true;`); await sleep(400); await tap("#notifOn"); await sleep(200); out.offLost = [ep, (await log()).map((x) => [x[0], x[1].p_endpoint]), await drops(), await again(), (await drops()).eps];
    await ev(`window.__srv.deaf = false; return true;`); out.offLost.push(await again(), await drops(), await again()); }
  await tap("#back"); out.backTo = await here(); await tap("#setNotif"); out.again = await here();
  // another of their devices has turned one off: seen as the page is opened
  await ev(`window.__held = window.__mk(); window.__perm = "granted"; localStorage.setItem("fiala.push.saved", JSON.stringify({ ep: window.__held.endpoint, who: "jane@example.com", saved: true })); window.__srv.set.new = false; return true;`); await tap("#back"); await tap("#setNotif"); await sleep(300); out.elsewhere = await sw();
  // and with the page left open meanwhile: as the app comes back on screen
  await log(); await ev(`window.__was = { ...window.__srv.set }; Object.assign(window.__srv.set, { pack: false, lead: 1440 }); return true;`); await sleep(100); out.leftOpen = [(await sw()).pack]; await ev(`document.dispatchEvent(new Event("visibilitychange")); return true;`); await sleep(300); out.leftOpen.push((await sw()).pack, await ev(`return $("notifLead").textContent.trim();`), (await log()).filter((x) => x[0] === "client_alerts").length); await ev(`Object.assign(window.__srv.set, window.__was); return true;`);
  // the coach's page: his own switches and Send a Test Alert, none of these; and hers none of his
  out.apart = { hers: await ev(`return [$("notifHis"), $("notifHers")].map((e) => e.getClientRects().length > 0);`) }; await fresh("{ coach: true }"); await ev(`localStorage.setItem("fiala.push.saved", JSON.stringify({ ep: window.__held.endpoint, who: "coach@example.com", saved: true })); return true;`); await settings(); out.apart.row = await cards(); await tap("#setNotif"); await sleep(300); out.apart.his = await ev(`return [$("notifHis"), $("notifHers")].map((e) => e.getClientRects().length > 0);`);
  // Allow turned on while the page's own question of the server is still out: the zone goes right after its answer, not at the next sync
  await ev(`window.__held = null; window.__perm = "default"; await fns.pushGone(); return true;`); await fresh(); await say(); await settings(); await log(); await ev(`window.__srv.hold = new Promise((r) => { window.__go = r; }); return true;`); await tap("#setNotif"); await sleep(400); await tap("#notifOn"); await sleep(400); out.slow = [await log()];
  await ev(`window.__srv.hold = null; __go(); return true;`); await sleep(300); out.slow.push(await log(), await ev(`return fns.herKept().zone;`));
  return out;
}, { height: 812 });

if (PART === "kinds") await runScene(async (p) => {
  const { ev, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS); const out = {};
  for (const [n, o] of Object.entries(K).filter(([n]) => n !== "left")) {   // from the bottom of their Coaching tab: the thing itself, then one Back (from a note one more: their Notes page is between)
    await fresh(`{ tab: "notes" }`); await ev(`window.scrollTo(0, 400); return true;`); await sleep(100);
    const a = await alert(o); out[n] = [a, n === "soon" ? await ev(`fns.closePreview(false); return true;`).then(() => here()) : ["say", "card", "begun", "over"].includes(n) ? await back() : null]; if (n === "say" || n === "card") out[n].push(await back());
  }
  // drawn anew right after the tap, as the tap's own sync does: the new row goes on with the light from where it was, and it goes out in its time
  await fresh(); await ev(`__tap(${JSON.stringify(K.fresh)}); return true;`); out.redrawn = await ev(`const li = () => document.querySelector("#vClient li.flash"), at = () => { const l = li(); if (!l) return null; const a = l.getAnimations({ subtree: true }).find((x) => /^flash/.test(x.animationName || "")); return [l.dataset.tid, a ? +a.effect.getComputedTiming().progress.toFixed(2) : null]; }; for (let k = 0; k < 60 && !li(); k++) await __wait(16); const first = li(); await __wait(400); const a = at(); fns.render(); await __wait(20); const b = at(), same = li() === first; await __wait(1100); return [a, b, same, at()];`);
  // two alerts tapped within the second: the second one's row lit alone
  await fresh(); out.oneLight = await ev(`__tap(${JSON.stringify(K.fresh)}); await __wait(200); const a = [...document.querySelectorAll("#vClient li.flash")].map((l) => l.dataset.tid); __tap(${JSON.stringify(K.far)}); await __wait(120); return [a, [...document.querySelectorAll("#vClient li.flash")].map((l) => l.dataset.tid)];`);
  await fresh(`{ view: { name: "training", id: "t2" } }`); out.fromWork = [await alert(K.soon), await alert(K.say), await back(), await back()];
  // "Did you finish?": stopped in the middle, every set done, finished or deleted since; and on that workout already, at its top, or with a note being written over it
  const over = async (more, pre = "") => { await fresh(`{ tab: "notes", more: [${more}] }`); if (pre) await ev(pre); await sleep(100); return alert(K.left, 1000); };
  for (const [n, more] of [["left", "__left()"], ["leftAll", "__left({}, 6)"], ["leftOver", "__left({ completedAt: __ago(1), completedBy: \"client\" })"]]) out[n] = [await over(more), await back()];
  await fresh(`{ tab: "notes" }`); out.leftGone = await alert(K.left);
  const on = () => fresh(`{ view: { name: "training", id: "t5" }, more: [__left()] }`).then(() => ev(`await __wait(1200); window.scrollTo(0, 0); await __wait(100); return scrollY;`));
  await on(); out.leftThere = [await alert(K.left, 1000)]; await on(); await ev(`fns.openPosts(maps.trainings.get("t5"), { rows: [maps.trainings.get("t5").rows[0]] }); await __cardHome(); return true;`); out.leftThere.push(await alert(K.left, 1000)); await on(); await alert(K.left); out.leftThere.push(await back());
  return out;
}, { height: 812 });

if (PART === "states") await runScene(async (p) => {
  const { ev, tap, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS); const out = {};
  const type = (id, v) => ev(`$("${id}").focus(); $("${id}").value = ${JSON.stringify(v)}; $("${id}").dispatchEvent(new Event("input", { bubbles: true })); return true;`);
  // there already: the preview up, the conversation with an answer half typed: left as it is
  await fresh(); await alert(K.soon); out.there = [await alert(K.soon)]; await alert(K.say); await type("pcText", "Half an ans"); out.there.push(await alert(K.say), await ev(`return $("pcText").value;`));
  // over a sheet: another workout's preview, the day picker, a note half written on another exercise (its words kept)
  await fresh(); await ev(`fns.openPreview("n3"); await __cardHome(); return true;`); out.overPreview = [(await here()).preview, await alert(K.soon)];
  await fresh(`{ view: { name: "training", id: "t2" } }`); await ev(`fns.openPosts(maps.trainings.get("t2"), { rows: [maps.trainings.get("t2").rows[1]] }); await __cardHome(); return true;`); out.overNote = [(await here()).sheet]; await ev(`const x = document.querySelector("#psBody textarea"); x.focus(); x.value = "Felt heavy"; x.dispatchEvent(new Event("input", { bubbles: true })); return true;`);
  out.overNote.push(await alert(K.say)); await ev(`fns.go({ name: "training", id: "t2" }); await __wait(200); fns.openPosts(maps.trainings.get("t2"), { rows: [maps.trainings.get("t2").rows[1]] }); await __cardHome(); return true;`); out.overNote.push(await ev(`return document.querySelector("#psBody textarea").value;`));
  // a set's weight half typed in the workout they are doing: saved, as on leaving the box
  await fresh(`{ view: { name: "training", id: "t1" } }`); await ev(`const x = document.querySelector("#rows input.w"); x.focus(); x.value = "135"; x.dispatchEvent(new Event("input", { bubbles: true })); return true;`); await sleep(100); out.weight = [await alert(K.fresh), await ev(`return maps.trainings.get("t1").rows[0].weights.map(String);`)];
  // "Nice work" up: there at once, and its timer moves nothing afterwards; the coach's Congratulations the same
  const cele = async (coach) => { await fresh(`{ coach: ${coach}, view: { name: "training", id: "t2" } }`); await ev(`fns.setFinished(true); return true;`); await sleep(250); const up = (await here()).up, a = await alert(coach ? { k: "note", c: "c1", t: "t4", r: "d1", p: "q1" } : K.say); await sleep(coach ? 10200 : 4300); return [up, a, await here()]; };
  out.nice = await cele(false); out.congrats = await cele(true);
  // whose it is: another account's, the coach's kinds in their app, theirs in the coach's, a kind of a later version: nothing moves
  out.whose = []; for (const o of [{ ...K.soon, c: "c2" }, { k: "done", c: "c1", t: "t3" }, { k: "client", c: "c1" }, { k: "later", c: "c1", t: "t1" }, { k: "soon", t: "t1" }]) { await fresh(`{ view: { name: "training", id: "t2" } }`); out.whose.push(await alert(o)); }
  await fresh("{ coach: true }"); out.whose.push(await alert(K.soon), await alert(K.pack));
  // their page closed (paused by the coach, a package used up): that page as it stands, nothing opened over it
  await fresh(`{ c: { paused: true } }`); out.paused = [await alert(K.fresh), await alert(K.say)];
  await fresh(`{ c: { plan: { id: "pk", name: "1 session", kind: "sessions", size: 1, whenDone: "pause", startedOn: __day(-5) } } }`); await ev(`maps.trainings.get("t3").inPerson = true; fns.render(); return true;`); out.used = await alert(K.soon);
  // far down a long plan: Up next opened once, as far as it needs; one skipped since: left folded, nothing lit
  const drawn = `const l = $("nextList"); window.__drawn = 0; l.replaceChildren = function (...x) { window.__drawn++; return Element.prototype.replaceChildren.apply(this, x); }; return true;`, rows = () => ev(`return [window.__drawn, [...$("nextList").children].filter((li) => li.dataset.tid).length];`);
  await fresh(); await ev(drawn); out.far = [(await rows())[1], (await alert(K.far)).lit, ...(await rows())]; await fresh(); await ev(`maps.trainings.get("n4").skippedAt = __ago(5); fns.render(); return true;`); out.skipped = [(await rows())[1], (await alert(K.fresh)).lit, (await rows())[1]]; await ev(`delete $("nextList").replaceChildren; return true;`);
  // a day their app was closed on: not theirs to see
  await fresh(`{ c: { waits: [{ from: __day(4), to: __day(6), at: __ago(9000) }] } }`); out.closedDay = await alert({ k: "new", c: "c1", t: "n2" });
  // not on this phone yet: their page at once, the thing as the next sync brings it; gone on to something else meanwhile: left there
  const sync = (change = "", ms = 500) => ev(`${change} i.set({ syncedAt: Date.now() + 1000, syncedOnce: true }); fns.alertMore(); return __look(${ms});`), late = `maps.trainings.set("z9", __work("z9", "Just added", __day(30), [__row("z", "1", "Bike")], { time: "08:00" }));`;
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.late = [await alert({ k: "new", c: "c1", t: "z9" })]; out.late.push(await sync(late));
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.lateNote = [await alert({ k: "say", c: "c1", t: "t4", r: "d1", p: "p9" })]; await sync(`maps.trainings.get("t4").rows[0].answers.push({ id: "p9", at: __ago(0), text: "One more thing" });`); out.lateNote.push(await here());
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); await alert({ k: "new", c: "c1", t: "z9" }); await ev(`fns.go({ name: "training", id: "t2" }); return true;`); await sync(late); out.goneOn = await here();
  // "Did you finish?" on their other device, which has the plan and none of the sets; every set really taken back; and with no signal
  const planOnly = async () => { await fresh(`{ more: [__left({}, 0, 0)] }`); await ev(`i.set({ syncedAt: 0 }); return true;`); };
  await planOnly(); out.leftFar = [await alert(K.left)]; out.leftFar.push(await sync(`maps.trainings.set("t5", __left());`, 1000), await back()); await planOnly(); out.leftNone = [await alert(K.left), await sync()];
  await planOnly(); await ev(`i.set({ offline: true }); return true;`); out.leftDark = await alert(K.left); await ev(`i.set({ offline: false }); return true;`);
  // moved while the phone was away, the old day still on it: nothing lit there; its row on the new day with the sync, in the middle, its week in the strip
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.moved = [await ev(`const o = { k: "shift", c: "c1", t: "n1", d: __day(16) }; __tap(o); return __look(450);`)]; out.moved.push(await sync(`maps.trainings.get("n1").date = __day(16);`));
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.movedHere = await ev(`__tap({ k: "shift", c: "c1", t: "n1", d: __day(4) }); return __look(450);`);   // the new day here already: at once
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); await ev(`__tap({ k: "shift", c: "c1", t: "n1", d: __day(16) }); await __wait(450); return true;`); out.movedAgain = await sync(`maps.trainings.get("n1").date = __day(12);`);   // moved once more since the alert: where it is now
  // the sync that brings a tapped alert's workout lands under a finger: one of next week's workouts held and dragged from Tuesday to Thursday in the week strip, then a row half swiped; and once they have read on down the page
  const touch = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] }), spot = (sel) => ev(`const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const far = `maps.trainings.get("n1").date = __day(24);`, wait = (more = "") => ev(`${more} i.set({ syncedAt: 0 }); window.scrollTo(0, 0); __tap({ k: "shift", c: "c1", t: "n1", d: __day(24) }); await __wait(450); return true;`), LIT = `for (let k = 0; k < 150 && !document.querySelector("#vClient li.flash"); k++) await __wait(16);`, strip = (first = "") => ev(`${first} const w = [...document.querySelectorAll("#week button[data-day]")].map((x) => x.dataset.day), l = document.querySelector("#vClient li.flash"); return { strip: w[0] + " " + w[6], up: !!document.getElementById("calDrag"), day: maps.trainings.get("n0").date, lit: l ? l.dataset.tid : null };`);
  await fresh(); const [tue, thu] = await ev(`const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 8 - (d.getDay() || 7)); return [1, 3].map((n) => { const x = new Date(d); x.setDate(d.getDate() + n); return fns.localIso(x); });`);
  await ev(`for (const id of [...maps.trainings.keys()]) if (!["t1", "n0", "n1"].includes(id)) maps.trainings.delete(id); maps.trainings.get("n0").date = "${tue}"; maps.trainings.get("n1").date = __day(0); fns.render(); __tap({ k: "shift", c: "c1", t: "n0", d: "${tue}" }); await __wait(1500); return true;`); await wait();
  out.dragTo = thu; out.drag = [await strip()]; { const a = await spot('#week .day-ev[data-tid="n0"]'), b = await spot(`#week button[data-day="${thu}"]`); if (a && b) { await touch("touchStart", a.x, a.y); await sleep(520); for (let k = 1; k <= 8; k++) { await touch("touchMove", a.x + (b.x - a.x) * k / 8, a.y); await sleep(20); } await sync(far); out.drag.push(await strip()); await touch("touchMove", b.x + 1, a.y); await sleep(60); await touch("touchEnd"); out.drag.push(await strip("await __wait(250);"), await strip(LIT)); } }
  const at = (first = "") => ev(`${first} const l = document.querySelector("#vClient li.flash"); return [Math.round(scrollY), l ? l.dataset.tid : null];`);
  await fresh(); await wait(); { const a = await spot('#nextList li.w[data-tid="t2"]'); await touch("touchStart", a.x, a.y); for (let k = 1; k <= 6; k++) { await touch("touchMove", a.x - 12 * k, a.y); await sleep(16); } out.underSwipe = [await at()]; await sync(far); out.underSwipe.push(await at()); await touch("touchEnd"); out.underSwipe.push(await at(LIT)); }
  await fresh(); await wait(); await ev(`window.scrollTo(0, 260); await __wait(100); return true;`); { const r = await sync(far); out.readOn = [r.y, r.lit && r.lit.id]; }
  void tap; void back; return out;
}, { height: 812 });

// each kind tapped on their page, over another workout's preview (opened by a tap on its row), on another workout's own page and in Settings, each time after a press on the page, then that Back once (with no press since the last Back, Chrome's own Back passes over what the tap opened and leaves the app, as it does for any page: CLAUDE.md, Known)
if (PART === "tab") await runScene(async (p) => {
  const { ev, tap, fresh, alert, at, press } = tools(p), out = { all: [] }; await p.evalJs(HELPERS); const row = (id) => `#vClient li.w[data-tid="${id}"] > button`;
  const FROM = { page: () => tap('#tabbar button[data-tab="workouts"]'), preview: () => tap(row("t4")), work: () => tap(row("t2")), settings: () => tap("#meDisc") };
  for (const [from, go] of Object.entries(FROM)) for (const k of ["soon", "left", "say", "fresh"]) {
    await fresh(`{ more: [__left()] }`); await sleep(200); const was = await at(), moved = await go(); await sleep(250); const open = await at(); await alert(K[k], 700); const there = await at(); out.all.push({ from, k, moved, was, open, there, back: k === "fresh" ? null : await press(), more: k === "say" ? await press() : null });
  }
  // one alert after another, and the reminder's own Start workout
  await fresh(); await sleep(200); await FROM.page(); out.two = [await at()]; await alert(K.soon, 700); await alert(K.say, 700); out.two.push(await at(), await press(), await press());
  await fresh(); await sleep(200); await FROM.page(); out.start = [await at()]; await alert(K.soon, 700); await tap("#pvGo"); await sleep(900); out.start.push(await at(), await press()); void ev; return out;
}, { height: 812 });

// ---- Fiala closed, away or signed out: the sign-in library itself, the server a stand-in inside the page (its rows kept across reloads) ----
const SERVER = `(() => {
  const REF = "sb-umurkxqswcjmubeucrzw-auth-token", email = "jane@example.com", uid = "00000000-0000-4000-8000-00000000a001", b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_"), now = Math.floor(Date.now() / 1000);
  const user = { id: uid, aud: "authenticated", role: "authenticated", email, email_confirmed_at: "2026-11-01T10:00:00Z", app_metadata: { provider: "email" }, user_metadata: {}, identities: [], created_at: "2026-11-01T10:00:00Z" };
  const session = { access_token: b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: uid, email, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now }) + ".c3RhbmQtaW4", token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: "made-up-refresh", user };
  const get = (k) => JSON.parse(localStorage.getItem(k) || "null"), put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  if (!get("__out")) put(REF, get("__refuse") ? { ...session, expires_at: now - 60, expires_in: 0 } : session);
  const answer = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }), real = window.fetch.bind(window);
  window.__calls = [];
  window.fetch = async (input, init) => {
    const url = String((input && input.url) || input); if (!/\\.supabase\\.co\\//.test(url)) return real(input, init);
    const u = new URL(url), p = u.pathname, method = (init && init.method) || "GET"; window.__calls.push(method + " " + p + (p.endsWith("/client_alerts") || p.endsWith("/push_drop") ? " " + init.body : ""));
    await new Promise((r) => setTimeout(r, get("__slow") || 30)); if (get("__down")) throw new TypeError("Failed to fetch");
    if (p.startsWith("/auth/v1/token") && get("__refuse") && url.includes("refresh_token")) return answer(400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token: Refresh Token Not Found" });
    if (p.startsWith("/auth/v1/token")) return answer(200, session); if (p.startsWith("/auth/v1/user")) return answer(200, user); if (p.startsWith("/auth/v1/")) return answer(204);
    while (get("__hold") && p.startsWith("/rest/")) await new Promise((r) => setTimeout(r, 20));   /* until the scene has looked */
    if (p === "/rest/v1/rpc/client_my_data") return answer(200, { clients: get("__clients") || [], trainings: get("__trainings") || [] });
    if (p === "/rest/v1/rpc/client_my_stamp") return answer(200, "stamp-" + (get("__trainings") || []).length);
    if ((p.endsWith("/client_alerts") || p.endsWith("/push_drop")) && get("__trouble")) return answer(500, { message: "made-up trouble" });
    if (p === "/rest/v1/rpc/push_drop") return answer(200, null);
    if (p === "/rest/v1/rpc/client_alerts" && !get("__norule")) { const s = { soon: true, lead: 60, left: true, new: true, say: true, pack: true, ...(get("__set") || {}), ...(JSON.parse(init.body).p_set || {}) }; put("__set", s); return answer(200, s); }
    if (p.startsWith("/rest/v1/rpc/")) return answer(404, { code: "PGRST202", message: "Could not find the function" });
    return answer(200, []);
  };
  window.__seen = []; const look = () => { const v = [...document.querySelectorAll("section[id^=v]")].filter((x) => !x.hidden && x.getClientRects().length).map((x) => x.id).join("+"); if (v && window.__seen[window.__seen.length - 1] !== v) window.__seen.push(v); requestAnimationFrame(look); }; requestAnimationFrame(look);   /* what was on screen, frame by frame */
})();`;
if (PART === "closed") await runScene(async (p) => {
  const { ev, here, back, tap, at, press } = tools(p); await p.evalJs(HELPERS); const out = {};
  const until = async (js, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await p.evalJs(js)) return true; } catch (_) {} await sleep(60); } return false; };
  const start = async (anew) => { const root = anew && await p.evalJs("location.origin + '/'"); await p.evalJs(`window.__old = 1; true`); if (anew) { await p.send("Page.navigate", { url: "about:blank" }); await sleep(200); await p.send("Page.navigate", { url: root }); } else await p.send("Page.reload"); await sleep(150); await until(`!window.__old && document.readyState === "complete" && !!window.__seen`, 20000); await p.evalJs(`(async () => { const m = await import("/app/main.js?v=${p.release}"); window.__i = m.internals(); return true; })()`); await p.evalJs(PAGE_HELPERS); await p.evalJs(HELPERS); };
  const settled = () => until(`(() => { const g = window.__i.get(); return g.syncedOnce && !g.syncing; })()`), saved = `localStorage.setItem("fiala.push.saved", JSON.stringify({ ep: "https://web.push.apple.com/x", who: "jane@example.com", saved: true }));`;
  const note = (open, ago = 0) => ev(`${saved} const c = await caches.open("fiala-meta"); await c.put("/push-open", new Response(JSON.stringify({ open: ${JSON.stringify(open)}, at: Date.now() - ${ago} }))); return true;`);
  const closed = async (open, ago = 0, anew = false) => { await ev(`fns.pushHooks.open = () => Promise.resolve(null); await (await caches.open("fiala-meta")).match("/push-open"); return true;`); await note(open, ago); await start(anew); };   // (the page about to go looks for no tap any more: alerts-probe.mjs)
  const letGo = () => ev(`localStorage.removeItem("__hold"); return true;`), seen = () => ev(`return window.__seen.slice();`), calls = () => ev(`return window.__calls.filter((x) => x.includes("client_alerts"));`);
  await ev(`localStorage.setItem("__clients", JSON.stringify([{ id: "c1", data: __jane() }])); localStorage.setItem("__trainings", JSON.stringify(__works().map((t) => ({ id: t.id, data: t })))); return true;`);
  await start(); await settled(); await until(`!!window.__i.fns.herKept()`); out.first = [await here(), await calls(), await ev(`return JSON.parse(localStorage.getItem("fiala.push.hers"));`)];
  // closed on a workout: started by the reminder's tap it opens on Workouts, the preview over it, nothing else before
  await ev(`fns.go({ name: "training", id: "t2" }); return true;`); await sleep(400); await closed(K.soon); await settled(); await sleep(300); out.soon = [await seen(), await here()]; await ev(`fns.closePreview(false); return true;`);
  // closed on a settings page: the note itself, Back to Notes, then Coaching
  await ev(`$("settingsBtn").click(); return true;`); await sleep(300); out.closedOn = (await here()).page; await closed(K.say); await settled(); await sleep(300); out.say = [await seen(), await here(), await back(), await back()];
  await closed(K.far); await settled(); await sleep(300); out.far = [await seen(), await here()];
  await start(); await settled(); await sleep(150); out.again = await here();                                   // started again a minute later: nothing moves them a second time
  await closed(K.say, 180000); await settled(); await sleep(150); out.tooOld = await here();
  // another account's alert (a phone that has changed hands): the app as it was
  await closed({ ...K.say, c: "c2" }); await settled(); await sleep(150); out.other = await here();
  // a workout this phone has not heard of yet: Workouts at once, its row as the server's answer brings it
  await ev(`const w = JSON.parse(localStorage.getItem("__trainings")); w.push({ id: "z9", data: __work("z9", "Just added", __day(28), [__row("z", "1", "Bike")]) }); localStorage.setItem("__trainings", JSON.stringify(w)); localStorage.setItem("__slow", "300"); return true;`); await closed({ k: "new", c: "c1", t: "z9" }); await settled(); await sleep(500); out.news = [await seen(), await here()]; await ev(`localStorage.removeItem("__slow"); return true;`);
  // a note this phone has not heard of yet, and one of the app's own questions due (the time zone, 0.9 s after their page is drawn): the note first, the question once they are back on their own page
  await ev(`const w = JSON.parse(localStorage.getItem("__trainings")); w.find((x) => x.id === "n3").data.rows[0].answers = [{ id: "p7", at: __ago(0), text: "One more thing" }]; localStorage.setItem("__trainings", JSON.stringify(w)); localStorage.setItem("__slow", "700"); return true;`); await closed({ k: "say", c: "c1", t: "n3", r: "n3r", p: "p7" }); await settled(); await until(`document.getElementById("vPost").getClientRects().length > 0`, 3000); await sleep(300); out.question = [await here()];
  await ev(`localStorage.removeItem("__slow"); return true;`); if (out.question[0].page === "post") { out.question.push(await back()); await sleep(1300); out.question.push((await here()).asking, await back()); await sleep(1300); out.question.push((await here()).asking); } await start(); await settled();
  // an address given up here with no signal, days ago: taken off the server after the first sync that can; another account's on this phone never
  const drops = (who) => ev(`localStorage.setItem("fiala.push.drops", JSON.stringify({ who: "${who}", eps: ["https://web.push.apple.com/gone"] })); return true;`), said = async () => [await ev(`return window.__calls.filter((x) => x.includes("push_drop"));`), await ev(`return JSON.parse(localStorage.getItem("fiala.push.drops"));`)];
  await drops("jane@example.com"); await ev(`localStorage.setItem("__trouble", "1"); return true;`); await start(); await settled(); await sleep(150); out.drops = [await said()]; await ev(`localStorage.removeItem("__trouble"); return true;`); await start(); await settled(); await sleep(150); out.drops.push(await said()); await drops("someone@example.com"); await start(); await settled(); await sleep(150); out.drops.push(await said()); await ev(`localStorage.removeItem("fiala.push.drops"); return true;`);
  // "Did you finish?", closed on a settings page: the workout at the exercise they stopped at; one more finished on another device since: there once the first sync is in
  await ev(`const w = JSON.parse(localStorage.getItem("__trainings")); w.push({ id: "t5", data: __left() }); localStorage.setItem("__trainings", JSON.stringify(w)); return true;`); await start(); await settled(); await until(`!!window.__i.maps.trainings.get("t5")`); await sleep(400);
  await ev(`const w = JSON.parse(localStorage.getItem("__trainings")); w.find((x) => x.id === "t5").data = __left({}, 4, 1); localStorage.setItem("__trainings", JSON.stringify(w)); localStorage.setItem("__hold", "1"); $("settingsBtn").click(); await __wait(300); return true;`); await closed(K.left); await sleep(700); out.left = [await seen(), await here()]; await letGo(); await settled(); await sleep(700); out.left.push(await here(), await back());
  await ev(`localStorage.setItem("__trainings", JSON.stringify(JSON.parse(localStorage.getItem("__trainings")).filter((x) => x.id !== "t5"))); return true;`); await start(); await settled(); await sleep(150);
  // the reminder's tap in a window of its own, on a phone that keeps steps: the preview there before the first sync is in, then as the server has it; a touch on it, the phone's own Back: their page, no step left
  await ev(`const w = JSON.parse(localStorage.getItem("__trainings")); w.find((x) => x.id === "t1").data.title = "Upper Body B"; localStorage.setItem("__trainings", JSON.stringify(w)); localStorage.setItem("__hold", "1"); return true;`); await closed(K.soon, 0, true); await sleep(300); out.anew = [await seen(), await at(), await ev(`return i.get().syncedOnce;`)]; await letGo(); await tap("#pvDay"); await settled(); await sleep(400); out.anew.push(await at(), await press());
  await ev(`const w = JSON.parse(localStorage.getItem("__trainings")); w.find((x) => x.id === "t1").data.title = "Upper Body"; localStorage.setItem("__trainings", JSON.stringify(w)); return true;`); await start(); await settled(); await sleep(150);
  // away, not closed: read as they come back
  await ev(`fns.go({ name: "training", id: "t2" }); Object.defineProperty(document, "visibilityState", { configurable: true, get: () => window.__vis || "visible" }); window.__vis = "hidden"; document.dispatchEvent(new Event("visibilitychange")); return true;`); await sleep(200); await note(K.say); await ev(`window.__vis = "visible"; document.dispatchEvent(new Event("visibilitychange")); return true;`); await sleep(600); out.away = await here();
  // no signal at the start: what the phone holds
  await ev(`localStorage.setItem("__down", "1"); return true;`); await closed(K.soon); await sleep(1500); out.noSignal = [await here(), await ev(`return [!!fns.herKept(), document.getElementById("notifCard").hidden];`)]; await ev(`fns.closePreview(false); localStorage.removeItem("__down"); return true;`);
  // the page kept open on Notifications: a reload lands back on it, though the server has not answered yet
  await start(); await settled(); await ev(`$("settingsBtn").click(); await __wait(200); $("setNotif").click(); await __wait(200); localStorage.setItem("__slow", "900"); return true;`); await start(); await sleep(150); out.reload = [await here(), await ev(`return window.__i.get().syncedOnce;`)]; await ev(`localStorage.removeItem("__slow"); return true;`); await settled(); out.reload.push((await here()).page);
  // signed out: the sign-in page, and once they are in, what they tapped; the switches forgotten with the sign-out, then asked for anew
  await ev(`localStorage.setItem("__out", "1"); localStorage.removeItem("sb-umurkxqswcjmubeucrzw-auth-token"); return true;`); await closed(K.card); await until(`document.getElementById("vLogin").getClientRects().length > 0`); await sleep(300); out.login = [(await here()).up];
  await ev(`$("loginEmail").value = "jane@example.com"; $("loginPassword").value = "made-up-pass-1"; $("loginBtn").click(); return true;`); await until(`document.getElementById("vPost").getClientRects().length > 0`); await sleep(300); out.login.push(await here());
  // the sign-in over, as the library itself finds out at the start (its refresh refused: a password changed on another phone): what they tapped, and a switch not sent yet, wait for the same person
  const signIn = () => ev(`$("loginEmail").value = "jane@example.com"; $("loginPassword").value = "made-up-pass-1"; $("loginBtn").click(); return true;`), kept = () => ev(`return JSON.parse(localStorage.getItem("fiala.push.hers"));`), served = () => ev(`return JSON.parse(localStorage.getItem("__set"));`);
  await ev(`localStorage.removeItem("__out"); localStorage.setItem("__trouble", "1"); fns.herPut({ say: false }); await __wait(200); localStorage.setItem("__refuse", "1"); return true;`); out.ended = [await kept()]; await closed(K.say); await until(`document.getElementById("vLogin").getClientRects().length > 0`); await sleep(400); out.ended.push((await here()).up, await kept());
  await ev(`localStorage.removeItem("__trouble"); localStorage.removeItem("__refuse"); return true;`); await signIn(); await until(`document.getElementById("vPost").getClientRects().length > 0`); await sleep(500); out.ended.push(await here(), await calls(), await served(), await kept());
  // a sign-out by hand: the switch that waits goes first, and nothing of it stays on the phone
  await ev(`localStorage.setItem("__trouble", "1"); fns.herPut({ pack: false }); await __wait(200); return true;`); out.byHand = [(await kept()).want, (await served()).pack]; await ev(`localStorage.removeItem("__trouble"); localStorage.setItem("__out", "1"); fns.signOut(); return true;`); await until(`document.getElementById("vLogin").getClientRects().length > 0`); await sleep(300); out.byHand.push((await here()).up, (await served()).pack, await kept());
  return out;
}, { height: 812, lib: true, init: SERVER });
