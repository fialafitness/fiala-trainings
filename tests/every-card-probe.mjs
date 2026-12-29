// Every slide-up card of the app, opened one by one (the owner's asks of 28 Dec 2026: "I need mine to go as high as apples ... every single card ..
// make sure not to leave out any", and "Make sure to add tests that evuthing new never breaks anything that is already working"). Run by
// every-card.test.js (how each card works: it opens, its title and buttons are in reach, it closes every way it did, nothing is left behind; the
// same on the build before) and by sheet-height.test.js (its height, corner, top line and dim: Apple's), each run in a process of its own. The real
// page in headless Chrome (chrome-page.js), made-up people only, CDP's own touches.
// argv[2] (JSON): { width, height, dark, root (the Text Size: the root's font size in px), foot (the home bar's inset), touch (false: a mouse),
//   only: [names], part: [k, n] (every n-th card from the k-th: a test runs the parts side by side), ways (false: the boxes alone, nothing closed),
//   shots: "<folder>" (a picture of each card as it stands, for a look at them all), scale (its sharpness: 1, since a run at 2 is four times the work),
//   names: [[width, height, what the keys leave, Text Size or 0]] (instead of the cards: the names to pick on the Alternatives card, on each phone),
//   boxes: [[width, height, what the keys leave, Text Size or 0]] (instead of the cards: the box of a long text, seven lines in it, on each phone),
//   turn: [[width, height], …] (instead of the cards: a long list scrolled, then the window made each of these sizes: the first name in sight),
//   tabs: true (instead of the cards: the keyboard alone on the long lists, Tab down fourteen names and Shift+Tab back up ten: is each one clear of the bar and of the foot) }
// The keyboard is a stand-in visual viewport (416 points left of 812, as the iPhone 17's), as in keys-still-v388-probe.mjs.
import fs from "node:fs"; import path from "node:path"; import { runScene } from "./chrome-page.js"; import { CARDS, textSize } from "./card-list.js";
const A = JSON.parse(process.argv[2] || "{}"), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = A.width || 402, H = A.height || 812, TOUCH = A.touch !== false;
const LIST = A.only && A.only.length ? CARDS.filter((c) => A.only.includes(c.name)) : CARDS, ONLY = A.part ? LIST.filter((c, k) => k % A.part[1] === A.part[0]) : LIST;

