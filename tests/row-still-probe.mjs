// Run by row-still.test.js: the real page in headless Chrome with made-up people only. row-still-probe.mjs <phone|mac>; one JSON line.
// Chrome is not WebKit: it draws the slid row where it stands either way, so what makes Safari lift it is looked for in the page itself: the
// things round a row, up to the page, that cut on one axis alone (their box has no end on the other), and how far the row's own slide moves it up or down.
import { runScene } from "./chrome-page.js";
const mac = process.argv[2] === "mac", sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// what cuts sideways alone, or up and down alone; the root's own overflow is the window's, no cut of its own
const LOOK = `window.__half = (e) => { const c = getComputedStyle(e), cut = (v) => v !== "visible"; return e !== document.documentElement && cut(c.overflowX) !== cut(c.overflowY); };
  window.__word = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + [...e.classList].map((c) => "." + c).join("");
  window.__up = (e) => { const out = []; for (let n = e; n && n.nodeType === 1; n = n.parentElement) if (__half(n)) out.push(__word(n)); return out; };
  window.__page = () => { const all = [...document.querySelectorAll("body, body *")].filter(__half), in2 = all.filter((e) => __up(e).length > 1).map((e) => __up(e).join(" in ")); return { half: all.map(__word), twice: [...new Set(in2)] }; }; true`;
// the made-up people: one workout's sets logged yesterday at noon, never "so many hours ago" (a day and a half ago fell two days back before noon, the workout was no
// longer Unfinished, and the row swiped was today's, whose three actions a slide this short does not open: red from midnight to noon, 30 Dec 2026)
const MANY = (client) => `(async () => { const i = window.__i, { fns, maps } = i, day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, at = (n) => new Date(Date.now() + n * 864e5).toISOString();
  __seed({ client: ${client}, view: "client", c: { name: "Alex Moreno", email: "alex@example.com", notes: { log: [{ id: "n1", at: at(-0.2), date: day(0), text: "Slept badly", own: true }, { id: "n2", at: at(-1.2), date: day(-1), text: "Loves the sled", own: false }] } } }); maps.trainings.clear();
  const row = (id, label, name, n = 0) => ({ id, label, name, sets: 3, reps: "8", rest: "60 sec", tempo: "", note: "", alts: [], weights: Array(n).fill("60"), repsDone: Array(n).fill("8"), setsDone: n, done: n >= 3, ...(n ? { loggedAt: new Date(new Date().setHours(12, 0, 0, 0) - 864e5).toISOString() } : {}) });
  const put = (id, title, date, n = 0, x = {}) => maps.trainings.set(id, { id, clientId: "c1", title, date, createdAt: at(-40), completedAt: null, skippedAt: null, rows: [row(id + "a", "1", "Back squat", n), row(id + "b", "2", "Leg press"), row(id + "c", "3", "Calf raise")], ...x });
  put("t", "Legs", day(0)); for (const n of [1, 3, 5]) put("n" + n, "Upper body", day(n)); put("m1", "Core", day(-2)); put("m2", "Arms", day(-4)); put("p1", "Shoulders", day(-3), 2);
  const T = window.__T = "00000000-0000-4000-8000-0000000000f1"; maps.clients.set(T, { id: T, name: "Templates", kind: "templates", templatesVersion: 99, sort: -1, tplTree: [] }); for (const k of [1, 2, 3]) put("tp" + k, "Strength " + k, null, 0, { clientId: T });
  maps.trainings.get("t").rows[0].posts = [{ id: "q1", at: at(-0.1), by: "client", text: "Knee felt off" }];
  i.set({ renderedTraining: null }); fns.render(); await __wait(200); return true; })()`;
// each place whose rows slide: the way there, its rows
const ROWS = { "her page": [true, "fns.go({ name: 'client', id: 'c1' });", "#vClient li.swipe-row"], "a client's page": [false, "fns.go({ name: 'client', id: 'c1' });", "#vClient li.swipe-row"],
  "the templates": [false, "fns.go({ name: 'client', id: __T });", "main li.swipe-row"], "a workout's exercises": [false, "fns.go({ name: 'training', id: 't' }); await __wait(200); fns.startOrder('t');", "#vTraining li.swipe-row"] };
