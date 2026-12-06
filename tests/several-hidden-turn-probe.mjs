// Run by several.test.js in its own process (check round 34, R34-2): the turn of the second comes while the page is hidden (the first ends as she leaves): it waits for the screen, then records from its start: two videos picked at once; the page goes hidden and comes back while the first
// (the R33-2 probe's fakes, and animation frames held while the page is hidden, as a browser holds them).
// Fake video/canvas/recorder/audio: a playing video advances 0.25 s per 5 ms tick; the recorder notes the video time of each frame drawn while it records.
import "./env.js";
import { load } from "./load.js";
const app = await load();
const { addPost, videoHooks } = await import("../app/videos.js");
videoHooks.shrink = null; videoHooks.probe = null;
const L = []; const vis = (s) => { document.visibilityState = s; for (const f of [...L]) f(); };
document.addEventListener = (t, fn) => { if (t === "visibilitychange") L.push(fn); };
document.removeEventListener = (t, fn) => { const i = L.indexOf(fn); if (i >= 0) L.splice(i, 1); };
const vids = [], recs = []; let maxPlaying = 0;
const playingNow = () => vids.filter((v) => !v.paused && !v.ended && v.src).length;
const realCreate = document.createElement;
document.createElement = (tag) => {
  if (tag === "video") {
    const v = { tag, paused: true, ended: false, currentTime: 0, duration: 10, readyState: 1, videoWidth: 1080, videoHeight: 1920, src: "", style: {}, name: "v" + (vids.length + 1),
      setAttribute() {}, removeAttribute(k) { if (k === "src") this.src = ""; }, load() {}, remove() {},
      play() { if (this.ended) { this.currentTime = 0; this.ended = false; } this.paused = false; maxPlaying = Math.max(maxPlaying, playingNow()); return Promise.resolve(); },
      pause() { this.paused = true; } };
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
const tick = setInterval(() => { for (const v of vids) if (!v.paused && !v.ended && v.src) { v.currentTime = Math.min(v.duration, v.currentTime + 0.25); if (v.currentTime >= v.duration) { v.ended = true; v.paused = true; if (v.onended) v.onended(); } } maxPlaying = Math.max(maxPlaying, playingNow()); }, 5);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// rAF as a browser runs it: never while the page is hidden (held until it shows)
const heldRaf = []; globalThis.requestAnimationFrame = (fn) => { if (document.visibilityState === "hidden") { heldRaf.push(fn); return heldRaf.length; } return setTimeout(fn, 0); };
globalThis.cancelAnimationFrame = (id) => { clearTimeout(id); };
const vis2 = (s) => { vis(s); if (s !== "hidden") { const q = heldRaf.splice(0); for (const f of q) setTimeout(f, 0); } };
const { maps } = app; app.set({ clientMode: true, signedIn: false });
maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: "2026-12-05", rows: [{ id: "sq", name: "Back squat", sets: 3 }] });
const f1 = new File(["a"], "A.MOV", { type: "video/quicktime" }), f2 = new File(["b"], "B.MOV", { type: "video/quicktime" });
addPost("w1", "sq", { text: "", file: f1, meta: { secs: 10, w: 1080, h: 1920 } });
addPost("w1", "sq", { text: "", file: f2, meta: { secs: 10, w: 1080, h: 1920 } });
for (let i = 0; i < 2000 && !(recs[0] && recs[0].state === "recording" && vids[0].onended); i++) await wait(1);
// the first ends; at that moment (its file still being closed, the next one's turn not yet come) she leaves the app
{ const o = vids[0].onended; vids[0].onended = () => { o(); vis2("hidden"); }; }
for (let i = 0; i < 3000 && document.visibilityState !== "hidden"; i++) await wait(1);
const t0 = Date.now(); for (let i = 0; i < 400 && !(recs[1] && recs[1].state !== "inactive"); i++) await wait(2);
await wait(40);   // away a while (8 ticks = 2 s of video time if it plays)
const hidden = { bTurnWhileHidden: !!(recs[1] && recs[1].state !== "inactive"), bPlayingWhileHidden: !!(vids[1] && !vids[1].paused), bRecorderWhileHidden: recs[1] ? recs[1].state : "none", bTimeWhileHidden: vids[1] ? vids[1].currentTime : null };
vis2("visible");
for (let i = 0; i < 3000 && !(recs[1] && recs[1].state === "inactive" && recs[1].frames.length); i++) await wait(2);
clearInterval(tick);
const fr = recs[1] ? recs[1].frames : []; let gap = 0; for (let i = 1; i < fr.length; i++) gap = Math.max(gap, fr[i] - fr[i - 1]);
console.log(JSON.stringify({ aEnded: vids[0].ended, ...hidden, bFrames: fr.length, bFirst: fr[0], bSecond: fr[1], bBiggestJump: gap }));
process.exit(0);
