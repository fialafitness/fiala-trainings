// Run by look-v309.test.js in its own process: the Plan picker on a client's card (since v335 on its Plan & Access page) tapped, then reached
// with the keyboard, in headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) with a touch screen. Since v364 the Plan
// picker is the app's own pop-up button (the package sheet's): a tap opens its menu and leaves no ring; the keyboard's place rings the button itself.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  out.open = await p.evalJs(`(async () => { __seed({ view: "client" }); if (window.__i.fns.showClientCard) { window.__i.fns.showClientCard(); await __wait(200); }
    const row = document.getElementById("cardPlanAccess"); if (row && row.getClientRects().length) { row.click(); await __wait(400); }
    const s = document.getElementById("planSel"); return !!(s && s.getClientRects().length); })()`);
  const look = `(() => { const s = document.getElementById("planSel"), cs = getComputedStyle(s);
    return { focused: document.activeElement === s, tag: s.tagName, ring: { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor, offset: cs.outlineOffset, radius: cs.borderTopLeftRadius }, menu: !document.getElementById("whenBg").hidden, brand: __color("var(--brand)") }; })()`;
  // a tap on it (a touch screen's), then the picker put away
  const c = await p.evalJs(`(() => { const r = document.getElementById("planSel").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: c.x, y: c.y }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.evalJs("__wait(450)"); out.tapped = await p.evalJs(look);
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });   /* (v364: its menu put away) */
  await p.evalJs(`(async () => { await __wait(250); document.getElementById("planSel").blur(); return true; })()`);
  // the keyboard: Tab pressed (its key reaches the page), the place moving onto the picker
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await p.evalJs(`(() => { document.getElementById("planSel").focus(); return true; })()`);   /* where Tab puts the place (Chrome's own move depends on the page's order) */
  await p.evalJs("__wait(200)"); out.keys = await p.evalJs(look);
  // v364: the Monthly report's Month, the same pop-up button: tapped, then reached with the keyboard
  const lookM = look.replace(/"planSel"/g, '"repMonth"');
  out.monthOpen = await p.evalJs(`(async () => { document.getElementById("planSel").blur(); window.__i.fns.leaveSettings && window.__i.fns.leaveSettings(); __seed({ view: "client" }); await __wait(200); document.getElementById("reportBtn").click(); await __wait(500); const s = document.getElementById("repMonth"); return !!(s && s.getClientRects().length); })()`);
  const m = await p.evalJs(`(() => { const r = document.getElementById("repMonth").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: m.x, y: m.y }] }); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.evalJs("__wait(450)"); out.monthTapped = await p.evalJs(lookM);
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await p.evalJs(`(async () => { await __wait(250); document.getElementById("repMonth").blur(); return true; })()`);
  await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  await p.evalJs(`(() => { document.getElementById("repMonth").focus(); return true; })()`);
  await p.evalJs("__wait(200)"); out.monthKeys = await p.evalJs(lookM);
  return out;
});
