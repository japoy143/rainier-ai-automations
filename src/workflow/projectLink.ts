import { slugify, type SavedProject } from "../../lib/data";
import type { ShowWorkflow } from "./types";

type ProjectRef = Pick<SavedProject, "slug" | "title">;

/** Project slug a workflow belongs to, resolving legacy title-based links too. */
export function workflowProjectSlug(w: ShowWorkflow, projects: ProjectRef[]): string | undefined {
  if (w.projectSlug) return w.projectSlug;
  if (!w.project) return undefined;
  const match = projects.find((p) => p.slug === w.project || p.title === w.project);
  return match?.slug ?? slugify(w.project);
}

/** The project a workflow belongs to, if it still exists. */
export function workflowProject(w: ShowWorkflow, projects: ProjectRef[]): ProjectRef | undefined {
  const slug = workflowProjectSlug(w, projects);
  return slug ? projects.find((p) => p.slug === slug) : undefined;
}
