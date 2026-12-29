// Run by edge-v352.test.js in its own process. v352 (the owner's report of 5 Dec 2026, "The blur is back"): while the app is on screen it reads the
// strip under the clock again every 2 seconds (edgeBeat), unless something lies over the strip (EDGE_OVER) or the keys are up; v355: only a cover
// really shown across the top, only a box with the caret. Check round 37 (F2) found the list tested as text only. Here headless Chrome runs the real
// page (chrome-page.js, made-up people): each thing the app lays over the strip is shown as the app shows it, and the beat's reads are counted (a read
// shows and hides #edgeNudge: two changes); after 700 ms of calm each time, so the reads a cover's own going makes are over before the beat is counted.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => { const i = __i, f = i.fns;
  if (!f.edgeBeat) return { noBeat: true };
  const nudge = document.getElementById("edgeNudge"); let n = 0; new MutationObserver(() => n++).observe(nudge, { attributes: true, attributeFilter: ["hidden"] });
  const reads = async () => { await __cardHome(); await __wait(700); const a = n; f.edgeBeat(); await __wait(400); return n - a; };   /* (400: two frames, on a busy Mac too) */
  const out = {};
  __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Felt my lower back round." }] }] }); await __wait(300);
  out.nothing = await reads();
  /* the note sheet */
  const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(400); out.sheet = await reads(); f.closePosts(); await __wait(300); out.sheetGone = await reads();
  /* the message banner, then opened over its dim */
  i.set({ syncedOnce: true }); f.bnNews(); t.rows[0].posts.push({ id: "herpost0002", at: new Date().toISOString(), by: "client", text: "And my knee." }); f.render(); await __wait(50); f.bnNews(); await __wait(600);
  out.banner = await reads(); f.bnExpand(); await __wait(400); out.opened = await reads(); f.bnHide(true); await __wait(400); out.bannerGone = await reads();
  /* a picture full screen */
  const cv = document.createElement("canvas"); cv.width = 40; cv.height = 30; f.showPicture(cv.toDataURL("image/png"), null); await __wait(300);
  out.picture = { shown: !!document.querySelector(".pic-view"), reads: await reads() };
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300); out.pictureGone = await reads();
  /* the keys up on a phone: a box of the workout with the caret, the visual viewport 336 short (as a phone's keyboard leaves it) */
  i.set({ view: { name: "training", id: "t1" }, renderedTraining: null }); f.render(); await __wait(300);
  const vh = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"), keysOn = (on) => { if (on) Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return vh.get.call(this) - 336; } }); else Object.defineProperty(VisualViewport.prototype, "height", vh); visualViewport.dispatchEvent(new Event("resize")); };
  const box = [...document.querySelectorAll("#rows input, #rows textarea")].find((x) => x.getClientRects().length && !x.readOnly && x.type !== "checkbox");
  if (box) { box.focus(); keysOn(true); await __wait(100); } out.keys = { box: !!box && document.activeElement === box, reads: await reads() };
  if (box) { box.blur(); keysOn(false); } await __wait(100); out.keysGone = await reads();
  /* v355: things left in the page that cover nothing: the banner unhidden but above the screen; a short viewport with no box (a lock with the keys up) */
  const b = document.getElementById("msgBanner"); b.hidden = false; b.classList.remove("in", "open"); await __wait(300); out.bannerAbove = { bottom: b.getBoundingClientRect().bottom, reads: await reads() }; b.hidden = true; await __wait(100);
  const d = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height"); Object.defineProperty(VisualViewport.prototype, "height", { configurable: true, get() { return d.get.call(this) - 336; } });
  out.shortNoBox = { short: innerHeight - visualViewport.height, reads: await reads() }; Object.defineProperty(VisualViewport.prototype, "height", d);
  /* her app: the time-zone question, then the health question */
  __seed({ client: true, view: "client" }); await __wait(300);
  f.askZone(); await __wait(500); out.zone = { shown: !!document.querySelector(".pa-ask"), reads: await reads() };
  const no = [...document.querySelectorAll(".pa-ask button")].find((x) => /Don.t Allow/.test(x.textContent)); if (no) { await __wait(400); no.click(); } await __wait(400); out.zoneGone = await reads();
  f.askHealth(true); await __wait(500); out.health = { shown: !!document.querySelector(".hq-ask"), reads: await reads() };
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(400); out.healthGone = await reads();
  return out; })()`));
