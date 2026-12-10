// Run by inperson-bar.test.js in its own process: v366's check round 2 (R2-1). A computer's window with a classic scroll bar (a Mac set to show
// them always, Windows): the live row sits half a bar left of the screen's edge (centred on the page's width), so the row coming in with the page
// underneath during the swipe back to the workout must keep that place (it came in 7.5 points right of its page, then jumped at the landing).
import { runScene } from "./chrome-page.js";
const W = 1200, H = 800;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  const SEED = `(async () => { const i = window.__i, f = i.fns;
    const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return f.localIso(d); };
    const rows = [["a", "1", "Back squat"], ["b", "2a", "Romanian deadlift"], ["c", "2b", "Walking lunge"], ["d", "3", "Leg press"], ["e", "4", "Leg curl"], ["f", "5", "Calf raise"], ["g", "6", "Plank"], ["h", "7", "Row"], ["i", "8", "Curl"]].map(([id, label, name]) => ({ id, label, name }));
    __seed({ view: "client", rows, c: { plan: { id: "pk1", name: "10 Sessions", kind: "sessions", size: 10, startedOn: day(-40) } }, t: { title: "Legs", inPerson: true } });
    const c = i.maps.clients.get("c1"); c.choices = { health: { state: "agreed", at: "2026-11-01T10:00:00.000Z", by: "client" } }; c.health = { limits: [{ id: "h1", text: "Left knee: no deep squats", at: "2026-11-01T10:00:00.000Z" }] };
    f.go({ name: "training", id: "t1" }); f.forceSwipe(true); window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); await __wait(300); return true; })()`;
  // the row's words and the title, live or in the slide: the copy's title is in the page's picture, its row in the header's window
  const AT = `(() => { const w = document.querySelector("header .bx-win"), row = w ? w.querySelector(".bx-row") : document.getElementById("bxRow"), title = w ? [...document.querySelectorAll(".swipe-under #tTitle")].pop() : document.getElementById("tTitle");
    return { sb: window.innerWidth - document.documentElement.clientWidth, row: row ? +row.getBoundingClientRect().left.toFixed(2) : null, title: title ? +title.getBoundingClientRect().left.toFixed(2) : null, inSlide: !!w }; })()`;
  // a classic bar whatever this Mac's own setting (Show scroll bars: Automatically lets a trackpad-only Mac draw them as overlays, which take no room): a styled one always takes its width
  await p.evalJs(`(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`);
  await own("sb", async () => {
    await p.evalJs(SEED); const live = await p.evalJs(AT);
    await p.evalJs(`(async () => { document.getElementById("limitsNote").click(); await __wait(400); return true; })()`);
    await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 10, y: 500 }] });
    for (let k = 1; k <= 40; k++) { await p.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 10 + k * 25, y: 500 }] }); await p.evalJs("__wait(16)"); }
    const held = await p.evalJs(AT);
    await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.evalJs("__wait(1200)");
    return { live, held, landed: await p.evalJs(AT) };
  });
  return out;
}, { width: W, height: H, scale: 2, mobile: false, touch: true, scrollbars: true });
