// v384: a first launch with jsDelivr out of reach, on the real page in headless Chrome (chrome-page.js), run by lib-local.test.js in a process of its own.
// Every address but the page's own is refused (jsDelivr's among them). The page loads the sign-in library from its own address (`lib: true`), and a
// stand-in for the server answers the library's requests to Supabase inside the page (window.fetch, set before the page's own scripts; the real
// library makes every request): a password sign-in of a made-up client, the role check, her data with today's workout "Lower Body A", the four
// exercise lists. A robot finger signs in the moment the sign-in page is up. Prints whether the library loaded, the sign-in page came, she was
// signed in and her workout was drawn, and the requests the library made. Made-up people only.
import { runScene } from "./chrome-page.js";
const STAND_IN = `(() => {
  const real = window.fetch.bind(window), calls = window.__calls = [];
  const iso = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_");
  const now = Math.floor(Date.now() / 1000), uid = "00000000-0000-4000-8000-00000000a001", email = "jane@example.com";
  const user = { id: uid, aud: "authenticated", role: "authenticated", email, email_confirmed_at: "2026-11-01T10:00:00Z", app_metadata: { provider: "email" }, user_metadata: {}, identities: [], created_at: "2026-11-01T10:00:00Z" };
  const session = { access_token: b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: uid, email, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now }) + ".c3RhbmQtaW4", token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: "made-up-refresh", user };
  const row = (id, name) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
  const data = { clients: [{ id: "c-jane", data: { name: "Jane Testperson", email, unit: "lb" } }], trainings: [{ id: "t1", data: { clientId: "c-jane", title: "Lower Body A", date: iso(0), createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r1", "Back squat")] } }] };
  const answer = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  window.fetch = async (input, init) => {
    const url = String((input && input.url) || input);
    if (!/\\.supabase\\.co\\//.test(url)) return real(input, init);
    const p = url.replace(/^https:\\/\\/[^/]+/, ""), method = (init && init.method) || "GET"; calls.push(method + " " + p.split("?")[0]);
    if (p.startsWith("/auth/v1/token")) { const b = JSON.parse((init && init.body) || "{}"); return b.email === email && b.password === "made-up-pass-1" ? answer(200, session) : answer(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" }); }
    if (p.startsWith("/auth/v1/user")) return answer(200, user);
    if (p.startsWith("/auth/v1/logout")) return answer(204);
    if (p.startsWith("/rest/v1/rpc/client_my_data")) return answer(200, data);
    if (p.startsWith("/rest/v1/rpc/client_my_stamp")) return answer(200, "stamp-1");
    if (p.startsWith("/rest/v1/rpc/")) return answer(404, { code: "PGRST202", message: "Could not find the function" });
    if (p.startsWith("/rest/v1/")) return answer(200, []);
    return answer(404, { message: "not found" });
  };
})();`;
await runScene(async (p) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const st = `(() => { const s = document.querySelector('script[src*="supabase"]'), l = document.getElementById("vLogin");
    return { lib: !!(window.supabase && window.supabase.createClient), src: s ? s.getAttribute("src") : null, sri: s ? s.getAttribute("integrity") : null, signInPage: !!l && !l.hidden && l.getClientRects().length > 0,
      outside: performance.getEntriesByType("resource").map((e) => e.name).filter((n) => !n.startsWith(location.origin) && !/supabase\\.co/.test(n)) }; })()`;
  const before = await p.evalJs(st);
  if (!before.signInPage) return { before };
  await p.evalJs(`(() => { document.getElementById("loginEmail").value = "jane@example.com"; document.getElementById("loginPassword").value = "made-up-pass-1"; document.getElementById("loginBtn").click(); return true; })()`);
  let after = null;
  for (let i = 0; i < 100; i++) {
    await sleep(100);
    after = await p.evalJs(`(() => { const g = window.__i.get(), x = document.evaluate("//body//*[text()[contains(., 'Lower Body A')]]", document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      let shown = false; for (let k = 0; k < x.snapshotLength; k++) { const r = x.snapshotItem(k).getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0) shown = true; }
      return { signedIn: g.signedIn, clientMode: g.clientMode, me: g.myClientId, shown, calls: window.__calls.slice() }; })()`);
    if (after.shown) break;
  }
  return { before, after };
}, { lib: true, init: STAND_IN });
