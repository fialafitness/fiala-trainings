// Form videos (v337, the owner's picks of 3 Dec 2026: step A). A client sends her coach a note or a short video of her form on an exercise
// ("Note or video" on the card). The post rides on the exercise row (rows[].posts: { id, at, by, text, video: { secs, w, h, type } }), written
// only by the client's rules (client_row_post, client_row_post_del in client-videos.sql). The video is made smaller on the phone first (720 on
// its long side, about 2 Mbit/s: a 2-minute video comes to about 30-40 MB) and kept in the private Storage bucket "videos" at
// "<clientId>/<postId>.mp4" (or .webm), with a small picture of it, "<postId>.jpg". Seven days after a post was sent its files go (sweepVideos,
// whichever app opens first); its words stay.
// A post still on the phone carries `q`: "prep" (being made smaller), "up" (going up), "send" (its files are up: the rule is due) or "lost"
// (it can't go: the app closed while it was being made smaller, or the server refused the file). The client's deletions wait in `postsDel`.
import { lsGet, lsSet, uid, now } from "./util.js";
import { winLost } from "./win.js";
import { S, ui, clients, trainings, pendingPostRows } from "./state.js";
import { scheduleSave, localBackend, kvGet, kvPut, kvDel, kvKeys, isOffline, withTimeout } from "./sync.js";
import { noteEntries } from "./notes.js";

export const MAX_SECS = 120, KEEP_DAYS = 7, UNPLAYED_DAYS = 30, PLAYS_FROM = "2026-12-04T22:10:00.000Z", MAX_POSTS = 20, MAX_TEXT = 500, BUCKET = "videos";
const LONG_SIDE = 720, POSTER_SIDE = 720, MAX_BYTES = 52428800, DAY = 864e5, QKEY = "fiala.videos.v1", SWEEP_EVERY = 6 * 3600e3;
const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
let base = "", apiKey = "", epoch = 0;
export const videoInit = (url, key) => { base = String(url || "").replace(/\/+$/, ""); apiKey = String(key || ""); };
export const videoHooks = { shrink: null, playsFrom: null };   /* (playsFrom: the tests' stand-in for the release day, PLAYS_FROM) */          // the tests' stand-in for making a video smaller (no video or canvas in Node)

// ---------- small helpers ----------
export const newPostId = () => { let s = uid().toLowerCase().replace(/[^a-z0-9]/g, ""); while (s.length < 12) s += Math.random().toString(36).slice(2); return s.slice(0, 20); };
// v338 (his pick of 4 Dec 2026, "7 days from opening"): a video is kept 7 days from its first play by the other person (rows[].played: { <post or answer
// id>: when }; his plays of her videos written by his saves, hers of his through client_video_played), 30 days from when it was sent if nobody plays it;
// his own Only you videos 7 days from when he added them. The plays are read from the workouts here (an index built once per turn of the event loop).
let playIdx = null;
const playIndex = () => { if (!playIdx) { playIdx = new Map(); for (const t of trainings.values()) for (const r of Array.isArray(t && t.rows) ? t.rows : []) if (r && r.played && typeof r.played === "object") for (const [k, v] of Object.entries(r.played)) if (typeof v === "string" && !isNaN(Date.parse(v))) playIdx.set(k, v); queueMicrotask(() => { playIdx = null; }); } return playIdx; };
const ownVid = (p) => !!(p && (p.ex || p.own));                   // his Only you video (a private note, or one still on its way): nobody else plays it
export const playedAt = (p) => { if (!p) return null; if (ownVid(p)) return p.at || null; const v = playIndex().get(String(p.id)); if (!v) return null; const a = Date.parse(p.at); return isNaN(a) ? v : new Date(Math.min(Math.max(Date.parse(v), a), a + UNPLAYED_DAYS * DAY)).toISOString(); };   /* rev5 R5-6: a play is never before the video was sent nor after its 30 days (his play carries his device's clock) */
export const keptUntil = (p) => { const pl = playedAt(p), at = Date.parse(p && p.at); return pl ? new Date(Date.parse(pl) + KEEP_DAYS * DAY) : new Date(at + (at < (videoHooks.playsFrom != null ? videoHooks.playsFrom : Date.parse(PLAYS_FROM)) ? KEEP_DAYS : UNPLAYED_DAYS) * DAY); };   /* (a video sent before v338 keeps the promise it was sent under: 7 days from sending; PLAYS_FROM is set to the release day) */
export const tooOld = (p) => !!(p && p.video && p.q === "send" && Date.now() - (Date.parse(p.upAt || p.at) || Date.now()) >= KEEP_DAYS * DAY);   // v337 check round 5: a video whose files are up but whose words still wait 7 days after it went up (the phone's time; a post from before upAt: her tap) is never delivered: the coach's sweep takes files no post names 7 days after they went up; check round 6 (R6-1): one that never went up is not "sent" yet (the policy) and goes when the app next runs, its 7 days counted from the server's stamp
export function oldGone(tid, rid, p) {                // such a video: its files go from the server (any part up) and the phone's copy goes; its words, if any, go on alone (sync.js sends them without it)
  const cid = (trainings.get(tid) || {}).clientId; if (cid && (p.video || p.old) && p.q !== "prep" && p.q !== "lost") trashFiles(cid, p.id, p.old || extOf(p));
  if (up && up.pid === p.id && up.xhr) try { up.xhr.abort(); } catch (_) {}
  prog.delete(p.id); held.delete(p.id); kvDel("vid:" + p.id); dropLocal(p.id); changed(tid, rid, p.id);
}
export function expireOld(tid) {                      // at each pass: a waiting post whose video is too old keeps only its words (sent alone), and one with no words is deleted as her Delete would; nothing is uploaded for it
  const t = trainings.get(tid); if (!t || !S.clientMode) return;
  for (const r of Array.isArray(t.rows) ? t.rows : []) for (const p of Array.isArray(r && r.posts) ? [...r.posts] : []) {
    if (!tooOld(p)) continue;
    const ext = extOf(p); delete p.video; delete p.why; prog.delete(p.id); held.delete(p.id); kvDel("vid:" + p.id); dropLocal(p.id);   // check round 6 (R6-2): its files stay until the rule answers: the server may hold the post with its video already (an answer lost), and then they are its
    if (!String(p.text || "").trim()) { r.posts = r.posts.filter((x) => x !== p); if (!r.posts.length) delete r.posts; if (!Array.isArray(r.postsDel)) r.postsDel = []; if (!r.postsDel.includes(p.id)) r.postsDel.push(p.id); const cid = t.clientId; if (cid) trashFiles(cid, p.id, ext); queueSend(tid, r.id); changed(tid, r.id, p.id); continue; }   // (no words: deleted for both, so a copy the server holds goes too)
    p.old = ext; queueSend(tid, r.id); changed(tid, r.id, p.id);
  }
}
export const expired = (p) => !!(p && p.video && !p.q && keptUntil(p).getTime() <= Date.now());   // (v338: from its first play)
export const extOf = (p) => (p && p.video && p.video.type === "webm" ? "webm" : "mp4");
export const pathOf = (cid, pid, ext) => String(cid) + "/" + String(pid) + "." + ext;
export const fmtSecs = (s) => { const n = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); };
const rowOf = (tid, rid) => { const t = trainings.get(tid); return t && Array.isArray(t.rows) ? t.rows.find((r) => r && r.id === rid) || null : null; };
const postOf = (tid, rid, pid) => { const r = rowOf(tid, rid); return r && Array.isArray(r.posts) ? r.posts.find((p) => p && p.id === pid) || null : null; };
const changed = (tid, rid, pid) => { if (ui.postsChanged) ui.postsChanged(tid, rid, pid); };
const saveLocal = () => { try { localBackend.save(); } catch (_) {} };

