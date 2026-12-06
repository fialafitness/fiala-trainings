// Run by several.test.js in its own process (check round 35, R35-1; made-up people): a play() still starting when the page goes hidden. Mode "flick": back on screen and away again within a moment;
// "start": one video, she leaves just as its play() begins; "cancel": a sign-out (forgetVideos) while it waits for the screen. (play() resolves PLAY_MS after the call; a pause() rejects it, as browsers do.)
import "./env.js";
import { load } from "./load.js";
const MODE = process.argv[2] || "flick", PLAY_MS = Number(process.argv[3] || 30);
const app = await load();
const { addPost, videoHooks, forgetVideos } = await import("../app/videos.js");
videoHooks.shrink = null; videoHooks.probe = null;
const L = []; const vis = (s) => { document.visibilityState = s; for (const f of [...L]) f(); };
document.addEventListener = (t, fn) => { if (t === "visibilitychange") L.push(fn); };
document.removeEventListener = (t, fn) => { const i = L.indexOf(fn); if (i >= 0) L.splice(i, 1); };
const vids = [], recs = [];
const realCreate = document.createElement;
document.createElement = (tag) => {
  if (tag === "video") {
    const v = { tag, paused: true, ended: false, currentTime: 0, duration: 10, readyState: 1, videoWidth: 1080, videoHeight: 1920, src: "", style: {}, name: "v" + (vids.length + 1), pend: [],
      setAttribute() {}, removeAttribute(k) { if (k === "src") this.src = ""; }, load() {}, remove() {},
      play() { if (this.ended) { this.currentTime = 0; this.ended = false; } return new Promise((ok, no) => { const e = { ok, no }; this.pend.push(e); setTimeout(() => { const i = this.pend.indexOf(e); if (i < 0) return; this.pend.splice(i, 1); this.paused = false; ok(); }, PLAY_MS); }); },
      pause() { this.paused = true; for (const e of this.pend.splice(0)) e.no(Object.assign(new Error("The play() request was interrupted by a call to pause()"), { name: "AbortError" })); } };
    vids.push(v); return v;
  }
  if (tag === "canvas") {
    const c = { width: 0, height: 0, getContext: () => ({ drawImage: (src) => { for (const r of recs) if (r.c === c && r.state === "recording" && src && src.tag === "video") r.frames.push(src.currentTime); } }),
      captureStream: () => ({ c, getTracks: () => [], addTrack() {} }), toBlob: (cb) => cb(new Blob(["jpg"], { type: "image/jpeg" })) };
    return c;
  }
  return realCreate(tag);
};
globalThis.MediaRecorder = class { static isTypeSupported() { return true; } constructor(stream) { this.c = stream.c; this.state = "inactive"; this.frames = []; recs.push(this); }
  start() { this.state = "recording"; } pause() { this.state = "paused"; } resume() { this.state = "recording"; }
  stop() { if (this.state === "inactive") return; this.state = "inactive"; if (this.ondataavailable) this.ondataavailable({ data: new Blob(["mp4"]) }); setTimeout(() => this.onstop && this.onstop(), 0); } };
globalThis.AudioContext = class { constructor() { this.state = "running"; } resume() { this.state = "running"; return Promise.resolve(); } close() { this.state = "closed"; } createMediaElementSource() { return { connect() {} }; } createMediaStreamDestination() { return { stream: { getAudioTracks: () => [] } }; } };
const tick = setInterval(() => { for (const v of vids) if (!v.paused && !v.ended && v.src) { v.currentTime = Math.min(v.duration, v.currentTime + 0.25); if (v.currentTime >= v.duration) { v.ended = true; v.paused = true; if (v.onended) v.onended(); } } }, 5);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const heldRaf = []; globalThis.requestAnimationFrame = (fn) => { if (document.visibilityState === "hidden") { heldRaf.push(fn); return heldRaf.length; } return setTimeout(fn, 0); };
globalThis.cancelAnimationFrame = (id) => { clearTimeout(id); };
const vis2 = (s) => { vis(s); if (s !== "hidden") { const q = heldRaf.splice(0); for (const f of q) setTimeout(f, 0); } };
const { maps } = app; app.set({ clientMode: true, signedIn: false });
maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: "2026-12-05", rows: [{ id: "sq", name: "Back squat", sets: 3 }] });
const posts = () => maps.trainings.get("w1").rows[0].posts.map((p) => p.q + (p.why ? ":" + p.why : ""));
const f1 = new File(["a"], "A.MOV", { type: "video/quicktime" }), f2 = new File(["b"], "B.MOV", { type: "video/quicktime" });
addPost("w1", "sq", { text: "", file: f1, meta: { secs: 10, w: 1080, h: 1920 } });
if (MODE === "start") {   // one video, on screen at its turn: she leaves just as its play() begins, and comes back
  for (let i = 0; i < 3000 && !(recs[0] && recs[0].state === "recording" && vids[0].pend.length); i++) await wait(1);
  const caught = !!(recs[0] && recs[0].state === "recording" && vids[0].pend.length); vis2("hidden"); await wait(60); vis2("visible");
  for (let i = 0; i < 3000 && !(recs[0].state === "inactive" && recs[0].frames.length) && !posts()[0].startsWith("lost"); i++) await wait(2);
  await wait(50); clearInterval(tick);
  console.log(JSON.stringify({ MODE, PLAY_MS, caught, posts: posts(), aFrames: recs[0].frames.length, aFirst: recs[0].frames[0] })); process.exit(0);
}
addPost("w1", "sq", { text: "", file: f2, meta: { secs: 10, w: 1080, h: 1920 } });
for (let i = 0; i < 3000 && !(recs[0] && recs[0].state === "recording" && vids[0].onended); i++) await wait(1);
{ const o = vids[0].onended; vids[0].onended = () => { o(); vis2("hidden"); }; }
for (let i = 0; i < 3000 && document.visibilityState !== "hidden"; i++) await wait(1);
await wait(60);   // away: the second's turn has come and it waits for the screen
const waiting = { listeners: L.length, bRec: recs[1] ? recs[1].state : "none", bPaused: vids[1].paused };
if (MODE === "cancel") {
  await forgetVideos(); await wait(50);
  console.log(JSON.stringify({ MODE, waiting, after: { listeners: L.length, bSrc: vids[1].src, bRec: recs[1] ? recs[1].state : "none", posts: posts() } }));
  clearInterval(tick); process.exit(0);
}
vis2("visible"); await wait(Math.max(1, Math.floor(PLAY_MS / 3))); vis2("hidden");   // back, and away again before its play() has begun
await wait(80); const away2 = { bRec: recs[1] ? recs[1].state : "none", bPaused: vids[1].paused, bTime: vids[1].currentTime, posts: posts() };
vis2("visible");
for (let i = 0; i < 3000 && !(recs[1] && recs[1].state === "inactive" && recs[1].frames.length) && !posts()[1].startsWith("lost"); i++) await wait(2);
await wait(50);
clearInterval(tick);
const fr = recs[1] ? recs[1].frames : [];
console.log(JSON.stringify({ MODE, PLAY_MS, waiting, away2, end: { posts: posts(), bFrames: fr.length, bFirst: fr[0], listeners: L.length } }));
process.exit(0);
