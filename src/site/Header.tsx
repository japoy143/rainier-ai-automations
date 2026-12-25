import {
  ArrowElbowDownLeft,
  Folders,
  List,
  MagnifyingGlass,
  Moon,
  Sun,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SiteProject } from "../../lib/data";
import me from "../me.jpg";
import { setTheme, useTheme } from "../theme";
import { HANDLE, projectAnchor, type NavEntry } from "./nav";

type Item = {
  id: string;
  label: string;
  group: string;
  icon: NavEntry["icon"];
};

function CommandPalette({
  entries,
  projects,
  onClose,
}: {
  entries: NavEntry[];
  projects: SiteProject[];
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const all = useMemo<Item[]>(
    () => [
      ...entries.map((e) => ({ ...e, group: "Sections" })),
      ...projects.map((p) => ({
        id: projectAnchor(p.slug),
        label: p.title,
        group: "Projects",
        icon: Folders,
      })),
    ],
    [entries, projects],
  );
  const items = all.filter((i) =>
    i.label.toLowerCase().includes(q.trim().toLowerCase()),
  );

  useEffect(() => inputRef.current?.focus(), []);

  const go = (item?: Item) => {
    if (!item) return;
    onClose();
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      history.replaceState(null, "", `#${item.id}`);
    } else {
      window.location.hash = item.id;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 px-4 pt-[12vh]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Jump to"
    >
      <div
        className="mx-auto max-w-xl overflow-hidden rounded-xl border border-border bg-canvas"
        style={{ boxShadow: "var(--overlay-shadow)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border px-3">
          <MagnifyingGlass size={16} className="text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => Math.min(items.length - 1, s + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => Math.max(0, s - 1));
              }
              if (e.key === "Enter") go(items[sel]);
            }}
            placeholder="Jump to a section or project…"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <kbd className="rounded border border-border px-1.5 font-mono text-[11px] text-muted">
            Esc
          </kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {items.length === 0 && (
            <li className="px-3 py-6 text-center text-muted">
              No results for “{q}”
            </li>
          )}
          {items.map((item, i) => {
            const Icon = item.icon;
            const header = i === 0 || items[i - 1].group !== item.group;
            return (
              <li key={item.id}>
                {header && (
                  <p className="px-3 pt-2 pb-1 text-xs font-semibold text-muted">
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setSel(i)}
                  onClick={() => go(item)}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left ${i === sel ? "bg-neutral" : ""}`}
                >
                  <Icon size={16} className="text-muted" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {i === sel && (
                    <ArrowElbowDownLeft size={14} className="text-muted" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default function Header({
  entries,
  projects,
  onMenu,
}: {
  entries: NavEntry[];
  projects: SiteProject[];
  onMenu: () => void;
}) {
  const theme = useTheme();
  const [palette, setPalette] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest(
        "input, textarea, select, [contenteditable]",
      );
      if (
        !typing &&
        (e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey)))
      ) {
        e.preventDefault();
        setPalette(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-header">
      <div className="flex h-16 items-center gap-3 px-4">
        <button
          type="button"
          onClick={onMenu}
          className="btn-icon lg:hidden"
          aria-label="Open navigation"
        >
          <List size={16} />
        </button>
        <a href="#top" className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-[11px] font-bold text-primary-fg">
            RL
          </span>
          <span className="hidden truncate text-sm sm:block">
            <span className="text-fg">{HANDLE}</span>
            <span className="mx-1 text-muted">/</span>
            <span className="font-semibold">portfolio</span>
          </span>
        </a>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPalette(true)}
            className="hidden h-8 w-64 items-center gap-2 rounded-md border border-border bg-canvas px-2 text-left text-muted transition-colors hover:border-muted md:flex"
          >
            <MagnifyingGlass size={14} />
            <span className="flex-1 text-sm">
              Type{" "}
              <kbd className="rounded border border-border px-1 font-mono text-[11px]">
                /
              </kbd>{" "}
              to search
            </span>
          </button>
          <button
            type="button"
            onClick={() => setPalette(true)}
            className="btn-icon md:hidden"
            aria-label="Search"
          >
            <MagnifyingGlass size={16} />
          </button>
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="btn-icon"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <a href="#contact" className="btn-primary hidden sm:inline-flex">
            Get in Touch
          </a>
          <img
            src={me}
            alt=""
            className="size-8 rounded-full border border-border object-cover"
          />
        </div>
      </div>
      {palette && (
        <CommandPalette
          entries={entries}
          projects={projects}
          onClose={() => setPalette(false)}
        />
      )}
    </header>
  );
}
