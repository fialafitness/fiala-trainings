// The workout model: what a training, a row and the templates entry are, with no app state.
import { uid, clamp, localIso, daysLater, hc, titled } from "./util.js";

export const TEMPLATES_ID = "00000000-0000-4000-8000-0000000000f1";
export const isTemplateClient = (id) => id === TEMPLATES_ID;
// v315 (17 Nov 2026), the owner's ask: "if my client travels to a different country with a different time zone .. scheduled workouts fall into a different day".
// A finished workout keeps the day, and the clock time, of the place where it was finished. The finish carries the time zone it was made in, stamped with
// the finish time it belongs to: completedZone = { zone: "Europe/Paris", at: <that completedAt> }. So a Tuesday workout done at 8 am in Paris stays Tuesday's
// on the coach's Mac in Los Angeles, where it was 11 pm on Monday. The zone counts only beside that same finish: a writer that knows no zones (a v314 page
// still open, client-finish.sql not run yet) can change completedAt and leave an old stamp behind, and that one is never read (the v315 review's catch).
// A finish with no counted zone (made before v315), and a zone this device does not know, are read on this device's own clock, as before.
// A workout to do has a day, never a time: the same everywhere.
const zoneFmt = new Map();                                            // one formatter per time zone: making one is slow
const inZone = (zone) => { if (typeof zone !== "string" || !zone) return null; let f = zoneFmt.get(zone); if (f === undefined) { try { f = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }); } catch (_) { f = null; } zoneFmt.set(zone, f); } return f; };   // null: a zone this device does not know (the day is then read on its own clock)
const ZONE_NOW = new Map([["Africa/Asmera", "Africa/Asmara"], ["America/Buenos_Aires", "America/Argentina/Buenos_Aires"], ["America/Catamarca", "America/Argentina/Catamarca"], ["America/Cordoba", "America/Argentina/Cordoba"], ["America/Jujuy", "America/Argentina/Jujuy"], ["America/Mendoza", "America/Argentina/Mendoza"], ["America/Coral_Harbour", "America/Atikokan"], ["America/Indianapolis", "America/Indiana/Indianapolis"], ["America/Louisville", "America/Kentucky/Louisville"], ["America/Godthab", "America/Nuuk"], ["Asia/Saigon", "Asia/Ho_Chi_Minh"], ["Asia/Katmandu", "Asia/Kathmandu"], ["Asia/Calcutta", "Asia/Kolkata"], ["Asia/Rangoon", "Asia/Yangon"], ["Atlantic/Faeroe", "Atlantic/Faroe"], ["Europe/Kiev", "Europe/Kyiv"], ["Pacific/Truk", "Pacific/Chuuk"], ["Pacific/Enderbury", "Pacific/Kanton"], ["Pacific/Ponape", "Pacific/Pohnpei"]]);   // Chrome and Android (V8) name these 19 zones by their old names ("Asia/Calcutta", "Europe/Kiev"), an iPhone (WebKit) by the current ones ("Asia/Kolkata", "Europe/Kyiv"): every zone of macOS 27's JavaScriptCore against Node 24's and Chrome 157's V8, measured 17 Nov 2026 (the v315 check round)
const nowName = (z) => { const n = ZONE_NOW.get(z); return n && inZone(n) ? n : z; };   // one name for one place: the coach reads the city as Apple writes it, and a client's iPhone and Chrome laptop never take turns rewriting their report (each saw "another zone" on record)
export const hereZone = () => { try { const z = nowName(Intl.DateTimeFormat().resolvedOptions().timeZone); return z && inZone(z) ? z : ""; } catch (_) { return ""; } };   // this device's time zone, as its clock is set (a phone sets it by itself when it lands): no location is asked for; "" for a name it cannot use ("Etc/Unknown"); its current name on every engine (nowName)
export const zoneOf = (t) => { const s = t && t.completedZone; if (!s || typeof s !== "object" || !inZone(s.zone)) return ""; const a = Date.parse(s.at); return !isNaN(a) && a === Date.parse(t.completedAt) ? s.zone : ""; };   // the zone this finish was made in, or "" (none, unknown here, or stamped for another finish); moments compared, not text: the server writes "+00:00"
export const zoneOpt = (t) => { const z = zoneOf(t); return z ? { timeZone: z } : {}; };   // a finish's date and time written as they were on the clock where it was finished
const daysRead = new Map();                                           // v397 (check round 4, G-1): each past moment's day, read once a session (a zone's own list, 20,000 at most): Intl's reading of one costs some microseconds, and one draw of the coach's Clients page asks for the days of every workout the app ever finished with sets missing, twice (its news)
export const dayIn = (at, zone) => { const f = inZone(zone), d = new Date(at), ms = +d; if (!f || isNaN(ms)) return ""; let m = daysRead.get(zone); if (!m) daysRead.set(zone, (m = new Map())); const was = m.get(ms); if (was !== undefined) return was; const p = f.formatToParts(d), g = (n) => (p.find((x) => x.type === n) || {}).value, day = g("year") && g("month") && g("day") ? g("year") + "-" + g("month") + "-" + g("day") : ""; if (ms < Date.now() - 6e4) { if (m.size >= 2e4) m.clear(); m.set(ms, day); } return day; };   // a moment's day on a zone's clock ("" when it cannot say)
const dayCache = new WeakMap();                                       // per record, while its finish and its stamp stay the same: no cap and no key text (the Clients list reads every finish at each sync)
export const doneDay = (t) => {                                       // the day a finished workout was finished, where it was finished
  const at = t.completedAt, st = t.completedZone, c = dayCache.get(t);
  if (c && c.at === at && c.st === st) return c.day;
  const z = zoneOf(t), day = (z && dayIn(at, z)) || localIso(new Date(at));
  if (z) dayCache.set(t, { at, st, day }); else if (c) dayCache.delete(t);   // a day read on this device's own clock is never kept: the device can change zones while the app is open
  return day;
};
export const effDate = (t) => t.completedAt ? doneDay(t) : (t.date || "");
// The zone the coach's own finish of t is stamped with (main.js's finishZone; a client's phone always stamps its own): `here` when this clock puts the finish
// on its planned day (a past session's time is set on its day first); else where the client last said they were, their newest own finish of the last 7 days,
// unless a session with the coach (In person) came after it, when that keeps the finish on its planned day (a client in Tokyo on Tuesday while the Mac in
// Los Angeles is still on Monday); else none, so each device reads its own clock, as before v315 (the v315 review: a guess with nothing to go on, or the
// package's In person default, filed a client's workout a day early on the client's own phone). The workout's own In person mark never decides.
export const pickZone = (t, here, list, nowMs) => {
  if (dayIn(t.completedAt, here) === t.date) return here;
  const theirs = zoneNear(list, nowMs, t.id);
  return theirs && dayIn(t.completedAt, theirs) === t.date ? theirs : "";
};
// Where the client last said they were, by their finishes alone ("" when they say nothing). v397: the coach's app reads the client's midnight on this clock too, else on
// its own. Never on the zone a client shares with the coach, which is shared to be shown and nothing else (policies/privacy.md, Your time zone).
export const zoneNear = (list, nowMs, but) => {
  const since = nowMs - 7 * 864e5, last = (list || []).filter((x) => x && x.id !== but && x.completedAt && Date.parse(x.completedAt) > since && (x.inPerson || (x.completedBy === "client" && zoneOf(x)))).sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt))[0];
  return last && last.completedBy === "client" ? zoneOf(last) : "";
};
export const freshRow = (r) => { const x = { ...r, id: uid(), weights: [], repsDone: [], setsDone: 0, done: false, alts: [...(r.alts || [])] }; if (extraOf(r)) x.sets = plannedOf(r); delete x.extra; delete x.earlyReason; delete x.clientNote; delete x.clientNoteBy; delete x.clientNoteAt; delete x.unit; delete x.logSeq; delete x.loggedAt; delete x.editedAt; delete x.setsDirty; delete x.posts; delete x.postsGone; delete x.postsDel; delete x.answers; delete x.played; return x; };   // (v337: nor her notes and videos) the plan, with nothing logged: the unit comes with the first weight the new client logs
export const isEmptyWorkout = (t) => !!t && !t.completedAt && !t.skippedAt && !(t.rows || []).length && !String(t.title || "").trim() && !isTemplateClient(t.clientId);
export const TIME_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;   // v390 (the owner's ask of 21 Dec 2026: "add a time to the workout"): a workout's time is a clock time with no day and no zone, 24-hour, as client-time.sql takes it ("17:30"), the same on every device as its date
export const timeOf = (t) => (t && typeof t.time === "string" && TIME_RE.test(t.time) ? t.time : "");   // its time, or "" for none
// A plan written in time ("30 sec", "45 s", "1 min", "60 sec / side") is logged as time held, not reps: { n: "30", unit: "sec" }.
// A timed plan: the reps box says time, so the set log asks for time, not reps. Every spelling he uses: "30 sec", "30s", "30 seconds / side",
// "1 min", "30-45 sec", "1:00", 30", and the words "hold" / "max hold" / "as long as possible". The exercise name never decides (a plank jack is reps).
// timedRead is the one reader of a timed plan (v323, the outside audit of 20 Nov 2026, its #8): timedPlan's answer and, as `hi`, the plan's own number as the box
// offers it: the top of a range written with its unit ("30-45 sec" → 45), minutes with seconds or a clock time in seconds. A plan in words ("hold 30") has none.
const topOf = (a, b) => (b != null && parseFloat(String(b).replace(",", ".")) > parseFloat(String(a).replace(",", ".")) ? b : a);
// What a time or a distance plan goes on to say about its own number (v327). v323 took the first time alone, so a range or a list written with the unit on each number offered
// its low end ("30 sec - 45 sec" → 30, where "30-45 sec" → 45 and every release before offered 45). moreOf reads on from the first time: the other end of a range
// ("30 sec - 45 sec", "1 min to 2 min", "30 sec - 1 min", 30" - 45", "30 sec - 45"), and a list of three or more holds, one for each set, when the plan goes on with nothing
// but that list ("30 sec, 45 sec, 60 sec", "30s/45s/60s / side", "30 sec, 45 sec, 60 sec each"). The highest of them, in the box's unit, as "8-10" and "6, 6, 4" give their
// highest. Anything else stays what v323 made it, the first time: a rest or a note ("45 sec, rest 15 sec", "45 sec, 15 sec rest", "20 sec on, 40 sec off", "10 sec - 30 sec
// rest", "30 sec - 1 min between sets"), and two times side by side ("15 sec, 45 sec", "30 sec / 45 sec": as often work and rest as two holds).
const planVal = (v) => parseFloat(String(v).replace(",", "."));
// One more value of the plan at the start of `t`: [its top in the box's unit, the characters it took, whether it is written in the box's unit], or null.
// A time may be minutes with seconds ("1 min 30 sec"), a range ("45-60 sec") or seconds as a mark (45").
const timeVal = (box) => (t) => {
  const ms = /^(\d+)\s*min(?:s|utes?)?\s*(\d+)\s*s(?:ec|ecs|econds?)?\b/i.exec(t); if (ms) { const sec = parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10); return [box === "min" ? sec / 60 : sec, ms[0].length, false]; }
  const m = /^(\d+(?:[.,]\d+)?)(?:\s*[\u2013-]\s*(\d+(?:[.,]\d+)?))?\s*(s|sec|secs|second|seconds|min|mins|minute|minutes)\b/i.exec(t);
  if (!m) { const q = /^(\d+)\s*(?:"|\u2033|'')/.exec(t); return q ? [box === "min" ? parseInt(q[1], 10) / 60 : parseInt(q[1], 10), q[0].length, box === "sec"] : null; }
  const mins = /^m/i.test(m[3]), to = (n) => { const x = planVal(n); return box === "min" ? (mins ? x : x / 60) : mins ? x * 60 : x; };   // in the box's unit: "1 min" in a seconds box is 60
  return [Math.max(to(m[1]), m[2] != null ? to(m[2]) : -Infinity), m[0].length, mins === (box === "min")];
};
const distVal = (t) => { const m = /^(\d+(?:[.,]\d+)?)(?:\s*[\u2013-]\s*(\d+(?:[.,]\d+)?))?\s*(m|meter|meters|metre|metres)\b/i.exec(t); return m ? [Math.max(planVal(m[1]), m[2] != null ? planVal(m[2]) : -Infinity), m[0].length, true] : null; };
const RESTS = /^[^\d,;()]*\b(?:rest|off|pause|break|rec|recover\w*|walk|jog|easy|between|ri)\b/i, RESTS_ANY = /\b(?:rest|off|pause|break|rec|recover\w*|walk|jog|easy|between|ri)\b/i;   // the words that make a time a rest
const LIST_NOTE = /^\s*(?:\((?![^)]*\b(?:rest|off|pause|break|rec|recover\w*|between|ri)\b)[^()]*\)|[x\u00d7]\s*\d+\s*(?:sets?|rounds?|times)?|[,;\u2013-]\s*\d+\s*(?:sets?|rounds?|times)\b[^\d]*|(?:rest|off|pause|break|rec|recover\w*|between|ri)\s*:?\s*\d[\s\S]*)\s*$/i;   // v330: what may follow a list of three or more (moreOf): a note in brackets that is no rest, a count of sets or rounds, or a rest with its own number
const PLAN_END = /^(?:\s*(?:\/|each|per)\s*(?:side|leg|arm)\b)?\s*(?:$|[,;(])/i;   // the plan's own number ends here: nothing more, or a note after a comma or a bracket
const moreOf = (rest, hi, val, pair) => {
  let top = planVal(hi), t = rest;
  for (;;) {                                                          // the other end of a range, and a step after it ("30 sec - 45 sec - 60 sec")
    const j = /^(?:\s*(?:\/|each|per)\s*(?:side|leg|arm)\b)?\s*(?:[\u2013-]|to)\s*/i.exec(t); if (!j) break;   // "/ side" may stand on each end
    let end = val(t.slice(j[0].length));
    if (!end) { const bare = /^(\d+(?:[.,]\d+)?)(?![\d.,:])/.exec(t.slice(j[0].length)); if (bare && PLAN_END.test(t.slice(j[0].length + bare[0].length))) end = [planVal(bare[1]), bare[0].length, true]; }   // the unit written once, on the first number ("30 sec - 45", "30 sec to 45"): the range's end where the plan ends with it
    if (!end) break;
    const after = t.slice(j[0].length + end[1]);
    if (RESTS.test(after) || (!end[2] && !PLAN_END.test(after))) break;   // a rest written after a dash ("10 sec - 30 sec rest", "30 sec - 2 min recover"); and a time in another unit is the range's end only where the plan ends with it ("30 sec - 1 min", never "30 sec - 1 min between sets")
    top = Math.max(top, end[0]); t = after;
  }
  let list = top, k = 0, u = t, sided = false;
  for (;;) { const c = /^(\s*(?:\/|each|per)\s*(?:side|leg|arm)\b)?\s*[,\/]\s*/i.exec(u), it = c && val(u.slice(c[0].length)); if (!it) break; if (c[1]) sided = true; list = Math.max(list, it[0]); u = u.slice(c[0].length + it[1]); k++; }
  if (/^\s*(?:\/|each|per)\s*(?:side|leg|arm)\b/i.test(u)) sided = true;
  u = u.replace(/[,;(]\s*(?:rest|off|pause|break|rec|recover\w*|between|ri)\b[\s\S]*$/i, "");   // a rest noted after the list ("30 sec, 45 sec, rest 1:00")
  if (k > 1) u = u.replace(LIST_NOTE, "");                           // v330 (the review of 1 Dec 2026): after three or more, a note with its own number is no part of the plan: "(3 rounds)", "x 2", ", 3 rounds", "rest 2 min" (a rest word right after the list, with no number of its own, still makes its last time the rest: "20 sec, 20 sec, 60 sec rest")
  if ((k > 1 || (k === 1 && (pair || sided))) && !/\d/.test(u) && !RESTS_ANY.test(u)) top = list;           // a list of holds, one for each set: three or more, or two that cannot be work and rest (distances, or holds written "/ side"; two bare times are as often work and rest: "15 sec, 45 sec"), and nothing after them but words that are no rest ("/ side", "each", "hold")
  top = Math.round(top * 1e6) / 1e6;
  return top === planVal(hi) ? hi : top;
};
const timedRead = (reps) => {
  const s = String(reps || "");
  const lead = /^\s*\d+\s*[x\u00d7]\s*/i.exec(s), base = lead ? lead[0].length : 0, first = s.slice(base).search(/\d/);   // the plan's own number is the first one ("3 x 30 sec" aside): "10 reps, 2 sec hold at top" is reps
  const at = (i) => first < 0 || i === base + first;
  const ms = /(\d+)\s*min(?:s|utes?)?\s*(\d+)\s*s(?:ec|ecs|econds?)?\b/i.exec(s); if (ms && at(ms.index)) { const n = String(parseInt(ms[1], 10) * 60 + parseInt(ms[2], 10)); return { n, unit: "sec", hi: moreOf(s.slice(ms.index + ms[0].length), n, timeVal("sec")) }; }   // "1 min 30 sec" = 90 seconds, like "1:30"
  const m = /(\d+(?:[.,]\d+)?)(?:\s*[\u2013-]\s*(\d+(?:[.,]\d+)?))?\s*(s|sec|secs|second|seconds|min|mins|minute|minutes)\b/i.exec(s);
  if (m && at(m.index)) { const unit = /^m/i.test(m[3]) ? "min" : "sec"; return { n: m[1], unit, hi: moreOf(s.slice(m.index + m[0].length), topOf(m[1], m[2]), timeVal(unit)) }; }
  const mm = /(?:^|[^\d:])(\d{1,2}):(\d{2})(?![\d:])/.exec(s); if (mm && at(s.indexOf(mm[1] + ":" + mm[2], mm.index))) { const n = String(parseInt(mm[1], 10) * 60 + parseInt(mm[2], 10)); return { n, unit: "sec", hi: n }; }   // "1:30" = 90 seconds
  const q = /(\d+)\s*(?:"|\u2033|'')/.exec(s); if (q && at(q.index)) return { n: q[1], unit: "sec", hi: moreOf(s.slice(q.index + q[0].length), q[1], timeVal("sec")) };                                   // 30" = 30 seconds
  const kw = /\b(hold|max\s*time|as long as possible|alap|for time)\b/i.exec(s);
  if (kw && !/\brep/i.test(s)) { const n = /\d+/.exec(s); if (!n || n.index > kw.index) return { n: n ? n[0] : "", unit: "sec" }; }   // "max hold", "hold 30": the box asks for the seconds; "12 (hold 2s at bottom)" is reps
  return null;
};
export const timedPlan = (reps) => { const t = timedRead(reps); return t ? { n: t.n, unit: t.unit } : null; };
// A distance plan ("40 m", "40m", "20-40 meters"): the box logs meters, like a hold logs seconds. measurePlan covers both.
const distRead = (reps) => { const s = String(reps || ""), m = /(\d+(?:[.,]\d+)?)(?:\s*[\u2013-]\s*(\d+(?:[.,]\d+)?))?\s*(m|meter|meters|metre|metres)\b/i.exec(s); return m ? { n: m[1], unit: "m", hi: moreOf(s.slice(m.index + m[0].length), topOf(m[1], m[2]), distVal, true) } : null; };
export const distPlan = (reps) => { const d = distRead(reps); return d ? { n: d.n, unit: d.unit } : null; };
export const measurePlan = (reps) => timedPlan(reps) || distPlan(reps);
// Before the Time box existed, a plank's seconds were typed into the weight box ("45 sec"). On a timed exercise a weight that reads as a
// time is the time: it moves to the time column (in the plan's unit) and the weight is bodyweight again. Idempotent: runs on every load and pull.
export const timeAsWeight = (v) => { const s = String(v || ""); if (!/\d\s*(sec|secs|second|seconds|min|mins|minute|minutes)\b|\d:\d{2}|\d\s*(?:"|\u2033|'')/i.test(s)) return null; const tm = timedPlan(s); return tm && tm.n !== "" ? tm : null; };   // only a spelled-out time: "25s" in a weight box is a pair of 25s, not 25 seconds
// The number the plan puts in the box before anything is typed: "10" → 10, "8–10" or "6, 6, 4" → the highest, "10 / side" → 10,
// "45 sec" → 45, "30-45 sec" → 45, "1:00" → 60; "max", "AMRAP" or a bare "hold" → nothing (the box asks). Whole numbers only.
// The number is in the box's own unit (v323, the outside audit of 20 Nov 2026, its #8: the box of "1 min 30 sec" is in seconds and offered 30, which Complete set wrote
// for a 90-second plan): a time or a distance gives the plan's own number (timedRead's `hi`: "1 min 30 sec" → 90, "20 sec on, 40 sec off" → 20, "10 x 5 sec" → 5,
// "40 m, rest 90 sec" → 40), never a rest or a count written beside it; and for reps a time written beside them is no rep count ("10 reps, 30 sec rest" → 10, it offered 30).
const TIME_NOTE = /\d+(?:[.,]\d+)?(?:\s*[\u2013-]\s*\d+(?:[.,]\d+)?)?\s*(?:s|sec|secs|second|seconds|min|mins|minute|minutes)\b|\d{1,2}:\d{2}(?![\d:])|\d+\s*(?:"|\u2033|'')/gi;   // a time, in every spelling timedRead knows
// Spellings the box takes for reps though the plan is a time (the reader knows a time only on the plan's first number, and a lead of one number). There the time is the
// plan itself, not a note beside reps, so v327 gives back the number every release before v323 offered: a range ("30 to 45 sec", 30-45") or a list of three or more with
// one unit at its end ("30, 45, 60 sec"), after a lead of sets or not ("3 x 30 to 45 sec") and whatever is written after it ("30 to 45 sec hold"), unless that is a rest
// ("10, 10, 30 sec rest": two sets of ten and a rest); and sets written as a range ("3-5 x 30 sec" → 30), where the count of sets is the smaller number: "8-10 x 3" is
// eight to ten reps, three times. v330 (the review of 1 Dec 2026): a rest word with a number of its own after the time is a note, not that time ("30 to 45 sec (rest 60 sec)" → 45).
const SETS_RANGE = /^\s*\d+\s*[\u2013-]\s*\d+\s*[x\u00d7]\s*(?=\d)/i;
const TIME_HEAD = /^\s*(?:\d+\s*[x\u00d7]\s*)?(\d+(?:[.,]\d+)?\s*(?:to|[\u2013-])\s*\d+(?:[.,]\d+)?|\d+(?:\.\d+)?(?:\s*[,\/]\s*\d+(?:\.\d+)?){2,})\s*(?:(?:s|sec|secs|second|seconds|min|mins|minute|minutes)\b|"|\u2033|'')(?!\s*\(?\s*(?:rest|off|pause|break|rec|recover\w*|between|ri)\b(?!\s*:?\s*\d))/i;
export const planNumber = (reps) => {
  const s = String(reps || ""), own = timedRead(s) || distRead(s);
  if (own && own.hi != null) { const n = parseFloat(String(own.hi).replace(",", ".")); return Number.isInteger(n) ? String(n) : ""; }
  if (!own) {
    const h = TIME_HEAD.exec(s); if (h) { const top = Math.max(...(/to|[\u2013-]/i.test(h[1]) ? h[1].match(/\d+(?:[.,]\d+)?/g) : h[1].match(/\d+(?:\.\d+)?/g)).map(planVal)); return Number.isInteger(top) ? String(top) : ""; }
    const lead = SETS_RANGE.exec(s); if (lead) { const n = planNumber(s.slice(lead[0].length)); if (n !== "" && Number(n) >= Math.max(...lead[0].match(/\d+/g).map(Number))) return n; }
  }
  const nums = ((own ? s : s.replace(TIME_NOTE, " ")).replace(/\s*(\/|each|per)\s*(side|leg|arm)\b/gi, "").replace(/@\s*\d+(?:[.,]\d+)?\s*%?|\d+(?:[.,]\d+)?\s*%|\brpe\s*\d+(?:[.,]\d+)?/gi, "").match(/\d+(?:[.,]\d+)?/g) || []).map((x) => parseFloat(x.replace(",", ".")));   // "8-10 @ 70%", "RPE 8": the load note is not a rep count
  if (!nums.length) return "";
  const top = Math.max(...nums); return Number.isInteger(top) ? String(top) : "";
};
// A long name reads as a title with a subtitle under it (client view). The subtitle is the ending the coach chose for it — "" for none —
// else the part in brackets, after the first comma, or after a spaced dash: "TRX row (underhand, to chest)" → "TRX row" / "underhand, to chest".
export const autoSubtitle = (name) => { const s = String(name || "").trim(); const m = /^(.*?\S)\s*(?:\((.+)\)|,\s*(.+)|\s[\u2013-]\s+(.+))$/.exec(s); if (!m) return ""; const sub = (m[2] || m[3] || m[4] || "").trim(); return m[1].trim() && sub ? sub : ""; };
// The exercise page edits the two lines clients see; the stored name is both together. A name already written with a
// comma or a dash keeps that form when only its words change; otherwise the subtitle goes in brackets.
export const composeName = (title, sub, like) => {
  const t = String(title || "").trim(), s = String(sub || "").trim(); if (!s) return t;
  const was = String(like || "").trim().toLowerCase(), tail = s.toLowerCase();
  const sep = was.endsWith(", " + tail) ? ", " : was.endsWith(" \u2013 " + tail) ? " \u2013 " : was.endsWith(" - " + tail) ? " - " : null;
  return sep ? t + sep + s : t + " (" + s + ")";
};
export const splitName = (name, chosen) => {
  const s = String(name || "").trim(), sub = chosen == null ? autoSubtitle(s) : String(chosen).trim();
  if (!sub) return { title: s, sub: "" };
  const i = s.toLowerCase().lastIndexOf(sub.toLowerCase());
  if (i <= 0 || i + sub.length < s.length - 1) return { title: s, sub: "" };                        // the subtitle must be the end of the name (a closing bracket may follow)
  const title = s.slice(0, i).replace(/[\s,(\u2013-]+$/, "").trim();
  return title ? { title, sub: s.slice(i, i + sub.length) } : { title: s, sub: "" };
};
// A logged weight carries the unit it was logged in (row.unit, "lb" or "kg"); rows from before that were logged in the unit the client had then,
// which stampUnit writes onto them the moment the client's unit is switched (plain numbers, as the server's rule does: client-profile.sql).
// v301 (the owner's ask, 15 Nov 2026: "when client or me switch the weight unit every workout past and future converts to that unit ... they come back
// and they can see what they lifted in unit they know"; their picks: one switch for the client and the coach, one decimal): a weight is never rewritten.
// It keeps the unit it was logged in, and every screen shows it in the client's unit at one decimal: 135 lb reads 61.2 kg, and 135 lb again, however often the switch goes.
export const LB_PER_KG = 2.2046226218;
export const KG_PER_LB = 0.45359237;                                   // exact, by definition
const inKg = (n, u) => (u === "lb" ? n * KG_PER_LB : n), fromKg = (kg, u) => (u === "lb" ? kg / KG_PER_LB : kg);
const oneDecimal = (n) => String(Math.round(n * 10 + 1e-7) / 10);     // "61.2"; a whole number has no ".0" (the owner's pick: one decimal); the hair up keeps a half typed in one unit a half after the trip through the other (11.25 kg reads 11.3)
export const weightNumber = (v) => { const s = String(v == null ? "" : v).trim(); return /^\d{1,3}(?:,\d{3})+$/.test(s) ? parseFloat(s.replace(/,/g, "")) : num(s.replace(/^(\d+)[.,]$/, "$1")); };   // a logged weight as a number: "1,000" is a thousand, never 1.0; "60." is 60 (a point left at the end)
const NOT_WEIGHT = /(?:\b(?:bands?|levels?|lvl|setting|pin|hole|notch|no\.?)\s*|#\s*)\d+$|\d:\d\d$/i;   // numbered things that are not weights: "Band 3", "Level 8", "#3", a time "1:30"
const saysUnit = (s) => /\d$/.test(s) && !/(lb|kg)s?\b/i.test(s) && !NOT_WEIGHT.test(s);   // words ending in a weight with no unit written: "2x20", "BW+10", "+20"
export const sameWeightText = (a, b) => { const x = weightNumber(a), y = weightNumber(b); return x != null && y != null ? x === y : String(a == null ? "" : a).trim() === String(b == null ? "" : b).trim(); };   // the number shown typed back, a comma keypad's "61,2" for "61.2" too
export const weightIn = (v, from, to) => {                             // a logged weight as the screens show it in the unit `to`: 135 lb in kg reads 61.2
  const s = String(v == null ? "" : v).trim(), n = weightNumber(s); if (!s) return "";
  if (n == null) return from && to && from !== to && saysUnit(s) ? s + " " + from : s;   // words stay as written; in the other unit one that ends in a weight says the unit it was logged in ("2x20 lb"; never "Band 3 lb")
  if (!from || !to || from === to) return /[.,]\d\d+$/.test(s) && !/^\d{1,3}(?:,\d{3})+$/.test(s) ? oneDecimal(n).replace(".", s.includes(",") ? "," : ".") : s;   // its own unit: as typed ("1,000", "60."), a kept conversion ("61.23") at one decimal
  return oneDecimal(fromKg(inKg(n, from), to));
};
export const weightStored = (v, from, to) => {                         // a number typed in `from` kept in the exercise's own unit `to`: the shortest number that reads back as typed in `from` and as the same weight in `to` (60 kg into a pound exercise: "132.3"; 135 lb into a kilo one: "61.23")
  const s = String(v == null ? "" : v).trim(), n = weightNumber(s); if (!from || !to || from === to) return v;   // the exercise's own unit: as typed
  const words = () => (saysUnit(s) && (s + " " + from).length <= 16 ? s + " " + from : v);   // words, kept with the unit they were typed in ("2x10 kg" in a pound exercise reads so in both units); within the server's 16 characters
  if (n == null) return words();
  const exact = fromKg(inKg(n, from), to), back = oneDecimal(n), shown = oneDecimal(exact);
  for (let d = 0; d <= 8; d++) { const c = Math.round(exact * 10 ** d) / 10 ** d; if (oneDecimal(fromKg(inKg(c, to), from)) === back && oneDecimal(c) === shown) return String(c).length <= 16 ? String(c) : words(); }   // two decimals nearly always; more only a hair from a rounding edge (33.4 lb is 15.14998 kg, which reads 15.1)
  return words();
};
export const stampUnit = (t, unit) => { let changed = false; for (const r of (t && t.rows) || []) { if (r.unit || !(r.weights || []).some((w) => num(w) != null)) continue; r.unit = unit; changed = true; } return changed; };
// Health details (v299; the owner's asks, 15 Nov 2026: Apple's Health details in both views, "options for lbs and cm", and "switch to cm and feet as they are adding the height and lbs and kg as they are adding body weight ... units for workouts are separate").
// Height and body weight are kept as entered on their wheels, { v, u }: whole inches or centimetres, whole pounds or kilograms (Apple's own wheels, measured on iOS 27.2: 1-inch, 1-cm, 1-lb and 1-kg steps).
// Each is shown in the unit picked on its own switch (heightUnit, bodyUnit), so flipping a switch back and forth never drifts a value: 142 lb shows as 64 kg, and as 142 lb again.
export const CM_PER_IN = 2.54;
const okMeasure = (m, a, b) => !!m && typeof m === "object" && (m.u === a || m.u === b) && typeof m.v === "number" && isFinite(m.v) && m.v > 0;
export const heightAs = (h, u) => (!okMeasure(h, "in", "cm") ? null : !u || h.u === u ? Math.round(h.v) : u === "cm" ? Math.round(h.v * CM_PER_IN) : Math.round(h.v / CM_PER_IN));
export const weightAs = (w, u) => (!okMeasure(w, "lb", "kg") ? null : !u || w.u === u ? Math.round(w.v) : u === "kg" ? Math.round(w.v / LB_PER_KG) : Math.round(w.v * LB_PER_KG));
export const heightUnitOf = (c) => (c && (c.heightUnit === "in" || c.heightUnit === "cm") ? c.heightUnit : c && okMeasure(c.height, "in", "cm") ? c.height.u : c && c.unit === "kg" ? "cm" : "in");   // nothing chosen yet: the unit the client lifts in says which side of the Atlantic
export const bodyUnitOf = (c) => (c && (c.bodyUnit === "lb" || c.bodyUnit === "kg") ? c.bodyUnit : c && okMeasure(c.bodyWeight, "lb", "kg") ? c.bodyWeight.u : c && c.unit === "kg" ? "kg" : "lb");
export const fmtHeight = (v, u) => (v == null ? "" : u === "cm" ? v + " cm" : Math.floor(v / 12) + "\u2032 " + (v % 12) + "\u2033");   // 5' 7" with Apple's prime marks, as Fitness writes it
export const fmtBodyWeight = (v, u) => (v == null ? "" : v + (u === "kg" ? " kg" : " lb"));
export const ageOn = (birthday, day) => { const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday || ""), d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || ""); if (!b || !d) return null; let a = +d[1] - +b[1]; if (+d[2] < +b[2] || (+d[2] === +b[2] && +d[3] < +b[3])) a--; return a >= 0 && a < 150 ? a : null; };
// A client's own profile field by the key client_set_profile takes ("sex", "height", "unit", "health.limits", …): read as it is sent (an empty text or nothing is null, a clear), and written back the same way.
export const profileGet = (c, k) => { const v = !c ? undefined : String(k).startsWith("health.") ? (c.health && typeof c.health === "object" ? c.health[k.slice(7)] : undefined) : c[k]; return v === undefined || v === null || v === "" ? null : v; };
export const profilePut = (c, k, v) => { const none = v === undefined || v === null || v === ""; if (String(k).startsWith("health.")) { const f = k.slice(7); if (!c.health || typeof c.health !== "object" || Array.isArray(c.health)) { if (none) return; c.health = {}; } if (none) delete c.health[f]; else c.health[f] = v; } else if (none) delete c[k]; else c[k] = v; };
export const toTimeUnit = (st, from, to) => (st && from && to && from !== to && st.rp != null && from !== "m" && to !== "m" ? { ...st, rp: from === "min" ? Math.round(st.rp * 60 * 100) / 100 : Math.round(st.rp / 60 * 100) / 100 } : st);   // a hold logged in minutes against one in seconds
export const repairTimed = (t) => {
  let changed = false;
  for (const r of (t && t.rows) || []) {
    const tm = timedPlan(r.reps); if (!tm || !Array.isArray(r.weights)) continue;
    for (let i = 0; i < r.weights.length; i++) {
      const tw = timeAsWeight(r.weights[i]); if (!tw) continue;
      if (!Array.isArray(r.repsDone)) r.repsDone = []; while (r.repsDone.length <= i) r.repsDone.push("");
      if (!String(r.repsDone[i] == null ? "" : r.repsDone[i]).trim()) {
        const n = parseFloat(String(tw.n).replace(",", ".")), v = tw.unit === tm.unit ? n : tw.unit === "min" ? n * 60 : n / 60;   // "1 min" on a seconds plan = 60
        if (!Number.isFinite(v) || v !== Math.round(v)) continue;                                                              // 90 sec on a minutes plan: left alone
        r.repsDone[i] = String(v);
      }
      r.weights[i] = ""; changed = true;                                                                                       // the time is already logged: the weight was a copy of it
    }
  }
  return changed;
};
// A dumbbell or kettlebell exercise is logged per hand: the Weight label says so ("Weight / dumbbell"), the number stays a number.
export const perHand = (name) => { const n = String(name || ""); return /\b(dumb?bells?|dbs?)\b/i.test(n) ? "dumbbell" : /\b(kettlebells?|kbs?)\b/i.test(n) ? "kettlebell" : null; };
// Ranking logged sets. A hold: the longest, then the heaviest. Anything else: the heaviest, then the most reps; a set with
// reps and no weight (bodyweight) ranks below any weighted set. A set is { w, rp } with null for what was not logged, and u, the unit its weight was logged in
// (v301): sets compare in kilograms, and within 0.06 kg is the same weight, as a weight shown at one decimal in the other unit is never more than 0.05 kg off
// (135 lb is 61.235 kg: the 61.2 typed in Europe is the same weight, so more reps at it is a best, and 61.2 for as many is not).
const num = (v) => { const str = String(v == null ? "" : v).trim(); return /^\d+(?:[.,]\d+)?$/.test(str) ? parseFloat(str.replace(",", ".")) : null; };
export const numOf = num;   // v311: a set's reps or time as the card reads them ("1,5" from a comma keypad is 1.5)
const TIE_KG = 0.06;
const kgOr = (st, none) => (st.w == null ? none : st.u === "lb" ? st.w * KG_PER_LB : st.w);   // no unit (one exercise's own sets): the numbers as they stand
const cmpW = (a, b, none) => { const d = kgOr(a, none) - kgOr(b, none); return d > TIE_KG + 1e-9 ? 1 : d < -TIE_KG - 1e-9 ? -1 : 0; };   // exactly 0.06 is the same weight (a float's hair over is not heavier)
export const kgOf = (st) => kgOr(st, -1);   // a set's weight in kilograms: of two sets the same within 0.06 kg, the heavier keeps the title (Best never reads lower than a session that tied it)
export const betterSet = (a, b, timed) => !b || (timed ? (a.rp || 0) > (b.rp || 0) || ((a.rp || 0) === (b.rp || 0) && cmpW(a, b, 0) > 0)
  : cmpW(a, b, -1) > 0 || (cmpW(a, b, -1) === 0 && (a.rp || 0) > (b.rp || 0)));
// How many sets of a row were completed (the Complete set button). Rows from before the count existed: finished = all of them.
export const doneCount = (row) => { const n = parseInt(row && row.setsDone, 10); return Number.isFinite(n) ? clamp(n, 0, 20) : (row && row.done ? 20 : 0); };
// A set is a lift once it was completed, or once its reps (or seconds) were logged. A weight typed into a set that never happened is not a lift:
// it used to become a phantom "best" (a client's 58 lb curl, Oct 2026) and then carried itself into the next session.
export const setCounts = (row, i) => i < doneCount(row) || num(((row && row.repsDone) || [])[i]) != null;
// A set done in bodyweight says so beside its reps, "BW × 12", in Last time and Best (the owner's ask, 29 Dec 2026: "when I have an exercise in bodyweight .. last time
// and best only shows reps .. can it say BW x 12"), as the exercise's history and the PDF's sessions already wrote it. The set carries its own word for it (`bw`): "BW" (the
// keyboard's Bodyweight key, or the word typed out), or with what was added or taken off, "BW+10", "BW-20 lb". It never counts in the ranking: no weight ranks as before.
// Each set speaks for itself, as in the exercise's history: one with nothing in its weight box stays "12 reps" (it may be a weight someone forgot to log), and so does "Band 3".
const BW_SAID = /^(?:bw|body ?weight)(?:\s*([+\u2013\u2212-])\s*(\d+(?:[.,]\d+)?)\s*(lb|kg)?s?)?$/i;
export const bwWord = (v) => { const m = BW_SAID.exec(String(v == null ? "" : v).trim()); return !m ? "" : !m[1] ? "BW" : "BW" + (m[1] === "+" ? "+" : "-") + m[2] + (m[3] ? " " + m[3].toLowerCase() : ""); };
export const topSet = (row, timed, upTo) => { let best = null; const ws = (row && row.weights) || [], rs = (row && row.repsDone) || []; for (let i = 0; i < Math.max(ws.length, rs.length); i++) { if (!setCounts(row, i) && !(upTo != null && i < upTo)) continue; const w = weightNumber(ws[i]), rp = num(rs[i]); if (timed ? rp == null : (w == null && rp == null)) continue; const st = { w, rp }, bw = timed || w != null ? "" : bwWord(ws[i]); if (bw) st.bw = bw; if (betterSet(st, best, timed)) best = st; } return best; };   // upTo: the card being logged may preview the set under the finger
export const sameSet = (a, b) => !!a && !!b && cmpW(a, b, -1) === 0 && a.rp === b.rp;
export const repsWords = (weight, st, u) => { const w = weight || (st.w == null && st.bw ? weightIn(st.bw, st.u, u) : ""); return w ? w + (st.rp != null ? " \u00d7 " + st.rp : "") : st.rp + (st.rp === 1 ? " rep" : " reps"); };   // a top set of reps in words, one writer for the card, the Look up, Progress and the PDF: "50 lb × 8" (`weight`: the words the screen has for a number), "BW × 12", "12 reps"
// Correcting a logged number: the sets after it that still show the old number were copied from it ("untouched box = same as the set
// before"), so they follow the correction. A later set with a different number was typed on purpose and stays.
export const followFrom = (arr, i, was) => { const old = String(was == null ? "" : was).trim(); const out = []; if (old) for (let j = i + 1; j < (arr || []).length; j++) if (String(arr[j] == null ? "" : arr[j]).trim() === old) out.push(j); return out; };   // which later sets were copied from this one: decided when editing begins, so every keystroke of the correction reaches them
export const correctFrom = (arr, i, value, was, follow) => { const out = [...(arr || [])]; while (out.length <= i) out.push(""); const js = follow || followFrom(out, i, was == null ? out[i] : was); out[i] = value; for (const j of js) if (j < out.length) out[j] = value; return out; };
// Packages. A client's plan: { id, name, kind: "sessions" | "monthly", size, startedOn, adjust, until, carried }. carried (v312): the sessions of finished packages a switch moved out of adjust.
// A sessions package counts finished workouts marked "in person" since it started, plus the trainer's correction;
// package 2 starts by itself once package 1 is full. A monthly plan is just a day it is active until.
// v355 Late cancel (his ask, 5 Dec 2026: "if a client is in a package I want an option to skip that workout and it still count as if they did that ... just in
// case client skips last minute and I still have to charge them"; his picks after the pictures in .claude/mockups/late-cancel/): the coach's own skip that counts
// as a session of the package (lateCancel: the time of the very skip it marks, beside skippedAt; round 45). Everything else skipped or missed is free: "To make sure missed workouts are always free too
// unless I specifically click on" it; "If client skips, it's always free".
export const lateCancelled = (t) => !!t && !!t.skippedAt && t.lateCancel === t.skippedAt && !t.completedAt;   /* (round 45: the mark holds the time of the skip it counts, so a later skip is free: no client rule removes the mark, and her finish over it, her Undo of that finish or a v354 Undo left it on the server, where her own next skip then counted) */
export const countsAsSession = (t) => !!t && ((!!t.inPerson && !!t.completedAt && !t.skippedAt && t.missed !== true) || lateCancelled(t));   // a finished In person workout, or the coach's Late cancel; never a skip or a missed workout alone
/* v361 Time Away (his step 2 of the packages, 6 Dec 2026, his picks after the pictures in .claude/mockups/packages/, Card-button-time-away.jpg and
   Away-circle-and-line.jpg): the coach sets it on a client's package card ("…", Time Away). plan.away lists her times away, each { from, until?, week? }:
   her first day away ("YYYY-MM-DD"), her last (none: until he turns it off) and week: true when each week away uses a session of the package (his "I choose
   each time": Nothing, or 1 session a week). Only the last can be going on, or still to come. A week away that uses a session counts as a session done on the
   day it begins (from, from + 7, ...), up to today and from the day the package started: the card's count, the workouts' numbers and Pause's hold read it. */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
export const awayList = (plan) => (plan && Array.isArray(plan.away) ? plan.away.filter((a) => !!a && typeof a === "object" && ISO_DAY.test(String(a.from || "")) && (a.until == null || (ISO_DAY.test(String(a.until)) && a.until >= a.from))) : []);
export const awayOn = (plan, day) => awayList(plan).find((a) => a.from <= day && (!a.until || a.until >= day)) || null;   // the time away that holds day
export const awayAhead = (plan, day) => awayList(plan).find((a) => a.from > day) || null;   // one still to come
const awayLive = (plan, day) => awayList(plan).filter((a) => !a.until || a.until >= day).map((a) => ({ ...a }));   // the time away going on or still to come, a copy
export function awayWeeks(plan, todayIso) {                          // the days a week away that uses a session began, up to today, from the package's start
  const out = [], start = String((plan && plan.startedOn) || ""), stop = plan && ISO_DAY.test(String(plan.endedOn || "")) && plan.endedOn <= todayIso ? daysLater(plan.endedOn, -1) : todayIso;   /* (round 1, R1-8) a plan on record, left on endedOn, counts its weeks up to the day before: never on after it */
  const wk = awayList(plan).filter((a) => a.week === true).sort((x, y) => x.from.localeCompare(y.from));
  wk.forEach((a, k) => { const end = a.until && a.until < stop ? a.until : stop; for (let d = a.from, i = 0; d <= end && i < 530; d = daysLater(d, 7), i++) if (d >= start && !wk.slice(0, k).some((b) => b.from <= d && (!b.until || d <= b.until))) out.push(d); });   /* (R1-3) a day an earlier time away already holds counts once */
  return out.sort();
}
export const planProgress = (plan, list, todayIso = localIso(new Date())) => {
  if (!plan || plan.kind !== "sessions" || !(plan.size > 0)) return null;
  const raw = list.filter((t) => countsAsSession(t) && effDate(t) >= (plan.startedOn || "")).length + (parseInt(plan.adjust, 10) || 0) + awayWeeks(plan, todayIso).length, used = Math.max(0, raw);   // the same workouts the session pill counts (v361: and the weeks away that use a session)
  const size = plan.size, packNo = used === 0 ? 1 : Math.floor((used - 1) / size) + 1, inPack = used === 0 ? 0 : ((used - 1) % size) + 1;
  return { used, raw, size, packNo, inPack, left: size - inPack, complete: used > 0 && used % size === 0 };   // raw: the count before the clamp at 0 (Sessions, v312)
};
// A package picked on the client's card (v312, so Sessions keeps every correction through switches; the owner's ask, 16 Nov 2026: "fix that as well"): a session package
// moved to another goes on from its open package (carryOver, the audit's #10) and keeps the finished packages it moved out of adjust in carried; anything else starts today.
export function nextPlan(old, pk, list, todayIso) {   // (v362's round 6, R6-1: a Time package that carries starts its count on its first day: carryFrom)
  const carry = !!(pk && old && old.kind === "sessions" && pk.kind === "sessions"), carried = carry ? carryOver(old, list) : 0;
  const away = old ? (carry ? awayList(old).map((a) => ({ ...a })) : awayLive(old, todayIso)) : [];   /* v361: Time Away goes on through a switch (her package changed, not her trip); a switch that goes on from the open package keeps every week it used, as it keeps the count */
  return pk ? { id: pk.id, name: pk.name, kind: pk.kind, size: pk.size || null, startedOn: carry ? old.startedOn : todayIso, adjust: carry ? (parseInt(old.adjust, 10) || 0) - carried : 0, ...(carry ? { carried: (parseInt(old.carried, 10) || 0) + carried } : {}), ...planCopy(pk), ...(pk.kind === "monthly" && pk.carry === true && doneOf(pk) === "renew" ? { carryFrom: { start: todayIso, n: 0 } } : {}),   /* ((round 7, R7-2) a package that renews: one that pauses never carries) */ ...(pk.kind === "monthly" && doneOf(pk) !== "renew" ? { until: lastDayOf(todayIso, pk) } : {})   /* (v364: its last day, one length on less a day, as Ends shows it: 4 weeks from a Monday end on a Sunday) */, ...(pk.kind === "sessions" && doneOf(pk) === "pause" ? { packs: 1 } : {}), ...(away.length ? { away } : {}) } : null;
}
/* v360 (his package builder, 6 Dec 2026, his picks after the pictures in .claude/mockups/packages/): a package says the name its clients see (clientName), whether its
   sessions are In person or Virtual (sessionType "virtual"; none: In person), what happens when it is done (whenDone "renew" | "pause"; none: as before v360, a Sessions
   package starts the next one by itself and a Time package's access ends on its day) and, for a Time package, how long it lasts (length + unit: days, weeks or months;
   none: 4 weeks, as before) and whether unused sessions carry over (carry). A client's plan keeps a copy of all but the price (the price is the coach's alone: the
   client's app receives her plan). */
export const PERIOD_UNITS = ["days", "weeks", "months"];
export const planLen = (p) => { const n = parseInt(p && p.length, 10); return n >= 1 && n <= 365 ? n : 4; };
export const planUnit = (p) => (p && PERIOD_UNITS.includes(p.unit) ? p.unit : "weeks");
export const doneOf = (p) => (p && (p.whenDone === "renew" || p.whenDone === "pause") ? p.whenDone : p && p.kind === "monthly" ? "pause" : "renew");
export const planCopy = (pk) => ({ ...(pk.clientName ? { clientName: pk.clientName } : {}), ...(pk.sessionType === "virtual" ? { sessionType: "virtual" } : {}), ...(pk.whenDone === "renew" || pk.whenDone === "pause" ? { whenDone: pk.whenDone } : {}), ...(pk.kind === "monthly" && pk.length != null ? { length: planLen(pk), unit: planUnit(pk) } : {}), ...(pk.kind === "monthly" && pk.carry === true ? { carry: true } : {}) });
const monthsLater = (iso, n) => { const [y, m, d] = String(iso).split("-").map(Number); const last = new Date(y, m - 1 + n + 1, 0).getDate(); return localIso(new Date(y, m - 1 + n, Math.min(d, last), 12)); };
export const periodLater = (iso, p, k = 1) => { const n = planLen(p) * k, u = planUnit(p); return u === "months" ? monthsLater(iso, n) : daysLater(iso, u === "weeks" ? 7 * n : n); };   /* k periods on (back, with k < 0) */
const dayGap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);   /* days from a to b, both "YYYY-MM-DD" */
export function planPeriod(plan, day) {                              // a Time plan's stretch that holds day: { start, end, left, total, renew }; null for a Sessions plan, or a Time plan with no day of its own
  if (!plan || plan.kind !== "monthly" || !day) return null;
  if (doneOf(plan) === "renew") {                                     /* Renew: one stretch after another from the day it started, with no end day; left counts to the next start */
    const s0 = /^\d{4}-\d{2}-\d{2}$/.test(String(plan.startedOn || "")) ? plan.startedOn : day, mk = (start, end) => ({ start, end, left: dayGap(day, end), total: Math.max(1, dayGap(start, end)), renew: true });
    const regular = (a, d) => {                                       /* the stretch of one length each from a that holds d (each from a itself: months never drift) */
      let k = d > a ? Math.max(0, Math.floor(dayGap(a, d) / Math.max(1, dayGap(a, periodLater(a, plan)))) - 1) : 0, start = periodLater(a, plan, k), end = periodLater(a, plan, k + 1);
      for (let i = 0; end <= d && i < 400; i++) { k++; start = end; end = periodLater(a, plan, k + 1); }
      for (let i = 0; start > d && k > 0 && i < 400; i++) { k--; end = start; start = periodLater(a, plan, k); }   /* (v360's check round 1, R1-1) months of 28 days made the guess run ahead after a year: walk back */
      return { start, end };
    };
    let a = s0, cap = "";
    for (const x of spansOf(plan, s0)) {                              /* v364 (his ask of 8 Dec 2026, Ends): a stretch whose last day he set runs to it, one stretch however long, and the next starts the day after, one length each from there */
      if (x.start > day && x.start > a) { cap = x.start; break; }   /* ((v364's round 1, R1a-1) one where the stretches start is the first, before it starts too) */
      if (day <= x.end) { const g = regular(a, x.start); return { ...mk(x.start, daysLater(x.end, 1)), reg: g.start === x.start ? g.end : periodLater(x.start, plan) }; }   /* ((R1a-2) one stretch: an Ends half a length or more past its length shows, its sessions once; ((round 2, R2-3) its own length from its first day once his Length changed, as the regular stretches no longer begin there) */
      a = daysLater(x.end, 1);
    }
    const r = regular(a, day);
    return { ...mk(r.start, cap && r.end > cap ? cap : r.end), reg: r.end };   /* (a stretch set by hand comes next: this one stops where it starts) reg: where its own length ends, the next one's first day ((R1a-3) months from the 29th-31st: Nov 30 runs to Dec 30) */
  }
  if (!plan.until) return null;
  const start = periodLater(plan.until, plan, -1);                    /* Pause: the stretch that ends on its day (its last day): as long as the package */
  return { start, end: plan.until, left: dayGap(day, plan.until), total: Math.max(1, dayGap(start, plan.until)), renew: false };
}
// v362 (his pick A of 7 Dec 2026 after Pick-A-mockup.jpg: "Looks good ... I don't think sessions carry over", then "in building you can add options to toggle sessions
// carry over"): a Time package with sessions inside counts them as a 10-pack does, one stretch at a time: the sessions done in the stretch that holds the day ("3 of 8
// \u00b7 19 days left"), a Late cancel too; with Carry over unused sessions on (carry), the stretch before's own unused ones are added to the next stretch, once (a
// renewing package's); a count put right by hand (Change Count) holds for the stretch it was made in (adjustFor: that stretch's first day).
export function stretchOf(plan, day) {                              // the stretch that holds day: a renewing package's (planPeriod's); a pausing one's ((v362's rounds 1-2) R1-5, R1-6, R2-2, R2-12) counted from the day it started, one length each (v364: each begins one length after the one before, each from that day: months never drift; before v364 the first ran to one length on, its last day included, and each after it began the day after the one before ended); the last runs to its last day however long: a few days more stay in it, half a length or more is a stretch of its own; none before it started
  const per = planPeriod(plan, day); if (!per || per.renew) return per;
  const s0 = /^\d{4}-\d{2}-\d{2}$/.test(String(plan.startedOn || "")) ? plan.startedOn : null, until = plan.until;
  if (!s0 || s0 > until) return per;                                 // no day of its own to count from: the stretch that ends on its last day
  const q = layout(s0, until, plan, day); return { ...per, start: q.start, end: q.last ? until : q.end, open: !q.last, reg: q.reg };   // open: another stretch follows (its end is the next one's first day); reg: where its own length ends, the next one's first day
}
/* v364 (his asks of 8 Dec 2026: Starts and Ends on Plan & Access; "let me edit the end date ... just in case I need to add a day or couple of days"; "if someone
   starts time pack on Wednesday I want them to be able to finish on Sunday after 5 weeks or whatever ... if it's set on renew then it automatically renews for the
   set time duration after that"): a stretch is one length from its first day, its last day the day before the next begins (4 weeks from a Monday end on a Sunday,
   as Ends shows it). Days s0 to until laid out in stretches: one length each from s0 (each from s0 itself: months never drift); the last runs to until however long
   (a few days more stay in it, half a length or more is a stretch of its own). Before v364 a Pause package's stretches after its first began the day after one
   length on (its first was a day longer): a correction made in one then still counts (adjOf). */
function layout(s0, until, plan, day) {
  const b = (k) => (k ? periodLater(s0, plan, k) : s0);              // stretch k's first day
  let n = 1; for (; n < 400; n++) { const bn = b(n); if (!(bn <= until && (dayGap(bn, until) + 1) * 2 >= dayGap(bn, b(n + 1)))) break; }
  let k = 0; while (k < n - 1 && b(k + 1) <= day) k++;
  const last = k === n - 1; return { start: b(k), end: last ? until : b(k + 1), last, reg: b(k + 1) };
}
export const lastDayOf = (start, plan) => daysLater(periodLater(start, plan), -1);   // v364: a stretch's last day when it runs its length (Ends' "After 4 weeks")
export const spansOf = (plan, s0) => { const out = []; for (const x of (plan && Array.isArray(plan.spans) ? plan.spans : []).filter((x) => !!x && typeof x === "object" && ISO_DAY.test(String(x.start || "")) && ISO_DAY.test(String(x.end || "")) && x.end >= x.start && (!s0 || x.start >= s0)).sort((x, y) => x.start.localeCompare(y.start))) if (!out.length || x.start > out[out.length - 1].end) out.push(x); return out; };   // v364: a renewing package's stretches whose last day he set (Ends), { start, end }, in order, none before it started, none overlapping
// v364: Plan & Access's Starts and Ends tell the stretch she is in (day: the app's own day): its first day, and its last (a Pause package's own last day,
// however far on; a renewing one's, the day before it renews). natural: the last day one length gives (Ends' "After 4 weeks").
export function planDates(plan, day) {
  if (!plan || plan.kind !== "monthly" || !ISO_DAY.test(String(day || ""))) return null;
  const per = stretchOf(plan, day);
  if (!per) { const s = ISO_DAY.test(String(plan.startedOn || "")) ? plan.startedOn : ""; return { start: s, end: "", natural: s ? lastDayOf(s, plan) : "", renew: false }; }   /* a Pause package with no last day (one from before +4 weeks): Active, no end */
  const start = per.start, end = per.renew ? daysLater(per.end, -1) : String(plan.until || "");
  return { start, end, natural: per.reg ? daysLater(per.reg, -1) : lastDayOf(start, plan), renew: !!per.renew };   /* ((R1a-3) its own length's last day as its stretches are laid: from the 31st, Nov 30 to Dec 30) */
}
export function startPlan(plan, start) {                              // Starts: the package starts over on that day: one length from it, its count from 0 (no correction, nothing carried in, no last day he set)
  const n = { ...plan, startedOn: start };
  for (const f of ["adjust", "adjustFor", "adjustBy", "adjustPrev", "adjustPrevFor", "spans", "carryFrom"]) delete n[f];
  if (doneOf(n) === "renew") { delete n.until; if (n.carry === true) n.carryFrom = { start, n: 0 }; } else n.until = lastDayOf(start, n);
  return n;
}
export function endPlan(plan, day, end) {                             // Ends: the stretch she is in ends on that day; a renewing package's next starts the day after, one length each from there
  const d = planDates(plan, day); if (!d || !d.start || !ISO_DAY.test(String(end || "")) || end < d.start) return plan;
  if (!d.renew) { if (plan.startedOn && d.start > plan.startedOn) { const q0 = stretchOf({ ...plan, until: end }, end); if (q0 && q0.start && q0.start < d.start) plan = { ...plan, startedOn: d.start }; }   /* ((v364's round 5, R5-3) a day early in the stretch she is in would fold it into the one before (a last stretch under half a length): hers stays hers, laid from its first day) */
    const q = stretchOf({ ...plan, until: end }, end), s = q && q.start ? q.start : d.start, own = q && q.reg ? daysLater(q.reg, -1) : lastDayOf(s, plan), keep = spansOf(plan, plan.startedOn).filter((x) => x.start < s).map((x) => (x.end >= s ? { start: x.start, end: daysLater(s, -1) } : x)), spans = end === own ? keep : [...keep, { start: s, end }], n = { ...plan, until: end }; if (spans.length) n.spans = spans.slice(-60); else delete n.spans; return n; }   /* ((v364's round 3, R3-2) a Pause package keeps the day he set too (its stretches are laid by until and never read it): his edit of the package to Renew keeps it, a Sunday that is one length on included; ((round 4, R4-3, R4-5, R4-6) as the stretch that day ends, as Pause lays it (time bought ahead too), an older one running into it cut the day before) */
  const keep = spansOf(plan, plan.startedOn).filter((x) => x.start < d.start).map((x) => (x.end >= d.start ? { start: x.start, end: daysLater(d.start, -1) } : x));   /* (one that ran into this stretch, after his Length changed: it now ends the day before) */
  const back = end === d.natural && (() => { const w = planDates({ ...plan, spans: keep }, d.start); return !!w && w.start === d.start && w.end === end; })();   /* ((round 2, R2-3) After N takes the span off only where the stretches then lay the same days: after his Length changed they no longer do) */
  const spans = back ? keep : [...keep, { start: d.start, end }], n = { ...plan };
  if (spans.length) n.spans = spans.slice(-60); else delete n.spans;
  return n;
}
export const planRunning = (plan, day) => { const d = planDates(plan, day); return !!d && !!d.start && d.start <= day && (d.renew || !d.end || d.end >= day); };   // started, and not over: a new Starts starts it over (asked first)
const ONE_MONTH = { length: 1, unit: "months" }, words2 = (a, b) => (a && b ? a + " and " + b : a || b), nWord = (n, u) => n + " " + (n === 1 ? u.replace(/s$/, "") : u);
export const spanWords = (start, end, unit) => {                      // v364: how long a stretch runs, its first day and its last both counted ("4 weeks and 2 days", "3 weeks and 6 days", "1 month and 3 days", "30 days"), in the package's own unit
  const next = daysLater(end, 1);
  if (unit === "months") { let m = 0; while (m < 1200 && periodLater(start, ONE_MONTH, m + 1) <= next) m++; return words2(m ? nWord(m, "months") : "", dayGap(periodLater(start, ONE_MONTH, m), next) ? nWord(dayGap(periodLater(start, ONE_MONTH, m), next), "days") : "") || "0 days"; }
  const n = Math.max(0, dayGap(start, next)); if (unit === "days") return nWord(n, "days");
  return words2(Math.floor(n / 7) ? nWord(Math.floor(n / 7), "weeks") : "", n % 7 ? nWord(n % 7, "days") : "") || "0 days";
};
export const lengthWords = (plan, start, end, natural) => {          // (v364's round 11, R11-1; round 12, R12-1) a months package's stretch counted in her own months, on the days her months begin (from the 31st: Nov 30, Dec 31, Jan 31, Feb 28 ...): her own length reads its own, a day less a day less, and days added past it count in her months from there; weeks and days as spanWords
  if (planUnit(plan) !== "months" || !ISO_DAY.test(String(natural || "")) || !ISO_DAY.test(String(start || "")) || !ISO_DAY.test(String(end || ""))) return spanWords(start, end, planUnit(plan));
  const L = planLen(plan), reg = daysLater(natural, 1), next = daysLater(end, 1), past = doneOf(plan) === "renew" ? spansOf(plan, plan.startedOn).filter((x) => x.end < start).pop() : null, s0 = past ? daysLater(past.end, 1) : ISO_DAY.test(String(plan.startedOn || "")) ? plan.startedOn : start;
  const k = (Number(start.slice(0, 4)) - Number(s0.slice(0, 4))) * 12 + Number(start.slice(5, 7)) - Number(s0.slice(5, 7)), on = k >= 0 && monthsLater(s0, k) === start && monthsLater(s0, k + L) === reg;   /* her stretch on the days her months begin: from the day it started, or after the last stretch set by hand before hers (Renew) */
  const at = (i) => (on ? monthsLater(s0, k + i) : i < L ? monthsLater(start, i) : monthsLater(reg, i - L));   /* (else her own length from her first day, then on from where it ends: round 11's reading) */
  let m = 0; while (m < 1200 && at(m + 1) <= next) m++;
  const days = dayGap(at(m), next); return words2(m ? nWord(m, "months") : "", days ? nWord(days, "days") : "") || "0 days";
};
export const sundayAfter = (iso) => daysLater(iso, (7 - new Date(iso + "T12:00:00").getDay()) % 7);   // v364: the first Sunday on or after a day (Ends' "Sunday after 4 weeks")
const inStretch = (per, d) => !!d && d >= per.start && (per.renew || per.open ? d < per.end : d <= per.end);
export const inAnyStretch = (plan, day) => { const per = stretchOf(plan, day); return !!per && inStretch(per, day); };   // (round 2, R2-7) a day a stretch of hers holds
const adjOne = (plan, start) => { if (plan.adjustFor === start) return parseInt(plan.adjust, 10) || 0; const m = plan.adjustBy; if (m && typeof m === "object" && !Array.isArray(m) && Object.prototype.hasOwnProperty.call(m, start)) return parseInt(m[start], 10) || 0; return plan.adjustPrevFor === start ? parseInt(plan.adjustPrev, 10) || 0 : null; };
export const stretchAdj = (plan, start) => adjOf(plan, start);   // v364 (round 1, R1a-4): the correction a stretch's count reads, for Change Count to open at
const adjOf = (plan, start) => { const v = adjOne(plan, start); if (v != null) return v; if (!(planUnit(plan) === "days" && planLen(plan) === 1)) { const w = adjOne(plan, daysLater(start, 1)); if (w != null) return w; } return 0; };   /* (v364: a Pause package's stretch after its first began a day later before v364: a correction made in it then still counts, on a package that renews since too; a day later is never another stretch's first day but for a 1-day package) */   /* ((round 4, R4-8) every stretch's own, kept in adjustBy: the carry walk reads them all) */   // (round 1, R1-7) a stretch's own correction; the stretch before keeps its own once a new one is saved (adjustPrev)
export function periodSessions(plan, list, todayIso = localIso(new Date())) {   // { used, size, left, complete, per } for the stretch that holds todayIso; null for a package with no sessions inside
  if (!plan || plan.kind !== "monthly" || !(parseInt(plan.size, 10) > 0)) return null;
  const per = stretchOf(plan, todayIso); if (!per) return null;
  const size = parseInt(plan.size, 10), count = (p) => Math.max(0, list.filter((t) => countsAsSession(t) && inStretch(p, effDate(t))).length + adjOf(plan, p.start));
  let carried = 0;   /* ((rounds 2-3, R2-13, R3-1) the ones carried in are used first and never carry again: worked forward from its first stretch, each one's own unused ones carry once) */
  if (plan.carry === true && per.renew && per.start > String(plan.startedOn || "")) {   /* ((round 4, R4-6) her sessions counted per stretch in one pass, then one step a stretch) */
    const by = new Map(); for (const t of list) { if (!countsAsSession(t)) continue; const d = effDate(t); if (!d || d >= per.start) continue; const q = stretchOf(plan, d); if (q && inStretch(q, d)) by.set(q.start, (by.get(q.start) || 0) + 1); }
    const cf = plan.carryFrom && typeof plan.carryFrom === "object" && /^\d{4}-\d{2}-\d{2}$/.test(String(plan.carryFrom.start || "")) ? plan.carryFrom : null;   /* ((round 5, R5-3) where his edit of the package left the count: Carry over turned on, or its size changed; nothing before it counts again under the new settings) */
    let q = cf && cf.start <= per.start ? stretchOf(plan, cf.start) : null; if (q) carried = Math.max(0, parseInt(cf.n, 10) || 0);   /* ((round 6, R6-1) none without it: a plan from before v362 never counted its carry, and starts where his app writes it, its stretch now) */
    for (let i = 0; i < 400 && q && q.start < per.start; i++) { carried = Math.max(0, size - Math.max(0, Math.max(0, (by.get(q.start) || 0) + adjOf(plan, q.start)) - carried)); q = stretchOf(plan, q.end); }
  }
  const used = count(per), total = size + carried;
  return { used, size: total, carried, left: Math.max(0, total - used), complete: used >= total, per };
}
export function periodSessionNo(plan, list, t, todayIso = localIso(new Date())) {   // "Session 3 of 8": the workout's place among its own stretch's sessions (done ones by their day, then the planned ones), as sessionNo numbers a 10-pack's
  if (!plan || plan.kind !== "monthly" || !(parseInt(plan.size, 10) > 0) || !t) return null;
  const takes = (x) => lateCancelled(x) || (!!x.inPerson && !x.skippedAt && x.missed !== true), day = effDate(t) || String(t.date || "");
  const per = takes(t) && day ? stretchOf(plan, day) : null; if (!per || !inStretch(per, day)) return null;
  const by = (a, b) => effDate(a).localeCompare(effDate(b)) || (a.createdAt || "").localeCompare(b.createdAt || ""), fin = (x) => !!x.completedAt || lateCancelled(x);
  const ahead = (x) => lateCancelled(x) && (effDate(x) || "") > todayIso;   /* (round 1, R1-4: round 45's rule) a Late cancel of a day still to come takes its place among the planned ones by its day */
  const mine = list.filter((x) => takes(x) && inStretch(per, effDate(x) || String(x.date || ""))), done = mine.filter((x) => fin(x) && !ahead(x)).sort(by), planned = mine.filter((x) => ahead(x) || (!fin(x) && (x.id === t.id || (effDate(x) || "") >= todayIso))).sort(by);
  const p = fin(t) && !ahead(t) ? done.findIndex((x) => x.id === t.id) + 1 : done.length + planned.findIndex((x) => x.id === t.id) + 1;
  const n = p + adjOf(plan, per.start); if (p < 1 || n < 1) return null;
  return { n, size: (periodSessions(plan, list, day) || { size: parseInt(plan.size, 10) }).size };   /* (of the stretch's own total: its carried ones too) */
}
export const sessionsHeld = (plan, list) => { if (!plan || plan.kind !== "sessions" || doneOf(plan) !== "pause") return false; const p = planProgress(plan, list); return !!p && p.used >= Math.max(1, parseInt(plan.packs, 10) || 1) * p.size; };   /* a Sessions package that pauses when done: every session bought is used (Renew on the card buys the next) */
// The client's card's Plan pop-up, a package picked: { plan, planHistory } (planHistory only when it changed; an empty list means none left). As v311 had it: a
// session package moved to another goes on from its open package (nextPlan, carryOver: the audit's #10), now keeping the finished packages it moves out of adjust in
// carried (v312, the owner's ask, 16 Nov 2026: "fix that as well", so Sessions keeps the corrections); anything else puts the plan left on record (planHistory, the
// last 20) and starts today. A plan left today and picked again the same day (a mis-pick put right through None, a monthly plan or another plan on record) comes back
// exactly as it was (v312, the checks: put back by hand with Change, its sessions counted twice). The v312 checks tried more (every pick of a day as a draft) and
// found each version changed a number in another route; a mis-pick through another session package reads as v311 did (Sessions stays right through carried).
export function planSwitch(c, pk, list, todayIso) {
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v), old = c && isObj(c.plan) && c.plan.id ? c.plan : null, hist0 = c && Array.isArray(c.planHistory) ? c.planHistory : [];
  const again = pk ? [...hist0].reverse().find((h) => isObj(h) && h.id === pk.id && h.endedOn === todayIso) || null : null;
  const carry = !again && !!(pk && old && old.kind === "sessions" && pk.kind === "sessions");
  let hist = again ? hist0.filter((h) => h !== again) : hist0;
  if (old && !carry) hist = [...hist, { ...old, endedOn: todayIso }].slice(-20);
  let plan;
  const from = old || [...hist0].reverse().find(isObj) || null;   /* v361 (round 2, R2-6): the time away goes on with her: from the plan left, or with None now, from the newest on record */
  if (again) { const { endedOn, ...was } = again, live = awayLive(from, todayIso), ended = (a) => a.week === true && !!a.until && a.until < todayIso, mine = awayList(was).filter(ended), since = awayList(from).filter((a) => ended(a) && !mine.some((m) => m.from === a.from) && awayList(was).some((w) => w.from === a.from && (!w.until || w.until >= a.until))); plan = { ...was }; if (mine.length || since.length || live.length) plan.away = [...[...mine, ...since].map((a) => ({ ...a })), ...live]; else delete plan.away; }   /* picked again the same day: its own weeks over, those of its time away ended meanwhile on the plan left ((round 3, R3-2): they count, as they would have here), and the time away as it is now (set or ended since) */
  else { plan = nextPlan(old, pk, list, todayIso); if (plan && !old) { const live = awayLive(from, todayIso); if (live.length) plan.away = live; } }
  return { plan, planHistory: hist !== hist0 ? hist : null };
}
export const carryOver = (plan, list) => { const p = planProgress(plan, list); return p ? p.used - (p.complete ? 0 : p.inPack) : 0; };   // (15 Nov 2026, the audit's #10) the sessions of the packages already finished: a switch to another size goes on from the open one
export const sessionNo = (plan, list, t) => {                      // "Session 3 of 10": finished in-person workouts rank by the day they were finished (the card's count); a planned one comes after them, in date order
  const takes = (x) => lateCancelled(x) || (!!x.inPerson && !x.skippedAt && x.missed !== true);   /* (v355: a Late cancel takes its number, as a session done) */
  if (!plan || plan.kind !== "sessions" || !(plan.size > 0) || !t || !takes(t) || effDate(t) < (plan.startedOn || "")) return null;
  const by = (a, b) => effDate(a).localeCompare(effDate(b)) || (a.createdAt || "").localeCompare(b.createdAt || "");
  const since = list.filter((x) => takes(x) && effDate(x) >= (plan.startedOn || ""));
  const todayIso = localIso(new Date()), ahead = (x) => lateCancelled(x) && effDate(x) > todayIso;   /* (round 45: a Late cancel of a day still to come takes its place among the planned ones by its day, so a session planned before it keeps its number once done) */
  const done = since.filter((x) => (x.completedAt || lateCancelled(x)) && !ahead(x)).sort(by), planned = since.filter((x) => ahead(x) || (!x.completedAt && !lateCancelled(x) && (x.id === t.id || effDate(x) >= todayIso))).sort(by);   // a planned workout left behind unfiled does not take a number from the ones ahead
  const wk = awayWeeks(plan, todayIso), fin = (t.completedAt || lateCancelled(t)) && !ahead(t), di = fin ? done.findIndex((x) => x.id === t.id) : -1;   /* v361: a week away that uses a session takes its number on the day it began, as a session done that day */
  const p = fin ? (di < 0 ? 0 : di + 1 + wk.filter((d) => d <= effDate(t)).length) : done.length + wk.length + planned.findIndex((x) => x.id === t.id) + 1;
  const n = p + (parseInt(plan.adjust, 10) || 0); if (p < 1 || n < 1) return null;
  return { n: ((n - 1) % plan.size) + 1, size: plan.size, packNo: Math.floor((n - 1) / plan.size) + 1 };
};
export const planActive = (plan, day) => !plan || plan.kind !== "monthly" || !plan.until || plan.until >= day;   // a monthly plan past its day is over
export const planStarted = (plan, day) => !plan || plan.kind !== "monthly" || !ISO_DAY.test(String(plan.startedOn || "")) || !ISO_DAY.test(String(day || "")) || plan.startedOn <= day;   // v365 (his rule of 8 Dec 2026: "until friday her profile is inactive for her"): a Time package set to start on a later day has not started; she sees no workouts until that day, as a pause
// v315, the owner's ask (17 Nov 2026): "maybe under clients name I can have their age and location ? in the way apple would do it" (his picks after the
// pictures: age · city · the client's day and time; the city from the phone's time zone). One grey line under a client's name, in the coach's view only:
// "34 years old · Tokyo · Tue 3:00 AM". The age as Health's Medical ID writes it ("42 years old"); the facts joined by " · " as Find My's people rows; the
// client's own day and time only while their clock differs from this device's (as Calendar adds a second zone); the place is the time zone the client's
// phone last reported (c.zone = { zone, at }, written by client_set_zone), named by its city. A report more than a day old: how long ago instead of the
// time ("3 days ago"), as Find My does. A part not known is left out; nothing known, no line.
export const zoneCity = (zone) => { const z = String(ZONE_NOW.get(zone) || zone || ""); if (!z.includes("/") || /^(Etc|SystemV|US|Canada|Mexico|Brazil|Chile)\//.test(z)) return ""; return z.slice(z.lastIndexOf("/") + 1).replace(/_/g, " "); };   // "Asia/Tokyo" → "Tokyo", "America/Los_Angeles" → "Los Angeles"; "" for a zone with no city ("Etc/GMT+5"); an old name a report may still carry reads as today's ("Asia/Calcutta" → "Kolkata")
const offsetName = (zone, nowMs) => { try { const p = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date(nowMs)); return (p.find((x) => x.type === "timeZoneName") || {}).value || ""; } catch (_) { return ""; } };   // "GMT+9": a zone with no city is named by its offset
export const zoneName = (zone, nowMs) => zoneCity(zone) || offsetName(zone, nowMs);   // the place as the line under the name writes it: the city, or for a zone with no city its offset ("GMT-8", never IANA's inverted "Etc/GMT+8") (v316, the check rounds)
const wallFmt = new Map();
const wallClock = (zone, nowMs) => { let f = wallFmt.get(zone); if (f === undefined) { try { f = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); } catch (_) { f = null; } wallFmt.set(zone, f); } return f ? f.format(new Date(nowMs)) : null; };
export const sameClock = (a, b, nowMs) => { const x = wallClock(a, nowMs); return x != null && x === wallClock(b, nowMs); };   // two zones whose clocks read the same now (Vancouver and Los Angeles: no time shown)
export const agoWords = (atMs, todayIso) => { const d = Math.round((Date.parse(todayIso + "T12:00:00") - Date.parse(localIso(new Date(atMs)) + "T12:00:00")) / 864e5); return d <= 1 ? "Yesterday" : d < 14 ? d + " days ago" : d < 60 ? Math.round(d / 7) + " weeks ago" : Math.round(d / 30.44) + " months ago"; };   // how long ago a report came, in this device's days
// v316 (the owner's decisions, 18 Nov 2026, after legal research): a client's own choices, kept by the server (choices, supabase/client-consent.sql).
// Health details show only once the client agreed in the app (a teen with a parent), the coach recorded a signed paper form, or they were saved before
// v316 and wait for the client's answer (read-only); the time zone reaches the coach only after Allow.
export const healthState = (c) => { const s = c && c.choices && typeof c.choices === "object" && c.choices.health && c.choices.health.state; return s === "agreed" || s === "paper" || s === "legacy" || s === "declined" ? s : "none"; };
export const healthShown = (c) => { const s = healthState(c); return s === "agreed" || s === "paper" || s === "legacy"; };   // health details may be shown (the coach's card, the age, the limits note)
const dayList = (days) => (Array.isArray(days) ? days : [days === undefined ? localIso(new Date()) : days]).filter(Boolean);   // the days a rule reads: the device's, and (main.js) the server's, Los Angeles's
const ageUnder = (birthday, days, n) => dayList(days).some((d) => { const a = ageOn(birthday, d); return a != null && a < n; });   // under n on any of these days: the phone is never less strict than the server (the check round: an 18th birthday in Tokyo before Los Angeles's)
export const isMinor = (c, days) => !!c && (c.minor === true || (Number.isInteger(c.minorUntil) && dayList(days).some((d) => +String(d).slice(0, 4) <= c.minorUntil)) || ageUnder(c.birthday, days, 18));   // the coach's Under 18 switch, the year kept after a Don't Allow (minorUntil: under 18 until that year ends), or a birthday under 18
export const minorBy = (c, days) => (!c ? "" : ageUnder(c.birthday, days, 18) ? "birthday" : c.minor === true ? "switch" : isMinor(c, days) ? "year" : "");   // what says so (the coach's switch can't overrule a birthday)
export const tooYoung = (birthday, days) => ageUnder(birthday, days, 13);   // the app is for 13 and up (COPPA)
export const youngRec = (c, days) => !!c && (tooYoung(c.birthday, days) || (Number.isInteger(c.minorUntil) && dayList(days).some((d) => +String(d).slice(0, 4) <= c.minorUntil - 5)));   // a client under 13: by the birthday, or by the year kept after the details went (the birth year + 18: under 13 until the end of that year less five, as the server's ft_young; the check round: a child whose details the coach deleted could agree again)
export const hasParent = (c) => { const p = c && c.choices && c.choices.health && c.choices.health.parent; return !!p && typeof p === "object"; };   // a parent or guardian agreed too: by name in the app, or signed the paper form
export const needsParent = (c, days) => { const s = healthState(c); return (s === "agreed" || s === "paper") && !hasParent(c) && isMinor(c, days); };   // agreed alone (in the app, or a paper form signed alone) and known to be under 18 since: read-only until a parent or guardian agrees too (the policy's promise; the server's guard keeps the same: client-consent.sql ft_needs_parent)
export const healthEditable = (c, days) => { const s = healthState(c); return (s === "agreed" || s === "paper") && !needsParent(c, days); };   // and changed
export const birthdayOpen = (c, days) => healthEditable(c, days) || (needsParent(c, days) && c.minor !== true);   // the date of birth can still be put right while a parent is awaited (a teen year picked by mistake), unless the coach's switch decides (the server's guard lets the birthday through the same way)
export const heldLive = (c, h) => { const at = c && c.choices && c.choices.health && c.choices.health.at; return !!h && (!at || (Date.parse(at) || 0) <= (Date.parse(h.at) || 0)); };   // a parent's wait marked on the phone (an Agree refused for one) still stands: no newer health answer on record (a Don't Allow, a parent's Disagree, the coach's withdrawal or paper form) (the check rounds)
export const shareState = (c, days) => { const s = c && c.choices && typeof c.choices === "object" && c.choices.share; const st = s && typeof s === "object" ? s.state : ""; if (st === "deny") return "deny"; if (st !== "allow") return ""; return isMinor(c, days) && !(s.parent && typeof s.parent === "object") ? "parent" : "allow"; };   // v373 (his pick A, 10 Dec 2026): sharing health details in an emergency, its own yes ("" = never asked; "parent": allowed alone, then known to be under 18, so a parent or guardian answers too)
// v374 (his asks of 11 Dec 2026: "Yes I want to be able to legally track clients under 13 workouts ... sometimes I have clients who want me to train their
// children", the parent agreeing in the app, and his rule "for children under 13 I can only collect their name and dob ... phone number and email will be the
// parents one"; the approved pictures in .claude/mockups/clients-top/Child-*.jpg): a client under 13 is a child client. The date of birth (or the year kept
// after it was deleted) decides, as everywhere else (youngRec): no flag. A child never signs in; a parent or guardian (parent: { id } one of his clients, or
// { name, phone, email } someone else) agrees to keep the training records, in their own app or on his phone (choices.child, server-owned: client-child.sql).
export const isChild = (c, days) => { if (!c) return false; if (tooYoung(c.birthday, days)) return true; if ((c.birthday != null && c.birthday !== "") || !Number.isInteger(c.minorUntil)) return false; const ys = dayList(days).map((d) => +String(d).slice(0, 4)), y13 = c.minorUntil - 5; return ys.every((y) => y < y13) || (ys.some((y) => y <= y13) && !String(c.email || "").trim() && !!parentOf(c)); };   // (check round 1, A-11, A-12) with no date, by the year kept only while it says under 13 for certain; in the year she turns 13 the year can't tell 12 from 13: a client who signs in stays one, a child with no sign-in stays one (the server's ft_child)
export const parentOf = (c) => { const p = c && c.parent; return p && typeof p === "object" && !Array.isArray(p) && ((typeof p.id === "string" && p.id) || (typeof p.name === "string" && p.name.trim())) ? p : null; };   // { id } or { name, phone, email }, or none
export const childState = (c) => { const s = c && c.choices && typeof c.choices === "object" && c.choices.child && typeof c.choices.child === "object" ? c.choices.child.state : ""; return s === "agreed" || s === "declined" ? s : ""; };   // the parent's answer: "" while waiting
export const childReady = (c, days) => (!isChild(c, days) && !(childState(c) === "declined" && !!parentOf(c))) || childState(c) === "agreed";   // (check round 1, A-10: a parent's Don't Allow keeps the records shut at 13 too, until the coach deletes them or a parent agrees)   // a child's workouts are planned and logged only once a parent agreed
export const kidsOf = (c) => (c && Array.isArray(c.kids) ? c.kids.filter((k) => k && typeof k === "object" && typeof k.id === "string" && k.id) : []);   // on a parent's record: the children linked to them ({ id, first }, written by the coach)
export const kidAnswer = (c, kid) => { const k = c && c.choices && typeof c.choices === "object" ? c.choices.kids : null, a = k && typeof k === "object" ? k[kid] : null; return a && typeof a === "object" && (a.state === "agreed" || a.state === "declined" || a.state === "gone") ? a : null; };   // ('gone': the child is 13 now, nothing to answer: check round 1, A-4)   // the parent's own answer about a child (their app asks no more)
export const zoneState = (c) => { const s = c && c.choices && typeof c.choices === "object" && c.choices.zone && c.choices.zone.state; return s === "allow" || s === "deny" ? s : ""; };   // "" = never asked
export const HEALTH_KEYS = ["birthday", "sex", "height", "bodyWeight", "heightUnit", "bodyUnit", "health"];   // the health details a Don't Allow deletes (the server's guard strips the same)
export const keepTeenYear = (rec, was, days) => { if (!rec) return; if (rec.birthday != null && rec.birthday !== "") { delete rec.minorUntil; return; } if (!was || !ageUnder(was, days, 18)) return; const y = +String(was).slice(0, 4) + 18; if (!(Number.isInteger(rec.minorUntil) && rec.minorUntil >= y)) rec.minorUntil = y; };   // v373 (check round 2, E-2): a date of birth under 18 deleted (Delete Date of Birth) leaves the year the client turns 18, as dropHealth and the server's guard do: a parent is still asked, under 13 still refused; (check round 3, Q-2) a date entered again replaces it: the date decides
export const yearMine = (mine, rec) => !!mine && (mine.has("minorUntil") || (mine.has("birthday") && !!(rec && rec.birthday)));   // v373 (check round 6, T-1): the coach's copy keeps its own year kept, never the server's, only when this device changed it (its Delete of a teen date, Under 18 switched off) or when a date of birth it entered still stands (the date decides: check round 4, R-5); a date entered then deleted, or Under 18 switched on, takes the server's year again
export const dropHealth = (rec, days) => { if (!rec.dobAt) { if (ageUnder(rec.birthday, days, 18)) rec.minorUntil = +String(rec.birthday).slice(0, 4) + 18; delete rec.birthday; } for (const k of HEALTH_KEYS) if (k !== "birthday") delete rec[k]; return rec; };   // v373: a date of birth set since v373 (dobAt) is the profile's and stays; one set before keeps the old promise and goes with the details   // as the server's ft_drop_health: the details go, a birthday under 18 leaves the year the client turns 18 (never the date)
export const applyChoice = (rec, kind, answer, parent, at, days, by = "client", id = null) => {    // an answer laid on a client record as the server writes it (client_set_choice): the phone shows it at once, and a sync keeps it while it is on its way
  if (!rec || typeof rec !== "object") return rec;
  const ch = rec.choices && typeof rec.choices === "object" ? { ...rec.choices } : {};
  if (kind === "zone") { ch.zone = { state: answer, at, by }; if (answer === "deny") delete rec.zone; }
  else if (String(kind).startsWith("kid:")) ch.kids = { ...(ch.kids && typeof ch.kids === "object" && !Array.isArray(ch.kids) ? ch.kids : {}), [String(kind).slice(4)]: { state: answer === "agree" ? "agreed" : "declined", at, via: "app", ...(id ? { id } : {}) } };   // v374: a parent's answer about a child, as client_set_child marks it on their own record
  else if (kind === "share") ch.share = { state: answer, at, by, ...(answer === "allow" && parent ? { parent: { name: parent, at } } : {}), ...(id ? { id } : {}) };   // v373: nothing is deleted either way (it only says whether the coach may pass the details on in an emergency)
  else if (kind === "health") { if (answer === "agree") ch.health = { state: "agreed", at, by, ...(parent ? { parent: { name: parent, at } } : {}), ...(id ? { id } : {}) }; else { ch.health = { state: "declined", at, by, ...(id ? { id } : {}) }; dropHealth(rec, days); } }
  rec.choices = ch; return rec;
};
const ageWords = (age) => age + (age === 1 ? " year old" : " years old");
export const clientLine = (c, nowMs, here, todayIso) => {             // the parts of the line, their kinds (age, place, time: the place and the time wear icons), and whether one of them is a clock to keep current
  const parts = [], kinds = []; let live = false; if (!c) return { parts, kinds, live };
  const age = ageOn(c.birthday, todayIso), s = zoneState(c) === "allow" ? c.zone : null, z = s && typeof s === "object" && inZone(s.zone) ? s.zone : "", at = z ? Date.parse(s.at) : NaN;
  if (age != null) { parts.push(ageWords(age)); kinds.push("age"); }
  if (z && !isNaN(at)) {
    const place = zoneCity(z) || offsetName(z, nowMs); if (place) { parts.push(place); kinds.push("place"); }
    if (!(here && sameClock(z, here, nowMs))) { if (nowMs - at > 864e5) parts.push(agoWords(at, todayIso)); else { parts.push(new Date(nowMs).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: z, ...hc() })); live = true; } kinds.push("time"); }
  }
  return { parts, kinds, live };
};
export const ownLine = (c, nowMs, here, todayIso) => {                // v316 (the owner's pick: "Their own line"): the client's own page, their age and the city of the phone's own time zone, read on the phone (nothing sent), no time
  const parts = [], kinds = []; if (!c) return { parts, kinds };
  const age = ageOn(c.birthday, todayIso); if (age != null) { parts.push(ageWords(age)); kinds.push("age"); }
  const place = here && inZone(here) ? zoneCity(here) || offsetName(here, nowMs) : ""; if (place) { parts.push(place); kinds.push("place"); }
  return { parts, kinds };
};
export const daysLeft = (until, days) => Math.round((Date.parse(until) - Date.parse(days.slice().sort().pop())) / 864e5);   // v315: a monthly plan's days left, counted from the later of these days (the device's and the server's, Los Angeles), as planOver ends it
export const planOver = (c, days) => !!c && (!!c.paused || days.some((d) => !planActive(c.plan, d)));   // v315: paused by hand, or a monthly plan past its day on any of these clocks (the page passes its own day and the server's, Los Angeles: a phone in Hawaii past Los Angeles midnight gets no workouts from the server, so its page says Plan ended too, never an empty list)
// v415 (his rule of 30 Dec 2026, Apple's capitals on every label): a reason is kept as it always was (the chips' data-reason: "No time", counted by the Attendance
// card, compared for the Discomfort note, sent in his alerts as it is) and shown with Apple's capitals; any other words are shown as they were kept.
const REASON_SHOWN = new Map([["No time", "No Time"], ["Rest day", "Rest Day"], ["Short on time", "Short on Time"]]);
export const reasonText = (r) => { const s = String(r || "").trim(); return REASON_SHOWN.get(s) || s; };
export const setsOf = (r) => Math.max(1, clamp(parseInt(r.sets, 10) || 4, 0, 20));
// v395 (the owner's extra sets design, 26 Dec 2026): the sets she added herself on top of his plan (r.extra, from the + beside her last planned set); his planned
// sets are the rest, never fewer than one. Copies, Copy to several days and Save as template go back to his number (freshRow); her History keeps hers.
export const extraOf = (r) => (r ? Math.min(clamp(parseInt(r.extra, 10) || 0, 0, 19), setsOf(r) - 1) : 0);
export const plannedOf = (r) => setsOf(r) - extraOf(r);
// v395 (his picks, 26 Dec 2026, after the pictures Finished-cards-one-rule, Two-checkmarks and Superset-checkmarks): a finished exercise's status, one rule for
// every card: line 1 = a checkmark and his sets ("\u2713 3 of 3 sets"), then a second checkmark and her extra sets ("\u2713 1 of 2 extra sets"; none of them done:
// "0 of 2 extra sets", no checkmark), each green when all were done and orange ("part") when only some were; line 2 = the reason, grey, only when she stopped
// short; nothing done at all = "Skipped \u00b7 <reason>", grey. Parts keep no-break spaces inside, so a narrow line breaks only between them.
export const rowStatus = (r, closed = !!(r && r.done)) => {
  const n = setsOf(r), x = extraOf(r), p = n - x, d = Math.min(doneCount(r), n), why = reasonText(r && r.earlyReason), nb = (s) => s.replace(/ /g, "\u00a0");
  if (d === 0) return { skipped: closed, short: true, lines: closed ? [[{ t: "Skipped" + (why ? " \u00b7 " + why : ""), k: "" }]] : [] };
  const line = [{ t: nb("\u2713 " + Math.min(d, p) + " of " + p + (p === 1 ? " set" : " sets")), k: d >= p ? "ok" : "part", mark: true }];
  if (x > 0) { const e = Math.max(0, d - p); line.push({ t: nb((e ? "\u2713 " : "") + e + " of " + x + " extra " + (x === 1 ? "set" : "sets")), k: e >= x ? "ok" : "part", mark: e > 0 }); }
  return { skipped: false, short: d < n, lines: why && d < n ? [line, [{ t: why, k: "" }]] : [line] };
};
export const lineText = (line) => line.map((x, i) => (i ? (x.sep ? " \u00b7 " : " ") : "") + x.t).join("");
// v313 (the owner's rule, 17 Nov 2026: "superset will always have the same number as default", and one exercise may have fewer, set in its "…"): the card's
// sets button moves the superset's own number, the exercises at the card's most; one given fewer keeps them, unless the superset goes below them (then it follows).
export const cardSetsTo = (was, most, n) => (was >= most ? n : Math.min(was, n));
// The sets an exercise holds something on: its sets done (one finished before the set counter existed: all its own), and any set with a weight or reps in it.
export const loggedSets = (r) => { let n = Math.min(doneCount(r), setsOf(r)); for (const a of [r.weights, r.repsDone]) for (let i = (a || []).length - 1; i >= n; i--) if (String(a[i] == null ? "" : a[i]).trim()) { n = i + 1; break; } return n; };

// "W", "Wa", "Wb" … = warm-up: groups like a number and sorts before 1; then the numbers with their letters; anything else last, by its text
export const labelKey = (l) => { const s = String(l || "").trim(); const m = s.match(/^(\d+)\s*([a-z]*)/i); if (m) return [parseInt(m[1], 10), m[2].toLowerCase()]; const w = s.match(/^w\s*([a-z]?)$/i); return w ? [-1, w[1].toLowerCase()] : [Infinity, s.toLowerCase()]; };
export const cmpLabel = (a, b) => { const [an, as] = labelKey(a), [bn, bs] = labelKey(b); return an - bn || (as < bs ? -1 : as > bs ? 1 : 0); };
export function groupKey(label, index) {
  const s = String(label || "").trim().toLowerCase();
  const m = s.match(/^(\d+)/);
  if (m) return m[1];
  return /^w\s*[a-z]?$/i.test(s) ? "w" : (s || "row-" + index);
}
// v357 (the owner's ask of 6 Dec 2026: "sometimes my clients forget to click the last finish workout button"; his picks after the pictures in
// .claude/mockups/auto-finish/): a workout still open, with at least one exercise or one whole superset logged in full (a warm-up's card is not an
// exercise of the workout; an exercise finished early or skipped is not in full), finishes by itself, dated at its last set; less ends Missed. When:
// since v397 at a midnight (autoFinishAt), until then 24 hours after the last set. loggedAt: when a set was completed (the server's clock for hers,
// client-log-set.sql; the device's for the coach's own logging). An Undo of such a finish leaves autoOff (its time): only a set logged after it brings
// the rule back. Sets logged before v357 carry no time: never.
export const AUTO_FINISH_MS = 24 * 3600e3;                            // how long the coach's app leaves a resumed workout alone (v395, check round 1, A6)
// v395 (his rules of 26 Dec 2026, the add-set design): Resume workout on a workout finished early (her app, his Client view) keeps the finish it takes back
// (wasDoneAt, wasBy, wasZone) and the moment it was tapped (resumedAt), with no autoOff. Her last change after it (a set completed, loggedAt, or a weight
// or reps changed, editedAt: both the server's time for hers) dates the next finish, hers or the app's ("count the time of when she last edited ... when
// pressed finish workout again still shows the time of last edit"); none since: the old finish comes back as it was. Left alone, the app finishes it
// RESUME_IDLE_MS after her last change, or after the tap ("app automatically ... after an hour of inactivity"). A finish day picked by hand (dayPicked,
// the finish day change) stays: only the clock time follows her last change.
export const RESUME_IDLE_MS = 3600e3;
export const lastChangeAt = (t, till = Infinity) => { let m = null; for (const r of (t && Array.isArray(t.rows) ? t.rows : [])) for (const k of ["loggedAt", "editedAt"]) { const a = r && typeof r[k] === "string" ? Date.parse(r[k]) : NaN; if (!isNaN(a) && a <= till && (m == null || a > m)) m = a; } return m; };
const clockFmt = new Map();
const clockIn = (at, zone) => { let f = clockFmt.get(zone || ""); if (f === undefined) { try { f = new Intl.DateTimeFormat("en-US", { ...(zone ? { timeZone: zone } : {}), hour: "2-digit", minute: "2-digit", hourCycle: "h23" }); } catch (_) { f = null; } clockFmt.set(zone || "", f); } if (!f) return null; const p = f.formatToParts(new Date(at)), g = (n) => parseInt((p.find((x) => x.type === n) || {}).value, 10); return (g("hour") % 24) * 60 + g("minute"); };
export const atOnDay = (at, day, zone) => {                         // the same clock time as `at`, on `day`, on the clock where `zone` is (this device's own when none is known)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || "") || !Number.isFinite(at)) return at;
  const z = zone && inZone(zone) ? zone : "", cur = z ? dayIn(at, z) : localIso(new Date(at)); if (!cur || cur === day) return at;
  let t = at + Math.round((Date.parse(day + "T12:00:00Z") - Date.parse(cur + "T12:00:00Z")) / 864e5) * 864e5;
  const a = clockIn(at, z), b = clockIn(t, z); if (a != null && b != null && a !== b) { let d = a - b; if (d > 720) d -= 1440; if (d < -720) d += 1440; t += d * 60e3; }   // a daylight-saving step between the two days moves the clock by its hour: set right
  return t;
};
export const dayPickedFor = (t, at, zone) => { const m = Date.parse((t && t.dayMovedAt) || ""), dayOf = (ms) => (zone && dayIn(ms, zone)) || localIso(new Date(ms)); return isNaN(m) || dayOf(m) >= dayOf(at); };   // v397 (check round 4, older since v395): whether the day somebody picked belongs to the finish at `at`: picked on that finish's day or later. An Undo and a new finish take its marks away (setFinished), but the server's rule and an older version keep them
export const resumedFinishAt = (t) => {                              // the moment a resumed workout is finished at (her tap, his, or the app's): her last change since Resume, else the finish it took back; on a day picked by hand
  const ra = Date.parse((t && t.resumedAt) || ""); if (isNaN(ra)) return null;
  const lc = lastChangeAt(t), was = Date.parse(t.wasDoneAt || ""), at = lc != null && lc > ra ? lc : !isNaN(was) ? was : ra;
  const wz = t.wasZone && typeof t.wasZone === "object" && Date.parse(t.wasZone.at) === was ? t.wasZone.zone : "";
  if (!t.dayPicked || isNaN(was) || !dayPickedFor(t, was, wz)) return at;
  return atOnDay(at, (wz && inZone(wz) && dayIn(was, wz)) || localIso(new Date(was)), wz);
};
export const resumedRestores = (t) => { const ra = Date.parse((t && t.resumedAt) || ""), lc = lastChangeAt(t); return !isNaN(ra) && !(lc != null && lc > ra) && !isNaN(Date.parse(t.wasDoneAt || "")); };   // nothing changed since Resume: the old finish comes back as it was
export const lastSetAt = (t) => { let m = null; for (const r of (t && Array.isArray(t.rows) ? t.rows : [])) { const a = r && typeof r.loggedAt === "string" ? Date.parse(r.loggedAt) : NaN; if (!isNaN(a) && (m == null || a > m)) m = a; } return m; };
export const fullCard = (t) => {                                     // one card (an exercise, or a superset's exercises side by side under one number) with every planned set completed
  const cards = []; (t && Array.isArray(t.rows) ? t.rows : []).forEach((r, i) => { if (!r || typeof r !== "object") return; const k = groupKey(r.label, i); if (!cards.length || cards[cards.length - 1].k !== k) cards.push({ k, rows: [] }); cards[cards.length - 1].rows.push(r); });
  return cards.some((c) => c.k !== "w" && c.rows.every((r) => doneCount(r) >= plannedOf(r)));   // (planned: v397's check round 1, A-7: an extra set added and not done made the only whole exercise half a one, and the workout Missed)
};
// ---------- unfinished workouts (v397; the owner's asks of 26 and 27 Dec 2026, the pictures in .claude/mockups/unfinished/) ----------
// A workout still to do with a set logged, a warm-up's too ("if they log at leas one set including the warmup"), is In progress until midnight, then
// Unfinished for the whole next day ("after midnight it becomes unfinished ... orange"). At the midnight after that the app finishes it, dated at its last
// set, or it is Missed when not one whole exercise was done. One with every set done, only Finish not tapped, is never Unfinished: the app finishes
// it at the first midnight. Going on with it the next day makes it In progress again until the next midnight.
export const isStarted = (t) => !!t && Array.isArray(t.rows) && t.rows.some((r) => doneCount(r) > 0);
export const setsCount = (t) => { let done = 0, of = 0; for (const r of (t && Array.isArray(t.rows) ? t.rows : [])) { if (!r || typeof r !== "object") continue; const n = setsOf(r); of += n; done += Math.min(doneCount(r), n); } return { done, of }; };   // all its sets, the warm-up's too: "14 of 25 sets"
export const allDone = (t) => { const n = setsCount(t); return n.done >= n.of; };   // every set done. An exercise finished early leaves sets missing (check round 1, A-2: taken for done, a workout whose last exercises were finished early on its Unfinished day was finished by the app within a minute, before Finish workout could be tapped, and the coach's news went with it)
const isResumed = (t) => !!t.resumedAt && !isNaN(Date.parse(t.resumedAt));
export const appFinishes = (t) => { if (isResumed(t)) return true; const at = lastSetAt(t), off = typeof t.autoOff === "string" ? Date.parse(t.autoOff) : NaN; return at != null && !(!isNaN(off) && at <= off) && fullCard(t); };   // whether the app will finish it by itself, once its midnight comes
export const lastActiveAt = (t) => { let m = lastChangeAt(t); for (const k of ["resumedAt", "autoOff"]) { const a = t && typeof t[k] === "string" ? Date.parse(t[k]) : NaN; if (!isNaN(a) && (m == null || a > m)) m = a; } return m; };   // when it was last worked on: a set, a number changed, or its finish taken back
// What a workout still to do is: "plan", "going" (In progress), "part" (Unfinished) or "miss" (Missed). Its days are read on this device's own clock, as
// Missed always was; an hour's grace over midnight, for someone still training then. One begun ahead of its day, or moved to a later one, waits for that day.
export const openState = (t, todayIso, nowMs = Date.now()) => {
  const day = t.date || "";
  if (!isStarted(t)) return day && day < todayIso ? "miss" : "plan";
  const at = lastActiveAt(t), last = at == null ? "" : localIso(new Date(at));
  if (day === todayIso || last >= todayIso || (at != null && nowMs - at < RESUME_IDLE_MS)) return "going";
  const over = last > day ? last : day; if (!over || day > todayIso) return "plan";
  if (appFinishes(t) && allDone(t)) return "going";                    // the app's next look finishes it: never orange meanwhile
  return isResumed(t) || (at != null && fullCard(t)) || daysLater(over, 1) >= todayIso ? "part" : "miss";   // (a whole exercise done whose finish somebody took back: Unfinished until they decide. Check round 1, A-10: sets with no time, logged before v357 and brought back by an older backup, are never finished by the app: Missed after that one day, filed after its week as ever, never orange for good)
};
export const autoFinishAt = (t, now, idle = RESUME_IDLE_MS, zone = "") => {   // the moment the app's own finish is dated at (the last set), once its midnight has passed where the client is (zone; "": this device's own clock); else null. idle (v395): how long a resumed workout is left alone (his app: a day, check round 1, A6)
  if (!t || t.completedAt || t.skippedAt || !Array.isArray(t.rows) || !t.rows.length) return null;
  const dayOf = (ms) => (zone && dayIn(ms, zone)) || localIso(new Date(ms)), whole = allDone(t);
  if (isResumed(t)) { const ra = Date.parse(t.resumedAt), lc = lastChangeAt(t), base = lc != null && lc > ra ? lc : ra, gone = now - base; return gone >= idle || (whole && gone >= RESUME_IDLE_MS && dayOf(now) > dayOf(base)) ? resumedFinishAt(t) : null; }   // v395: a resumed workout left alone, an hour after her last change (or the tap); no full card asked for: it was finished before. v397 (check round 1, A-8): with every set done, at the first midnight in the coach's app too, as any other (it stood there In progress, flashing, most of the next day)
  if (!appFinishes(t)) return null;
  const at = lastSetAt(t); if (now - at < RESUME_IDLE_MS) return null;   // v397 (the owner's rule, 27 Dec 2026, in place of 24 hours after the last set): the second midnight, so Unfinished lasts the whole next day; the first when every set was done
  const plan = /^\d{4}-\d{2}-\d{2}$/.test(t.date || "") ? t.date : "";
  const over = (day) => { const last = day(at); return day(now) >= daysLater(!whole && plan > last ? plan : last, whole ? 1 : 2); };   // (one still to go on with, planned for a later day, waits for that day)
  return over(dayOf) && (!zone || over((ms) => localIso(new Date(ms)))) ? at : null;   // (in the coach's app the later of the two midnights, the client's and this device's own: its day here is over too, and the days between the finish and its last set, read on either clock, say which rule it came by: wasPart)
};
// The moment it was last worked on: its finish's own time, or, still open, its last set's (a resumed one's last change, or the finish it took back). A finish
// day somebody picked stays through a Resume and keeps only the clock of the last change (resumedFinishAt), so there it is that change itself (check round 5,
// G-13: the finish day changed to Friday on Saturday, Resume workout, one more set, and an hour later the coach was told it had been left unfinished: the days
// between were only the change of the day).
const onPicked = (t) => !!t.dayPicked && dayPickedFor(t, Date.parse(t.completedAt), zoneOf(t));
export const leftAt = (t) => {
  if (t.completedAt) { const lc = onPicked(t) ? lastChangeAt(t, Date.parse(t.autoAt || "") || Infinity) : null; return lc != null ? lc : Date.parse(t.completedAt); }   // (check round 5, G-19: none after the app finished it: a set the coach completed in it days later was read as the client's own going on with it, and "Unfinished" of the day before came up at once)
  if (!t.resumedAt) return lastSetAt(t);
  const lc = lastChangeAt(t); if (lc != null && lc > Date.parse(t.resumedAt)) return lc;
  const was = { ...t, completedAt: t.wasDoneAt, completedZone: t.wasZone }, own = t.wasDoneAt && onPicked(was) ? lastChangeAt(t, Date.parse(t.wasAutoAt || "") || Infinity) : null; return own != null ? own : resumedFinishAt(t);   // (nothing changed since a Resume of a finish whose day somebody picked: that change too)
};
// The app finished it out of Unfinished (the coach's Notifications keep saying so until the coach clears it): the app's own finish, sets missing, and two
// midnights after its last set, or after its planned day when that is later, as the rule above waits (check round 2, C-3: one trained two days ahead, which
// the older version had finished a day later, was news as "Unfinished" on the release's morning). After one midnight it was finished with every set done, and
// the sets missing now were added since (check round 2, C-1: the coach added an exercise to it and was told it was left unfinished). Only a resumed one is
// finished sooner (a row changed after Resume keeps editedAt): an hour after the last change it never was Unfinished, but on the next day, when the phone was
// next opened, it was (check round 1, A-13: the coach's notification went, not cleared). And a client's phone that still runs the version before finishes it 24
// hours after its last set, on its Unfinished day (check round 2, C-6: the notification went then too). (And a planned set missing: one the app had finished
// whole a day late, an extra set the client added to it since, was never left.) One finished whole, sets added by the coach, is marked read as the coach
// opens it to add them (seeWorkout in main.js). One whose finish day somebody picked since is theirs.
export const wasPart = (t) => {
  if (!t || !t.completedAt || t.completedBy !== "auto" || t.dayFrom || !isStarted(t) || allDone(t)) return false;
  const a = Date.parse(t.autoAt || ""), dayOf = (ms) => dayIn(ms, zoneOf(t)) || localIso(new Date(ms)), day = isNaN(a) ? "" : dayOf(a), end = leftAt(t), did = dayOf(end), plan = String(t.date || ""), last = plan > did ? plan : did, gone = a - end;   // (its days where it was finished: one left an hour and a half on the same afternoon abroad, over the coach's midnight, never was)
  return day >= daysLater(last, 2) || (day > last && ((gone >= 22 * 3600e3 && t.rows.some((r) => r && doneCount(r) < plannedOf(r))) || (gone > 70 * 60e3 && t.rows.some((r) => r && r.editedAt))));   // (70 minutes: the hour's grace over midnight, and a sync's own time)
};
// Left on one day, resumed with a whole day between, something changed (a set, or a number alone) and left again, and finished by the app an hour on (or, in
// the coach's app, a day), sets still missing: it had stood Unfinished in between, though that finish alone never says so (check round 2, Q-1). A row changed
// after Resume keeps editedAt; the days are its sets' and changes' own, read where it was finished. The moment it was left at that first time, the newest one
// with a whole day after it on which nothing was logged or changed, else null (check round 5, G-6: its sets' two newest days alone were compared, and the
// coach's uncleared notification still went by itself after a number put right, or a second Resume the day after the first; G-15: then any set two days before
// the finish told it, of a workout gone on with every day too; G-16: and of one with no set left done). Sets from before somebody picked the finish's day say
// nothing: that finish was theirs. One moved to a later day for the rest, with nothing done on it, was left on that day. Gives that moment, and that later
// day where there is one ("": the moment's own).
export const leftBefore = (t) => {
  if (!t || !t.completedAt || t.completedBy !== "auto" || t.dayFrom || !isStarted(t) || allDone(t) || !t.rows.some((r) => r && r.editedAt)) return null;
  const zone = zoneOf(t), dayOf = (ms) => (zone && dayIn(ms, zone)) || localIso(new Date(ms)), from = onPicked(t) ? Date.parse(t.dayMovedAt) || 0 : 0;
  const at = t.rows.flatMap((r) => (r ? [r.loggedAt, r.editedAt] : [])).map((x) => (typeof x === "string" ? Date.parse(x) : NaN)).filter((ms) => ms > from).sort((a, b) => b - a); let next = dayOf(leftAt(t));
  for (const ms of at) { const d = dayOf(ms), plan = String(t.date || ""), on = plan > d && plan < next ? plan : ""; if (next >= daysLater(on || d, 2)) return [ms, on]; if (d < next) next = d; }
  return null;
};
export function tidyLabels(rows, editedId = null) {                 // the numbers as a page tidies them: an exercise alone in its group is "2", never "2a"; a superset's letters run a, b, c in their order, the exercise just typed into (editedId) where its letter asks; true when any changed. main.js draws every workout through it (normalizeLabels), and v316 (the twenty-second check round) a template's merge reads its exercises through it (sync.js bareRows: a page that tidied a saved "2a" made no change of its own, and its first Save after the iPad's took the iPad's new exercise away)
  const groups = new Map();
  (Array.isArray(rows) ? rows : []).forEach((r, i) => { if (!r || typeof r !== "object") return; const k = groupKey(r.label, i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
  let changed = false;
  for (const [k, members] of groups) {
    if (!/^(\d+|w)$/.test(k)) continue;
    const base = k === "w" ? "W" : k;
    if (members.length === 1) {
      if (members[0].label !== base) { members[0].label = base; changed = true; }
      continue;
    }
    const letter = (r) => ((String(r.label || "").trim().match(/^(?:\d+|w)\s*([a-z]*)/i) || [])[1] || "").toLowerCase();
    const edited = editedId == null ? null : members.find((r) => r.id === editedId) || null;
    const ordered = members.filter((r) => r !== edited)
      .sort((a, b) => { const la = letter(a) || "~", lb = letter(b) || "~"; return la < lb ? -1 : la > lb ? 1 : 0; });
    if (edited) {
      const L = letter(edited);
      const at = L ? Math.max(0, Math.min(L.charCodeAt(0) - 97, ordered.length)) : ordered.length;
      ordered.splice(at, 0, edited);
    }
    ordered.forEach((r, j) => { const want = base + String.fromCharCode(97 + Math.min(j, 25)); if (r.label !== want) { r.label = want; changed = true; } });
  }
  return changed;
}

// v394 (the owner's ask of 22 Dec 2026: "in the workout in tree dot button I want another option add template ... if it already has exercises for
// example 3 ... the added template would start with the correct number 4"; his rule, "if I have 2a, 2b then the next one would be 3"): a template's
// exercises after a workout's own, numbered on from its highest number, a superset counting once (the number + Add exercise gives: main.js nextLabel).
// Each of the template's cards takes the next number in its order (its own gaps closed up), a superset its letters a, b, c in its order, one alone none.
// Its warm-up joins the workout's own warm-up card at the top (W; two or more Wa, Wb, the workout's own first), with that card's sets as a join with the
// number picker gives them (main.js takeCardSets, v313; check round 1, A-4), while the workout has nothing done yet. Once it is under way (a set logged
// or typed, or an exercise done or skipped anywhere in it) the template's warm-up is the first card of its own, numbered on (check round 3, E-1: at the top it
// was the first card not finished, and her app sent her back to it, every later card folded, Start this exercise held back; E-2: joined to her begun
// warm-up card it took the card's set only when added from his Coach view). Round 2 had joined it always (C-1, C-3: round 1 numbered it on only when
// her warm-up was begun, which a crossing with her set undid; numbered on, it counts as an exercise, for auto-finish and Progress, a workout under way
// only). A crossing with her first set can still bring it to the top, as a warm-up he types meanwhile would. The coach's own words stay as typed (they sort last), unless the workout has a card of those very words, which the template's would join (a superset nobody made:
// A-2): that one is numbered on, after the template's numbered cards. added: the template's exercises with nothing logged (freshRow), each with its new
// label, in the page's order; warm: [row, label] for the workout's own warm-ups whose letters change (W becomes Wa once the template's joins it).
export function withTemplate(rows, more) {
  const have = (Array.isArray(rows) ? rows : []).filter((r) => r && typeof r === "object");
  let max = 0; for (const r of have) { const n = labelKey(r.label)[0]; if (Number.isFinite(n)) max = Math.max(max, n); }
  const src = (Array.isArray(more) ? more : []).filter((r) => r && typeof r === "object").map((r, i) => [r, i]).sort((a, b) => cmpLabel(a[0].label, b[0].label) || a[1] - b[1]).map((x) => x[0]);
  const groups = []; src.forEach((r, i) => { const k = String(groupKey(r.label, i)); if (!groups.length || groups[groups.length - 1].key !== k) groups.push({ key: k, rows: [] }); groups[groups.length - 1].rows.push(r); });
  const ownKeys = new Set(have.map((r, i) => String(groupKey(r.label, i))).filter((k) => !/^row-\d+$/.test(k)));
  const ownW = have.filter((r, i) => groupKey(r.label, i) === "w").sort((a, b) => cmpLabel(a.label, b.label)), underway = have.some((r) => !!r.done || loggedSets(r) > 0);   /* (check round 4, G-1) under way as the app reads "begun" everywhere (Reorder's roStarted, sync.js settleOrder): a weight or reps typed on a set not yet completed counts (it sent her back to the warm-up) */
  const letter = (j) => String.fromCharCode(97 + Math.min(j, 25)), theirW = [], numbered = [], wordsKept = [], wordsOn = [];
  for (const g of groups) {
    if (/^\d+$/.test(g.key)) numbered.push(g.rows);
    else if (g.key === "w") theirW.push(...g.rows);
    else if (ownKeys.has(g.key)) wordsOn.push(g.rows);
    else wordsKept.push(...g.rows);
  }
  const warmAdded = [], warm = [], cards = [];
  if (theirW.length && underway) numbered.unshift(theirW);
  else if (theirW.length) {
    const all = ownW.length + theirW.length, cardSets = ownW.length ? Math.max(...ownW.map(setsOf)) : null;
    ownW.forEach((r, j) => { const want = all > 1 ? "W" + letter(j) : "W"; if (r.label !== want) warm.push([r, want]); });
    theirW.forEach((r, j) => warmAdded.push({ ...freshRow(r), label: all > 1 ? "W" + letter(ownW.length + j) : "W", ...(cardSets != null ? { sets: cardSets } : {}) }));
  }
  let n = max;
  for (const g of [...numbered, ...wordsOn]) { n++; g.forEach((r, j) => cards.push({ ...freshRow(r), label: String(n) + (g.length > 1 ? letter(j) : "") })); }
  return { added: [...warmAdded, ...cards, ...wordsKept.map((r) => ({ ...freshRow(r), label: r.label }))], warm };
}

export function validateBackup(d, knownClient) {                  // the whole file first: a backup is taken whole or refused whole, and only in the shape every screen reads
  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  const optStr = (v) => v == null || typeof v === "string";
  const optNum = (v) => v == null || (typeof v === "number" && isFinite(v)) || (typeof v === "string" && v.trim() !== "" && isFinite(Number(v)));   // a count may travel as "3"
  const optBool = (v) => v == null || typeof v === "boolean";
  const optWhen = (v) => v == null || (typeof v === "string" && !isNaN(new Date(v)));   // a moment the screens turn into a day
  const optUnit = (v) => v == null || v === "lb" || v === "kg";                           // anything else would be rescaled as if it were one of these
  const optMeasure = (m, a, b) => m == null || (isObj(m) && (m.u === a || m.u === b) && typeof m.v === "number" && isFinite(m.v));   // v299's height and body weight, { v, u }, read with numbers on the Health details page
  const isUuid = (v) => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);   // the server's id columns take nothing else, and would refuse the record for good
  const optList = (v, max) => v == null || (Array.isArray(v) && v.length <= max);   // a list where a list is read with .map / .find: an object here throws on the screen
  const LIMIT = { rows: 300, sets: 60, alts: 60, history: 200, packages: 200, folders: 1000 };
  if (!isObj(d) || d.app !== "fiala-trainings") throw new Error("not a backup");
  if (d.format != null) { const f = Number(d.format); if (!(f >= 1)) throw new Error("not a backup"); if (f > 1) throw new Error("newer backup"); }   // written by a later app: it may use words this one does not know
  const cs = Object.values(isObj(d.clients) ? d.clients : {}), ts = Object.values(isObj(d.trainings) ? d.trainings : {});
  const ids = new Set();
  for (const c of cs) {
    if (!isObj(c) || !isUuid(c.id) || ids.has(c.id)) throw new Error("bad client");
    if (!optList(c.seenNotes, 5000) || (c.seenNotes || []).some((x) => typeof x !== "string") || !optWhen(c.seenDoneAt)) throw new Error("bad client");
    if (!optStr(c.name) || !optStr(c.email) || !optStr(c.kind) || !optBool(c.paused) || !optNum(c.sort) || !optUnit(c.unit)) throw new Error("bad client");
    if (!(c.zone == null || (isObj(c.zone) && typeof c.zone.zone === "string" && c.zone.zone.length <= 64 && typeof c.zone.at === "string" && !isNaN(new Date(c.zone.at))))) throw new Error("bad client");   // v315: the time zone the client's phone last reported
    if (c.notes != null && typeof c.notes !== "string" && !(isObj(c.notes) && optList(c.notes.log, 5000))) throw new Error("bad client");
    if (!optStr(c.birthday) || !(c.sex == null || ["female", "male", "other", ""].includes(c.sex)) || !optMeasure(c.height, "in", "cm") || !optMeasure(c.bodyWeight, "lb", "kg") || !(c.heightUnit == null || c.heightUnit === "in" || c.heightUnit === "cm") || !(c.bodyUnit == null || c.bodyUnit === "lb" || c.bodyUnit === "kg")) throw new Error("bad client");
    if (c.health != null && !(isObj(c.health) && optStr(c.health.limits) && optStr(c.health.conditions) && optStr(c.health.medications) && optStr(c.health.allergies) && optBool(c.health.pregnant) && optStr(c.health.emergency) && optStr(c.health.doctor))) throw new Error("bad client");   // Health & safety (v299): what its page reads as text
    if (c.plan != null && !(isObj(c.plan) && optStr(c.plan.id) && optStr(c.plan.name) && optStr(c.plan.kind) && optNum(c.plan.size) && optNum(c.plan.adjust) && optNum(c.plan.carried) && optStr(c.plan.startedOn) && optStr(c.plan.until) && optStr(c.plan.clientName) && optStr(c.plan.sessionType) && optStr(c.plan.whenDone) && optNum(c.plan.length) && optStr(c.plan.unit) && optNum(c.plan.packs) && optBool(c.plan.carry) && (c.plan.spans == null || (Array.isArray(c.plan.spans) && c.plan.spans.length <= 60 && c.plan.spans.every((x) => isObj(x) && typeof x.start === "string" && typeof x.end === "string"))) && (c.plan.away == null || (Array.isArray(c.plan.away) && c.plan.away.length <= 200 && c.plan.away.every((a) => isObj(a) && typeof a.from === "string" && optStr(a.until) && optBool(a.week)))))) throw new Error("bad client");   /* v361: Time Away, a list of { from, until?, week? } (what it took In person off: each workout's awayOff) */
    if (!optList(c.planHistory, LIMIT.history) || (c.planHistory || []).some((h) => !isObj(h))) throw new Error("bad client");
    if (!optList(c.waits, 120) || (c.waits || []).some((w) => !isObj(w) || !optStr(w.from) || !optStr(w.to))) throw new Error("bad client");   // v365: the days her app was closed before her package started ({ from, to })
    if (!optList(c.packages, LIMIT.packages) || (c.packages || []).some((pk) => !isObj(pk) || typeof pk.id !== "string" || !pk.id || typeof pk.name !== "string" || !pk.name.trim() || !optStr(pk.kind) || !optNum(pk.size) || !optBool(pk.inPerson) || !optStr(pk.clientName) || !optNum(pk.price) || !optStr(pk.sessionType) || !optStr(pk.whenDone) || !optNum(pk.length) || !optStr(pk.unit) || !optBool(pk.carry) || (pk.kind !== "monthly" && !(Number(pk.size) >= 1)))) throw new Error("bad client");   // a package is shown by its name and counted by its size
    if (!optList(c.folders, LIMIT.folders) || (c.folders || []).some((x) => !isObj(x))) throw new Error("bad client");   // the coach's template folders (12 Nov): a list the Templates pages read with .filter
    if (!optList(c.rootOrder, LIMIT.folders + 100) || (c.rootOrder || []).some((k) => typeof k !== "string")) throw new Error("bad client");   // the Programs list's order (Reorder, 12 Nov): keys read with .map
    ids.add(c.id);
  }
  const tids = new Set(), kept = [];
  for (const t of ts) {
    if (!isObj(t) || !isUuid(t.id) || tids.has(t.id) || !isUuid(t.clientId) || !Array.isArray(t.rows) || t.rows.length > LIMIT.rows) throw new Error("bad training");
    if (t.template != null && !(isObj(t.template) && optStr(t.template.program) && optStr(t.template.phaseName) && optNum(t.template.phase) && optNum(t.template.stage) && optNum(t.template.n) && optStr(t.template.folder))) throw new Error("bad training");
    const gym = t.kind === "gym" && String(t.date || "") === "";   /* v351 check round 29 (R29-DATA-1): a client's gym (Record your gym) has no day; it is checked like the rest, then left out: it holds only her notes and his answers, which a restore never changes */
    if (!gym && !/^\d{4}-\d{2}-\d{2}$/.test(String(t.date || ""))) throw new Error("bad date");   // every workout has a day (the app's own backups always carry one)
    if (!optStr(t.title) || !optStr(t.createdAt) || !optWhen(t.completedAt) || !optStr(t.completedBy) || !(t.completedZone == null || (isObj(t.completedZone) && typeof t.completedZone.zone === "string" && t.completedZone.zone.length <= 64 && typeof t.completedZone.at === "string" && !isNaN(new Date(t.completedZone.at)))) || !optWhen(t.skippedAt) || !optStr(t.skipReason) || !optBool(t.missed) || !optBool(t.inPerson) || !optBool(t.awayOff) || !optWhen(t.lateCancel) || !(t.time == null || (typeof t.time === "string" && TIME_RE.test(t.time)))) throw new Error("bad training");
    const orphan = !ids.has(t.clientId) && !knownClient(t.clientId);   // v316 (the eighteenth check round): its client is neither in the file nor in the app (a workout planned on the coach's other device with no signal reached the server after Delete client): checked like the rest, then left out (refused whole, every backup made since said "That file is not a Fiala backup.")
    const rids = new Set();
    for (const r of t.rows) {
      if (!isObj(r) || typeof r.id !== "string" || !r.id || rids.has(r.id)) throw new Error("bad row");
      if (!optStr(r.name) || !optStr(r.label) || !optStr(r.reps) || !optStr(r.rest) || !optStr(r.tempo) || !optStr(r.note) || !optStr(r.clientNote) || !optStr(r.earlyReason) || !optUnit(r.unit)) throw new Error("bad row");
      if (!optNum(r.sets) || !optNum(r.setsDone) || !optBool(r.ramp) || !optBool(r.pyramid) || !(r.logSeq === undefined || (Number.isInteger(r.logSeq) && r.logSeq >= 0 && r.logSeq < 2147483647)) || !optBool(r.done) || !optStr(r.clientNoteBy) || !optWhen(r.clientNoteAt)) throw new Error("bad row");
      if (!optList(r.weights, LIMIT.sets) || !optList(r.repsDone, LIMIT.sets) || !optList(r.alts, LIMIT.alts)) throw new Error("bad row");   // read with .map and .find on every screen
      if ((r.alts || []).some((a) => typeof a !== "string") || [...(r.weights || []), ...(r.repsDone || [])].some((w) => w != null && typeof w !== "string" && typeof w !== "number")) throw new Error("bad row");
      rids.add(r.id);
    }
    tids.add(t.id); if (!orphan && !gym) kept.push(t);
  }
  return { cs, ts: kept };
}

// ---------- the Progress tab's counts (v310; the owner's picks after the pictures, 16 Nov 2026) ----------
// A workout counts on its effDate: a finished one on the day it was finished, any other on its planned day. Days are local YYYY-MM-DD.
export const mondayOf = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); const dt = new Date(y, m - 1, d, 12); return localIso(new Date(y, m - 1, d - ((dt.getDay() + 6) % 7), 12)); };   // weeks run Monday to Sunday, as History and the calendar
export const finishedByDay = (list) => { const m = new Map(); for (const t of list) if (t.completedAt) { const e = effDate(t); m.set(e, (m.get(e) || 0) + 1); } return m; };
// This week: each day's state for its disc, and finished "of" all the week's workouts (skipped and missed among them: his pick, clients see their attendance too).
// A day still to do whose day has gone is missed, as the calendar's red chip; one filed as missed is missed; today's to do is planned; v397: one begun and
// left is unfinished ("part", orange), one in progress still planned.
export function weekDays(list, todayIso) {
  const mon = mondayOf(todayIso), days = [];
  for (let k = 0; k < 7; k++) days.push({ iso: daysLater(mon, k), ws: [] });
  for (const t of list) { if (isEmptyWorkout(t)) continue; const d = days.find((x) => x.iso === effDate(t)); if (d) d.ws.push(t); }
  let done = 0, of = 0;
  for (const d of days) {
    const fin = d.ws.filter((t) => t.completedAt).length, todo = d.ws.filter((t) => !t.completedAt && !t.skippedAt).map((t) => openState(t, todayIso)), filed = d.ws.filter((t) => !t.completedAt && t.skippedAt && t.missed === true).length;
    done += fin; of += d.ws.length;
    d.state = !d.ws.length ? "rest" : todo.includes("miss") || filed ? "miss" : todo.includes("part") ? "part" : todo.length ? "plan" : fin ? "done" : "skip";
  }
  return { mon, sun: days[6].iso, days: days.map((d) => ({ iso: d.iso, state: d.state })), done, of };
}
// Finished workouts a week, over the last n whole weeks before this one, counted from the week of the client's first workout (his pick, 16 Nov: "an average of previous weeks", in place of weeks in a row).
export function weekAverage(list, todayIso, n = 4) {
  let first = ""; for (const t of list) { if (isEmptyWorkout(t)) continue; const e = effDate(t); if (e && (!first || e < first)) first = e; }
  if (!first) return null;
  const mon = mondayOf(todayIso), start = mondayOf(first), byDay = finishedByDay(list), weeks = [];
  for (let k = n; k >= 1; k--) { const a = daysLater(mon, -7 * k); if (a < start) continue; let c = 0; for (let j = 0; j < 7; j++) c += byDay.get(daysLater(a, j)) || 0; weeks.push({ mon: a, n: c }); }
  return weeks.length ? { avg: weeks.reduce((s, w) => s + w.n, 0) / weeks.length, weeks } : null;
}
// The Workouts page's ranges, as Apple Health draws them: W this week's days, M this month's days, 6M the 26 weeks to this one, Y the 12 months to this one.
// M is the calendar month, as W is the calendar week, so the This month card and the page it opens show the same number (the v310 review; Health's own M runs to today).
export function rangeCounts(list, range, todayIso) {
  const byDay = finishedByDay(list), out = [], sum = (a, b) => { let c = 0; for (const [d, k] of byDay) if (d >= a && d <= b) c += k; return c; };
  if (range === "W") { const mon = mondayOf(todayIso); for (let k = 0; k < 7; k++) { const d = daysLater(mon, k); out.push({ from: d, to: d, n: byDay.get(d) || 0 }); } }
  else if (range === "M") { const [y, m] = String(todayIso).split("-").map(Number), len = new Date(y, m, 0).getDate(); for (let k = 1; k <= len; k++) { const d = localIso(new Date(y, m - 1, k, 12)); out.push({ from: d, to: d, n: byDay.get(d) || 0 }); } }
  else if (range === "6M") { const mon = mondayOf(todayIso); for (let k = 25; k >= 0; k--) { const a = daysLater(mon, -7 * k), b = daysLater(a, 6); out.push({ from: a, to: b, n: sum(a, b) }); } }
  else { const [y, m] = String(todayIso).split("-").map(Number); for (let k = 11; k >= 0; k--) { const a = localIso(new Date(y, m - 1 - k, 1, 12)), [ay, am] = a.split("-").map(Number), b = localIso(new Date(ay, am, 0, 12)); out.push({ from: a, to: b, n: sum(a, b) }); } }
  return out;
}
// ---------- the rest of the Progress tab (v311; the owner's "So the rest", 16 Nov 2026, from the pictures he had seen) ----------
// A workout's state as the monthly PDF names it (report.js's status): finished; skipped (a person decided); missed (filed, or its day gone undone); still
// planned; or, since v397, in progress ("going") or unfinished.
export const workoutStatus = (t, todayIso, nowMs) => (t.completedAt ? "finished" : t.skippedAt ? (t.missed === true ? "missed" : "skipped") : { plan: "planned", going: "going", part: "unfinished", miss: "missed" }[openState(t, todayIso, nowMs)]);
// Attendance over the 4 whole weeks before this one (the average's weeks): finished of all but the still planned (v397: and the unfinished, until they become finished or missed), as the PDF's; the skips' reasons; the finished ones in person or on their own (not marked In person).
export function attendance(list, todayIso, n = 4) {
  const mon = mondayOf(todayIso), out = { from: daysLater(mon, -7 * n), to: daysLater(mon, -1), finished: 0, skipped: 0, missed: 0, reasons: {}, missedDays: [], inPerson: 0, onOwn: 0, pct: null };
  for (const t of list) {
    const e = effDate(t); if (isEmptyWorkout(t) || !e || e < out.from || e > out.to) continue;
    const st = workoutStatus(t, todayIso); if (st === "planned" || st === "going" || st === "unfinished") continue;
    out[st]++;
    if (st === "skipped" && t.skipReason) out.reasons[t.skipReason] = (out.reasons[t.skipReason] || 0) + 1;
    if (st === "finished") { if (t.inPerson) out.inPerson++; else out.onOwn++; }
    if (st === "missed") out.missedDays.push(e);
  }
  out.missedDays = [...new Set(out.missedDays)].sort();   // two missed on one day name it once
  const held = out.finished + out.skipped + out.missed; out.pct = held ? Math.round((100 * out.finished) / held) : null;
  return out;
}
// Every exercise's sessions, oldest first, by the key canon(name) gives (main.js's alias merge): every dated workout with sets counted, as the card's Best and the
// Look up count them (sets logged in a workout ahead of its day were lifted; the v311 review: the Look up's Best and this page disagreed). Each session's top set by the workout card's rules (a set counts once completed
// or its reps typed; only rows of the kind the newest logged row has: reps, a hold, a carry; holds in the newest plan's unit, rounded as the card rounds them), its counted sets,
// and whether it was a new best as the card's NEW BEST
// decides: strictly better than every earlier session, the earlier ones folded newest first as Last time and Best are (in the 0.06 kg band the direction matters).
export function liftsOf(list, canon, todayIso, clientUnit) {
  const kindOf = (mu) => (!mu ? "reps" : mu.unit === "m" ? "m" : "time"), by = new Map(), better = (st, b, timed) => betterSet(st, b, timed) || (sameSet(st, b) && kgOf(st) > kgOf(b));
  const ws = list.filter((t) => effDate(t) && !isEmptyWorkout(t)).sort((a, b) => effDate(b).localeCompare(effDate(a)) || (b.createdAt || "").localeCompare(a.createdAt || ""));
  for (const t of ws) {                                                           // newest first: the name keeps its newest spelling, the kind its newest plan's
    const here = new Map();
    for (const r of t.rows || []) {
      const k = canon(r.name); if (!k) continue;
      const mu = measurePlan(r.reps), kind = kindOf(mu), raw = topSet(r, kind !== "reps"); if (!raw) continue;
      let e = by.get(k); if (!e) by.set(k, (e = { key: k, name: titled(r.name).trim(), kind, tunit: kind === "time" ? mu.unit : null, timed: kind !== "reps", points: [] }));   // tunit: a hold shows in its newest plan's unit, as the card's Best
      if (kind !== e.kind) continue;
      const own = { ...raw, u: r.unit || clientUnit || "lb" }, ou = kind === "time" ? mu.unit : null, st = ou ? toTimeUnit(own, ou, e.tunit) : own;   // the card converts each hold to its plan's unit (2 decimals): the same numbers, the same bests
      let s = here.get(k); if (!s) here.set(k, (s = { date: effDate(t), tid: t.id, title: String(t.title || "").trim(), top: null, tops: [], rows: [], sets: [], words: false }));
      if (better(st, s.top, e.timed)) s.top = st;
      s.tops.push(st); s.rows.push({ own, ou });                                  // every row's top: in the unit shown (tops, the card's Best folds rows, not sessions) and in its own plan's (rows, for its NEW BEST)
      const n = Math.max(setsOf(r), ((r.weights || []).length), ((r.repsDone || []).length));
      for (let i = 0; i < n; i++) if (setCounts(r, i)) {
        const w = (r.weights || [])[i], wt = String(w == null ? "" : w).trim(); if (wt && weightNumber(wt) == null && !/^(bw|body ?weight)$/i.test(wt)) s.words = true;   // "BW+10", "2x20", "Band 3": a load in words, never compared as a weight; "BW" (the keyboard's Bodyweight key) is none added (the v311 checks)
        s.sets.push({ w, rp: (r.repsDone || [])[i], u: own.u, m: mu ? mu.unit : null });
      }
    }
    for (const [k, s] of here) by.get(k).points.push(s);
  }
  for (const e of by.values()) {
    e.points.reverse();                                                           // oldest first
    // a new best as the card's NEW BEST judges it: this session's top against every earlier row folded newest first, all in this session's own plan's unit (a hold's
    // plan can move between seconds and minutes, and the card rounds in the unit of the workout it is on: the v311 check found a best here that the card did not show)
    e.points.forEach((p, i) => {
      const u = p.rows[0].ou, to = (x) => (u && x.ou ? toTimeUnit(x.own, x.ou, u) : x.own);
      let mine = null; for (const x of p.rows) { const st = to(x); if (better(st, mine, e.timed)) mine = st; }
      let b = null; for (let j = i - 1; j >= 0; j--) for (const x of e.points[j].rows) { const st = to(x); if (better(st, b, e.timed)) b = st; }
      p.gold = !!b && betterSet(mine, b, e.timed);
    });
  }
  return by;
}
// An exercise's best: the set as the card's Best and the Look up fold every row, newest first (a better set takes it, an equal one only when heavier: 135 lb, not
// the 134.9 lb of a 61.2 kg; the v311 review), and the day it was first lifted as it reads in the client's unit (cu): the first session holding a set that reads the
// same. A repeat keeps the first day, and so does a switch of units (the app's own copy of 25 lb in kg is a hair heavier, and took the day: the v311 checks).
export const bestOf = (e, cu) => {
  let top = null, at = null;
  for (let i = e.points.length - 1; i >= 0; i--) { const p = e.points[i]; for (const st of p.tops || [p.top]) if (!top || betterSet(st, top, e.timed) || (sameSet(st, top) && kgOf(st) > kgOf(top))) { top = st; at = p; } }
  const reads = (st) => weightIn(st.w == null ? st.bw || "" : String(st.w), st.u || cu || "lb", cu || st.u || "lb") + "x" + st.rp, want = top ? reads(top) : "";   // as the screens write it, a word too: "BW+10" logged in kilos is "BW+10 kg" to a client in pounds
  const held = (p) => (e.timed || !top || top.w != null ? p.tops || [p.top] : [...(p.tops || [p.top]), ...(p.sets || []).map((x) => ({ w: weightNumber(x.w), rp: num(x.rp), u: x.u, bw: bwWord(x.w) }))]);   // with no weight, every set of the day: its top is only the first of those as long, whose word can be another ("BW × 10", then "BW+10 × 10")
  for (const p of e.points) if (held(p).some((st) => st && sameSet(st, top) && reads(st) === want)) { at = p; break; }
  return { top, date: at.date, title: at.title, tid: at.tid };
};
// What grew from one session's top set to another's, in one measure, or null when nothing clearly did. A hold: longer (or, as long, heavier); a carry: farther (or, as far,
// heavier); else heavier past the 0.06 kg band (no weight is none added), or more reps at the same weight with both counted: before 6 Oct 2026 sets kept no reps, and a set
// with none never reads as fewer (the v311 review: the same 25 lb read as "stronger"). The sentence and the bars of Getting stronger measure what this names.
export function gainOf(a, b, kind) {
  if (!a || !b) return null;
  const kg = (st) => (st.w == null ? 0 : st.u === "lb" ? st.w * KG_PER_LB : st.w), dw = kg(b) - kg(a), both = a.rp != null && b.rp != null, band = TIE_KG + 1e-9;   // the card's band, a float's hair included
  if (kind === "time" || kind === "m") { if (both && b.rp > a.rp) return { by: kind === "time" ? "time" : "dist", d: b.rp - a.rp }; return both && b.rp === a.rp && dw > band ? { by: "weight", d: dw } : null; }
  if (dw > band) return { by: "weight", d: dw };
  return Math.abs(dw) <= band && both && b.rp > a.rp ? { by: "reps", d: b.rp - a.rp } : null;
}
// Getting stronger: exercises done in the last 8 weeks whose latest session clearly beats their first, on an earlier day (gainOf); the most done in those weeks first.
// Never from or to a load typed in words ("BW+10" then "10" is no 10 lb gained), never a heavier assisted machine (more help, not more strength: the v311 check). A first
// time from before 6 Oct 2026 kept no reps: when its weight is the same, the first time with reps is the one to grow from (firstTime false: "than on Oct 20").
export function strongerLifts(lifts, todayIso, days = 56) {
  const since = daysLater(todayIso, -(days - 1)), out = [];
  for (const e of lifts.values()) {
    const p = e.points; if (p.length < 2) continue;
    const recent = p.filter((x) => x.date >= since).length; if (!recent) continue;
    const last = p[p.length - 1], assisted = /assist|\basst\b|gravitron/i.test(e.name); if (last.words) continue;
    const grew = (base) => { if (!base || base === last || base.words || !(base.date < last.date)) return null; const g = gainOf(base.top, last.top, e.kind); return g && !(assisted && g.by === "weight") ? g : null; };   // two sessions on one day are no first time to grow from
    let first = p[0], gain = grew(first), firstTime = true;
    if (!gain && first.top.rp == null) { const b = p.find((x) => x.top.rp != null && x !== last); const g = b && Math.abs(kgOr(b.top, 0) - kgOr(first.top, 0)) <= TIE_KG + 1e-9 ? grew(b) : null; if (g) { first = b; gain = g; firstTime = false; } }   // only from the same weight (the v311 checks: 60 lb then 20 lb read as growing)
    if (gain) out.push({ e, first, last, recent, gain, firstTime });
  }
  return out.sort((a, b) => b.recent - a.recent || b.last.date.localeCompare(a.last.date) || a.e.name.localeCompare(b.e.name));
}
// New bests this month: one an exercise (its latest this month), newest first.
export function monthBests(lifts, todayIso) {
  const ym = String(todayIso).slice(0, 7), out = [];
  for (const e of lifts.values()) { let at = null; for (const p of e.points) if (p.gold && p.date.slice(0, 7) === ym) at = p; if (at) out.push({ e, p: at }); }
  return out.sort((a, b) => b.p.date.localeCompare(a.p.date) || a.e.name.localeCompare(b.e.name));
}
// An exercise cut short for Discomfort on two days or more within 4 weeks (the coach's note). The reason is written on every row of a card, so a row counts only when it was
// itself cut short (skipped, or finished early); a stale reason on a complete row never counts. Days, not rows.
export function discomforts(list, canon, todayIso, days = 28) {
  const from = daysLater(todayIso, -(days - 1)), by = new Map();
  const ahead = daysLater(todayIso, 2), ws = list.filter((t) => effDate(t) >= from && effDate(t) <= (t.completedAt ? ahead : todayIso)).sort((a, b) => effDate(b).localeCompare(effDate(a)));   // v315: a finish whose day is already further on where it was made counts now (a client east of here: up to two days, UTC−12 to UTC+14)
  for (const t of ws) for (const r of t.rows || []) {
    if (r.earlyReason !== "Discomfort" || r.done !== true || Math.min(doneCount(r), setsOf(r)) >= setsOf(r)) continue;
    const k = canon(r.name); if (!k) continue;
    let x = by.get(k); if (!x) by.set(k, (x = { key: k, name: titled(r.name).trim(), days: new Map() }));
    if (!x.days.has(effDate(t))) x.days.set(effDate(t), doneCount(r) === 0 ? "skipped" : "early");
  }
  return [...by.values()].filter((x) => x.days.size >= 2).map((x) => ({ key: x.key, name: x.name, days: [...x.days.keys()].sort(), skipped: [...x.days.values()].every((v) => v === "skipped"), early: [...x.days.values()].every((v) => v === "early") }));
}
// Sessions with the coach (v312, the owner's ask: "fix that as well"): the session package's own count, as its plan card counts it (In person marks since it began
// and the corrections made with Change, up or down), with the finished packages a switch carried over (plan.carried), so a switch never loses them; with no session
// package now, the most a package on record counts; with none ever, the In person marks. A package's progress put back by hand with Change counts once (the checks:
// summing every correction on top of the marks counted it twice).
export function sessionsTotal(c, list, todayIso) {
  const ip = inPersonCount(list, todayIso), run = (p) => { const pr = p && p.kind === "sessions" ? planProgress(p, list) : null; return pr ? pr.raw + (parseInt(p.carried, 10) || 0) : null; };
  const cur = c && c.plan ? run(c.plan) : null; if (cur != null) { const n = Math.max(0, cur); return { n, marks: ip.n, added: n - ip.n, since: ip.since }; }   // a correction counts below the package's own zero (raw): a session taken off at 0 of 20 that carried a finished 10 reads 9
  const recs = ip.n ? ((c && c.planHistory) || []).map(run).filter((v) => v != null) : [], n = recs.length ? Math.max(ip.n, ...recs) : ip.n;   // no package now: the most a package on record counts, never below the marks (a switch in v304-v311 kept no carried; the checks: a package picked and left the same day read lower); only with marks to count, as a paused or lapsed client's phone is sent no workouts (the final check: it read the corrections alone)
  return { n, marks: ip.n, added: recs.length ? n - ip.n : 0, since: ip.since };
}
// Sessions with the coach: the finished workouts marked In person (the mark exists since 14 Oct 2026, so the count says from when).
export function inPersonCount(list, todayIso) {
  let n = 0, since = "";
  for (const t of list) { if (!countsAsSession(t)) continue; const e = effDate(t); if (!e || e > daysLater(todayIso, 2)) continue; n++; if (!since || e < since) since = e; }   // v315: a finish dated up to two days further on where it was made (a client east of here) is a session used already
  return { n, since };
}
