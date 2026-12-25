import { ArrowSquareOut, BookBookmark, CaretDown, CaretUp, CheckCircle, FlowArrow, Folders, Play, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { AREAS, type Area, type SiteProject } from "../../../lib/data";
import { workflowProjectSlug } from "../../workflow/projectLink";
import type { ShowWorkflow } from "../../workflow/types";
import WorkflowFlow from "../../workflow/WorkflowFlow";
import WorkflowViewer from "../../workflow/WorkflowViewer";
import { AREA_DOT, projectAnchor } from "../nav";
import SectionTitle from "../SectionTitle";

function WorkflowDialog({ workflows, projectTitle, onClose }: { workflows: ShowWorkflow[]; projectTitle?: string; onClose: () => void }) {
  const [pick, setPick] = useState(0);
  const current = workflows[Math.min(pick, workflows.length - 1)];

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

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={projectTitle ?? current.title} onClick={onClose}>
      <div className="mx-auto max-w-6xl rounded-xl border border-border bg-canvas" style={{ boxShadow: "var(--overlay-shadow)" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <h3 className="font-semibold">How “{projectTitle ?? current.project ?? current.title}” works</h3>
          <button type="button" onClick={onClose} className="btn-invisible" aria-label="Close" autoFocus>
            <X size={16} />
          </button>
        </div>
        {workflows.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border px-4 py-2" role="tablist" aria-label="Workflows in this project">
            {workflows.map((w, i) => {
              const on = i === pick;
              return (
                <button
                  key={w.slug}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setPick(i)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${on ? "border-accent bg-accent-subtle font-semibold text-accent" : "border-border text-fg hover:bg-neutral"}`}
                >
                  <FlowArrow size={12} className="shrink-0" />
                  {w.title}
                </button>
              );
            })}
          </div>
        )}
        <div className="space-y-3 p-4">
          <WorkflowFlow workflow={current} />
          <WorkflowViewer key={current.slug} workflow={current} showSummary={false} />
        </div>
      </div>
    </div>
  );
}

function ProjectCard({ p, workflows, onOpen }: { p: SiteProject; workflows: ShowWorkflow[]; onOpen: () => void }) {
  const main = p.links?.[0];
  return (
    <article id={projectAnchor(p.slug)} className="box flex scroll-mt-24 flex-col p-4">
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
      {p.client && <p className="mt-0.5 ml-6 text-xs text-muted">{p.client}</p>}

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
        {workflows.length > 0 && (
          <button type="button" onClick={onOpen} className="btn ml-auto h-7 text-xs">
            <Play size={12} weight="fill" /> See how it works{workflows.length > 1 ? ` (${workflows.length})` : ""}
          </button>
        )}
      </div>
    </article>
  );
}

const LIMIT = 4;

export default function Projects({ workflows, projects }: { workflows: ShowWorkflow[]; projects: SiteProject[] }) {
  const [area, setArea] = useState<Area | "All">("All");
  const [expanded, setExpanded] = useState(() => {
    const id = window.location.hash.slice(1);
    return Boolean(id) && projects.findIndex((p) => projectAnchor(p.slug) === id) >= LIMIT;
  });
  const [open, setOpen] = useState<{ projectTitle: string; workflows: ShowWorkflow[] } | null>(null);
  const shown = useMemo(() => (area === "All" ? projects : projects.filter((p) => p.area === area)), [area, projects]);
  const visible = expanded ? shown : shown.slice(0, LIMIT);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  useEffect(() => {
    const onHash = () => {
      const id = window.location.hash.slice(1);
      if (!id) return;
      const target = projects.find((p) => projectAnchor(p.slug) === id);
      if (!target) return;
      const inArea = area === "All" || target.area === area;
      const index = (inArea ? shown : projects).findIndex((p) => p.slug === target.slug);
      if (!inArea) setArea("All");
      if (index >= LIMIT) setExpanded(true);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [area, projects, shown]);

  return (
    <section id="projects">
      <SectionTitle icon={Folders} title="Projects" desc="Automations running in production for a real estate team, plus websites and apps built for clients." />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border-muted" role="tablist" aria-label="Filter projects by area">
        {(["All", ...AREAS] as const).map((a) => {
          const count = a === "All" ? projects.length : projects.filter((p) => p.area === a).length;
          const on = a === area;
          return (
            <button
              key={a}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                setArea(a);
                setExpanded(false);
              }}
              className={`relative flex shrink-0 items-center gap-2 px-2 pt-1 pb-2.5 ${on ? "font-semibold" : "text-fg"}`}
            >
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

      <div id="projects-grid" className="grid gap-4 md:grid-cols-2">
        {visible.map((p) => {
          const w = workflows.filter((x) => workflowProjectSlug(x, projects) === p.slug);
          return <ProjectCard key={p.slug} p={p} workflows={w} onOpen={() => setOpen({ projectTitle: p.title, workflows: w })} />;
        })}
      </div>
      {shown.length > LIMIT && (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            aria-controls="projects-grid"
            className="btn"
          >
            {expanded ? <CaretUp size={14} /> : <CaretDown size={14} />}
            {expanded ? "Show fewer projects" : `Show all ${shown.length} projects`}
          </button>
        </div>
      )}
      {open && <WorkflowDialog workflows={open.workflows} projectTitle={open.projectTitle} onClose={() => setOpen(null)} />}
    </section>
  );
}
