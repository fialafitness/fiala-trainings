// Run by look-v314.test.js in its own process: Reorder (v314, a workout's "…" → Reorder) laid out by headless Chrome (chrome-page.js: the real
// page, its CSS and app code, a made-up client's workout with a superset and a card labelled in words), light and dark, a card and an exercise
// held by a finger (CDP touch, held past the 0.4 s hold), and a 320-point phone.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 400) }; } };
  const START = `(async () => { const i = window.__i; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(100);
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat" }, { id: "b", label: "2a", name: "Bench press" }, { id: "c", label: "2b", name: "Seated row" }, { id: "d", label: "Finisher circuit", name: "Burpee" }] }); await __wait(200);
    const it = i.fns.moreItems(i.maps.trainings.get("t1")).find((x) => x.label === "Reorder"); if (!it) return false; it.onPick({ isTrusted: true, detail: 1 }); await __wait(400); return !!document.querySelector(".ro-block"); })()`;
  const LOOK = `(() => ({ cards: [...document.querySelectorAll(".ro-block .list.ro-card")].map((c) => ({ bg: getComputedStyle(c).backgroundColor, edge: getComputedStyle(c).borderTopColor, width: getComputedStyle(c).borderTopWidth })),
    tint: __color("var(--ro-tint)"), edgeWant: __color("var(--ro-edge)"), dock: getComputedStyle(document.getElementById("dock")).visibility, card: __color("var(--card)"), brand: __color("var(--brand-text)") }))()`;
  const hold = async (sel) => { const c = await p.evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + Math.min(60, r.width / 2), y: r.top + Math.min(29, r.height / 2) }; })()`);
    if (!c) return null; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] }); await p.evalJs("__wait(800)"); return c; };
  const lift = async () => { await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.evalJs("__wait(600)"); };
  await own("light", async () => { const ok = await p.evalJs(START); if (!ok) return { started: false }; const r = { started: true, ...(await p.evalJs(LOOK)) };
    if (await hold(".ro-block .ro-ex.ro-one .ro-line, .ro-block .ro-ex.ro-one")) { r.heldCard = await p.evalJs(`(() => { const b = document.querySelector(".ro-block.ro-lifted"), c = b && b.querySelector(".list.ro-card"); return c ? { bg: getComputedStyle(c).backgroundColor, edge: getComputedStyle(c).borderTopColor } : null; })()`); await lift(); }
    const two = await p.evalJs(`(() => { const li = [...document.querySelectorAll(".ro-block li.ro-ex")].find((x) => /Seated row/.test(x.textContent)); if (!li) return false; li.setAttribute("data-probe", "2b"); return true; })()`);
    if (two && await hold('li[data-probe="2b"]')) { r.heldEx = await p.evalJs(`(() => { const li = document.querySelector("li.ro-lifted"), body = li && li.querySelector(".ro-body"); return body ? { bg: getComputedStyle(body).backgroundColor, shadow: getComputedStyle(body).boxShadow, name: li.textContent.trim().slice(0, 30) } : null; })()`); await lift(); }
    return r; });
  await own("dark", async () => { await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); await p.evalJs("__wait(200)"); const r = await p.evalJs(LOOK);
    await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] }); return r; });
  await own("narrow", async () => { await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 2, mobile: true }); await p.evalJs(START); await p.evalJs("__wait(300)");
    return p.evalJs(`(() => [...document.querySelectorAll(".ro-block")].map((b) => { const lab = b.querySelector(".ro-lab"), name = b.querySelector(".ro-name"), card = b.querySelector(".list.ro-card");
      return { lab: lab.textContent, labBox: __box(lab), nameBox: __box(name), card: __box(card), labOver: lab.scrollWidth > lab.clientWidth + 1 }; }))()`); });
  return out;
});
