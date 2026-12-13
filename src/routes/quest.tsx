import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { QuestApp } from "~/quest/QuestApp";

export const Route = createFileRoute("/quest")({ component: QuestPage });

/** The Pilgrim's Road — client-only (canvas + localStorage). */
function QuestPage() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(true), []);
  return ok ? <QuestApp /> : <div className="fixed inset-0 bg-slate-900" />;
}
