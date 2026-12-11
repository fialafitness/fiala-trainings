// Run by look-v349.test.js in its own process. v349 (the owner's asks of 5 Dec 2026): "Center it everywhere" (the conversation page's and the opened
// banner's chat boxes), and "no matter what I need to be able to change the date of birth" (his rule: "Age and also paper form should always be
// editable for me"). In headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone: the two boxes
// and their send arrows; the coach's card and Health details of a client whose date of birth says 5 years old (saved before v316), the date wheel's
// year turned with the keyboard's arrows (CDP keys) one year at a time to 14.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`window.__meas = (field, send) => { if (!field || !send) return null; const fb = field.getBoundingClientRect(), sb = send.getBoundingClientRect(); return { field: +fb.height.toFixed(2), top: +(sb.top - fb.top).toFixed(2), foot: +(fb.bottom - sb.bottom).toFixed(2), side: +(fb.right - sb.right).toFixed(2), arrow: [+sb.width.toFixed(1), +sb.height.toFixed(1)] }; }; true`);
  // the conversation page's answer box
  await own("page", () => p.evalJs(`(async () => { const i = __i, f = i.fns;
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Felt my lower back round. Can you check?" }] }] }); await __wait(200);
    f.openPost("t1", "a", null); await __wait(500);
    const m = __meas(document.querySelector("#postCompose .pc-field"), document.getElementById("pcSend")); f.goBackNow(); await __wait(300); return m; })()`));
  // the opened banner's answer box (her note came in while the app was open)
  await own("banner", () => p.evalJs(`(async () => { const i = __i, f = i.fns;
    if (f.bnHide) f.bnHide(false); await __wait(400);
    __seed({ view: "client" }); i.set({ syncedOnce: true }); await __wait(100); f.bnNews();
    const t = i.maps.trainings.get("t1"); t.rows[0].posts = [{ id: "herpost0002", at: new Date().toISOString(), by: "client", text: "Felt my lower back round. Can you check?" }];
    f.render(); await __wait(50); f.bnNews(); await __wait(600); f.bnExpand(); await __wait(400);
    const m = __meas(document.querySelector("#msgBanner .mb-ans .pc-field"), document.getElementById("mbSend")); f.bnHide(false); await __wait(400); return m; })()`));
  // the date of birth: 5 years old on record (saved before v316); the coach turns the year back one at a time
  await own("dob", async () => {
    const key = async (k, code, vk) => { await p.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: vk }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }); };
    const CARD = `(async () => { const vis = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && !!e.getClientRects().length; };
      document.getElementById("cardPrivacy").click(); await __wait(400); const paper = vis("cardPaperRow") ? document.getElementById("cardPaperLabel").textContent : null; __i.fns.goBackNow(); await __wait(400);
      return { note: document.getElementById("cardHealthNote").textContent, paper }; })()`;
    const before = await p.evalJs(`(async () => { const i = __i;
      window.__born = (+i.fns.today().slice(0, 4) - 5) + "-06-15";   /* 5 years old (4 before mid-June) by the page's own day */
      __seed({ view: "client", c: { birthday: window.__born, sex: "female", choices: { health: { state: "legacy", at: "2026-11-01T10:00:00.000Z" } } } }); await __wait(200);
      i.fns.showClientCard(); await __wait(400); return true; })()`) && await p.evalJs(CARD);
    const opened = await p.evalJs(`(async () => {
      document.getElementById("cardPersonal").click(); await __wait(400);   /* v373: the date of birth is in Personal Details */
      const row = document.querySelector('#cDobRow button'); if (!row || row.disabled) return { open: false, disabled: row ? row.disabled : null };
      row.click(); await __wait(400);
      const year = document.querySelector('#vPersonal .hd-col[aria-label="Year"]'); if (!year) return { open: false };
      year.focus(); window.__asked = [];
      new MutationObserver(() => { for (const e of document.querySelectorAll("[class*='pa-']")) if (e.getClientRects().length && !window.__asked.includes(e.textContent.trim().slice(0, 80))) window.__asked.push(e.textContent.trim().slice(0, 80)); }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
      return { open: true, year: year.getAttribute("aria-valuetext"), focused: document.activeElement === year }; })()`);
    const steps = [];
    if (opened.open) for (let k = 0; k < 9; k++) { await key("ArrowUp", "ArrowUp", 38); await sleep(450);
      steps.push(await p.evalJs(`(() => { const y = document.querySelector('#vPersonal .hd-col[aria-label="Year"]'); return { year: y && y.getAttribute("aria-valuetext"), stored: __i.maps.clients.get("c1").birthday, asked: window.__asked.length }; })()`)); }
    const asked = await p.evalJs(`window.__asked || []`);
    await p.evalJs(`(async () => { __i.fns.goBackNow(); await __wait(400); return true; })()`);
    const after = await p.evalJs(CARD), afterStored = await p.evalJs(`__i.maps.clients.get("c1").birthday || null`);   /* (v373 check round 3) saved as the wheel closes, leaving the page */
    return { today: await p.evalJs(`__i.fns.today()`), born: await p.evalJs(`window.__born`), before, opened, steps, asked, after, afterStored };
  });
  return out;
});
