import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { recover } from "~/quest/keep";
import { QuestApp } from "~/quest/QuestApp";
import { rereadStore } from "~/quest/store";
import { rereadEngage } from "~/quest/engage/state";

export const Route = createFileRoute("/quest")({ component: QuestPage });

/** The Pilgrim's Road — client-only (canvas + localStorage). */
function QuestPage() {
  const [ok, setOk] = useState(false);
  useEffect(() => { void recover().catch((): string[] => []).then((back) => { if (back.length) { rereadStore(); rereadEngage(); } }).then(() => setOk(true)); }, []);
  return ok ? <QuestApp /> : <div className="fixed inset-0 bg-slate-900" />;
}
