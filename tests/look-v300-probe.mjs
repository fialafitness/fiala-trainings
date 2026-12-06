// Run by look-v300.test.js in its own process: the client card's email and phone, at rest and with the caret in them, in headless Chrome
// (chrome-page.js: the real page, its CSS and app code, a made-up client).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  return p.evalJs(`(async () => { __seed({ view: "client" });
    if (window.__i.fns.showClientCard) { window.__i.fns.showClientCard(); await __wait(200); }   /* the client's card */
    const pers = document.getElementById("cardPersonal"); if (pers && pers.getClientRects().length) { pers.click(); await __wait(400); }   /* v335 on: its Personal details page */
    const ink = getComputedStyle(document.body).color, tert = (() => { const s = document.createElement("span"); s.style.color = "var(--text-tertiary)"; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; })();
    const out = { ink, tert };
    for (const id of ["cEmail", "cPhone"]) { const e = document.getElementById(id); if (!e) { out[id] = null; continue; }
      const shown = !!e.getClientRects().length; const rest = getComputedStyle(e).color; e.focus(); const typing = getComputedStyle(e).color; const focused = document.activeElement === e; e.blur();
      out[id] = { shown, rest, typing, focused, value: e.value }; }
    return out; })()`);
});
