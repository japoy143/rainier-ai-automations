import { ArrowDown, ArrowUp, CloudArrowUp, FileCode, FloppyDisk, PencilSimple, Plus, SignOut, Trash, UploadSimple, Warning } from "@phosphor-icons/react";
import { useCallback, useEffect, useState, type DragEvent, type FormEvent } from "react";
import { PROJECTS, slugify } from "../../lib/data";
import { CATEGORY_LABEL } from "../workflow/catalog";
import { parseN8n, publishable } from "../workflow/parse";
import { checkToken, getToken, loadFromDb, loadFromDevApi, loadFromFile, saveToDb, saveToDevApi, signIn, signOut } from "../workflow/store";
import type { ShowWorkflow } from "../workflow/types";
import WorkflowViewer from "../workflow/WorkflowViewer";

type Status = { kind: "ok" | "error" | "info"; text: string } | null;
/** db: saves to Neon through /api · file: dev server writes public/workflows.json · readonly: preview only */
type Mode = "loading" | "db" | "file" | "readonly";

const field = "input";

function SignIn({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(password);
      onDone();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="box mx-auto mt-10 max-w-sm space-y-4 p-6">
      <div>
        <h1 className="text-lg font-semibold">Sign in to Workflow Studio</h1>
        <p className="mt-1 text-muted">Enter the admin password (ADMIN_PASSWORD on the server).</p>
      </div>
      <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">Password</span>
        <input className={field} type="password" autoComplete="current-password" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && <p className="text-danger">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export default function AdminPage() {
  const [saved, setSaved] = useState<ShowWorkflow[]>([]);
  const [mode, setMode] = useState<Mode>("loading");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [fileItems, setFileItems] = useState<ShowWorkflow[]>([]);
  const [draft, setDraft] = useState<ShowWorkflow | null>(null);
  const [editing, setEditing] = useState<string | null>(null); // slug of the saved workflow being edited
  const [paste, setPaste] = useState("");
  const [status, setStatus] = useState<Status>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    document.title = "Workflow Studio — admin";
    (async () => {
      try {
        const list = await loadFromDb();
        if (list) {
          setSaved(list);
          setFileItems(await loadFromFile());
          setSignedIn(await checkToken());
          return setMode("db");
        }
      } catch (e) {
        setStatus({ kind: "error", text: `Database error: ${(e as Error).message}` });
        setSignedIn(await checkToken());
        return setMode("db");
      }
      const list = await loadFromDevApi();
      if (list) setSaved(list);
      setMode(list ? "file" : "readonly");
    })();
  }, []);

  const canSave = mode === "file" || (mode === "db" && signedIn === true);
  const where = mode === "db" ? "the database" : "public/workflows.json";

  const persist = async (next: ShowWorkflow[], message: string) => {
    try {
      if (mode === "db") await saveToDb(next, getToken() ?? "");
      else await saveToDevApi(next);
    } catch (e) {
      const text = (e as Error).message;
      if (text.startsWith("Your session expired")) {
        signOut();
        setSignedIn(false);
      }
      setStatus({ kind: "error", text: `Save failed: ${text}` });
      return false;
    }
    setSaved(next);
    setStatus({ kind: "ok", text: message });
    return true;
  };

  const missingFromDb = mode === "db" ? fileItems.filter((f) => !saved.some((w) => w.slug === f.slug)) : [];

  const importText = useCallback((text: string) => {
    const res = parseN8n(text);
    if (!res.ok) return setStatus({ kind: "error", text: res.error });
    setDraft(res.workflow);
    setEditing(null);
    setPaste("");
    setStatus({
      kind: "info",
      text: `Imported ${res.workflow.nodes.length} nodes.${res.warnings.length ? ` ${res.warnings.join(" ")}` : ""} Review the text below, then save.`,
    });
  }, []);

  const onFile = (file?: File) => file?.text().then(importText);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    onFile(e.dataTransfer.files[0]);
  };

  const update = (patch: Partial<ShowWorkflow>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const setExplain = (id: string, explain: string) =>
    setDraft((d) => (d ? { ...d, nodes: d.nodes.map((n) => (n.id === id ? { ...n, explain } : n)) } : d));

  const save = async () => {
    if (!draft) return;
    const slug = slugify(draft.slug || draft.title) || "workflow";
    const clash = saved.find((w) => w.slug === slug && w.slug !== editing);
    if (clash) return setStatus({ kind: "error", text: `Another workflow already uses the slug “${slug}”. Change the title or slug.` });
    const item = publishable({ ...draft, slug });
    const next = editing ? saved.map((w) => (w.slug === editing ? item : w)) : [...saved, item];
    if (await persist(next, `Saved “${item.title}” to ${where}.`)) {
      setDraft(null);
      setEditing(null);
    }
  };

  const remove = (w: ShowWorkflow) => {
    if (!confirm(`Delete “${w.title}” from the site?`)) return;
    persist(saved.filter((x) => x.slug !== w.slug), `Deleted “${w.title}”.`);
    if (editing === w.slug) {
      setDraft(null);
      setEditing(null);
    }
  };

  const move = (i: number, by: number) => {
    const next = [...saved];
    const [item] = next.splice(i, 1);
    next.splice(i + by, 0, item);
    persist(next, "Order updated.");
  };

  const byId = new Map(draft?.nodes.map((n) => [n.id, n]));

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-header">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-[11px] font-bold text-primary-fg">RL</span>
            <div>
              <p className="text-sm font-semibold">Workflow Studio</p>
              <p className="text-xs text-muted">Import n8n workflows into the portfolio</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {mode === "db" && signedIn && (
              <span className="hidden items-center gap-2 text-xs text-muted sm:flex">
                Signed in · Neon
                <button type="button" onClick={() => { signOut(); setSignedIn(false); }} className="btn h-7 text-xs">
                  <SignOut size={13} /> Sign out
                </button>
              </span>
            )}
            <a href={import.meta.env.BASE_URL} className="text-sm text-fg hover:text-accent">
              ← View site
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 md:px-8">
        {mode === "loading" ? (
          <p className="text-muted">Loading…</p>
        ) : mode === "db" && signedIn === false ? (
          <SignIn onDone={() => setSignedIn(true)} />
        ) : (
        <>
        {mode === "readonly" && (
          <div className="mb-8 flex gap-3 rounded-md border border-border bg-subtle p-4 text-sm">
            <Warning size={18} className="mt-0.5 shrink-0" />
            <p>
              Saving isn't set up here. Add <code className="font-mono">DATABASE_URL</code> and <code className="font-mono">ADMIN_PASSWORD</code> to <code className="font-mono">.env.local</code> (see{" "}
              <code className="font-mono">.env.example</code>), or run <code className="font-mono">npm run dev</code> to save to <code className="font-mono">public/workflows.json</code>. You can still preview an import.
            </p>
          </div>
        )}
        {canSave && missingFromDb.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-subtle p-4 text-sm">
            <p>
              <code className="font-mono">public/workflows.json</code> has {missingFromDb.length} workflow{missingFromDb.length > 1 ? "s" : ""} that {missingFromDb.length > 1 ? "aren't" : "isn't"} in the database yet ({missingFromDb.map((w) => w.title).join(", ")}).
            </p>
            <button type="button" className="btn" onClick={() => persist([...saved, ...missingFromDb], `Copied ${missingFromDb.length} workflow(s) to the database.`)}>
              <CloudArrowUp size={15} /> Copy to database
            </button>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          {/* Saved workflows */}
          <aside>
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-muted">On the site ({saved.length})</h2>
              {draft && (
                <button type="button" onClick={() => { setDraft(null); setEditing(null); }} className="flex items-center gap-1 text-xs text-fg hover:text-accent">
                  <Plus size={13} /> New import
                </button>
              )}
            </div>
            <ul className="mt-3 space-y-2">
              {saved.length === 0 && <li className="rounded-md border border-dashed border-border p-4 text-sm text-muted">Nothing yet. Import a workflow to get started.</li>}
              {saved.map((w, i) => (
                <li key={w.slug} className={`rounded-md border bg-canvas p-3 ${editing === w.slug ? "border-accent" : "border-border"}`}>
                  <p className="font-medium leading-tight">{w.title}</p>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    {w.nodes.length} nodes{w.project ? ` · ${w.project}` : " · not linked to a project"}
                  </p>
                  <div className="mt-2 flex gap-1">
                    <button type="button" className="rounded p-1.5 text-fg hover:bg-neutral" onClick={() => { setDraft(w); setEditing(w.slug); setStatus(null); }} aria-label="Edit">
                      <PencilSimple size={14} />
                    </button>
                    <button type="button" className="rounded p-1.5 text-fg hover:bg-neutral disabled:opacity-30" disabled={i === 0 || !canSave} onClick={() => move(i, -1)} aria-label="Move up">
                      <ArrowUp size={14} />
                    </button>
                    <button type="button" className="rounded p-1.5 text-fg hover:bg-neutral disabled:opacity-30" disabled={i === saved.length - 1 || !canSave} onClick={() => move(i, 1)} aria-label="Move down">
                      <ArrowDown size={14} />
                    </button>
                    <button type="button" className="ml-auto rounded p-1.5 text-fg hover:bg-neutral hover:text-danger disabled:opacity-30" disabled={!canSave} onClick={() => remove(w)} aria-label="Delete">
                      <Trash size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs leading-relaxed text-muted">
              {mode === "db" ? (
                <>Saved to your Neon database. Changes show on the live site straight away.</>
              ) : (
                <>
                  Saved workflows live in <code className="font-mono">public/workflows.json</code>. Commit that file and redeploy to publish changes.
                </>
              )}
            </p>
          </aside>

          <section className="min-w-0">
            {status && (
              <p className={`mb-5 rounded-lg px-4 py-3 text-sm ${status.kind === "error" ? "bg-subtle text-danger border border-danger/40" : status.kind === "ok" ? "bg-subtle text-success border border-success/40" : "bg-subtle text-fg border border-border"}`} role="status">
                {status.text}
              </p>
            )}

            {!draft ? (
              <div className="grid gap-5">
                <label
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed px-6 py-14 text-center transition ${dragging ? "border-accent bg-accent-subtle" : "border-border bg-subtle hover:border-muted"}`}
                >
                  <UploadSimple size={36} className="text-muted" />
                  <span className="mt-3 text-xl font-semibold">Drop an n8n workflow here</span>
                  <span className="mt-2 max-w-md text-sm text-muted">In n8n, open the workflow → ⋯ menu → Download. The .json file goes here. Credentials, webhook IDs and pinned data are stripped on import.</span>
                  <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
                </label>
                <div className="rounded-md border border-border bg-canvas p-4">
                  <label className="text-xs font-semibold text-muted" htmlFor="paste">
                    Or paste JSON (select all nodes in n8n and copy)
                  </label>
                  <textarea id="paste" value={paste} onChange={(e) => setPaste(e.target.value)} rows={6} className={`${field} mt-2 font-mono text-xs`} placeholder='{"name": "…", "nodes": [ … ], "connections": { … }}' />
                  <button type="button" disabled={!paste.trim()} onClick={() => importText(paste)} className="btn-primary mt-3">
                    <FileCode size={15} /> Import
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-8">
                <div className="grid gap-4 rounded-md border border-border bg-canvas p-5 md:grid-cols-2">
                  <label className="grid gap-1.5 text-sm">
                    <span className="text-xs font-semibold text-muted">Title</span>
                    <input className={field} value={draft.title} onChange={(e) => update({ title: e.target.value, slug: editing ? draft.slug : slugify(e.target.value) })} />
                  </label>
                  <label className="grid gap-1.5 text-sm">
                    <span className="text-xs font-semibold text-muted">Show on project card</span>
                    <select className={field} value={draft.project ?? ""} onChange={(e) => update({ project: e.target.value || undefined })}>
                      <option value="">— Only in the workflows section —</option>
                      {PROJECTS.map((p) => (
                        <option key={p.title} value={p.title}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1.5 text-sm md:col-span-2">
                    <span className="text-xs font-semibold text-muted">Summary (shown above the steps)</span>
                    <textarea className={field} rows={2} value={draft.summary} onChange={(e) => update({ summary: e.target.value })} placeholder="What this workflow does for the business, in one or two sentences." />
                  </label>
                  {draft.notes.length > 0 && (
                    <label className="flex items-start gap-3 text-sm md:col-span-2">
                      <input type="checkbox" className="mt-1 accent-[var(--primary)]" checked={!!draft.showNotes} onChange={(e) => update({ showNotes: e.target.checked })} />
                      <span>
                        <span className="font-medium">Show sticky notes on the diagram</span>
                        <span className="block text-muted">The workflow has {draft.notes.length} sticky note{draft.notes.length > 1 ? "s" : ""}. Leave off if they're only testing notes for you.</span>
                      </span>
                    </label>
                  )}
                  <label className="flex items-start gap-3 text-sm md:col-span-2">
                    <input type="checkbox" className="mt-1 accent-[var(--primary)]" checked={draft.showConfig} onChange={(e) => update({ showConfig: e.target.checked })} />
                    <span>
                      <span className="font-medium">Show node configuration to visitors</span>
                      <span className="block text-muted">
                        Off by default. When on, each step gets a “Configuration” panel with its parameters (secrets are masked, but check the preview).
                        {editing && !draft.nodes.some((n) => n.params) && " This saved copy has no parameters; re-import the file to include them."}
                      </span>
                    </span>
                  </label>
                </div>

                <div>
                  <h3 className="text-xs font-semibold mb-3 text-muted">Live preview</h3>
                  <WorkflowViewer key={`${draft.importedAt}${draft.showConfig}${draft.showNotes}`} workflow={draft} compact />
                </div>

                <div className="rounded-md border border-border bg-canvas p-5">
                  <h3 className="text-xs font-semibold text-muted">Step explanations</h3>
                  <p className="mt-1 text-sm text-muted">Written automatically from each node. Rewrite any of them in your own words. Notes you added to nodes in n8n are used first.</p>
                  <ol className="mt-5 space-y-4">
                    {draft.order.map((id, i) => {
                      const n = byId.get(id);
                      if (!n) return null;
                      return (
                        <li key={id} className="grid gap-2 md:grid-cols-[220px_1fr]">
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-neutral font-mono text-[10px] font-semibold text-fg" >
                              {i + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{n.name}</p>
                              <p className="font-mono text-[10px] text-muted uppercase">
                                {CATEGORY_LABEL[n.category]} · {n.label}
                              </p>
                            </div>
                          </div>
                          <textarea className={field} rows={2} value={n.explain} onChange={(e) => setExplain(id, e.target.value)} />
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="sticky bottom-4 z-10 flex items-center justify-end gap-3 rounded-md border border-border bg-canvas/90 p-3 shadow-lg backdrop-blur">
                  <button type="button" onClick={() => { setDraft(null); setEditing(null); setStatus(null); }} className="btn">
                    Cancel
                  </button>
                  <button type="button" onClick={save} disabled={!canSave || !draft.title.trim()} className="btn-primary">
                    <FloppyDisk size={15} /> {editing ? "Save changes" : "Add to site"}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
        </>
        )}
      </main>
    </div>
  );
}
