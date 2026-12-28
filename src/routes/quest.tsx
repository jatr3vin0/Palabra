import { createFileRoute } from "@tanstack/react-router";
import { Quest } from "~/quest/Start";

/** The Pilgrim's Road — client-only (canvas + localStorage). */
export const Route = createFileRoute("/quest")({ component: Quest });