// ---------- the queue kept on the phone (files still to remove; the last sweep) ----------
let trash = [], purge = [], sweptAt = 0, owner = "";
const loadQ = () => { const q = lsGet(QKEY) || {}; trash = Array.isArray(q.trash) ? q.trash.filter((x) => typeof x === "string") : []; purge = Array.isArray(q.purge) ? q.purge.filter((x) => typeof x === "string") : []; sweptAt = Number(q.sweptAt) || 0; owner = typeof q.owner === "string" ? q.owner : ""; };
const saveQ = () => { if (!owner) owner = S.sessionEmail || ""; lsSet(QKEY, { owner, trash, purge, sweptAt }); };
export const videoWork = () => { loadQ(); return trash.length > 0 || purge.length > 0; };   // a removal still to reach the server (a post deleted, a deleted client's folder): a sign-out waits for it, as for photos (a video still being made smaller or going up is dropped: the policy says so)

// ---------- reading a picked video ----------
export function probeVideo(file) {                    // { secs, w, h } of a picked video, or null when this browser can't read it
  return new Promise((done) => {
    let over = false, url = "";
    const v = document.createElement("video");
    const end = (r) => { if (over) return; over = true; clearTimeout(late); try { v.removeAttribute("src"); v.load(); } catch (_) {} if (url) URL.revokeObjectURL(url); done(r); };
    const late = setTimeout(() => end(null), 15000);
    v.muted = true; v.playsInline = true; v.preload = "metadata";
    v.onloadedmetadata = () => end(isFinite(v.duration) && v.duration > 0 ? { secs: v.duration, w: v.videoWidth || 0, h: v.videoHeight || 0 } : null);
    v.onerror = () => end(null);
    try { url = URL.createObjectURL(file); v.src = url; } catch (_) { end(null); }
  });
}

