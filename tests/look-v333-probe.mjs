// Run by added-note.test.js in its own process: the note after a template was used (v333) laid out by headless Chrome (chrome-page.js: the real
// page, its CSS and app code, a made-up client) on the Templates page of a 402-point iPhone (Chrome's emulation of its safe area): in the tab bar's
// glass and place beside the +, above a template's Unsaved changes bar, hidden while the keyboard is up.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 62, bottom: 34, left: 0, right: 0 } });
  return p.evalJs(`(async () => { const i = window.__i, { TEMPLATES_ID } = await import("/app/model.js"); __seed({ view: "clients" }); i.maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", unit: "lb" });   /* (v387, check round 6) the Templates record, as the app always has it: its page draws the + the note sits beside (with none, a note with no + beside it sits in the middle since v387, L-4) */
    i.set({ view: { name: "client", id: TEMPLATES_ID } }); i.fns.render(); await __wait(300);
    if (!i.fns.addedOn) return { note: false };
    i.fns.addedOn({ cid: "c1", line: "Workout 3 · Wed, Dec 9", id: "t1" }); await __wait(200);
    const n = document.getElementById("addedNote"), add = [...document.querySelectorAll(".dock-add")].find((b) => b.getClientRects().length), go = document.getElementById("addedGo"), cs = (e, ps) => getComputedStyle(e, ps || null);
    const frost = (() => { const d = document.createElement("div"); d.style.backdropFilter = "var(--tab-frost)"; document.body.append(d); const v = getComputedStyle(d).backdropFilter; d.remove(); return v; })();
    const at = { vh: innerHeight, vw: innerWidth, note: __box(n), add: __box(add), go: { box: __box(go), text: go.textContent, color: cs(go).color, brand: __color("var(--brand-text)") }, words: n.textContent.replace(/\\s+/g, " ").trim(),
      glass: { before: cs(n, "::before").backdropFilter, frost, after: cs(n, "::after").backgroundColor, tone: __color("var(--tab-tone)") } };
    document.body.classList.add("draft"); await __wait(50); at.draft = __box(n); document.body.classList.remove("draft");
    document.body.classList.add("kb"); await __wait(50); at.kb = getComputedStyle(n).visibility; document.body.classList.remove("kb");
    return { note: true, ...at }; })()`);
});
