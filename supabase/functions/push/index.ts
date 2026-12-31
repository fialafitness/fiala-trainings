// @ts-nocheck   (plain JavaScript: no type checks, so the dashboard's editor marks nothing in red; check round 3)
// The push function (v398, step 1 of phone alerts: the owner's "Yes" of 23 Dec 2026 to "the Notifications pages ... plus one test alert to
// your iPhone"; the coach's own alerts since: his "Build mine first" of 28 Dec 2026; the clients' since the "Build them" of 29 Dec 2026). It
// runs on Supabase (Edge Functions, Deno), deployed by hand from the dashboard (see CLAUDE.md, Phone alerts); its one secret,
// VAPID_PRIVATE_KEY, is set there and never written anywhere in this repo. Plain JavaScript in a .ts file, so the tests run the very same file
// in Node. It answers two kinds of request.
//
// POST { kind: "deliver", key } from the database itself (supabase/alerts.sql), as an alert is due: with that key, which works once, it reads
// what is due, each alert with the addresses it goes to (push_take2: the coach's own to the coach's devices, a client's to that client's
// alone), sends each to its devices, a device's one after the other, and says how it went (push_done): sent, a push service down or too busy
// (that device again later), an address gone (dropped). A database without the clients' alerts yet has push_take, the coach's alone.
//
// POST { kind: "test", endpoint, delay, id } with a sign-in's own token: one test alert to the device whose address the app sent, when it is
// one of the devices that sign-in allowed alerts on (push_mine in supabase/push.sql, read with that same token, so only its own; once in 5
// seconds), sent `delay` ms after the answer (5 s from the app: time to lock the phone first), carrying the app's own number for it (`id`),
// locked for that device alone (Web Push message encryption, RFC 8291: aes128gcm) and signed with the app's key (VAPID, RFC 8292). A push
// service that says the address is gone (404, 410, or Apple's 400 BadWebPushToken) has it dropped (push_drop). Asked as "test2", as the app
// does since it has the coach's own alerts, it first looks that their rules are in the database too (alerts.sql); an older copy of this file
// refuses that kind. (A test that comes says that the rules are there and that this device rings; that the database's own call gets in, only a
// client's real note shows.) Nothing is kept here but the signature, an hour at most; nothing is sent anywhere but a push service the app knows.

export const PUBLIC_KEY = "BFZ7KnzIWD0RThxSK2kF2gW6yvEaewDtXvo3Mw6ydp3SVZlahXp2qc2NhawwCB32hHA9s2bsC5EkmKv1NJUVzLQ";   // also in app/main.js (PUSH_KEY)
export const SUBJECT = "https://app.fialafitness.com";   // who sends: the push services' contact for this app
export const HOSTS = /^https:\/\/([a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\/[!-~]+$/;   // as push_ok in push.sql
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400" };
const enc = new TextEncoder();
export const SEND_WAIT = 10000;   // the longest wait for a push service or the database: Apple's held a request it would not take with no answer at all (measured 24 Dec 2026)
export const CALL_WAIT = 14000;   // the whole call answers within this, under the app's 20 s (check round 1, A2: a slow read, send and drop added up to 30)
export const DELIVER_WAIT = 90000;   // a call sends alerts for this long at most, what is left then goes with a later one: the database gives out anew what a call has held for two minutes
const until = (ms) => (typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
const hostOf = (url) => { try { return new URL(url).host; } catch (_) { return "?"; } };
const SIGNED = new Map();   // one signature an hour for each push service (check round 2, C2: Apple's page, read 24 Dec 2026, "Don't refresh your JWT more frequently than once per hour")

export const b64u = (bytes) => { let s = ""; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const unb64u = (text) => { const t = String(text || "").replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(t + "=".repeat((4 - (t.length % 4)) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
const cat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const hmac = async (key, data) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), data));

// RFC 8291 (with RFC 8188's aes128gcm): the payload locked for one device, whose public key (p256dh) and secret (auth) it gave when it
// allowed alerts. `fixed` ({ keys, salt }) stands in for the fresh key pair and salt only in the tests (the RFC's own worked example).
export async function encrypt(payload, p256dh, authSecret, fixed = null) {
  let ua, auth; try { ua = unb64u(p256dh); auth = unb64u(authSecret); } catch (_) { throw new Error("bad keys"); }
  if (ua.length !== 65 || ua[0] !== 4 || auth.length !== 16) throw new Error("bad keys");
  const as = fixed && fixed.keys ? fixed.keys : await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", ua, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, as.privateKey, 256));
  const ikm = await hmac(await hmac(auth, ecdh), cat(enc.encode("WebPush: info\0"), ua, asPub, Uint8Array.of(1)));
  const salt = fixed && fixed.salt ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode("Content-Encoding: aes128gcm\0"), Uint8Array.of(1)))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode("Content-Encoding: nonce\0"), Uint8Array.of(1)))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, key, cat(enc.encode(payload), Uint8Array.of(2))));
  const head = new Uint8Array(86); head.set(salt, 0); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65; head.set(asPub, 21);   // salt, record size, the key's length, the key
  return cat(head, sealed);
}

