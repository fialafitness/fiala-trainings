// v362's check round 7 on the real page in headless Chrome (v362-r7.test.js): the price pill holds "$120,000" at the largest Text Size (R7-3 a).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const T = "00000000-0000-4000-8000-0000000000f1";
  const price = await p.evalJs(`(async () => { const i = window.__i, f = i.fns, $ = (id) => document.getElementById(id); document.documentElement.style.fontSize = "23px"; __seed({ view: "client" });
    i.maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", packages: [{ id: "x", name: "Big", kind: "sessions", size: 10, inPerson: true, price: 120000 }] });
    f.showPackages(); await __wait(100); f.openPk("x", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(450);
    const el = $("pkPrice"), ok = el.scrollWidth <= el.clientWidth + 1; f.closePk(); document.documentElement.style.fontSize = ""; return ok; })()`);
  return { price };
});
