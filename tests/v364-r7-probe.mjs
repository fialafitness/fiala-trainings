// v364's check round 7 on the real page in headless Chrome (v364-r7.test.js): R7-1, a double press on a row of the report's Month menu (a Mac window
// of middle size, the mouse): the second press is eaten, so it never lands on the report sheet under the month picked (Include your notes, Share,
// Cancel); and the same for the pop-ups of the package builder and Time Away (popOpen).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const click = async (x, y, count = 1) => { for (let i = 1; i <= count; i++) { await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: i }); await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: i }); if (i < count) await sleep(90); } };
  const center = (sel) => p.evalJs(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  // what passes the page's own eater: trusted clicks that reach the body, outside the menu
  await p.evalJs(`(() => { window.__through = []; document.body.addEventListener("click", (e) => { if (e.isTrusted && !e.target.closest("#whenBg")) window.__through.push(e.target.id || e.target.className || e.target.tagName); }, true); return 1; })()`);
  // the report: a client's page, Monthly report, Month, then a double press on the row lying over Include your notes
  await p.evalJs(`(async () => { __seed({ view: "client" }); __i.set({ tab: "profile" }); __i.fns.render(); await __wait(300); document.getElementById("reportBtn").scrollIntoView({ block: "center" }); await __wait(200);
    window.__shared = []; navigator.canShare = () => true; navigator.share = async (d) => { window.__shared.push(d.title || "?"); }; return 1; })()`);
  const rb = await center("#reportBtn"); await click(rb.x, rb.y); await sleep(600);
  const mb = await center("#repMonth"); await click(mb.x, mb.y); await sleep(500);
  const spot = await p.evalJs(`(() => {
    const R = (e) => e.getBoundingClientRect(), box = R(document.getElementById("whenPop"));
    for (const want of ["repNotes", "repShare", "repNo"]) { const t = R(document.getElementById(want)), cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2;
      for (const o of document.querySelectorAll("#whenPop .wopt")) { const r = R(o), top = Math.max(r.top, box.top), bot = Math.min(r.bottom, box.bottom);
        if (bot - top < 8) continue; const y = Math.min(Math.max(cy, top + 3), bot - 3), x = Math.min(Math.max(cx, r.left + 3), r.right - 3);
        if (x > t.left + 2 && x < t.right - 2 && y > t.top + 2 && y < t.bottom - 2) return { over: want, row: o.textContent.trim(), x, y }; } }
    return null; })()`);
  out.spot = spot && spot.over;
  if (spot) {
    await p.evalJs(`(() => { window.__through = []; return 1; })()`);
    await click(spot.x, spot.y, 2); await sleep(900);
    out.report = await p.evalJs(`({ sheet: !document.getElementById("repSheet").hidden, picked: document.getElementById("repMonthV").textContent === ${JSON.stringify(spot.row)}, notes: document.getElementById("repNotes").getAttribute("aria-checked"), shared: window.__shared.length, through: window.__through.length })`);
    await p.evalJs(`(async () => { if (!document.getElementById("repSheet").hidden) document.getElementById("repNo").click(); await __wait(400); return 1; })()`);
  }
  // the package builder: When it's done, a double press on Pause (its pop-up is popOpen's, as Time Away's)
  await p.evalJs(`(async () => { const T = "00000000-0000-4000-8000-0000000000f1"; __i.maps.clients.set(T, { id: T, name: "Templates", kind: "templates", packages: [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }] });
    __i.fns.showPackages(); await __wait(150); __i.fns.openPk("pc", { detail: 0, preventDefault() {}, stopPropagation() {} }); await __wait(500);
    document.getElementById("pkDone").scrollIntoView({ block: "center" }); await __wait(300); return 1; })()`);
  const db = await center("#pkDone"); await click(db.x, db.y); await sleep(500);
  const row = await p.evalJs(`(() => { const o = [...document.querySelectorAll("#whenPop .wopt")].find((x) => /Pause/.test(x.textContent)); if (!o) return null; const r = o.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (row) {
    await p.evalJs(`(() => { window.__through = []; return 1; })()`);
    await click(row.x, row.y, 2); await sleep(700);
    out.builder = await p.evalJs(`({ picked: document.getElementById("pkDone").value, through: window.__through.length })`);
  }
  return out;
}, { width: 900, height: 640, scale: 1, mobile: false, touch: false });
