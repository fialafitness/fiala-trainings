// v362's check round 5 on the real page in headless Chrome (v362-r5.test.js): the price box shows a five- and six-figure price whole (R5-1).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1";
  const r1 = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id); __seed({ view: "client" });
    i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "x", name: "Big", kind: "sessions", size: 10, inPerson: true, price: 12000 }] });
    f.showPackages(); await __wait(100); f.openPk("x", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(450);
    const el = $("pkPrice"), fits = () => el.scrollWidth <= el.clientWidth + 1; const a = fits(); el.value = "120,000"; el.dispatchEvent(new Event("input")); await __wait(50); const b = fits(); f.closePk(); return { fits12k: a, fits120k: b }; })()`);
  return { r1 };
});
