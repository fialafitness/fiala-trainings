// v362's check round 4 on the real page in headless Chrome (v362-r4.test.js): her Virtual pill (R4-1): its words whole at 375 points and a larger Text
// Size, the cell inside the screen at 320 and the largest one.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const look = async (w, font) => { await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 760, deviceScaleFactor: 2, mobile: true });
    return p.evalJs(`(async () => { document.documentElement.style.fontSize = "${font}"; __seed({ client: true, view: "training", c: { plan: { id: "pv", name: "Virtual 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 9, sessionType: "virtual" } }, t: { inPerson: true } }); await __wait(300);
      const $ = (id) => document.getElementById(id), s = $("bxText"), r = $("bxMini").getBoundingClientRect(), row = $("bxRow").getBoundingClientRect(); const out = { whole: !$("bx").hidden && s.scrollWidth <= s.clientWidth + 0.5, inside: r.right <= row.right + 0.5 && r.right <= document.documentElement.clientWidth };   /* (v366: her row in the top bar) */ document.documentElement.style.fontSize = ""; return out; })()`); };
  const a = await look(375, "19.76px"), b = await look(320, "23px");
  return { r1: { w375: a, w320: { inside: b.inside } } };
});
