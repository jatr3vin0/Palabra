/** @jsxImportSource ~/quest/paint */
/** THE ONE WAY INTO THE GAME (the site's route and the stand-alone page both use it): what is damaged or gone in the saved games comes back first, then (in the browser of a phone) how Palabra comes onto the home screen, then "¿Quién juega?" (or, on a new phone, "¿Cómo te llamas?"), then the game reads his progress. */
import { lazy, Suspense, useEffect, useState } from "react";
import { rereadEngage } from "./engage/state";
import { homeFirst, HomeSteps } from "./HomeApp";
import { begin, near, needsReload, recover } from "./keep";
import { become, mustAsk, who } from "./players";
import { playAs, PlayersPage } from "./WhoPlays";
import {readTrip} from "./immersive";
import { QuestApp } from "./QuestApp";
import { older } from "./older";
import { loadPaths } from "./paths/link";
import { studyChapter, rereadStore } from "./store";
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

const Crossing = lazy(() => import("./secret/Crossing"));
export function Quest() {
  if (typeof location !== "undefined" && new URLSearchParams(location.search).get("secreto") === "1")
    return <Safe><Suspense fallback={<Waiting />}><Crossing preview /></Suspense></Safe>;
  if (typeof location !== "undefined" && new URLSearchParams(location.search).get("inmersivo") === "1") {
    return <ImmersiveJourney/>;
  }
  return <Journey />;
}

function ImmersiveJourney(){
  const [state,setState]=useState<"loading"|"stuck"|"ready">("loading")
  useEffect(()=>{
    if(state!=="loading")return
    let active=true
    void recover(false).then(async result=>{
      if(!active)return
      if(result.stuck){setState("stuck");return}
      again()
      await home()
      if(active)setState("ready")
    }).catch(()=>active&&setState("stuck"))
    return ()=>{active=false}
  },[state])
  if(state==="stuck")return <Stuck go={()=>setState("loading")}/>
  if(state!=="ready")return <Waiting/>
  const trip=readTrip()
  studyChapter(trip.unlock)
  return <Safe><Suspense fallback={<Waiting/>}>{trip.pending?<QuestApp excursion={trip.pending}/>:<Crossing trip={trip}/>}</Suspense></Safe>
}

function Journey() {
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
  return at ? <Safe><QuestApp /></Safe> : <Waiting />;
}
