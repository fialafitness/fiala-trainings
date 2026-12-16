// Run by edge-v383.test.js in its own process (argument "dark" for the dark look). v383 (his report of 15 Dec 2026, "blurry top like .. that
// happens every once in a while"): WebKit reads the strip under the clock by hit-testing one point, the middle of the screen 4 points under the
// strip (the layout viewport's top, where #topEdge sits), pointer-events ignored (LocalFrameView::fixedContainerEdges), and keeps the first pinned
// box it finds there; finding none, the box it found last, and if that one has gone, nothing: its blur. So #topEdge must be the box on top at that
// point whatever is up, and never see-through. In headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people): in every
// state below, what is on top at that point with every element's pointer-events taken as auto, and #topEdge's opacity along its ancestors.
import { runScene } from "./chrome-page.js";
const dark = process.argv[2] === "dark";
await runScene(async (p) => {
  await p.evalJs(`(() => {
    window.__edge = () => {
      const te = document.getElementById("topEdge"); if (!te) return { hit: "no #topEdge" };
      const r = te.getBoundingClientRect(), st = document.createElement("style"), inert = [...document.querySelectorAll("[inert]")];
      st.textContent = "*, *::before, *::after { pointer-events: auto !important; }"; document.head.append(st);   /* WebKit's first look ignores pointer-events, */
      for (const e of inert) e.inert = false;                                                                      /* and so inert (measured on the iOS 27.2 simulator: #topEdge left inert under a closed question is still read) */
      const hit = document.elementFromPoint(innerWidth / 2, r.top + 4); st.remove(); for (const e of inert) e.inert = true;
      let op = 1; for (let e = te; e && e.nodeType === 1; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      const cs = getComputedStyle(te), name = (e) => !e ? null : e === te ? "topEdge" : e.id ? "#" + e.id : e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\\s+/)[0] : e.tagName.toLowerCase();
      return { hit: name(hit), opacity: +op.toFixed(3), display: cs.display, visibility: cs.visibility, width: r.width, height: r.height, innerWidth };
    };
    window.__clients = (view) => {
      const i = window.__i, { fns, maps } = i;
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      i.reset(); i.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts", templateDraft: null });
      document.body.classList.remove("client");
      for (let n = 0; n < 24; n++) maps.clients.set("c" + n, { id: "c" + n, name: "Test Client " + String(n + 1).padStart(2, "0"), email: "c" + n + "@example.com", phone: "", unit: "lb", sort: n, notes: { log: [] } });
      const R = (id, label, name) => ({ id, label, name, sets: 4, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
      for (let d = 0; d < 20; d++) { const day = new Date(); day.setHours(12); day.setDate(day.getDate() + d - 3); maps.trainings.set("t" + d, { id: "t" + d, clientId: "c0", title: "Workout " + (d + 1), date: fns.localIso(day), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("a" + d, "1", "Back squat"), R("b" + d, "2", "Bench press")] }); }
      i.set({ view: view === "client" ? { name: "client", id: "c0" } : { name: "clients" } }); fns.render(); window.scrollTo(0, 300);
      return true;
    };
    return true;
  })()`);
  const out = { dark, states: {} };
  const state = async (name, view, setUp, tearDown = "") => {
    try {
      await p.evalJs(`(async () => { __clients(${JSON.stringify(view)}); await __wait(150); const i = __i, fns = i.fns; ${setUp}; await __wait(250); return true; })()`);
      out.states[name] = await p.evalJs("__edge()");
      await p.evalJs(`(async () => { const i = __i, fns = i.fns; ${tearDown}; await __wait(100); return true; })()`);
    } catch (e) { out.states[name] = { error: String((e && e.message) || e).slice(0, 300) }; }
  };
  const esc = "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))";
  const shown = (cls, id) => `{ const v = document.createElement("div"); v.className = "${cls}"; v.id = "${id}"; document.body.append(v); }`, gone = (id) => `document.getElementById("${id}").remove()`;
  await state("the Clients page", "clients", "");
  await state("the Clients search, words typed", "clients", "const f = document.getElementById('cSearchIn'); f.focus(); f.value = 'Test'; f.dispatchEvent(new Event('input')); f.blur(); if (!document.documentElement.classList.contains('cs-on')) throw new Error('no search')", "document.getElementById('cSearchX').click()");
  await state("a client's page", "client", "");
  await state("the workout preview", "client", "fns.openPreview('t5')", "fns.closePreview()");
  await state("a menu reaching the top", "client", "fns.showMenu(document.querySelector('header .bar button:not([hidden])') || document.body, [{ label: 'One', onPick() {} }, { label: 'Two', onPick() {} }], {}); const w = document.getElementById('whenPop'); w.style.top = '0px'; w.style.left = '100px'", esc);
  await state("Notifications", "client", "fns.openInbox()", "fns.closeInbox()");
  await state("a question", "client", "fns.askFirst({ title: 'Delete?', text: 'x' })", esc);
  await state("a touch and hold's dim and lifted card", "client", "const d = document.getElementById('ctxDim'); d.hidden = false; d.style.opacity = 1; const l = document.getElementById('ctxLift'); l.hidden = false; l.style.cssText = 'left:16px;top:0px;width:370px;height:80px'", "document.getElementById('ctxDim').hidden = true; document.getElementById('ctxLift').hidden = true; document.getElementById('ctxLift').style.cssText = ''");
  await state("the message banner", "client", "document.getElementById('msgBanner').hidden = false", "document.getElementById('msgBanner').hidden = true");
  await state("the opened message's dim", "client", "const d = document.getElementById('msgDim'); d.hidden = false; d.style.opacity = 1", "document.getElementById('msgDim').hidden = true");
  await state("the keyboard's bar", "client", "document.getElementById('kbbar').hidden = false", "document.getElementById('kbbar').hidden = true");
  await state("a picture full screen", "client", shown("pic-view", "__pic"), gone("__pic"));
  await state("photo framing", "client", shown("crop-view", "__crop"), gone("__crop"));
  await state("the time-zone question", "client", shown("pa-ask", "__pa"), gone("__pa"));
  await state("the health question", "client", shown("hq-ask", "__hq"), gone("__hq"));
  await state("the swipe back's picture", "client", shown("swipe-under", "__sw"), gone("__sw"));
  return out;
}, { dark });
