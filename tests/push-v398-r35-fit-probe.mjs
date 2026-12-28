// Run by push-v398-r35.test.js in its own process: v398's check round 35, KA4: the row "Allow Notifications" on the real page in headless Chrome, a
// screen 320 points wide (a small iPhone, or Display Zoom), then 402 (his), at the Text Sizes the app follows (up to x1.5). Made-up people only.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns } = i, $ = (id) => document.getElementById(id); ${s} })()`), out = {};
  await ev(`fns.pushHooks.here = () => true; fns.pushHooks.reg = () => null; __seed({ client: false, view: "clients", c: {} }); i.set({ view: { name: "clients" }, renderedTraining: null, sessionEmail: "coach@example.com" }); fns.render(); await __wait(250); $("settingsBtn").click(); await __wait(600); $("setNotif").click(); await __wait(500); return true;`);
  for (const width of [320, 402]) {
    await p.send("Emulation.setDeviceMetricsOverride", { width, height: 700, deviceScaleFactor: 2, mobile: true }); await sleep(300);
    for (const px of ["", "21.6px", "24px"]) out[width + (px || " as is")] = await ev(`document.documentElement.style.fontSize = ${JSON.stringify(px)}; await __wait(200); const sw = $("notifOn"), c = sw.closest("ul").getBoundingClientRect(), s = sw.getBoundingClientRect(), l = $("notifOnLabel"), r = document.createRange(); r.selectNodeContents(l);
      const tops = new Set([...r.getClientRects()].map((q) => Math.round(q.top))), words = Math.max(...[...r.getClientRects()].map((q) => q.right)); return { open: fns.settingsPage().open, inside: Math.round(c.right - s.right), apart: Math.round(s.left - words) > 0, lines: tops.size };`);
  }
  return out;
}, { width: 320, height: 700, scale: 2 });
