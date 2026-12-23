// v393 (the owner's picks of 22 Dec 2026, the set bar redesign: pictures in .claude/mockups/set-bar/). Run by set-bar-v393.test.js in its own
// process: the real page in headless Chrome (chrome-page.js, made-up people), light or dark (argv[2]), the card as the page draws it, read off the
// computed styles: the set bar, the weight and reps boxes, a superset, the coach's card, a finished card and a card still to come.
import { runScene } from "./chrome-page.js";
const dark = process.argv[2] === "dark";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const READ = `
    const cs = (el, k) => el ? getComputedStyle(el).getPropertyValue(k).trim() : null, box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), t: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
    const col = (v) => { const s = document.createElement("span"); s.style.color = v; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
  `;
  const out = { tokens: await ev(`${READ} return { done: col("var(--done)"), doneInk: col("var(--done-ink)"), line: col("var(--line-strong)"), glyph: (() => { const s = document.createElement("span"); s.style.background = "var(--glyph-fill)"; document.body.append(s); const c = getComputedStyle(s).backgroundColor; s.remove(); return c; })() };`) };
  // her app: one exercise, two sets of five done, on the third
  await ev(`__seed({ client: true, rows: [{ id: "a", label: "1", name: "Dumbbell bench press", sets: 5, reps: "8", setsDone: 2, weights: ["45", "45", ""], repsDone: ["8", "8", ""] }, { id: "b", label: "2", name: "Barbell back squat", sets: 4, reps: "6", setsDone: 0 }] }); await __wait(700); return true;`);
  const BAR = `${READ}
    const g = document.querySelector("#rows .block .group"), tr = g.querySelector(".tr-chips"), bs = [...tr.querySelectorAll("button")];
    const chip = (b) => ({ cls: b.className, text: b.textContent, aria: b.getAttribute("aria-label"), h: box(b).h, r: cs(b, "border-top-left-radius"), bg: cs(b, "background-color"), color: cs(b, "color"), shadow: cs(b, "box-shadow") });
    const st = g.querySelector(".setlog .chip.stack");
    return { track: { h: box(tr).h, r: cs(tr, "border-top-left-radius"), pad: cs(tr, "padding-top"), l: box(tr).l }, chips: bs.map(chip),
      log: st && { h: box(st).h, r: cs(st, "border-top-left-radius"), l: box(st).l, num: cs(st.querySelector(".valrow"), "font-size"), lab: cs(st.querySelector(".lab"), "font-size") },
      count: (() => { const c = g.querySelector(".tr-count"); return c && { w: box(c).w, h: box(c).h }; })(),
      solo: (() => { const w = g.querySelector(".exwrap"), b4 = getComputedStyle(w, "::before"); return { letter: w.dataset.letter, content: b4.content, bg: b4.backgroundColor, w: b4.width }; })() };`;
  out.client = await ev(BAR);
  await ev(`document.querySelector("#rows .block .tr-chips button.done").click(); await __wait(400); return true;`);
  out.clientBack = await ev(BAR);
  // her app: two sets share the bar equally (as v392's), and a tap on the bar just above or below a pill picks that set
  await ev(`__seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 2, reps: "8", setsDone: 0 }] }); await __wait(400); return true;`);
  out.two = await ev(`return [...document.querySelectorAll("#rows .block .tr-chips button")].map((b) => Math.round(b.getBoundingClientRect().width));`);
  out.edgeTaps = [];
  for (const [k, where] of [[3, "above"], [1, "below"], [4, "end"], [1, "gap"]]) {
    await ev(`__seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 5, reps: "8", setsDone: 0 }] }); await __wait(400); return true;`);
    const pt = JSON.parse(await ev(`const tr = document.querySelector("#rows .block .tr-chips"), b = tr.querySelectorAll("button")[${k}], r = b.getBoundingClientRect(), t = tr.getBoundingClientRect(); return JSON.stringify({ x: "${where}" === "end" || "${where}" === "gap" ? r.right + 2 : r.left + r.width / 2, y: "${where}" === "above" ? t.top + 2 : "${where}" === "below" ? t.bottom - 2 : t.top + t.height / 2, bar: [t.top, t.bottom], pill: [r.top, r.bottom] });`));
    for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    await new Promise((r) => setTimeout(r, 500));
    out.edgeTaps.push({ where, aimed: k, outside: pt.y < pt.pill[0] || pt.y > pt.pill[1] || where === "end" || where === "gap", got: await ev(`const c = document.querySelector("#rows .block .tr-chips button.cur"); return [...c.parentNode.children].indexOf(c);`) });
  }
  // check round 2: R2-1, a mouse press on a pill taken back by sliding off it onto the bar picks nothing (v392 the same); R2-2, scrolled, a tap at the bar's
  // left end picks the first set in sight, never the one just out of it; R2-4, a resize reads the glow again; R2-5, the bar shows the hand
  const mouse = async (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  await ev(`fns.cardSets().setSel.clear(); __seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 5, reps: "8", setsDone: 0 }] }); await __wait(400); return true;`);
  const tb = JSON.parse(await ev(`const tr = document.querySelector("#rows .block .tr-chips"), bs = tr.querySelectorAll("button"), r3 = bs[3].getBoundingClientRect(), r4 = bs[4].getBoundingClientRect(), t = tr.getBoundingClientRect(); return JSON.stringify({ a: [r3.left + r3.width / 2, r3.top + r3.height / 2], b: [r4.left + r4.width / 2, t.bottom - 2], cursor: getComputedStyle(tr).cursor });`));
  await mouse("mouseMoved", tb.a[0], tb.a[1]); await mouse("mousePressed", tb.a[0], tb.a[1]); await mouse("mouseMoved", (tb.a[0] + tb.b[0]) / 2, tb.b[1]); await mouse("mouseMoved", tb.b[0], tb.b[1]); await mouse("mouseReleased", tb.b[0], tb.b[1]);
  await new Promise((r) => setTimeout(r, 500));
  out.r2 = { cursor: tb.cursor, takenBack: await ev(`const c = document.querySelector("#rows .block .tr-chips button.cur"); return [...c.parentNode.children].indexOf(c);`) };
  await ev(`fns.cardSets().setSel.clear(); __seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 12, reps: "8", setsDone: 6, weights: [], repsDone: Array(6).fill("8") }] }); await __wait(500); return true;`);
  const lt = JSON.parse(await ev(`const tr = document.querySelector("#rows .block .tr-chips"), t = tr.getBoundingClientRect(), bs = [...tr.querySelectorAll("button")]; const first = bs.findIndex((b) => b.getBoundingClientRect().right > t.left + 1); return JSON.stringify({ x: t.left + 2, y: t.top + t.height / 2, first, scrolled: tr.scrollLeft });`));
  await mouse("mouseMoved", lt.x, lt.y); await mouse("mousePressed", lt.x, lt.y); await mouse("mouseReleased", lt.x, lt.y);
  await new Promise((r) => setTimeout(r, 500));
  out.r2.leftEnd = { ...lt, got: await ev(`const c = document.querySelector("#rows .block .tr-chips button.cur"); return [...c.parentNode.children].indexOf(c);`) };
  await p.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1400, deviceScaleFactor: 1, mobile: false });
  await ev(`fns.cardSets().setSel.clear(); __seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 12, reps: "8", setsDone: 10, weights: [], repsDone: Array(10).fill("8") }] }); await __wait(600); return true;`);
  const wide = await ev(`const tr = document.querySelector("#rows .block .tr-chips"); return { off: tr.classList.contains("cur-off"), scrolls: tr.scrollWidth > tr.clientWidth, fr: tr.style.getPropertyValue("--fr") };`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1400, deviceScaleFactor: 1, mobile: true });
  await new Promise((r) => setTimeout(r, 700));
  out.r2.resize = { wide, narrow: await ev(`const tr = document.querySelector("#rows .block .tr-chips"), c = tr.querySelector("button.cur").getBoundingClientRect(), t = tr.getBoundingClientRect(); return { off: tr.classList.contains("cur-off"), scrolls: tr.scrollWidth > tr.clientWidth, fr: tr.style.getPropertyValue("--fr"), curOut: c.left >= t.right - 1 || c.right <= t.left + 1 };`) };
  // check round 3: R3-1, a resize while the workout is out of sight (another page over it) leaves its bar as it was, glow and end fade kept;
  // R3-2, the set before the first one in sight ends past the bar's clip (WebKit drew a hairline of it when they met)
  await ev(`fns.cardSets().setSel.clear(); __seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 12, reps: "8", setsDone: 6, weights: [], repsDone: Array(6).fill("8") }] }); await __wait(600); return true;`);
  out.r3 = { clip: await ev(`const tr = document.querySelector("#rows .block .tr-chips"), t = tr.getBoundingClientRect(), bs = [...tr.querySelectorAll("button")], first = bs.findIndex((b) => b.getBoundingClientRect().right > t.left + 0.5); return { first, prevEnd: first > 0 ? +(bs[first - 1].getBoundingClientRect().right - t.left).toFixed(2) : null, firstStart: +(bs[first].getBoundingClientRect().left - t.left).toFixed(2) };`) };
  const before = await ev(`const tr = document.querySelector("#rows .block .tr-chips"); return { off: tr.classList.contains("cur-off"), fr: tr.style.getPropertyValue("--fr") };`);
  await ev(`document.getElementById("vTraining").hidden = true; return true;`);
  await p.send("Emulation.setDeviceMetricsOverride", { width: 700, height: 1400, deviceScaleFactor: 1, mobile: true }); await new Promise((r) => setTimeout(r, 400));
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 1400, deviceScaleFactor: 1, mobile: true }); await new Promise((r) => setTimeout(r, 400));
  out.r3.hidden = { before, after: await ev(`document.getElementById("vTraining").hidden = false; await __wait(200); const tr = document.querySelector("#rows .block .tr-chips"); return { off: tr.classList.contains("cur-off"), fr: tr.style.getPropertyValue("--fr") };`) };
  // check round 4, R4-1: a bar that scrolls, on its first sets, opens at its start with its first set 6 in (the others rest 5 in, R3-2)
  out.r4 = [];
  for (const done of [0, 1, 2]) {
    await ev(`fns.cardSets().setSel.clear(); __seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 12, reps: "8", setsDone: ${done}, weights: [], repsDone: Array(${done}).fill("8") }] }); await __wait(500); return true;`);
    out.r4.push(await ev(`const tr = document.querySelector("#rows .block .tr-chips"), t = tr.getBoundingClientRect(), f = tr.querySelector("button").getBoundingClientRect(); return { on: ${done} + 1, scroll: tr.scrollLeft, firstIn: +(f.left - t.left).toFixed(2), scrolls: tr.scrollWidth > tr.clientWidth };`));
  }
  // her app: a superset on its second round, and the exercise after it still to come
  const SS = `[{ id: "a", label: "1a", name: "Dumbbell bench press", sets: 4, reps: "8", setsDone: 1, weights: ["45", ""], repsDone: ["8", ""] }, { id: "b", label: "1b", name: "Seated cable row", sets: 4, reps: "10", setsDone: 1, weights: ["90", ""], repsDone: ["10", ""] }, { id: "c", label: "2", name: "Barbell back squat", sets: 4, reps: "6", setsDone: 0 }]`;
  const SUPER = `${READ}
    const b = document.querySelector("#rows .block"), g = b.querySelector(".group"), rows = [...g.querySelectorAll(".row")];
    return { multi: g.classList.contains("multi"), track: box(g.querySelector(".tr-chips")), rows: rows.map((r) => ({ bg: cs(r, "background-color"), r: cs(r, "border-top-left-radius"), bt: cs(r, "border-top-width") + " " + cs(r, "border-top-color"), box: box(r), log: box(r.querySelector(".setlog .chip.stack")), letw: cs(r, "--letw"),
      disc: (() => { const w = r.querySelector(".exwrap"); if (!w) return null; const s = getComputedStyle(w, "::before"); return { content: s.content, w: s.width, h: s.height, r: s.borderTopLeftRadius, bg: s.backgroundColor }; })(),
      name: (() => { const n = r.querySelector(".top .name-view:not([hidden]), .top textarea.name"); return n && box(n); })(), label: (() => { const n = r.querySelector("input.label"); return n && n.offsetParent ? { box: box(n), r: cs(n, "border-top-left-radius") } : null; })(),
      specs: [...r.querySelectorAll(".specs .chip")].filter((c) => c.offsetParent).map((c) => cs(c, "border-top-left-radius")), nameR: (() => { const n = r.querySelector(".top textarea.name"); return n && n.offsetParent ? cs(n, "border-top-left-radius") : null; })() })),
      count: (() => { const c = g.querySelector(".tr-count"); return c && { w: box(c).w, h: box(c).h }; })() };`;
  await ev(`__seed({ client: true, rows: ${SS} }); await __wait(700); window.dispatchEvent(new Event("resize")); await __wait(300); return true;`);
  out.superClient = await ev(SUPER);
  out.ahead = await ev(`${READ} const b = document.querySelectorAll("#rows .block")[1], r = b.querySelector(".row"), lab = r.querySelector("input.label"), name = r.querySelector(".top .name-view:not([hidden]), .top textarea.name"), sum = r.querySelector(".sum");
    return { ahead: b.classList.contains("ahead"), label: lab && { box: box(lab), r: cs(lab, "border-top-left-radius"), bg: cs(lab, "background-color") }, nameL: box(name).l + (parseFloat(cs(name, "padding-left")) || 0), sumL: sum && sum.offsetParent ? box(sum).l : null };`);
  // check round 1: F1, the folded card's circle on the name's first line; F4, room in a box whose label wraps (320 wide is not this page: its padding read)
  out.r1 = await ev(`${READ} const b = document.querySelectorAll("#rows .block")[1], r = b.querySelector(".row"), lab = r.querySelector("input.label"), name = r.querySelector(".top .name-view:not([hidden]), .top textarea.name");
    const nb = name.getBoundingClientRect(), lh = parseFloat(getComputedStyle(name).lineHeight), pt = parseFloat(getComputedStyle(name).paddingTop) + parseFloat(getComputedStyle(name).borderTopWidth), lb = lab.getBoundingClientRect();
    const st = document.querySelector("#rows .block .setlog .chip.stack");
    return { circleOff: +((lb.top + lb.height / 2) - (nb.top + pt + lh / 2)).toFixed(1), boxPad: [cs(st, "padding-top"), cs(st, "padding-bottom")] };`);
  // the coach's view of the same superset
  await ev(`__seed({ client: false, rows: ${SS} }); await __wait(700); return true;`);
  out.superCoach = await ev(SUPER);
  // check round 1, F2: an exercise right-clicked in a running superset: its ring inside it, the row's corners square, the line above it straight
  out.ring = await ev(`${READ} const r = document.querySelectorAll("#rows .block .group .row")[1]; r.classList.add("ctx-on"); await __wait(50); const a = getComputedStyle(r, "::after"); const v = { rowR: cs(r, "border-top-left-radius"), ring: a.borderTopWidth + " " + a.borderTopStyle, inset: a.top, line: cs(r, "border-top-width") }; r.classList.remove("ctx-on"); return v;`);
  // check round 1, F3: twelve sets on the first, the bar scrolled to its end: the one she is on out of sight keeps no glow
  await ev(`__seed({ client: true, rows: [{ id: "a", label: "1", name: "Plank hold", sets: 12, reps: "8", setsDone: 0 }] }); await __wait(400); const tr = document.querySelector("#rows .block .tr-chips"); tr.scrollLeft = tr.scrollWidth; await __wait(300); return true;`);
  out.glowOff = await ev(`${READ} const tr = document.querySelector("#rows .block .tr-chips"), c = tr.querySelector("button.cur"); const off = tr.classList.contains("cur-off"), sh = cs(c, "box-shadow"); tr.scrollLeft = 0; await __wait(300); return { off, sh, backOn: !tr.classList.contains("cur-off"), shBack: cs(c, "box-shadow"), scrolls: tr.scrollWidth > tr.clientWidth };`);
  // her app and the coach's view: the superset finished, opened
  const FIN = `[{ id: "a", label: "1a", name: "Close-grip pull-up", sets: 2, reps: "4", setsDone: 2, done: true, weights: ["45", "50"], repsDone: ["4", "4"] }, { id: "b", label: "1b", name: "Neutral-grip pull-up", sets: 2, reps: "6", setsDone: 2, done: true, weights: ["", ""], repsDone: ["6", "6"] }]`;
  const FINR = `${READ} const b = document.querySelector("#rows .block"), g = b.querySelector(".group"), rows = [...g.querySelectorAll(".row")];
    return { done: b.classList.contains("done"), sets: [...g.querySelectorAll(".sum-set")].map((s) => ({ r: cs(s, "border-top-left-radius"), h: box(s).h, n: cs(s.querySelector(".sum-n"), "border-top-left-radius"), nbg: cs(s.querySelector(".sum-n"), "background-color") })),
      labels: rows.map((r) => { const n = r.querySelector("input.label"); return n && n.offsetParent ? { w: box(n).w, h: box(n).h, r: cs(n, "border-top-left-radius"), bg: cs(n, "background-color") } : null; }), line: rows[1] ? cs(rows[1], "border-top-width") + " " + cs(rows[1], "border-top-color") : null };`;
  for (const [k, client] of [["finClient", true], ["finCoach", false]]) {
    await ev(`__seed({ client: ${client}, t: { completedAt: new Date().toISOString() }, rows: ${FIN} }); await __wait(700); const ch = document.querySelector("#rows .block .card-chev"), open = [...document.querySelectorAll("#rows .block .sum-set")].some((x) => x.offsetParent); if (ch && !open) ch.click(); await __wait(400); return true;`);
    out[k] = await ev(FINR);
  }
  return out;
}, { width: 402, height: 1400, scale: 1, dark });
