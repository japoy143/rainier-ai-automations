import type { SavedProject } from "../../lib/data";
import type { ShowWorkflow } from "./types";

const FILE_URL = `${import.meta.env.BASE_URL}workflows.json`;
const DB_API = "/api/workflows";
const PROJECTS_FILE_URL = `${import.meta.env.BASE_URL}projects.json`;
const PROJECTS_DB_API = "/api/projects";
const LOGIN_API = "/api/login";
const DEV_API = "/__admin/workflows";
const PROJECTS_DEV_API = "/__admin/projects";
const TOKEN_KEY = "workflow-admin-token";

const isJson = (r: Response) => r.headers.get("content-type")?.includes("json");
const errorOf = async (r: Response) => ((await r.json().catch(() => ({}))) as { error?: string }).error ?? `HTTP ${r.status}`;

/** Published workflows from public/workflows.json (bundled with the site). */
export async function loadFromFile(): Promise<ShowWorkflow[]> {
  try {
    const r = await fetch(FILE_URL, { cache: "no-cache" });
    const data: unknown = r.ok ? await r.json() : [];
    return Array.isArray(data) ? (data as ShowWorkflow[]) : [];
  } catch {
    return [];
  }
}

/**
 * Workflows from Neon via /api/workflows.
 * Returns null when there is no database (no API on this host, or DATABASE_URL unset);
 * throws when the database is configured but failing.
 */
export async function loadFromDb(timeoutMs = 0): Promise<ShowWorkflow[] | null> {
  const r = await fetch(DB_API, { cache: "no-store", signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined });
  if (!isJson(r) || r.status === 404 || r.status === 503) return null;
  if (!r.ok) throw new Error(await errorOf(r));
  return (await r.json()) as ShowWorkflow[];
}

/** What visitors see: the database when available, otherwise (or if it fails) the JSON file. */
export async function loadPublished(): Promise<ShowWorkflow[]> {
  try {
    const list = await loadFromDb(5000);
    if (list) return list;
  } catch {
    // fall through to the bundled file
  }
  return loadFromFile();
}

export async function saveToDb(next: ShowWorkflow[], token: string): Promise<void> {
  const r = await fetch(DB_API, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(next),
  });
  if (!r.ok) throw new Error(r.status === 401 ? "Your session expired. Sign in again." : await errorOf(r));
}

/* Admin session (token from /api/login, kept for this browser tab). */

export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const signOut = () => sessionStorage.removeItem(TOKEN_KEY);

export async function signIn(password: string): Promise<void> {
  const r = await fetch(LOGIN_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
  if (!r.ok || !isJson(r)) throw new Error(isJson(r) ? await errorOf(r) : "The login API isn't available on this host.");
  sessionStorage.setItem(TOKEN_KEY, ((await r.json()) as { token: string }).token);
}

/** True if the stored token is still accepted by the server. */
export async function checkToken(): Promise<boolean> {
  const token = getToken();
  if (!token) return false;
  const r = await fetch(LOGIN_API, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  if (r?.ok) return true;
  signOut();
  return false;
}

/** Dev-only file API (vite.config.ts). Returns null when not running `npm run dev`. */
export async function loadFromDevApi(): Promise<ShowWorkflow[] | null> {
  try {
    const r = await fetch(DEV_API);
    if (!r.ok || !isJson(r)) return null;
    return (await r.json()) as ShowWorkflow[];
  } catch {
    return null;
  }
}

export async function saveToDevApi(next: ShowWorkflow[]): Promise<void> {
  const r = await fetch(DEV_API, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
  if (!r.ok) throw new Error(await errorOf(r));
}

/* ------------------------------------------------------------------ */
/* Projects (stored separately from workflows)                         */
/* ------------------------------------------------------------------ */

export async function loadProjectsFromFile(): Promise<SavedProject[]> {
  try {
    const r = await fetch(PROJECTS_FILE_URL, { cache: "no-cache" });
    const data: unknown = r.ok ? await r.json() : [];
    return Array.isArray(data) ? (data as SavedProject[]) : [];
  } catch {
    return [];
  }
}

export async function loadProjectsFromDb(timeoutMs = 0): Promise<SavedProject[] | null> {
  const r = await fetch(PROJECTS_DB_API, { cache: "no-store", signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined });
  if (!isJson(r) || r.status === 404 || r.status === 503) return null;
  if (!r.ok) throw new Error(await errorOf(r));
  return (await r.json()) as SavedProject[];
}

/** Admin-created projects for the public site: the database when available, otherwise the JSON file. */
export async function loadPublishedProjects(): Promise<SavedProject[]> {
  try {
    const list = await loadProjectsFromDb(5000);
    if (list) return list;
  } catch {
    // fall through to the bundled file
  }
  return loadProjectsFromFile();
}

export async function saveProjectsToDb(next: SavedProject[], token: string): Promise<void> {
  const r = await fetch(PROJECTS_DB_API, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(next),
  });
  if (!r.ok) throw new Error(r.status === 401 ? "Your session expired. Sign in again." : await errorOf(r));
}

export async function loadProjectsFromDevApi(): Promise<SavedProject[] | null> {
  try {
    const r = await fetch(PROJECTS_DEV_API);
    if (!r.ok || !isJson(r)) return null;
    return (await r.json()) as SavedProject[];
  } catch {
    return null;
  }
}

export async function saveProjectsToDevApi(next: SavedProject[]): Promise<void> {
  const r = await fetch(PROJECTS_DEV_API, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(next),
  });
  if (!r.ok) throw new Error(await errorOf(r));
}