// the secret as the owner pasted it: spaces, quotes or the whole key file round it are forgiven (check round 1, A1)
export const cleanKey = (text) => {
  let t = String(text || "").trim().replace(/^["']+|["']+$/g, "").trim();
  if (t.startsWith("{")) { try { const o = JSON.parse(t); t = String((o && (o.privateKey || o.d)) || ""); } catch (_) { t = ""; } }
  return t.replace(/\s+/g, "");   // a key has no spaces: one wrapped over two lines is put back together
};
// whether the private half set on Supabase is the app's public key's own: a fixed message signed with the one, checked with the other
// (check round 1, A1: a wrong secret made every device "failed", and the app told him to turn Allow Notifications off and on, which never helps)
export async function keyOk(privateD, publicKey = PUBLIC_KEY) {
  try {
    const pub = unb64u(publicKey), msg = enc.encode("fiala");
    const sk = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: privateD, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    const vk = await crypto.subtle.importKey("raw", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, vk, await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, sk, msg), msg);
  } catch (_) { return false; }
}

// RFC 8292: the app's signature on a request to one push service (its origin), good for 12 hours
export async function vapid(endpoint, privateD, now = Date.now(), publicKey = PUBLIC_KEY, subject = SUBJECT) {
  const pub = unb64u(publicKey);
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: privateD, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + claims));
  return "vapid t=" + head + "." + claims + "." + b64u(sig) + ", k=" + publicKey;
}

// the signature for a push service's origin, kept and used again for an hour (it is good for 12): a function kept warm signs once an hour
export async function vapidFor(endpoint, privateD, publicKey = PUBLIC_KEY, now = Date.now()) {
  const k = new URL(endpoint).origin + "|" + publicKey + "|" + privateD, kept = SIGNED.get(k);
  if (kept && now >= kept.at && now - kept.at < 3600000) return kept.head;
  const head = await vapid(endpoint, privateD, now, publicKey); SIGNED.set(k, { head, at: now }); return head;
}

// one alert to one device: { status, gone } (gone: the push service no longer knows the address, or Apple's says it never was one:
// 400 BadWebPushToken, measured 24 Dec 2026, so a made-up address is dropped at its first send). A push service's redirect is never
// followed: the alert goes to the address the device gave and nowhere else (check round 1, A3).
export async function sendOne(sub, message, privateD, net = fetch, ttl = 300, publicKey = PUBLIC_KEY, wait = SEND_WAIT) {
  if (!sub || !HOSTS.test(String(sub.endpoint || ""))) return { status: 0, gone: false, bad: true };
  let body; try { body = await encrypt(JSON.stringify(message), sub.p256dh, sub.auth); } catch (_) { return { status: 0, gone: true, keys: true }; }   // keys that can never lock an alert: dropped as a gone address (check round 3, E2: they read as a silent push service)
  const res = await net(sub.endpoint, { method: "POST", redirect: "manual", body, headers: { Authorization: await vapidFor(sub.endpoint, privateD, publicKey), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(ttl), Urgency: "high" }, signal: until(wait) });
  let gone = res.status === 404 || res.status === 410;
  if (res.status === 400 && /\.push\.apple\.com$/.test(hostOf(sub.endpoint))) { try { const j = await res.json(); gone = !!j && j.reason === "BadWebPushToken"; } catch (_) {} }
  return { status: res.status, gone };
}

