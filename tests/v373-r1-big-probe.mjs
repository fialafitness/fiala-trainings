// v373, check round 1: a 375-point phone at a larger Text Size: the card's answer to sharing in an emergency never cut (B-3), a date of birth never
// past its card (B-2).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {};
  const pr = $("typeProbe"); pr.style.fontSize = (24 * 17 / 16) + "px"; window.dispatchEvent(new Event("resize")); await __wait(200);
  o.root = parseFloat(getComputedStyle(document.documentElement).fontSize);
  __seed({ view: "client", c: { birthday: "1990-09-28", dobAt: "2026-12-10T10:00:00.000Z", minor: true, choices: { health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client", parent: { name: "Pat Smith", at: "2026-11-30T18:00:00.000Z" } }, share: { state: "allow", at: "2026-11-30T18:00:00.000Z", by: "client" } } } }); await __wait(120);
  $("meDisc").click(); await __wait(150); $("cardPrivacy").click(); await __wait(250);
  { const v = $("cardShareVal"), r = v.getBoundingClientRect(), li = v.closest("li").getBoundingClientRect(); o.val = { text: v.textContent, cut: v.scrollWidth > v.clientWidth + 1, inside: r.right <= li.right + 0.5 }; }
  await fns.goBackNow(); await __wait(200); $("cardPersonal").click(); await __wait(250);
  { const v = $("cDobRow").querySelector(".hd-val"), r = v.getBoundingClientRect(), card = $("cDobRow").closest("ul").getBoundingClientRect(); o.dob = { text: v.textContent, inside: r.right <= card.right + 0.5 && r.left >= card.left - 0.5 }; }
  return o;
})()`), { width: 375, height: 812 });
