import { X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import type { SiteProject } from "../../lib/data";
import { AREA_DOT, projectAnchor, type NavEntry } from "./nav";

function SidebarBody({ entries, projects: allProjects, active, onNavigate }: { entries: NavEntry[]; projects: SiteProject[]; active: string; onNavigate: () => void }) {
  const [filter, setFilter] = useState("");
  const projects = allProjects.filter((p) => p.title.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <div className="flex flex-col gap-4 p-4">
      <nav aria-label="Sections">
        <ul className="space-y-0.5">
          {entries.map((e) => {
            const on = e.id === active;
            const Icon = e.icon;
            return (
              <li key={e.id} className="relative">
                {on && <span className="absolute top-1/2 -left-2 h-6 w-1 -translate-y-1/2 rounded-full bg-accent" />}
                <a
                  href={`#${e.id}`}
                  onClick={onNavigate}
                  aria-current={on ? "location" : undefined}
                  className={`flex h-8 items-center gap-2.5 rounded-md px-2 transition-colors hover:bg-neutral ${on ? "bg-neutral font-semibold text-fg" : "text-fg"}`}
                >
                  <Icon size={16} className={on ? "text-fg" : "text-muted"} />
                  <span className="flex-1">{e.label}</span>
                  {e.id === "projects" && <span className="counter" aria-hidden="true">{allProjects.length}</span>}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border-muted pt-4">
        <h2 className="mb-2 px-2 text-xs font-semibold text-muted">Projects</h2>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find a project…" className="input mb-2 h-7 py-1 text-xs" aria-label="Find a project" />
        <ul className="space-y-0.5">
          {projects.map((p) => (
            <li key={p.slug}>
              <a href={`#${projectAnchor(p.slug)}`} onClick={onNavigate} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors hover:bg-neutral">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: AREA_DOT[p.area] }} />
                <span className="truncate">{p.title}</span>
              </a>
            </li>
          ))}
          {projects.length === 0 && <li className="px-2 py-1.5 text-xs text-muted">No matching projects.</li>}
        </ul>
      </div>
    </div>
  );
}

type Props = { entries: NavEntry[]; projects: SiteProject[]; active: string; open: boolean; onClose: () => void };

export default function Sidebar({ entries, projects, active, open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-72 shrink-0 overflow-y-auto border-r border-border lg:block">
        <SidebarBody entries={entries} projects={projects} active={active} onNavigate={() => {}} />
      </aside>

      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
        <div className={`absolute inset-0 bg-black/40 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
        <div
          className={`absolute inset-y-0 left-0 w-[300px] max-w-[85vw] overflow-y-auto rounded-r-xl border-r border-border bg-canvas transition-transform duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`}
          style={{ boxShadow: "var(--overlay-shadow)" }}
          role="dialog"
          aria-label="Navigation"
        >
          <div className="flex items-center justify-between px-4 pt-4">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-[11px] font-bold text-primary-fg">RL</span>
            <button type="button" onClick={onClose} className="btn-invisible" aria-label="Close navigation">
              <X size={16} />
            </button>
          </div>
          <SidebarBody entries={entries} projects={projects} active={active} onNavigate={onClose} />
        </div>
      </div>
    </>
  );
}
