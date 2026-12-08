import { ArrowSquareOut, BookBookmark, CheckCircle, Folders, Play, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { AREAS, PROJECTS, type Area, type Project } from "../../../lib/data";
import type { ShowWorkflow } from "../../workflow/types";
import WorkflowViewer from "../../workflow/WorkflowViewer";
import { AREA_DOT, projectAnchor } from "../nav";
import SectionTitle from "../SectionTitle";

function WorkflowDialog({ workflow, onClose }: { workflow: ShowWorkflow; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={workflow.title} onClick={onClose}>
      <div className="mx-auto max-w-6xl rounded-xl border border-border bg-canvas" style={{ boxShadow: "var(--overlay-shadow)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <h3 className="font-semibold">How “{workflow.project ?? workflow.title}” works</h3>
          <button type="button" onClick={onClose} className="btn-invisible" aria-label="Close" autoFocus>
            <X size={16} />
          </button>
        </div>
        <div className="p-4">
          <WorkflowViewer workflow={workflow} />
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ p, workflow, onOpen }: { p: Project; workflow?: ShowWorkflow; onOpen: () => void }) {
  const main = p.links?.[0];
  return (
    <article id={projectAnchor(p.title)} className="box flex scroll-mt-24 flex-col p-4">
      <div className="flex items-start gap-2">
        <BookBookmark size={16} className="mt-0.5 shrink-0 text-muted" />
        <h3 className="min-w-0 flex-1 font-semibold">
          {main ? (
            <a href={main.href} target="_blank" rel="noreferrer" className="text-accent hover:underline">
              {p.title}
            </a>
          ) : (
            <span className="text-accent">{p.title}</span>
          )}
        </h3>
        <span className="label shrink-0">{p.area}</span>
      </div>
      <p className="mt-0.5 ml-6 text-xs text-muted">{p.client}</p>

      {p.image && <img src={p.image} alt="" loading="lazy" className="mt-3 aspect-video w-full rounded-md border border-border object-cover" />}
      <p className="mt-3 text-muted">{p.summary}</p>

      <div className="mt-3 rounded-md border-l-4 border-accent bg-subtle px-3 py-2">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-accent">
          <CheckCircle size={14} /> Result
        </p>
        <p className="mt-1 text-[13px]">{p.outcome}</p>
      </div>

      {p.metrics && p.metrics.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-3">
          {p.metrics.map((m) => (
            <div key={m.label} className="rounded-md border border-border p-2.5">
              <dd className="text-xl font-semibold">{m.value}</dd>
              <dt className="text-xs text-muted">{m.label}</dt>
            </div>
          ))}
        </dl>
      )}

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {p.tools.map((t) => (
          <li key={t} className="topic">
            {t}
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: AREA_DOT[p.area] }} />
          {p.area}
        </span>
        {p.links?.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-accent">
            <ArrowSquareOut size={13} /> {l.label}
          </a>
        ))}
        {workflow && (
          <button type="button" onClick={onOpen} className="btn ml-auto h-7 text-xs">
            <Play size={12} weight="fill" /> See how it works
          </button>
        )}
      </div>
    </article>
  );
}

export default function Projects({ workflows }: { workflows: ShowWorkflow[] }) {
  const [area, setArea] = useState<Area | "All">("All");
  const [open, setOpen] = useState<ShowWorkflow | null>(null);
  const shown = area === "All" ? PROJECTS : PROJECTS.filter((p) => p.area === area);

  return (
    <section id="projects">
      <SectionTitle icon={Folders} title="Projects" desc="Automations running in production for a real estate team, plus websites and apps built for clients." />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border-muted" role="tablist" aria-label="Filter projects by area">
        {(["All", ...AREAS] as const).map((a) => {
          const count = a === "All" ? PROJECTS.length : PROJECTS.filter((p) => p.area === a).length;
          const on = a === area;
          return (
            <button key={a} type="button" role="tab" aria-selected={on} onClick={() => setArea(a)} className={`relative flex shrink-0 items-center gap-2 px-2 pt-1 pb-2.5 ${on ? "font-semibold" : "text-fg"}`}>
              <span className="flex items-center gap-2 rounded-md px-2 py-1 transition-colors hover:bg-neutral">
                {a !== "All" && <span className="size-2.5 rounded-full" style={{ background: AREA_DOT[a] }} />}
                {a}
                <span className="counter">{count}</span>
              </span>
              {on && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((p) => {
          const w = workflows.find((x) => x.project === p.title);
          return <ProjectCard key={p.title} p={p} workflow={w} onOpen={() => w && setOpen(w)} />;
        })}
      </div>
      {open && <WorkflowDialog workflow={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
