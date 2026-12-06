// Run by name-line-v315.test.js in its own process: the line under a client's name (v315, its icons since v316) laid out by headless Chrome
// (chrome-page.js: the real page, its CSS and app code), the computer's clock in Los Angeles, a made-up client in Tokyo who is 34, agreed to
// store her health details and allowed sharing her time zone; on a 402-point phone, then a 320-point one at iOS's largest Text Sizes.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  await p.send("Emulation.setTimezoneOverride", { timezoneId: "America/Los_Angeles" });
  const SEED = `(async () => { const at = new Date(Date.now() - 60000).toISOString(), y = new Date().getFullYear() - 34;
    __seed({ view: "client", c: { name: "Mia Example", birthday: y + "-01-15", zone: { zone: "Asia/Tokyo", at }, choices: { zone: { state: "allow", at, by: "client" }, health: { state: "agreed", at, by: "client" } } } });
    window.__i.set({ view: { name: "client", id: "c1" } }); window.__i.fns.render(); await __wait(300); return true; })()`;
  const LINE = `(() => { const el = document.getElementById("cSub"); if (!el || el.hidden) return { shown: false };
    const gs = [...el.querySelectorAll(".g")];
    return { shown: true, label: el.getAttribute("aria-label"), text: el.textContent, box: __box(el), vw: document.documentElement.clientWidth,
      parts: gs.map((g) => ({ text: g.textContent, lines: [...g.getClientRects()].length, icon: !!g.querySelector("svg"), box: __box(g) })) }; })()`;
  await p.evalJs(SEED);
  const out = { normal: await p.evalJs(LINE) };
  await p.send("Emulation.setDeviceMetricsOverride", { width: 320, height: 568, deviceScaleFactor: 2, mobile: true });
  for (const px of [23, 28]) { await p.evalJs(`(() => { document.documentElement.style.fontSize = "${px}px"; window.__i.fns.render(); return true; })()`); await p.evalJs("__wait(300)"); out["text" + px] = await p.evalJs(LINE); }
  return out;
});
