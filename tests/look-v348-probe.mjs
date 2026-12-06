// Run by look-v348.test.js in its own process (argument "dark" for the dark look). v348 (the owner's ask of 5 Dec 2026, a screenshot: "Now the sent
// button is not centered can you fix that"): the note sheet's chat box and its send arrow, laid out by headless Chrome (chrome-page.js: the real page,
// its CSS and app code, a made-up client) on a 402-point phone, as the answer grows from one line to seven.
import { runScene } from "./chrome-page.js";
const dark = process.argv[2] === "dark";
await runScene(async (p) => p.evalJs(`(async () => { const i = __i, f = i.fns;
    const at = (k) => new Date(Date.now() - (90 - k) * 60000).toISOString();
    __seed({ rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(1), by: "client", text: "Felt my lower back round. Can you check?" }] }] }); await __wait(200);
    const t = i.maps.trainings.get("t1"); f.openPosts(t, { rows: t.rows }); await __wait(450);
    const field = document.querySelector("#psChatBar .pc-field"), send = document.getElementById("psChatSend"), ta = document.getElementById("psChatText");
    if (!field || !send || !ta) return { noBar: true };
    const meas = () => { const fb = field.getBoundingClientRect(), sb = send.getBoundingClientRect(); return { field: +fb.height.toFixed(2), top: +(sb.top - fb.top).toFixed(2), foot: +(fb.bottom - sb.bottom).toFixed(2), side: +(fb.right - sb.right).toFixed(2), arrow: [+sb.width.toFixed(1), +sb.height.toFixed(1)], scrolls: ta.scrollHeight > ta.clientHeight + 1 }; };
    const rows = []; let w = "";
    for (let k = 1; k <= 7; k++) { w += (k > 1 ? "\\n" : "") + "Line " + k + " of my answer"; ta.value = w; ta.dispatchEvent(new Event("input")); await __wait(80); rows.push({ lines: k, ...meas() }); }
    ta.value = ""; ta.dispatchEvent(new Event("input")); await __wait(80); const again = meas(); f.closePosts();
    return { rows, again }; })()`), { dark });
