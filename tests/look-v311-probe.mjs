// Run by look-v311.test.js in its own process: Progress's Getting stronger bars and the Look up capsule (v311), light and dark, laid out by
// headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client getting stronger at the back squat).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  await p.evalJs(`(() => { const i = window.__i, { fns, maps } = i; __seed({ view: "client" }); maps.trainings.delete("t1");
    const day = (n) => { const x = new Date(fns.today() + "T12:00:00"); x.setDate(x.getDate() + n); const z = (v) => String(v).padStart(2, "0"); return x.getFullYear() + "-" + z(x.getMonth() + 1) + "-" + z(x.getDate()); };
    const lift = (w) => [{ id: "x" + w, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [w, w, w], repsDone: ["8", "8", "8"], setsDone: 3, done: true }];
    for (let k = 40; k >= 0; k -= 4) maps.trainings.set("w" + k, { id: "w" + k, clientId: "c1", title: "Legs", date: day(-k), createdAt: new Date(day(-k - 1) + "T12:00:00").toISOString(), completedAt: new Date(day(-k) + "T12:00:00").toISOString(), skippedAt: null, rows: lift(String(185 - k * 2)) });
    i.set({ view: { name: "client", id: "c1" }, tab: "profile" }); fns.render(); return true; })()`);
  await p.evalJs("__wait(300)");
  const LOOK = `(async () => { const bar = (c) => { const b = document.querySelector(".pg-bar." + c); return b ? { bg: getComputedStyle(b).backgroundColor, ink: getComputedStyle(b).color } : null; };
    const pick = document.querySelector("#overview .ov-pick"), inp = pick && pick.querySelector("input"), mag = pick && pick.querySelector(".ov-mag"), clr = pick && pick.querySelector(".ov-clear");
    const out = { now: bar("now"), then: bar("then"), lift: __color("var(--lift)"), cmp: __color("var(--chart-cmp)"), fill: __color("var(--search-fill)"), grey: __color("var(--stat-grey)"),
      input: inp ? { box: __box(inp), bg: getComputedStyle(inp).backgroundColor, radius: getComputedStyle(inp).borderTopLeftRadius, ph: getComputedStyle(inp, "::placeholder").color } : null, mag: __box(mag), magColor: mag ? getComputedStyle(mag).color : null };
    if (inp && clr) { inp.focus(); inp.value = "squat"; inp.dispatchEvent(new Event("input", { bubbles: true })); await __wait(200); out.clear = { shown: !clr.hidden && !!clr.getClientRects().length, box: __box(clr), input: __box(inp) }; inp.value = ""; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.blur(); await __wait(100); }
    return out; })()`;
  const out = { light: await p.evalJs(LOOK) };
  await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); await p.evalJs("__wait(300)");
  out.dark = await p.evalJs(LOOK);
  return out;
});
