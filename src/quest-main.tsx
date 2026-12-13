/** Standalone entry for the static preview/hosting build (Cloudflare Pages etc.): just the quest world. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "~/styles/app.css";
import { QuestApp } from "~/quest/QuestApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QuestApp />
  </StrictMode>,
);
