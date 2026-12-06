// Run by progress-locale.test.js in its own process, with a German phone's language (LC_ALL=de_DE.UTF-8, as the test starts it): the Progress
// tab's date ranges (v310's review: another language's dates were glued in US order, "16. Nov.–22"; now Intl's formatRange writes them).
import "./env.js";
const { fns } = (await import("../app/main.js")).internals();
const at = (d) => new Date(d + "T12:00:00");
const md = { month: "short", day: "numeric" }, my = { ...md, year: "numeric" };
const range = (o, a, b) => new Intl.DateTimeFormat(undefined, o).formatRange(at(a), at(b));
const cases = [["2026-11-16", "2026-11-22", false], ["2026-11-30", "2026-12-06", false], ["2026-11-16", "2026-11-22", true], ["2026-12-28", "2027-01-03", true]];
console.log(JSON.stringify({ locale: new Intl.DateTimeFormat().resolvedOptions().locale,
  got: cases.map(([a, b, y]) => fns.dayRange(a, b, y)), want: cases.map(([a, b, y]) => range(y ? my : md, a, b)) }));
process.exit(0);
