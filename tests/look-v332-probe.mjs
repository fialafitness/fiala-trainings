// Run by look-v332.test.js in its own process: a card looking back at a set done, Mark not done | Back to set N, laid out by headless Chrome
// (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  return p.evalJs(`(async () => { __seed({ rows: [{ id: "a", label: "1", name: "Barbell bench press", setsDone: 3, weights: ["135", "135", "135"], repsDone: ["5", "6", "7"] }] });
    await __wait(100);
    const blk = () => document.querySelector('#rows .block[data-key="1"]') || document.querySelector("#rows .block");
    const chips = blk() ? [...blk().querySelectorAll(".tracker .tr-chips > *")] : [];
    const out = { chips: chips.length };
    const measure = () => { const block = blk(); if (!block) return null; const pair = block.querySelector(".set-pair"), u = block.querySelector(".undo-set"), c = block.querySelector(".complete");
      const kids = pair ? [...pair.children].filter((k) => k.getClientRects().length) : [];
      return { pair: __box(pair), kids: kids.map((k) => ({ cls: k.className, box: __box(k), font: getComputedStyle(k).fontSize })), undo: __box(u), complete: __box(c), foot: __box(block.querySelector(".card-foot")) }; };
    out.ahead0 = measure();                       /* the set to do now: Complete set alone */
    if (chips[1]) { chips[1].click(); await __wait(150); out.back = measure(); }   /* set 2, done: looked back at */
    return out; })()`);
});
