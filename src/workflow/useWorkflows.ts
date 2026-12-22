import { useEffect, useState } from "react";
import type { SavedProject } from "../../lib/data";
import { loadPublished, loadPublishedProjects } from "./store";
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

/** Admin-created projects (Neon via /api/projects, or public/projects.json as a fallback). */
export function useManagedProjects() {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  useEffect(() => {
    let live = true;
    loadPublishedProjects().then((p) => {
      if (live) setProjects(p);
    });
    return () => {
      live = false;
    };
  }, []);
  return projects;
}
