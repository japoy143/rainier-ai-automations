import { useEffect, useState } from "react";
import { loadPublished } from "./store";
import type { ShowWorkflow } from "./types";

/** Loads the published workflows (Neon via /api/workflows, or public/workflows.json as a fallback). */
export function useWorkflows() {
  const [workflows, setWorkflows] = useState<ShowWorkflow[]>([]);
  useEffect(() => {
    let live = true;
    loadPublished().then((w) => {
      if (live) setWorkflows(w);
    });
    return () => {
      live = false;
    };
  }, []);
  return workflows;
}
