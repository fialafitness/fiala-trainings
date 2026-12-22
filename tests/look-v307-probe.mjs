// Run by look-v307.test.js in its own process. v307 (the audit's visible fixes, each the owner's pick after pictures, 15 Nov 2026) and v308, laid
// out by headless Chrome (chrome-page.js: the real page, its CSS and app code, a made-up client) on a 402-point phone:
// #24/v308 the sign-in, Create account, Change password and New password as labelled rows; #25 the failed save's banner (the page never jumps,
// the bar's red "Couldn't save" while it is scrolled up out of sight, a tap there scrolls up to it); #6 the Monthly report sheet.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  // the accessibility tree's own name and description (what VoiceOver is given), from Chrome's computation
  const ax = async (sel) => {
    const doc = await p.send("DOM.getDocument", { depth: 0 }); const q = await p.send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: sel });
    const nodeId = q.result && q.result.nodeId; if (!nodeId) return null;
    const t = await p.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false }); const n = ((t.result && t.result.nodes) || [])[0];
    return n ? { name: n.name ? n.name.value : null, description: n.description ? n.description.value : null, role: n.role ? n.role.value : null } : null;
  };
  await p.send("DOM.enable"); await p.send("Accessibility.enable");
  // #24 and v308: each page's rows (the page shown alone, as the app shows it)
  const ROWS = `((sec) => { document.querySelectorAll("main > section").forEach((s) => { s.hidden = s.id !== sec; }); const page = document.getElementById(sec); if (!page) return null;
    return [...page.querySelectorAll("ul")].filter((u) => u.querySelector("input:not(.vh)")).map((ul) => ({
      card: __box(ul), bg: getComputedStyle(ul).backgroundColor, radius: getComputedStyle(ul).borderTopLeftRadius, inGroup: !!ul.closest(".sign-group"),
      foot: (() => { const g = ul.closest(".sign-group"), f = g && g.querySelector(".sign-foot"); return f ? { text: f.textContent, box: __box(f), color: getComputedStyle(f).color } : null; })(),
      rows: [...ul.querySelectorAll("li")].filter((li) => li.querySelector("input")).map((li) => { const lab = li.querySelector(".lab"), inp = li.querySelector("input");
        return { li: __box(li), lab: lab ? { text: lab.textContent, box: __box(lab), color: getComputedStyle(lab).color } : null, input: { id: inp.id, box: __box(inp), ph: inp.placeholder, phColor: getComputedStyle(inp, "::placeholder").color, color: getComputedStyle(inp).color } }; }) })); })`;
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  const AXIDS = { vLogin: ["loginEmail", "loginPassword"], vSignup: ["suName", "suEmail", "suPhone", "suPassword", "suPassword2"], vPassword: ["pwNew", "pwNew2"], vRecovery: ["recoveryPassword", "recoveryPassword2"] };
  out.ax = {};
  for (const sec of ["vLogin", "vSignup", "vPassword", "vRecovery"]) { await own(sec, () => p.evalJs(ROWS + "(" + JSON.stringify(sec) + ")")); for (const id of AXIDS[sec]) { try { out.ax[id] = await ax("#" + id); } catch (e) { out.ax[id] = { error: String(e).slice(0, 200) }; } } }   /* each page's boxes as VoiceOver gets them, while that page is shown */
  // #25: a failed save on a long workout page scrolled down: the banner comes and goes, and the page never jumps
  await own("banner", () => p.evalJs(`(async () => { const i = window.__i;
    __seed({ rows: Array.from({ length: 12 }, (_, k) => ({ id: "r" + k, label: String(k + 1), name: "Exercise " + (k + 1) })) }); await __wait(200);
    window.scrollTo(0, 700); await __wait(150);
    const ref = () => { const b = [...document.querySelectorAll("#rows .block")].find((x) => { const r = x.getBoundingClientRect(); return r.top > 100 && r.top < innerHeight - 50; }); return b; };
    const r0 = ref(); const key = r0 && r0.dataset.key, top0 = r0 && r0.getBoundingClientRect().top, y0 = scrollY;
    const refTop = () => { const b = document.querySelector('#rows .block[data-key="' + key + '"]'); return b ? +b.getBoundingClientRect().top.toFixed(1) : null; };
    i.maps.dirty.set("trainings/t1", 1); i.set({ failed: true, failReason: "the server said no" }); i.fns.setStatus(); await __wait(300);
    const b = document.getElementById("saveBanner"), main = document.querySelector("main");
    const shown = { box: __box(b), first: main.firstElementChild === b, role: b.getAttribute("role"), text: b.textContent.replace(/\\s+/g, " ").trim(), icon: __color(getComputedStyle(b.querySelector(".sb-ico")).color) === __color("var(--danger)"), iconBox: __box(b.querySelector(".sb-ico")), button: (() => { const x = b.querySelector("button"); return x ? { text: x.textContent, box: __box(x) } : null; })(), refTop: refTop(), top0: +top0.toFixed(1), scrolledBy: +(scrollY - y0).toFixed(1) };
    await __wait(300); const st = document.getElementById("status");
    const bar = { text: st.textContent, cls: st.className, red: getComputedStyle(st).color === __color("var(--danger)") };
    st.click(); await __wait(1500);
    const hb = document.querySelector("header").getBoundingClientRect().bottom, bb = b.getBoundingClientRect();
    const tapped = { scrollY: scrollY, bannerBelowBar: bb.top >= hb - 1 && bb.bottom <= innerHeight, barAfter: st.textContent };
    window.scrollTo(0, 700); await __wait(200); const r1 = ref(); const key1 = r1 && r1.dataset.key, top1 = r1 && +r1.getBoundingClientRect().top.toFixed(1);
    i.maps.dirty.clear(); i.set({ failed: false }); i.fns.setStatus(); await __wait(300);
    const gone = { hidden: b.hidden, refTop: (() => { const x = document.querySelector('#rows .block[data-key="' + key1 + '"]'); return x ? +x.getBoundingClientRect().top.toFixed(1) : null; })(), top1, bar: st.textContent };
    return { key, shown, bar, tapped, gone }; })()`));
  // #6: the Monthly report sheet, from the client's page
  await own("report", () => p.evalJs(`(async () => { const i = window.__i; __seed({ view: "client" }); await __wait(200);
    const btn = document.getElementById("reportBtn"); if (i.fns.openReport) i.fns.openReport(); else if (btn) btn.click(); await __wait(500);
    const bg = document.getElementById("repSheet"); if (!bg || bg.hidden) return { open: false };
    const sw = document.getElementById("repNotes"), share = document.getElementById("repShare"), no = document.getElementById("repNo"), list = bg.querySelector(".settings-list"), sel = document.getElementById("repMonth");
    const knob = sw ? getComputedStyle(sw, "::after") : null;
    return { open: true, sw: sw ? { box: __box(sw), role: sw.getAttribute("role"), checked: sw.getAttribute("aria-checked"), bg: getComputedStyle(sw).backgroundColor, off: __color("var(--switch-off)"), knob: knob ? { w: knob.width, h: knob.height, bg: knob.backgroundColor } : null } : null,
      share: __box(share), cancel: __box(no), shareText: share && share.textContent, cancelText: no && no.textContent, cancelLabel: no && no.getAttribute("aria-label"), sheetBox: __box(bg.querySelector(".sheet")),
      list: list ? { bg: getComputedStyle(list).backgroundColor, want: __color("var(--sheet-list)"), page: getComputedStyle(bg.firstElementChild).backgroundColor } : null,
      month: sel ? { box: __box(sel.closest(".pop-sel") || sel), color: getComputedStyle(sel.closest(".pop-sel") || sel).color, grey: __color("var(--text-secondary)"), chev: !!(sel.closest(".pop-sel") && sel.closest(".pop-sel").querySelector(".pop-chev")) } : null }; })()`));
  return out;
});
