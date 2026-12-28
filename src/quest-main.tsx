/** Standalone entry for the static preview/hosting build (Cloudflare Pages etc.): just the quest world. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "~/styles/app.css";
import { Quest } from "~/quest/Start";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Quest />
  </StrictMode>,
);
