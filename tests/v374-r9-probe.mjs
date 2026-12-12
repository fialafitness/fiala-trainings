// Run by v374-r9.test.js: v374's check round 9 in the real page (headless Chrome), made-up people. I-3: in New Client for a child (a date of
// birth under 13: Email and Phone hidden), the keyboard's key on Last name is "done" and puts the keyboard away; for an adult it is "next" and
// goes to Email.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), o = {};
  const errs = []; window.addEventListener("error", (e) => errs.push(String(e.message))); window.addEventListener("unhandledrejection", (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
  const yearCol = (host) => host.querySelectorAll(".hd-wheel-li .hd-col")[2], key = async (col, k, n) => { for (let j = 0; j < n; j++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); await __wait(25); } await __wait(350); };
  const liShown = (id) => { const li = $(id).closest("li"); return !!li && !li.hidden && !!li.getClientRects().length; };
  const ty = (el, v) => { el.focus(); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); };
  const enter = (el) => { el.focus(); const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); el.dispatchEvent(e); return { prevented: e.defaultPrevented, focus: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null, hint: el.getAttribute("enterkeyhint") }; };
  __seed({ view: "clients" }); fns.render(); await __wait(150); fns.ncOpen(); await __wait(450);
  ty($("ncFirst"), "Ava"); ty($("ncLast"), "Smith");
  o.adult = { emailRow: liShown("ncEmail"), lastReturn: enter($("ncLast")) };
  $("ncDobRow").querySelector("button").click(); await __wait(200); await key(yearCol($("ncDobRow").parentElement), "ArrowDown", 21);
  $("ncDobRow").querySelector("button").click(); await __wait(200);
  o.child = { emailRow: liShown("ncEmail"), phoneRow: liShown("ncPhone"), parentRow: !$("ncParentList").hidden, lastReturn: enter($("ncLast")) };
  o.errs = errs; return o; })()`), { width: 402, height: 874 });
