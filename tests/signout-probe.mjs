// Run by signout-local.test.js in its own process. v303 (the audit of 15 Nov 2026, its #7): Sign out ends this device's session only (the
// library's sign-out with scope "local"): a bare sign-out ends the account's sessions on every device, his iPad and her other phone signed out
// with work still waiting there. The real Sign out button's own handler (its listener kept here) for the coach and for a client, on the
// tests' stand-in server, with what the library is asked recorded.
import { byId, el } from "./env.js";
import { makeSupabase } from "./fake-supabase.js";
const H = {}; const btn = el("button"); btn.addEventListener = (t, fn) => { (H[t] ||= []).push(fn); }; byId.set("signout", btn);   // the Sign out button, its listener kept
const app = (await import("../app/main.js")).internals();
const { fns, maps } = app;
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const out = {};
for (const client of [false, true]) {
  const sb = makeSupabase(), calls = []; sb.auth.signOut = async (o) => { calls.push(o === undefined ? "nothing" : o); return { error: null }; };
  app.reset(); localStorage.clear();
  app.set({ sb, signedIn: true, clientMode: client, myClientId: client ? "c1" : null, backend: client ? fns.clientBackend : fns.cloudBackend, sessionEmail: client ? "jane@example.com" : "coach@example.com", view: { name: "clients" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", email: "jane@example.com" });
  for (const fn of H.click || []) fn({ type: "click", detail: 1 });
  await settle(); await tick(50);
  out[client ? "client" : "coach"] = { calls, signedIn: app.get().signedIn };
}
console.log(JSON.stringify(out));
process.exit(0);
