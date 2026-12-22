import { FloppyDisk, PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import { AREAS, slugify, type Area, type Link, type Metric, type SavedProject, type SiteProject } from "../../lib/data";
import { workflowProjectSlug } from "../workflow/projectLink";
import type { ShowWorkflow } from "../workflow/types";

type Form = {
  editing: string | null; // slug of the stored project being edited; null = new
  title: string;
  area: Area;
  client: string;
  summary: string;
  outcome: string;
  tools: string; // comma separated
  image: string;
  links: string; // one per line: Label | URL
  metrics: string; // one per line: Value | Label
};

type Props = {
  stored: SavedProject[];
  builtIn: SiteProject[];
  all: SiteProject[];
  workflows: ShowWorkflow[];
  canSave: boolean;
  onSave: (next: SavedProject[], message: string) => Promise<boolean>;
};

const field = "input";

function parseTools(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseLinks(s: string): Link[] | string {
  const out: Link[] = [];
  for (const line of s.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const i = line.indexOf("|");
    if (i >= 0) {
      const label = line.slice(0, i).trim();
      const href = line.slice(i + 1).trim();
      if (!label || !href) return "Each link line needs a label and URL separated by “|”.";
      out.push({ label, href });
      continue;
    }
    if (!/^https?:\/\/\S+$/i.test(line)) return "Enter a link as “Label | URL” or just an https:// URL.";
    let label = "View link";
    try {
      const u = new URL(line);
      label = /(^|\.)github\.com$/i.test(u.hostname) ? "View on GitHub" : u.hostname.replace(/^www\./i, "");
    } catch {
      // keep the default label
    }
    out.push({ label, href: line });
  }
  return out;
}

function parseMetrics(s: string): [string, string][] | string {
  const out: [string, string][] = [];
  for (const line of s.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const i = line.indexOf("|");
    const value = i < 0 ? "" : line.slice(0, i).trim();
    const label = i < 0 ? "" : line.slice(i + 1).trim();
    if (!value || !label) return "Each metric line needs two parts separated by “|”: Value | Label.";
    out.push([value, label]);
  }
  return out;
}

export default function ProjectsPanel({ stored, builtIn, all, workflows, canSave, onSave }: Props) {
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");

  const countFor = (slug: string) => workflows.filter((w) => workflowProjectSlug(w, all) === slug).length;

  const openNew = () => {
    setError("");
    setForm({ editing: null, title: "", area: "Automation", client: "", summary: "", outcome: "", tools: "", image: "", links: "", metrics: "" });
  };

  const openEdit = (p: SavedProject) => {
    setError("");
    setForm({
      editing: p.slug,
      title: p.title,
      area: p.area,
      client: p.client,
      summary: p.summary,
      outcome: p.outcome,
      tools: p.tools.join(", "),
      image: p.image ?? "",
      links: (p.links ?? []).map((l) => `${l.label} | ${l.href}`).join("\n"),
      metrics: (p.metrics ?? []).map((m) => `${m.value} | ${m.label}`).join("\n"),
    });
  };

  const update = (patch: Partial<Form>) => setForm((f) => (f ? { ...f, ...patch } : f));

  const save = async () => {
    if (!form) return;
    const title = form.title.trim();
    if (!title) return setError("Give the project a title.");
    if (!form.summary.trim()) return setError("Add a summary of what was built.");
    if (!form.outcome.trim()) return setError("Add the result or outcome.");
    const links = parseLinks(form.links);
    if (typeof links === "string") return setError(links);
    const metricPairs = parseMetrics(form.metrics);
    if (typeof metricPairs === "string") return setError(metricPairs);

    const taken = new Set([...builtIn.map((p) => p.slug), ...stored.map((p) => p.slug)]);
    const root = slugify(title) || "project";
    if (!form.editing && taken.has(root)) return setError(`A project with the slug “${root}” already exists. Change the title.`);
    const slug = form.editing ?? root;
    const metrics: Metric[] = metricPairs.map(([value, label]) => ({ value, label }));
    const record: SavedProject = {
      slug,
      title,
      area: form.area,
      client: form.client.trim(),
      summary: form.summary.trim(),
      outcome: form.outcome.trim(),
      tools: parseTools(form.tools),
      ...(form.image.trim() ? { image: form.image.trim() } : {}),
      ...(links.length ? { links } : {}),
      ...(metrics.length ? { metrics } : {}),
    };
    const next = form.editing ? stored.map((p) => (p.slug === form.editing ? record : p)) : [...stored, record];
    const ok = await onSave(next, form.editing ? `Saved project “${record.title}”.` : `Created project “${record.title}”.`);
    if (ok) {
      setForm(null);
      setError("");
    }
  };

  const remove = (p: SavedProject) => {
    const count = countFor(p.slug);
    const note = count ? ` ${count} linked workflow${count > 1 ? "s" : ""} will stay on the site but no longer show under a project.` : "";
    if (!confirm(`Delete project “${p.title}” from the site?${note}`)) return;
    onSave(stored.filter((x) => x.slug !== p.slug), `Deleted project “${p.title}”.`);
    if (form?.editing === p.slug) setForm(null);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside>
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-muted">Projects on the site ({all.length})</h2>
          {form && (
            <button type="button" onClick={() => { setForm(null); setError(""); }} className="flex items-center gap-1 text-xs text-fg hover:text-accent">
              <Plus size={13} /> New project
            </button>
          )}
        </div>
        {!form && (
          <button type="button" onClick={openNew} disabled={!canSave} className="btn mt-3 w-full">
            <Plus size={14} /> New project
          </button>
        )}

        <p className="mt-5 px-1 text-[10px] font-semibold tracking-wide text-muted uppercase">Created here ({stored.length})</p>
        {stored.length === 0 && <p className="mt-2 rounded-md border border-dashed border-border p-4 text-sm text-muted">Nothing yet. Create a project to attach workflows to it.</p>}
        <ul className="mt-2 space-y-2">
          {stored.map((p) => (
            <li key={p.slug} className={`rounded-md border bg-canvas p-3 ${form?.editing === p.slug ? "border-accent" : "border-border"}`}>
              <p className="font-medium leading-tight">{p.title}</p>
              <p className="mt-1 font-mono text-[10px] text-muted">
                {p.area} · {countFor(p.slug)} workflow{countFor(p.slug) === 1 ? "" : "s"}
              </p>
              <div className="mt-2 flex gap-1">
                <button type="button" className="rounded p-1.5 text-fg hover:bg-neutral" onClick={() => openEdit(p)} aria-label="Edit project">
                  <PencilSimple size={14} />
                </button>
                <button type="button" className="ml-auto rounded p-1.5 text-fg hover:bg-neutral hover:text-danger disabled:opacity-30" disabled={!canSave} onClick={() => remove(p)} aria-label="Delete project">
                  <Trash size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-6 px-1 text-[10px] font-semibold tracking-wide text-muted uppercase">Built-in lib/data.ts ({builtIn.length})</p>
        <ul className="mt-2 space-y-1">
          {builtIn.map((p) => (
            <li key={p.slug} className="flex items-center justify-between gap-2 rounded-md border border-border bg-canvas px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{p.title}</span>
                <span className="block font-mono text-[10px] text-muted">
                  {p.area} · {countFor(p.slug)} workflow{countFor(p.slug) === 1 ? "" : "s"}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-muted">Built-in projects are edited in <code className="font-mono">lib/data.ts</code>. Workflows can be attached to any project here or there.</p>
      </aside>

      <section className="min-w-0">
        {error && <p className="mb-5 rounded-lg border border-danger/40 bg-subtle px-4 py-3 text-sm text-danger" role="alert">{error}</p>}

        {!form ? (
          <div className="grid gap-4 rounded-md border border-border bg-canvas p-6">
            <h2 className="text-lg font-semibold">Projects and workflows are separate</h2>
            <p className="text-sm leading-relaxed text-muted">
              A <strong className="text-fg">project</strong> holds the card on the site: title, client, summary, outcome, tools and links. A{" "}
              <strong className="text-fg">workflow</strong> is an imported n8n diagram, managed in the Workflows tab. One project can hold any number of workflows.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted">
              <li>Create the project here with “New project”.</li>
              <li>Open the Workflows tab and pick it in the Project dropdown before importing files (or when editing an existing workflow).</li>
              <li>Saved workflows are linked to that project and shown together on its card and in the Workflows section.</li>
            </ol>
            {canSave && (
              <div>
                <button type="button" onClick={openNew} className="btn-primary">
                  <Plus size={15} /> New project
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-8">
            <div className="grid gap-4 rounded-md border border-border bg-canvas p-5 md:grid-cols-2">
              <label className="grid gap-1.5 text-sm">
                <span className="text-xs font-semibold text-muted">Title</span>
                <input className={field} value={form.title} onChange={(e) => update({ title: e.target.value })} placeholder="Lead-to-Contract Automation" />
              </label>
              <label className="grid gap-1.5 text-sm">
                <span className="text-xs font-semibold text-muted">Area</span>
                <select className={field} value={form.area} onChange={(e) => update({ area: e.target.value as Area })}>
                  {AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5 text-sm md:col-span-2">
                <span className="text-xs font-semibold text-muted">Client / context (optional)</span>
                <input className={field} value={form.client} onChange={(e) => update({ client: e.target.value })} placeholder="Leave empty for a personal project" />
              </label>
              <label className="grid gap-1.5 text-sm md:col-span-2">
                <span className="text-xs font-semibold text-muted">Summary (what was built)</span>
                <textarea className={field} rows={3} value={form.summary} onChange={(e) => update({ summary: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm md:col-span-2">
                <span className="text-xs font-semibold text-muted">Result (what changed for the business)</span>
                <textarea className={field} rows={2} value={form.outcome} onChange={(e) => update({ outcome: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm md:col-span-2">
                <span className="text-xs font-semibold text-muted">Tools (comma separated)</span>
                <input className={field} value={form.tools} onChange={(e) => update({ tools: e.target.value })} placeholder="n8n, Zoho CRM, DocuSign" />
              </label>
              <label className="grid gap-1.5 text-sm md:col-span-2">
                <span className="text-xs font-semibold text-muted">Image URL (optional)</span>
                <input className={field} value={form.image} onChange={(e) => update({ image: e.target.value })} placeholder="https://…" />
              </label>
              <label className="grid gap-1.5 text-sm">
                <span className="text-xs font-semibold text-muted">Links (optional, one per line: Label | URL, or just the URL)</span>
                <textarea className={`${field} font-mono text-xs`} rows={3} value={form.links} onChange={(e) => update({ links: e.target.value })} placeholder={"View site | https://example.com\nhttps://github.com/user/repo/blob/main/workflow.json"} />
              </label>
              <label className="grid gap-1.5 text-sm">
                <span className="text-xs font-semibold text-muted">Metrics (optional, one per line: Value | Label)</span>
                <textarea className={`${field} font-mono text-xs`} rows={3} value={form.metrics} onChange={(e) => update({ metrics: e.target.value })} placeholder="12 hrs | admin time saved per week" />
              </label>
              {form.editing && (
                <p className="text-xs text-muted md:col-span-2">
                  Attached workflows: {countFor(form.editing)}. Change attachments in the Workflows tab.
                </p>
              )}
            </div>

            <div className="sticky bottom-4 z-10 flex items-center justify-end gap-3 rounded-md border border-border bg-canvas/90 p-3 shadow-lg backdrop-blur">
              <button type="button" onClick={() => { setForm(null); setError(""); }} className="btn">
                Cancel
              </button>
              <button type="button" onClick={save} disabled={!canSave || !form.title.trim()} className="btn-primary">
                <FloppyDisk size={15} /> {form.editing ? "Save project" : "Create project"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
