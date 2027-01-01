/** @jsxImportSource ~/quest/paint */
/** THE ONE WAY INTO THE GAME (the site's route and the stand-alone page both use it): what is damaged or gone in the saved games comes back first, then (in the browser of a phone) how Palabra comes onto the home screen, then "¿Quién juega?" (or, on a new phone, "¿Cómo te llamas?"), then the game reads his progress. */
import { ActionPreview } from "./ActionPreview";
import { actionPlayer } from "./actions";
import { myLook } from "./Armory";
import { lazy, Suspense, useEffect, useState } from "react";
import { rereadEngage } from "./engage/state";
import { homeFirst, HomeSteps } from "./HomeApp";
import { begin, near, needsReload, recover } from "./keep";
import { become, direct, mustAsk, who } from "./players";
import { playAs, PlayersPage } from "./WhoPlays";
import type { Launch } from "./worlds/chart";
import { QuestApp } from "./QuestApp";
import { older } from "./older";
import { loadPaths } from "./paths/link";
import { S, rereadStore } from "./store";
import { Safe, Stuck, Waiting } from "./Wait";

older(); // what an older iPhone does not know yet

/** From this moment the game reads what is stored: nothing read earlier (a page before the game asks for the player's language) may stay. */
const again = (): void => { begin(); rereadStore(); rereadEngage(); };
/** His own entries come into the quick store before he can answer anything (keep.ts, `near`). On most phones there is nothing to do; six full games take a tenth of a second, a very busy computer needed more than 1.5 (30 Dec 2026: whoever was let in before lost his last answer when the game ended suddenly). Only a store that hangs is not waited for. */
const home = (): Promise<At> => Promise.race([near().catch(() => {}), new Promise((r) => setTimeout(r, 12000))]).then(() => "go" as const);
type At = "" | "stuck" | "who" | "new" | "go";
const TRIED = "palabra.tried";
async function look(anyway: boolean): Promise<At> {
  const f = await recover(anyway).catch(() => ({ back: [] as string[], stuck: false }));
  if (f.stuck) { // the browser's big store sometimes hangs until the page is loaded again: once by itself, then the player is asked
    let first = false; try { first = !sessionStorage.getItem(TRIED); sessionStorage.setItem(TRIED, "1"); } catch { /* */ }
    if (first) { window.location.reload(); return new Promise(() => {}); }
    return "stuck";
  }
  try { sessionStorage.removeItem(TRIED); } catch { /* */ }
  again(); return mustAsk() || (await home());
}
let first: Promise<At> | null = null;

const Worlds = lazy(() => import("./worlds/Worlds"));
// The phone test never opens a player, lesson, reward or save.
const PhoneTest = lazy(() => import("./worlds/PhoneTest"));
actionPlayer(myLook);
export function Quest() {
  if (new URLSearchParams(location.search).get("acciones") === "1") return <Safe><ActionPreview /></Safe>;
  if (new URLSearchParams(location.search).get("prueba") === "6")
    return <Safe><Suspense fallback={<Waiting />}><PhoneTest /></Suspense></Safe>;
  return <FamilyGame />;
}
function FamilyGame() {
  const [launch, enter] = useState<Launch>();
  const [returnTo, setReturn] = useState<number>();
  const [chosen, setChosen] = useState(false);
  const [at, go] = useState<At>(""), [install, setInstall] = useState(false);
  useEffect(() => { void (first ??= look(false)).then((a) => { setInstall(homeFirst()); go(a); }); }, []);
  // The roads are a file of their own. Fetched early and quietly: an update that arrives while he plays can then not take the next road away.
  useEffect(() => { if (at !== "go") return; const t = window.setTimeout(() => { loadPaths().catch(() => {}); }, 6000); return () => window.clearTimeout(t); }, [at]);
  if (at === "stuck") return <Stuck go={() => { go(""); first = look(true); void first.then(go); }} />;
  if (at && install) return <Safe><HomeSteps first onDone={() => setInstall(false)} /></Safe>;
  if (at === "who" || at === "new") return <Safe><PlayersPage start onGo={(id) => {
    if (needsReload(id)) { playAs(id); return; }
    if (id !== who()) become(id, false);
    again(); const slow = window.setTimeout(() => go(""), 250); // the page that waits, not faces that no longer answer
    void home().then((a) => { window.clearTimeout(slow); go(a); });
  }} /></Safe>;
  // Station play is an in-app transition. A fresh navigation would ask the family
  // for a player again, with the old player's destination still in the URL.
  if (at === "go" && launch) return <Safe><Suspense fallback={<Waiting />}><Worlds launch={launch} onBack={() => { setReturn(launch.stop); enter(undefined); }} /></Suspense></Safe>;
  if (at === "go" && new URLSearchParams(location.search).has("mundos")) {
    // Player slots exist only after the standard pilgrim choice commits.
    if (!chosen && !direct() && !S().gender) return <Safe><QuestApp onChosen={() => setChosen(true)} /></Safe>;
    return <Safe><Suspense fallback={<Waiting />}><Worlds /></Suspense></Safe>;
  }
  return at ? <Safe><QuestApp onWorld={enter} returnTo={returnTo} /></Safe> : <Waiting />;
}
