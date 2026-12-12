// Run by cele-message.test.js in its own process (as finish-early-probe.mjs): finishing a workout puts up the "Nice work" screen, which
// only its own button takes down, so in the shared process every later page would draw as that screen. Here the real app/main.js
// finishes a workout for each case and the probe prints, as JSON, what the screen says, where its Message link goes and how long the
// screen stays (the delay of the timer that taps Back to workouts).
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const realSetTimeout = globalThis.setTimeout;
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };   // local days (never UTC: tests-local-dates)
const row = (id) => ({ id, label: "1", name: "Squat", sets: 3, reps: "8", tempo: "", rest: "", weights: [], repsDone: [], setsDone: 3, done: true, note: "" });
const old = (id, k, inPerson) => { const d = day(-k); return { id, clientId: "c1", title: "Old", date: d, createdAt: day(-90) + "T10:00:00.000Z", completedAt: new Date(d + "T10:00:00").toISOString(), skippedAt: null, inPerson, rows: [row("r" + id)] }; };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1", MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15";
function finish({ client = false, preview = false, plan = true, size = 10, done = 4, own = 0, inPerson = true, name = "Alex Moreno", first, last, chat, phone = "3105550123", ua = IPHONE, touch = 5, extra = {}, time = null } = {}) {
  navigator.userAgent = ua; navigator.maxTouchPoints = touch;   // an iPhone unless the case says otherwise (iPadOS says Macintosh, with touch)
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  app.reset(); fns.setPreview(preview);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  const c = { id: "c1", name, phone, unit: "lb", ...(chat ? { chat } : {}), ...(first !== undefined ? { first, last } : {}), ...extra };
  if (plan) c.plan = time ? { id: "tm", name: "Monthly", kind: "monthly", size: time, unit: "weeks", length: 4, whenDone: "renew", startedOn: day(-3 * (done + own) - 5) } : { id: "pk", name: size + " sessions", kind: "sessions", size, startedOn: day(-3 * (done + own) - 5) };
  maps.clients.set("c1", c);
  let k = 3 * (done + own);
  for (let n = 0; n < done; n++, k -= 3) maps.trainings.set("p" + n, old("p" + n, k, true));        // In person sessions done before today's
  for (let n = 0; n < own; n++, k -= 3) maps.trainings.set("o" + n, old("o" + n, k, false));        // workouts done on their own
  maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: fns.today(), createdAt: day(-1) + "T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson, rows: [row("rw")] });
  app.set({ view: { name: "training", id: "w1" }, renderedTraining: null });
  let back = null;
  globalThis.setTimeout = (fn, ms, ...a) => { if (typeof fn === "function" && /celeBack/.test(String(fn))) back = ms; return realSetTimeout(fn, ms, ...a); };
  try { fns.setFinished(true); } finally { globalThis.setTimeout = realSetTimeout; }
  const bar = fns.msgTarget ? (fns.msgTarget("training", "w1") || {}).href || null : "no msgTarget";   // the top bar's Messages circle, as paintBarMsg sets it
  return { text: $("celeText").textContent, msg: !$("celeMsg").hidden, href: $("celeMsg").href, label: $("celeMsgText").textContent, back, bar };
}
const out = {
  coach: finish(),
  coachClientView: finish({ preview: true }),
  whatsapp: finish({ chat: "whatsapp" }),
  pack20: finish({ size: 20, done: 16 }),
  ownToo: finish({ done: 4, own: 2 }),
  notInPerson: finish({ done: 4, inPerson: false }),
  noPackage: finish({ plan: false, done: 2 }),
  firstBox: finish({ name: "Mary Ann Smith", first: "Mary Ann", last: "Smith" }),
  noName: finish({ name: "" }),
  mac: finish({ ua: MAC, touch: 0 }),                                   // the Mac: Messages' link stays v374's (its app not checked), WhatsApp's words go
  macWhatsapp: finish({ ua: MAC, touch: 0, chat: "whatsapp" }),
  ipad: finish({ ua: MAC, touch: 5 }),                                  // iPadOS 13 and on says Macintosh, with touch
  kid: finish({ name: "Mia Smith", phone: "", extra: { birthday: day(-365 * 9 - 30), parent: { name: "Dana Smith", phone: "4155550199" }, choices: { child: { state: "agreed" } } } }),
  timePkg: finish({ time: 8 }),                                         // a Time package with 8 sessions inside
  client: finish({ client: true }),
  clientNoPackage: finish({ client: true, plan: false, done: 2 }),
};
process.stdout.write(JSON.stringify(out) + "\n");
process.exit(0);
