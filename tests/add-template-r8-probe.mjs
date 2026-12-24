// Run by add-template.test.js in its own process: v394's check round 8 (reviewer B's N-1 to N-3), the real page in headless Chrome, made-up people only.
// argv[2]: the scene (seq: a scripted sequence of real inputs, its steps as JSON; bn: the message banner over the choosing list; press3, check round 10's: Chrome's own tap gesture, :active while down; seq16b, check round 16's (raw presses, the banner's own leaving); seq13, check rounds 13 and 14's (seq12 with slides and wiggles); seq12, check round 12's: steps by place, "row:<id>", "pvGo+dx,dy", "useOf:<id>", "x,y", keys and slides), then its own arguments (size first).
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
  if (process.env.DARK) o.opts.dark = true; if (process.env.SCALE) o.opts.scale = +process.env.SCALE;
  if (process.env.STANDALONE) o.opts.init = `try { Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); } catch (_) {}`;
  return o;
}

const SCENE = process.argv[2];
process.argv.splice(2, 1);
if (SCENE === "seq") {
const { MAC, opts } = sizeOpts(process.argv[2]); const steps = JSON.parse(process.argv[3] || "[]");
const MANY = +(process.env.MANY || 3), INSIDE = +(process.env.INSIDE || 14);
const KEYS = { Enter: ["Enter", 13], Tab: ["Tab", 9], " ": ["Space", 32], Escape: ["Escape", 27], ArrowDown: ["ArrowDown", 40], ArrowUp: ["ArrowUp", 38], ArrowRight: ["ArrowRight", 39], ArrowLeft: ["ArrowLeft", 37] };
await runScene(async (p) => {
  const h = mk(p, MAC), out = { log: [] }, t0 = Date.now(); let last = null;
  await h.seed(process.env.PV === "1", { many: MANY, rows: process.env.ROWS ? JSON.parse(process.env.ROWS) : undefined, extra: `maps.clients.get(TPL).folders = [{ id: "f1", kind: "folder", name: "Strength block", parent: null, at: "2026-12-01" }]; for (let k = 0; k < ${INSIDE}; k++) maps.trainings.set("tf" + k, { id: "tf" + k, clientId: TPL, title: "Inside " + k, date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", folder: "f1", phase: 0, stage: 0, n: 20 + k }, rows: [R("z" + k, "1", "Goblet squat")] }); ${process.env.EXTRA || ""}` });
  const where = () => h.ev(`const v = i.get().view; const t = maps.trainings.get("t1"); return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id || "") + (v.folder ? " f=" + v.folder : "") + " choosing=" + !!fns.choosing().pickFor + " rows=" + (t ? t.rows.length : "-") + " labels=" + (t ? t.rows.map((r) => r.label).join(",") : "") + " done=" + (t ? t.rows.map((r) => r.setsDone + (r.done ? "D" : "")).join(",") : "") + " pv=" + !$("pvSheet").hidden + (!$("pvSheet").hidden ? " pvTitle=" + $("pvBarTitle").textContent : "") + " y=" + Math.round(scrollY) + " focus=" + (document.activeElement && document.activeElement !== document.body ? (document.activeElement.id || document.activeElement.className || document.activeElement.tagName) + "'" + (document.activeElement.textContent || "").trim().slice(0, 20) + "'" : "body") + " menu=" + !$("whenBg").hidden + " ph=" + JSON.stringify(fns.pickHoldNow ? fns.pickHoldNow() : "-") + " ah=" + JSON.stringify(fns.addHoldNow ? fns.addHoldNow() : "-");`);
  if (process.env.FROM) { await h.ev(`const t = maps.trainings.get("t1"); t.rows = []; i.set({ renderedTraining: null }); fns.render(); await __wait(300); return true;`); await h.press(await h.mid(`[...document.querySelectorAll("button")].find((b) => /From template/.test(b.textContent) && b.getClientRects().length)`)); await sleep(1000); }
  else if (!process.env.NOOPEN) { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000); }
  out.start = await where();
  for (const s of steps) {
    const T = () => Date.now() - t0;
    if (s.tap !== undefined) {
      let pt;
      if (typeof s.tap === "object") pt = s.tap;
      else if (s.tap === "last") pt = last;
      else pt = await h.ev(`const el = ${s.tap}; if (!el || !el.getClientRects().length) return null; ${s.scroll ? 'el.scrollIntoView({ block: "' + (s.block || "center") + '" }); await __wait(200);' : ""} const r = el.getBoundingClientRect(); const pos = ${JSON.stringify(s.pos || "mid")}; return { x: pos === "right" ? r.right - 30 : pos === "left" ? r.left + 40 : r.left + r.width / 2, y: pos === "low" ? r.bottom - 6 : r.top + r.height / 2 };`);
      if (!pt) { out.log.push({ t: T(), step: s.name || s.tap, err: "no element" }); continue; }
      if (s.dx || s.dy) pt = { x: pt.x + (s.dx || 0), y: pt.y + (s.dy || 0) };
      last = pt;
      const u = s.noUnder ? null : await h.at(pt);
      if (MAC) {
        await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
        await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: s.cc || 1 }); await sleep(s.hold || 40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: s.cc || 1 });
      } else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(s.hold || 40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
      out.log.push({ t: T(), tap: s.name || "", pt: { x: Math.round(pt.x), y: Math.round(pt.y) }, under: u });
    } else if (s.wheel !== undefined) {
      const x = s.x || (last && last.x) || 600, y = s.y || (last && last.y) || 400;
      for (let k = 0; k < (s.n || 1); k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: s.wx || 0, deltaY: s.wheel }); await sleep(16); }
      out.log.push({ t: T(), wheel: s.wheel, n: s.n || 1, y: await h.ev(`return Math.round(scrollY);`) });
    } else if (s.drag) {
      const [x1, y1, x2, y2] = s.drag, n = s.steps || 10;
      await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x1, y: y1, id: 1 }] });
      for (let k = 1; k <= n; k++) { await sleep(s.ms || 16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x1 + (x2 - x1) * k / n, y: y1 + (y2 - y1) * k / n, id: 1 }] }); }
      await sleep(s.ms || 16); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      out.log.push({ t: T(), drag: s.drag, y: await h.ev(`return Math.round(scrollY);`) });
    } else if (s.key) {
      const [code, vk] = KEYS[s.key] || [s.key, 0];
      await h.key(s.key, code, vk, s.n || 1, s.shift ? 8 : 0);
      out.log.push({ t: T(), key: s.key, n: s.n || 1, focus: await h.focus() });
    } else if (s.where) out.log.push({ t: T(), where: s.where, at: await where() });
    else if (s.under) out.log.push({ t: T(), under: s.under, el: last ? await h.at(last) : null });
    else if (s.js) out.log.push({ t: T(), js: s.name || "", v: await h.ev(s.js) });
    else if (s.sleep) await sleep(s.sleep);
    else if (s.shot) { const r = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(process.env.SHOT + "-" + s.shot + ".png", Buffer.from(r.result.data, "base64")); }
    if (s.wait) await sleep(s.wait);
  }
  out.end = await where();
  return out;
}, opts);
}
if (SCENE === "bn") {
const { MAC, opts } = sizeOpts(process.argv[2]); const SEL = process.argv[3] || ""; const GAP = +(process.argv[4] || 200);
await runScene(async (p) => {
  const h = mk(p, MAC), out = {};
  await h.seed(false, { many: +(process.env.MANY || 10), extra: `maps.clients.set("c2", { id: "c2", name: "Sam Lee", email: "sam@example.com", unit: "lb", notes: { log: [] } }); maps.trainings.set("t2", { id: "t2", clientId: "c2", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("s1", "1", "Squat")] }); i.set({ syncedOnce: true }); fns.bnNews();` });
  await h.press({ x: 200, y: 300 }); await sleep(300);
  await h.ev(`fns.go({ name: "clients" }); await __wait(300); fns.go({ name: "client", id: "c1" }); await __wait(400); fns.go({ name: "training", id: "t1" }); await __wait(600); return 1;`);
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1200);
  if (process.env.SCROLL) await h.ev(`window.scrollTo(0, ${process.env.SCROLL}); await __wait(400); return 1;`);
  await h.ev(`const r = maps.trainings.get("t2").rows[0]; r.clientNote = "Knee hurts a bit"; r.clientNoteBy = "client"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(900); return 1;`);
  const desc = () => h.ev(`const b = $("msgBanner"); if (b.hidden) return "hidden"; const r = b.getBoundingClientRect(); const btns = [...b.querySelectorAll("button, [role=button]")].filter((x) => x.getClientRects().length).map((x) => { const q = x.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2; b.style.visibility = "hidden"; const u = document.elementFromPoint(cx, cy); b.style.visibility = ""; return (x.id || x.className) + " '" + (x.textContent || x.getAttribute("aria-label") || "").trim().slice(0, 18) + "' " + Math.round(q.left) + "-" + Math.round(q.right) + "x" + Math.round(q.top) + "-" + Math.round(q.bottom) + " under=" + (u ? (u.className || u.tagName) + "'" + (u.textContent || "").trim().slice(0, 12) + "'" : "-"); }); return { box: Math.round(r.left) + "-" + Math.round(r.right) + "x" + Math.round(r.top) + "-" + Math.round(r.bottom), cls: b.className, btns };`);
  out.banner = await desc();
  if (process.env.OPEN) { await h.press(await h.mid(`$("msgBanner")`, false)); await sleep(700); out.opened = await desc(); }
  if (process.env.TYPE) { await h.press(await h.mid(`$("mbText")`, false)); await sleep(300); await p.send("Input.insertText", { text: process.env.TYPE }); await sleep(300); out.typed = await desc(); out.sendOn = await h.ev(`return !$("mbSend").disabled;`); }
  if (SEL) {
    const pt = await h.mid(SEL, false); out.pt = pt; out.under = await h.at(pt);
    await h.press(pt); await sleep(GAP); out.uncovered = await h.at(pt); await h.press(pt, 40, MAC && GAP < 500 ? 2 : 1); await sleep(600);
    out.after = await h.ev(`const v = i.get().view, t = maps.trainings.get("t1"); return v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id) + " choosing=" + !!fns.choosing().pickFor + " t1=" + t.rows.map((r) => r.label + " " + r.name).join(" | ");`);
  }
  if (process.env.SHOT) { const r = await p.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(process.env.SHOT, Buffer.from(r.result.data, "base64")); }
  return out;
}, opts);
}
if (SCENE === "press3") {
const { MAC, opts } = sizeOpts(process.argv[2]); const MODE = process.argv[3] || "plain", GAP = +(process.argv[4] || 1300);
await runScene(async (p) => {
  const h = mk(p, MAC), out = { log: [] };
  await h.seed(false, { many: 10 });
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1000);
  const look = (n) => h.ev(`const g = $('pvGo'); return { n: ${JSON.stringify(n)}, op: getComputedStyle(g).opacity, hover: g.matches(':hover'), active: g.matches(':active'), ate: g.classList.contains('pk-ate'), pv: !$('pvSheet').hidden, rows: maps.trainings.get('t1').rows.length };`);
  const tapG = (q, ms) => p.send("Input.synthesizeTapGesture", { x: q.x, y: q.y, duration: ms, tapCount: 1, gestureSourceType: "touch" });
  let q;
  if (MODE === "plain") { await tapG(await h.mid(`[...document.querySelectorAll('#tplList li')].find((l) => l.dataset.tid === 'tp2').querySelector('button')`), 40); await sleep(1500); q = await h.mid(`$("pvGo")`, false); }
  else {
    q = await h.ev(`const li = [...document.querySelectorAll('#tplList li')].find((l) => l.dataset.tid === 'tp8'); const r = li.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 771); await __wait(300); const b = li.querySelector('button').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 };`);
    await tapG(q, 40); await sleep(550); await tapG(q, 40); await sleep(300); out.log.push(await look("after the eaten tap")); await sleep(GAP - 300);
  }
  out.log.push(await look("before"));
  const g = tapG(q, +(process.env.DUR || 450));
  for (const ms of [200, 100]) { await sleep(ms); out.log.push(await look("down +" + ms)); }
  await g; await sleep(30); out.log.push(await look("lift +30")); await sleep(500); out.log.push(await look("lift +530"));
  return out;
}, opts);
}
if (SCENE === "seq12") {
const { MAC, opts } = sizeOpts(process.argv[2]); const STEPS = JSON.parse(process.argv[3] || "[]");
await runScene(async (p) => {
  const h = mk(p, MAC), out = { log: [] };
  const extra = process.env.EXTRA || "";
  await h.seed(process.env.PV === "1", { many: 10, extra });
  await h.ev(`window.__clk = []; const T = () => performance.now(); window.addEventListener("pointerdown", (e) => { if (e.isTrusted) window.__clk.push({ k: "down", ts: Math.round(e.timeStamp), x: Math.round(e.clientX), y: Math.round(e.clientY) }); }, true); window.addEventListener("click", (e) => { if (!e.isTrusted) return; const ph = fns.pickHoldNow(), ah = fns.addHoldNow(), pvs = fns.previewState(); const t = e.target && e.target.closest ? e.target.closest("button, [id]") : null; window.__clk.push({ k: "click", ts: Math.round(e.timeStamp), now: Math.round(T()), d: e.detail, x: Math.round(e.clientX), y: Math.round(e.clientY), tgt: t ? (t.id || t.className) : null, ph: ph ? { x: Math.round(ph.x), y: Math.round(ph.y), until: ph.until == null ? null : Math.round(ph.until) } : null, ah: ah ? ah.map((v) => v == null ? null : Math.round(v)) : null, pv: !!pvs }); setTimeout(() => window.__clk.push({ k: "after", ts: Math.round(T()), ph: (() => { const q = fns.pickHoldNow(); return q ? { x: Math.round(q.x), y: Math.round(q.y), until: q.until == null ? null : Math.round(q.until) } : null; })(), pv: !!fns.previewState(), rows: maps.trainings.get("t1").rows.length, v: i.get().view.name }), 0); }, true); const op = fns.openPreview; return 1;`);
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1400);
  if (process.env.SCROLL) { await h.ev(`window.scrollTo(0, ${+process.env.SCROLL}); return 1;`); await sleep(400); }
  const pvGoBox = await h.ev(`fns.openPreview("tp1"); await __wait(700); const r = $("pvGo").getBoundingClientRect(); fns.closePreview(); await __wait(600); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom };`);
  out.pvGo = pvGoBox;
  let last = null, lastDown = -1e9, cc = 0;
  for (const st of STEPS) {
    if (st.wait) await sleep(st.wait);
    if (st.key) { const VK = { ArrowRight: 39, ArrowLeft: 37, Enter: 13, Tab: 9, Escape: 27 }; await h.key(st.key, st.key, VK[st.key] || 0); out.log.push({ key: st.key, wait: st.wait || 0 }); continue; }
    if (st.slide) { const [x0, y0, x1, y1] = st.slide; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 1 }] }); for (let k = 1; k <= 10; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + (x1 - x0) * k / 10, y: y0 + (y1 - y0) * k / 10, id: 1 }] }); } await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); out.log.push({ slide: st.slide, wait: st.wait || 0, pvT: await h.ev(`return $("pvSheet").hidden ? "" : $("pvBarTitle").textContent;`) }); continue; }
    if (st.js) { out.log.push({ js: await h.ev(st.js) }); continue; }
    let q;
    if (st.at.startsWith("row:")) { const tid = st.at.slice(4); q = await h.ev(`const li = document.querySelector('#tplList li[data-tid="${tid}"], #tplList li[data-fid="${tid}"]'); const b = li.querySelector("button").getBoundingClientRect(); return { x: Math.min(b.right - 10, ${st.x || "b.left + b.width * 0.6"}), y: ${st.y ? st.y : "b.top + b.height / 2"} };`); }
    else if (st.at === "rowUnderGo") { q = await h.ev(`const els = [...document.querySelectorAll("#tplList li > button")].filter((b) => { const r = b.getBoundingClientRect(); return r.top <= ${pvGoBox.y} && r.bottom >= ${pvGoBox.y}; }); if (!els.length) return null; const b = els[0].getBoundingClientRect(); return { x: Math.min(b.right - 10, b.left + b.width * 0.6), y: ${pvGoBox.y}, tid: els[0].closest("li").dataset.tid || els[0].closest("li").dataset.fid };`); if (!q) { out.log.push({ step: st.at, none: true }); continue; } }
    else if (st.at.startsWith("useOf:")) { const tid = st.at.slice(6); q = await h.ev(`const b = document.querySelector('#tplList li[data-tid="${tid}"] .tpl-use').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 };`); }
    else if (st.at.startsWith("pvGo")) { const m = /\+(-?\d+),(-?\d+)/.exec(st.at); q = { x: pvGoBox.x + (m ? +m[1] : 0), y: pvGoBox.y + (m ? +m[2] : 0) }; }
    else if (st.at === "same") q = { ...last };
    else if (st.at.startsWith("same+")) { const m = /\+(-?\d+),(-?\d+)/.exec(st.at); q = { x: last.x + +m[1], y: last.y + +m[2] }; }
    else if (st.at === "dim") q = { x: MAC ? 930 : 200, y: MAC ? 400 : 10 };
    else { const [x, y] = st.at.split(",").map(Number); q = { x, y }; }
    const t0 = Date.now();
    if (MAC) { cc = (t0 - lastDown < 500 && last && Math.hypot(q.x - last.x, q.y - last.y) < 5) ? cc + 1 : 1; lastDown = t0; }
    const under = await h.at(q);
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: q.x, y: q.y, button: "left", clickCount: cc }); await sleep(st.hold || 40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: q.x, y: q.y, button: "left", clickCount: cc }); }
    else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q.x, y: q.y, id: 1 }] }); await sleep(st.hold || 40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    out.log.push({ step: st.at, wait: st.wait || 0, q: { x: Math.round(q.x), y: Math.round(q.y) }, under, cc: MAC ? cc : undefined });
    last = q;
  }
  await sleep(1500);
  out.clk = await h.ev(`return window.__clk;`);
  out.end = await h.ev(`const v = i.get().view, t = maps.trainings.get("t1"); return ($("pvSheet").hidden ? "" : "[" + $("pvBarTitle").textContent + (($("pvGo").classList.contains("pk-ate")) ? " ATE" : "") + "] ") + v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id) + " choosing=" + !!fns.addForNow() + " pv=" + !$("pvSheet").hidden + " rows=" + t.rows.length + " labels=" + t.rows.map((r) => r.label + ":" + r.name).join(",");`);
  return out;
}, opts);
}
if (SCENE === "seq13") {
const { MAC, opts } = sizeOpts(process.argv[2]); const STEPS = JSON.parse(process.argv[3] || "[]");
await runScene(async (p) => {
  const h = mk(p, MAC), out = { log: [] };
  const extra = process.env.EXTRA || "";
  await h.seed(process.env.PV === "1", { many: 10, extra });
  await h.ev(`window.__clk = []; const T = () => performance.now(); window.addEventListener("pointerdown", (e) => { if (e.isTrusted) window.__clk.push({ k: "down", ts: Math.round(e.timeStamp), x: Math.round(e.clientX), y: Math.round(e.clientY) }); }, true); window.addEventListener("click", (e) => { if (!e.isTrusted) return; const ph = fns.pickHoldNow(), ah = fns.addHoldNow(), pvs = fns.previewState(); const t = e.target && e.target.closest ? e.target.closest("button, [id]") : null; window.__clk.push({ k: "click", ts: Math.round(e.timeStamp), now: Math.round(T()), d: e.detail, x: Math.round(e.clientX), y: Math.round(e.clientY), tgt: t ? (t.id || t.className) : null, ph: ph ? { x: Math.round(ph.x), y: Math.round(ph.y), until: ph.until == null ? null : Math.round(ph.until) } : null, ah: ah ? ah.map((v) => v == null ? null : Math.round(v)) : null, pv: !!pvs }); setTimeout(() => window.__clk.push({ k: "after", ts: Math.round(T()), ph: (() => { const q = fns.pickHoldNow(); return q ? { x: Math.round(q.x), y: Math.round(q.y), until: q.until == null ? null : Math.round(q.until) } : null; })(), pv: !!fns.previewState(), rows: maps.trainings.get("t1").rows.length, v: i.get().view.name }), 0); }, true); const op = fns.openPreview; return 1;`);
  await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1400);
  if (process.env.SCROLL) { await h.ev(`window.scrollTo(0, ${+process.env.SCROLL}); return 1;`); await sleep(400); }
  const pvGoBox = await h.ev(`fns.openPreview("tp1"); await __wait(700); const r = $("pvGo").getBoundingClientRect(); fns.closePreview(); await __wait(600); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom };`);
  out.pvGo = pvGoBox;
  let last = null, lastDown = -1e9, cc = 0;
  for (const st of STEPS) {
    if (st.wait) await sleep(st.wait);
    if (st.key) { const VK = { ArrowRight: 39, ArrowLeft: 37, Enter: 13, Tab: 9, Escape: 27 }; await h.key(st.key, st.key, VK[st.key] || 0); out.log.push({ key: st.key, wait: st.wait || 0 }); continue; }
    if (st.slide) { const [x0, y0, x1, y1] = st.slide; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 1 }] }); for (let k = 1; k <= 10; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + (x1 - x0) * k / 10, y: y0 + (y1 - y0) * k / 10, id: 1 }] }); } await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); out.log.push({ slide: st.slide, wait: st.wait || 0, pvT: await h.ev(`return $("pvSheet").hidden ? "" : $("pvBarTitle").textContent;`) }); continue; }
    if (st.wig) { const [dx, dy, n] = st.wig; const b = st.wat === "pvGo" ? { x: pvGoBox.x, y: pvGoBox.y } : st.wat ? { x: st.wat[0], y: st.wat[1] } : { ...last }; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x, y: b.y, id: 1 }] }); for (let k = 1; k <= (n || 4); k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: b.x + dx * k / (n || 4), y: b.y + dy * k / (n || 4), id: 1 }] }); } await sleep(st.hold || 30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); out.log.push({ wig: st.wig, at: b, wait: st.wait || 0 }); last = b; continue; }
    if (st.mwig) { const [dx, dy, n] = st.mwig; const b = st.wat === "pvGo" ? { x: pvGoBox.x, y: pvGoBox.y } : st.wat ? { x: st.wat[0], y: st.wat[1] } : { ...last }; await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x, y: b.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: b.x, y: b.y, button: "left", clickCount: 1 }); for (let k = 1; k <= (n || 4); k++) { await sleep(16); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x + dx * k / (n || 4), y: b.y + dy * k / (n || 4), button: "left", buttons: 1 }); } await sleep(st.hold || 30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b.x + dx, y: b.y + dy, button: "left", clickCount: 1 }); out.log.push({ mwig: st.mwig, at: b, wait: st.wait || 0 }); last = b; continue; }
    if (st.js) { out.log.push({ js: await h.ev(st.js) }); continue; }
    let q;
    if (st.at.startsWith("row:")) { const tid = st.at.slice(4); q = await h.ev(`const li = document.querySelector('#tplList li[data-tid="${tid}"], #tplList li[data-fid="${tid}"]'); const b = li.querySelector("button").getBoundingClientRect(); return { x: Math.min(b.right - 10, ${st.x || "b.left + b.width * 0.6"}), y: ${st.y ? st.y : "b.top + b.height / 2"} };`); }
    else if (st.at === "rowUnderGo") { q = await h.ev(`const els = [...document.querySelectorAll("#tplList li > button")].filter((b) => { const r = b.getBoundingClientRect(); return r.top <= ${pvGoBox.y} && r.bottom >= ${pvGoBox.y}; }); if (!els.length) return null; const b = els[0].getBoundingClientRect(); return { x: Math.min(b.right - 10, b.left + b.width * 0.6), y: ${pvGoBox.y}, tid: els[0].closest("li").dataset.tid || els[0].closest("li").dataset.fid };`); if (!q) { out.log.push({ step: st.at, none: true }); continue; } }
    else if (st.at.startsWith("useOf:")) { const tid = st.at.slice(6); q = await h.ev(`const b = document.querySelector('#tplList li[data-tid="${tid}"] .tpl-use').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 };`); }
    else if (st.at.startsWith("pvGo")) { const m = /\+(-?\d+),(-?\d+)/.exec(st.at); q = { x: pvGoBox.x + (m ? +m[1] : 0), y: pvGoBox.y + (m ? +m[2] : 0) }; }
    else if (st.at === "same") q = { ...last };
    else if (st.at.startsWith("same+")) { const m = /\+(-?\d+),(-?\d+)/.exec(st.at); q = { x: last.x + +m[1], y: last.y + +m[2] }; }
    else if (st.at === "dim") q = { x: MAC ? 930 : 200, y: MAC ? 400 : 10 };
    else { const [x, y] = st.at.split(",").map(Number); q = { x, y }; }
    const t0 = Date.now();
    if (MAC) { cc = (t0 - lastDown < 500 && last && Math.hypot(q.x - last.x, q.y - last.y) < 5) ? cc + 1 : 1; lastDown = t0; }
    const under = await h.at(q);
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: q.x, y: q.y, button: "left", clickCount: cc }); await sleep(st.hold || 40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: q.x, y: q.y, button: "left", clickCount: cc }); }
    else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q.x, y: q.y, id: 1 }] }); await sleep(st.hold || 40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    out.log.push({ step: st.at, wait: st.wait || 0, q: { x: Math.round(q.x), y: Math.round(q.y) }, under, cc: MAC ? cc : undefined });
    last = q;
  }
  await sleep(1500);
  out.clk = await h.ev(`return window.__clk;`);
  out.end = await h.ev(`const v = i.get().view, t = maps.trainings.get("t1"); return ($("pvSheet").hidden ? "" : "[" + $("pvBarTitle").textContent + (($("pvGo").classList.contains("pk-ate")) ? " ATE" : "") + "] ") + v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id) + " choosing=" + !!fns.addForNow() + " pv=" + !$("pvSheet").hidden + " rows=" + t.rows.length + " labels=" + t.rows.map((r) => r.label + ":" + r.name).join(",");`);
  return out;
}, opts);
}
if (SCENE === "seq16b") {
const { MAC, opts } = sizeOpts(process.argv[2]); const STEPS = JSON.parse(process.argv[3] || "[]");
await runScene(async (p) => {
  const h = mk(p, MAC), out = { log: [] };
  const extra = process.env.EXTRA || "";
  await h.seed(process.env.PV === "1", { many: 10, extra });
  await h.ev(`window.__clk = []; const T = () => performance.now(); window.addEventListener("pointerdown", (e) => { if (e.isTrusted) { const mb = $("msgBanner"), mr = mb.getBoundingClientRect(), tg = e.target && e.target.closest ? e.target.closest("button, [id]") : null; window.__clk.push({ k: "down", pid: e.pointerId, pt: e.pointerType, b: e.button, ts: Math.round(e.timeStamp), x: Math.round(e.clientX), y: Math.round(e.clientY), tgt: tg ? (tg.id || tg.className) : null, bn: (mb.hidden ? "H" : mb.className) + " " + Math.round(mr.top) + ".." + Math.round(mr.bottom), now: Math.round(T()) }); } }, true); for (const ty of ["pointerup", "pointercancel", "contextmenu", "mousedown", "mouseup"]) window.addEventListener(ty, (e) => { if (e.isTrusted) window.__clk.push({ k: ty, ts: Math.round(e.timeStamp), now: Math.round(T()), pid: e.pointerId, pt: e.pointerType, b: e.button, x: Math.round(e.clientX), y: Math.round(e.clientY) }); }, true); window.addEventListener("click", (e) => { if (!e.isTrusted) return; const ph = fns.pickHoldNow(), ah = fns.addHoldNow(), pvs = fns.previewState(); const t = e.target && e.target.closest ? e.target.closest("button, [id]") : null; window.__clk.push({ k: "click", ts: Math.round(e.timeStamp), now: Math.round(T()), d: e.detail, x: Math.round(e.clientX), y: Math.round(e.clientY), tgt: t ? (t.id || t.className) : null, ph: ph ? { x: Math.round(ph.x), y: Math.round(ph.y), until: ph.until == null ? null : Math.round(ph.until) } : null, ah: ah ? ah.map((v) => v == null ? null : Math.round(v)) : null, pv: !!pvs }); setTimeout(() => window.__clk.push({ k: "after", ts: Math.round(T()), ph: (() => { const q = fns.pickHoldNow(); return q ? { x: Math.round(q.x), y: Math.round(q.y), until: q.until == null ? null : Math.round(q.until) } : null; })(), pv: !!fns.previewState(), rows: maps.trainings.get("t1").rows.length, v: i.get().view.name }), 0); }, true); const op = fns.openPreview; return 1;`);
  if (!process.env.NOENTER) { await h.press(await h.mid(`$("tMore")`, false)); await sleep(600); await h.press(await h.menuRow("Add Template")); await sleep(1400); }
  if (process.env.SCROLL) { await h.ev(`window.scrollTo(0, ${+process.env.SCROLL}); return 1;`); await sleep(400); }
  const pvGoBox = process.env.NOENTER ? { x: 0, y: 0 } : await h.ev(`fns.openPreview("tp1"); await __wait(700); const r = $("pvGo").getBoundingClientRect(); fns.closePreview(); await __wait(600); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: r.top, b: r.bottom };`);
  out.pvGo = pvGoBox;
  let last = null, lastDown = -1e9, cc = 0;
  for (const st of STEPS) {
    if (st.wait) await sleep(st.wait);
    if (st.key) { const VK = { ArrowRight: 39, ArrowLeft: 37, Enter: 13, Tab: 9, Escape: 27 }; await h.key(st.key, st.key, VK[st.key] || 0); out.log.push({ key: st.key, wait: st.wait || 0 }); continue; }
    if (st.slide) { const [x0, y0, x1, y1] = st.slide; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0, id: 1 }] }); for (let k = 1; k <= 10; k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + (x1 - x0) * k / 10, y: y0 + (y1 - y0) * k / 10, id: 1 }] }); } await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); out.log.push({ slide: st.slide, wait: st.wait || 0, pvT: await h.ev(`return $("pvSheet").hidden ? "" : $("pvBarTitle").textContent;`) }); continue; }
    if (st.wig) { const [dx, dy, n] = st.wig; const b = st.wat === "pvGo" ? { x: pvGoBox.x, y: pvGoBox.y } : st.wat ? { x: st.wat[0], y: st.wat[1] } : { ...last }; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x, y: b.y, id: 1 }] }); for (let k = 1; k <= (n || 4); k++) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: b.x + dx * k / (n || 4), y: b.y + dy * k / (n || 4), id: 1 }] }); } await sleep(st.hold || 30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); out.log.push({ wig: st.wig, at: b, wait: st.wait || 0 }); last = b; continue; }
    if (st.mwig) { const [dx, dy, n] = st.mwig; const b = st.wat === "pvGo" ? { x: pvGoBox.x, y: pvGoBox.y } : st.wat ? { x: st.wat[0], y: st.wat[1] } : { ...last }; await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x, y: b.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: b.x, y: b.y, button: "left", clickCount: 1 }); for (let k = 1; k <= (n || 4); k++) { await sleep(16); await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: b.x + dx * k / (n || 4), y: b.y + dy * k / (n || 4), button: "left", buttons: 1 }); } await sleep(st.hold || 30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: b.x + dx, y: b.y + dy, button: "left", clickCount: 1 }); out.log.push({ mwig: st.mwig, at: b, wait: st.wait || 0 }); last = b; continue; }
    if (st.raw) { for (const r of st.raw) { if (r.sleep) { await sleep(r.sleep); continue; } if (r.waitOut) { await h.ev(`await new Promise((r) => { const t = setInterval(() => { if ($("msgBanner").classList.contains("out")) { clearInterval(t); r(); } }, 4); }); return 1;`); continue; } if (r.js) { out.log.push({ rjs: await h.ev(r.js) }); continue; } await p.send(r.m, r.p); } out.log.push({ raw: st.raw.length, wait: st.wait || 0 }); continue; }
    if (st.js) { out.log.push({ js: await h.ev(st.js) }); continue; }
    let q;
    if (st.at.startsWith("row:")) { const tid = st.at.slice(4); q = await h.ev(`const li = document.querySelector('#tplList li[data-tid="${tid}"], #tplList li[data-fid="${tid}"]'); const b = li.querySelector("button").getBoundingClientRect(); return { x: Math.min(b.right - 10, ${st.x || "b.left + b.width * 0.6"}), y: ${st.y ? st.y : "b.top + b.height / 2"} };`); }
    else if (st.at === "rowUnderGo") { q = await h.ev(`const els = [...document.querySelectorAll("#tplList li > button")].filter((b) => { const r = b.getBoundingClientRect(); return r.top <= ${pvGoBox.y} && r.bottom >= ${pvGoBox.y}; }); if (!els.length) return null; const b = els[0].getBoundingClientRect(); return { x: Math.min(b.right - 10, b.left + b.width * 0.6), y: ${pvGoBox.y}, tid: els[0].closest("li").dataset.tid || els[0].closest("li").dataset.fid };`); if (!q) { out.log.push({ step: st.at, none: true }); continue; } }
    else if (st.at.startsWith("useOf:")) { const tid = st.at.slice(6); q = await h.ev(`const b = document.querySelector('#tplList li[data-tid="${tid}"] .tpl-use').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 };`); }
    else if (st.at.startsWith("pvGo")) { const m = /\+(-?\d+),(-?\d+)/.exec(st.at); q = { x: pvGoBox.x + (m ? +m[1] : 0), y: pvGoBox.y + (m ? +m[2] : 0) }; }
    else if (st.at.startsWith("mrow:")) { const [, lab, fx] = st.at.split(":"); q = await h.ev(`const b = [...$("whenPop").querySelectorAll(".wopt")].find((x) => x.textContent.trim() === "${lab}"); if (!b || $("whenBg").hidden) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width * ${fx || 0.5}, y: r.top + r.height / 2, box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] };`); out.log.push({ mrow: q }); }
    else if (st.at === "tMore") { q = await h.mid(`$("tMore")`, false); }
    else if (st.at === "COMPLETE1") { q = await h.ev(`const b = document.querySelector("#rows .block label.btn.complete"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); }
    else if (st.at === "COMPLETE") { q = await h.ev(`const b = document.querySelector("#rows label.btn.complete"); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: 40 };`); }
    else if (st.at === "AT") { const a = await h.ev(`return window.__q;`); q = { x: a[0], y: a[1] }; }
    else if (st.at === "same") q = { ...last };
    else if (st.at.startsWith("same+")) { const m = /\+(-?\d+),(-?\d+)/.exec(st.at); q = { x: last.x + +m[1], y: last.y + +m[2] }; }
    else if (st.at === "dim") q = { x: MAC ? 930 : 200, y: MAC ? 400 : 10 };
    else { const [x, y] = st.at.split(",").map(Number); q = { x, y }; }
    const t0 = Date.now();
    if (MAC) { cc = (t0 - lastDown < 500 && last && Math.hypot(q.x - last.x, q.y - last.y) < 5) ? cc + 1 : 1; lastDown = t0; }
    const under = await h.at(q);
    if (MAC) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: q.x, y: q.y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: q.x, y: q.y, button: "left", clickCount: cc }); await sleep(st.hold || 40); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: q.x, y: q.y, button: "left", clickCount: cc }); }
    else { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q.x, y: q.y, id: 1 }] }); await sleep(st.hold || 40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    out.log.push({ step: st.at, wait: st.wait || 0, q: { x: Math.round(q.x), y: Math.round(q.y) }, under, cc: MAC ? cc : undefined });
    last = q;
  }
  await sleep(1500);
  out.clk = await h.ev(`return window.__clk;`);
  out.end = await h.ev(`const v = i.get().view, t = maps.trainings.get("t1"); return ($("pvSheet").hidden ? "" : "[" + $("pvBarTitle").textContent + (($("pvGo").classList.contains("pk-ate")) ? " ATE" : "") + "] ") + v.name + "/" + (v.id === "${TPL}" ? "TPL" : v.id) + " choosing=" + !!fns.addForNow() + " pv=" + !$("pvSheet").hidden + " rows=" + t.rows.length + " labels=" + t.rows.map((r) => r.label + ":" + r.name).join(",");`);
  return out;
}, opts);
}
