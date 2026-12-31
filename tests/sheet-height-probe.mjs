// How every slide-up card stands (his ask of 28 Dec 2026: "I need mine to go as high as apples ... build it exactly as Apple on every single card ..
// make sure not to leave out any"), run by sheet-height.test.js in parts side by side, each a process of its own: the real page in headless Chrome,
// the cards of card-list.js with their made-up people, each opened once and measured in every window and both looks: its box, its corner, the
// line along its top, its colour, the dim behind it, the strip under the clock and the browser's own bar, and its main button from the card's foot. Then,
// on a phone, the bar of a card that scrolls, the strip as a card leaves, the workouts' names on a card's days, the tray's number beside a card's corner, the grey
// of a pressed row, its bar under a finger, a card over a card, and each card scrolled to its end, closed and opened again.
// argv[2] (JSON): { part: [k, n] (every n-th card from the k-th), only: [names], what: "moves" | "press" | "bar" | "over" | "tops" (one of the other parts in place of the measuring) }
import { runScene } from "./chrome-page.js"; import { CARDS, textSize } from "./card-list.js";
const A = JSON.parse(process.argv[2] || "{}"), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify;
// the windows: phones held upright (his iPhone 17 Pro's app first), one with room kept for a clock over the page, then the wider ones, where nothing changed
const PHONES = [[402, 812], [440, 894], [390, 763], [375, 647], [360, 740], [320, 568]], WIDE = [[1280, 800], [820, 1180], [812, 375]];
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const size = (w, h, mobile = true) => p.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  const look = (dark) => p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
  const inset = (top, bottom) => p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top, topMax: top, bottom, bottomMax: bottom } });
  await p.evalJs(`(() => { window.__errs = []; window.addEventListener("error", (e) => window.__errs.push(String(e.message).slice(0, 160)));
    const drawn = (el) => !!el && !el.hidden && el.getClientRects().length > 0; window.__bg = (id) => document.getElementById(id) || document.querySelector("." + id); window.__card = (id) => __bg(id).querySelector(":scope > .sheet, :scope > .hq-sheet"); window.__sc = (id) => { const s = __card(id), b = s.querySelector(".x-body"); return b && b.getClientRects().length ? b : s; }; window.__keys = () => {};   // (__sc: what scrolls under a card's bar, its list's own layer or the card)
    window.__up = async (id) => { let el = __bg(id); for (let k = 0; k < 150 && !drawn(el); k++) { await __wait(16); el = __bg(id); } if (!drawn(el)) return false; await __wait(20); const s = __card(id); for (let k = 0; k < 90 && s.getAnimations().some((a) => a.playState !== "finished"); k++) await __wait(16); await __wait(400); return drawn(el); };   // (its slide begins in a turn of its own, once it is shown)
    window.__shut = async () => { for (let k = 0; k < 8; k++) { const up = [...document.querySelectorAll(".sheet-bg, .hq-ask")].filter(drawn); if (!up.length) return true; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(400); } return false; };
    window.__bar = () => { const m = [...document.querySelectorAll('meta[name="theme-color"]')].find((x) => !x.getAttribute("media") || matchMedia(x.getAttribute("media")).matches); return m ? m.content : null; };   // theme-color, as the browser takes it now
    window.__stand = (id, main) => { const s = __card(id), c = getComputedStyle(s), b = s.getBoundingClientRect(), r = (v) => +v.toFixed(1); return { top: r(b.top), h: r(b.height), foot: r(innerHeight - b.bottom), w: r(b.width), corner: c.borderTopLeftRadius, line: c.borderTopWidth, bg: c.backgroundColor, shadow: c.boxShadow === "none" ? "none" : "soft", dim: getComputedStyle(s.parentElement).backgroundColor, strip: getComputedStyle(document.getElementById("topEdge")).backgroundColor, bar: __bar(), mark: document.body.classList.contains("card-up"), btn: ((e) => e && [r(e.getBoundingClientRect().top - b.top), r(b.bottom - e.getBoundingClientRect().bottom)])((main || []).flatMap((q) => [...document.querySelectorAll(q)]).find((e) => e.getClientRects().length)) || null, x: ((e) => e && [getComputedStyle(e).backgroundColor, [...getComputedStyle(e).boxShadow].reduce((h, q) => (h * 31 + q.charCodeAt(0)) | 0, 7)])([...s.querySelectorAll(".pv-x, .hq-x")].find((e) => e.getClientRects().length)) || null }; };   // (x: the cross, its colour and its edge, the edge as a number: an answer over 64 KB is cut in the pipe; btn: its first main button from the card's top and from its foot)
    return true; })()`);
  const LIST = A.only ? CARDS.filter((c) => A.only.includes(c.name)) : CARDS, ONLY = A.part ? LIST.filter((c, k) => k % A.part[1] === A.part[0]) : LIST, out = { cards: {} };
  const open = async (c) => { await ev(`await __shut(); fns.leaveSettings(); return 1;`); return ev(`${c.open} return __up(${J(c.id)});`); };
  const stand = (c) => ev(`await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return __stand(${J(c.id)}, ${J(c.main)});`);
  if (!A.what) for (const c of ONLY) {
    const r = out.cards[c.name] = { kind: c.kind || "card", id: c.id, mid: !!c.mid }; await size(402, 812); await inset(0, 0); await look(true);
    try {
      r.opened = await open(c); if (!r.opened) continue; r.dark = {}; r.light = {};
      for (const [w, h] of PHONES) { await size(w, h); r.dark[w] = await stand(c); }
      await size(402, 812); await look(false); r.light[402] = await stand(c); await inset(47, 34); r.under = await stand(c); await inset(0, 0);   // room kept for the clock over the page (a browser that draws the page under it)
      for (const [w, h] of WIDE) { await size(w, h, w !== 1280); r.light[w] = await stand(c); } await look(true); await size(1280, 800, false); r.dark[1280] = await stand(c);
      await size(402, 812); await ev(`return __shut();`); r.after = await ev(`await __wait(60); return { mark: document.body.classList.contains("card-up"), strip: getComputedStyle($("topEdge")).backgroundColor };`);
      await look(false); r.after.bar = await ev(`await __wait(30); return __bar();`);
    } catch (e) { r.error = String((e && e.message) || e).slice(0, 300); }
  }
  const touch = (type, pts) => p.send("Input.dispatchTouchEvent", { type, touchPoints: pts }), by = (n) => CARDS.find((c) => c.name === n);
  if (A.what === "moves") {
    out.markup = await ev(`return [...document.querySelectorAll(".sheet-bg")].map((bg) => ({ id: bg.id, cross: !!bg.querySelector(".pv-x"), sheet: bg.querySelector(":scope > .sheet").className }));`);   // every card of the page: has it a cross at its top, and its classes
    // the bar of a card that scrolls: nothing at rest, half its blur's strength at 5 points, whole by 10, the cross and the title where they were
    for (const [n, w, h, root] of [["copy-who", 402, 812, 0], ["starts", 320, 568, 24]]) {
      const c = by(n); await size(w, h); await look(true); await ev(`${textSize(root)} return 1;`); await open(c);
      out[n] = await ev(`const s = __card(${J(c.id)}), sc = __sc(${J(c.id)}), hd = s.querySelector(".x-head"), o = {}; for (const y of [0, 5, 10, 60]) { sc.scrollTop = y; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const v = getComputedStyle(hd, "::before"), x = document.querySelector(${J(c.x)}).getBoundingClientRect(), b = s.getBoundingClientRect(); o[y] = { at: Math.round(sc.scrollTop), veil: +Number(v.opacity).toFixed(2), tall: v.height, blur: v.backdropFilter, x: [+(x.left - b.left).toFixed(1), +(x.top - b.top).toFixed(1)] }; } return o;`);
      await ev(`await __shut(); ${textSize(0)} return 1;`);
    }
    // the workouts on the days of a card, one of each state: its box's colour, its words' and the card's own under it, dark and light
    await size(402, 812);
    for (const dark of [true, false]) {
      await look(dark); out[dark ? "daysDark" : "daysLight"] = await ev(`await __shut(); __seed({ client: false, view: "client" }); const t0 = fns.today(), D = (n) => { const d = new Date(t0 + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
        const mk = (id, n, x, done = 0) => maps.trainings.set(id, { id, clientId: "c1", title: "Lower " + id, date: D(n), createdAt: D(n) + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Back Squat", sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: done, done: false, note: "", alts: [] }], ...x });
        mk("todo", 0, {}); mk("done", -3, { completedAt: D(-3) + "T18:00:00.000Z" }); mk("skip", -4, { skippedAt: D(-4) + "T18:00:00.000Z" }); mk("miss", -5, {}); mk("part", -1, {}, 1); maps.trainings.get("part").rows[0].loggedAt = new Date(Date.now() - 86400000).toISOString(); fns.render(); await __wait(60);
        fns.openDatePicker({ clientId: "c1", title: "Move To", ok: () => true, onPick: () => {} }); await __up("datePick"); const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true }), rgb = (v) => { g.clearRect(0, 0, 1, 1); g.fillStyle = v; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const o = { card: rgb(getComputedStyle(__card("datePick")).backgroundColor) }; for (const k of ["plan", "done", "skip", "miss", "part"]) { const e = document.querySelector("#dpGrid .day-ev." + k); o[k] = e ? { box: rgb(getComputedStyle(e).backgroundColor), ink: rgb(getComputedStyle(e).color) } : null; } await __shut(); return o;`);
    }
    // the strip under the clock as a pull lets the card go, in light: the page's own colour again from the lift, not once the card has gone
    await size(402, 812); await look(false);
    for (const n of ["move", "preview", "health"]) {                   // (health: a card made on the spot, its layer taken out of the page as it closes)
      const c = by(n); await open(c); const g = await ev(`const s = __card(${J(c.id)}).getBoundingClientRect(); return { x: s.left + s.width / 2, y: s.top + 38 };`), strip = `getComputedStyle($("topEdge")).backgroundColor`;
      await ev(`window.__seen = []; const bg = __bg(${J(c.id)}); let was = ""; (function look() { const gone = bg.hidden || !bg.isConnected, off = !gone && bg.classList.contains("card-off"), n = [document.body.classList.contains("card-up"), off, gone].join(); if (n !== was) { was = n; __seen.push({ up: document.body.classList.contains("card-up"), off, gone, strip: ${strip} }); } if (!gone || __seen.length < 2) requestAnimationFrame(look); })(); return 1;`);
      await touch("touchStart", [{ x: g.x, y: g.y, id: 1 }]); for (let k = 1; k <= 10; k++) { await touch("touchMove", [{ x: g.x, y: g.y + k * 56, id: 1 }]); await sleep(16); } const mid = await ev(`return { up: document.body.classList.contains("card-up"), top: Math.round(__card(${J(c.id)}).getBoundingClientRect().top) };`); await touch("touchEnd", []);
      out[n] = { mid, seen: await ev(`for (let k = 0; k < 120 && __bg(${J(c.id)}) && !__bg(${J(c.id)}).hidden; k++) await __wait(16); await __wait(80); return __seen;`), again: (await open(c)) && (await stand(c)).mark }; await ev(`return __shut();`);
    }
  }
  if (A.what === "press") {
    // two quick presses on the dim beside the preview on a computer, over a workout of the page behind, against one (its cross: every-card-probe.mjs; under its Edit nothing lies on either page, at any width)
    { const state = `const a = i.get(); return [a.view.name + "/" + (a.view.id || ""), a.tab, [...document.querySelectorAll(".sheet-bg, .hq-ask, .pa-ask")].filter((e) => !e.hidden && e.getClientRects().length).map((e) => e.id).join(), $("whenBg").hidden ? "" : "menu"].join(" ");`, page = `__seed({ client: false, view: "client" }); i.set({ tab: "workouts" }); fns.render(); await __wait(60);`;
      out.pairs = {}; await look(true);
      for (const [n, w, h, touchy, go, where] of [["dim", 1280, 800, false, page + `fns.openPreview("t1");`, `const c = __card("pvSheet").getBoundingClientRect(), rows = [...document.querySelectorAll("#vClient button, #vClient a, #vClient [data-id]")].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.left < c.left - 12 && r.top > 80 && r.bottom < innerHeight); const r = rows[0]; return r ? { x: Math.min(c.left - 8, r.left + 10), y: r.top + r.height / 2 } : null;`]]) {
        await size(w, h, touchy); const got = out.pairs[n] = {};
        for (const k of [1, 2]) for (let go2 = 0; go2 < 6; go2++) {
          await ev(`await __shut(); fns.leaveSettings(); ${go} return __up("pvSheet");`); const m = await ev(`if (!window.__pc) window.addEventListener("click", (e) => window.__pc.push(performance.now()), true); window.__pc = []; ${where}`); if (!m) { got.none = true; break; }
          const sent = []; for (let j = 0; j < k; j++) { if (j) await sleep(70); if (touchy) sent.push(touch("touchStart", [{ ...m, id: 1 }]), touch("touchEnd", [])); else for (const type of ["mousePressed", "mouseReleased"]) sent.push(p.send("Input.dispatchMouseEvent", { type, ...m, button: "left", clickCount: j + 1 })); } await Promise.all(sent);
          await sleep(600); const t = await ev(`return window.__pc;`); if (k === 2 && !(t.length === 2 && t[1] - t[0] < 300)) continue;   // (too slow to be a double press: again)
          got[k] = await ev(state); break;
        }
      }
      await ev(`return __shut();`); await size(402, 812); }
    // the tray's red number, news waiting, on the Clients page with the Inbox or New Client up: shown before, out of sight while the card is up (from 0.24 s into its way up, when it covers the tray), back from the lift of a pull and after; on a computer there all along
    out.badge = {}; for (const [w, h, touchy] of [[402, 812, true], [1280, 800, false]]) {
      await size(w, h, touchy); await look(true); const at = `getComputedStyle($("barInboxN")).opacity`, o = out.badge[w] = {};
      for (const [n, go] of [["inbox", `fns.openInbox();`], ["new-client", `fns.ncOpen();`]]) {
        const id = by(n).id; await ev(`await __shut(); __seed({ view: "clients" }); const t = maps.trainings.get("t1"); t.rows[0].posts = [{ id: "p1", at: new Date(Date.now() - 60e3).toISOString(), by: "client", text: "Easy today" }]; i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(200); return 1;`);
        o[n] = [await ev(`const e = $("barInboxN"); return [e.textContent, e.getClientRects().length > 0, ${at}];`), await ev(`${go} const ok = await __up(${J(id)}); return [ok, ${at}, getComputedStyle($("barInboxN")).transitionDelay];`)];
        if (touchy) { const g = await ev(`const s = __card(${J(id)}).getBoundingClientRect(); return { x: s.left + s.width / 2, y: s.top + 38 };`); await touch("touchStart", [{ x: g.x, y: g.y, id: 1 }]); for (let k = 1; k <= 10; k++) { await touch("touchMove", [{ x: g.x, y: g.y + k * 56, id: 1 }]); await sleep(16); } await ev(`window.__b = []; const bg = $(${J(id)}); (function f() { __b.push([bg.classList.contains("card-off"), bg.hidden, ${at}].join()); if (!bg.hidden && __b.length < 200) requestAnimationFrame(f); })(); return 1;`); await touch("touchEnd", []); o[n].push(await ev(`for (let k = 0; k < 120 && !$(${J(id)}).hidden; k++) await __wait(16); await __wait(60); return [...new Set(__b)];`)); }
        o[n].push(await ev(`await __shut(); await __wait(60); return ${at};`));
      }
    }
    await size(402, 812);
    // the grey a pressed row takes in a card's list (v399's --press, as it stands on that list), the page's own, and the list's ground: a phone and a computer, dark and light
    out.press = {}; for (const [w, h, touchy] of [[402, 812, true], [1280, 800, false]]) {
      await size(w, h, touchy);
      for (const n of ["copy-who", "alternatives", "report", "copy-days", "finish-early"]) {
        await open(by(n)); for (const dark of [true, false]) { await look(dark); (out.press[n] ||= {})[(dark ? "dark " : "light ") + w] = await ev(`await __wait(30); const all = [...__card(${J(by(n).id)}).querySelectorAll(".list")], l = all.find((e) => e.getClientRects().length) || all[0], v = (e) => __color(getComputedStyle(e).getPropertyValue("--press")); return l ? [v(l), v(document.documentElement), getComputedStyle(l).backgroundColor] : null;`); }
      }
    }
  }
  if (A.what === "bar") {
    // the bar's 70 points under a finger, the card's words scrolled under it: whatever of the card is found there that is not the bar's own; and at rest, whatever of
    // the card can be pressed that begins under it (more than its 2 points of a month's arrows). Then real fingers on it, over a long list: a tap above the cross, one
    // under the title, a pull begun above it
    out.bar = {};
    for (const [w, h, root] of [[320, 548, 24], [402, 812, 0]]) {
      await size(w, h); await look(true); await ev(`${textSize(root)} return 1;`);
      for (const c of CARDS) {
        if (c.mid || !(await ev(`const bg = $(${J(c.id)}); return !!bg && !!bg.querySelector(".x-head");`))) continue; await open(c);
        (out.bar[c.name] ||= {})[w] = await ev(`const s = __card(${J(c.id)}), sc = __sc(${J(c.id)}), hd = s.querySelector(".x-head"), at = sc.scrollTop, top = s.getBoundingClientRect().top, say = (e) => (e.id || e.className || e.tagName) + "", under = at ? null : [...s.querySelectorAll("button, input, textarea, [data-day]")].filter((e) => e.getClientRects().length && !hd.contains(e)).map((e) => [say(e), +(70 - (e.getBoundingClientRect().top - top)).toFixed(1)]).filter(([, n]) => n > 2.1);
          sc.scrollTop = at + 60; await __wait(60); const through = {}; for (let y = 1; y < 70; y += 4) for (let x = 4; x < innerWidth; x += 14) { const e = document.elementFromPoint(x, top + y); if (e && e !== s.parentElement && !hd.contains(e)) through[say(e)] = (through[say(e)] || 0) + 1; } return { moved: Math.round(sc.scrollTop - at), under, through };`);
      }
    }
    await ev(`await __shut(); ${textSize(0)} return 1;`); await size(402, 812); out.onBar = {}; const c = by("copy-who");
    for (const [n, x, y, by1] of [["above the cross", 38, 8, 0], ["under the title", 201, 66, 0], ["pulled from above the title", 201, 8, 560]]) {
      await open(c); await ev(`__sc(${J(c.id)}).scrollTop = 200; await __wait(120); return 1;`); await touch("touchStart", [{ x, y, id: 1 }]); await sleep(40);
      for (let k = 1; by1 && k <= 10; k++) { await touch("touchMove", [{ x, y: y + (by1 * k) / 10, id: 1 }]); await sleep(16); } await touch("touchEnd", []);
      out.onBar[n] = await ev(`await __wait(600); return [[...document.querySelectorAll(".sheet-bg")].filter((e) => !e.hidden && e.getClientRects().length).map((e) => e.id).join(), Math.round(__sc(${J(c.id)}).scrollTop)];`);
    }
    await ev(`return __shut();`);
  }
  if (A.what === "over") {
    // a card over a card, in light: the page's two corners beside the card under it, as they are drawn (a picture of the top of the page, two points of it at each side), and the strip above
    // them: with the first card, the second up, the second half pulled down and let back, the second gone, both gone; and the first card itself, drawn in and darker under a second one as high,
    // darker alone under a small sheet (Skip), giving both back as the second is pulled; under a question, the card in the middle of the screen (29 Dec 2026), as it was, the question's own dim
    // over it, and no pull. On a computer neither.
    // Under either of the two the first card is in sight (under): its own colour at the middle of its top, alone and under it, and the corners beside it, in light and in the dark
    out.over = {}; const px = async (pts, h = 12) => { const s = await p.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 402, height: h, scale: 1 } }); return ev(`const im = new Image(); im.src = "data:image/png;base64,${s.result.data}"; await im.decode(); const k = document.createElement("canvas"); k.width = im.width; k.height = im.height; const g = k.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); return ${J(pts)}.map(([x, y]) => "rgb(" + [...g.getImageData(x, y, 1, 1).data].slice(0, 3).join(", ") + ")");`); };
    const at = async () => [...new Set([...await px([[1, 1], [9, 4], [400, 1], [392, 4]]), await ev(`return getComputedStyle($("topEdge")).backgroundColor;`)])], mid = async () => (await px([[201, 6]]))[0];
    for (const [n, first, id, go] of [["the days over the preview", "preview", "datePick", `fns.openDatePicker({ clientId: "c1", moving: "t1", title: "Reschedule", selected: fns.today(), ok: () => true, onPick: () => {} });`], ["Skip over the preview", "preview", "skipSheet", `fns.openSkip("t1");`], ["a question over the preview", "preview", "askSheet", `fns.askFirst({ title: "Delete this workout?", text: "It goes for good." });`],
      ["the days over Time Away", "away", "datePick", `$("awFrom").click();`], ["the parents over New Client", "new-client", "pickSheet", `$("ncParentRow").click();`], ["a question over the note", "note", "askSheet", `fns.askFirst({ title: "Delete this note?", text: "" });`]]) {
      const c = by(first), mark = `[${J(c.id)}, ${J(id)}].filter((x) => $(x).classList.contains("on-card")).join()`, o = out.over[n] = {}; await size(402, 812); await look(false); o.opened = [await open(c)]; o.one = await at(); o.opened.push(await ev(`${go} return __up(${J(id)});`)); o.two = await at(); o.mark = await ev(`return ${mark};`);
      const shade = () => ev(`const c = getComputedStyle(__card(${J(c.id)})), r = __card(${J(c.id)}).getBoundingClientRect(); return [+(/([\\d.]+)/.exec(c.filter) || [0, 1])[1], c.scale === "none" ? 1 : +(+c.scale).toFixed(4), +r.left.toFixed(1), +r.top.toFixed(1), +__card(${J(id)}).getBoundingClientRect().top.toFixed(1), getComputedStyle($(${J(id)})).backgroundColor];`), rest = await shade();   // the first card under the second: its light and its width, where its edge stands, where the second one's top does, and the second one's own dim (none): at rest, half given back as a finger draws the second down, and as it was once let back
      const g = await ev(`const s = __card(${J(id)}).getBoundingClientRect(); return { x: s.left + s.width / 2, y: s.top + 30 };`); await touch("touchStart", [{ x: g.x, y: g.y, id: 1 }]); for (let k = 1; k <= 10; k++) { await touch("touchMove", [{ x: g.x, y: g.y + k * 10, id: 1 }]); await sleep(16); } await sleep(80);
      o.pulled = [await ev(`return Math.round(__card(${J(id)}).getBoundingClientRect().top - ${g.y - 30}) > 60;`), await at()]; const half = await shade(); for (let k = 9; k >= 0; k--) { await touch("touchMove", [{ x: g.x, y: g.y + k * 10, id: 1 }]); await sleep(16); } await sleep(80); await touch("touchEnd", []); await sleep(560); o.shade = [rest, half[0] > rest[0] && half[0] < 1 && (rest[1] === 1 ? half[1] === 1 : half[1] > rest[1] && half[1] < 1), await shade()];
      await size(1280, 800, false); await sleep(80); o.wide = await ev(`const c = getComputedStyle(__card(${J(c.id)})); return [getComputedStyle($(${J(id)}), "::before").content, c.filter, c.scale];`); await size(402, 812); await sleep(60);
      const esc = `document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(700);`; o.back = [await ev(`${esc} return [$(${J(id)}).hidden, $(${J(c.id)}).hidden, ${mark}].join();`), await at()]; o.none = [await ev(`return __shut();`), await at()];
      if (id !== "datePick" && id !== "pickSheet") { o.under = []; for (const dark of [false, true]) { await look(dark); await open(c); const one = await mid(); await ev(`${go} return __up(${J(id)});`); o.under.push([one, await mid(), ...await at()]); await ev(`return __shut();`); } }
    }
    // a browser that draws the page under its clock (room of 47 points kept there): the screen's own corners, the middle over the card and the page's corners beside the card, one colour with one card and with two
    await size(402, 812); await look(false); await inset(47, 34); const five = async () => [...new Set(await px([[1, 1], [400, 1], [9, 4], [201, 20], [1, 48], [400, 48], [9, 51], [392, 51]], 60))]; out.clock = [await open(by("preview")), await five()];
    out.clock.push(await ev(`fns.askFirst({ title: "Delete this workout?", text: "It goes for good." }); return __up("askSheet");`), await five(), await ev(`return $("pvBox").getBoundingClientRect().top;`)); await ev(`return __shut();`); await inset(0, 0);
  }
  if (A.what === "tops") {
    // each card scrolled to its end, closed (Escape), then opened again: where it stood the first time. A small phone at a very large Text Size, where the most of them scroll
    await size(320, 548); await look(true); await ev(`${textSize(24)} return 1;`); out.tops = {};
    const LONG = { name: "a long question", id: "askSheet", open: `__seed({ client: false, view: "client" }); await __wait(60); fns.askFirst({ title: "Jane is under 13", text: "A child under 13 doesn’t sign in to the app. To keep training Jane, choose a parent or guardian, who then agrees. Jane’s sign-in email and phone are removed, and so are Jane’s notes, videos, photo, health details and goals, and your private notes about Jane. The workouts Jane logged stay only if the parent or guardian agrees.", yes: "Choose Parent or Guardian", red: false });` };   // the longest the app asks
    for (const c of A.part && A.part[0] ? ONLY : [...ONLY, LONG]) {
      const where = `const s = __card(${J(c.id)}), all = [s, ...s.querySelectorAll("*")].filter((e) => e.tagName !== "TEXTAREA" && e.getClientRects().length && e.scrollHeight > e.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(e).overflowY));`;
      const at = () => ev(`${where} return Math.max(0, ...all.map((e) => Math.round(e.scrollTop)));`); await open(c); const first = await at(), end = await ev(`${where} for (const e of all) e.scrollTop = 1e6; await __wait(60); return Math.max(0, ...all.map((e) => Math.round(e.scrollTop)));`);
      await open(c); out.tops[c.name] = [first, end, await at()];
    }
    await ev(`await __shut(); ${textSize(0)} return 1;`); await size(402, 812);
  }
  out.errors = await p.evalJs("window.__errs"); return out;
}, { width: 402, height: 812, scale: 1, dark: true });