// ---------- making it smaller (measured on the iOS 27.2 simulator, 3 Dec 2026: a 30-second clip 153 MB -> 7.6 MB, 406x720, in 31 s) ----------
// WebKit has no encoder to call: the video plays (silently, through a Web Audio node that reaches no speaker) into a canvas of 720 on its long
// side, and MediaRecorder records the canvas and the sound. It runs in real time, in a 2-point element nobody sees, so the client can go on using
// the app. The setup must run inside the tap (the sound and play() need it): startShrink is called in the send tap, before anything is awaited.
const jobs = new Map();                               // post id -> { over, cancel(), done: Promise<{ blob, type, w, h, secs, poster }> }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function startShrink(file, onProgress) {
  if (videoHooks.shrink) { const job = { over: false, cancelled: false, cancel() { this.cancelled = true; } }; job.done = Promise.resolve().then(() => videoHooks.shrink(file, onProgress, job)).finally(() => { job.over = true; }); return job; }
  const job = { over: false, cancelled: false, cancel: () => {} };
  const v = document.createElement("video"); let url = "", ac = null, dst = null, first = null;
  v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
  v.style.cssText = "position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none";   // measured: a 2-point element at 1% decodes every frame, as a visible one does (342 of 345 frames)
  try { url = URL.createObjectURL(file); v.src = url; document.body.appendChild(v); } catch (_) {}
  try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { ac = new AC(); ac.resume(); const src = ac.createMediaElementSource(v); dst = ac.createMediaStreamDestination(); src.connect(dst); } } catch (_) { dst = null; }
  try { first = v.play(); } catch (_) { first = Promise.reject(new Error("play")); }
  let stopAll = () => {};
  const tidy = () => { job.over = true; stopAll(); try { v.pause(); v.removeAttribute("src"); v.load(); } catch (_) {} try { v.remove(); } catch (_) {} if (url) URL.revokeObjectURL(url); try { if (ac) ac.close(); } catch (_) {} };
  job.cancel = () => { job.cancelled = true; tidy(); };
  job.done = (async () => {
    await Promise.race([Promise.resolve(first).catch(() => {}), wait(3000)]);
    if (job.cancelled) throw new Error("cancelled");
    try { v.pause(); v.currentTime = 0; } catch (_) {}
    if (v.readyState < 1) await new Promise((ok, no) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error("unreadable")); setTimeout(() => no(new Error("unreadable")), 15000); });
    const vw = v.videoWidth, vh = v.videoHeight, secs = v.duration; if (!vw || !vh || !isFinite(secs) || secs <= 0) throw new Error("unreadable");
    const k = Math.min(1, LONG_SIDE / Math.max(vw, vh)), W = Math.max(2, Math.round(vw * k / 2) * 2), H = Math.max(2, Math.round(vh * k / 2) * 2);
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    if (!c.captureStream || typeof MediaRecorder === "undefined") throw new Error("no recorder");
    const mime = TYPES.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (_) { return false; } }); if (!mime) throw new Error("no recorder");
    const stream = c.captureStream(30); if (dst) for (const t of dst.stream.getAudioTracks()) stream.addTrack(t);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2000000, audioBitsPerSecond: 96000 }), parts = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
    const pk = Math.min(1, POSTER_SIDE / Math.max(W, H)), pc = document.createElement("canvas"); pc.width = Math.round(W * pk); pc.height = Math.round(H * pk); let posterAt = Math.min(1, secs * 0.3), posted = false;
    let lastT = -1, raf = 0, lastMove = performance.now(), dog = 0;
    const draw = () => { raf = 0; if (job.over || v.ended) return; if (v.currentTime !== lastT) { lastT = v.currentTime; lastMove = performance.now(); try { g.drawImage(v, 0, 0, W, H); } catch (_) {} if (!posted && lastT >= posterAt) { posted = true; try { pc.getContext("2d").drawImage(c, 0, 0, pc.width, pc.height); } catch (_) {} } if (onProgress) onProgress(Math.min(1, lastT / secs)); } if (document.visibilityState !== "hidden") raf = requestAnimationFrame(draw); };
    const vis = () => { if (job.over) return; if (document.visibilityState === "hidden") { try { v.pause(); if (rec.state === "recording") rec.pause(); } catch (_) {} } else { try { if (ac && ac.state !== "running") ac.resume(); if (rec.state === "paused") rec.resume(); } catch (_) {} v.play().catch(() => {}); lastMove = performance.now(); if (!raf) raf = requestAnimationFrame(draw); } };
    document.addEventListener("visibilitychange", vis);
    stopAll = () => { document.removeEventListener("visibilitychange", vis); clearInterval(dog); if (raf) cancelAnimationFrame(raf); try { if (rec.state !== "inactive") rec.stop(); } catch (_) {} for (const t of stream.getTracks()) try { t.stop(); } catch (_) {} };
    try { g.drawImage(v, 0, 0, W, H); } catch (_) {}
    rec.start(1000);
    await v.play();
    raf = requestAnimationFrame(draw);
    await new Promise((ok, no) => {
      v.onended = ok; v.onerror = () => no(new Error("unreadable"));
      dog = setInterval(() => { if (job.cancelled) no(new Error("cancelled")); else if (document.visibilityState !== "hidden" && performance.now() - lastMove > 20000) no(new Error("stalled")); }, 2000);   // a video that stops moving for 20 s on screen will not finish
    });
    if (!posted) try { pc.getContext("2d").drawImage(c, 0, 0, pc.width, pc.height); } catch (_) {}
    clearInterval(dog); document.removeEventListener("visibilitychange", vis);
    const stopped = new Promise((ok) => { rec.onstop = ok; }); try { rec.stop(); } catch (_) {} await Promise.race([stopped, wait(5000)]);
    const type = mime.startsWith("video/mp4") ? "mp4" : "webm", blob = new Blob(parts, { type: "video/" + type });
    const poster = await new Promise((ok) => { try { pc.toBlob((b) => ok(b), "image/jpeg", 0.75); } catch (_) { ok(null); } });
    return { blob, type, w: W, h: H, secs, poster };
  })().finally(tidy);
  return job;
}

// ---------- the client: a post added, sent, deleted ----------
const prog = new Map();                               // post id -> 0..1 (half making it smaller, half going up)
const held = new Map();                               // post id -> { blob, poster, type } in memory (and in the device's database under "vid:<id>")
export const progressOf = (pid) => (prog.has(pid) ? prog.get(pid) : null);
const setProg = (tid, rid, pid, f) => { const was = prog.get(pid), v = Math.max(0, Math.min(1, f)); if (was != null && Math.abs(v - was) < 0.01 && v < 1) return; prog.set(pid, v); if (ui.postProgress) ui.postProgress(pid, v); };

