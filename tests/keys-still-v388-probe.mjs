// v388 (the owner's report of 21 Dec 2026, a screenshot of his iPhone: "when I add a note the keyboard pushes the card up ... make sure that doesnt
// happen and it works just like on iphone"; "make sure everything is consistand"). Run by keys-still-v388.test.js in its own process: the real page
// in headless Chrome (chrome-page.js, made-up people), a 402 x 874 phone, CDP's own touches. Chrome has no on-screen keyboard and never slides the
// screen as iOS does (measured on the iOS 27.2 simulator, see the test), so the probe reads what the app does with a tap on a typing box: whether
// it takes the touch (cancelled: WebKit then moves nothing) and puts the focus in the box itself with preventScroll. The keys are played by a
// stand-in visual viewport (416 tall, as the simulator's with the keyboard up), read by the app's own handlers on the real one's resize event.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  await p.evalJs(`(() => {
    window.__errs = []; window.addEventListener("error", (e) => window.__errs.push(String(e.message).slice(0, 160)));
    window.__end = null; window.addEventListener("touchend", (e) => { window.__end = { prevented: e.defaultPrevented }; });   /* the window's own, after the page's every listener */
    window.__focus = null; const of = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { window.__focus = { id: this.id || this.className, preventScroll: !!(o && o.preventScroll) }; return of.call(this, o); };
    const real = window.visualViewport, vv = { height: real.height, width: real.width, offsetTop: 0, offsetLeft: 0, pageTop: 0, scale: 1, addEventListener: (t, f, o) => real.addEventListener(t, f, o), removeEventListener: (t, f, o) => real.removeEventListener(t, f, o) };
    Object.defineProperty(window, "visualViewport", { configurable: true, get: () => vv });   /* the keys' stand-in, from the start: the sheets that keep the viewport they opened with (ncKb, pkKb) keep this one */
    window.__keys = (up) => { vv.height = up === true ? 416 : up || real.height; real.dispatchEvent(new Event("resize")); };   /* true: 416 above the keys (the iPhone 17's), a number: that many */
    window.__words = (ta) => { const cs = getComputedStyle(ta), r = ta.getBoundingClientRect(), px = (k) => parseFloat(cs[k]) || 0; return { left: r.left + px("paddingLeft"), right: r.right - px("paddingRight"), top: r.top + px("borderTopWidth") + px("paddingTop"), bottom: r.bottom - px("borderBottomWidth") - px("paddingBottom") }; };   /* (v421) where a box's lines begin and end: the note's box fills its outline since, with room of its own round the words */
    const wait0 = window.__wait; window.__wait = async (ms) => { await wait0(ms); if (ms >= 300) await __cardHome(); };   /* (v404: a card opened, or closed, slides for half a second: every wait for one ends once it stands still) */
    return true; })()`);
  const at = (sel, dx) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { x: r.left + (${dx == null ? "r.width / 2" : dx}), y: r.top + Math.min(r.height / 2, 14) };`);
  const tap = async (pt) => {
    await ev(`window.__end = null; window.__focus = null; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); return true;`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(250);
    return ev(`const a = document.activeElement; return { end: window.__end, focus: window.__focus, active: a ? a.id || a.className || a.tagName : null, caretAtEnd: !!a && typeof a.selectionStart === "number" && a.value != null ? a.selectionStart === a.value.length && a.selectionEnd === a.value.length : null, caret: a && typeof a.selectionStart === "number" ? a.selectionStart : null };`);
  };
  const out = {};
  // the note sheet, his and hers: a tap on its box (empty, and with words in it)
  for (const who of ["coach", "client"]) {
    await ev(`__seed({ client: ${who === "client"}, view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); return true;`);
    await ev(`const b = document.querySelector("#rows .add-note"); if (b) b.click(); await __wait(500); return !$("postSheet").hidden;`);
    const r = {}; const pt = await at("#psBody .ps-text"); r.tap = pt ? await tap(pt) : "no box";
    r.sheetTop = await ev(`return Math.round($("postSheet").firstElementChild.getBoundingClientRect().top);`);
    await ev(`const ta = document.querySelector("#psBody .ps-text"); ta.value = "A little too much strain for the right leg"; ta.dispatchEvent(new Event("input", { bubbles: true })); return true;`);
    const pt2 = await at("#psBody .ps-text", "20"); r.withWords = pt2 ? await tap(pt2) : "no box";
    out["note-" + who] = r;
    await ev(`const ta = document.querySelector("#psBody .ps-text"); ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); fns.closePosts(); await __wait(400); return true;`);   /* (no draft left for the next scene) */
  }
  // the keys up over the note: the list gets their room, a long note's last line stays above them, the room goes with the keys
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); const b = document.querySelector("#rows .add-note"); if (b) b.click(); await __wait(500); return true;`);
    const pt = await at("#psBody .ps-text"); await tap(pt);
    await ev(`__keys(true); await __wait(100); return true;`);
    const r = {};
    r.sheetTop = await ev(`return Math.round($("postSheet").firstElementChild.getBoundingClientRect().top);`);
    r.room = await ev(`return { pad: $("psBody").style.paddingBottom, foot: Math.round($("psBody").getBoundingClientRect().bottom) };`);
    r.first = await ev(`const ta = document.querySelector("#psBody .ps-text"), y0 = $("psBody").scrollTop; ta.value = "A"; ta.setSelectionRange(1, 1); ta.dispatchEvent(new Event("input", { bubbles: true })); const out = { moved: $("psBody").scrollTop - y0 }; ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); return out;`);
    r.typed = await ev(`const ta = document.querySelector("#psBody .ps-text"), top0 = Math.round($("postSheet").firstElementChild.getBoundingClientRect().top);
      let worst = 0; for (let k = 1; k <= 16; k++) { ta.value += (k > 1 ? "\\n" : "") + "Line " + k + " of the note"; const n = ta.value.length; ta.setSelectionRange(n, n); ta.dispatchEvent(new Event("input", { bubbles: true })); worst = Math.max(worst, Math.round(__words(ta).bottom)); }
      return { lines: ta.value.split("\\n").length, bottom: Math.round(__words(ta).bottom), worst, scrolled: $("psBody").scrollTop, sheetTop: Math.round($("postSheet").firstElementChild.getBoundingClientRect().top), sheetTop0: top0, focused: document.activeElement === ta };`);
    r.midEdit = await ev(`const ta = document.querySelector("#psBody .ps-text"), y0 = $("psBody").scrollTop; const at = ta.value.lastIndexOf("\\n") - 3; ta.setSelectionRange(at, at); ta.dispatchEvent(new Event("input", { bubbles: true })); return { moved: $("psBody").scrollTop !== y0 };`);   /* (inside the line before the last, in sight) */
    r.returns = await ev(`const ta = document.querySelector("#psBody .ps-text"), lh = parseFloat(getComputedStyle(ta).lineHeight), lineBottom = () => Math.round(__words(ta).top + lh * ta.value.slice(0, ta.selectionStart).split("\\n").length);
      const n15 = ta.value.split("\\n").slice(0, 15).join("\\n").length; ta.setSelectionRange(n15, n15); const before = lineBottom(), out = [];
      for (let k = 0; k < 3; k++) { const at = ta.selectionStart; ta.value = ta.value.slice(0, at) + "\\n" + ta.value.slice(at); ta.setSelectionRange(at + 1, at + 1); ta.dispatchEvent(new Event("input", { bubbles: true })); out.push(lineBottom()); }
      return { before, after: out, atEnd: ta.selectionStart === ta.value.length };`);
    r.glide = await ev(`const b = $("psBody"), y0 = b.scrollTop, p0 = parseFloat(b.style.paddingBottom); __keys(false); await __wait(90); const mid = { pad: parseFloat(b.style.paddingBottom), y: b.scrollTop }; await __wait(900); return { y0, p0, mid, end: { pad: b.style.paddingBottom, y: b.scrollTop } };`);
    out.longNote = r;
    await ev(`fns.closePosts(); await __wait(400); return true;`);
  }
  // the chat (a note and an answer on the exercise): its own v346 lift, no room added to its list
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3, posts: [{ id: "herpost0001", at: new Date(Date.now() - 3600e3).toISOString(), by: "client", text: "Felt it in my knee" }], answers: [{ id: "ans0000001", text: "Go lighter.", at: new Date(Date.now() - 1800e3).toISOString() }] }] }); await __wait(400); const b = document.querySelector("#rows .add-note"); if (b) b.click(); await __wait(500); return true;`);
    const r = {}; r.chat = await ev(`return !!(fns.postSheetNow() && fns.postSheetNow().chat);`);
    const pt = await at("#psChatText"); r.tap = pt ? await tap(pt) : "no box";
    await ev(`__keys(true); await __wait(100); return true;`); r.room = await ev(`return $("psBody").style.paddingBottom;`); await ev(`__keys(false); await __wait(100); return true;`);
    out.chat = r;
    await ev(`fns.closePosts(); await __wait(400); return true;`);
  }
  // the other sheets with a box: the question's name (New folder), the instructions, the package's Name (and the word Name beside it) and Price, New Client
  await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); return true;`);
  await ev(`fns.askFirst({ title: "New Folder", text: "", yes: "Add", red: false, input: { value: "", placeholder: "Name" } }); await __wait(500); return true;`);
  out.ask = await tap(await at("#askInput"));
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(450); return true;`);
  await ev(`fns.editNote("t1", "a"); await __wait(500); return true;`);
  out.instructions = await tap(await at("#noteField"));
  await ev(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(450); return true;`);
  await ev(`i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(200); fns.showPackages(); await __wait(400); fns.openPk(null); await __wait(400); if (fns.pkState() && fns.pkState().step === 1) fns.pkStep(2); await __wait(400); return true;`);
  out.pkName = await tap(await at("#pkName"));
  out.pkOrder = await ev(`const ids = ["pkClient", "pkPrice"], read = () => ids.map((id) => $(id).getAttribute("tabindex")), coarse = matchMedia("(pointer: coarse)").matches, typing = read();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true })); const afterTab = read(); $("pkName").blur(); $("pkName").focus({ preventScroll: true }); const again = read(); $("pkName").blur(); const blurred = read(); return { coarse, typing, afterTab, again, blurred };`);
  out.pkNameWord = await tap(await at("#pkName", "-40"));   /* on the word Name, the box's label */
  await ev(`__keys(true); await __wait(50); $("pkBody").scrollTop = 0; return true;`);
  const price = await at("#pkPrice");
  out.pkPrice = await tap(price); await sleep(400);
  out.pkPrice.reveal = await ev(`const r = $("pkPrice").getBoundingClientRect(); return { bottom: Math.round(r.bottom), scrolled: $("pkBody").scrollTop, startedUnder: ${price ? price.y : 0} > 416 - 56 };`);
  await ev(`__keys(false); await __wait(50); fns.closePk(); await __wait(450); return true;`);
  await ev(`i.set({ view: { name: "clients" } }); fns.render(); await __wait(200); fns.ncOpen(); await __wait(500); return true;`);
  out.newClient = await tap(await at("#ncFirst"));
  await ev(`fns.ncClose(); await __wait(450); return true;`);
  // check round 1: the cursor where the finger meets the words (a long note, its line 2; its line 14 with the keys coming only after the reveal's first look),
  // a tap that only closes a menu, a double press's second, a package name already taken with the list scrolled
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); const b = document.querySelector("#rows .add-note"); if (b) b.click(); await __wait(500);
      const ta = document.querySelector("#psBody .ps-text"); ta.value = Array.from({ length: 18 }, (_, k) => "Line " + (k + 1) + " of the note").join("\\n"); ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); ta.blur(); $("psBody").scrollTop = 0; return true;`);
    const line = (k) => ev(`const ta = document.querySelector("#psBody .ps-text"), r = __words(ta), lh = parseFloat(getComputedStyle(ta).lineHeight); return { x: r.left + 40, y: r.top + lh * (${k} - 0.5) };`);
    const lineOf = `const ta = document.querySelector("#psBody .ps-text"), lh = parseFloat(getComputedStyle(ta).lineHeight), n = ta.selectionStart; return { line: ta.value.slice(0, n).split("\\n").length, lineBottom: Math.round(__words(ta).top + lh * ta.value.slice(0, n).split("\\n").length), scrolled: $("psBody").scrollTop, focused: document.activeElement === ta };`;
    const r = {};
    await ev(`__keys(true); await __wait(50); return true;`);
    const l2 = await line(2); r.tap2 = await tap(l2); await sleep(500); r.at2 = await ev(lineOf);
    await ev(`document.activeElement.blur(); __keys(false); await __wait(50); $("psBody").scrollTop = 0; return true;`);
    const l14 = await line(14); r.y14 = Math.round(l14.y); r.tap14 = await tap(l14); await sleep(400); await ev(`__keys(true); return true;`); await sleep(300); r.at14 = await ev(lineOf);
    await ev(`document.activeElement.blur(); __keys(false); await __wait(900); return true;`);
    await ev(`const ta = document.querySelector("#psBody .ps-text"); ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); ta.blur(); $("psBody").scrollTop = 0; await __wait(50); return true;`);
    const l1 = await line(1); r.tight = { tap: await tap(l1) }; await ev(`__keys(180); return true;`); await sleep(500);
    r.tight.at = await ev(`const ta = document.querySelector("#psBody .ps-text"), lh = parseFloat(getComputedStyle(ta).lineHeight), b = $("psBody"), top = Math.round(__words(ta).top); return { lineTop: top, lineBottom: Math.round(top + lh), bar: Math.round(b.getBoundingClientRect().top + parseFloat(getComputedStyle(b).scrollPaddingTop)), keys: 180, scrolled: b.scrollTop };`);
    await ev(`document.activeElement.blur(); __keys(false); await __wait(900); fns.closePosts(); await __wait(400); return true;`);
    out.caretAt = r;
  }
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(300); i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(200); fns.showPackages(); await __wait(400); fns.openPk(null); await __wait(400); if (fns.pkState() && fns.pkState().step === 1) fns.pkStep(2); await __wait(500); if (document.activeElement) document.activeElement.blur(); return true;`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await at("#pkType")].map((q) => ({ x: q.x, y: q.y, id: 1 })) }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(600);
    const r = { menuUp: await ev(`return !$("whenBg").hidden;`) };
    const pt = await at("#pkPrice"); await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
    r.after = await ev(`const a = document.activeElement; return { menuUp: !$("whenBg").hidden, active: a ? a.id || a.className || a.tagName : null };`);
    out.menuTap = r;
    await ev(`if (document.activeElement) document.activeElement.blur(); fns.closePk(); await __wait(500); return true;`);
  }
  for (let k = 0; k < 4; k++) {                                     // a double press's second: 350 ms at most after the first's click (a busy computer can stretch the probe's own gap: tried again)
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); const b = document.querySelector("#rows .add-note"); if (b) b.click(); await __wait(600); if (document.activeElement) document.activeElement.blur();
      window.__clickAt = 0; window.__endAt = 0; $("askNo").addEventListener("click", () => { window.__clickAt = performance.now(); }, { once: true }); window.addEventListener("touchend", () => { window.__endAt = performance.now(); }); return true;`);
    const box = await at("#psBody .ps-text");
    await ev(`window.__q = fns.askFirst({ title: "Delete this note?", text: "" }); await __wait(500); return true;`);
    const no = await at("#askNo");
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: no.x, y: no.y, id: 1 }] }); await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(60);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: box.x, y: box.y, id: 1 }] }); await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
    const r = await ev(`const a = document.activeElement; return { askGone: $("askSheet").hidden, gap: Math.round(window.__endAt - window.__clickAt), active: a ? a.id || a.className || a.tagName : null };`);
    r.tries = k + 1;
    if (r.gap > 0 && r.gap < 300) { r.later = await tap(box); out.secondPress = r; await ev(`fns.closePosts(); await __wait(400); return true;`); break; }
    out.secondPress = r; await ev(`fns.closePosts(); await __wait(400); return true;`);
  }
  out.pkTaken = await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(300);
    const T = "00000000-0000-4000-8000-0000000000f1"; if (!maps.clients.has(T)) maps.clients.set(T, { id: T, name: "Templates", notes: "", email: "", unit: "lb", createdAt: new Date().toISOString(), kind: "templates" });
    maps.clients.get(T).packages = [{ id: "pk00000001", name: "Ten pack", kind: "sessions", size: 10 }];
    i.set({ view: { name: "client", id: "c1" } }); fns.render(); await __wait(200); fns.showPackages(); await __wait(400); fns.openPk(null); await __wait(400); if (fns.pkState() && fns.pkState().step === 1) fns.pkStep(2); await __wait(500);
    const body = $("pkBody"); $("pkName").value = "ten pack"; $("pkName").dispatchEvent(new Event("input", { bubbles: true })); __keys(true); await __wait(50); body.scrollTop = body.scrollHeight; await __wait(100); const y0 = body.scrollTop;   /* (the keys up: the list scrolls, as on a phone) */
    if (document.activeElement) document.activeElement.blur(); $("pkOk").click(); await __wait(200);
    const a = document.activeElement, nr = $("pkName").getBoundingClientRect(), head = $("pkSheet").querySelector(".ib-head").getBoundingClientRect(), br = body.getBoundingClientRect();
    const out = { y0, active: a && a.id, selected: [$("pkName").selectionStart, $("pkName").selectionEnd], inSight: nr.top >= head.bottom && nr.bottom <= br.bottom, still: !!fns.pkState() };
    __keys(false); fns.closePk(); await __wait(400); return out;`);
  // check round 2: the cursor's line (G1: inside a word wrapped whole to the next line), and lines deleted at the end of a long note with little room (G2)
  out.caretLines = await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(300); document.querySelector("#rows .add-note").click(); await __wait(500);
    const ta = document.querySelector("#psBody .ps-text"), lh = parseFloat(getComputedStyle(ta).lineHeight), out = [];
    for (const t of ["Keep your knees soft and press extraordinarily hard into the floor while you breathe out slowly", "Line one\\nLine two\\n", "https://example.com/a/very/long/path/that/keeps/going/and/going/without/any/spaces/at/all"]) {
      ta.value = t; ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(30); const r = __words(ta), room = r.top - ta.getBoundingClientRect().top, lineOf = new Map();
      for (let y = r.top + lh / 2, k = 0; y < r.bottom; y += lh, k++) for (let x = r.left; x <= r.right; x += 2) { const c = document.caretPositionFromPoint(x, y); if (c && c.offsetNode === ta && !lineOf.has(c.offset)) lineOf.set(c.offset, k); }
      let bad = 0, checked = 0; for (const [n, want] of lineOf) { ta.setSelectionRange(n, n); checked++; if (Math.round(((fns.caretBottom || (() => NaN))(ta) - room) / lh) - 1 !== want) bad++; }
      out.push({ checked, bad }); }
    ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); fns.closePosts(); await __wait(400); return out;`);
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); document.querySelector("#rows .add-note").click(); await __wait(500); return true;`);
    await tap(await at("#psBody .ps-text"));
    out.deletes = await ev(`__keys(200); await __wait(100); const ta = document.querySelector("#psBody .ps-text"), b = $("psBody"), lh = parseFloat(getComputedStyle(ta).lineHeight), bar = Math.round(b.getBoundingClientRect().top + parseFloat(getComputedStyle(b).scrollPaddingTop));
      for (let k = 1; k <= 14; k++) { ta.value += (k > 1 ? "\\n" : "") + "Line " + k; const n = ta.value.length; ta.setSelectionRange(n, n); ta.dispatchEvent(new Event("input", { bubbles: true })); }
      const tops = []; for (let k = 0; k < 8; k++) { ta.value = ta.value.slice(0, ta.value.lastIndexOf("\\n")); const n = ta.value.length; ta.setSelectionRange(n, n); ta.dispatchEvent(new Event("input", { bubbles: true })); tops.push(Math.round(ta.getBoundingClientRect().top + (fns.caretBottom || (() => NaN))(ta) - lh)); }
      return { bar, keys: 200, tops };`);
    await ev(`document.activeElement.blur(); __keys(false); await __wait(900); const ta = document.querySelector("#psBody .ps-text"); ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); fns.closePosts(); await __wait(400); return true;`);
  }
  // check round 2, G3: Add instructions holding 12 lines, the keys put away, a tap on its line 4, the keys back: the box, capped by its lift, shows the cursor's line within itself
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3, note: Array.from({ length: 12 }, (_, k) => "Step " + (k + 1) + " of the cue").join("\\n") }] }); await __wait(300); fns.editNote("t1", "a"); await __wait(500); const f = $("noteField"); f.blur(); f.scrollTop = 0; return true;`);
    const p4 = await ev(`const f = $("noteField"), r = f.getBoundingClientRect(), cs = getComputedStyle(f), lh = parseFloat(cs.lineHeight); return { x: r.left + 40, y: r.top + parseFloat(cs.paddingTop) + lh * 3.5 };`);
    const r = { tap: await tap(p4) };
    await ev(`__keys(true); return true;`); await sleep(600);
    r.at = await ev(`const f = $("noteField"), cs = getComputedStyle(f), lh = parseFloat(cs.lineHeight), cb = (fns.caretBottom || (() => NaN))(f); return { line: f.value.slice(0, f.selectionStart).split("\\n").length, cb: Math.round(cb), top: Math.round(cb - lh), inner: f.scrollTop, h: f.clientHeight, pt: parseFloat(cs.paddingTop), pb: parseFloat(cs.paddingBottom), capped: f.scrollHeight > f.clientHeight };`);
    await ev(`document.activeElement.blur(); __keys(false); await __wait(300); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(450); return true;`);
    out.capped = r;
  }
  // check round 2: New Client's boxes by the same rule (L1); a box with its own touchend, Search, under a menu's dismissing tap (L2); a tap that only stops a coasting list (L3)
  {
    await ev(`i.set({ view: { name: "clients" } }); fns.render(); await __wait(200); fns.ncOpen(); await __wait(500); $("ncFirst").value = "Johnathan"; $("ncFirst").dispatchEvent(new Event("input", { bubbles: true })); if (document.activeElement) document.activeElement.blur(); return true;`);
    const pt = await ev(`const f = $("ncFirst"), r = f.getBoundingClientRect(), cs = getComputedStyle(f), c = document.createElement("canvas").getContext("2d"); c.font = cs.font; return { x: r.left + parseFloat(cs.paddingLeft) + c.measureText("Joh").width, y: r.top + r.height / 2 };`);
    out.ncCaret = await tap(pt);
    await ev(`document.activeElement.blur(); fns.ncClose(); await __wait(450); return true;`);
  }
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(300); i.set({ view: { name: "clients" } }); fns.render(); await __wait(400); if (document.activeElement) document.activeElement.blur(); return true;`);
    const more = await at("#barMore"), search = await at("#cSearchIn");
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: more.x, y: more.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
    const r = { menuUp: await ev(`return !$("whenBg").hidden;`) };
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: search.x, y: search.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500);
    r.after = await ev(`const a = document.activeElement; return { menuUp: !$("whenBg").hidden, active: a ? a.id || a.tagName : null };`);
    out.searchUnderMenu = r;
  }
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); document.querySelector("#rows .add-note").click(); await __wait(500);
      const ta = document.querySelector("#psBody .ps-text"); ta.value = Array.from({ length: 40 }, (_, k) => "Line " + (k + 1) + " of the note").join("\\n"); ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); ta.blur(); $("psBody").scrollTop = 0; return true;`);
    const box = await at("#psBody .ps-text", "40");
    const flick = async () => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y: 700, id: 1 }] }); for (const y of [660, 600, 520]) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 300, y, id: 1 }] }); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    await flick(); await ev(`window.__coast = setInterval(() => { $("psBody").scrollTop += 6; }, 16); return true;`); await sleep(150);   /* (the list coasting on, as a flick leaves it) */
    const r = { coasting: await tap(box) }; await ev(`clearInterval(window.__coast); return true;`);
    await sleep(400); await ev(`if (document.activeElement) document.activeElement.blur(); $("psBody").scrollTop = 0; return true;`); await sleep(200); r.still = await tap(await at("#psBody .ps-text", "40"));
    out.coast = r;
    await ev(`document.activeElement.blur(); await __wait(50); fns.closePosts(); await __wait(400); return true;`);
  }
  // check round 3, M1: the chat coasting from a flick, a tap on the chat's own box under it (outside the list): the app's tap, as ever
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3, posts: Array.from({ length: 14 }, (_, k) => ({ id: "herpost" + String(k).padStart(4, "0"), at: new Date(Date.now() - (90 - k) * 60000).toISOString(), by: "client", text: "Set " + (k + 1) + " felt heavy on the way up, should I drop the weight a little next time?" })), answers: [{ id: "ans0000001", text: "Brace first.", at: new Date(Date.now() - 10 * 60000).toISOString() }] }] }); await __wait(400); document.querySelector("#rows .add-note").click(); await __wait(600); if (document.activeElement) document.activeElement.blur(); $("psBody").scrollTop = 0; return true;`);
    const flick = async () => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y: 500, id: 1 }] }); for (const y of [470, 430, 380]) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 300, y, id: 1 }] }); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    const box = await at("#psChatText");
    await flick(); await ev(`window.__coast = setInterval(() => { $("psBody").scrollTop += 6; }, 16); return true;`); await sleep(150);
    out.chatCoast = { chat: await ev(`return !!fns.postSheetNow().chat;`), tap: await tap(box) }; await ev(`clearInterval(window.__coast); return true;`);
    await ev(`if (document.activeElement) document.activeElement.blur(); fns.closePosts(); await __wait(400); return true;`);
  }
  // check round 3, M2: the page coasting from a flick, a tap on Search (a bar's box over it) opens it at once, as since v372
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(300); i.set({ view: { name: "clients" } }); fns.render(); await __wait(400); if (document.activeElement) document.activeElement.blur(); return true;`);
    const search = await at("#cSearchIn");
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 600, id: 1 }] }); for (const y of [570, 530, 480]) { await sleep(16); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 200, y, id: 1 }] }); } await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await ev(`window.__pc = setInterval(() => document.dispatchEvent(new Event("scroll")), 16); return true;`); await sleep(150);   /* (the page's own scroll still going, as a flick leaves it) */
    out.pageCoast = await tap(search); await ev(`clearInterval(window.__pc); if (document.activeElement) document.activeElement.blur(); return true;`);
  }
  // check round 4, R4-2: a long note, the list dragged by hand, then settled; the keys go (the room glides away, the list's own scroll moving); a tap on the note 170 ms later is the app's
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); document.querySelector("#rows .add-note").click(); await __wait(500); return true;`);
    await tap(await at("#psBody .ps-text"));
    await ev(`__keys(true); await __wait(200); const ta = document.querySelector("#psBody .ps-text"); ta.value = Array.from({ length: 16 }, (_, k) => "Line " + (k + 1) + " of the note").join("\\n"); const n = ta.value.length; ta.setSelectionRange(n, n); ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(100); return true;`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 300, y: 300, id: 1 }] }); for (const y of [312, 326, 340]) { await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 300, y, id: 1 }] }); } await sleep(60); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400);
    await ev(`document.activeElement.blur(); __keys(false); return true;`); await sleep(170);
    const pt = await ev(`const ta = document.querySelector("#psBody .ps-text"), r = ta.getBoundingClientRect(), b = $("psBody").getBoundingClientRect(); return { x: r.left + 40, y: Math.max(r.top, b.top + 150) + 10, gliding: !!$("psBody").style.paddingBottom };`);
    out.afterGlide = { gliding: pt.gliding, tap: await tap(pt) };
    await ev(`if (document.activeElement) document.activeElement.blur(); await __wait(900); const ta = document.querySelector("#psBody .ps-text"); ta.value = ""; ta.dispatchEvent(new Event("input", { bubbles: true })); fns.closePosts(); await __wait(400); return true;`);
  }
  // check round 2: a 5-line instructions text, line 5 tapped (since v389 with 380 above the keys, a smaller phone's: the sheet lost its Cancel at the foot, and at the iPhone 17's 416 the whole box now fits, never capped; since 28 Dec 2026 with 330: the card stands 24 higher on a phone, as Apple's, and at 380 the whole box fits again), then the sheet measured again by a second resize (G4); letters typed in the note re-read no top strip (G5); Only you to With while typing (G6)
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3, note: Array.from({ length: 5 }, (_, k) => "Step " + (k + 1) + " of the cue").join("\\n") }] }); await __wait(300); fns.editNote("t1", "a"); await __wait(500); const f = $("noteField"); f.blur(); f.scrollTop = 0; return true;`);
    const p5 = await ev(`const f = $("noteField"), r = f.getBoundingClientRect(), cs = getComputedStyle(f), lh = parseFloat(cs.lineHeight); return { x: r.left + 40, y: r.top + parseFloat(cs.paddingTop) + lh * 4.5 };`);
    const r = { tap: await tap(p5) };
    await ev(`__keys(330); return true;`); await sleep(600);
    const look = `const f = $("noteField"), cs = getComputedStyle(f), lh = parseFloat(cs.lineHeight), cb = (fns.caretBottom || (() => NaN))(f); return { line: f.value.slice(0, f.selectionStart).split("\\n").length, cb: Math.round(cb), top: Math.round(cb - lh), h: f.clientHeight, pt: parseFloat(cs.paddingTop), pb: parseFloat(cs.paddingBottom), capped: f.scrollHeight > f.clientHeight };`;
    r.first = await ev(look); await ev(`__keys(330); await __wait(200); __keys(330); await __wait(200); return true;`); r.again = await ev(look);
    await ev(`document.activeElement.blur(); __keys(false); await __wait(300); document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(450); return true;`);
    out.relift = r;
  }
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); document.querySelector("#rows .add-note").click(); await __wait(500); return true;`);
    await tap(await at("#psBody .ps-text"));
    out.strip = await ev(`__keys(true); await __wait(300); let n = 0; const mo = new MutationObserver((l) => { n += l.length; }); mo.observe($("edgeNudge"), { attributes: true }); const ta = document.querySelector("#psBody .ps-text");
      for (let k = 0; k < 10; k++) { ta.value += "a"; const m = ta.value.length; ta.setSelectionRange(m, m); ta.dispatchEvent(new Event("input", { bubbles: true })); await __wait(30); } await __wait(700); mo.disconnect(); return { toggles: n };`);
    await ev(`document.activeElement.value = ""; document.activeElement.dispatchEvent(new Event("input", { bubbles: true })); document.activeElement.blur(); __keys(false); await __wait(900); fns.closePosts(); await __wait(400); return true;`);
  }
  {
    await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3, posts: [{ id: "herpost0001", at: new Date(Date.now() - 3600e3).toISOString(), by: "client", text: "Felt it in my knee" }], answers: [{ id: "ans0000001", text: "Go lighter.", at: new Date(Date.now() - 1800e3).toISOString() }] }] }); await __wait(400); document.querySelector("#rows .add-note").click(); await __wait(500);
      $("psOwn").click(); await __wait(400); return { own: !fns.postSheetNow().chat };`);
    await tap(await at("#psBody .ps-text"));
    const r = await ev(`__keys(true); await __wait(300); const ta = document.querySelector("#psBody .ps-text"); ta.value = "Only for me"; ta.dispatchEvent(new Event("input", { bubbles: true })); const room = $("psBody").style.paddingBottom;
      $("psWith").click(); const at0 = $("psBody").style.paddingBottom; await __wait(120); const b = $("psBody"), newest = () => { const ms = b.querySelectorAll(".ps-chat > *"); const l = ms[ms.length - 1]; return l ? Math.round(l.getBoundingClientRect().bottom) : null; };
      const up = { chat: !!fns.postSheetNow().chat, newest: newest(), pinned: b.scrollHeight - b.scrollTop - b.clientHeight < 2 }; __keys(false); await __wait(900);
      return { room, at0, up, down: { newest: newest(), pinned: b.scrollHeight - b.scrollTop - b.clientHeight < 2 } };`);
    out.switchWith = r;
    await ev(`if (document.activeElement) document.activeElement.blur(); fns.closePosts(); await __wait(400); return true;`);
  }
  // a box on a page (not over it): left to the browser, as before (an iPhone scrolls a page's own box into sight, as its own lists do)
  await ev(`__seed({ view: "training", rows: [{ id: "a", label: "1", name: "Banded Glute Walk", sets: 3 }] }); await __wait(400); return true;`);
  out.pageBox = await tap(await at("#tTitle"));
  out.errors = await p.evalJs("window.__errs");
  return out;
}, { width: 402, height: 874, scale: 2 });
