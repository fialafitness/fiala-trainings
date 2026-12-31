// Run by add-template.test.js in its own process: v394's check round 6 (reviewer B's L-1 to L-4), the real page in headless Chrome, made-up people only.
// argv[2]: the scene (adddbl, dbl, picbn, picwk, slides, slowdrag; and check round 7's focus), then its own arguments (size first); its options in the environment, as each scene reads them.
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
  const seed = (pv, opts = {}) => ev(`__seed({ client: ${opts.client ? "true" : "false"}, view: "training", rows: ${JSON.stringify(opts.rows || [{ id: "a", label: "1", name: "Barbell bench press" }, { id: "b", label: "2a", name: "Lat Pulldown" }, { id: "c", label: "2b", name: "Seated Row" }, { id: "d", label: "3", name: "Face Pull" }, { id: "e", label: "4", name: "Plank" }])}, c: ${JSON.stringify(opts.c || {})}, t: ${JSON.stringify(opts.t || {})} });
    const TPL = "${TPL}", R = ${R};
    maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
    const many = ${opts.many || 2};
    const names = ["Arms","Core","Legs","Back","Chest","Shoulders","Glutes","Full body","Mobility","Cardio"];
    for (let k = 0; k < many; k++) maps.trainings.set("tp" + (k + 1), { id: "tp" + (k + 1), clientId: TPL, title: names[k] || ("T" + k), date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 + k }, rows: k === 0 ? [R("x1", "1", "Biceps curl"), R("x2", "2a", "Triceps pushdown"), R("x3", "2b", "Hammer Curl")] : [R("y" + k, "1", "Dead Bug")] });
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
if (SCENE === "adddbl") {
const { MAC, opts } = sizeOpts(process.argv[2]); const gap = +(process.argv[3] || 300), how = process.argv[4] || "row", pre = process.argv[5];
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(process.env.PV === "1", { many: +(process.env.MANY || 3) });
  const where = () => h.ev(`const v = i.get().view; const t = maps.trainings.get("t1"); return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + " choosing=" + !!fns.choosing().pickFor + " rows=" + t.rows.length + " done=" + t.rows.map((r) => r.setsDone + (r.done ? "D" : "") + (r.weights.filter(Boolean).length ? "w" : "")).join(",") + " pv=" + !$("pvSheet").hidden + " y=" + Math.round(scrollY) + " focus=" + (document.activeElement && document.activeElement !== document.body ? (document.activeElement.id || document.activeElement.className) : "body") + " menu=" + !$("whenBg").hidden;`);
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000);
  let pt;
  if (how === "row") pt = await h.mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "${process.env.TID || "tp1"}").querySelector(".tpl-use")`, !process.env.NOSCROLL);
  else { await h.press(await h.mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "${process.env.TID || "tp1"}").querySelector("button")`)); await sleep(1200); pt = await h.mid(`$("pvGo")`, false); }
  out.pt = pt;
  const W = +(process.env.WHEEL || 0), WN = +(process.env.WHEELN || 1), WAT = +(process.env.WHEELAT || -1);
  const wheelNow = async () => { for (let k = 0; k < WN; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt.x, y: pt.y, deltaX: +(process.env.WX || 0), deltaY: W }); await sleep(16); } };
  if (MAC) {
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    if ((W || process.env.WX) && WAT >= 0) { await sleep(WAT); await wheelNow(); await sleep(Math.max(0, gap - WAT - WN * 16)); } else await sleep(gap);
    out.underSecond = await h.at(pt); out.y1 = await h.ev(`return Math.round(scrollY);`);
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 2 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 2 });
  } else { await h.press(pt); await sleep(gap); out.underSecond = await h.at(pt); await h.press(pt); }
  await sleep(1200); out.after = await where();
  if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); }
  return out;
}, opts);
}
if (SCENE === "dbl") {
const { MAC, opts } = sizeOpts(process.argv[2]); const gap = +(process.argv[3] || 300), tgt = process.argv[4] || "folder", xpos = process.argv[5] || "right", pre = process.argv[6];
const INSIDE = +(process.env.INSIDE || 14), MANY = +(process.env.MANY || 1), MODE = process.env.MODE || "add";
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(process.env.PV === "1", { many: MANY, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < ${INSIDE}; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet Squat")] });` });
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " choosing=" + !!fns.choosing().pickFor + " rows=" + maps.trainings.get("t1").rows.length + " pv=" + !$("pvSheet").hidden + (!$("pvSheet").hidden ? " pvTitle=" + $("pvTitle").textContent : "") + " y=" + Math.round(scrollY);`);
  if (MODE === "add") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  else if (MODE === "from") { await h.ev(`const t = maps.trainings.get("t1"); t.rows = []; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`); await h.press(await h.mid(`[...document.querySelectorAll("button")].find((b) => /From Template/.test(b.textContent) && b.getClientRects().length)`)); await sleep(1000); }
  out.s0 = await where();
  let sel;
  if (tgt === "folder") sel = `[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`;
  else sel = `[...document.querySelectorAll("#tplList li")].find((li) => li.dataset.tid === "${process.env.TID || "tp1"}").querySelector("button")`;
  const fr = await h.ev(`const b = ${sel}; ${process.env.NOSCROLL ? "" : 'b.scrollIntoView({ block: "' + (process.env.BLOCK || "center") + '" }); await __wait(200);'} const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom };`);
  const pt = { x: xpos === "right" ? fr.r - 30 : xpos === "mid" ? (fr.l + fr.r) / 2 : fr.l + 60, y: (fr.t + fr.b) / 2 }; out.pt = pt;
  const W = +(process.env.WHEEL || 0), WN = +(process.env.WHEELN || 1), WAT = +(process.env.WHEELAT || -1);
  const wheelNow = async () => { for (let k = 0; k < WN; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: pt.x, y: pt.y, deltaX: 0, deltaY: W }); await sleep(16); } };
  if (MAC) {
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    if (W && WAT >= 0) { await sleep(WAT); await wheelNow(); await sleep(Math.max(0, gap - WAT - WN * 16)); } else await sleep(gap);
    out.underSecond = await h.at(pt); out.y1 = await h.ev(`return Math.round(scrollY);`);
    await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: +(process.env.CC2 || 2) }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: +(process.env.CC2 || 2) });
  } else { await h.press(pt); await sleep(gap); out.underSecond = await h.at(pt); await h.press(pt); }
  await sleep(1500); out.after = await where();
  if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); }
  return out;
}, opts);
}
if (SCENE === "picbn") {
const { MAC, opts } = sizeOpts(process.argv[2]); const route = process.argv[3] || "open", how = process.argv[4] || "add", pre = process.argv[5];
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " back='" + ($("back").hidden ? "-" : $("backLabel").textContent) + "' choosing=" + !!fns.choosing().pickFor + " rows=" + (maps.trainings.get("t1") ? maps.trainings.get("t1").rows.length : "-");`);
  const shots = () => h.ev(`const o = {}; for (const k of fns.shotKeys()) { const s = fns.shotOf(k); const t = s ? s.textContent : ""; o[k.replace("${TPL}", "TPL").replace(/\\/+\\|\\|$/, "")] = s ? (/Choose a workout/.test(t) ? "CHOOSING adds=" + s.querySelectorAll(".tpl-use").length : "own adds=" + s.querySelectorAll(".tpl-use").length + " " + t.replace(/\\s+/g, " ").trim().slice(0, 40)) : null; } return o;`);
  const under = () => h.ev(`const u = document.querySelector(".swipe-under"); if (!u) return "no layer"; const t = u.textContent.replace(/\\s+/g, " ").trim(); return { has: !!u.querySelector("section"), pickNote: /Choose a workout/.test(t), adds: u.querySelectorAll(".tpl-use").length, text: t.slice(0, 200) };`);
  const peek = async () => {
    if (MAC) { for (let k = 0; k < 5; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 600, y: 400, deltaX: -30, deltaY: 0 }); await sleep(16); } await sleep(120); const u = await under(); if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); } await sleep(1500); return u; }
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 4, y: 400, id: 1 }] });
    for (let k = 1; k <= 10; k++) { await sleep(20); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + k * 20, y: 401, id: 1 }] }); }
    await sleep(200); const u = await under(); if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); }
    for (let k = 11; k <= 16; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + k * 20, y: 401, id: 1 }] }); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1200); return u;
  };
  await h.seed(false, { many: 4, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < 4; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet Squat")] });
    maps.clients.set("c2", { id: "c2", name: "Sam Lee", email: "sam@example.com", unit: "lb", notes: { log: [] } }); maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("s1", "1", "Squat")] }); i.set({ syncedOnce: true }); fns.bnNews();` });
  await h.ev(`fns.go({ name: "clients" }); await __wait(300); fns.go({ name: "client", id: "${TPL}" }); await __wait(600); return true;`);
  if (process.env.OWNFOLDER) { await h.press(await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`)); await sleep(1200); }
  out.start = await where();
  await h.press({ x: 200, y: 760 }); await sleep(300);   // a touch seen (pictures start)
  if (route === "open" || route === "show") {
    await h.ev(`fns.addedOn({ cid: "c1", line: "Arms", tail: " \\u00b7 today", day: fns.today()${route === "open" ? ', id: "t1"' : ""} }); await __wait(300); return true;`);
    await h.press(await h.mid(`$("addedGo")`, false)); await sleep(1000);
    if (route === "show") { await h.ev(`fns.go({ name: "training", id: "t1" }); await __wait(800); return true;`); }
  } else { await h.ev(`fns.go({ name: "client", id: "c1" }); await __wait(500); fns.go({ name: "training", id: "t1" }); await __wait(800); return true;`); }
  out.before = await where();
  out.keysBefore = await h.ev(`return fns.shotKeys();`);
  if (process.env.FROM) { await h.ev(`const t = maps.trainings.get("t1"); t.rows = []; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`); await h.press(await h.mid(`[...document.querySelectorAll("button")].find((b) => /From Template/.test(b.textContent) && b.getClientRects().length)`)); await sleep(1000); }
  else { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  if (process.env.FOLDER) { await h.press(await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`)); await sleep(1200); }
  out.choosing = await where(); out.shotsChoosing = await shots();
  if (!process.env.NOBANNER) {
    await h.ev(`const r = maps.trainings.get("t2").rows[0]; r.clientNote = "Knee hurts a bit"; r.clientNoteBy = "client"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(600); await fns.bnGo(); await __wait(900); return true;`);
    out.over = await where(); out.shotsOver = await shots();
    out.backs = [];
    if (process.env.SWIPEBN) { for (let k = 0; k < 2; k++) { await h.press(await h.mid(`$("back")`, false)); await sleep(1200); } /* Sam's Notes, then Sam's page (the owner's rule of 30 Dec 2026) */ out.onSam = await where(); out.shotsSam = await shots(); out.underBn = await peek(); out.afterBn = await where(); return out; }
    for (let k = 0; k < 4; k++) { await h.press(await h.mid(`$("back")`, false)); await sleep(1200); const w = await where(); out.backs.push(w); if (/choosing=true/.test(w)) break; }
  }
  if (how === "swipe") { out.shotsBack = await shots(); out.underIn = await peek(); out.afterIn = await where(); return out; }
  if (how === "add") await h.press(await h.mid(`[...document.querySelectorAll("#tplList li")].find((li) => li.querySelector(".tpl-use") && !li.querySelector(".tpl-use").disabled).querySelector(".tpl-use")`));
  else if (how === "cancel") await h.press(await h.mid(`$("pickCancel")`, false));
  else if (how === "back") await h.press(await h.mid(`$("back")`, false));
  await sleep(1800);
  out.landed = await where(); out.shotsLanded = await shots();
  out.keysAfter = await h.ev(`return fns.shotKeys();`);
  if (route === "show") { await h.press(await h.mid(`$("back")`, false)); await sleep(1000); out.herPage = await where(); }
  out.under = await peek();
  out.after = await where();
  return out;
}, opts);
}
if (SCENE === "picwk") {
const { MAC, opts } = sizeOpts(process.argv[2]); const pre = process.argv[3];
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " back='" + ($("back").hidden ? "-" : $("backLabel").textContent) + "' choosing=" + !!fns.choosing().pickFor + " title=" + (maps.trainings.get("t1") || {}).title + " y=" + Math.round(scrollY);`);
  const under = () => h.ev(`const u = document.querySelector(".swipe-under"); if (!u) return "no layer"; const t = u.textContent.replace(/\\s+/g, " ").trim(); return { has: !!u.querySelector("section"), old: /90 sec/.test(t), now: /45 sec/.test(t), y: u.querySelector(".nav-shot") ? u.querySelector(".nav-shot").dataset.y : null, text: t.slice(0, 120) };`);
  const peek = async () => {
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 4, y: 400, id: 1 }] });
    for (let k = 1; k <= 10; k++) { await sleep(20); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + k * 20, y: 401, id: 1 }] }); }
    await sleep(200); const u = await under(); if (pre) { const s = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(pre + ".png", Buffer.from(s.result.data, "base64")); }
    for (let k = 11; k <= 16; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 4 + k * 20, y: 401, id: 1 }] }); }
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(1200); return u;
  };
  await h.seed(false, { many: 4, extra: `maps.clients.set("c2", { id: "c2", name: "Sam Lee", email: "sam@example.com", unit: "lb", notes: { log: [] } }); maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("s1", "1", "Squat")] }); i.set({ syncedOnce: true }); fns.bnNews();` });
  await h.press({ x: 200, y: 760 }); await sleep(300);
  await h.ev(`fns.go({ name: "clients" }); await __wait(300); fns.go({ name: "client", id: "c1" }); await __wait(400); fns.go({ name: "training", id: "t1" }); await __wait(600); fns.go({ name: "client", id: "c1" }, false); await __wait(500); fns.go({ name: "training", id: "t1" }); await __wait(600); const t = maps.trainings.get("t1"); t.title = "Push day"; for (const r of t.rows) r.rest = "45 sec"; i.set({ renderedTraining: null }); fns.render(); await __wait(400); window.scrollTo(0, 700); await __wait(300); return true;`);
  out.before = await where();
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000);
  out.choosing = await where();
  if (process.env.BANNER) {
    await h.ev(`const r = maps.trainings.get("t2").rows[0]; r.clientNote = "Knee hurts a bit"; r.clientNoteBy = "client"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(600); await fns.bnGo(); await __wait(900); return true;`);
    out.backs = [];
    for (let k = 0; k < 4; k++) { await h.press(await h.mid(`$("back")`, false)); await sleep(1200); const w = await where(); out.backs.push(w); if (/choosing=true/.test(w)) break; }
  }
  out.under = await peek();
  out.after = await where();
  return out;
}, opts);
}
if (SCENE === "slides") {
const { MAC, opts } = sizeOpts(process.argv[2]); const N = +(process.argv[3] || 10), a = +(process.argv[4] || 3), b = +(process.argv[5] || 4), gap = +(process.argv[6] || 400), MODE = process.env.MODE || "add";
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  let extra = `const C = maps.clients.get(TPL); C.folders = [{ id: "f1", kind: "folder", name: "12-week block", parent: null, at: "2026-12-01" }]; for (let s = 1; s <= ${N}; s++) { C.folders.push({ id: "s" + s, kind: "slide", name: "Week " + s, parent: "f1", at: "2026-12-" + String(s).padStart(2, "0") }); for (let k = 0; k < 3; k++) maps.trainings.set("ts" + s + "_" + k, { id: "ts" + s + "_" + k, clientId: TPL, title: "W" + s + " day " + (k + 1), date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "s" + s, phase: 0, stage: 0, n: 100 + s * 10 + k }, rows: [R("z" + s + k, "1", "Goblet Squat")] }); }`;
  await h.seed(false, { many: 1, extra });
  const where = () => h.ev(`const v = i.get().view; const on = document.querySelector("#tplList .seg.stages button.on"); return v.name + (v.folder ? " f=" + v.folder : "") + (v.slide ? " slide=" + v.slide : "") + " choosing=" + !!fns.choosing().pickFor + " on=" + (on ? on.textContent : "-") + " rows=" + maps.trainings.get("t1").rows.length;`);
  if (MODE === "add") { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  else { await h.ev(`fns.go({ name: "client", id: "${TPL}" }); await __wait(600); return true;`); }
  await h.press(await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("12-week block"))`)); await sleep(1300);
  out.s0 = await where();
  const tab = (n) => h.ev(`const b = [...document.querySelectorAll("#tplList .seg.stages button")].find((x) => x.textContent.trim() === "Week ${"${n}"}"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.round(r.width) };`.replace("${n}", "")).then((x) => x);
  const tA = await h.ev(`const b = [...document.querySelectorAll("#tplList .seg.stages button")].find((x) => x.textContent.trim() === "Week ${a}"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.round(r.width) };`);
  const tB = await h.ev(`const b = [...document.querySelectorAll("#tplList .seg.stages button")].find((x) => x.textContent.trim() === "Week ${b}"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.round(r.width) };`);
  out.tA = tA; out.tB = tB; out.dist = Math.round(Math.hypot(tA.x - tB.x, tA.y - tB.y));
  await h.press(tA); await sleep(gap); out.s1 = await where(); await h.press(tB); await sleep(700); out.s2 = await where();
  out.hold = await h.ev(`const a = fns.addHoldNow && fns.addHoldNow(); return a ? a.map((v) => v == null ? null : Math.round(v)) : null;`);
  return out;
}, opts);
}
if (SCENE === "slowdrag") {
const { MAC, opts } = sizeOpts(process.argv[2]); const g1 = +(process.argv[3] || 250), g2 = +(process.argv[4] || 120), dx = +(process.argv[5] || 340);
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(false, { many: 2, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < 14; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet Squat")] });` });
  const where = () => h.ev(`const v = i.get().view; return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " choosing=" + !!fns.choosing().pickFor + " rows=" + maps.trainings.get("t1").rows.length + " pv=" + !$("pvSheet").hidden + " y=" + Math.round(scrollY);`);
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000);
  const f = await h.mid(`[...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block"))`);
  const pt = { x: 350, y: f.y }; out.pt = pt;
  const t0 = Date.now();
  await h.press(pt); await sleep(g1);
  const a = { x: dx, y: pt.y + 10 }, b = { x: dx, y: pt.y - 150 };
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y, id: 1 }] });
  for (let k = 1; k <= 12; k++) { await sleep(25); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: a.x, y: a.y + (b.y - a.y) * k / 12, id: 1 }] }); }
  await sleep(150); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  out.yAfterDrag = await h.ev(`return Math.round(scrollY);`);
  await sleep(g2); out.under = await h.at(pt); out.tTap = Date.now() - t0;
  await h.press(pt); await sleep(1300); out.s1 = await where();
  return out;
}, opts);
}
if (SCENE === "focus") {
const { MAC, opts } = sizeOpts(process.argv[2]); const gap = +(process.argv[3] || 370);
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};   /* (check round 7, M-1) a Mac's double click on a folder's row: the held second press leaves no keyboard place on the Add under it, and a Space later adds nothing */
  await h.seed(false, { many: 1, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < 4; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet Squat")] });` });
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000);
  const fr = await h.ev(`const b = [...document.querySelectorAll("#tplList button")].find((x) => x.textContent.trim().startsWith("Strength block")); b.scrollIntoView({ block: "center" }); await __wait(200); const r = b.getBoundingClientRect(); return { x: r.right - 30, y: (r.top + r.bottom) / 2 };`);
  await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: fr.x, y: fr.y });
  await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: fr.x, y: fr.y, button: "left", clickCount: 1 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: fr.x, y: fr.y, button: "left", clickCount: 1 });
  await sleep(gap); out.under = await h.at(fr);
  await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: fr.x, y: fr.y, button: "left", clickCount: 2 }); await sleep(40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: fr.x, y: fr.y, button: "left", clickCount: 2 });
  await sleep(1300); out.focus = await h.focus();
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: " ", code: "Space", windowsVirtualKeyCode: 32 }); await sleep(1200);
  out.after = await h.ev(`const v = i.get().view; return v.name + (v.folder ? " f=" + v.folder : "") + " choosing=" + !!fns.choosing().pickFor + " rows=" + maps.trainings.get("t1").rows.length;`);
  return out;
}, opts);
}
