// v395 check round 1, what only a browser shows (the real page in headless Chrome, real mouse clicks, touches and keys through Chrome's input, a made-up client):
// B1 a real tap or click on the glass card's + and − and on the finished card's trash flips the haptic switch (the iPhone's tick: the change ran after the tap);
// B2 at the largest Text Size on a 320-point phone the pill's words stay inside it and every point of the round + is the + (it stays round);
// B3 the + opened from the keyboard puts its place in the card, and Enter there adds a set with the place kept in the card drawn again;
// B4 the card stays up when her count has landed (its mark gone) and a sync draws the page; B5 the card does not hop after the first tap.
// Prints one JSON line (extra-sets-v395.test.js reads it).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dn = (n, w, r) => `weights: [${Array(n).fill('"' + w + '"').join(",")}], repsDone: [${Array(n).fill('"' + r + '"').join(",")}]`;
const row = (id, label, sets, sd, w, extra = "") => `{ id: "${id}", label: "${label}", name: "Squat ${id}", sets: ${sets}, reps: "8", setsDone: ${sd}, done: ${sd >= sets}${sd ? ", " + dn(sd, w, 8) : ""}${extra} }`;
const kit = (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i; ${s} })()`);
  const seed = (rows, t = "{}") => ev(`__seed({ client: true, rows: ${rows}, t: ${t} }); i.set({ setsReady: true, renderedTraining: null }); fns.render(); await __wait(700); window.scrollTo(0, 0); return true;`);
  const box = async (sel) => JSON.parse(await ev(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return "null"; const r = e.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height });`));
  const mouse = async (x, y) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); };
  const touch = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  const tap = async (x, y) => { await touch("touchStart", x, y); await sleep(40); await touch("touchEnd"); };
  const key = async (k, code, vk, text) => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, text }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
  return { ev, seed, box, mouse, touch, tap, key };
};
const sets = (ev) => ev(`return [...maps.trainings.values()][0].rows[0].sets;`);
const open = (ev) => ev(`return !document.getElementById("whenBg").hidden;`);
await runScene(async (p) => {
  const out = {};
  const { ev, seed, box, mouse, touch, tap, key } = kit(p);
  await ev(`window.__flips = 0; document.getElementById("hapticSwitch").addEventListener("change", () => { window.__flips++; }); return true;`);
  const flips = () => ev(`return window.__flips;`);
  const flipped = async (fn) => { const f0 = await flips(); await fn(); await sleep(500); return (await flips()) - f0; };
  await seed(`[${row("a", "1", 3, 2, 45)}, ${row("b", "2", 3, 0, 0)}]`);
  let b = await box('#rows .block[data-key="1"] .sc-plus'); await mouse(b.x, b.y); await sleep(450);
  const popTop = () => ev(`return Math.round(document.getElementById("whenPop").getBoundingClientRect().top * 10) / 10;`);
  const top0 = await popTop();
  b = await box("#whenPop .sc-add"); out.haptic = { addMouse: await flipped(() => mouse(b.x, b.y)) }; out.haptic.addSets = await sets(ev);
  out.hop = { opened: top0, afterTap: await popTop() };
  b = await box("#whenPop .sc-minus"); out.haptic.minusMouse = await flipped(() => mouse(b.x, b.y));
  b = await box("#whenPop .sc-add"); out.haptic.addTouch = await flipped(() => tap(b.x, b.y));
  b = await box("#whenPop .sc-minus"); out.haptic.minusTouch = await flipped(() => tap(b.x, b.y)); out.haptic.sets = await sets(ev);
  // B4: her count landed (sync.js takes the mark away) and a sync's tail draws the page: the card stays
  b = await box("#whenPop .sc-add"); await mouse(b.x, b.y); await sleep(500);
  await ev(`for (const r of [...maps.trainings.values()][0].rows) delete r.setsDirty; fns.render(); await __wait(300); return true;`);
  out.landed = { open: await open(ev), sets: await sets(ev) };
  await key("Escape", "Escape", 27); await sleep(300);
  // B3: the keyboard
  await ev(`document.querySelector('#rows .block[data-key="1"] .sc-plus').focus(); return true;`);
  await key("Enter", "Enter", 13, "\r"); await sleep(450);
  const where = () => ev(`const a = document.activeElement; return { open: !document.getElementById("whenBg").hidden, inPop: document.getElementById("whenPop").contains(a), on: a ? a.getAttribute("aria-label") : null, sets: [...maps.trainings.values()][0].rows[0].sets };`);
  out.keys = { opened: await where() };
  await key("Enter", "Enter", 13, "\r"); await sleep(500); out.keys.added = await where();
  await ev(`document.querySelector("#whenPop .sc-minus").focus(); return true;`);
  await key(" ", "Space", 32, " "); await sleep(500); out.keys.removed = await where();
  await key("Escape", "Escape", 27); await sleep(300); out.keys.closed = await open(ev);
  // B1: the finished card's trash, a touch tap on an empty extra set (no question)
  await seed(`[${row("c", "1", 5, 4, 70, ", extra: 2")}]`, `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`);
  await ev(`i.set({ setsReady: null, renderedTraining: null }); fns.render(); await __wait(300); document.querySelector('#rows .block[data-key="1"] .card-chev').click(); await __wait(500); return true;`);
  const wraps = () => ev(`return document.querySelectorAll('#rows .block[data-key="1"] .sum-wrap').length;`);
  out.swipeGate = { before: await wraps() };
  await ev(`i.set({ setsReady: true, renderedTraining: null }); fns.render(); await __wait(400); return true;`); out.swipeGate.after = await wraps();
  const w = JSON.parse(await ev(`const w = [...document.querySelectorAll('#rows .block[data-key="1"] .sum-wrap')].pop(); const r = w.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width * 0.7, y: r.top + r.height / 2 });`));
  await touch("touchStart", w.x, w.y); for (let k = 1; k <= 8; k++) { await touch("touchMove", w.x - k * 14, w.y); await sleep(16); } await touch("touchEnd"); await sleep(400);
  b = JSON.parse(await ev(`const d = [...document.querySelectorAll('#rows .block[data-key="1"] .sum-del')].pop(); const r = d.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });`));
  out.haptic.trashTouch = await flipped(() => tap(b.x, b.y)); out.haptic.trashSets = await sets(ev);
  // B2: the largest Text Size on a 320-point phone
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 2, mobile: true }); await sleep(300);
  await ev(`document.documentElement.style.fontSize = "24px"; return true;`);
  await seed(`[${row("a", "1", 3, 2, 45)}, ${row("b", "2", 3, 0, 0)}]`);
  await ev(`document.querySelector('#rows .block[data-key="1"] .sc-plus').scrollIntoView({ block: "center" }); await __wait(300); return true;`);
  const m = JSON.parse(await ev(`const blk = document.querySelector('#rows .block[data-key="1"]'), plus = blk.querySelector(".sc-plus"), pill = blk.querySelector(".complete"), r = plus.getBoundingClientRect(), pr = pill.getBoundingClientRect();
    const rg = document.createRange(); rg.selectNodeContents(pill); const tr = rg.getBoundingClientRect();
    let miss = 0; for (let x = Math.ceil(r.left) + 1; x < r.right - 1; x += 2) { const h = document.elementFromPoint(x, r.top + r.height / 2); if (!(h === plus || plus.contains(h))) miss++; }
    return JSON.stringify({ x: r.right - 4, y: r.top + r.height / 2, round: Math.abs(r.width - r.height) < 0.5, wordsInside: tr.left >= pr.left - 0.5 && tr.right <= pr.right + 0.5, miss });`));
  await mouse(m.x, m.y); await sleep(700);
  out.big = { round: m.round, wordsInside: m.wordsInside, miss: m.miss, tapRightOfPlus: await ev(`const r = [...maps.trainings.values()][0].rows[0]; return { cardOpen: !document.getElementById("whenBg").hidden, setsDone: r.setsDone };`) };
  return out;
}, { width: 402, height: 874, scale: 2, dark: true });
