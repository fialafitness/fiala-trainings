// Whether a video's title names an exercise: the share of the name's words that the title holds too (0 to 1), small words and plurals aside.
// For video-names.test.js; never part of the app.
const SAME = { db: "dumbbell", dbs: "dumbbell", dumbell: "dumbbell", bb: "barbell", kb: "kettlebell", mb: "medicine ball", med: "medicine", sb: "stability ball", physio: "stability", swiss: "stability", oh: "overhead", rdl: "romanian deadlift", rdls: "romanian deadlift", dl: "deadlift",
  one: "single", "1": "single", unilateral: "single", alt: "alternating", alternate: "alternating", banded: "band", bands: "band", pushup: "push up", pushups: "push up", pullup: "pull up", pullups: "pull up", chinup: "chin up", chinups: "chin up", situp: "sit up", situps: "sit up",
  pulldown: "pull down", pulldowns: "pull down", pushdown: "push down", pushdowns: "push down", pressdown: "press down", pressdowns: "press down", pullover: "pull over", pullovers: "pull over", stepup: "step up", stepups: "step up", ups: "up", rollout: "roll out", rollouts: "roll out",
  goodmorning: "good morning", goodmornings: "good morning", skullcrusher: "skull crusher", skullcrushers: "skull crusher", benchpress: "bench press", bodysaw: "body saw", slideboard: "slide board", catcow: "cat cow", pidgeon: "pigeon", inchworm: "inch worm", armbar: "arm bar",
  flies: "fly", flyes: "fly", flys: "fly", abs: "ab", delts: "delt", deltoid: "delt", laying: "lying", legged: "leg", stiff: "straight", feet: "foot", jumping: "jump", twisting: "twist", rolling: "roll", marching: "march", squatting: "squat", stretching: "stretch", walks: "walk", walk: "carry", waiters: "waiter", farmers: "farmer", pallof: "palloff", palloffs: "palloff" };
const SMALL = new Set("the a an of on onto with to and in into at from for or w your".split(" "));
export const words = (s) => String(s || "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/['’]s\b/g, "").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ")
  .flatMap((w) => (SAME[w] || w).split(" ")).map((w) => SAME[w] || w).flatMap((w) => w.split(" ")).filter((w) => w && !SMALL.has(w))
  .map((w) => (/(ch|sh|x|ss)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[a-rt-z]s$/.test(w) && !/(is|us)$/.test(w) ? w.slice(0, -1) : w));
export const fit = (name, title) => { const n = words(name), t = new Set(words(title)); return n.length ? n.filter((w) => t.has(w)).length / n.length : 0; };
// The pairs a person must look at: a title that holds fewer than half of its exercise's words, or that fits an exercise up to three lines away in the list better than its own
// (a video standing a line or two off: neighbours in the alphabet share their first words, so the first rule alone lets a short slip through). [name, id, why] each.
export const strays = (videos, titles) => { const names = Object.keys(videos), out = [];
  names.forEach((name, i) => { const id = videos[name], title = titles[id] || "", own = fit(name, title); let near = null;
    for (let d = -3; d <= 3; d++) { const other = names[i + d]; if (d && other && videos[other] !== id && fit(other, title) > own && (!near || fit(other, title) > fit(near, title))) near = other; }
    if (own < 0.5) out.push([name, id, "plays \u201c" + title + "\u201d"]); else if (near) out.push([name, id, "plays \u201c" + title + "\u201d, which fits " + near + " better"]); });
  return out; };
