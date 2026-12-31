// Small helpers with no state: ids, dates, text, the device store.
import { winLost } from "./win.js";   // v316: nothing is stored once Fiala is in another window of this browser (app/win.js)
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
export const now = () => new Date().toISOString();
export const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
let laFmt = null;
export const laToday = () => { try { laFmt = laFmt || new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }); const p = laFmt.formatToParts(new Date()), g = (t) => (p.find((x) => x.type === t) || {}).value; return g("year") + "-" + g("month") + "-" + g("day"); } catch (_) { return today(); } };   // the server's day: client_my_data hides a lapsed plan's workouts by the Los Angeles date (the audit's #22: a phone in Hawaii is a day behind it for two hours a night, three in summer); its formatter is made once (v315: the client page reads it for every plan check)
export const localIso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const fmtDate = (s) => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); const dt = new Date(y, m - 1, d); const opts = { month: "short", day: "numeric" }; if (y !== new Date().getFullYear()) opts.year = "numeric"; return dt.toLocaleDateString(undefined, opts); };
export const fmtDayLong = (s) => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", ...(y !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };   // "Wednesday, Nov 4": the client's workout page, the way Apple writes a day under a title
export const fmtDay = (s) => { if (!s) return ""; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(y !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const norm = (s) => String(s || "").trim().toLowerCase();
const byKeyboard = (el) => { try { return typeof el.matches !== "function" || el.matches(":focus-visible"); } catch (_) { return true; } };   // (a browser that cannot say: as if one did)
export const onlyTapped = (el) => !!el && (/^(INPUT|TEXTAREA)$/.test(el.tagName) ? !!el.readOnly && el.selectionStart === el.selectionEnd : el.tagName === "BUTTON" && !byKeyboard(el));   // v418: what a tap alone gave the focus: nobody is at work in it. A box that nobody can type in (the client's look: an exercise's name), but not with words picked in it (a long press); and a button, in Chrome (Safari gives a tapped one none), but not one that a keyboard stands on
export const squash = (s) => norm(s).replace(/[^a-z0-9]+/g, "");   // "Push-up", "push up" and "pushup" all become "pushup"
// v415 (the owner's rule of 30 Dec 2026, "use it like Apple for every button in my app", and of the exercises the same day: "make the exercise database and the exercise show match too"):
// Apple's capitals for a name, or for a label built from words the app also writes small in its sentences ("Dumbbell bench press" -> "Dumbbell Bench Press", "giant set" -> "Giant Set",
// "4 weeks" -> "4 Weeks"). Every main word; the small ones (a, and, of, with, over ...) only as the first or the last, beside a bracket, a comma or a dash, or as part of the verb
// ("Jump In and Out of Tire", "Bent Over Row"). A word that has a capital or begins with a digit stays as it was typed (EZ, McGill, 21s), and so does a unit after a number (45-60 min);
// a short form every gym writes in capitals gets them all (typed "ez-bar curl" or "Db row": EZ-Bar Curl, DB Row, as the list's own EZ Bar Curl).
// Letters' case only, never a word: what is kept matches it by squash; said twice it changes nothing.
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
export const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const lsSet = (k, v) => { if (winLost()) return false; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
// v391 (his ask of 22 Dec 2026, "switch between am/pm and 24 military time"; his pick A, Units & Time): how this device writes a clock time,
// 12-hour ("5:30 PM") or 24-hour ("17:30"). Kept on the device ("fiala.clock": "12" | "24"), as Appearance is and as Apple's own 24-Hour
// Time switch is; none chosen, the device's region decides, as before v391 (US English 12-hour). A web page never sees the iPhone's own
// switch (measured on the iOS 27.2 simulator: 24-Hour Time on, Safari still wrote "5:30 PM"). The one value every time the app writes reads.
let clockPick = null, regionClock = null;
export const setClockPick = (v) => { clockPick = v === "12" || v === "24" ? v : null; };
export const clockPickNow = () => clockPick;
export const regionClock12 = () => { if (regionClock == null) { try { const o = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions(); regionClock = o.hourCycle ? /h1[12]/.test(o.hourCycle) : o.hour12 !== false; } catch (_) { regionClock = true; } } return regionClock; };   // the region's own clock: 1-12 with AM/PM, or 0-23
export const clock12 = () => (clockPick ? clockPick === "12" : regionClock12());
export const hc = () => ({ hourCycle: clock12() ? "h12" : "h23" });   // spread into every time's format options: { hour: "numeric", minute: "2-digit", ...hc() }
export const monthLater = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); const last = new Date(y, m + 1, 0).getDate(); return localIso(new Date(y, m, Math.min(d, last), 12)); };   // the same day next month, or its last day (Jan 31 -> Feb 28)
export const daysLater = (iso, n) => { const [y, m, d] = String(iso).split("-").map(Number); return localIso(new Date(y, m - 1, d + n, 12)); };   // n days on, e.g. a 4-week plan = 28
// v363 (his ask, 7 Dec 2026: "if it is a link I want you to recognize"): the links in a note's words, as Messages finds them: an address starting
// http:// or https://, one starting www., or a bare name with a known ending (youtube.com, youtu.be/…, bit.ly/…); a bare name ending in a short
// ending that is also a word ("Should.be", "Do.it") counts only with a path after it. Never half of an email or of a longer word; the marks that
// end a sentence or a bracket it sits in stay outside it. Answers [{ start, end, url }] in the order found, url always http:// or https:// (https:// put
// before a bare one), for opening and copying.
const LINK_TLD = "com|org|net|edu|gov|io|dev|info|biz|fitness|health|ai|ca|uk|au|fr|nl|cz|sk|pl|eu|ch|se|dk|fi|ie|nz|jp|br|mx|tv";
const LINK_SHORT = "be|ly|gl|co|me|to|it|us|so|gg|is|im|cc|ws|la|fm|am|tt|at|in|no|de|es|app|fit|page|link|news|shop|store|site|online|blog";   // endings that are also words: only with a path ("youtu.be/…", "bit.ly/…", "t.co/…"); v363's round 1 (R1-5): "ok.No pain", "great.At", "Done.In", "Health.app" were links
const LINK_C = "[^\\s<>\"\u2013\u2014\u2026\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}]";   // a link's own characters: never a space, <, > or ", nor (v363's round 2, R2-1) the iPhone's … and dashes or an emoji typed straight after it (youtu.be/ID… opened an address that is not hers; round 3, R3-3: a flag's two letters too)
const LINK_RE = new RegExp("(?:https?:\\/\\/|www\\.)" + LINK_C + "+|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:(?:" + LINK_TLD + ")(?![a-z0-9-])(?:[\\/?#]" + LINK_C + "*)?|(?:" + LINK_SHORT + ")\\/" + LINK_C + "*)", "giu");
export const findLinks = (s) => {
  const text = String(s || ""), out = []; LINK_RE.lastIndex = 0; let m;
  while ((m = LINK_RE.exec(text))) {
    const start = m.index; let raw = m[0];
    if (start > 0 && /[\w@.\/\-]/.test(text[start - 1]) && !/^(https?:\/\/|www\.)/i.test(raw)) continue;   // half of an email (name@example.com) or of a longer word
    for (;;) { const ch = raw.slice(-1); if (!ch) break; if (".,!?;:'\"’”*".includes(ch)) { raw = raw.slice(0, -1); continue; } const open = { ")": "(", "]": "[", "}": "{" }[ch]; if (open && raw.split(open).length < raw.split(ch).length) { raw = raw.slice(0, -1); continue; } break; }   // the full stop, comma or closing bracket after it is the sentence's
    const host = raw.replace(/^https?:\/\//i, "").split(/[\/?#]/)[0];
    if (!host || !/[a-z0-9]\.[a-z0-9]/i.test(host) || /\.$/.test(host)) continue;   // "https://" or "www." alone, or no name with a dot
    if (!/^(https?:\/\/|www\.)/i.test(raw)) { const tld = host.slice(host.lastIndexOf(".") + 1); if (tld !== tld.toLowerCase()) continue; }   // (v363's round 1, R1-5) a bare name's ending in capitals is a sentence's next word typed with no space ("ok.No", "Mr.Fit"): people type a site in lower case
    if (!/^(https?:\/\/|www\.)/i.test(raw) && /^[\w.+-]*@/.test(text.slice(start + raw.length))) continue;   // (v363's round 4, R4-1) a bare name that is an email's first half ("kate.fitness@example.com", "jane.fitness+coach@…"): the line above the trimming reads only the character before a name, never the @ after it
    out.push({ start, end: start + raw.length, url: /^https?:\/\//i.test(raw) ? raw : "https://" + raw });
  }
  return out;
};