export function addPost(tid, rid, { text, file, meta }) {   // in the send tap: the post goes on the exercise at once; a video is made smaller, then sent
  const r = rowOf(tid, rid); if (!r) return null;
  const t = String(text || "").trim().slice(0, MAX_TEXT), pid = newPostId();
  if (!t && !file) return null;
  const p = { id: pid, at: now(), by: "client" }; if (t) p.text = t;
  let job = null;
  if (file) {
    p.video = { secs: Math.round(Math.min(MAX_SECS + 0.5, Number(meta && meta.secs) || 0) * 10) / 10 || 0.1, w: (meta && meta.w) || 1, h: (meta && meta.h) || 1, type: "mp4" }; p.q = "prep";
    const ep = epoch; job = startShrink(file, (f) => setProg(tid, rid, pid, f * 0.5)); jobs.set(pid, job);
    job.done.then(async (out) => {
      if (ep !== epoch || job.cancelled) return;
      if (!out || !out.blob || !out.blob.size) throw new Error("empty");
      const cur = postOf(tid, rid, pid); if (!cur || cur.q !== "prep") return;   // deleted meanwhile
      if (out.blob.size > MAX_BYTES) { lose(tid, rid, pid, "big"); return; }
      held.set(pid, { blob: out.blob, poster: out.poster || null, type: out.type });
      await kvPut("vid:" + pid, { blob: out.blob, poster: out.poster || null, type: out.type, tid, rid });
      if (ep !== epoch) return;
      const now2 = postOf(tid, rid, pid); if (!now2 || now2.q !== "prep") { kvDel("vid:" + pid); held.delete(pid); return; }
      now2.video = { secs: Math.round(Math.min(MAX_SECS + 0.5, Number(out.secs) || now2.video.secs) * 10) / 10, w: out.w, h: out.h, type: out.type }; now2.q = "up";
      saveLocal(); changed(tid, rid, pid); setProg(tid, rid, pid, 0.5);
      flushVideos();
    }).catch((e) => { if (ep !== epoch || job.cancelled) return; lose(tid, rid, pid, String((e && e.message) || "prep")); }).finally(() => { jobs.delete(pid); });
  } else p.q = "send";
  if (!Array.isArray(r.posts)) r.posts = [];
  r.posts.push(p);
  if (p.q === "send") queueSend(tid, rid); else saveLocal();
  changed(tid, rid, pid);
  return pid;
}
const queueSend = (tid, rid) => { if (!pendingPostRows.has(tid)) pendingPostRows.set(tid, new Set()); pendingPostRows.get(tid).add(rid); scheduleSave("trainings", tid, 50); };
function lose(tid, rid, pid, why) {                   // it can't go: kept on the phone with its words, marked, until she deletes it
  const p = postOf(tid, rid, pid); if (!p || !p.q || p.q === "send") return;
  p.q = "lost"; p.why = why === "big" ? "big" : why === "refused" ? "refused" : "prep"; prog.delete(pid); held.delete(pid); kvDel("vid:" + pid);
  saveLocal(); changed(tid, rid, pid);
}
export function deletePost(tid, rid, pid) {           // her Delete: words and video go, here and (once a signal lets it) from the server
  const r = rowOf(tid, rid); if (!r || !Array.isArray(r.posts)) return false;
  const p = r.posts.find((x) => x && x.id === pid); if (!p) return false;
  const cid = (trainings.get(tid) || {}).clientId;
  const job = jobs.get(pid); if (job) { try { job.cancel(); } catch (_) {} jobs.delete(pid); }
  if (up && up.pid === pid && up.xhr) try { up.xhr.abort(); } catch (_) {}
  prog.delete(pid); held.delete(pid); kvDel("vid:" + pid);
  r.posts = r.posts.filter((x) => x !== p); if (!r.posts.length) delete r.posts;
  if ((p.video || p.old) && cid && p.q !== "prep" && p.q !== "lost") trashFiles(cid, pid, p.old || extOf(p));   // a file that may be up already
  if (p.q && p.q !== "send") { saveLocal(); changed(tid, rid, pid); return true; }    // never reached the server
  if (!Array.isArray(r.postsDel)) r.postsDel = []; if (!r.postsDel.includes(pid)) r.postsDel.push(pid);
  queueSend(tid, rid); changed(tid, rid, pid);
  return true;
}
export function postSent(tid, rid, pid) { prog.delete(pid); held.delete(pid); kvDel("vid:" + pid); changed(tid, rid, pid); }   // sync.js's answer: the server has it (its files are up): the phone's copy goes
export function postRefused(tid, rid, p) { prog.delete(p.id); held.delete(p.id); kvDel("vid:" + p.id); const cid = (trainings.get(tid) || {}).clientId; if ((p.video || p.old) && cid) trashFiles(cid, p.id, p.old || extOf(p)); changed(tid, rid, p.id); }

