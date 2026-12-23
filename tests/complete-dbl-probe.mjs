// v382: a double press on Complete set, on the real page in headless Chrome (chrome-page.js), run by complete-dbl.test.js in a process of its own.
// Args: the scene, "last" (four exercises done, the fifth on its last set: Complete last set), "mid" (three exercises of three sets, none done:
// the first one's Complete set) or "back" (its set 1 done and looked back at: Back to set 2 beside Mark not done); the press, "dbl-touch" (two
// taps, a phone) or "dbl-mouse" (a double click, a Mac window); whose app, "her" (the client's) or "coach" (his, the Coach view); and a key pressed
// after the double press, "enter" or "space" (check round 1: where the eaten press left the keyboard's place), or none.
// "last" looks for where the folded card brings Finish workout up under the finger: a dry run shows where it comes up, the button is put there
// (or at other places down the screen in turn) and pressed, and pressed again the moment Finish workout is under the point (120 to 260 ms after
// the first press, a double tap's pace); a place where it never comes is left (the glide stopped, the workout seeded again). "mid" and "back" put
// the button 60% down the screen, where the glide leaves it under the point, and press twice 150 ms apart. Then the key, if any, and one more
// press a moment later (past the 350 ms the app eats a second press for): on Finish workout ("last"), on the button ("mid", "back"). Prints the
// sets logged, the flips of the switch the button is a label for (the iPhone's tick), what has the keyboard's place, and each click: where it
// landed and whether it reached the page (an eaten one stops at the document). Also (scenes with their own seed): "banner" (check round 2:
// a message banner in his app tapped on a phone, then Escape), "banner2" (check round 4: the banner tapped, its close cross tapped 150 ms
// after, then Enter) and "early" (check round 3: a touch begun before the window opens, a mouse press on Complete set opening it, the touch
// lifting after, then Enter). Made-up people only.
import { runScene } from "./chrome-page.js";
const SCENE = process.argv[2] || "last", MODE = process.argv[3] || "dbl-touch", WHO = process.argv[4] || "her", KEY = process.argv[5] || "", MOUSE = MODE === "dbl-mouse";
const OPTS = MOUSE ? { width: 1280, height: 800, scale: 1, mobile: false, touch: false } : { width: 402, height: 874, scale: 2 };
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  if (SCENE === "banner") {   // check round 2 (R2-2): a message banner in his app (a client's two notes on an exercise), a real tap on it (a phone), then Escape
    await p.evalJs(`(async () => { __seed({ client: false, view: "client" }); const i = __i, t1 = i.maps.trainings.get("t1");
      t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
      i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100);
      t1.rows[0].posts.push({ id: "p1", at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one? It felt heavy on the last set." });
      i.fns.bnNews(); await __wait(900); return true; })()`);
    const bb = await p.evalJs(`__box(document.getElementById("msgBanner"))`); if (!bb) return { error: "no banner" };
    const x = Math.round(bb.x + bb.w / 2), y = Math.round(bb.y + bb.h / 2);
    const st = `(() => { const a = document.activeElement, bn = document.getElementById("msgBanner"); return { open: !bn.hidden && bn.classList.contains("open"), hidden: bn.hidden, active: !a || a === document.body ? "body" : a.id || a.tagName.toLowerCase() }; })()`;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(60); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(600);
    const after = await p.evalJs(st);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await sleep(800);
    return { scene: SCENE, at: { x, y }, after, keyed: await p.evalJs(st) };
  }
  if (SCENE === "banner2") {   // check round 4 (R4-1): the same banner tapped, then its close cross tapped about 150 ms after the first lift (inside the window the banner's tap opened), then Enter; tried again (up to 3 times) when a busy machine put the cross's press 330 ms or more after the lift
    const st = `(() => { const a = document.activeElement, bn = document.getElementById("msgBanner"); return { open: !bn.hidden && bn.classList.contains("open"), hidden: bn.hidden, active: !a || a === document.body ? "body" : a.id || a.tagName.toLowerCase() }; })()`;
    const tapAt = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
    const late = [];
    for (let k = 0; k < 3; k++) {
      await p.evalJs(`(async () => { __seed({ client: false, view: "client" }); const i = __i, t1 = i.maps.trainings.get("t1");
        t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
        i.fns.forceSwipe(true); i.set({ syncedOnce: true }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100);
        t1.rows[0].posts.push({ id: "p1", at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one? It felt heavy on the last set." });
        i.fns.bnNews(); await __wait(900);
        window.__bt = []; if (!window.__btOn) { window.__btOn = true; for (const k of ["pointerup", "mousedown"]) window.addEventListener(k, (e) => window.__bt.push([k, performance.now()]), true); }
        return true; })()`);
      const bb = await p.evalJs(`__box(document.getElementById("msgBanner"))`); if (!bb) return { error: "no banner" };
      await tapAt(Math.round(bb.x + bb.w / 2), Math.round(bb.y + bb.h / 2)); const t0 = Date.now();
      await sleep(100); const xb = await p.evalJs(`__box(document.getElementById("mbClose"))`); if (!xb) return { error: "no close cross" };
      await sleep(Math.max(0, 150 - (Date.now() - t0))); await tapAt(Math.round(xb.x + xb.w / 2), Math.round(xb.y + xb.h / 2));
      await sleep(600);
      const bt = await p.evalJs("window.__bt"), up1 = (bt.find((x) => x[0] === "pointerup") || [])[1], md2 = (bt.filter((x) => x[0] === "mousedown")[1] || [])[1];
      const gap = up1 != null && md2 != null ? Math.round(md2 - up1) : null;   // the cross's mousedown, after the banner tap's lift (the window opened there)
      if (gap == null || gap >= 330) { late.push(gap); await p.evalJs(`(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return true; })()`); await sleep(500); continue; }
      const after = await p.evalJs(st);
      await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
      await sleep(800);
      return { scene: SCENE, gap, late, after, keyed: await p.evalJs(st) };
    }
    return { error: "the cross's press came 330 ms or more after the banner's tap, three times: " + JSON.stringify(late) };
  }
  if (SCENE === "early") {   // check round 3 (R3-1): a touch begun before the window opens (held), a mouse press on Complete set opens it (its timer), then the touch lifts on the button drawn again; then Enter
    const fresh3e = (id, label, name) => ({ id, label, name, sets: 3, setsDone: 0, done: false, repsDone: [], weights: [] });
    await p.evalJs(`(() => { __seed({ client: false, view: "training", t: { inPerson: true }, rows: ${JSON.stringify([fresh3e("z", "1", "Seated cable row"), fresh3e("y", "2", "Goblet squat")])} }); return true; })()`); await sleep(400);
    const L1 = `document.querySelector('#rows .block[data-key="1"] .complete')`;
    await p.evalJs(`(() => { const r = ${L1}.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - ${Math.round(OPTS.height * 0.6)}); return true; })()`); await sleep(300);
    const bb = await p.evalJs(`__box(${L1})`); if (!bb) return { error: "no Complete set" };
    const y = Math.round(bb.y + bb.h / 2), xT = Math.round(bb.x + bb.w * 0.3), xM = Math.round(bb.x + bb.w * 0.7);
    const st = `(() => { const a = document.activeElement; return { sets: window.__i.maps.trainings.get("t1").rows.find((r) => r.id === "z").setsDone, active: !a || a === document.body ? "body" : a.closest(".complete") ? "complete" : a.id || a.tagName.toLowerCase() }; })()`;
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: xT, y, id: 1 }] }); await sleep(30);
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: xM, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: xM, y, button: "left", clickCount: 1 }); await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: xM, y, button: "left", clickCount: 1 });
    await sleep(80);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await sleep(600);
    const after = await p.evalJs(st);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    await sleep(600);
    return { scene: SCENE, after, keyed: await p.evalJs(st) };
  }
  const back = SCENE === "back", last = SCENE === "last";
  const fresh3 = (id, label, name, reps) => ({ id, label, name, sets: 3, ...(reps ? { reps } : {}), setsDone: 0, done: false, repsDone: [], weights: [] });
  const rows = last
    ? [1, 2, 3, 4].map((n) => ({ id: "r" + n, label: String(n), name: "Squat " + n, sets: 3, setsDone: 3, done: true, repsDone: ["8", "8", "8"], weights: ["50", "50", "50"] }))
      .concat([{ id: "z", label: "5", name: "Row", sets: 3, setsDone: 2, done: false, repsDone: ["8", "8", ""], weights: ["40", "40", ""] }])
    : [{ ...fresh3("z", "1", "Seated cable row"), ...(back ? { setsDone: 1, repsDone: ["8", "", ""], weights: ["40", "", ""] } : {}) }, fresh3("y", "2", "Goblet squat"), fresh3("x", "3", "Plank", "30 sec")];
  const seed = `(() => { __seed({ client: ${WHO === "her"}, view: "training", t: { inPerson: true }, rows: ${JSON.stringify(rows)} }); return true; })()`;
  const LABEL = last ? `[...document.querySelectorAll("#rows .complete")].find((e) => e.getClientRects().length && !e.hidden)` : `document.querySelector('#rows .block[data-key="1"] .complete')`;
  await p.evalJs(seed); await sleep(400);
  await p.evalJs(`(() => { const tag = (e) => { const t = e.target; if (!t || !t.closest) return "?"; return t.id === "hapticSwitch" ? "switch" : t.closest("#finishBtn") ? "finish" : t.closest(".complete") ? "complete" : t.id || t.tagName.toLowerCase(); };
    window.__log = []; window.__ticks = 0;
    window.addEventListener("click", (e) => { const x = { at: tag(e), detail: e.detail, trusted: e.isTrusted, passed: false }; e.__entry = x; window.__log.push(x); }, true);
    window.addEventListener("click", (e) => { if (e.__entry) e.__entry.passed = true; }, false);
    document.getElementById("hapticSwitch").addEventListener("change", () => { window.__ticks++; }); return true; })()`);
  const fresh = `(() => { window.__log = []; window.__ticks = 0; return true; })()`;
  const state = `(() => { const t = window.__i.maps.trainings.get("t1"), z = (t.rows || []).find((r) => r.id === "z") || {}, el = ${LABEL}, a = document.activeElement;
    const active = !a || a === document.body ? "body" : a.id === "hapticSwitch" ? "switch" : a.closest("#finishBtn") ? "finish" : a.closest(".complete") ? "complete" : a.id || a.tagName.toLowerCase();
    return { finished: !!t.completedAt, cele: !document.getElementById("vCelebrate").hidden, view: window.__i.get().view.name, sets: z.setsDone, done: !!z.done, ticks: window.__ticks, active,
      button: el && el.getClientRects().length ? el.textContent.trim() : null, presses: window.__log.filter((x) => x.at !== "switch").map((x) => ({ at: x.at, detail: x.detail, passed: x.passed })), flips: window.__log.filter((x) => x.at === "switch").length, scrollY: Math.round(window.scrollY) }; })()`;
  const tap = async (x, y) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); };
  const click = async (x, y, n) => { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: n }); await sleep(30); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: n }); };
  const press = (x, y, n) => (MOUSE ? click(x, y, n) : tap(x, y));
  const keyed = async () => {   // one Enter or Space, as a keyboard sends it (a Mac's Space scrolls the page)
    if (!KEY) return null;
    const k = KEY === "space" ? { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " } : { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" };
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...k }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k.key, code: k.code, windowsVirtualKeyCode: k.windowsVirtualKeyCode });
    await sleep(600); return p.evalJs(state);
  };
  const centre = (b) => ({ x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) });
  const putAt = async (want) => { await p.evalJs(`(() => { const r = ${LABEL}.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - ${want}); return true; })()`); await sleep(300); };
  const under = (x, y) => p.evalJs(`(() => { const el = document.elementFromPoint(${x}, ${y}), f = document.getElementById("finishBtn"); if (!el || !el.closest("#finishBtn") || f.textContent.trim() !== "Finish workout") return false; const r = f.getBoundingClientRect(); return ${y} > r.top + 4 && ${y} < r.bottom - 4; })()`);
  if (last) {
    await putAt(Math.round(OPTS.height * 0.8));   // a dry run (a script's click: the same set, the same fold): where Finish workout comes up
    const natural = centre(await p.evalJs(`__box(${LABEL})`)).y;
    await p.evalJs(`(() => { ${LABEL}.click(); return true; })()`); await sleep(150);
    const f150 = centre(await p.evalJs(`__box(document.getElementById("finishBtn"))`)).y; await sleep(1100);
    const fEnd = centre(await p.evalJs(`__box(document.getElementById("finishBtn"))`)).y;
    const stopGlide = async () => { await p.evalJs(`(() => { window.dispatchEvent(new Event("wheel")); return true; })()`); await sleep(1500); };   // the glide (and its watch after landing) stops at a wheel
    await stopGlide();
    const wants = [];
    for (const w of [fEnd, f150, natural, ...[0.78, 0.55, 0.6, 0.5, 0.66, 0.45, 0.72, 0.4].map((f) => Math.round(OPTS.height * f))]) if (!wants.some((v) => Math.abs(v - w) < 6)) wants.push(w);
    const tried = [];
    for (const want of wants) {
      await p.evalJs(seed); await sleep(400); await putAt(want);
      const b = await p.evalJs(`__box(${LABEL})`), label = await p.evalJs(`${LABEL}.textContent.trim()`);
      if (!b) return { error: "no Complete last set" };
      const { x, y } = centre(b);
      if (Math.abs(y - want) > 3 && want !== natural) { tried.push([want, "out of reach", y]); continue; }
      await p.evalJs(fresh);
      const t0 = Date.now(); await press(x, y, 1);
      let ok = false;
      while (Date.now() - t0 < 260) {   // Finish workout under the point, 4 in from its edges; the second press no sooner than 120 ms after the first
        ok = await under(x, y);
        if (ok && Date.now() - t0 < 120) { await sleep(120 - (Date.now() - t0)); ok = await under(x, y); }
        if (ok) break; await sleep(6);
      }
      if (!ok) { tried.push([want, "not under", y]); await stopGlide(); continue; }
      const gap = Date.now() - t0; await press(x, y, 2);
      await sleep(700);
      const after = await p.evalJs(state), key = await keyed();
      const fb = await p.evalJs(`__box(document.getElementById("finishBtn"))`);
      if (fb) { const c = centre(fb); await press(c.x, c.y, 1); }   // a press of its own on Finish workout, past the 350 ms
      await sleep(700);
      return { scene: SCENE, mode: MODE, who: WHO, key: KEY, label, at: { x, y }, gap, dry: { natural, f150, fEnd }, tried, after, keyed: key, later: await p.evalJs(state) };
    }
    return { error: "Finish workout never came under the point", dry: { natural, f150, fEnd }, tried };
  }
  if (back) { await p.evalJs(`(() => { document.querySelector('#rows .block[data-key="1"] .tracker .tr-chips button.done').click(); return true; })()`); await sleep(400); }
  await putAt(Math.round(OPTS.height * 0.6));   // where the glide leaves the button under the point (check round 1)
  const b = await p.evalJs(`__box(${LABEL})`), label = await p.evalJs(`${LABEL}.textContent.trim()`);
  if (!b) return { error: "no Complete set" };
  const { x, y } = centre(b);
  await p.evalJs(fresh);
  await press(x, y, 1); await sleep(150);
  const b2 = await p.evalJs(`__box(${LABEL})`), c2 = b2 ? centre(b2) : { x, y };   /* v393 (check round 2, R2-3): the second press on the button where it is by then, as a finger follows it: the card got shorter and the glide after Complete set is longer (49 points, 33 before), so the first press's point left the button before the second (the test missed half the time) */
  await press(c2.x, c2.y, 2);
  await sleep(800);
  const after = await p.evalJs(state), key = await keyed();
  const nb = await p.evalJs(`__box(${LABEL})`);
  if (nb) { const c = centre(nb); await press(c.x, c.y, 1); }   // the button once more, past the 350 ms: the next set
  await sleep(800);
  return { scene: SCENE, mode: MODE, who: WHO, key: KEY, label, at: { x, y }, after, keyed: key, later: await p.evalJs(state) };
}, OPTS);
