// v384: an exercise list that lands while a box on a workout's card is being typed in, on the real page in headless Chrome (chrome-page.js), run by
// lists-after.test.js in a process of its own. Args: whose app, "her" (the client's) or "coach" (his, the Coach view). A workout open, its first
// card's weight box focused and typed in; the subtitles list then comes in with a change (a stand-in for the server's answer, through the app's own
// loader), and the pages are drawn again as a sync does. Prints whether the box being typed in is still the one on screen, still focused, with its
// words; then, the box let go and the pages drawn again, whether the cards were built anew (the list's change shown). Made-up people only.
import { runScene } from "./chrome-page.js";
const WHO = process.argv[2] || "her";
await runScene(async (p) => {
  await p.evalJs(`(async () => { __seed({ client: ${WHO === "her"}, view: "training" }); await __wait(300); return true; })()`);
  const title = `(() => { const r = document.querySelector("#rows .row"); return r ? [...r.querySelectorAll(".sub")].filter((x) => x.getClientRects().length).map((x) => x.textContent).join("|") : null; })()`;   // the card's subtitle, as drawn
  const title0 = await p.evalJs(title);
  const box = await p.evalJs(`(() => { const b = [...document.querySelectorAll("#rows input.w")].find((e) => e.getClientRects().length); if (!b) return null; window.__b0 = b; b.focus(); return { focused: document.activeElement === b }; })()`);
  if (!box || !box.focused) return { error: "no weight box to type in", box };
  await p.send("Input.insertText", { text: "95" });
  const typed = await p.evalJs(`window.__b0.value`);
  const landed = await p.evalJs(`(async () => { const i = __i, v0 = i.get().catalogVer;
    i.set({ signedIn: true, sb: { from: (t) => ({ select: async () => ({ data: t === "ft_exercise_subtitles" ? [{ name_key: "barbellbenchpress", subtitle: "bench press" }] : [], error: null }) }) } });
    const ok = await i.fns.loadCustomSubs(); i.fns.render(); await __wait(150);
    const b = window.__b0; return { loaded: ok === true, bumped: i.get().catalogVer !== v0, same: b.isConnected, focused: document.activeElement === b, value: b.value }; })()`);
  const later = await p.evalJs(`(async () => { window.__b0.blur(); await __wait(100); __i.fns.render(); await __wait(150); const n = [...document.querySelectorAll("#rows input.w")].find((e) => e.getClientRects().length);
    return { rebuilt: !window.__b0.isConnected, box: !!n }; })()`);
  return { who: WHO, typed, landed, later, title0, title1: await p.evalJs(title) };
});
