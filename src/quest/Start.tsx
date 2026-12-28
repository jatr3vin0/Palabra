/** @jsxImportSource ~/quest/paint */
/** THE ONE WAY INTO THE GAME (the site's route and the stand-alone page both use it): what is damaged or gone in the saved games comes back first, then "¿Quién juega?" if several play here, then the game reads his progress. */
import { useEffect, useState } from "react";
import { rereadEngage } from "./engage/state";
import { recover } from "./keep";
import { become, mustAsk, who } from "./players";
import { PlayersPage } from "./WhoPlays";
import { QuestApp } from "./QuestApp";
import { rereadStore } from "./store";

const again = (): void => { rereadStore(); rereadEngage(); };
let first: Promise<"who" | "go"> | null = null;
const ready = (): Promise<"who" | "go"> => (first ??= recover().catch((): string[] => []).then((back) => { if (back.length) again(); return mustAsk() ? "who" : "go"; }));

export function Quest() {
  const [at, go] = useState<"" | "who" | "go">("");
  useEffect(() => { void ready().then(go); }, []);
  if (at === "who") return <PlayersPage start onGo={(id) => { if (id !== who() && become(id, false)) again(); go("go"); }} />;
  return at ? <QuestApp /> : <div className="fixed inset-0 bg-slate-900" />;
}