// ---------- the coach's own videos (v338, his picks of 4 Dec 2026, after the picture Toggle-With-Only-you.png: "Yes and this way maybe I will need in coaches view same toggle for video") ----------
// With <first>: one of his answers on her exercise (rows[].answers: { id, at, text?, video }), its files in her folder ("<client id>/<id>.mp4" and ".jpg",
// so her phone may read them). Only you: one of his private notes on the exercise (the client record's notes.log, which the server strips before her phone
// gets the record), its files under "coach/<client id>/", a folder her rules never let her read (photo_is_mine reads the first part of the name). Until its
// files are up it waits on this device, outside the records (fiala.coachvids.v1; the file in the device's database under "vid:<id>"), so nothing of it
// reaches her phone or his other device half sent; then ui.coachVideoUp puts it on the record, as an answer or a note he wrote then. Kept 7 days, as hers.
const CKEY = "fiala.coachvids.v1";
export const ownFolder = (cid) => "coach/" + String(cid);
let mine = null;                                      // [{ id, own, cid, tid, rid, at, text?, video, q: "prep" | "up" | "lost", why? }]
const loadMine = () => { if (!mine) { const v = lsGet(CKEY); mine = Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && typeof x.id === "string" && typeof x.tid === "string" && x.rid != null && typeof x.cid === "string" && x.video && typeof x.video === "object") : []; } return mine; };
const saveMine = () => lsSet(CKEY, loadMine());
const mineOf = (id) => loadMine().find((x) => x.id === id) || null;
export const folderOf = (x) => (x && x.own ? ownFolder(x.cid) : String((x && x.cid) || ""));
export const coachVideosOn = (tid, rid) => (S.clientMode ? [] : loadMine().filter((x) => x.tid === tid && x.rid === rid));
export function addCoachVideo(tid, rid, { text, file, meta, own }) {   // in the ✓ tap (the making smaller needs it): it waits here, then goes up, then on the record
  const t = trainings.get(tid), r = rowOf(tid, rid); if (S.clientMode || !t || !r || !file || !t.clientId) return null;
  const id = newPostId(), tx = String(text || "").trim().slice(0, own ? 2000 : MAX_TEXT);
  const x = { id, own: !!own, cid: String(t.clientId), tid, rid, at: now(), video: { secs: Math.round(Math.min(MAX_SECS + 0.5, Number(meta && meta.secs) || 0) * 10) / 10 || 0.1, w: (meta && meta.w) || 1, h: (meta && meta.h) || 1, type: "mp4" }, q: "prep" }; if (tx) x.text = tx;
  const ep = epoch, job = startShrink(file, (f) => setProg(tid, rid, id, f * 0.5)); jobs.set(id, job);
  loadMine().push(x); saveMine(); changed(tid, rid, id);
  job.done.then(async (out) => {
    if (ep !== epoch || job.cancelled) return;
    if (!out || !out.blob || !out.blob.size) throw new Error("empty");
    const cur = mineOf(id); if (!cur || cur.q !== "prep") return;   // deleted meanwhile
    if (out.blob.size > MAX_BYTES) { loseMine(id, "big"); return; }
    held.set(id, { blob: out.blob, poster: out.poster || null, type: out.type });
    await kvPut("vid:" + id, { blob: out.blob, poster: out.poster || null, type: out.type, tid, rid });
    if (ep !== epoch) return;
    const now2 = mineOf(id); if (!now2 || now2.q !== "prep") { kvDel("vid:" + id); held.delete(id); return; }
    now2.video = { secs: Math.round(Math.min(MAX_SECS + 0.5, Number(out.secs) || now2.video.secs) * 10) / 10, w: out.w, h: out.h, type: out.type }; now2.q = "up";
    saveMine(); changed(tid, rid, id); setProg(tid, rid, id, 0.5);
    flushVideos();
  }).catch((e) => { if (ep !== epoch || job.cancelled) return; loseMine(id, String((e && e.message) || "prep")); }).finally(() => { jobs.delete(id); });
  return id;
}
function loseMine(id, why) { const x = mineOf(id); if (!x || x.q === "lost") return; x.q = "lost"; x.why = why === "big" ? "big" : why === "refused" ? "refused" : "prep"; prog.delete(id); held.delete(id); kvDel("vid:" + id); saveMine(); changed(x.tid, x.rid, id); }
export function dropCoachVideo(id) {                  // his Delete of one still waiting here: it never reaches the record; a file that may be up goes
  const x = mineOf(id); if (!x) return false;
  const job = jobs.get(id); if (job) { try { job.cancel(); } catch (_) {} jobs.delete(id); }
  if (up && up.pid === id && up.xhr) try { up.xhr.abort(); } catch (_) {}
  prog.delete(id); held.delete(id); kvDel("vid:" + id); dropLocal(id);
  mine = loadMine().filter((y) => y !== x); saveMine();
  if (x.q === "up") trashFiles(folderOf(x), id, extOf(x));
  changed(x.tid, x.rid, id); return true;
}
async function sendMine(x, ep) {                      // its picture, then the video, into her folder or his own
  let h = held.get(x.id); if (!h) { const got = await kvGet("vid:" + x.id); if (got && got.blob) { h = { blob: got.blob, poster: got.poster || null, type: got.type || extOf(x) }; held.set(x.id, h); } }
  if (ep !== epoch) return "net";
  if (!h) { loseMine(x.id, "prep"); return "lost"; }
  const folder = folderOf(x), ext = h.type === "webm" ? "webm" : "mp4"; up = { pid: x.id, xhr: null };
  if (h.poster) { const a = await put(pathOf(folder, x.id, "jpg"), h.poster, "image/jpeg", null); if (a !== "ok") return a; }
  if (ep !== epoch || !mineOf(x.id)) return "net";
  return put(pathOf(folder, x.id, ext), h.blob, "video/" + ext, (f) => setProg(x.tid, x.rid, x.id, 0.5 + 0.49 * f));
}

// ---------- first plays (v338: the 7 days start then) ----------
// The coach's play of her video goes on the row with his next save (rows[].played, merged in sync.js: the earliest stays). Hers of his answer's video goes
// through client_video_played (client-video-played.sql), queued on the phone (fiala.played.v1) until it lands; with the rule not there yet (PGRST202) it
// waits, and the video only stays longer (30 days from sending), never shorter.
const PKEY = "fiala.played.v1";
let playQ = null;
const loadPlays = () => { if (!playQ) { const v = lsGet(PKEY); playQ = Array.isArray(v) ? v.filter((x) => x && typeof x.tid === "string" && x.rid != null && typeof x.id === "string") : []; } return playQ; };
export function markPlayed(p) {                       // the first play of a video by the person it was sent to: a tap on its picture
  if (!p || !p.video || p.q || ownVid(p) || playIndex().has(String(p.id))) return false;
  for (const [tid, t] of trainings) for (const r of Array.isArray(t && t.rows) ? t.rows : []) {
    if (!r) continue;
    const theirs = S.clientMode ? Array.isArray(r.answers) && r.answers.some((a) => a && a.id === p.id && a.video) : Array.isArray(r.posts) && r.posts.some((x) => x && x.id === p.id && x.video);
    if (!theirs) continue;
    r.played = { ...(r.played && typeof r.played === "object" ? r.played : {}), [p.id]: now() }; playIdx = null;
    if (S.clientMode) { loadPlays().push({ tid, rid: r.id, id: String(p.id) }); lsSet(PKEY, playQ); saveLocal(); flushPlays(); }
    else scheduleSave("trainings", tid);
    changed(tid, r.id, p.id); return true;
  }
  return false;
}
let playing = null;
export function flushPlays() {                        // her plays still to reach the server, one at a time
  if (playing || !S.clientMode) return playing;
  playing = (async () => {
    const ep = epoch;
    while (loadPlays().length && S.sb && S.signedIn && !S.playedMissing && ep === epoch) {
      const x = playQ[0];
      let res; try { res = await withTimeout(S.sb.rpc("client_video_played", { p_training: x.tid, p_row: x.rid, p_id: x.id }), 15000); } catch (_) { break; }
      if (ep !== epoch) break;
      const err = res && res.error;
      if (err && err.code === "PGRST202") { S.playedMissing = true; break; }   // the rule is not there yet: kept on the phone
      if (err && err.code !== "P0001") break;                                  // no signal: tried again at the next pass
      playQ = loadPlays().filter((y) => y !== x); lsSet(PKEY, playQ);           // landed, or refused for good (the video gone)
    }
  })().catch(() => {}).finally(() => { playing = null; });
  return playing;
}

