// Run by look-v309.test.js in its own process: the Plan picker on a client's card (since v335 on its Plan & Access page) tapped, then reached
// with the keyboard, in headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) with a touch screen.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  out.open = await p.evalJs(`(async () => { __seed({ view: "client" }); if (window.__i.fns.showClientCard) { window.__i.fns.showClientCard(); await __wait(200); }
    const row = document.getElementById("cardPlanAccess"); if (row && row.getClientRects().length) { row.click(); await __wait(400); }
    const s = document.getElementById("planSel"); return !!(s && s.getClientRects().length); })()`);
  const look = `(() => { const s = document.getElementById("planSel"), w = s.closest(".pop-sel"), cs = getComputedStyle(s), ws = getComputedStyle(w);
    return { focused: document.activeElement === s, sel: { style: cs.outlineStyle, width: cs.outlineWidth }, wrap: { keys: w.classList.contains("keys"), style: ws.outlineStyle, width: ws.outlineWidth, color: ws.outlineColor, offset: ws.outlineOffset, radius: ws.borderTopLeftRadius }, brand: __color("var(--brand)") }; })()`;
  // a tap on it (a touch screen's), then the picker put away
  const c = await p.evalJs(`(() => { const r = document.getElementById("planSel").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.evalJs("__wait(300)"); out.tapped = await p.evalJs(look);
  await p.evalJs(`(() => { document.getElementById("planSel").blur(); return true; })()`);
  // the keyboard: Tab pressed (its key reaches the page), the place moving onto the picker
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await p.evalJs(`(() => { document.getElementById("planSel").focus(); return true; })()`);   /* where Tab puts the place (Chrome's own move depends on the page's order) */
  await p.evalJs("__wait(200)"); out.keys = await p.evalJs(look);
  return out;
});
