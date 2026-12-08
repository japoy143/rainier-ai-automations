import { FlowArrow, ShieldCheck } from "@phosphor-icons/react";
import { useState } from "react";
import type { ShowWorkflow } from "../../workflow/types";
import WorkflowViewer from "../../workflow/WorkflowViewer";
import SectionTitle from "../SectionTitle";

export default function Workflows({ workflows }: { workflows: ShowWorkflow[] }) {
  const [pick, setPick] = useState(0);
  const current = workflows[Math.min(pick, workflows.length - 1)];
  if (!current) return null;

  return (
    <section id="workflows">
      <SectionTitle icon={FlowArrow} title="Workflows" count={workflows.length} desc="Real n8n workflows I've built, told as a story. Pick a “what if” and press Play story to follow the data, or click any step." />
      <div className={`grid gap-4 ${workflows.length > 1 ? "lg:grid-cols-[220px_1fr]" : ""}`}>
        {workflows.length > 1 && (
        <nav aria-label="Workflows" className="lg:sticky lg:top-20 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {workflows.map((w, i) => {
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
          <p className="mt-3 hidden items-start gap-1.5 px-2 text-xs text-muted lg:flex">
            <ShieldCheck size={14} className="mt-px shrink-0" /> Credentials and private URLs are removed before publishing.
          </p>
        </nav>
        )}
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>
              {current.project && (
                <>
                  Part of <a href="#projects" className="text-accent hover:underline">{current.project}</a>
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