// ---------- going up ----------
let up = null, flushing = null, again = false, booted = -1;
async function token() { try { const { data } = await S.sb.auth.getSession(); return (data && data.session && data.session.access_token) || ""; } catch (_) { return ""; } }
function put(path, blob, ctype, onp) {                // "ok" | "net" | "refused" | "missing" (the bucket is not there: the SQL not run yet)
  if (typeof XMLHttpRequest === "undefined" || !base) {   // the tests (and a page with no address set): the library's own upload, no progress
    return S.sb.storage.from(BUCKET).upload(path, blob, { contentType: ctype, upsert: false }).then(({ error }) => { if (!error) return "ok"; const m = String(error.message || ""); if (/already exists|duplicate/i.test(m)) return "ok"; if (/bucket not found/i.test(m)) return "missing"; if (isOffline(error)) return "net"; return /row-level security|unauthorized|403|maximum allowed size|mime type/i.test(m + " " + (error.statusCode || "")) ? "refused" : "net"; }, () => "net");
  }
  return token().then((t) => new Promise((ok) => {
    if (!t) return ok("net");
    const x = new XMLHttpRequest(); if (up) up.xhr = x;
    x.open("POST", base + "/storage/v1/object/" + BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/"));
    x.setRequestHeader("authorization", "Bearer " + t); x.setRequestHeader("apikey", apiKey); x.setRequestHeader("content-type", ctype); x.setRequestHeader("x-upsert", "false"); x.setRequestHeader("cache-control", "max-age=3600");
    x.timeout = 15 * 60e3;
    if (onp && x.upload) x.upload.onprogress = (e) => { if (e.lengthComputable && e.total) onp(e.loaded / e.total); };
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) return ok("ok");
      let b = {}; try { b = JSON.parse(x.responseText || "{}") || {}; } catch (_) {}
      const m = String(b.error || "") + " " + String(b.message || "") + " " + String(b.statusCode || "");
      if (/duplicate|already exists|409/i.test(m)) return ok("ok");     // an earlier try landed with its answer lost
      if (/bucket not found/i.test(m)) return ok("missing");
      ok(x.status === 400 || x.status === 403 || x.status === 413 || x.status === 415 ? "refused" : "net");
    };
    x.onerror = () => ok("net"); x.ontimeout = () => ok("net"); x.onabort = () => ok("net");
    try { x.send(blob); } catch (_) { ok("net"); }
  }));
}
async function sendOne(tid, rid, p, ep) {             // its picture, then the video; then the rule is due
  const cid = (trainings.get(tid) || {}).clientId; if (!cid) return "net";
  let h = held.get(p.id); if (!h) { const got = await kvGet("vid:" + p.id); if (got && got.blob) { h = { blob: got.blob, poster: got.poster || null, type: got.type || extOf(p) }; held.set(p.id, h); } }
  if (ep !== epoch) return "net";
  if (!h) { lose(tid, rid, p.id, "prep"); return "lost"; }
  up = { pid: p.id, xhr: null };
  if (h.poster) { const a = await put(pathOf(cid, p.id, "jpg"), h.poster, "image/jpeg", null); if (a !== "ok") return a; }
  if (ep !== epoch || !postOf(tid, rid, p.id)) return "net";
  const b = await put(pathOf(cid, p.id, h.type === "webm" ? "webm" : "mp4"), h.blob, "video/" + (h.type === "webm" ? "webm" : "mp4"), (f) => setProg(tid, rid, p.id, 0.5 + 0.49 * f));
  return b;
}
export function flushVideos() {                       // one pass at a time: each video waiting to go up, then the files still to remove
  if (flushing) { again = true; return flushing; }
  flushing = (async () => {
    await null;                                          // v337 check round 5: the pass's work starts once `flushing` holds it (a removal queued by this pass calls flushVideos again, which must find it)
    do {
      again = false;
      if (!S.sb || !S.signedIn || winLost()) break;
      const ep = epoch; if (booted !== epoch) { booted = epoch; videosBoot(); }   // the first pass after a launch or a sign-in: what the last launch left half done
      if (S.clientMode) { for (const tid of [...trainings.keys()]) expireOld(tid); flushPlays(); }   // (v338: and her first plays of his videos)   // v337 check round 5: a video waiting 7 days or more is never sent (the policy's 7 days)
      if (S.clientMode && !S.videoMissing && !(clients.get(S.myClientId) || {}).paused) for (const [tid, t] of [...trainings]) for (const r of Array.isArray(t && t.rows) ? t.rows : []) for (const p of Array.isArray(r && r.posts) ? [...r.posts] : []) {
        if (!p || p.q !== "up" || ep !== epoch) continue;
        const got = await sendOne(tid, r.id, p, ep); up = null;
        if (ep !== epoch) break;
        const cur = postOf(tid, r.id, p.id); if (!cur || cur.q !== "up") continue;   // deleted while it went up (its files are on the trash)
        if (got === "ok") { cur.q = "send"; cur.upAt = now(); setProg(tid, r.id, p.id, 0.99); queueSend(tid, r.id); changed(tid, r.id, p.id); }   // (check round 6, R6-1: upAt, when its files were up)
        else if (got === "refused") lose(tid, r.id, p.id, "refused");
        else if (got === "missing") { S.videoMissing = true; break; }   // the bucket is not there yet: kept on the phone for a later launch
        else if (got === "net") break;                                   // no signal: tried again at the next sync
      }
      if (!S.clientMode && !S.videoMissing) for (const x of [...loadMine()]) {   // v338: the coach's own, one at a time
        if (!x || x.q !== "up" || ep !== epoch) continue;
        const got = await sendMine(x, ep); up = null;
        if (ep !== epoch) break;
        const cur = mineOf(x.id); if (!cur || cur.q !== "up") continue;   // deleted while it went up (its files are on the trash)
        if (got === "ok") {
          const on = !!(ui.coachVideoUp && ui.coachVideoUp(cur));         // on the record (its exercise gone meanwhile: its files go)
          mine = loadMine().filter((y) => y !== cur); saveMine(); prog.delete(cur.id); held.delete(cur.id); kvDel("vid:" + cur.id); dropLocal(cur.id);
          if (!on) trashFiles(folderOf(cur), cur.id, extOf(cur));
          changed(cur.tid, cur.rid, cur.id);
        }
        else if (got === "refused") loseMine(x.id, "refused");
        else if (got === "missing") { S.videoMissing = true; break; }
        else if (got === "net") break;
      }
      await flushTrash();
    } while (again);
  })().catch(() => {}).finally(() => { flushing = null; up = null; });
  return flushing;
}

