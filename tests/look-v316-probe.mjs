// Run by look-v316.test.js in its own process: v316's policy links where the owner wanted them (the sign-in, Create account, both views' Settings)
// and the page a second window of the browser shows while Fiala runs in the first ("open in another window", Apple's empty state, measured),
// laid out by headless Chrome (chrome-page.js: the real page, its CSS and app code; the second window opened from the first, same browser).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 400) }; } };
  // each page's links to the two policies: shown, and the file they open is there
  const LINKS = `(async (sec, main) => { const page = document.getElementById(sec); if (!page || page.hidden || !page.getClientRects().length) return { shown: false };
    const as = [...page.querySelectorAll("a[href]")].filter((a) => /privacy\\.html$/.test(a.getAttribute("href")) && a.getClientRects().length);
    const btn = main ? document.getElementById(main) : null;
    return { shown: true, links: await Promise.all(as.map(async (a) => ({ href: a.getAttribute("href"), text: a.textContent.trim(), box: __box(a), status: (await fetch(a.href, { cache: "no-store" })).status }))), btn: __box(btn) }; })`;
  await own("signin", async () => { await p.evalJs(`(() => { const i = window.__i; if (i.fns.showLogin) i.fns.showLogin(); else { document.querySelectorAll("main > section").forEach((s) => { s.hidden = s.id !== "vLogin"; }); } return true; })()`); await p.evalJs("__wait(300)");
    return p.evalJs(LINKS + `("vLogin", "loginBtn")`); });
  await own("signup", async () => { await p.evalJs(`(() => { const b = document.getElementById("createBtn"); if (b) b.click(); return true; })()`); await p.evalJs("__wait(300)");
    return p.evalJs(LINKS + `("vSignup", "suBtn")`); });
  await own("coachSettings", async () => { await p.evalJs(`(async () => { __seed({ view: "clients" }); await __wait(100); window.__i.fns.showSettings(); return true; })()`); await p.evalJs("__wait(300)");
    return p.evalJs(LINKS + `("vSettings", null)`); });
  await own("clientSettings", async () => { await p.evalJs(`(async () => { __seed({ client: true, view: "client" }); await __wait(100); window.__i.fns.showSettings(); return true; })()`); await p.evalJs("__wait(300)");
    return p.evalJs(LINKS + `("vSettings", null)`); });
  await own("clientPrivacy", async () => { await p.evalJs(`(async () => { document.getElementById("mePrivacy").click(); await __wait(400); return true; })()`);   // v374 (the match list): the note about what she shares, with its two links, on her own Privacy page
    return p.evalJs(LINKS + `("vMePrivacy", null)`); });
  // a second window: Fiala stays in the first; the second shows only the empty state
  await own("second", async () => {
    const r = await p.send("Runtime.evaluate", { expression: `(async () => { const w = window.open("/", "_blank"); if (!w) return { opened: false }; window.__w2 = w;
      for (let k = 0; k < 80; k++) { await __wait(100); try { const o = w.document.getElementById("oneWin"); if (w.document.readyState === "complete" && o && !o.hidden) break; } catch (_) {} }
      const d = w.document, ow = d.getElementById("oneWin"), cs = (e) => w.getComputedStyle(e), box = (e) => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: +r.left.toFixed(1), y: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), b: +r.bottom.toFixed(1), r: +r.right.toFixed(1) }; };
      const col = (v) => { const s = d.createElement("span"); s.style.color = v; d.body.append(s); const c = cs(s).color; s.remove(); return c; };
      if (!ow || ow.hidden) return { opened: true, shown: false };
      const glyph = ow.querySelector(".ow-glyph"), h1 = ow.querySelector("h1"), line = ow.querySelector(".ow-line"), act = ow.querySelector(".ow-act button, .ow-act");
      return { opened: true, shown: true, vw: w.innerWidth, glyph: { box: box(glyph), color: glyph ? cs(glyph).color : null }, chev: col("var(--pop-chev)"), title: { text: h1.textContent.trim(), box: box(h1), size: cs(h1).fontSize, weight: cs(h1).fontWeight, align: cs(h1).textAlign },
        line: { box: box(line), color: cs(line).color, grey: col("var(--text-secondary)") }, act: { text: act ? act.textContent.trim() : null, box: box(act) },
        page: ["main", "#dock", ".sheet-bg"].map((sel) => [...d.querySelectorAll(sel)].some((e) => e.getClientRects().length && cs(e).display !== "none")) }; })()`, awaitPromise: true, returnByValue: true, userGesture: true });
    return r.result && r.result.result ? r.result.result.value : { error: JSON.stringify(r).slice(0, 300) }; });
  return out;
});
