// Run by tempo-line.test.js in its own process: the client's tempo line and the reps' signs, read off the real page in headless Chrome: the words
// on a phone of an iPhone mini's width or more, the symbols on a narrower one, at every Text Size, alone and in a superset, a phone turned, a Text
// Size changed and a late typeface with the workout open, light and dark, what a finger on the line finds for VoiceOver, the coach's own Client view, the
// swipe back to it and his Coach view. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const CODES = ["3121", "31X1", "X1X1", "4444", "30X0", "x9x9"], WIDTHS = [440, 402, 393, 390, 375, 374, 360, 344, 320], ROOTS = [16, 17.88, 19.76, 21.65, 24];
await runScene(async (p) => {
  const size = (w, h = 812) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 3, mobile: true });
  const look = (dark) => p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
  const ev = async (js) => JSON.parse(await p.evalJs("(async () => { " + js + " })()"));
  await p.evalJs(`(() => {
    window.__errs = []; addEventListener("error", (e) => __errs.push(String(e.message)));
    window.__frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 0))));
    window.__root = async (px) => { document.documentElement.style.fontSize = px ? px + "px" : ""; await __frame(); };
    window.__clear = (c) => !c || c === "none" || c === "rgba(0, 0, 0, 0)" || c === "transparent";
    window.__shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility === "visible";
    const KIND = { "M8 3v10M4.5 9.5 8 13l3.5-3.5": "down", "M8 13V3M4.5 6.5 8 3l3.5 3.5": "up", "M5.5 3.5v9M10.5 3.5v9": "hold" };
    window.__line = (id) => {   /* one exercise's tempo as she sees it */
      const t = document.querySelector('#rows .row[data-id="' + id + '"] .tempo-tiles'); if (!t || !t.getClientRects().length) return null;
      const b = t.getBoundingClientRect(), cs = getComputedStyle(t), parts = [...t.querySelectorAll(".tempo-part")], boxes = parts.map((x) => x.getBoundingClientRect()), kids = [...t.children].filter((x) => !x.classList.contains("vh"));
      const mid = document.elementFromPoint(b.left + 20, b.top + b.height / 2);
      return { seen: kids.filter(__shown).map((x) => x.innerText.trim()).join(" "), signs: parts.map((x) => { const s = x.querySelector("svg"); return __shown(s) ? KIND[s.querySelector("path").getAttribute("d")] || "?" : "none"; }),
        lines: new Set(boxes.map((x) => Math.round(x.top))).size, gap: +Math.min(...boxes.slice(1).map((x, i) => x.left - boxes[i].right)).toFixed(2), sym: parts.length && __shown(parts[0].querySelector("svg")) ? [parts[0].querySelector("svg").getBoundingClientRect().left - b.left, ...parts.map((x) => x.querySelector("span").getBoundingClientRect().left - x.querySelector("svg").getBoundingClientRect().right)].map((x) => +x.toFixed(1)) : null, spare: boxes.length ? +(b.right - boxes[boxes.length - 1].right).toFixed(2) : null, start: boxes.length ? +(boxes[0].left - b.left).toFixed(2) : null, h: +b.height.toFixed(2), px: parseFloat(cs.fontSize), fit: t.style.getPropertyValue("--fit"),
        color: kids.length ? getComputedStyle(kids[0]).color : cs.color, plain: [t, ...t.querySelectorAll("*")].every((x) => { const c = getComputedStyle(x); return __clear(c.backgroundColor) && c.borderTopWidth === "0px" && c.boxShadow === "none"; }), button: !!(mid && mid.closest("button, a, [role=button]")),
        say: (t.querySelector(".vh") || {}).textContent || "", veil: t.querySelector(".vh") ? getComputedStyle(t.querySelector(".vh")).opacity : null, hush: kids.every((x) => x.getAttribute("aria-hidden") === "true") };
    };
    window.__touch = (id) => {   /* what a finger exploring the line finds, at nine points from its first letter to its last: the sentence alone, its own letters under every point (a screen reader's touch asks the element drawn on top there) */
      const t = document.querySelector('#rows .row[data-id="' + id + '"] .tempo-tiles'); t.scrollIntoView({ block: "center" }); const k = [...t.querySelectorAll(".tempo-part")].map((x) => x.getBoundingClientRect()); if (!k.length) return null; const x0 = k[0].left + 1, x1 = k[k.length - 1].right - 1, y = (k[0].top + k[0].bottom) / 2, r = document.createRange();
      return [...new Set([...Array(9)].map((_, i) => { const x = x0 + (x1 - x0) * i / 8, e = document.elementFromPoint(x, y); if (!e || e.closest("[aria-hidden=true]")) return "nothing"; r.selectNodeContents(e); const w = r.getBoundingClientRect(); return w.left <= x && w.right >= x && w.top <= y && w.bottom >= y ? e.textContent : "beside the words"; }))];
    };
    window.__sign = (id) => {   /* the sign after an exercise's reps, its circle and the words beside it */
      const tip = document.querySelector('#rows .row[data-id="' + id + '"] .ramp-tip'); if (!tip || !__shown(tip) || !tip.querySelector(".sign")) return null;
      const s = tip.querySelector(".sign"), g = s.querySelector("svg"), cs = getComputedStyle(s), b = s.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(s.previousSibling); const w = r.getBoundingClientRect(), q = g.getBoundingClientRect();   /* the word beside it */
      return { w: +b.width.toFixed(2), h: +b.height.toFixed(2), glyph: [+q.width.toFixed(2), +q.height.toFixed(2)], middle: [+((q.left + q.right) / 2 - (b.left + b.right) / 2).toFixed(2), +((q.top + q.bottom) / 2 - (b.top + b.bottom) / 2).toFixed(2)], ring: parseFloat(cs.borderTopWidth), round: cs.borderTopLeftRadius, color: cs.color, line: cs.borderTopColor, gap: +(b.left - w.right).toFixed(2), off: +((b.top + b.bottom) / 2 - (w.top + w.bottom) / 2).toFixed(2), word: getComputedStyle(tip).color };
    };
    window.__card = (id) => +document.querySelector('#rows .row[data-id="' + id + '"]').closest(".block").getBoundingClientRect().height.toFixed(2);
    return true;
  })()`);
  const out = { words: {}, small: {}, signs: {}, fit: [] };
  const list = (codes, extra = "") => "[" + codes.map((c, i) => `{ id: "r${i}", label: "1${String.fromCharCode(97 + i)}", name: "Press", reps: "8", tempo: ${JSON.stringify(c)}${extra} }`).join(", ") + "]";

  // her words, whatever the code: a superset of one exercise for each, so every line is open at once
  const SAID = ["3121", "31X1", "3010", "30X0", "X1x1", "0020", "Controlled", "Normal", "", "3-0-1-0"];
  for (const w of [402, 375, 374, 320]) { await size(w); out.words[w] = await ev(`__seed({ client: true, rows: ${list(SAID)} }); await __root(16); return JSON.stringify(${JSON.stringify(SAID)}.map((c, i) => { const l = __line("r" + i); return l && i < 6 ? { ...l, touch: __touch("r" + i) } : l; }));`); }
  await size(402); out.colors = {};
  for (const dark of [false, true]) { await look(dark); out.colors[dark ? "dark" : "light"] = await ev(`__seed({ client: true, rows: ${list(["3121"])} }); await __root(16); const d = document.querySelector("#rows .tempo-dot"), dot = d && getComputedStyle(d); return JSON.stringify({ line: __line("r0").color, want: __color("var(--text-secondary)"), dot: dot && [dot.color, parseFloat(dot.fontSize)], wantDot: [__color("var(--text-tertiary)"), 12.75], reps: getComputedStyle(document.querySelector("#rows .sum-reps")).color });`); }

  // the signs: the open card, a card still to come, a superset, wide and small, light and dark; the same cards with no sign are as tall
  const ROWS = (on) => `[{ id: "a", label: "1", name: "Press", reps: "8", tempo: "3121"${on ? ", ramp: true" : ""} }, { id: "b", label: "2", name: "Pulldown", reps: "12-6"${on ? ", pyramid: true" : ""} }, { id: "c", label: "3a", name: "Fly", reps: "10"${on ? ", ramp: true" : ""} }, { id: "d", label: "3b", name: "Push-Up", reps: "12" }]`;
  const PAIR = (on) => `[{ id: "a", label: "1a", name: "Press", reps: "8", rest: "", tempo: "3121"${on ? ", ramp: true" : ""} }, { id: "b", label: "1b", name: "Row", reps: "10"${on ? ", pyramid: true" : ""} }]`;
  for (const w of [402, 320]) for (const dark of [false, true]) { await size(w); await look(dark);
    out.signs[w + (dark ? " dark" : " light")] = await ev(`const o = {}; __seed({ client: true, rows: ${ROWS(true)} }); await __root(16); o.open = __sign("a"); o.ahead = [__sign("b"), __sign("c")]; o.tall = ["a", "b", "c"].map(__card); __seed({ client: true, rows: ${PAIR(true)} }); await __frame(); o.pair = [__sign("a"), __sign("b")]; o.pairTall = __card("a");
      __seed({ client: true, rows: ${ROWS(false)} }); await __frame(); o.bare = ["a", "b", "c"].map(__card); __seed({ client: true, rows: ${PAIR(false)} }); await __frame(); o.pairBare = __card("a"); o.brand = __color("var(--brand-text)"); return JSON.stringify(o);`); }
  await look(false);
  // a phrase too long for its line (the largest Text Size, a narrow phone): what stands beside the circle on the last line
  const LONG = (label) => `{ id: "z", label: "${label}", name: "Press", reps: "8-12 per side", ramp: true }`;
  const ends = `const s = document.querySelector('#rows .row[data-id="z"] .ramp-tip .sign'); if (!s) return "null"; const t = s.previousSibling, r = document.createRange(), c = s.getBoundingClientRect(), tops = []; r.selectNodeContents(t); const w = r.getClientRects(); const all = document.createTreeWalker(s.closest(".ramp-tip"), NodeFilter.SHOW_TEXT); for (let n; (n = all.nextNode());) if (n.data.trim() && !s.contains(n)) { r.selectNodeContents(n); for (const x of r.getClientRects()) if (x.width > 1) tops.push(Math.round(x.top)); } const last = w[w.length - 1]; return JSON.stringify({ lines: new Set(tops).size, beside: Math.abs((last.top + last.bottom) / 2 - (c.top + c.bottom) / 2) <= 2 && last.right <= c.left + 0.05, words: s.closest(".ramp-tip").textContent });`;
  await size(344); out.pairEnds = await ev(`__seed({ client: true, rows: [${LONG("1a")}, { id: "y", label: "1b", name: "Row", reps: "10" }] }); await __root(24); ${ends}`);
  await size(320); out.foldEnds = await ev(`__seed({ client: true, rows: [{ id: "x", label: "1", name: "First", reps: "8" }, ${LONG("2")}] }); await __root(24); ${ends}`);
  out.longEnd = await ev(`__seed({ client: true, rows: ["10 reps each side (slow-controlled-eccentrics)", "to-failure-then-rest-pause"].flatMap((reps, i) => [{ id: "u" + i, label: (2 * i + 1) + "a", name: "Press", reps, ramp: true }, { id: "v" + i, label: (2 * i + 1) + "b", name: "Row", reps: "10" }, { id: "f" + i, label: String(2 * i + 2), name: "Fly", reps, ramp: true }]) }); await __root(24); const past = (id) => { const tip = document.querySelector('#rows .row[data-id="' + id + '"] .ramp-tip'), line = tip.closest(".sum").getBoundingClientRect(), all = document.createTreeWalker(tip, NodeFilter.SHOW_TEXT), r = document.createRange(); let x = (tip.querySelector(".sign") || tip.querySelector("svg")).getBoundingClientRect().right; for (let n; (n = all.nextNode());) { r.selectNodeContents(n); for (const b of r.getClientRects()) x = Math.max(x, b.right); } return +(x - line.right).toFixed(2); }; return JSON.stringify(["u0", "f0", "u1", "f1"].map(past));`);   // a long last word breaks at its hyphens still: how far past its line
  // the reps line made narrower a point at a time, down to its last word's own width: "alternating" (11 letters) is never left behind by its circle; a word of more than 12, which may fill the line by itself, lets the circle go on alone, never past the card
  await size(402); out.narrow = await ev(`const out = {}; for (const [k, reps] of [["short", "8-10 reps alternating"], ["long", "8-10 AMRAP/side/alternate"]]) { __seed({ client: true, rows: [{ id: "k", label: "1", name: "Press", reps, ramp: true }] }); await __root(16);
      const line = document.querySelector('#rows .row[data-id="k"] .sum'), tip = line.querySelector(".ramp-tip"), s = tip.querySelector(".sign") || tip.querySelector("svg"), r = document.createRange(), ts = []; { const w = document.createTreeWalker(tip, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.data.trim() && !s.contains(n)) ts.push(n); }
      const last = ts[ts.length - 1], n = last.data.trimEnd().length, at = last.data.trimEnd().lastIndexOf(" ") + 1; r.setStart(last, at); r.setEnd(last, n); const word = r.getBoundingClientRect().width, circle = s.getBoundingClientRect().width + 6, o = out[k] = { widths: 0, alone: 0, past: 0 };
      for (let w = Math.ceil(k === "short" ? word + circle : word) + 1; w <= 330; w++) { line.style.width = w + "px"; o.widths++; r.setStart(last, n - 1); r.setEnd(last, n); const z = r.getBoundingClientRect(), c = s.getBoundingClientRect(); if (Math.abs((z.top + z.bottom) / 2 - (c.top + c.bottom) / 2) > 4) o.alone++; if (Math.max(z.right, c.right) > line.getBoundingClientRect().right + 0.05) o.past++; } }
    return JSON.stringify(out);`);
  await size(402);
  out.bigSign = await ev(`__seed({ client: true, rows: ${ROWS(true)} }); await __root(24); const o = { open: __sign("a"), ahead: __sign("b") }; await __root(16); return JSON.stringify(o);`);

  // one line at every width and Text Size, inside the card: alone (every card opened) and in a superset. Short lists, no names: a probe's one line of
  // JSON must stay under the 64 KB a pipe holds (runScene leaves right after it: what is past them is lost)
  for (const w of WIDTHS) { await size(w);
    out.fit.push(...await ev(`const out = [], codes = ${JSON.stringify(CODES)};
      for (const alone of [true, false]) { __seed({ client: true, rows: codes.map((c, i) => ({ id: "r" + i, label: alone ? String(i + 1) : "1" + String.fromCharCode(97 + i), name: "Press", reps: "8", tempo: c })) }); if (alone) for (const b of document.querySelectorAll("#rows .block.ahead")) b.classList.remove("ahead");
        for (const root of ${JSON.stringify(ROOTS)}) { await __root(root); codes.forEach((c, i) => { const l = __line("r" + i); out.push([innerWidth + (alone ? " alone " : " superset ") + root + " " + c, l && l.lines, l && l.spare, l && +(l.h / root).toFixed(3), l && +l.px.toFixed(2), l && +(l.px / (0.9375 * root)).toFixed(3), l && l.gap]); }); } }
      await __root(16); return JSON.stringify(out);`)); }

  // the phone turned, and the Text Size changed, with the workout open: the same line follows, the letters whole again where there is room
  const NOW = `const l = __line("r0"); return JSON.stringify({ seen: l && l.seen, lines: l && l.lines, spare: l && l.spare, px: l && l.px, fit: l && l.fit });`;
  await size(320); out.turn = [await ev(`__seed({ client: true, rows: ${list(["X1X1", "3121"])} }); await __root(24); ${NOW}`)];
  await size(693, 320); out.turn.push(await ev(`await __wait(150); await __root(24); ${NOW}`)); await size(320); out.turn.push(await ev(`await __wait(150); await __root(24); ${NOW}`));
  await size(402); out.grow = [await ev(`__seed({ client: true, rows: ${list(["X1X1", "3121"])} }); await __root(16); ${NOW}`), await ev(`await __root(24); ${NOW}`), await ev(`await __root(16); ${NOW}`)];

  // the typeface comes after the workout is drawn (a first open, a weak signal), wider than the one that stood in
  out.late = await ev(`__seed({ client: true, rows: ${list(["X1X1", "3121"])} }); await __root(16); const o = [__line("r0")];
    const s = document.createElement("style"); s.textContent = '@font-face { font-family: "Inter"; src: url("/fonts/Inter-Regular.ttf"); font-weight: 100 900; size-adjust: 130%; }'; document.head.append(s); await __frame(); await document.fonts.load("15px Inter"); await document.fonts.ready; await __frame(); await __frame(); o.push(__line("r0")); s.remove(); return JSON.stringify(o);`);

  // no Inter at all (its server out of reach): the phone's own letters, whose widths do not follow their size in proportion
  out.own = []; for (const w of [440, 402, 375, 374, 320]) { await size(w);
    out.own.push(...await ev(`const own = document.createElement("style"); own.textContent = "html, body { font-family: -apple-system, BlinkMacSystemFont, sans-serif !important; }"; document.head.append(own); const o = [], codes = ["3121", "X1X1", "4444", "x9x9"];
      for (const alone of [true, false]) { __seed({ client: true, rows: codes.map((c, i) => ({ id: "r" + i, label: alone ? String(i + 1) : "1" + String.fromCharCode(97 + i), name: "Press", reps: "8", tempo: c })) }); if (alone) for (const b of document.querySelectorAll("#rows .block.ahead")) b.classList.remove("ahead");
        for (const root of [16, 19.76, 24]) { await __root(root); codes.forEach((c, i) => { const l = __line("r" + i); o.push([innerWidth + (alone ? " alone " : " superset ") + root + " " + c, l.lines, l.spare, +l.px.toFixed(2)]); }); } }
      own.remove(); await __root(16); return JSON.stringify(o);`)); }
  await size(402);

  // the coach's own workout: his Client view as hers, his Coach view his own box of tiles, the signs nowhere in it
  out.mine = await ev(`__seed({ rows: ${ROWS(true)} }); await __root(16); const box = document.querySelector('#rows .row[data-id="a"] .tempo-tiles'), o = { coach: { words: box.classList.contains("words"), parts: box.querySelectorAll(".tempo-part").length, tiles: [...box.querySelectorAll("span")].filter((x) => __shown(x)).map((x) => x.textContent.trim()).filter(Boolean), sign: !!__sign("a") } };
    __i.fns.setPreview(true); __i.set({ renderedTraining: null }); __i.fns.render(); await __frame(); o.client = { line: __line("a"), sign: __sign("a") }; return JSON.stringify(o);`);
  // a workout, a message opened over it (another client's in his Client view; her coach's in her app), the Text Size changed there, then the swipe back: the workout's picture under the finger, and the workout as it lands
  out.swipe = [];
  const LINES = (root) => `(() => { const r = ${root}; return r && [...r.querySelectorAll(".tempo-tiles.words")].filter((t) => t.getClientRects().length).map((t) => { const k = t.querySelectorAll(".tempo-part"); return k.length && [+(t.getBoundingClientRect().right - k[k.length - 1].getBoundingClientRect().right).toFixed(1), +parseFloat(getComputedStyle(t).fontSize).toFixed(1)]; }); })()`;
  const LIFTS = (root) => `(() => { const r = ${root}; return r && [...r.querySelectorAll(".lifts .lift b")].filter((b) => b.getClientRects().length).map((b) => { const g = document.createRange(); g.selectNodeContents(b); return [+(b.getBoundingClientRect().width - g.getBoundingClientRect().width).toFixed(1), +parseFloat(getComputedStyle(b).fontSize).toFixed(1)]; }); })()`;   // Last time and Best under the boxes: the same promise (bw-words.test.js has the rest of them)
  const BOXES = (root) => LIFTS(root).replace(".lifts .lift b", ".setlog .chip.stack .val");   // and what those boxes say (box-words.test.js)
  const phone = (px) => `document.getElementById("typeProbe").style.fontSize = "${px}"; document.dispatchEvent(new Event("visibilitychange")); await __wait(400);`, touch = (type, x) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: 400, id: 9 }] }), rest = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const [n, from, to, her] of [[1, "17px", "23px"], [2, "23px", "17px"], [3, "17px", "23px", true]]) {
    const at = await ev(`const i = __i, { fns, maps } = i; ${phone(from)} __seed({ client: ${!!her}, view: "training", t: { id: "sw${n}" }, rows: [{ id: "a", label: "1a", name: "Press", reps: "8", tempo: "31X1", weights: ["BW"] }, { id: "b", label: "1b", name: "Row", reps: "10", tempo: "X9X9" }] });
      maps.trainings.set("old${n}", { id: "old${n}", clientId: "c1", title: "Old", date: "2026-10-05", createdAt: "2026-10-05T10:00:00.000Z", completedAt: new Date("2026-10-05T12:00:00").toISOString(), skippedAt: null, rows: [{ id: "o1", label: "1", name: "Press", sets: 1, reps: "8", weights: ["BW+12.5"], repsDone: ["12"], setsDone: 1, done: true, unit: "kg" }] });
      if (${!!her}) { const t = maps.trainings.get("t1"); maps.trainings.delete("t1"); maps.trainings.set("sw${n}", t); i.set({ view: { name: "training", id: "sw${n}" } }); } else fns.setPreview(true); fns.forceSwipe(true); i.set({ syncedOnce: true, renderedTraining: null }); fns.render(); await __wait(300);
      if (${!!her}) { fns.bnNews(); await __wait(150); maps.trainings.get("sw${n}").rows[0].answers = [{ id: "an${n}", at: new Date(Date.now() - 2000).toISOString(), text: "Looks good, go on" }]; fns.bnNews(); await __wait(500); await fns.bnGo(); await __wait(700); ${phone(to)} return JSON.stringify([document.querySelector("main > section:not([hidden])").id, fns.backKey()]); }
      const row = { id: "r2", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], posts: [] }; maps.clients.set("m${n}", { id: "m${n}", name: "Mia Lopez", unit: "lb", notes: { log: [] } }); maps.trainings.set("mt${n}", { id: "mt${n}", clientId: "m${n}", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row] }); fns.bnNews(); await __wait(150);
      row.posts = [{ id: "p${n}", at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "Is this deep enough?" }]; fns.bnNews(); await __wait(500); await fns.bnGo(); await __wait(700); for (let k = 0; k < 2; k++) { document.getElementById("back").click(); await __wait(700); } ${phone(to)} return JSON.stringify([i.get().view.id, fns.backKey()]);`);   // that client's Notes, then their page (the owner's rule of 30 Dec 2026)
    await touch("touchStart", 6); for (let x = 16; x <= 320; x += 16) { await rest(16); await touch("touchMove", x); } await rest(120);
    const picture = await ev(`return JSON.stringify(${LINES('document.querySelector(".swipe-under .nav-shot")')});`), lifts = await ev(`return JSON.stringify(${LIFTS('document.querySelector(".swipe-under .nav-shot")')});`), boxes = await ev(`return JSON.stringify(${BOXES('document.querySelector(".swipe-under .nav-shot")')});`); await touch("touchEnd"); await rest(300); out.swipe.push({ at, picture, lifts, boxes, landed: await ev(`for (let k = 0; k < 40 && (__i.fns.swipeState() || document.querySelector("main > section:not([hidden])").id !== "vTraining"); k++) await __wait(50); await __frame(); return JSON.stringify(${LINES('document.querySelector("#rows")')});`), liftsLanded: await ev(`return JSON.stringify(${LIFTS('document.querySelector("#rows")')});`), boxesLanded: await ev(`return JSON.stringify(${BOXES('document.querySelector("#rows")')});`) });
  }
  out.errs = await ev("return JSON.stringify(__errs);");
  return out;
});