export const TEST = { title: "Test Alert", body: "Alerts from Fiala work on this device.", url: "./" };   // no tag: a second test while the first still shows comes as an alert of its own, with its sound (check round 1, A5)

// ---------- the alerts the server sends by itself ----------
export const ALERT_TTL = 86400;   // a phone that is off gets it for a day, or for as long as the database says it is worth showing (a reminder: until the workout starts); the app keeps the rest anyway
const text = (v) => String(v == null ? "" : v).trim();
const cut = (s, n) => { const c = [...s]; return c.length > n ? c.slice(0, n - 1).join("").trimEnd() + "\u2026" : s; };   // by whole characters: a lock screen shows a few lines, and a push carries 4 KB at most
// an exercise's name and a reason as the app shows them (Apple's capitals, the owner's rule of 30 Dec 2026: "Dumbbell Bench Press", "No Time"). The records keep
// them as they were typed. These are the app's own lines, `titled` of app/util.js and `reasonText` of app/model.js, letter for letter, because this file stands
// alone on Supabase: change them there and here together (alerts.test.js compares the two)
const LITTLE = /^(?:a|an|the|and|but|or|nor|for|so|yet|as|to|of|in|on|at|by|from|with|into|onto|over|off|per|via|vs|n|w|x)$/, UNITS = /^(?:min|sec|s|m|km|cm|mm|ft|kg|lbs?)$/, SHORT = /^(?:db|bb|kb|ez|rdl|trx|ghd)$/i;
export const titled = (text) => { const s = String(text == null ? "" : text); return s.replace(/[\p{L}\d][\p{L}\p{M}\d'\u2019.]*/gu, (w, at) => {
  if (SHORT.test(w)) return w.toUpperCase();
  if (!/^\p{Ll}/u.test(w) || /\p{Lu}/u.test(w)) return w;
  const was = s.slice(0, at), next = s.slice(at + w.length), c = w[0].toUpperCase(), up = c[0] + c.slice(1).toLowerCase() + w.slice(1);   // (a letter that becomes two, as a pasted "fl" in one: "Flat")
  if (UNITS.test(w) && /\d\s?$/.test(was)) return w;
  if (!LITTLE.test(w)) return up;
  if (w === "w" && next[0] === "/") return w;
  if (/[\p{L}\d]-$/u.test(was)) return next[0] === "-" ? w : up;   // "Stir-the-Pot", but "Bent-Over"
  if (next[0] === "-" || /(?:^|[(\[,;:/+&\u00b7\u2013\u2014"\u201c]|\s-)\s*$/.test(was) || /^\s*(?:$|[)\],;:/+&\u00b7\u2013\u2014"\u201d?!]|-\s)/.test(next)) return up;
  return (/^(?:in|on|over|off)$/.test(w) && /^\s+(?:and|or|with|to|for|of|from|at|into)\s/.test(next)) || (w === "over" && /\bbent\s$/i.test(was)) ? up : w;
}); };
const REASON_SHOWN = new Map([["No time", "No Time"], ["Rest day", "Rest Day"], ["Short on time", "Short on Time"]]);
export const reasonText = (r) => { const s = String(r || "").trim(); return REASON_SHOWN.get(s) || s; };
const setsDone = (r) => { const n = parseInt(r && r.setsDone, 10); return Number.isFinite(n) ? Math.min(20, Math.max(0, n)) : (r && r.done ? 20 : 0); };   // as doneCount in app/model.js
// the day and the time in American words: what a phone's older worker shows. The app's own worker writes them anew as that phone writes a day and a time (`when`)
const daysOff = (d, today) => Math.round((Date.parse(d + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 864e5);   // how many days from today; no number when either is none
const dayWords = (d, today) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); if (!m) return ""; const now = new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", year: "numeric" }); return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], 12)).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", ...(m[1] === now || Math.abs(daysOff(d, today)) < 300 ? {} : { year: "numeric" }) }); };   // (to a client, with today given: "Fri, Jan 1" three days ahead needs no year)
const timeWords = (t) => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t || ""); return m ? ((+m[1] + 11) % 12) + 1 + ":" + m[2] + (+m[1] < 12 ? " AM" : " PM") : ""; };
// a body with a day, a time or both in it (`when`), written out in American words: a the words before, d the day, t the time, z what stands for a
// time taken off; n: a day that is today or tomorrow says so (1 "Today", 2 "today", inside a sentence); s and e: from one day to another ("Dec 31
// to Jan 23"; no d then, so a worker that knows no such pair leaves these words as they are); a reminder also carries its title's own: h the words
// before how long is left, m the moment the workout starts by the clock the server goes by, l the minutes before it that were asked for, o the
// workout's own day and time, for a phone whose clock is another since (home from a trip: check round 2)
const whenBody = (w, today) => {
  const off = w.n ? daysOff(w.d, today) : NaN, near = off === 0 ? "Today" : off === 1 ? "Tomorrow" : "", t = timeWords(w.t), short = (d) => dayWords(d, today).replace(/^\w+, /, "");
  if (w.e) return w.a + short(w.s) + " to " + short(w.e);
  return w.a + (!w.d ? t : (near ? (w.n === 2 ? near.toLowerCase() : near) : dayWords(w.d, w.n ? today : "")) + (t ? " at " + t : w.z || ""));
};