await runScene(async (p) => {
  await p.evalJs(LOOK); const out = { rows: {}, pages: {} };
  for (const [name, [client, way, sel]] of Object.entries(ROWS)) {
    await p.evalJs(MANY(client));
    const at = await p.evalJs(`(async () => { const { fns } = window.__i; ${way} await __wait(300); await __cardHome(); const l = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length); if (!l.length) return null; const li = window.__li = l[l.length > 1 ? 1 : 0]; li.scrollIntoView({ block: "center" }); await __wait(150); const r = li.getBoundingClientRect(); return { n: l.length, x: r.right - 14, y: r.top + r.height / 2 }; })()`);
    if (!at) { out.rows[name] = null; continue; }
    // the row drawn open by a finger (by two fingers on a trackpad in a computer's window), its parts looked at halfway and as it lies open
    const seen = () => p.evalJs(`(() => { const li = window.__li, r = li.getBoundingClientRect(), parts = [...li.children].filter((c) => !c.classList.contains("swipe-acts") && c.getClientRects().length), acts = li.querySelector(":scope > .swipe-acts"), a = acts && acts.getBoundingClientRect(); return { moved: parts.map((c) => { const m = new DOMMatrixReadOnly(getComputedStyle(c).transform); return [Math.round(m.m41), m.m42]; }), off: parts.slice(0, 1).map((c) => { const q = c.getBoundingClientRect(); return [q.top - r.top, q.bottom - r.bottom]; })[0], acts: a ? [a.top - r.top, a.bottom - r.bottom] : null, up: __up(parts[0]) }; })()`);
    if (mac) { for (let k = 0; k < 12; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: at.x - 60, y: at.y, deltaX: 14, deltaY: 0 }); await sleep(12); } }
    else { const f = (type, pt) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pt ? [{ x: pt.x, y: pt.y, id: 1 }] : [] }); await f("touchStart", at); for (let k = 1; k <= 10; k++) { await f("touchMove", { x: at.x - 14 * k, y: at.y }); await sleep(10); } await sleep(80); out.rows[name] = { half: await seen() }; await f("touchEnd"); }
    await sleep(560); out.rows[name] = { ...out.rows[name], n: at.n, open: await seen(), swiped: await p.evalJs("window.__li.classList.contains('swiped')") };
  }
  // every page there is, coach's and client's: nothing in it cuts on one axis inside another that does
  const PAGES = { clients: "fns.go({ name: 'clients' });", client: "fns.go({ name: 'client', id: 'c1' }); i.set({ tab: 'workouts' }); fns.render();", progress: "i.set({ tab: 'profile' }); fns.render();", coaching: "i.set({ tab: 'notes' }); fns.render();", workout: "i.set({ tab: 'workouts' }); fns.go({ name: 'training', id: 't' });", history: "fns.go({ name: 'client', id: 'c1' }); fns.openHistoryPage('c1');", templates: "fns.go({ name: 'client', id: __T });", template: "fns.go({ name: 'training', id: 'tp1' });", settings: "fns.go({ name: 'clients' }); fns.showSettings();", units: "fns.showUnitsTime();" };
  for (const client of [false, true]) { await p.evalJs(MANY(client)); for (const [name, way] of Object.entries(PAGES)) { if (client && /clients|template/.test(name)) continue; const bad = await p.evalJs(`(async () => { const i = window.__i, { fns } = i; try { fns.leaveSettings(); } catch (_) {} ${client ? way.replace("fns.go({ name: 'clients' }); ", "") : way} await __wait(200); return { ...__page(), main: [...document.querySelectorAll("main > section")].filter((s) => s.getClientRects().length).map((s) => s.id) }; })()`); out.pages[(client ? "her " : "") + name] = bad; } }
  // the page as it slides off under the swipe back: no wider than the window
  out.slid = await p.evalJs(`(() => { const m = document.querySelector("main"); m.classList.add("swiping"); m.style.transform = "translate3d(" + innerWidth + "px, 0, 0)"; const w = [document.documentElement.scrollWidth, innerWidth]; m.classList.remove("swiping"); m.style.transform = ""; return w; })()`);
  return out;
}, mac ? { width: 1280, height: 900, scale: 1, mobile: false, touch: false } : { width: 402, height: 812, scale: 3, dark: true });
