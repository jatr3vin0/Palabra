/** Standalone entry for the static preview/hosting build (Cloudflare Pages etc.): just the quest world. */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "~/styles/app.css";
import { Quest } from "~/quest/Start";

document.getElementById("wait")?.remove(); // the sign of quest.html: the program is here
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Quest />
  </StrictMode>,
);
