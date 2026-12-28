// Run by look-v345.test.js in its own process. v345 (the owner's ask of 5 Dec 2026): Up next opened has a second up chevron at the title's right
// (#nextFold), in headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client with 21 workouts to come) on a 402-point
// phone: where it sits and what its tap box covers, a keyboard's Enter and a mouse's click on it (CDP's own key and mouse events), and the pointer
// over it.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const key = async (k, code, vk, text) => { await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); await sleep(250); };
  const mouse = async (type, x, y, extra = {}) => { await p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...extra }); };
  // the coach's page of the client: today's workout and 20 more to come, so Up next folds ("17 more")
  await p.evalJs(`window.__upnext = async () => { const i = __i; __seed({ view: "client" });
    for (let k = 1; k <= 20; k++) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k);
      i.maps.trainings.set("n" + k, { id: "n" + k, clientId: "c1", title: "Workout " + k, date: i.fns.localIso(d), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false }] }); }
    i.fns.render(); await __wait(200); window.scrollTo(0, 0); await __wait(50); return true; };
  window.__nf = () => { const head = document.getElementById("nextHead"), list = document.getElementById("nextList"), nf = document.getElementById("nextFold"), row = list.children[0], f = list.querySelector("li.more button.fold");
    return { head: __box(head), h2: __box(head && head.querySelector("h2")), fold: nf && !nf.hidden ? { box: __box(nf), svg: __box(nf.querySelector("svg")), label: nf.getAttribute("aria-label"), opacity: getComputedStyle(nf).opacity } : null,
      row: row ? { box: __box(row), chev: __box(row.querySelector(".chev")) } : null, foot: f ? { text: f.textContent.trim(), label: f.getAttribute("aria-label"), svg: __box(f.querySelector("svg")), focused: document.activeElement === f } : null, rows: list.querySelectorAll("li.swipe-row").length,
      active: document.activeElement ? (document.activeElement.id || document.activeElement.className || document.activeElement.tagName) : null }; };
  window.__open = async () => { document.querySelector("#nextList li.more button.fold").click(); await __wait(200); return true; };
  true`);
  // where it sits: folded, then opened (the foot's fold tapped)
  await own("place", async () => {
    await p.evalJs("__upnext()"); const folded = await p.evalJs("__nf()");
    await p.evalJs("__open()"); const opened = await p.evalJs("__nf()");
    const f = opened.fold && opened.fold.box, hit = f ? await p.evalJs(`(() => { const nf = document.getElementById("nextFold"), at = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (nf.contains(e) ? "fold" : e.closest("li.swipe-row") ? "row" : (e.id || e.className || e.tagName)) : null; };
      return { top: at(${f.x + f.w / 2}, ${f.y + 2}), under: at(${f.x + f.w / 2}, ${f.b + 2}) }; })()`) : null;
    return { folded, opened, hit };
  });
  // a keyboard's Enter on it folds the list and puts the keyboard's place on the foot's fold
  await own("enter", async () => {
    await p.evalJs("__upnext()"); await p.evalJs("__open()"); if (!(await p.evalJs("__nf()")).fold) return { noFold: true };   /* (before v345: no chevron at the title) */
    await p.evalJs(`document.getElementById("nextFold").focus(); true`);
    await key("Enter", "Enter", 13, "\r"); return p.evalJs("__nf()");
  });
  // a mouse's click on it folds the list and moves the focus nowhere: Space after it leaves the list folded (check round 9, R9-1)
  await own("click", async () => {
    await p.evalJs("__upnext()"); await p.evalJs("__open()"); const f = (await p.evalJs("__nf()")).fold; if (!f) return { noFold: true };
    const b = f.box, x = b.x + b.w / 2, y = b.y + b.h / 2;
    await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y, { clickCount: 1 }); await mouse("mouseReleased", x, y, { clickCount: 1 }); await sleep(250);
    const after = await p.evalJs("__nf()");
    await key(" ", "Space", 32, " "); const space = await p.evalJs("__nf()");
    await key("Enter", "Enter", 13, "\r"); const enter = await p.evalJs("__nf()");
    await mouse("mouseMoved", 5, 5); return { after, space, enter };
  });
  // the pointer over it dims it as the foot's fold (check round 9, R9-2): a computer's, and since v401 a cursor's on a touch screen too (an iPad's); the hover a finger leaves on a phone does not (v399; held here by force)
  await own("hover", async () => {
    await p.evalJs("__upnext()"); await p.evalJs("__open()"); const t = (await p.evalJs("__nf()")).fold; if (!t) return { noFold: true };
    await p.send("DOM.enable"); await p.send("CSS.enable"); const root = (await p.send("DOM.getDocument", { depth: 0 })).result.root.nodeId, nodeId = (await p.send("DOM.querySelector", { nodeId: root, selector: "#nextFold" })).result.nodeId, left = (s) => p.send("CSS.forcePseudoState", { nodeId, forcedPseudoClasses: s });
    const now = async () => { await sleep(100); return [await p.evalJs(`document.getElementById("nextFold").matches(":hover")`), (await p.evalJs("__nf()")).fold.opacity]; };
    await left(["hover"]); const phone = await now(); await left([]); await mouse("mouseMoved", t.box.x + t.box.w / 2, t.box.y + t.box.h / 2); const pad = await now(); await mouse("mouseMoved", 5, 5); const gone = await now();
    await p.send("Emulation.setTouchEmulationEnabled", { enabled: false }); await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: false }); await sleep(200);
    const f = (await p.evalJs("__nf()")).fold, b = f.box;
    await mouse("mouseMoved", 5, 5); await sleep(100); const off = (await p.evalJs("__nf()")).fold.opacity;
    await mouse("mouseMoved", b.x + b.w / 2, b.y + b.h / 2); await sleep(100); const on = (await p.evalJs("__nf()")).fold.opacity;
    await mouse("mouseMoved", 5, 5); await sleep(100); const away = (await p.evalJs("__nf()")).fold.opacity;
    return { off, on, away, phone, pad, gone };
  });
  return out;
});