// one alert as the phone gets it: the client's name, what happened in the Inbox's own words (ibWords in app/main.js: tests compare the two),
// its own name (a repeat takes the first one's place), and what a tap opens
export function alertOf(a) {
  const title = text(a.title) || "Workout", ex = titled(text(a.exercise)) || "Exercise", said = text(a.text), open = { k: a.kind, c: a.client, t: a.training, r: a.row, p: a.post };
  let body = "", when = null;
  if (a.kind === "done") { const rows = (Array.isArray(a.rows) ? a.rows : []).filter(Boolean), n = rows.filter((r) => r.done && (setsDone(r) > 0 || (Array.isArray(r.repsDone) ? r.repsDone : []).some((v) => text(v)))).length; body = "Finished " + title + " \u00b7 " + n + " of " + rows.length + (rows.length === 1 ? " exercise" : " exercises"); }
  else if (a.kind === "skip") body = "Skipped " + title + (text(a.reason) ? " \u00b7 " + reasonText(a.reason) : "");
  else if (a.kind === "move") { when = { a: "Moved " + title + " \u00b7 to ", d: text(a.date), t: timeWords(a.time) ? a.time : "", z: a.had && !timeWords(a.time) ? ", no time" : "" }; body = whenBody(when); }
  else if (a.kind === "note") { const what = !a.media ? "Note" : a.media === "jpg" ? "Picture" : "Video"; body = (a.gym ? "Gym " + what.toLowerCase() : what + " on " + ex) + (said ? ": " + said : ""); }
  else if (a.kind === "health") body = "Updated Health & Safety";   // never what: it may stand on a locked phone
  else return null;
  return { title: text(a.name) || "Client", body: cut(body, 300), tag: a.event, open: JSON.parse(JSON.stringify(open)), ...(when ? { when } : {}) };
}
// how long is left before a workout: the alert's own lead when it goes in time ("in 1 Hour", "Tomorrow", "Now"), else what is really left, from
// three hours up in hours alone. The app's worker says it anew as the alert shows, by the very same lines (leadWords in sw.js): a phone that was
// off, or had no signal, gets it late
const leadWords = (left, lead, tomorrow) => {
  const l = Number(lead) || 0, real = Math.max(0, Math.round(Number(left) || 0)), near = Math.abs(real - l) <= 2 ? l : real, m = near < 180 ? near : Math.round(near / 60) * 60, h = Math.floor(m / 60), r = m % 60, of = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  return l === 1440 && tomorrow ? "Tomorrow" : m < 1 ? "Now" : "in " + [h ? of(h, "Hour") : "", r ? of(r, "Minute") : ""].filter(Boolean).join(" ");
};
const COACH = "Michal";                                              // the one coach, by the first name the app itself uses
// one alert to a client as the phone gets it: the words of the pictures of 23 to 29 Dec 2026, its title with Apple's capitals since 30 Dec 2026 (the
// owner's "Fix everything everywhere"; a question put to the client, "Did you finish Upper Body?", stays a sentence, as on the app's own cards). What the coach did comes from the coach by name, as a message would;
// what the clock brings says what it is. c: whose it is, so a phone since signed in to another account opens nothing of it;
// d: the day a new or moved workout is on, so a phone that still holds the old one waits for its own sync
export function herAlertOf(a) {
  const title = text(a.title), open = { k: a.kind, c: a.client, t: a.training, r: a.row, p: a.post, d: ["new", "shift"].includes(a.kind) ? a.date : undefined }, n = Number(a.n) || 0; let head = COACH, body = "", when = null;
  if (a.kind === "soon") {
    const what = (a.person ? "Session with " + COACH : "Workout") + " "; head = what + leadWords(a.left, a.lead, daysOff(text(a.date), text(a.today)) === 1);
    when = a.person ? { a: (title ? title + " \u00b7 " : "") + (a.virtual ? "Virtual" : "In Person") + " \u00b7 ", d: "", t: text(a.time), z: "" } : { a: (title || "Workout") + " \u00b7 ", d: text(a.date), t: text(a.time), z: "", n: 1 };
    if (Number(a.starts) > 0) Object.assign(when, { h: what, m: Number(a.starts), l: Number(a.lead) || 0, o: text(a.date) + "T" + text(a.time) });
  } else if (a.kind === "left") {
    const of = Number(a.of) || 0; head = "Did you finish " + (title || "your workout") + "?"; body = (n >= of && of > 2 ? "All " + of : n + " of " + of) + (of === 1 ? " set" : " sets") + " done";
  } else if (a.kind === "new") {
    const days = text(a.last) && a.last !== a.date, many = "Added " + n + " workouts \u00b7 ";
    when = n === 1 ? { a: "Added " + (title || "a workout") + " \u00b7 ", d: text(a.date), t: timeWords(a.time) ? a.time : "", z: "", n: 1 } : days ? { a: many, d: "", t: "", z: "", s: text(a.date), e: a.last } : { a: many, d: text(a.date), t: "", z: "", n: 1 };
  } else if (a.kind === "shift") {
    if (n === 1) when = { a: "Moved " + (title || "a workout") + " \u00b7 to ", d: text(a.date), t: timeWords(a.time) ? a.time : "", z: a.had && !timeWords(a.time) ? ", no time" : "", n: 2 }; else body = "Moved " + n + " workouts";
  } else if (a.kind === "say") {
    const what = !a.media ? "Note" : a.media === "jpg" ? "Picture" : "Video", said = text(a.text); body = (a.gym ? "Gym " + what.toLowerCase() : what + " on " + (titled(text(a.exercise)) || "Exercise")) + (said ? ": " + said : "");
  } else if (a.kind === "pack") {
    const next = a.renew ? "The next one starts by itself." : "Message " + COACH + " about the next one.", days = n + (n === 1 ? " Day" : " Days");
    if (a.k === "s") { head = n + (n === 1 ? " Session Left" : " Sessions Left"); body = "Your package is almost used up. " + next; }
    else if (a.renew) { head = "Package Renews " + (n <= 1 ? "Tomorrow" : "in " + days); body = next; }
    else { head = n <= 1 ? "Package Ends Today" : days + " Left"; body = (n <= 1 ? "" : "Your package is almost over. ") + next; }
  } else return null;
  if (when) body = whenBody(when, text(a.today));
  return { title: head, body: cut(body, 300), tag: a.event, open: JSON.parse(JSON.stringify(open)), ...(when ? { when } : {}) };
}
const HERS = ["soon", "left", "new", "shift", "say", "pack"];
// what is due, as alerts: a client's skips (or moves) made in one go are one alert, whose tap opens that client's page. Each goes to the
// addresses the database gave with it (to), for as long as it says (ttl); all: from a database without the clients' alerts, whose every device
// is the coach's. One with no addresses of its own goes nowhere
export function gather(list, all = false) {
  const out = [], by = new Map();
  for (const a of list) {
    const hers = HERS.includes(a.kind), to = all ? (hers ? [] : null) : Array.isArray(a.to) ? a.to : [], ttl = Math.min(ALERT_TTL, Math.max(60, Number(a.ttl) || ALERT_TTL));
    let m = null; try { m = hers ? herAlertOf(a) : alertOf(a); } catch (_) { console.error("push: one alert could not be worded"); } if (!m) { out.push({ events: [a.event], todo: null, message: null, to: [], ttl }); continue; }
    const todo = Array.isArray(a.todo) ? a.todo : null, k = a.kind === "skip" || a.kind === "move" ? [a.kind, a.client, JSON.stringify(todo)].join("|") : "", g = k && by.get(k);
    if (g) { g.events.push(a.event); const w = g.message; w.body = (a.kind === "skip" ? "Skipped " : "Moved ") + g.events.length + " workouts"; w.open = { k: "client", c: a.client }; delete w.when; continue; }
    const one = { events: [a.event], todo, message: m, to, ttl }; out.push(one); if (k) by.set(k, one);
  }
  return out;
}
async function deliver(key, { base, apikey, d, pub, net, wait, end }) {
  const rpc = (name, args) => net(base + "/rest/v1/rpc/" + name, { method: "POST", redirect: "manual", headers: { apikey, "Content-Type": "application/json" }, body: JSON.stringify(args), signal: until(wait) });   // no one's token: the key is what lets it in
  const out = { alerts: 0, devices: 0, sent: 0, busy: 0, gone: 0, refused: 0 };
  let got = null, all = false;
  try {
    let r = await rpc("push_take2", { p_key: key }); if (r.status === 404) { all = true; r = await rpc("push_take", { p_key: key }); }   // not there: alerts.sql from before the clients' alerts
    if (r.ok) got = await r.json(); else console.error("push: push_take answered " + r.status);
  } catch (_) { console.error("push: push_take answered nothing"); }
  if (!got || !Array.isArray(got.alerts)) return { ...out, error: "take" };
  const list = gather(got.alerts, all), devices = Array.isArray(got.devices) ? got.devices : [], again = new Map(list.map((a) => [a, []])), gone = [];
  out.alerts = list.length; out.devices = devices.length; if (!list.length) return out;
  await Promise.all(devices.map(async (dev) => {   // every device at once, each its own alerts in order
    let busy = false;
    for (const a of list) {
      if (!a.message || (a.to && !a.to.includes(dev.endpoint)) || (a.todo && !a.todo.includes(dev.endpoint))) continue;   // another's, or one this device has already
      if (busy || Date.now() > end) { again.get(a).push(dev.endpoint); out.busy++; continue; }   // its push service silent or too busy a moment ago, or this call long enough under way: the rest later too
      let o = null; try { o = await sendOne(dev, a.message, d, net, a.ttl, pub, wait); } catch (e) { o = { status: 0, gone: false, late: /^(Timeout|Abort)Error$/.test(String(e && e.name)) }; }
      const st = o.status;
      if (st >= 200 && st < 300) out.sent++;
      else if (o.gone) { gone.push(dev.endpoint); out.gone++; if (o.keys) console.error("push: " + hostOf(dev.endpoint) + " keys unusable"); return; }
      else { console.error("push: " + hostOf(dev.endpoint) + " answered " + (st || "nothing")); if (!o.bad && (st === 0 || st === 429 || st >= 500)) { busy = true; if (!(o.late && a.todo)) again.get(a).push(dev.endpoint); out.busy++; } else out.refused++; }   // refused (the signature, a bad request): the same again would be refused too. late: taken without an answer in time, so it may have rung: sent a second time, never a third (todo: it is out for the second time at least)
    }
  }));
  try { const r = await rpc("push_done", { p_key: key, p_sent: [...again].flatMap(([a, eps]) => a.events.map((event) => ({ event, again: eps }))), p_gone: gone }); if (!r.ok) console.error("push: push_done answered " + r.status); } catch (_) { console.error("push: push_done answered nothing"); }   // unsaid, the database gives them out again two minutes later: the same alerts by the same names
  console.log("push: " + JSON.stringify(out));   // counts alone, for the dashboard's logs
  return out;
}

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

