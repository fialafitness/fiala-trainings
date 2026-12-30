// Run by today-v405.test.js, each scene in a process of its own: today's workout in its preview, the word Today first on the line under its name, in
// the real page in headless Chrome with made-up people only. today-v405-probe.mjs <scene> <view>, the views: client (the client's app), coach (the
// coach's Coach view), cview (his Client view); each scene prints one JSON line.
//   look: every state a workout of today can be in, and those of other days: the line's words, their colours and weights, dark and light
//   slide: from today's to the next day's and back, by the arrows and under a finger, what is on screen on the way; then midnight goes by
//   tight: small phones and large Text Sizes: where the line breaks, and that it stays inside the page
import { runScene } from "./chrome-page.js";
const [scene, V = "client"] = process.argv.slice(2), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), client = V === "client";
const HELP = `const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, at = (n, h = 12) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString(); }, now = () => new Date().toISOString();
  const row = (label, n = 0, when = now()) => ({ id: "r" + label, label, name: "Goblet squat", sets: 3, reps: "10", rest: "60 sec", tempo: "", note: "", alts: [], weights: Array(n).fill("40"), repsDone: Array(n).fill("10"), setsDone: n, done: n >= 3, ...(n ? { loggedAt: when } : {}) });
  const put = (id, title, n, x = {}) => maps.trainings.set(id, { id, clientId: "c1", title, date: day(n), createdAt: "2026-11-02T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("1"), row("2")], ...x });
  // a line as it stands: its parts with their colour and weight, its words line by line as they are drawn, whether they stay inside the page's own margins
  const read = (el) => { const kids = [...el.childNodes].map((n) => { const cs = getComputedStyle(n.nodeType === 1 ? n : el); return [n.textContent, n.nodeType === 1 ? n.className : "", cs.color, cs.fontWeight]; }), lines = [], edge = [Infinity, -Infinity]; let top = null;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let k = 0; k < n.data.length; k++) { const r = document.createRange(); r.setStart(n, k); r.setEnd(n, k + 1); const b = r.getClientRects()[0]; if (!b) { if (lines.length) lines[lines.length - 1] += n.data[k]; continue; } const mid = b.top + b.height / 2; if (top === null || Math.abs(mid - top) > b.height / 2) { lines.push(""); top = mid; } lines[lines.length - 1] += n.data[k]; if (n.data[k].trim()) { edge[0] = Math.min(edge[0], b.left); edge[1] = Math.max(edge[1], b.right); } }
    const p = el.parentElement.getBoundingClientRect(); return { text: el.textContent, cls: el.className, kids, lines, inside: edge[0] >= p.left - 0.5 && edge[1] <= p.right + 0.5 }; };
  const ink = () => ({ title: getComputedStyle($("pvTitle")).color, grey: __color("var(--text-secondary)"), done: __color("var(--done)"), red: __color("var(--danger)"), part: __color("var(--part)"), skip: __color("var(--chip-plan-ink)"), purple: __color("var(--accent)") });
  const open = async (id) => { fns.closePreview(); await __cardHome(); fns.openPreview(id); await __cardHome(); await __wait(60); return $("pvSheet").hidden ? null : { ...read($("pvDay")), name: $("pvTitle").textContent }; };`;
const ALL = `put("plain", "Plain", 0); put("timed", "Timed", 0, { time: "17:30" }); put("going", "Going", 0, { time: "06:00", rows: [row("1", 2), row("2")] }); put("fin", "Finished", 0, { time: "17:30", rows: [row("1", 3), row("2", 3)], completedAt: now() }); put("ahead", "Ahead", 3, { rows: [row("1", 3), row("2", 3)], completedAt: now() }); put("skip", "Skipped", 0, { skippedAt: now() });
  put("next", "Next", 1, { time: "17:30" }); put("later", "Later", 40); put("miss", "Missed", -1, { time: "17:30" }); put("part", "Part", -1, { rows: [row("1", 2, at(-1)), row("2")] }); put("was", "Was", -4, { rows: [row("1", 3, at(-4)), row("2", 3, at(-4))], completedAt: at(-4) });`;
const kit = (p) => {
  const ev = (s) => p.evalJs(`(async () => { ${HELP} ${s} })()`);
  const seed = (work) => ev(`fns.closePreview(); await __cardHome(); __seed({ client: ${client}, view: "client", c: { name: "Alex Moreno", email: "alex@example.com" } }); localStorage.setItem("fiala.openAs", JSON.stringify("${V === "cview" ? "client" : "coach"}")); maps.trainings.clear(); ${work} i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`);
  return { ev, seed };
};
const PHONE = { width: 402, height: 812, scale: 2, dark: true };

