import { FlowArrow, ShieldCheck } from "@phosphor-icons/react";
import { useState } from "react";
import type { SiteProject } from "../../../lib/data";
import { workflowProject } from "../../workflow/projectLink";
import type { ShowWorkflow } from "../../workflow/types";
import WorkflowViewer from "../../workflow/WorkflowViewer";
import { projectAnchor } from "../nav";
import SectionTitle from "../SectionTitle";

type ProjectRef = Pick<SiteProject, "slug" | "title">;

export default function Workflows({ workflows, projects }: { workflows: ShowWorkflow[]; projects: ProjectRef[] }) {
  const [pick, setPick] = useState(0);
  const current = workflows[Math.min(pick, workflows.length - 1)];

  const groups: { project: ProjectRef | null; entries: { w: ShowWorkflow; i: number }[] }[] = [];
  workflows.forEach((w, i) => {
    const p = workflowProject(w, projects) ?? null;
    const key = p?.slug ?? null;
    let g = groups.find((x) => (x.project?.slug ?? null) === key);
    if (!g) {
      g = { project: p, entries: [] };
      groups.push(g);
    }
    g.entries.push({ w, i });
  });
  const showHeadings = groups.length > 1 || !!groups[0]?.project;
  const currentProject = current ? workflowProject(current, projects) : undefined;

  if (!current) return null;

  return (
    <section id="workflows">
      <SectionTitle icon={FlowArrow} title="Workflows" count={workflows.length} desc="Real n8n workflows I've built, told as a story. Pick a “what if” and press Play story to follow the data, or click any step." />
      <div className={`grid gap-4 ${workflows.length > 1 ? "lg:grid-cols-[220px_1fr]" : ""}`}>
        {workflows.length > 1 && (
        <nav aria-label="Workflows" className="lg:sticky lg:top-20 lg:self-start">
          <div className="flex gap-3 overflow-x-auto lg:flex-col lg:gap-0">
            {groups.map((g) => (
              <div key={g.project?.slug ?? "__none"} className="shrink-0 lg:shrink">
                {showHeadings && (
                  <p className="px-2 pb-1 text-[10px] font-semibold tracking-wide text-muted uppercase lg:pt-2 lg:first:pt-0">
                    {g.project?.title ?? "Other workflows"}
                  </p>
                )}
                <ul className="flex gap-1 lg:flex-col">
                  {g.entries.map(({ w, i }) => {
                    const on = i === pick;
                    return (
                      <li key={w.slug} className="relative shrink-0">
                        {on && <span className="absolute top-1/2 -left-2 hidden h-6 w-1 -translate-y-1/2 rounded-full bg-accent lg:block" />}
                        <button type="button" onClick={() => setPick(i)} aria-current={on ? "true" : undefined} className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-neutral ${on ? "bg-neutral font-semibold" : ""}`}>
                          <FlowArrow size={14} className="shrink-0 text-muted" />
                          <span className="truncate">{w.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-3 hidden items-start gap-1.5 px-2 text-xs text-muted lg:flex">
            <ShieldCheck size={14} className="mt-px shrink-0" /> Credentials and private URLs are removed before publishing.
          </p>
        </nav>
        )}
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>
              {currentProject && (
                <>
                  Part of <a href={`#${projectAnchor(currentProject.slug)}`} className="text-accent hover:underline">{currentProject.title}</a>
                </>
              )}
            </span>
            {workflows.length === 1 && (
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={14} /> Credentials and private URLs are removed before publishing.
              </span>
            )}
          </div>
          <WorkflowViewer key={current.slug} workflow={current} />
        </div>
      </div>
    </section>
  );
}
