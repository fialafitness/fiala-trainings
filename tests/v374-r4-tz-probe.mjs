// Run by v374-r4.test.js with TZ set (another time zone than Los Angeles's): a set logged on the evening of her 12th year's last day in Los Angeles,
// already her 13th birthday in Tokyo, is one logged under 13 on every device (check round 4, D-2: the day is Los Angeles's, as the server's).
import { load } from "./load.js";
const app = await load(); const { fns, maps } = app;
app.reset(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com" });
maps.clients.set("tzp", { id: "tzp", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
maps.clients.set("tzk", { id: "tzk", name: "Mia Smith", first: "Mia", unit: "lb", email: "mia@example.com", birthday: "2013-06-10", dobAt: "2026-11-01T10:00:00.000Z", parent: { id: "tzp" }, choices: { log: [{ kind: "child", answer: "made", at: "2026-06-20T10:00:00.000Z", by: "coach" }] } });
// 2026-06-10 03:00 UTC: June 9 in Los Angeles (8 pm), June 10 in Tokyo (noon)
maps.trainings.set("tzw", { id: "tzw", clientId: "tzk", title: "Upper", date: "2026-06-09", createdAt: "2026-06-09T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [50], repsDone: [8], setsDone: 1, done: false, logSeq: 1, loggedAt: "2026-06-10T03:00:00.000Z" }] });
console.log(JSON.stringify({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone, localDay: new Date("2026-06-10T03:00:00.000Z").getDate(), canPlan: fns.canPlan(maps.clients.get("tzk")) }));
process.exit(0);
