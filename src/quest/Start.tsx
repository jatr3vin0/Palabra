/** @jsxImportSource ~/quest/paint */
/** THE ONE WAY INTO THE GAME (the site's route and the stand-alone page both use it): what is damaged or gone in the saved games comes back first, then "¿Quién juega?" if several play here, then the game reads his progress. */
import { useEffect, useState } from "react";
import { rereadEngage } from "./engage/state";
import { begin, needsReload, recover } from "./keep";
import { become, mustAsk, who } from "./players";
import { playAs, PlayersPage } from "./WhoPlays";
import { QuestApp } from "./QuestApp";
import { loadPaths } from "./paths/link";
import { rereadStore } from "./store";
import { Safe, Stuck, Waiting } from "./Wait";

/** From this moment the game reads what is stored: nothing read earlier (a page before the game asks for the player's language) may stay. */
const again = (): void => { begin(); rereadStore(); rereadEngage(); };
type At = "" | "stuck" | "who" | "go";
const TRIED = "palabra.tried";
async function look(anyway: boolean): Promise<At> {
  const f = await recover(anyway).catch(() => ({ back: [] as string[], stuck: false }));
  if (f.stuck) { // the browser's big store sometimes hangs until the page is loaded again: once by itself, then the player is asked
    let first = false; try { first = !sessionStorage.getItem(TRIED); sessionStorage.setItem(TRIED, "1"); } catch { /* */ }
    if (first) { window.location.reload(); return new Promise(() => {}); }
    return "stuck";
  }
  try { sessionStorage.removeItem(TRIED); } catch { /* */ }
  again(); return mustAsk() ? "who" : "go";
}
let first: Promise<At> | null = null;

export function Quest() {
  const [at, go] = useState<At>("");
  useEffect(() => { void (first ??= look(false)).then(go); }, []);
  // The roads are a file of their own. Fetched early and quietly: an update that arrives while he plays can then not take the next road away.
  useEffect(() => { if (at !== "go") return; const t = window.setTimeout(() => { loadPaths().catch(() => {}); }, 6000); return () => window.clearTimeout(t); }, [at]);
  if (at === "stuck") return <Stuck go={() => { go(""); first = look(true); void first.then(go); }} />;
  if (at === "who") return <Safe><PlayersPage start onGo={(id) => {
    if (needsReload(id)) { playAs(id); return; }
    if (id !== who()) become(id, false);
    again(); go("go");
  }} /></Safe>;
  return at ? <Safe><QuestApp /></Safe> : <Waiting />;
}
