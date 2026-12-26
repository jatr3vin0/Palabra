/** Standalone entry for the static preview/hosting build (Cloudflare Pages etc.): just the quest world. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "~/styles/app.css";
import { recover } from "~/quest/keep";
import { QuestApp } from "~/quest/QuestApp";
import { rereadStore } from "~/quest/store";
import { rereadEngage } from "~/quest/engage/state";

// What is damaged or gone in the saved game comes back first (at once when all is well), then the game reads it.
void recover().catch((): string[] => []).then((back) => { if (back.length) { rereadStore(); rereadEngage(); } }).then(() => createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QuestApp />
  </StrictMode>,
));