await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`), J = JSON.stringify;
  if (A.foot) await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { bottom: A.foot, bottomMax: A.foot } });
  await p.evalJs(`(() => {
    window.__errs = []; window.addEventListener("error", (e) => window.__errs.push(String(e.message).slice(0, 160))); window.addEventListener("unhandledrejection", (e) => window.__errs.push("promise: " + String((e.reason && e.reason.message) || e.reason).slice(0, 160)));
    const real = window.visualViewport, vv = { height: real.height, width: real.width, offsetTop: 0, offsetLeft: 0, pageTop: 0, scale: 1, addEventListener: (t, f, o) => real.addEventListener(t, f, o), removeEventListener: (t, f, o) => real.removeEventListener(t, f, o) };
    Object.defineProperty(window, "visualViewport", { configurable: true, get: () => vv });
    window.__keys = (h) => { vv.height = h || real.height; real.dispatchEvent(new Event("resize")); };   /* the keyboard's stand-in: h, what is left above it; none, put away */
    const drawn = (el) => !!el && !el.hidden && el.getClientRects().length > 0, card = (el) => el.querySelector(":scope > .sheet, :scope > .hq-sheet");
    window.__bg = (id) => document.getElementById(id) || document.querySelector("." + id);   /* the card's layer over the page: the markup's own by its id, the health question (made on the spot) by its class */
    window.__card = (id) => card(__bg(id));
    window.__still = async (el) => { for (let k = 0, y = null, same = 0; k < 120 && same < 4; k++) { await __wait(16); const n = el.getBoundingClientRect().top; same = n === y && !el.getAnimations().some((a) => a.playState !== "finished") ? same + 1 : 0; y = n; } };   /* standing: the same place four frames running, nothing under way (nor a slide still waiting to begin: main.js cardHold) */
    window.__up = async (id) => { let el = __bg(id); for (let k = 0; k < 150 && !drawn(el); k++) { await __wait(16); el = __bg(id); } if (!drawn(el)) return false; const at = performance.now(); await __still(card(el)); await __wait(Math.max(0, 380 - (performance.now() - at))); return drawn(el); };   /* up, its rise over, and past the 350 ms in which a double tap's second press does nothing */
    window.__down = async (id) => { for (let k = 0; k < 90 && drawn(__bg(id)); k++) await __wait(16); for (let k = 0; k < 90 && document.querySelector(".card-in[hidden], .hq-out"); k++) await __wait(16); await __wait(60); return !drawn(__bg(id)); };   /* closed, and its slide down over (or still up after 1.4 s) */
    ${A.root ? textSize(A.root) : ""}
    return true; })()`);
  await sleep(120);
  const touch = (type, pts) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
  const tapAt = async (x, y) => {
    if (TOUCH) { await touch("touchStart", [{ x, y, id: 1 }]); await sleep(40); await touch("touchEnd", []); }
    else for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    await sleep(60);
  };
  const tapOn = async (sel) => { const m = await ev(`const el = [...document.querySelectorAll(${J(sel)})].find((x) => x.getClientRects().length); if (!el) return null; el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`); if (!m) return false; await tapAt(m.x, m.y); return true; };
  const pull = async (x, y0, by, ms) => {                            // a finger down on (x, y0), by points in ms, then let go
    const n = 12; await touch("touchStart", [{ x, y: y0, id: 3 }]); await sleep(30);
    for (let k = 1; k <= n; k++) { await touch("touchMove", [{ x, y: y0 + (by * k) / n, id: 3 }]); await sleep(ms / n); }
    await touch("touchEnd", []);
  };
  const esc = async () => { for (const type of ["keyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 }); };
  // what is left once a card has closed: a page out of reach, a mark, a card still up, a layer over the page
  const behind = () => ev(`const a = document.activeElement, s = i.get(); return [s.view.name + "/" + (s.view.id || ""), s.tab, [...document.querySelectorAll("main > *")].filter((e) => e.getClientRects().length).map((e) => e.id).join(), $("whenBg").hidden ? "" : "menu " + $("whenPop").textContent.trim().slice(0, 40), a && /INPUT|TEXTAREA/.test(a.tagName) ? "in " + (a.id || a.className) : "", maps.trainings.size + "/" + maps.clients.size].join(" ");`);   // the page behind: which it is, a menu up on it, a box typed in
  const left = () => ev(`const bad = [...document.body.children].filter((el) => el.inert && el.id !== "ctxLift").map((el) => el.id || el.tagName), marks = ["ib-up", "ps-up", "nc-up", "pv-up", "sheet-menu", "card-up"].filter((c) => document.body.classList.contains(c)).concat([...document.querySelectorAll(".card-off")].map((el) => "card-off " + (el.id || el.className))), ups = [...document.querySelectorAll(".sheet-bg, .hq-ask, .pa-ask")].filter((el) => !el.hidden && el.getClientRects().length).map((el) => el.id || el.className), over = document.elementFromPoint(${Math.round(W / 2)}, ${Math.round(H / 2)});
    return [...bad.map((b) => "inert " + b), ...marks, ...ups.map((u) => "up " + u), ...(i.get().asking ? ["asking"] : []), ...(over && over.closest(".sheet-bg, .hq-ask, #whenBg, #ctxDim") ? ["covered"] : [])];`);
  const reset = () => ev(`__keys(0); for (let k = 0; k < 8; k++) { const up = [...document.querySelectorAll(".sheet-bg, .hq-ask")].filter((el) => !el.hidden && el.getClientRects().length); if (!up.length) return true; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(420); const y = [...document.querySelectorAll("#whenPop button")].find((b) => /Discard/.test(b.textContent)); if (y && !$("whenBg").hidden) { y.click(); await __wait(420); } } return false;`);
  const open = async (c) => { await reset(); return ev(`${c.open} return __up(${J(c.id)});`); };
  const closed = (c) => ev(`return __down(${J(c.id)});`);
  // the card as it stands: its box, its look, its title, and each of its buttons: in sight and under a finger at once, or once its own list is scrolled
  const stand = (c) => ev(`const bg = __bg(${J(c.id)}), sh = __card(${J(c.id)}), cs = getComputedStyle(sh), b = __box(sh), H = innerHeight, W = innerWidth;
    const inside = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= b.y - 0.5 && r.bottom <= Math.min(H, b.b) + 0.5 && r.left >= b.x - 0.5 && r.right <= b.r + 0.5; };
    const hit = (el) => { const r = el.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === el || el.contains(e)); };
    const one = (sel) => [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length && getComputedStyle(x).visibility !== "hidden") || null;
    const btn = (sel) => { const el = one(sel); if (!el) return null; const r = __box(el), seen = inside(el) && hit(el); let reach = seen; if (!seen) { el.scrollIntoView({ block: "nearest" }); reach = inside(el) && hit(el); } return { ...r, id: el.id, seen, reach, cut: el.scrollWidth > el.clientWidth + 1 }; };
    const t = one(${J(c.title)}), x = one(${J(c.x)});
    const o = { top: b.y, bottom: b.b, left: b.x, w: b.w, h: b.h, W, H, corner: cs.borderTopLeftRadius, line: cs.borderTopWidth, bg: cs.backgroundColor, dim: getComputedStyle(bg).backgroundColor, shadow: cs.boxShadow, strip: getComputedStyle($("topEdge")).backgroundColor,
      title: t ? { text: t.textContent.trim().slice(0, 40), seen: inside(t), mid: +(t.getBoundingClientRect().left + t.getBoundingClientRect().width / 2 - (b.x + b.w / 2)).toFixed(1), fromTop: +(t.getBoundingClientRect().top - b.y).toFixed(1) } : null,
      x: x ? { fromTop: +(x.getBoundingClientRect().top - b.y).toFixed(1), fromLeft: +(x.getBoundingClientRect().left - b.x).toFixed(1), size: +x.getBoundingClientRect().width.toFixed(1) } : null, wide: sh.scrollWidth > sh.clientWidth + 1 };
    o.main = []; for (const s of ${J(c.main)}) o.main.push(btn(s)); o.out = btn(${J(c.x)}); sh.scrollTop = 0; return o;`);
  // what scrolls in it (null: all of it shows), and whether its cross is in there with it: a finger drawn up over its middle and a wheel's turn move its words and never the card; then, its words away
  // from their top, a pull down on its title moves the card (a flick closes it), and it opens again at its top, its bar with nothing under it
  const scroller = (c) => ev(`const s = __card(${J(c.id)}), b = s.getBoundingClientRect(), e = [s, ...s.querySelectorAll("*")].filter((x) => x.getClientRects().length && x.tagName !== "TEXTAREA" && x.scrollHeight > x.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(x).overflowY)).sort((x, y) => y.clientHeight - x.clientHeight)[0]; if (!e) return null; const r = e.getBoundingClientRect(); let y = -1; for (let k = 0; k < 40 && y !== e.scrollTop; k++) { y = e.scrollTop; await __wait(70); } return { y: Math.round(y), room: e.scrollHeight - e.clientHeight, xIn: [...e.querySelectorAll(${J(c.x)})].some((x) => x.getClientRects().length), card: +b.top.toFixed(1), x: Math.round(r.left + r.width / 2), mid: Math.round((Math.max(r.top, b.top + 80) + Math.min(r.bottom, innerHeight)) / 2) };`);
  const scrolls = async (c) => {
    await ev(`const s = __card(${J(c.id)}); for (const e of [s, ...s.querySelectorAll("*")]) if (e.scrollTop) e.scrollTop = 0; await __wait(60);`); const a = await scroller(c); if (!a) return null; const o = { room: a.room, card: a.card, xIn: a.xIn };
    if (TOUCH) { await touch("touchStart", [{ x: a.x, y: a.mid, id: 5 }]); for (let k = 1; k <= 12; k++) { await touch("touchMove", [{ x: a.x, y: a.mid - k * 9, id: 5 }]); await sleep(16); } await sleep(60); await touch("touchEnd", []); await sleep(120); const b = await scroller(c); o.finger = b.y; o.cardStood = b.card === a.card; }
    const w0 = (await scroller(c)).y; await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: a.x, y: a.mid, deltaX: 0, deltaY: w0 > 30 ? -30 : 30 }); await sleep(160); const w = await scroller(c); o.wheel = [w0, w.y]; o.cardStood = o.cardStood !== false && w.card === a.card;
    if (TOUCH && A.ways !== false) {
      const g = await ev(`const s = __card(${J(c.id)}).getBoundingClientRect(), t = document.querySelector(${J(c.title)}).getBoundingClientRect(); return { x: t.left + t.width / 2, y: t.top + t.height / 2, h: s.height };`); o.scrolledTo = (await scroller(c)).y;
      await pull(g.x, g.y, Math.min(H - g.y - 10, Math.max(260, g.h * 0.7)), 260); o.byBar = [await closed(c), await left()];
      o.again = [await open(c), (await scroller(c)).y, await ev(`const h = __card(${J(c.id)}).querySelector(".x-head"); return h ? h.style.getPropertyValue("--xh-on") || "0" : "0";`)];
    }
    return o;
  };
  // Alternatives of an exercise that has none yet: Add alternative, the keys up, a name begun. How much of the names to pick stands over the keys, as the
  // card stands and drawn to its end, and whether the box typed in is there with them
  if (A.names) {
    const c = CARDS.find((x) => x.name === "alternatives"), got = [];
    for (const [w, h, keys, root] of A.names) {
      await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: A.scale || 1, mobile: true }); await sleep(80); await ev(`${textSize(root)} return 1;`);
      const r = { w, h, keys, root, up: await open({ id: c.id, open: `__seed({ client: false, rows: [{ id: "a", label: "1", name: "Barbell bench press", sets: 3 }] }); await __wait(60); fns.editAlts("t1", "a", false);` }) };
      await ev(`document.querySelector("#altRows .alt-addb").click(); await __wait(50); __keys(${keys}); await __wait(150); return 1;`); r.inner = await ev(`const l = $("altRows"); return l.scrollHeight - l.clientHeight;`); await p.send("Input.insertText", { text: "ben" }); await sleep(120);
      const look = `const ul = $("altRows").getBoundingClientRect(), hd = __card("altSheet").querySelector(".x-head").getBoundingClientRect(), f = document.querySelector("#altRows .alt-field").getBoundingClientRect(), all = [...document.querySelectorAll("#altRows .alt-hit")];
        return { names: all.length, shown: Math.round(all.reduce((n, x) => { const b = x.getBoundingClientRect(); return n + Math.max(0, Math.min(b.bottom, ul.bottom, ${keys}) - Math.max(b.top, ul.top, hd.bottom)); }, 0)), box: f.top >= ul.top - 0.5 && f.top >= 0 && f.bottom <= ${keys} };`;
      r.rest = await ev(look); r.end = await ev(`__card("altSheet").scrollTop = 1e6; await __wait(60); ${look}`);
      const stood = `return Math.round(__card("altSheet").scrollTop);`; r.typed = [await ev(stood)]; await p.send("Input.insertText", { text: "c" }); await sleep(120); r.typed.push(await ev(stood)); r.more = await ev(look);   // drawn up to its end, one more letter: where the card stands before and after it, and what is in sight then
      r.gone = await ev(`const f = document.querySelector("#altRows .alt-field"); f.value = ""; f.dispatchEvent(new Event("input", { bubbles: true })); await __wait(60); const l = $("altRows"), li = l.querySelector("li").getBoundingClientRect(); return Math.round(l.getBoundingClientRect().height - li.height);`);   // the name rubbed out: the list its own row's height again, no empty room under it
      await ev(`document.activeElement.blur(); return 1;`); await reset(); got.push(r);
    }
    return { names: got, errors: await p.evalJs("window.__errs") };
  }
  // Add instructions and Edit text, seven lines typed, the keys up: how tall the box stays, and whether its button stands over the keys once the card is drawn up
  if (A.boxes) {
    const got = [];
    for (const [w, h, keys, root] of A.boxes) for (const c of CARDS.filter((x) => ["instructions", "text", "text-client"].includes(x.name))) {
      await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: A.scale || 1, mobile: true }); await sleep(80); await ev(`${textSize(root)} return 1;`);
      const r = { card: c.name, w, h, keys, root, up: await open(c) }, m = `const b = document.querySelector(${J(c.box)}).getBoundingClientRect(), k = document.querySelector(${J(c.main[0])}).getBoundingClientRect(); return { box: [Math.round(b.top), Math.round(b.bottom)], button: [Math.round(k.top), Math.round(k.bottom)] };`;
      await ev(`const f = document.querySelector(${J(c.box)}); f.value = "one\\ntwo\\nthree\\nfour\\nfive\\nsix\\nseven"; f.dispatchEvent(new Event("input", { bubbles: true })); f.focus({ preventScroll: true }); __keys(${keys}); await __wait(120); await __still(__card(${J(c.id)})); await __wait(260); return 1;`);
      r.rest = await ev(m); r.end = await ev(`__card(${J(c.id)}).scrollTop = 1e6; await __wait(60); ${m}`); await ev(`document.activeElement.blur(); return 1;`); await reset(); got.push(r);
    }
    return { boxes: got, errors: await p.evalJs("window.__errs") };
  }
  if (A.turn) {                                                      // the long lists (Copy workout to, Move to), 300 points down, then the phone turned: the first name in sight each time
    const got = {};
    for (const c of CARDS.filter((x) => x.name === "copy-who" || x.name === "folder")) {
      await p.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: A.scale || 1, mobile: TOUCH }); await sleep(120); await open(c);
      const first = () => ev(`const ul = $("pickList"), hd = __card("pickSheet").querySelector(".x-head").getBoundingClientRect(), top = Math.max(ul.getBoundingClientRect().top, hd.bottom + 8), rows = [...ul.children], k = rows.findIndex((x) => x.getBoundingClientRect().bottom > top + 20); return [k, +(rows[k].getBoundingClientRect().top - top).toFixed(0)];`);
      await ev(`const sh = __card("pickSheet"), ul = $("pickList"), box = [ul, ul.parentElement, sh].find((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)); await new Promise((r) => { box.addEventListener("scroll", r, { once: true }); setTimeout(r, 6000); box.scrollTop = 300; }); window.__size = ""; if (!window.__sized) { window.__sized = true; window.addEventListener("resize", () => { window.__size = innerWidth + "x" + innerHeight; }); } await __wait(120); return 1;`);   // (the scroll told to the page before the window turns: with both in one frame, a Mac too busy to draw one between them, the resize is told first, and nothing had said where the names stood)
      const at = got[c.name] = [await first()];
      for (const [w, h] of A.turn) { await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: A.scale || 1, mobile: TOUCH }); await ev(`for (let k = 0; k < 300 && window.__size !== "${w}x${h}"; k++) await __wait(20); return 1;`); await sleep(260); at.push(await first()); }
    }
    await reset(); return { turn: got, errors: await p.evalJs("window.__errs") };
  }
  if (A.tabs) {
    const got = {}, tab = async (back) => { for (const type of ["rawKeyDown", "keyUp"]) await p.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9, modifiers: back ? 8 : 0 }); };
    for (const c of CARDS.filter((x) => x.name === "copy-who" || x.name === "folder")) {
      const on = `await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const sh = __card("pickSheet"), hd = sh.querySelector(".x-head").getBoundingClientRect(), full = getComputedStyle(sh).display === "flex", ul = $("pickList"), l = ul.getBoundingClientRect(), a = document.activeElement, b = a.getBoundingClientRect(), top = full ? 70 : Math.max(l.top, hd.bottom), foot = Math.min(innerHeight, full ? innerHeight : l.bottom), k = [...ul.children].findIndex((x) => x.contains(a)); return [k, k < 0 ? "bar" : b.top >= top - 0.5 && b.bottom <= foot + 0.5 ? "clear" : [Math.round(b.top), Math.round(b.bottom), Math.round(top), Math.round(foot)].join()];`;   // which name the keyboard stands on, and whether the bar (its 70 points, or an older card's head) or the foot covers any of it
      await open(c); const o = got[c.name] = { down: [], up: [] }; for (let k = 0; k < 14; k++) { await tab(); o.down.push(await ev(on)); } for (let k = 0; k < 10; k++) { await tab(true); o.up.push(await ev(on)); }
    }
    await reset(); return { tabs: got, errors: await p.evalJs("window.__errs") };
  }
  const out = { view: { W, H, dark: !!A.dark, root: A.root || 0 }, cards: {} };
  for (const c of ONLY) {
    const r = out.cards[c.name] = { kind: c.kind || "card", who: c.who, id: c.id };
    try {
      r.opened = await open(c); if (!r.opened) { r.state = await left(); continue; }
      r.stand = await stand(c);
      if (A.shots) fs.writeFileSync(path.join(A.shots, c.name + ".png"), Buffer.from((await p.send("Page.captureScreenshot", { format: "png" })).result.data, "base64"));
      if (c.list) r.list = await ev(`const l = document.querySelector(${J(c.list)}), sh = __card(${J(c.id)}), sc = [l, l.parentElement, sh].find((x) => x.scrollHeight > x.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(x).overflowY)); const rows = [...l.children].filter((x) => x.getClientRects().length), last = rows[rows.length - 1]; const o = { rows: rows.length, scrolls: !!sc, shown: Math.round(l.getBoundingClientRect().height) }; if (sc) sc.scrollTop = 1e6; await __wait(60); const b = last.getBoundingClientRect(), s = sh.getBoundingClientRect(); o.lastBottom = Math.round(b.bottom); o.cardBottom = Math.round(s.bottom); const e = document.elementFromPoint(b.left + b.width / 2, b.top + Math.min(b.height / 2, 20)); o.lastReach = !!e && last.contains(e); if (sc) sc.scrollTop = 0; return o;`);
      if (c.days) r.days = await ev(`const sh = __card("datePick"), m = sh.getBoundingClientRect(), bs = [...document.querySelectorAll("#dpGrid button[data-day]")].filter((b) => { const r = b.getBoundingClientRect(); return b.getClientRects().length && r.left >= m.left - 1 && r.right <= m.right + 1; }), last = bs[bs.length - 1], first = bs[0]; if (!last) return null; const f = first.getBoundingClientRect(); last.scrollIntoView({ block: "nearest" }); const l = last.getBoundingClientRect(), e = document.elementFromPoint(l.left + l.width / 2, l.top + l.height / 2); const o = { n: bs.length, first: Math.round(f.top), last: Math.round(l.bottom), lastReach: !!e && (e === last || last.contains(e)) }; sh.scrollTop = 0; return o;`);
      if (c.days) { r.arrows = []; for (const id of ["dpNext", "dpPrev"]) { const m = await ev(`const b = $("${id}").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top - 3, month: $("dpMonth").textContent };`); await tapAt(m.x, m.y); r.arrows.push([id, m.month, await ev(`await __wait(450); return $("dpMonth").textContent;`)]); } }   // the month's arrows answer a finger 3 points above what is drawn (their catch goes 4 further on every side)
      r.scroll = await scrolls(c);
      if (A.ways === false) continue;
      // the ways out: the cross (or Cancel), Escape, the dim beside or above the card where there is some, a pull down; and a small pull, which springs back
      { let hit = true; for (let k = 0; k < (c.taps || 1); k++) { if (k) await sleep(420); hit = (await tapOn(c.x)) && hit; } r.byX = [hit, await closed(c), await left()]; }
      // two quick taps on it (his thumb, a double tap out of habit): the second must not land on the page behind, where the card's cross lies over the bar's Back: the
      // page behind after one tap and after two. The page's own clock goes ten times slower meanwhile, so the two are a double tap to it however busy the Mac is
      if (TOUCH) {
        await sleep(400); r.twice = { once: await behind() };
        for (let go = 0; go < 3 && !r.twice.gap; go++) {
          await open(c); for (let k = 1; k < (c.taps || 1); k++) { await tapOn(c.x); await sleep(420); }
          const m = await ev(`const el = [...document.querySelectorAll(${J(c.x)})].find((x) => x.getClientRects().length), b = el.getBoundingClientRect(), now = window.__now ||= performance.now.bind(performance), t0 = now(); performance.now = () => t0 + (now() - t0) / 10; if (!window.__cl) window.addEventListener("click", (e) => window.__cl.push(performance.now()), true); window.__cl = []; return { x: b.left + b.width / 2, y: b.top + b.height / 2 };`);
          const sent = []; for (let k = 0; k < 2; k++) { if (k) await sleep(70); sent.push(touch("touchStart", [{ ...m, id: 1 }]), touch("touchEnd", [])); } await Promise.all(sent);   // (sent without waiting for each answer: a slow page's answers would push them apart)
          await sleep(560); const t = await ev(`delete performance.now; return window.__cl;`), gap = t.length === 2 ? Math.max(1, Math.round(t[1] - t[0])) : 0; await closed(c); if (gap && gap < 300) Object.assign(r.twice, { gap, then: await behind(), left: await left(), go });
        }
      }
      await open(c); await esc(); r.byEsc = [await closed(c), await left()];
      await open(c); const spot = await ev(`const s = __card(${J(c.id)}).getBoundingClientRect(); if (s.top >= 12) return { x: innerWidth / 2, y: s.top / 2 }; if (s.left >= 12) return { x: s.left / 2, y: innerHeight / 2 }; return null;`);
      if (spot) { await tapAt(spot.x, spot.y); r.byDim = [await closed(c), await left()]; await open(c); }
      if (TOUCH) {
        const g = await ev(`const s = __card(${J(c.id)}).getBoundingClientRect(), t = document.querySelector(${J(c.title)}).getBoundingClientRect(); return { x: s.left + s.width / 2, y: t.top + t.height / 2, top: s.top, h: s.height };`);
        await pull(g.x, g.y, 40, 500); r.smallPull = await ev(`const s = __card(${J(c.id)}); await __still(s); await __wait(120); return { up: !!s.getClientRects().length, top: +s.getBoundingClientRect().top.toFixed(1), left: s.style.transform || "", dim: s.parentElement.style.backgroundColor || "" };`); r.smallPull.back = Math.abs(r.smallPull.top - g.top) < 0.6;
        await pull(g.x, g.y, Math.min(H - g.y - 10, Math.max(260, g.h * 0.7)), 260); r.byPull = [await closed(c), await left()];
        r.again = [await open(c), await ev(`const s = __card(${J(c.id)}); return { top: +s.getBoundingClientRect().top.toFixed(1), transform: s.style.transform || "", dim: s.parentElement.style.backgroundColor || "" };`)];   // opened again after a pull: at its own place, nothing left on it
      }
      // the keyboard: a tap on its box, the keys up, the box and its button above them, the card where it stood; then away again
      if (c.box && TOUCH) {
        const before = await ev(`return +__card(${J(c.id)}).getBoundingClientRect().top.toFixed(1);`), KH = Math.round((H * 416) / 812);
        await tapOn(c.box); await ev(`__keys(${KH}); await __wait(80); await __still(__card(${J(c.id)})); await __wait(420); return true;`);
        r.keys = await ev(`const sh = __card(${J(c.id)}), f = document.querySelector(${J(c.box)}), m = ${J(c.main)}.map((s) => [...document.querySelectorAll(s)].find((x) => x.getClientRects().length)).filter(Boolean), b = f.getBoundingClientRect(); const hit = (el) => { const r = el.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === el || el.contains(e)); };
          return { focused: document.activeElement === f, keysAt: ${KH}, cardTop: +sh.getBoundingClientRect().top.toFixed(1), cardBottom: Math.round(sh.getBoundingClientRect().bottom), boxTop: Math.round(b.top), boxBottom: Math.round(b.bottom), boxH: Math.round(b.height), buttons: m.map((x) => ({ id: x.id, top: Math.round(x.getBoundingClientRect().top), bottom: Math.round(x.getBoundingClientRect().bottom), hit: hit(x) })) };`); r.keys.stood = Math.abs(r.keys.cardTop - before) < 0.6; r.keys.before = before;
        r.keysGone = await ev(`if (document.activeElement) document.activeElement.blur(); __keys(0); await __wait(80); const s = __card(${J(c.id)}); await __still(s); await __wait(600); return { top: +s.getBoundingClientRect().top.toFixed(1), pad: s.style.paddingBottom || "" };`);
      }
    } catch (e) { r.error = String((e && e.message) || e).slice(0, 400); }
  }
  await reset(); out.errors = await p.evalJs("window.__errs"); return out;
}, { width: W, height: H, scale: A.scale || 1, dark: !!A.dark, touch: TOUCH, mobile: TOUCH });