export async function handle(req, env = (k) => Deno.env.get(k), net = fetch) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const base = env("SUPABASE_URL"), d = cleanKey(env("VAPID_PRIVATE_KEY")), pub = env("VAPID_PUBLIC_KEY") || PUBLIC_KEY, auth = req.headers.get("authorization") || "";   // (the public key's own secret is optional: the tests' made-up pair)
  const apikey = req.headers.get("apikey") || env("SUPABASE_ANON_KEY") || "";
  if (!base || !d) { console.error(!base ? "push: SUPABASE_URL is not set" : env("VAPID_PRIVATE_KEY") ? "push: the secret VAPID_PRIVATE_KEY could not be read as a key" : "push: the secret VAPID_PRIVATE_KEY is not set"); return json({ error: "not set up", why: base ? "secret" : "url" }, 503); }   // never the value (check round 2, C3); which step, for the app's words (round 4, H5)
  let body = null; try { body = await req.json(); } catch (_) {}
  const own = !!body && body.kind === "deliver";                    // the database's own call: no sign-in, a key that works once (push_take refuses any other)
  if (own && !/^[0-9a-f]{64}$/.test(String(body.key || ""))) return json({ error: "unknown", clients: true, names: true }, 400);   // clients: this copy knows the clients' alerts; names: it says a name as the app shows it (the check after a deploy asks so)
  if (!own && !/^Bearer \S+$/.test(auth)) return json({ error: "not signed in" }, 401);
  if (!(await keyOk(d, pub))) { console.error("push: the secret VAPID_PRIVATE_KEY is not the private half of the app's key"); return json({ error: "not set up", why: "secret" }, 503); }   // the whole secret before the request's body, so the app's look (any other kind, answered 400 below) hears of a wrong one too (check round 16, AG1: it answered 400, and the app ordered a lock for an alert that could not come)
  if (own) {                                                        // answered at once: the database waits 5 seconds at most, a push service may take longer
    const work = deliver(body.key, { base, apikey, d, pub, net, wait: Number(env("PUSH_WAIT_MS")) || SEND_WAIT, end: Date.now() + (Number(env("PUSH_DELIVER_MS")) || DELIVER_WAIT) });
    if (typeof EdgeRuntime !== "undefined" && EdgeRuntime && typeof EdgeRuntime.waitUntil === "function") { EdgeRuntime.waitUntil(work); return json({ taken: true }); }
    return json(await work);                                        // no background here (the tests' Node)
  }
  if (!body || (body.kind !== "test" && body.kind !== "test2") || typeof body.endpoint !== "string" || !body.endpoint) return json({ error: "unknown" }, 400);   // the device that asks names itself (check round 2, C1: with no address it sent to every device)
  const wait = Number(env("PUSH_WAIT_MS")) || SEND_WAIT, end = Date.now() + (Number(env("PUSH_CALL_MS")) || CALL_WAIT);   // (shorter only in the tests)
  const left = () => Math.max(1, Math.min(wait, end - Date.now()));
  const rpc = (name, args) => net(base + "/rest/v1/rpc/" + name, { method: "POST", redirect: "manual", headers: { Authorization: auth, apikey, "Content-Type": "application/json" }, body: JSON.stringify(args), signal: until(left()) });
  let r = null; try { r = await rpc("push_mine", {}); } catch (_) { return json({ error: "read" }, 504); }
  if (r.status === 401 || r.status === 403) return json({ error: "not signed in" }, 401);
  if (!r.ok) { let e = {}; try { e = (await r.json()) || {}; } catch (_) {} if (String(e.message || "") === "too soon") return json({ error: "too soon" }, 429); if (e.code === "PGRST202") { console.error("push: push_mine is not there: push.sql has not been run"); return json({ error: "not set up", why: "rules" }, 503); } return json({ error: "read " + r.status }, 502); }   // push_mine: one test in 5 seconds; not there at all: push.sql not run (round 4, H5)
  let subs = []; try { subs = (await r.json()) || []; } catch (_) { return json({ error: "read" }, 504); }
  const id = typeof body.id === "string" && /^[A-Za-z0-9-]{1,40}$/.test(body.id) ? body.id : "", msg = id ? { ...TEST, test: id } : TEST;   // the test's own number, for the worker to note as it shows the alert (check round 5, J1, K1)
  const sub = subs.find((x) => x && x.endpoint === body.endpoint), res = { devices: subs.length, here: !!sub, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0 };   // the device that asked, if it is this sign-in's own
  if (!sub) return json(res);
  if (body.kind === "test2") {                                      // the rules of the coach's own alerts: push_take refuses a key that is none, and changes nothing
    let t = null; try { t = await net(base + "/rest/v1/rpc/push_take", { method: "POST", redirect: "manual", headers: { apikey, "Content-Type": "application/json" }, body: JSON.stringify({ p_key: "" }), signal: until(left()) }); } catch (_) {}
    if (t && t.status === 404) { console.error("push: push_take is not there: alerts.sql has not been run"); return json({ error: "not set up", why: "alerts" }, 503); }
  }
  const delay = Math.max(0, Math.min(10000, Number(body.delay) || 0)), later = typeof EdgeRuntime !== "undefined" && EdgeRuntime && typeof EdgeRuntime.waitUntil === "function";
  if (delay && later) {                                             // answered now, sent `delay` ms later while the function keeps running (Supabase's EdgeRuntime.waitUntil, its docs read 24 Dec 2026): the phone locked by then
    EdgeRuntime.waitUntil((async () => {
      await new Promise((r) => setTimeout(r, delay));
      let o = null; try { o = await sendOne(sub, msg, d, net, 300, pub, wait); } catch (_) { o = { status: 0, gone: false }; }
      if (o.gone) { if (o.keys) console.error("push: " + hostOf(sub.endpoint) + " keys unusable"); try { await net(base + "/rest/v1/rpc/push_drop", { method: "POST", redirect: "manual", headers: { Authorization: auth, apikey, "Content-Type": "application/json" }, body: JSON.stringify({ p_endpoint: sub.endpoint }), signal: until(wait) }); } catch (_) {} }
      else if (!(o.status >= 200 && o.status < 300)) console.error("push: " + hostOf(sub.endpoint) + " answered " + (o.status || "nothing"));
    })());
    return json({ ...res, queued: 1, id });   // the number it will carry: an app that gets none back has an older function (check round 6, M3)
  }
  if (delay) await new Promise((r) => setTimeout(r, Math.min(delay, Math.max(0, end - Date.now() - 1000))));   // no background here (the tests' Node): the wait first, the answer after the send
  let out = null; try { out = await sendOne(sub, msg, d, net, 300, pub, left()); } catch (_) { out = { status: 0, gone: false }; }   // no answer within its wait
  const st = out.status;
  if (st >= 200 && st < 300) res.sent = 1;
  else if (out.gone) { res.gone = 1; if (out.keys) console.error("push: " + hostOf(sub.endpoint) + " keys unusable"); try { await rpc("push_drop", { p_endpoint: sub.endpoint }); } catch (_) {} }
  else {
    res.failed = 1;
    if (st === 401 || st === 403) res.refused = 1;   // the app's signature refused: the key's matter
    else if (!out.bad && (st === 0 || st === 429 || st >= 500)) res.busy = 1;   // the push service silent, too busy or down: try again later, the address is fine (check round 2, D6)
    console.error("push: " + hostOf(sub.endpoint) + " answered " + (st || "nothing"));   // the dashboard's logs: the service and its answer, never the address
  }
  return json(res);
}

if (typeof Deno !== "undefined" && Deno.serve) Deno.serve((req) => handle(req));
