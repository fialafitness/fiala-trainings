// Run by look-v319.test.js in its own process: the tab bar and the round + (v319, Apple Fitness's glass; v320, the + keeps its sign) laid out by
// headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client's page) with an iPhone's safe area (34 points at its
// foot, Chrome's own emulation of it), light and dark, and a 320-point phone. Chrome draws no WebKit glass: these are the boxes, and the glass
// values the real elements end up with.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 400) }; } };
  await p.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 62, bottom: 34, left: 0, right: 0 } });
  await p.evalJs(`(async () => { __seed({ view: "client" }); await __wait(300); return true; })()`);
  const LOOK = `(() => { const tb = document.getElementById("tabbar"), add = document.getElementById("addBtn"), cs = (e, ps) => getComputedStyle(e, ps || null);
    const layer = (e, ps) => { const c = cs(e, ps); return { bf: c.backdropFilter, opacity: c.opacity, bg: c.backgroundColor, z: c.zIndex }; };
    const capWant = (() => { const d = document.createElement("div"); d.style.backdropFilter = "var(--tab-cap)"; tb.append(d); const v = getComputedStyle(d).backdropFilter; d.remove(); return v; })();
    return { vw: innerWidth, vh: innerHeight, bar: __box(tb), add: __box(add), addZ: { sign: cs(add.querySelector("svg")).zIndex, signPos: cs(add.querySelector("svg")).position, iso: cs(add).isolation },
      tabs: [...tb.querySelectorAll("button")].map((b) => ({ on: b.classList.contains("on"), box: __box(b), bf: cs(b).backdropFilter, bg: cs(b).backgroundColor, pad: cs(b).paddingLeft + " " + cs(b).paddingRight, z: cs(b).zIndex, cut: b.scrollWidth > b.clientWidth + 1 })), capWant,
      layers: { barFrost: layer(tb, "::before"), barTone: layer(tb, "::after"), addFrost: layer(add, "::before"), addTone: layer(add, "::after") } }; })()`;
  await own("light", () => p.evalJs(LOOK));
  await own("dark", async () => { await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] }); await p.evalJs("__wait(200)"); const r = await p.evalJs(LOOK);
    await p.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] }); return r; });
  await own("w320", async () => { await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 2, mobile: true }); await p.evalJs("__wait(300)"); return p.evalJs(LOOK); });
  return out;
});
