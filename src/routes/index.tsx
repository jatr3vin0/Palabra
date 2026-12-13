import { createFileRoute, redirect } from "@tanstack/react-router";

// The app root opens the Pilgrim's Road (/quest). The older Eldoria world is still
// reachable at /adventure. Redirect runs on server and client via beforeLoad.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/quest" });
  },
});