if (scene === "look") await runScene(async (p) => {
  const { ev, seed } = kit(p), out = {}; await ev("fns.forceSwipe(true); return true;");
  for (const mode of ["dark", "light"]) {
    await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: mode }] }); await seed(ALL);
    out[mode] = await ev(`const o = {}; for (const id of ["plain", "timed", "going", "fin", "ahead", "skip", "next", "later", "miss", "part", "was"]) o[id] = await open(id); o.ink = ink(); o.names = {}; for (const n of [-4, -1, 0, 1, 40]) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); o.names[n] = d.toLocaleDateString("en-US", { weekday: "long" }) + ", " + d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); } o.clock = ["17:30", "06:00"].map((t) => fns.fmtTime(t)); return o;`);
  }
  return out;
}, PHONE);

if (scene === "slide") await runScene(async (p) => {
  const { ev, seed } = kit(p), out = {}, finger = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: x === null ? [] : [{ x, y: 420, id: 1 }] });
  // the page's own workout and the page beside it (sliding in or out), each with its line as it stands
  const both = `const two = () => ({ own: [$("pvTitle").textContent, $("pvDay").textContent, !!$("pvDay").querySelector(".pv-today")], beside: [...document.querySelectorAll(".pv-scroll.pv-peek")].map((x) => { const d = x.querySelector(".pv-day"), s = d && d.querySelector(".pv-today"); return [x.querySelector(".pv-title") ? x.querySelector(".pv-title").textContent : "", d ? d.textContent : "", !!s, s ? getComputedStyle(s).color === getComputedStyle($("pvTitle")).color && getComputedStyle(s).fontWeight === "600" : null]; }), say: $("pvSay").textContent });`;
  await ev("fns.forceSwipe(true); return true;"); await seed(`put("t", "Today's", 0, { time: "17:30" }); put("n", "Next", 1, { time: "06:00" });`);
  out.open = await ev(`${both} await open("t"); await __wait(400); return two();`);
  out.arrow = await ev(`${both} $("pvNext").click(); await __wait(60); return two();`); await sleep(600); out.next = await ev(`${both} return two();`);
  out.arrowBack = await ev(`${both} $("pvPrev").click(); await __wait(60); return two();`); await sleep(600); out.back = await ev(`${both} return two();`);
  const drag = async (dir) => { await finger("touchStart", 200 - dir * 120); for (let k = 1; k <= 12; k++) { await finger("touchMove", 200 - dir * 120 + dir * k * 16); await sleep(12); } const o = await ev(`${both} return two();`); await finger("touchEnd", null); await sleep(700); return [o, await ev(`${both} return two();`)]; };
  [out.under, out.landed] = await drag(-1); [out.underBack, out.landedBack] = await drag(1);
  // midnight goes by with the preview up: the minute's redraw
  await ev(`window.__shift = 24 * 3600e3; fns.render(); await __wait(200); return true;`); out.after = await ev(`${both} return two();`); await ev(`$("pvNext").click(); return true;`); await sleep(600); out.afterNext = await ev(`${both} return two();`);
  return out;
}, { ...PHONE, scale: 1, init: `(() => { const D = Date; window.__shift = 0; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + window.__shift); } static now() { return D.now() + window.__shift; } }; })();` });

if (scene === "tight") await runScene(async (p) => {
  const { ev, seed } = kit(p), out = {}; await ev("fns.forceSwipe(true); return true;");
  // a day of the longest name: the line's length is the day's own, so every weekday's name is tried in its place (the look alone; the words are the app's)
  for (const [w, h] of [[320, 568], [375, 667], [402, 812]]) for (const px of [17, 22, 25.5]) {
    await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await ev(`$("typeProbe").style.fontSize = "${px}px"; document.dispatchEvent(new Event("visibilitychange")); return true;`); await seed(ALL);
    out[w + " " + px] = await ev(`const o = []; for (const id of ["plain", "timed", "going", "fin", "skip"]) { await open(id); const d = $("pvDay"), last = [...d.childNodes].find((n) => n.nodeType === 3 && /day, /.test(n.data)), was = last.data; for (const name of ["Wednesday, Nov 30", "Friday, Jan 1", null]) { last.data = name ? was.replace(/[A-Z][a-z]+day, [A-Z][a-z]{2}\\u00a0\\d+/, name.replace(/ (?=\\d+$)/, "\\u00a0")) : was; const r = read(d); o.push([id, name || "as it is", r.lines, r.inside]); } } return { size: parseFloat(getComputedStyle(document.documentElement).fontSize), o };`);
  }
  return out;
}, { ...PHONE, scale: 1 });
