// Loads the real app module (app/main.js) into Node after the browser stand-ins, and hands back its internals.
import "./env.js";
let app = null;
export async function load() {
  if (app) return app;
  const mod = await import("../app/main.js");
  app = mod.internals();
  app.fns.useCardComposer(true);   // v339: the coach's card Note opens the sheet in the app; the tests of the old card note box's rules (before v339) still drive that box
  return app;
}