// ---------- removing files: a post deleted, a deleted client's folder, the 7-day sweep ----------
function trashFiles(cid, pid, ext) { loadQ(); for (const e of [ext, "jpg"]) { const k = pathOf(cid, pid, e); if (!trash.includes(k)) trash.push(k); } saveQ(); flushVideos(); }
export function dropPostFiles(cid, p) { if (p && p.video && cid && p.q !== "prep" && p.q !== "lost") trashFiles(cid, p.id, extOf(p)); if (p) dropLocal(p.id); }   // v337 (step 2, his pick "Gone for both"): the coach's Delete of her note or video: its files go from the server too (the sweep would take them, as it takes any post in postsGone)
export function purgeVideos(cid) { loadQ(); for (const f of [String(cid), ownFolder(cid)]) { if (!purge.includes(f)) purge.push(f); trash = trash.filter((x) => !x.startsWith(f + "/")); } saveQ(); for (const x of loadMine().filter((y) => y.cid === String(cid))) dropCoachVideo(x.id); flushVideos(); }   // (v338: and his own videos on her, Only you's folder too)   // the coach's Delete client: her whole folder goes
export async function flushTrash() {                  // also the client's Sign out, before it checks videoWork (her deleted post's files go first, as photos' do; a video going up is not waited for); v337 check round 2 (R2D-7): each call answered within 15 seconds, as photos' are (a Sign out waits for this pass)
  loadQ(); if (!S.sb || (!trash.length && !purge.length)) return;
  const st = S.sb.storage.from(BUCKET);
  if (trash.length) { const batch = trash.slice(0, 100); try { const { error } = await withTimeout(st.remove(batch), 15000); if (!error || /bucket not found/i.test(String(error.message || ""))) { loadQ(); trash = trash.filter((x) => !batch.includes(x)); saveQ(); } } catch (_) {} }
  for (const cid of [...purge]) {
    try {
      const { data, error } = await withTimeout(st.list(cid, { limit: 1000 }), 15000); if (error && !/bucket not found/i.test(String(error.message || ""))) continue;
      const names = (data || []).filter((o) => o && o.name).map((o) => cid + "/" + o.name);
      if (names.length) { const { error: e2 } = await withTimeout(st.remove(names), 15000); if (e2) continue; if (names.length >= 1000) continue; }
      loadQ(); purge = purge.filter((x) => x !== cid); saveQ();
    } catch (_) {}
  }
}
export async function sweepVideos(force) {           // files 7 days after their post was sent (a file no post names: 7 days after it went up; one whose post was deleted: now)
  if (!S.sb || !S.signedIn || S.offline || winLost()) return; loadQ();
  if (!force && Date.now() - sweptAt < SWEEP_EVERY) return;
  const ep = epoch, st = S.sb.storage.from(BUCKET), known = new Map(), gone = new Set();
  for (const t of trainings.values()) for (const r of Array.isArray(t && t.rows) ? t.rows : []) { for (const p of Array.isArray(r && r.posts) ? r.posts : []) if (p && p.id) known.set(String(p.id), p); for (const g of Array.isArray(r && r.postsGone) ? r.postsGone : []) gone.add(String(g)); for (const g of Array.isArray(r && r.postsDel) ? r.postsDel : []) gone.add(String(g)); for (const a of Array.isArray(r && r.answers) ? r.answers : []) if (a && a.id) known.set(String(a.id), a); }   // (v338: his answers' videos, in her folder)
  if (!S.clientMode) for (const c of clients.values()) for (const n of noteEntries(c)) if (n.video) known.set(String(n.id), n);   // v338: his private videos (Only you)
  try {
    let folders = [];
    if (S.clientMode) { if (S.myClientId) folders = [String(S.myClientId)]; }
    else {
      const { data, error } = await st.list("", { limit: 1000 }); if (error) return; folders = (data || []).filter((o) => o && o.name && !o.id).map((o) => o.name);
      if (folders.includes("coach")) { folders = folders.filter((f) => f !== "coach"); const { data: d2, error: e2 } = await st.list("coach", { limit: 1000 }); if (!e2) for (const o of d2 || []) if (o && o.name && !o.id) folders.push("coach/" + o.name); }   // v338: his own videos, a folder per client
    }
    const cut = Date.now() - KEEP_DAYS * DAY, nowMs = Date.now();
    for (const f of folders) {
      if (ep !== epoch) return;
      const { data, error } = await st.list(f, { limit: 1000 }); if (error) continue;
      const old = [];
      for (const o of data || []) {
        if (!o || !o.name) continue; const pid = String(o.name).replace(/\.[a-z0-9]+$/i, ""), p = known.get(pid), made = Date.parse(o.created_at || "") || Date.now();
        if (gone.has(pid) || (p && !p.q ? (p.video ? keptUntil(p).getTime() <= nowMs : made <= cut) : !p && made <= cut && !S.clientMode)) old.push(f + "/" + o.name);   /* rev5 R5-1: a file no post names is left to the coach's sweep: her phone does not hold every workout (paused, a plan past its day), and his knows them all */   // check round 7 (R7-2): a file whose stored post names no video (its words went alone) is a file no post names: 7 days after it went up
      }
      for (let i = 0; i < old.length; i += 100) await st.remove(old.slice(i, i + 100));
    }
    if (ep !== epoch) return;
    loadQ(); sweptAt = Date.now(); saveQ();
  } catch (_) {}
}

