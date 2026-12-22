import { ArrowRight, Flag, Lightning, MapTrifold } from "@phosphor-icons/react";
import { buildPlainFlow } from "./plainFlow";
import type { ShowWorkflow } from "./types";

/** The whole process at a glance: a plain-language flow chart for non-technical visitors. */
export default function WorkflowFlow({ workflow }: { workflow: ShowWorkflow }) {
  const steps = buildPlainFlow(workflow);
  if (!steps.length) return null;
  const summary = workflow.summary?.trim();

  return (
    <div className="box overflow-hidden">
      <div className="box-header justify-between gap-2 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <MapTrifold size={18} className="shrink-0 text-accent" />
          <span className="font-semibold">At a glance</span>
        </div>
        <span className="hidden text-xs text-muted sm:block">The whole process, in plain English</span>
      </div>
      {summary && <p className="border-b border-border px-4 py-3 text-[13px] leading-relaxed">{summary}</p>}
      <ol className="flex flex-col p-4 lg:flex-row lg:items-stretch">
        {steps.map((s, i) => {
          const first = i === 0;
          const last = i === steps.length - 1;
          const eyebrow = first ? "When" : last ? "Result" : `Step ${i}`;
          return (
            <li key={i} className="flex min-w-0 flex-col lg:flex-1 lg:flex-row lg:items-stretch">
              {i > 0 && (
                <span aria-hidden="true" className="flex shrink-0 items-center justify-center py-1.5 lg:basis-6 lg:py-0">
                  <ArrowRight size={14} className="rotate-90 text-muted lg:rotate-0" />
                </span>
              )}
              <div className="flex-1 rounded-md border border-border bg-subtle p-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-semibold ${
                      first || last ? "bg-accent text-primary-fg" : "border border-border bg-canvas text-muted"
                    }`}
                  >
                    {first ? <Lightning size={12} weight="fill" /> : last ? <Flag size={12} weight="fill" /> : i}
                  </span>
                  <span className="text-[10px] font-semibold tracking-wide text-muted uppercase">{eyebrow}</span>
                </div>
                {s.title && <p className="mt-2 text-[13px] leading-snug font-semibold">{s.title}</p>}
                {s.detail && <p className="mt-1 text-xs leading-relaxed text-muted">{s.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
