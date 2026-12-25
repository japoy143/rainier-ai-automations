import {
  ArrowDown,
  ArrowUp,
  CloudArrowUp,
  FileCode,
  FloppyDisk,
  PencilSimple,
  Plus,
  SignOut,
  Trash,
  UploadSimple,
  Warning,
} from "@phosphor-icons/react";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import {
  mergeProjects,
  slugify,
  staticProjects,
  type SavedProject,
} from "../../lib/data";
import { CATEGORY_LABEL } from "../workflow/catalog";
import {
  parseN8nBatch,
  publishable,
  toRawUrl,
  uniqueSlug,
} from "../workflow/parse";
import { workflowProject } from "../workflow/projectLink";
import {
  checkToken,
  getToken,
  loadFromDb,
  loadFromDevApi,
  loadFromFile,
  loadProjectsFromDb,
  loadProjectsFromDevApi,
  loadProjectsFromFile,
  saveProjectsToDb,
  saveProjectsToDevApi,
  saveToDb,
  saveToDevApi,
  signIn,
  signOut,
} from "../workflow/store";
import type { FlowStep, ShowWorkflow } from "../workflow/types";
import WorkflowFlow from "../workflow/WorkflowFlow";
import WorkflowViewer from "../workflow/WorkflowViewer";
import ProjectsPanel from "./ProjectsPanel";

type Status = { kind: "ok" | "error" | "info"; text: string } | null;
/** db: saves to Neon through /api · file: dev server writes public/*.json · readonly: preview only */
type Mode = "loading" | "db" | "file" | "readonly";
type View = "workflows" | "projects";
type DraftItem = {
  key: string;
  workflow: ShowWorkflow;
  file?: string;
  warnings: string[];
};
type Failure = { file: string; error: string };

const field = "input";