// ---------- seeing them ----------
const signed = new Map(), locals = new Map();          // path -> { url, until }; post id -> object URLs of its files on the phone
export async function fileUrl(path) {                  // a signed address for an hour, kept for 50 minutes
  const s = signed.get(path); if (s && s.until > Date.now()) return s.url;
  if (!S.sb || !S.sb.storage) return null;
  try { const st = S.sb.storage.from(BUCKET); if (!st.createSignedUrl) return null; const { data, error } = await st.createSignedUrl(path, 3600); if (error || !data) return null; const url = data.signedUrl || data.signedURL || null; if (url) signed.set(path, { url, until: Date.now() + 50 * 60e3 }); return url; } catch (_) { return null; }
}
export async function mediaOf(cid, p) {                // { poster, src } for a post: the phone's own copy while it is here, else the server's
  if (!p || !p.video || expired(p)) return { poster: null, src: null };
  if (p.q) {
    if (locals.has(p.id)) return locals.get(p.id);
    let h = held.get(p.id); if (!h) { const got = await kvGet("vid:" + p.id); if (got && got.blob) h = { blob: got.blob, poster: got.poster || null, type: got.type }; }
    if (!h) return { poster: null, src: null };
    const out = { poster: h.poster ? URL.createObjectURL(h.poster) : null, src: URL.createObjectURL(h.blob) }; locals.set(p.id, out); return out;
  }
  const [poster, src] = await Promise.all([fileUrl(pathOf(cid, p.id, "jpg")), fileUrl(pathOf(cid, p.id, extOf(p)))]);
  return { poster, src };
}
export async function videoBlob(cid, p) {              // the whole file (Save video)
  try { const { data, error } = await S.sb.storage.from(BUCKET).download(pathOf(cid, p.id, extOf(p))); return error ? null : data; } catch (_) { return null; }
}

// ---------- launch, sign-out ----------
export function videosBoot() {                         // after the device copy is read: a video the last launch was still making smaller can't go (the picked file is gone); one going up goes on
  loadQ();
  if (!S.clientMode) { let ch = false; for (const x of loadMine()) if (x.q === "prep" && !jobs.has(x.id)) { x.q = "lost"; x.why = "prep"; ch = true; changed(x.tid, x.rid, x.id); } if (ch) saveMine(); return; }   // v338: the coach's own, as hers
  for (const [tid, t] of trainings) for (const r of Array.isArray(t && t.rows) ? t.rows : []) for (const p of Array.isArray(r && r.posts) ? r.posts : []) {
    if (p && p.q === "prep" && !jobs.has(p.id)) { p.q = "lost"; p.why = "prep"; changed(tid, r.id, p.id); }
    if (p && p.q === "send") { if (!pendingPostRows.has(tid)) pendingPostRows.set(tid, new Set()); pendingPostRows.get(tid).add(r.id); }
  }
  tidyLocal(epoch).catch(() => {});                   // v337 check round 5 (R5-5)
}
async function tidyLocal(ep) {                        // v337 check round 5 (R5-5): the phone's copy of a video whose post is here and no longer waiting (sent, the page ended before its copy went; or marked lost at a launch) goes; a key whose post is not here at all is left (a copy not read this launch)
  const sent = new Set(); for (const t of trainings.values()) for (const r of Array.isArray(t && t.rows) ? t.rows : []) for (const p of Array.isArray(r && r.posts) ? r.posts : []) if (p && p.id && (!p.q || p.q === "lost")) sent.add("vid:" + p.id);
  if (!sent.size) return; for (const k of await kvKeys("vid:")) if (ep === epoch && sent.has(k)) await kvDel(k);
}
export async function forgetVideos() {                 // signed out: nothing of this account's videos stays on the phone
  epoch++;
  for (const j of jobs.values()) try { j.cancel(); } catch (_) {}
  jobs.clear(); prog.clear(); held.clear(); signed.clear();
  for (const o of locals.values()) for (const u of [o.poster, o.src]) if (u) try { URL.revokeObjectURL(u); } catch (_) {}
  locals.clear();
  if (up && up.xhr) try { up.xhr.abort(); } catch (_) {}
  trash = []; purge = []; sweptAt = 0; owner = ""; mine = []; playQ = []; try { if (!winLost()) { localStorage.removeItem(QKEY); localStorage.removeItem(CKEY); localStorage.removeItem(PKEY); } } catch (_) {}
  for (const k of await kvKeys("vid:")) await kvDel(k);
}
export function dropLocal(pid) { const o = locals.get(pid); if (o) { for (const u of [o.poster, o.src]) if (u) try { URL.revokeObjectURL(u); } catch (_) {} locals.delete(pid); } }
