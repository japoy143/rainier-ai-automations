import { CaretUpDown, Check, FlowArrow, ShieldCheck } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SiteProject } from "../../../lib/data";
import { workflowProject } from "../../workflow/projectLink";
import type { ShowWorkflow } from "../../workflow/types";
import WorkflowFlow from "../../workflow/WorkflowFlow";
import WorkflowViewer from "../../workflow/WorkflowViewer";
import { projectAnchor } from "../nav";
import SectionTitle from "../SectionTitle";

type ProjectRef = Pick<SiteProject, "slug" | "title">;
type Group = { project: ProjectRef | null; entries: { w: ShowWorkflow; i: number }[] };

function WorkflowPicker({ workflows, groups, pick, onPick }: { workflows: ShowWorkflow[]; groups: Group[]; pick: number; onPick: (i: number) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const currentRef = useRef<HTMLButtonElement>(null);
  const current = workflows[pick];

  useEffect(() => {
    if (!open) return;
    currentRef.current?.scrollIntoView({ block: "nearest" });
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (i: number) => {
    onPick(i);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="workflow-picker"
        className="btn max-w-full justify-between gap-2 font-semibold sm:max-w-md"
      >
        <FlowArrow size={15} className="shrink-0 text-muted" />
        <span className="truncate">{current.title}</span>
        <CaretUpDown size={14} className="shrink-0 text-muted" />
      </button>
      {open && (
        <div
          id="workflow-picker"
          className="absolute top-full left-0 z-30 mt-1.5 max-h-80 w-[min(380px,calc(100vw-2rem))] overflow-y-auto rounded-md border border-border bg-canvas p-1.5"
          style={{ boxShadow: "var(--overlay-shadow)" }}
        >
          {groups.map((g) => (
            <div key={g.project?.slug ?? "__none"}>
              {g.project && (
                <p className="px-2 pt-2 pb-1 text-[10px] font-semibold tracking-wide text-muted uppercase first:pt-1">{g.project.title}</p>
              )}
              <ul>
                {g.entries.map(({ w, i }) => {
                  const on = i === pick;
                  return (
                    <li key={w.slug}>
                      <button
                        ref={on ? currentRef : undefined}
                        type="button"
                        onClick={() => choose(i)}
                        aria-current={on ? "true" : undefined}
                        className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-neutral ${on ? "bg-neutral font-semibold" : ""}`}
                      >
                        <span className="min-w-0 flex-1 truncate">{w.title}</span>
                        <span className="shrink-0 text-[11px] font-normal text-muted tabular-nums">{w.nodes.length} steps</span>
                        <Check size={14} weight="bold" className={`shrink-0 ${on ? "text-accent" : "invisible"}`} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Workflows({ workflows, projects }: { workflows: ShowWorkflow[]; projects: ProjectRef[] }) {
  const [pick, setPick] = useState(0);
  const at = Math.min(pick, workflows.length - 1);
  const current = workflows[at];

  const groups = useMemo(() => {
    const out: Group[] = [];
    workflows.forEach((w, i) => {
      const p = workflowProject(w, projects) ?? null;
      const key = p?.slug ?? null;
      let g = out.find((x) => (x.project?.slug ?? null) === key);
      if (!g) {
        g = { project: p, entries: [] };
        out.push(g);
      }
      g.entries.push({ w, i });
    });
    return out;
  }, [workflows, projects]);

  if (!current) return null;

  const multiple = workflows.length > 1;
  const currentProject = workflowProject(current, projects);

  return (
    <section id="workflows">
      <SectionTitle
        icon={FlowArrow}
        title="Workflows"
        count={workflows.length}
        desc="Real n8n workflows I've built. Pick one, then press Play walkthrough or click any step."
      />
      {(multiple || currentProject) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {multiple && <WorkflowPicker workflows={workflows} groups={groups} pick={at} onPick={setPick} />}
          {currentProject && (
            <p className="text-xs text-muted">
              Part of{" "}
              <a href={`#${projectAnchor(currentProject.slug)}`} className="text-accent hover:underline">
                {currentProject.title}
              </a>
            </p>
          )}
        </div>
      )}
      <WorkflowFlow workflow={current} />
      <div className="mt-3">
        <WorkflowViewer key={current.slug} workflow={current} showTitle={!multiple} showSummary={false} />
      </div>
      <p className="mt-2.5 flex items-center justify-end gap-1.5 text-xs text-muted">
        <ShieldCheck size={14} /> Credentials and private URLs are removed before publishing.
      </p>
    </section>
  );
}
