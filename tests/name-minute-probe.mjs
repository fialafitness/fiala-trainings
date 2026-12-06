// Run by name-line-v315.test.js in its own process: the line under a client's name (v315) on the probe's own clock. A client in Tokyo who allowed
// sharing her time zone: the coach's page shows her time, and the line is drawn again at the next minute (her clock moves on); another client's
// page open by then is never painted with hers.
import "./env.js";
let NOW = Date.parse("2026-12-01T18:59:50.000Z"), SEQ = 0; const Q = [];   // 10:59:50 AM in Los Angeles, 3:59:50 AM the next day in Tokyo
globalThis.setTimeout = (fn, ms) => { const id = ++SEQ; Q.push({ id, at: NOW + Math.max(0, ms || 0), fn }); return id; };
globalThis.clearTimeout = (id) => { const i = Q.findIndex((q) => q.id === id); if (i >= 0) Q.splice(i, 1); };
Date.now = () => NOW;
const flush = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
async function advance(ms) { const end = NOW + ms; for (;;) { Q.sort((a, b) => a.at - b.at || a.id - b.id); const q = Q[0]; if (!q || q.at > end) break; Q.shift(); NOW = Math.max(NOW, q.at); try { q.fn(); } catch (_) {} await flush(); } NOW = end; await flush(); }
const { byId } = await import("./env.js");
const app = (await import("../app/main.js")).internals(); const { fns, maps } = app;
const line = () => { if (fns.nameLine) return fns.nameLine();   // (before v316 the line was written as one text: read it back, its parts between the dots)
  const t = String(byId.get("cSub") ? byId.get("cSub").textContent || "" : ""), parts = t ? t.split("\u00a0\u00b7 ").map((x) => x.replace(/\u00a0/g, " ").replace(/\u2011/g, "-")) : [];
  return { parts, kinds: parts.map((x) => (/years? old/.test(x) ? "age" : /\d:\d\d/.test(x) ? "time" : "place")), mine: false }; };
const at = new Date(NOW - 60000).toISOString();
const off = (z) => { const f = new Intl.DateTimeFormat("en-US", { timeZone: z, hour: "numeric", minute: "numeric", hour12: false }); return f.format(new Date(NOW)); };
const zone = ["Asia/Tokyo", "Europe/Paris", "America/New_York"].find((z) => off(z) !== off(Intl.DateTimeFormat().resolvedOptions().timeZone));   // a clock other than this computer's (the line shows her time only then)
const her = { id: "c1", name: "Mia Example", unit: "kg", zone: { zone, at }, choices: { zone: { state: "allow", at, by: "client" } } };
app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts" });
maps.clients.set("c1", her); maps.clients.set("c2", { id: "c2", name: "Leo Example", unit: "lb" });
app.set({ view: { name: "client", id: "c1" } }); fns.render(); await flush();
const out = { zone, at0: line() };
await advance(5000); out.at5 = line();                 // still 3:59
await advance(6000); out.at11 = line();                // past the minute: 4:00
app.set({ view: { name: "client", id: "c2" } }); fns.render(); await flush();
await advance(60000); out.other = line();              // her timer fires on Leo's page: his line stays his
console.log(JSON.stringify(out));
process.exit(0);
