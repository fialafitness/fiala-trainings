// Run by add-template.test.js in its own process: v394's check round 5 (reviewer B's K-1 to K-5), the real page in headless Chrome, made-up people only.
// argv[2]: the scene (backback, pager, xback, scrolltap, pic), then its own arguments (size first); STANDALONE=1 for the home-screen app.
import fs from "node:fs";
// r3B helpers (real page in headless Chrome, real CDP input); works on v393 and v394 copies
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TPL = "00000000-0000-4000-8000-0000000000f1";
function mk(p, MAC) {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const press = async (pt, ms = 40, count = 1) => {
    if (!pt) return false;
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: count }); await sleep(ms); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: count }); }
    else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    return true;
  };
  const drag = async (a, b, steps = 10, ms = 16) => {
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: a.x, y: a.y, deltaX: 0, deltaY: a.y - b.y }); await sleep(300); return; }
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y, id: 1 }] });
    for (let k = 1; k <= steps; k++) { await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x + (b.x - a.x) * k / steps, y: a.y + (b.y - a.y) * k / steps, id: 1 }] }); }
    await sleep(ms); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
  };
  const wheel = async (pt, dy) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y }); await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt.x, y: pt.y, deltaX: 0, deltaY: dy }); await sleep(350); };
  const key = async (k, code, vk, n = 1, mods = 0) => { for (let j = 0; j < n; j++) { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: mods, ...(k === "Enter" ? { text: "\r" } : k === " " ? { text: " " } : {}) }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: mods }); await sleep(70); } };
  const mid = (sel, scroll = true) => ev(`const el = ${sel}; if (!el || !el.getClientRects().length) return null; ${scroll ? 'el.scrollIntoView({ block: "center" }); await __wait(150);' : ""} const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const R = `(id, label, name) => ({ id, label, name, sets: 3, reps: "10", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] })`;
  const seed = (pv, opts = {}) => ev(`__seed({ client: ${opts.client ? "true" : "false"}, view: "training", rows: ${JSON.stringify(opts.rows || [{ id: "a", label: "1", name: "Barbell bench press" }, { id: "b", label: "2a", name: "Lat pulldown" }, { id: "c", label: "2b", name: "Seated row" }, { id: "d", label: "3", name: "Face pull" }, { id: "e", label: "4", name: "Plank" }])}, c: ${JSON.stringify(opts.c || {})}, t: ${JSON.stringify(opts.t || {})} });
    const TPL = "${TPL}", R = ${R};
    maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
    const many = ${opts.many || 2};
    const names = ["Arms","Core","Legs","Back","Chest","Shoulders","Glutes","Full body","Mobility","Cardio"];
    for (let k = 0; k < many; k++) maps.trainings.set("tp" + (k + 1), { id: "tp" + (k + 1), clientId: TPL, title: names[k] || ("T" + k), date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 + k }, rows: k === 0 ? [R("x1", "1", "Biceps curl"), R("x2", "2a", "Triceps pushdown"), R("x3", "2b", "Hammer curl")] : [R("y" + k, "1", "Dead bug")] });
    ${opts.extra || ""}
    try { fns.setPreview(${pv ? "true" : "false"}); } catch (_) {} i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); fns.render(); window.scrollTo(0, 0); await __wait(400); return true;`);
  const menuRow = (label) => ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b || $("whenBg").hidden) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const pop = () => ev(`const p = $("whenPop"), bg = $("whenBg"); if (bg.hidden) return { open: false }; const r = p.getBoundingClientRect(), b4 = getComputedStyle(p, "::before"), af = getComputedStyle(p, "::after"), cs = getComputedStyle(p); const rows = [...p.querySelectorAll(".wopt")].map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent.trim(), top: Math.round(q.top), bot: Math.round(q.bottom), vis: q.top >= r.top - 0.5 && q.bottom <= r.bottom + 0.5 && q.top >= 0 && q.bottom <= innerHeight }; });
    return { open: true, cls: p.className, top: Math.round(r.top), bot: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), sh: p.scrollHeight, ch: p.clientHeight, st: Math.round(p.scrollTop), maxH: p.style.maxHeight, ovf: cs.overflowY, before: b4.display + (b4.display !== "none" ? " top=" + b4.top : ""), after: af.display, over: p.dataset.overAnchor || null, vh: innerHeight, vw: innerWidth, rows };`);
  const close = () => ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300); return $("whenBg").hidden;`);
  const at = (pt) => ev(`const el = document.elementFromPoint(${pt.x}, ${pt.y}); if (!el) return null; return (el.closest("[id]") || {}).id + " > " + el.tagName + "." + el.className + " '" + (el.textContent || "").trim().slice(0, 40) + "'";`);
  const focus = () => ev(`const a = document.activeElement; return !a || a === document.body ? "body" : (a.id || (a.className + " '" + (a.textContent || "").trim().slice(0, 30) + "'"));`);
  return { ev, press, drag, wheel, key, mid, seed, menuRow, pop, close, at, focus };
}
const MACOPTS = { width: 1280, height: 800, scale: 1, mobile: false, touch: false };
const PHONEOPTS = { width: 402, height: 812, scale: 1, mobile: true, touch: true };
function sizeOpts(arg) { // "phone:874x402" | "mac:1280x420"
  const [kind, wh] = (arg || "phone:402x812").split(":"), [w, h] = wh.split("x").map(Number);
  const o = kind === "mac" ? { MAC: true, opts: { width: w, height: h, scale: 1, mobile: false, touch: false } } : { MAC: false, opts: { width: w, height: h, scale: 1, mobile: true, touch: true } };
  if (process.env.STANDALONE) o.opts.init = `try { Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); } catch (_) {}`;
  return o;
}

