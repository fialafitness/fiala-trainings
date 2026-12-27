// v395 check round 2, what only a browser shows (the real page in headless Chrome, Chrome's own touches, clicks and keys, made-up people): D1 the sets card stays up
// at the foot of the page through + and − (a frame's shorter page clamped the scroll and closed it); D2 the finished card's counts wrap between them at the largest
// Text Size; D3 Undo skip only under Skipped; D4 no Skip on a begun workout's rows and preview, and a skipped one shows what was logged; D5 the Extra trash in reach
// of the keyboard and a trackpad's swipe; D6 "set →" together, and the space before it drawn (v395 read "Completeset →"); D7 the card through a sync's bookkeeping; D9 the new count said. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dn = (n, w, r) => `weights: [${Array(n).fill('"' + w + '"').join(",")}], repsDone: [${Array(n).fill('"' + r + '"').join(",")}]`;
const row = (id, label, sets, sd, w, extra = "") => `{ id: "${id}", label: "${label}", name: "Squat ${id}", sets: ${sets}, reps: "8", setsDone: ${sd}, done: ${sd >= sets}${sd ? ", " + dn(sd, w, 8) : ""}${extra} }`;
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i; ${s} })()`);
  const seed = (rows, t = "{}", client = true) => ev(`document.documentElement.style.fontSize = ""; __seed({ client: ${client}, rows: ${rows}, t: ${t} }); i.set({ setsReady: true, renderedTraining: null }); fns.render(); await __wait(700); window.scrollTo(0, 0); return true;`);
  const box = async (sel) => JSON.parse(await ev(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return "null"; const r = e.getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 });`));
  const mouse = async (x, y) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); };
  const touch = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  const tap = async (x, y) => { await touch("touchStart", x, y); await sleep(40); await touch("touchEnd"); };
  const key = async (k, code, vk, text) => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, text }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
  const open = () => ev(`return !document.getElementById("whenBg").hidden;`);
  const out = {};
  // D1: the foot of the page, a single card and a superset
  out.foot = {};
  for (const [name, rows, k] of [["single", `[${row("a", "1", 3, 3, 45)}, ${row("b", "2", 3, 3, 60)}, ${row("c", "3", 3, 3, 60)}, ${row("d", "4", 3, 2, 70)}]`, "4"], ["superset", `[${row("a", "1", 3, 3, 45)}, ${row("b", "2", 3, 3, 60)}, ${row("c", "3a", 3, 2, 60)}, ${row("d", "3b", 3, 2, 70)}]`, "3"]]) {
    await seed(rows); await ev(`window.scrollTo(0, document.documentElement.scrollHeight); await __wait(300); return true;`);
    let b = await box(`#rows .block[data-key="${k}"] .sc-plus`); await tap(b.x, b.y); await sleep(500);
    b = await box("#whenPop .sc-add"); await tap(b.x, b.y); await sleep(700); const afterAdd = await open();
    b = await box("#whenPop .sc-minus"); if (b) { await tap(b.x, b.y); await sleep(700); }
    out.foot[name] = { afterAdd, afterMinus: await open() };
  }
  // D7 and D9: her send's bookkeeping and the count said
  await seed(`[${row("a", "1", 3, 2, 45, ', loggedAt: new Date(Date.now() - 30000).toISOString(), logSeq: 4')}, ${row("b", "2", 3, 0, 0)}]`);
  await ev(`window.__said = []; new MutationObserver((ms) => { for (const m of ms) for (const n of [m.target, ...m.addedNodes]) { const el = n.nodeType === 3 ? n.parentElement : n; if (el && el.getAttribute && el.getAttribute("aria-live") && el.textContent && el.isConnected) window.__said.push(el.textContent); } }).observe(document.getElementById("whenPop"), { subtree: true, childList: true, characterData: true }); return true;`);
  let b = await box('#rows .block[data-key="1"] .sc-plus'); await mouse(b.x, b.y); await sleep(450);
  b = await box("#whenPop .sc-add"); await mouse(b.x, b.y); await sleep(500);
  out.said = await ev(`return window.__said.slice(-1)[0] || null;`);
  await ev(`const r = [...maps.trainings.values()][0].rows[0]; delete r.setsDirty; r.logSeq = 5; r.loggedAt = new Date(Date.now() - 29000).toISOString(); fns.render(); await __wait(300); return true;`);
  out.bookkeeping = await open();
  await key("Escape", "Escape", 27); await sleep(300);
  // D4: a begun workout offers no Skip on its rows or preview; a skipped one shows what was logged
  out.skipItems = { preview: await ev(`return fns.previewItems("t1").filter((x) => /Skip/.test(x)).length;`), row: await ev(`return fns.rowMenu("t1").filter((x) => x.label === "Skip").length;`) };
  await seed(`[${row("a", "1", 3, 0, 0)}]`); out.skipItems.fresh = await ev(`return fns.rowMenu("t1").filter((x) => x.label === "Skip").length;`);
  await seed(`[${row("a", "1", 3, 1, 45)}, ${row("b", "2", 3, 0, 0)}]`, `{ skippedAt: new Date(Date.now() - 60000).toISOString(), skipReason: "Sick" }`);
  out.skippedShows = await ev(`return [...document.querySelectorAll("#rows .block")].map((b) => (b.querySelector(".st-line") || { textContent: "" }).textContent.replace(/\\u00a0/g, " ").replace(/Finished early, |Finished, /g, ""));`);
  // D3: Undo skip only under Skipped (his Coach view: every Undo)
  out.undo = { skipped: await ev(`return document.getElementById("unskipBtn").textContent;`) };
  await seed(`[${row("a", "1", 3, 0, 0)}]`, `{ date: "2026-12-01", skippedAt: new Date(Date.now() - 60000).toISOString(), missed: true }`, false);
  out.undo.missed = await ev(`return document.getElementById("skippedLine").hidden ? "(no line)" : document.getElementById("unskipBtn").textContent;`);
  // D5: the trash by the keyboard and a trackpad's swipe
  await seed(`[${row("c", "1", 5, 4, 70, ", extra: 2")}]`, `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`);
  await ev(`document.querySelector('#rows .block[data-key="1"] .card-chev').click(); await __wait(500); return true;`);
  const tr = () => ev(`return [...document.querySelectorAll('#rows .block[data-key="1"] .sum-wrap')].map((w) => w.querySelector(".sum-set").style.transform || "none");`);
  await ev(`const w = [...document.querySelectorAll('#rows .block[data-key="1"] .sum-wrap')][0]; w.dispatchEvent(new WheelEvent("wheel", { deltaX: 40, deltaY: 0, bubbles: true, cancelable: true })); await __wait(400); return true;`);
  out.trash = { wheel: await tr() };
  await ev(`const d = [...document.querySelectorAll('#rows .block[data-key="1"] .sum-del')].pop(); d.focus(); await __wait(400); return true;`);
  out.trash.focused = await tr();
  await key("Enter", "Enter", 13, "\r"); await sleep(700);
  out.trash.afterEnter = await ev(`return [...maps.trainings.values()][0].rows[0].sets;`);
  // D2 and D6: the largest Text Size on a 320-point phone
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 2, mobile: true }); await sleep(300);
  await seed(`[${row("c", "1", 5, 4, 45, ', extra: 2, earlyReason: "Tired"')}, ${row("d", "2", 3, 3, 45)}]`, `{ completedAt: new Date(Date.now() - 60000).toISOString(), completedBy: "client" }`);
  await ev(`fns.cardSets().openBlocks.clear(); document.documentElement.style.fontSize = "24px"; i.set({ renderedTraining: null }); fns.render(); await __wait(500); return true;`);   // folded (the trash's card was opened above)
  out.wrap = JSON.parse(await ev(`const b = document.querySelector("#rows .block"), chev = b.querySelector(".card-chev"), cr = chev.getBoundingClientRect(), card = b.getBoundingClientRect(), parts = [...b.querySelectorAll(".st-line > span")].filter((s) => s.getClientRects().length);
    return JSON.stringify({ parts: parts.length, wrapped: Math.round(parts[1].getBoundingClientRect().top) > Math.round(parts[0].getBoundingClientRect().top), overDisc: parts.some((s) => { const q = s.getBoundingClientRect(); return q.right > cr.left && q.bottom > cr.top && q.top < cr.bottom; }), inCard: parts.every((s) => s.getBoundingClientRect().right <= card.right), heard: b.querySelector(".st-line").textContent.replace(/\\u00a0/g, " ") });`));
  await seed(`[${row("a", "1", 3, 2, 45)}]`); await ev(`document.documentElement.style.fontSize = "24px"; i.set({ renderedTraining: null }); fns.render(); await __wait(500); return true;`);
  out.arrow = await ev(`const nw = document.querySelector('#rows .block[data-key="1"] .complete .nw'); return nw ? { rects: nw.getClientRects().length, text: nw.textContent } : null;`);
  // the words as drawn, not as read: the space before "set →", on the owner's iPhone, a 390-point one and a 320-point phone, the usual and the largest Text Size, with no + (set 2) and beside it (the last set); then the last set
  // where the arrow would go to the second line alone without its word: beside the + at 360, and with no + at 320 (his Coach view, or her rule not on the server yet)
  out.words = {};
  for (const [w, h] of [[402, 812], [390, 844], [360, 640], [320, 568]]) { await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await sleep(200);
    for (const [px, sd, bare] of w === 360 ? [[24, 2]] : [[16, 1], [16, 2], [24, 1], [24, 2], ...(w === 320 ? [[24, 2, true]] : [])]) { await seed(`[${row("a", "1", 3, sd, 45)}]`, `{ id: "w${w}${px}${sd}${bare ? "b" : ""}" }`); if (bare) await ev(`i.set({ setsReady: false, renderedTraining: null }); fns.render(); await __wait(300); return true;`); await ev(`document.documentElement.style.fontSize = "${px}px"; await __wait(150); return true;`);
      out.words[w + " " + px + (sd === 2 ? " last" : "") + (bare ? " alone" : "")] = JSON.parse(await ev(`const b = document.querySelector("#rows .complete"), nw = b.querySelector(".nw"), first = document.createTreeWalker(b, NodeFilter.SHOW_TEXT).nextNode(), r = document.createRange(); r.setStart(first, 0); r.setEnd(first, first.data.trimEnd().length);
        const a = [...r.getClientRects()].pop(), n = nw.getBoundingClientRect(), q = b.getBoundingClientRect(), one = Math.abs(a.top - n.top) < 3, mid = (x, y) => Math.abs((x + y) / 2 - (q.left + q.right) / 2) < 1;
        return JSON.stringify({ text: b.textContent, plus: [...document.querySelectorAll("#rows .sc-plus")].some((x) => x.getClientRects().length > 0), one, whole: nw.getClientRects().length === 1, space: one ? +((n.left - a.right) / parseFloat(getComputedStyle(b).fontSize)).toFixed(2) : null, middle: one ? mid(a.left, n.right) : mid(a.left, a.right) && mid(n.left, n.right) });`)); } }
  return out;
}, { width: 402, height: 874, scale: 2, dark: false });