function withProject(w: ShowWorkflow, projectSlug?: string): ShowWorkflow {
  const copy = { ...w };
  delete copy.project;
  if (projectSlug) copy.projectSlug = projectSlug;
  else delete copy.projectSlug;
  return copy;
}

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
    <form
      onSubmit={submit}
      className="box mx-auto mt-10 max-w-sm space-y-4 p-6"
    >
      <div>
        <h1 className="text-lg font-semibold">Sign in to Workflow Studio</h1>
        <p className="mt-1 text-muted">
          Enter the admin password (ADMIN_PASSWORD on the server).
        </p>
      </div>
      <input
        type="text"
        name="username"
        autoComplete="username"
        value="admin"
        readOnly
        hidden
      />
      <label className="grid gap-1.5">
        <span className="text-xs font-semibold text-muted">Password</span>
        <input
          className={field}
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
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
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [mode, setMode] = useState<Mode>("loading");
  const [view, setView] = useState<View>("workflows");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [fileItems, setFileItems] = useState<ShowWorkflow[]>([]);
  const [projectFileItems, setProjectFileItems] = useState<SavedProject[]>([]);
  const [items, setItems] = useState<DraftItem[]>([]);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState<string | null>(null); // slug of the saved workflow being edited
  const [projectPick, setProjectPick] = useState("");
  const [failures, setFailures] = useState<Failure[]>([]);
  const [paste, setPaste] = useState("");
  const [fetching, setFetching] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    document.title = "Workflow Studio · admin";
    (async () => {
      try {
        const list = await loadFromDb();
        if (list) {
          setSaved(list);
          setFileItems(await loadFromFile());
          try {
            setSavedProjects((await loadProjectsFromDb()) ?? []);
            setProjectFileItems(await loadProjectsFromFile());
          } catch (e) {
            setStatus({
              kind: "error",
              text: `Projects database error: ${(e as Error).message}`,
            });
          }
          setSignedIn(await checkToken());
          return setMode("db");
        }
      } catch (e) {
        setStatus({
          kind: "error",
          text: `Database error: ${(e as Error).message}`,
        });
        setSignedIn(await checkToken());
        return setMode("db");
      }
      const list = await loadFromDevApi();
      if (list) setSaved(list);
      const pList = await loadProjectsFromDevApi();
      if (pList) setSavedProjects(pList);
      else setSavedProjects(await loadProjectsFromFile());
      setMode(list ? "file" : "readonly");
    })();
  }, []);

  const canSave = mode === "file" || (mode === "db" && signedIn === true);
  const where = mode === "db" ? "the database" : "public/workflows.json";
  const builtIn = useMemo(() => staticProjects(), []);
  const allProjects = useMemo(
    () => mergeProjects(savedProjects),
    [savedProjects],
  );

  const reportSaveError = (e: unknown) => {
    const text = (e as Error).message;
    if (text.startsWith("Your session expired")) {
      signOut();
      setSignedIn(false);
    }
    setStatus({ kind: "error", text: `Save failed: ${text}` });
  };

  const persist = async (next: ShowWorkflow[], message: string) => {
    try {
      if (mode === "db") await saveToDb(next, getToken() ?? "");
      else await saveToDevApi(next);
    } catch (e) {
      reportSaveError(e);
      return false;
    }
    setSaved(next);
    setStatus({ kind: "ok", text: message });
    return true;
  };

  const persistProjects = async (next: SavedProject[], message: string) => {
    try {
      if (mode === "db") await saveProjectsToDb(next, getToken() ?? "");
      else await saveProjectsToDevApi(next);
    } catch (e) {
      reportSaveError(e);
      return false;
    }
    setSavedProjects(next);
    setStatus({ kind: "ok", text: message });
    return true;
  };

  const missingFromDb =
    mode === "db"
      ? fileItems.filter((f) => !saved.some((w) => w.slug === f.slug))
      : [];
  const missingProjectsFromDb =
    mode === "db"
      ? projectFileItems.filter(
          (p) => !savedProjects.some((x) => x.slug === p.slug),
        )
      : [];

  const resetEditor = () => {
    setItems([]);
    setActive(0);
    setEditing(null);
    setFailures([]);
  };
  const closeEditor = () => {
    resetEditor();
    setStatus(null);
  };

  const importInputs = useCallback(
    (inputs: { name: string; text: string }[]) => {
      const results = parseN8nBatch(inputs);
      const bad: Failure[] = [];
      const next: DraftItem[] = [];
      const taken = new Set(saved.map((w) => w.slug));
      results.forEach((r, i) => {
        if (!r.result.ok) {
          bad.push({ file: r.file, error: r.result.error });
          return;
        }
        const w = r.result.workflow;
        const slug = uniqueSlug(w.slug, taken);
        taken.add(slug);
        next.push({
          key: `${Date.now()}-${i}`,
          workflow: withProject({ ...w, slug }, projectPick || undefined),
          file: r.file,
          warnings: r.result.warnings,
        });
      });
      setFailures(bad);
      if (!next.length) {
        setStatus({
          kind: "error",
          text: bad.length
            ? bad.map((b) => `${b.file}: ${b.error}`).join(" · ")
            : "Nothing to import.",
        });
        return;
      }
      setItems(next);
      setActive(0);
      setEditing(null);
      setPaste("");
      const picked = allProjects.find((p) => p.slug === projectPick)?.title;
      setStatus({
        kind: "info",
        text: `Imported ${next.length} workflow${next.length > 1 ? "s" : ""}${picked ? ` for “${picked}”` : ""}. Review, then save.${
          bad.length
            ? ` ${bad.length} file${bad.length > 1 ? "s" : ""} couldn't be imported.`
            : ""
        }`,
      });
    },
    [saved, projectPick, allProjects],
  );

  const importSource = async (raw: string) => {
    const text = raw.trim();
    if (!/^https?:\/\/\S+$/i.test(text))
      return importInputs([{ name: "Pasted JSON", text }]);
    setFetching(true);
    setStatus({ kind: "info", text: "Fetching workflow from link…" });
    try {
      const url = toRawUrl(text);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = await res.text();
      let name = "Linked workflow";
      try {
        name = decodeURIComponent(
          new URL(url).pathname.split("/").filter(Boolean).pop() || name,
        );
      } catch {
        // keep the default name
      }
      importInputs([{ name, text: body }]);
    } catch (e) {
      setStatus({
        kind: "error",
        text: `Couldn't fetch that link: ${(e as Error).message}. Use the file's Raw URL or download the .json and upload it instead.`,
      });
    } finally {
      setFetching(false);
    }
  };

  const onFiles = (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    Promise.all(
      list.map(async (f) => ({ name: f.name, text: await f.text() })),
    ).then(importInputs);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    onFiles(e.dataTransfer.files);
  };

  const draft = items[active]?.workflow ?? null;
  const update = (patch: Partial<ShowWorkflow>) =>
    setItems((list) =>
      list.map((it, i) =>
        i === active ? { ...it, workflow: { ...it.workflow, ...patch } } : it,
      ),
    );
  const setFlow = (flow: FlowStep[]) =>
    update({ flow: flow.length ? flow : undefined });
  const patchFlow = (i: number, patch: Partial<FlowStep>) =>
    setFlow(
      (draft?.flow ?? []).map((s, k) => (k === i ? { ...s, ...patch } : s)),
    );
  const moveFlow = (i: number, by: -1 | 1) => {
    const list = [...(draft?.flow ?? [])];
    const [item] = list.splice(i, 1);
    list.splice(i + by, 0, item);
    setFlow(list);
  };
  const setExplain = (id: string, explain: string) =>
    setItems((list) =>
      list.map((it, i) =>
        i === active
          ? {
              ...it,
              workflow: {
                ...it.workflow,
                nodes: it.workflow.nodes.map((n) =>
                  n.id === id ? { ...n, explain } : n,
                ),
              },
            }
          : it,
      ),
    );
  const setProject = (projectSlug: string) =>
    setItems((list) =>
      list.map((it) => ({
        ...it,
        workflow: withProject(it.workflow, projectSlug || undefined),
      })),
    );

  const editSaved = (w: ShowWorkflow) => {
    setItems([{ key: w.slug, workflow: w, warnings: [] }]);
    setActive(0);
    setEditing(w.slug);
    setFailures([]);
    setStatus(null);
  };

  const save = async () => {
    if (!items.length) return;
    const slugs: string[] = [];
    const prepared: ShowWorkflow[] = [];
    for (const it of items) {
      if (!it.workflow.title.trim())
        return setStatus({
          kind: "error",
          text: "Every workflow needs a title.",
        });
      const slug = slugify(it.workflow.slug || it.workflow.title) || "workflow";
      if (slugs.includes(slug)) {
        return setStatus({
          kind: "error",
          text: `Two workflows in this import use the slug “${slug}”. Change one of their titles.`,
        });
      }
      if (saved.some((w) => w.slug === slug && w.slug !== editing)) {
        return setStatus({
          kind: "error",
          text: `Another workflow already uses the slug “${slug}”. Change the title of “${it.workflow.title}”.`,
        });
      }
      slugs.push(slug);
      prepared.push(publishable({ ...it.workflow, slug }));
    }
    const next = editing
      ? saved.map((w) => (w.slug === editing ? prepared[0] : w))
      : [...saved, ...prepared];
    const label =
      items.length > 1 ? `${items.length} workflows` : `“${prepared[0].title}”`;
    const project =
      items.length > 1
        ? workflowProject(prepared[0], allProjects)?.title
        : undefined;
    if (
      await persist(
        next,
        `Saved ${label}${project ? ` to “${project}”` : ""} to ${where}.`,
      )
    )
      resetEditor();
  };

  const remove = (w: ShowWorkflow) => {
    if (!confirm(`Delete “${w.title}” from the site?`)) return;
    persist(
      saved.filter((x) => x.slug !== w.slug),
      `Deleted “${w.title}”.`,
    );
    if (editing === w.slug) resetEditor();
  };

  const move = (i: number, by: number) => {
    const next = [...saved];
    const [item] = next.splice(i, 1);
    next.splice(i + by, 0, item);
    persist(next, "Order updated.");
  };

  const groups: {
    key: string;
    title: string;
    entries: { w: ShowWorkflow; i: number }[];
  }[] = [];
  saved.forEach((w, i) => {
    const p = workflowProject(w, allProjects);
    const legacy = !p && !w.projectSlug && w.project ? w.project : undefined;
    const key = p?.slug ?? (legacy ? `legacy:${legacy}` : "__none");
    const title = p?.title ?? legacy ?? "No project";
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, title, entries: [] };
      groups.push(g);
    }
    g.entries.push({ w, i });
  });

  const byId = new Map(draft?.nodes.map((n) => [n.id, n]));
  const draftProjectSlug = draft
    ? (workflowProject(draft, allProjects)?.slug ?? "")
    : "";
  const batchProjectTitle = items[0]
    ? workflowProject(items[0].workflow, allProjects)?.title
    : undefined;
  const saveLabel = editing
    ? "Save changes"
    : items.length > 1
      ? `Add ${items.length} workflows${batchProjectTitle ? ` to ${batchProjectTitle}` : ""}`
      : "Add to site";

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-header">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-[11px] font-bold text-primary-fg">
              RL
            </span>
            <div>
              <p className="text-sm font-semibold">Workflow Studio</p>
              <p className="text-xs text-muted">
                Import n8n workflows into the portfolio
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {mode === "db" && signedIn && (
              <span className="hidden items-center gap-2 text-xs text-muted sm:flex">
                Signed in · Neon
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    setSignedIn(false);
                  }}
                  className="btn h-7 text-xs"
                >
                  <SignOut size={13} /> Sign out
                </button>
              </span>
            )}
            <a
              href={import.meta.env.BASE_URL}
              className="text-sm text-fg hover:text-accent"
            >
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
                  Saving isn't set up here. Add{" "}
                  <code className="font-mono">DATABASE_URL</code> and{" "}
                  <code className="font-mono">ADMIN_PASSWORD</code> to{" "}
                  <code className="font-mono">.env.local</code> (see{" "}
                  <code className="font-mono">.env.example</code>), or run{" "}
                  <code className="font-mono">npm run dev</code> to save to{" "}
                  <code className="font-mono">public/workflows.json</code> and{" "}
                  <code className="font-mono">public/projects.json</code>. You
                  can still preview an import.
                </p>
              </div>
            )}

            <div
              className="mb-8 flex gap-1 border-b border-border-muted"
              role="tablist"
              aria-label="Admin sections"
            >
              {(["workflows", "projects"] as const).map((v) => {
                const on = view === v;
                return (
                  <button
                    key={v}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setView(v);
                      setStatus(null);
                    }}
                    className={`relative px-3 pt-1 pb-2.5 text-sm capitalize ${on ? "font-semibold" : "text-fg hover:text-accent"}`}
                  >
                    {v}{" "}
                    <span className="counter">
                      {v === "workflows" ? saved.length : allProjects.length}
                    </span>
                    {on && (
                      <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />
                    )}
                  </button>
                );
              })}
            </div>

            {status && (
              <p
                className={`mb-5 rounded-lg px-4 py-3 text-sm ${status.kind === "error" ? "bg-subtle text-danger border border-danger/40" : status.kind === "ok" ? "bg-subtle text-success border border-success/40" : "bg-subtle text-fg border border-border"}`}
                role="status"
              >
                {status.text}
              </p>
            )}

            {view === "workflows" ? (
              <>
                {canSave && missingFromDb.length > 0 && (
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-subtle p-4 text-sm">
                    <p>
                      <code className="font-mono">public/workflows.json</code>{" "}
                      has {missingFromDb.length} workflow
                      {missingFromDb.length > 1 ? "s" : ""} that{" "}
                      {missingFromDb.length > 1 ? "aren't" : "isn't"} in the
                      database yet (
                      {missingFromDb.map((w) => w.title).join(", ")}).
                    </p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() =>
                        persist(
                          [...saved, ...missingFromDb],
                          `Copied ${missingFromDb.length} workflow(s) to the database.`,
                        )
                      }
                    >
                      <CloudArrowUp size={15} /> Copy to database
                    </button>
                  </div>
                )}
                {failures.length > 0 && (
                  <div className="mb-5 rounded-lg border border-danger/40 bg-subtle px-4 py-3 text-sm">
                    <p className="font-semibold text-danger">
                      {failures.length} file{failures.length > 1 ? "s" : ""}{" "}
                      couldn't be imported
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {failures.map((f, i) => (
                        <li key={`${f.file}-${i}`}>
                          <code className="font-mono text-xs">{f.file}</code>:{" "}
                          {f.error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
                  {/* Saved workflows */}
                  <aside>
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-semibold text-muted">
                        Workflows on the site ({saved.length})
                      </h2>
                      {items.length > 0 && (
                        <button
                          type="button"
                          onClick={closeEditor}
                          className="flex items-center gap-1 text-xs text-fg hover:text-accent"
                        >
                          <Plus size={13} /> New import
                        </button>
                      )}
                    </div>
                    {saved.length === 0 && (
                      <p className="mt-3 rounded-md border border-dashed border-border p-4 text-sm text-muted">
                        Nothing yet. Import a workflow to get started.
                      </p>
                    )}
                    {groups.map((g) => (
                      <div key={g.key} className="mt-4">
                        <p className="flex items-center gap-2 px-1 text-[10px] font-semibold tracking-wide text-muted uppercase">
                          <span className="truncate">{g.title}</span>
                          <span className="counter">{g.entries.length}</span>
                        </p>
                        <ul className="mt-2 space-y-2">
                          {g.entries.map(({ w, i }) => (
                            <li
                              key={w.slug}
                              className={`rounded-md border bg-canvas p-3 ${editing === w.slug ? "border-accent" : "border-border"}`}
                            >
                              <p className="font-medium leading-tight">
                                {w.title}
                              </p>
                              <p className="mt-1 font-mono text-[10px] text-muted">
                                {w.nodes.length} nodes
                              </p>
                              <div className="mt-2 flex gap-1">
                                <button
                                  type="button"
                                  className="rounded p-1.5 text-fg hover:bg-neutral"
                                  onClick={() => editSaved(w)}
                                  aria-label="Edit"
                                >
                                  <PencilSimple size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="rounded p-1.5 text-fg hover:bg-neutral disabled:opacity-30"
                                  disabled={i === 0 || !canSave}
                                  onClick={() => move(i, -1)}
                                  aria-label="Move up"
                                >
                                  <ArrowUp size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="rounded p-1.5 text-fg hover:bg-neutral disabled:opacity-30"
                                  disabled={i === saved.length - 1 || !canSave}
                                  onClick={() => move(i, 1)}
                                  aria-label="Move down"
                                >
                                  <ArrowDown size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="ml-auto rounded p-1.5 text-fg hover:bg-neutral hover:text-danger disabled:opacity-30"
                                  disabled={!canSave}
                                  onClick={() => remove(w)}
                                  aria-label="Delete"
                                >
                                  <Trash size={14} />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <p className="mt-6 text-xs leading-relaxed text-muted">
                      {mode === "db" ? (
                        <>
                          Saved to your Neon database. Changes show on the live
                          site straight away.
                        </>
                      ) : (
                        <>
                          Saved workflows live in{" "}
                          <code className="font-mono">
                            public/workflows.json
                          </code>
                          . Commit that file and redeploy to publish changes.
                        </>
                      )}
                    </p>
                  </aside>

                  <section className="min-w-0">
                    {!draft ? (
                      <div className="grid gap-5">
                        <label className="grid gap-1.5 rounded-md border border-border bg-canvas p-4 text-sm">
                          <span className="text-xs font-semibold text-muted">
                            Project
                          </span>
                          <select
                            className={field}
                            value={projectPick}
                            onChange={(e) => setProjectPick(e.target.value)}
                          >
                            <option value="">No project</option>
                            {allProjects.map((p) => (
                              <option key={p.slug} value={p.slug}>
                                {p.title}
                              </option>
                            ))}
                          </select>
                          <span className="text-xs text-muted">
                            Every workflow you upload here is linked to this
                            project as one group. Create projects in the
                            Projects tab. You can change it before saving.
                          </span>
                        </label>
                        <label
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragging(true);
                          }}
                          onDragLeave={() => setDragging(false)}
                          onDrop={onDrop}
                          className={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed px-6 py-14 text-center transition ${dragging ? "border-accent bg-accent-subtle" : "border-border bg-subtle hover:border-muted"}`}
                        >
                          <UploadSimple size={36} className="text-muted" />
                          <span className="mt-3 text-xl font-semibold">
                            Drop n8n workflow files here
                          </span>
                          <span className="mt-2 max-w-md text-sm text-muted">
                            Drop one or many .json exports, or click to choose
                            files. In n8n: open the workflow → ⋯ menu →
                            Download. Credentials, webhook IDs and pinned data
                            are stripped on import.
                          </span>
                          <input
                            type="file"
                            accept=".json,application/json"
                            multiple
                            className="sr-only"
                            onChange={(e) => {
                              onFiles(e.target.files);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <div className="rounded-md border border-border bg-canvas p-4">
                          <label
                            className="text-xs font-semibold text-muted"
                            htmlFor="paste"
                          >
                            Or paste JSON or a GitHub / Raw link to a workflow
                            .json file
                          </label>
                          <textarea
                            id="paste"
                            value={paste}
                            onChange={(e) => setPaste(e.target.value)}
                            rows={6}
                            className={`${field} mt-2 font-mono text-xs`}
                            placeholder='{"name": "…", "nodes": [ … ], "connections": { … }}&#10;or https://github.com/user/repo/blob/main/workflow.json'
                          />
                          <button
                            type="button"
                            disabled={!paste.trim() || fetching}
                            onClick={() => importSource(paste)}
                            className="btn-primary mt-3"
                          >
                            <FileCode size={15} />{" "}
                            {fetching ? "Fetching…" : "Import"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-8">
                        {items.length > 1 && (
                          <div className="rounded-md border border-border bg-canvas p-4">
                            <h3 className="text-xs font-semibold text-muted">
                              Workflows in this import ({items.length})
                            </h3>
                            <div
                              className="mt-3 flex flex-wrap gap-1.5"
                              role="tablist"
                              aria-label="Workflows in this import"
                            >
                              {items.map((it, i) => (
                                <button
                                  key={it.key}
                                  type="button"
                                  role="tab"
                                  aria-selected={i === active}
                                  onClick={() => setActive(i)}
                                  className={`rounded-full border px-3 py-1 text-xs transition-colors ${i === active ? "border-accent bg-accent-subtle font-semibold text-accent" : "border-border text-fg hover:bg-neutral"}`}
                                >
                                  {it.workflow.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {items[active]?.file && (
                          <p className="-mt-4 font-mono text-[11px] text-muted">
                            From {items[active].file}
                            {items[active].warnings.length > 0
                              ? ` · ${items[active].warnings.join(" ")}`
                              : ""}
                          </p>
                        )}

                        <div className="grid gap-4 rounded-md border border-border bg-canvas p-5 md:grid-cols-2">
                          <label className="grid gap-1.5 text-sm">
                            <span className="text-xs font-semibold text-muted">
                              Title
                            </span>
                            <input
                              className={field}
                              value={draft.title}
                              onChange={(e) =>
                                update({
                                  title: e.target.value,
                                  slug: editing
                                    ? draft.slug
                                    : slugify(e.target.value),
                                })
                              }
                            />
                          </label>
                          <label className="grid gap-1.5 text-sm">
                            <span className="text-xs font-semibold text-muted">
                              Project
                              {items.length > 1
                                ? ` (all ${items.length} workflows)`
                                : ""}
                            </span>
                            <select
                              className={field}
                              value={draftProjectSlug}
                              onChange={(e) => setProject(e.target.value)}
                            >
                              <option value="">
                                Only in the workflows section
                              </option>
                              {allProjects.map((p) => (
                                <option key={p.slug} value={p.slug}>
                                  {p.title}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="grid gap-1.5 text-sm md:col-span-2">
                            <span className="text-xs font-semibold text-muted">
                              Summary (shown at the top of “At a glance”)
                            </span>
                            <textarea
                              className={field}
                              rows={2}
                              value={draft.summary}
                              onChange={(e) =>
                                update({ summary: e.target.value })
                              }
                              placeholder="What this workflow does for the business, in one or two sentences."
                            />
                          </label>
                          <div className="grid gap-2 md:col-span-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-muted">
                                At a glance · plain-language process
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setFlow([
                                    ...(draft.flow ?? []),
                                    { title: "", detail: "" },
                                  ])
                                }
                                className="btn h-7 gap-1 px-2 text-xs"
                              >
                                <Plus size={13} /> Add stage
                              </button>
                            </div>
                            <p className="text-xs text-muted">
                              The whole process in 3–5 simple stages for
                              visitors who don't know n8n: what starts it, what
                              happens, and the result. The first stage reads
                              “When”, the last “Result”. Leave empty to show an
                              automatic version built from the node names.
                            </p>
                            {(draft.flow?.length ?? 0) === 0 ? (
                              <p className="rounded-md border border-dashed border-border px-3 py-2 text-xs text-muted">
                                No stages yet. Using the automatic version.
                              </p>
                            ) : (
                              <ol className="grid gap-2">
                                {draft.flow!.map((step, i) => (
                                  <li
                                    key={i}
                                    className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_auto]"
                                  >
                                    <div className="grid gap-2 md:grid-cols-[minmax(0,280px)_1fr]">
                                      <input
                                        className={field}
                                        value={step.title}
                                        onChange={(e) =>
                                          patchFlow(i, {
                                            title: e.target.value,
                                          })
                                        }
                                        placeholder={
                                          i === 0
                                            ? "e.g. A new email arrives"
                                            : "Short plain title"
                                        }
                                        aria-label={`Stage ${i + 1} title`}
                                      />
                                      <textarea
                                        className={field}
                                        rows={2}
                                        value={step.detail}
                                        onChange={(e) =>
                                          patchFlow(i, {
                                            detail: e.target.value,
                                          })
                                        }
                                        placeholder="What happens here, in one or two simple sentences."
                                        aria-label={`Stage ${i + 1} detail`}
                                      />
                                    </div>
                                    <div className="flex items-start gap-1">
                                      <button
                                        type="button"
                                        className="btn-icon size-7"
                                        onClick={() => moveFlow(i, -1)}
                                        disabled={i === 0}
                                        aria-label="Move stage up"
                                      >
                                        <ArrowUp size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        className="btn-icon size-7"
                                        onClick={() => moveFlow(i, 1)}
                                        disabled={i === draft.flow!.length - 1}
                                        aria-label="Move stage down"
                                      >
                                        <ArrowDown size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        className="btn-icon size-7 hover:text-danger"
                                        onClick={() =>
                                          setFlow(
                                            draft.flow!.filter(
                                              (_, k) => k !== i,
                                            ),
                                          )
                                        }
                                        aria-label="Remove stage"
                                      >
                                        <Trash size={13} />
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ol>
                            )}
                          </div>
                          {draft.notes.length > 0 && (
                            <label className="flex items-start gap-3 text-sm md:col-span-2">
                              <input
                                type="checkbox"
                                className="mt-1 accent-[var(--primary)]"
                                checked={!!draft.showNotes}
                                onChange={(e) =>
                                  update({ showNotes: e.target.checked })
                                }
                              />
                              <span>
                                <span className="font-medium">
                                  Show sticky notes on the diagram
                                </span>
                                <span className="block text-muted">
                                  The workflow has {draft.notes.length} sticky
                                  note{draft.notes.length > 1 ? "s" : ""}. Leave
                                  off if they're only testing notes for you.
                                </span>
                              </span>
                            </label>
                          )}
                          <label className="flex items-start gap-3 text-sm md:col-span-2">
                            <input
                              type="checkbox"
                              className="mt-1 accent-[var(--primary)]"
                              checked={draft.showConfig}
                              onChange={(e) =>
                                update({ showConfig: e.target.checked })
                              }
                            />
                            <span>
                              <span className="font-medium">
                                Show node configuration to visitors
                              </span>
                              <span className="block text-muted">
                                Off by default. When on, each step gets a
                                “Configuration” panel with its parameters
                                (secrets are masked, but check the preview).
                                {editing &&
                                  !draft.nodes.some((n) => n.params) &&
                                  " This saved copy has no parameters; re-import the file to include them."}
                              </span>
                            </span>
                          </label>
                        </div>

                        <div>
                          <h3 className="text-xs font-semibold mb-3 text-muted">
                            Live preview
                          </h3>
                          <div className="space-y-3">
                            <WorkflowFlow workflow={draft} />
                            <WorkflowViewer
                              key={`${items[active]?.key}${draft.showConfig}${draft.showNotes}`}
                              workflow={draft}
                              compact
                              showSummary={false}
                            />
                          </div>
                        </div>

                        <div className="rounded-md border border-border bg-canvas p-5">
                          <h3 className="text-xs font-semibold text-muted">
                            Step explanations
                          </h3>
                          <p className="mt-1 text-sm text-muted">
                            Written automatically from each node. Rewrite any of
                            them in your own words. Notes you added to nodes in
                            n8n are used first.
                          </p>
                          <ol className="mt-5 space-y-4">
                            {draft.order.map((id, i) => {
                              const n = byId.get(id);
                              if (!n) return null;
                              return (
                                <li
                                  key={id}
                                  className="grid gap-2 md:grid-cols-[220px_1fr]"
                                >
                                  <div className="flex items-start gap-2.5">
                                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-neutral font-mono text-[10px] font-semibold text-fg">
                                      {i + 1}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-medium">
                                        {n.name}
                                      </p>
                                      <p className="font-mono text-[10px] text-muted uppercase">
                                        {CATEGORY_LABEL[n.category]} · {n.label}
                                      </p>
                                    </div>
                                  </div>
                                  <textarea
                                    className={field}
                                    rows={2}
                                    value={n.explain}
                                    onChange={(e) =>
                                      setExplain(id, e.target.value)
                                    }
                                  />
                                </li>
                              );
                            })}
                          </ol>
                        </div>

                        <div className="sticky bottom-4 z-10 flex items-center justify-end gap-3 rounded-md border border-border bg-canvas/90 p-3 shadow-lg backdrop-blur">
                          <button
                            type="button"
                            onClick={closeEditor}
                            className="btn"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={save}
                            disabled={
                              !canSave ||
                              items.some((it) => !it.workflow.title.trim())
                            }
                            className="btn-primary"
                          >
                            <FloppyDisk size={15} /> {saveLabel}
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              </>
            ) : (
              <>
                {canSave && missingProjectsFromDb.length > 0 && (
                  <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-subtle p-4 text-sm">
                    <p>
                      <code className="font-mono">public/projects.json</code>{" "}
                      has {missingProjectsFromDb.length} project
                      {missingProjectsFromDb.length > 1 ? "s" : ""} that{" "}
                      {missingProjectsFromDb.length > 1 ? "aren't" : "isn't"} in
                      the database yet (
                      {missingProjectsFromDb.map((p) => p.title).join(", ")}).
                    </p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() =>
                        persistProjects(
                          [...savedProjects, ...missingProjectsFromDb],
                          `Copied ${missingProjectsFromDb.length} project(s) to the database.`,
                        )
                      }
                    >
                      <CloudArrowUp size={15} /> Copy projects to database
                    </button>
                  </div>
                )}
                <ProjectsPanel
                  stored={savedProjects}
                  builtIn={builtIn}
                  all={allProjects}
                  workflows={saved}
                  canSave={canSave}
                  onSave={persistProjects}
                />
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