const SCENE = process.argv[2];
process.argv.splice(2, 1);
if (SCENE === "backback") {
const { MAC, opts } = sizeOpts(process.argv[2]); const gap = +(process.argv[3] || 500), mode = process.argv[4] || "add";
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  if (process.env.FROMHER) await h.ev(`return true;`);
  await h.seed(false, { many: 3, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < 4; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet squat")] });` });
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " choosing=" + !!fns.choosing().pickFor + " back='" + ($("back").hidden ? "-" : $("backLabel") ? $("backLabel").textContent : "") + "' depth=" + (history.state && history.state.fiala);`);
  if (process.env.FROMHER) await h.ev(`fns.go({ name: "clients" }); await __wait(300); fns.go({ name: "client", id: "c1" }); await __wait(400); fns.go({ name: "training", id: "t1" }); await __wait(600); return true;`);
  if (mode === "add") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  else if (mode === "from") { await h.ev(`const t = maps.trainings.get("t1"); t.rows = []; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`); await h.press(await h.mid(`[...document.querySelectorAll("button")].find((b) => /From template/.test(b.textContent) && b.getClientRects().length)`)); await sleep(1000); }
  else if (mode === "own") { await h.ev(`fns.go({ name: "client", id: "c1" }); await __wait(400); fns.go({ name: "client", id: "${TPL}" }); await __wait(600); return true;`); }
  if (!process.env.NOFOLDER) { await h.press(await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`)); await sleep(1300); }
  out.s0 = await where();
  const b = await h.mid(`$("back")`, false);
  await h.press(b); await sleep(gap); out.s1 = await where(); await h.press(b); await sleep(1300);
  out.s2 = await where();
  return out;
}, opts);
}
if (SCENE === "pager") {
const { MAC, opts } = sizeOpts(process.argv[2]); const gap = +(process.argv[3] || 500), mode = process.argv[4] || "add", btn = process.argv[5] || "pvNext";
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(false, { many: 6 });
  const title = () => h.ev(`return $("pvSheet").hidden ? "-" : $("pvTitle").textContent;`);
  if (mode === "add") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  else if (mode === "own") { await h.ev(`fns.go({ name: "client", id: "${TPL}" }); await __wait(600); return true;`); }
  out.page = await h.ev(`const v = i.get().view; return v.name + " choosing=" + !!fns.choosing().pickFor + " addFor=" + !!fns.addForNow();`);
  // open the preview on the first template's card
  const li = await h.mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector("button")`);
  await h.press(li); await sleep(1200);
  out.t0 = await title();
  const nx = await h.mid(`$("${btn}")`, false); out.nx = nx;
  if (btn === "pvPrev") { await h.press(await h.mid(`$("pvNext")`, false)); await sleep(1500); await h.press(await h.mid(`$("pvNext")`, false)); await sleep(1500); out.t0b = await title(); }
  await h.press(nx); await sleep(gap); out.t1 = await title(); await h.press(nx); await sleep(1200); out.t2 = await title();
  out.hold = await h.ev(`const a = fns.addHoldNow && fns.addHoldNow(); return a ? a.map((v) => v == null ? null : Math.round(v)) : null;`);
  return out;
}, opts);
}
if (SCENE === "xback") {
const { MAC, opts } = sizeOpts(process.argv[2]); const gap = +(process.argv[3] || 600), mode = process.argv[4] || "add", tgt = process.argv[5] || "back";
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(false, { many: 6 });
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + " choosing=" + !!fns.choosing().pickFor + " pv=" + !$("pvSheet").hidden + " rows=" + maps.trainings.get("t1").rows.length;`);
  if (mode === "add") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  else if (mode === "from") { await h.ev(`const t = maps.trainings.get("t1"); t.rows = []; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`); await h.press(await h.mid(`[...document.querySelectorAll("#rows button, #rows .btn, button")].find((b) => /From template/.test(b.textContent) && b.getClientRects().length)`)); await sleep(1000); }
  out.s0 = await where();
  await h.press(await h.mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp1").querySelector("button")`)); await sleep(1200);
  out.s1 = await where();
  const x = await h.mid(`$("pvX")`, false), b = await h.mid(tgt === "back" ? `$("back")` : tgt, false); out.x = x; out.b = b; out.dist = Math.round(Math.hypot(x.x - b.x, x.y - b.y));
  await h.press(x); await sleep(gap); out.under = await h.at(b); await h.press(b); await sleep(1200);
  out.s2 = await where();
  return out;
}, opts);
}
if (SCENE === "scrolltap") {
const { MAC, opts } = sizeOpts(process.argv[2]); const g1 = +(process.argv[3] || 300), g2 = +(process.argv[4] || 250), mode = process.argv[5] || "add";
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(false, { many: 2, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < 14; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet squat")] });` });
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " choosing=" + !!fns.choosing().pickFor + " rows=" + maps.trainings.get("t1").rows.length + " pv=" + !$("pvSheet").hidden + " y=" + Math.round(scrollY);`);
  if (mode === "add") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  else { await h.ev(`const t = maps.trainings.get("t1"); t.rows = []; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`); await h.press(await h.mid(`[...document.querySelectorAll("button")].find((b) => /From template/.test(b.textContent) && b.getClientRects().length)`)); await sleep(1000); }
  const f = await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`);
  // the Add column, at the folder row's height
  const pt = { x: 350, y: f.y }; out.pt = pt;
  await h.press(pt); await sleep(g1); out.s0 = await where();
  if (MAC) await h.wheel(pt, 300); else { const dx = +(process.env.DX || 200), a = { x: dx, y: f.y + 20 }, b = { x: dx, y: f.y - 220 }; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y, id: 1 }] }); for (let k = 1; k <= 6; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x, y: a.y + (b.y - a.y) * k / 6, id: 1 }] }); } await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  out.t = await h.ev(`return Math.round(scrollY);`);
  await sleep(g2);
  out.under = await h.at(pt); out.yb = await h.ev(`return Math.round(scrollY);`);
  await h.press(pt); await sleep(1300); out.s1 = await where();
  return out;
}, opts);
}
if (SCENE === "pic") {
const { MAC, opts } = sizeOpts(process.argv[2]); const route = process.argv[3] || "open", how = process.argv[4] || "add", pre = process.argv[5];
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " back='" + ($("back").hidden ? "-" : $("backLabel").textContent) + "' choosing=" + !!fns.choosing().pickFor;`);
  const under = () => h.ev(`const u = document.querySelector(".swipe-under"); if (!u) return "no layer"; const t = u.textContent.replace(/\\s+/g, " ").trim(); return { has: !!u.querySelector("section"), pickNote: /Choose a workout/.test(t), adds: u.querySelectorAll(".tpl-use").length, chevs: u.querySelectorAll(".chev").length, text: t.slice(0, 160) };`);
  const peek = async () => {
    if (MAC) { for (let k = 0; k < 5; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 600, y: 400, deltaX: -30, deltaY: 0 }); await sleep(16); } await sleep(120); const u = await under(); if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); } await sleep(1500); return u; }
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 4, y: 400, id: 1 }] });
    for (let k = 1; k <= 10; k++) { await sleep(20); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + k * 20, y: 401, id: 1 }] }); }
    await sleep(200); const u = await under(); if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); }
    for (let k = 11; k <= 16; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + k * 20, y: 401, id: 1 }] }); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1200); return u;
  };
  await h.seed(false, { many: 4, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < 4; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet squat")] });` });
  // the Templates page as he reaches it: the Clients page, then Templates (a real tap on the page's own row is not needed: go())
  await h.ev(`fns.go({ name: "clients" }); await __wait(300); fns.go({ name: "client", id: "${TPL}" }); await __wait(600); return true;`);
  if (process.env.FOLDER) { await h.press(await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`)); await sleep(1200); }
  out.start = await where();
  await h.press({ x: 200, y: 700 }); await sleep(300);   // a touch seen (pictures start)
  if (route === "open" || route === "show") {
    await h.ev(`fns.addedOn({ cid: "c1", line: "Arms", tail: " \\u00b7 today", day: fns.today()${route === "open" ? ', id: "t1"' : ""} }); await __wait(300); return true;`);
    await h.press(await h.mid(`$("addedGo")`, false)); await sleep(1000);
    if (route === "show") { await h.ev(`fns.go({ name: "training", id: "t1" }); await __wait(800); return true;`); }
  } else { await h.ev(`fns.go({ name: "client", id: "c1" }); await __wait(500); fns.go({ name: "training", id: "t1" }); await __wait(800); return true;`); }
  out.before = await where();
  if (how !== "none") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  out.choosing = await where();
  if (how === "none") {} else if (how === "add") await h.press(await h.mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "tp2").querySelector(".tpl-use")`));
  else if (how === "cancel") await h.press(await h.mid(`$("pickCancel")`, false));
  else await h.press(await h.mid(`$("back")`, false));
  await sleep(1800);
  out.landed = await where();
  if (route === "show") { await h.press(await h.mid(`$("back")`, false)); await sleep(1000); out.herPage = await where(); }
  out.under = await peek();
  out.after = await where();
  return out;
}, opts);
}
