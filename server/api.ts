/**
 * Server-side API for workflows, stored in Neon Postgres.
 * Written with web-standard Request/Response so the same code runs in the
 * Vite dev server (vite.config.ts) and in Vercel functions (api/*.ts).
 *
 * Env (server-only, never VITE_-prefixed):
 *   DATABASE_URL    Neon connection string
 *   ADMIN_PASSWORD  password for /admin
 *   SESSION_SECRET  optional; signs admin tokens (defaults to ADMIN_PASSWORD)
 */
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export type ApiEnv = Record<string, string | undefined>;

const MAX_BODY = 5 * 1024 * 1024;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/* ------------------------------------------------------------------ */
/* Admin tokens: "admin.<expiry>.<hmac>"                               */
/* ------------------------------------------------------------------ */

const enc = new TextEncoder();

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const secretOf = (env: ApiEnv) => env.SESSION_SECRET || env.ADMIN_PASSWORD || "";

async function makeToken(env: ApiEnv) {
  const payload = `admin.${Date.now() + TOKEN_TTL_MS}`;
  return `${payload}.${await hmac(secretOf(env), payload)}`;
}

async function isAdmin(req: Request, env: ApiEnv) {
  if (!secretOf(env)) return false;
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const [who, exp, sig] = token.split(".");
  if (who !== "admin" || !exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(secretOf(env), `${who}.${exp}`));
}

/** POST {password} → {token}; GET with Bearer token → 200 if still valid. */
export async function handleLogin(req: Request, env: ApiEnv): Promise<Response> {
  if (!env.ADMIN_PASSWORD) return json(503, { error: "ADMIN_PASSWORD is not set on the server." });
  if (req.method === "GET") return (await isAdmin(req, env)) ? json(200, { ok: true }) : json(401, { error: "Not signed in." });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  // A short fixed delay makes password guessing slow.
  await new Promise((r) => setTimeout(r, 500));
  const given = typeof body.password === "string" ? body.password : "";
  // Compare HMACs so the comparison doesn't leak the password length.
  const ok = safeEqual(await hmac("pw", given), await hmac("pw", env.ADMIN_PASSWORD));
  return ok ? json(200, { token: await makeToken(env) }) : json(401, { error: "Wrong password." });
}

/* ------------------------------------------------------------------ */
/* Workflows                                                           */
/* ------------------------------------------------------------------ */

let schemaReady: Promise<unknown> | null = null;
function ensureSchema(sql: NeonQueryFunction<false, false>) {
  schemaReady ??= sql`
    create table if not exists workflows (
      slug        text primary key,
      position    integer     not null default 0,
      title       text        not null,
      data        jsonb       not null,
      updated_at  timestamptz not null default now()
    )`.catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

type Item = { slug: string; title: string; nodes: unknown[] } & Record<string, unknown>;

function validate(data: unknown): Item[] | string {
  if (!Array.isArray(data)) return "Expected a list of workflows.";
  const seen = new Set<string>();
  for (const w of data as Item[]) {
    if (!w || typeof w !== "object") return "Each workflow must be an object.";
    if (typeof w.slug !== "string" || !SLUG.test(w.slug) || w.slug.length > 120) return `Invalid slug: ${String(w.slug)}`;
    if (seen.has(w.slug)) return `Duplicate slug: ${w.slug}`;
    seen.add(w.slug);
    if (typeof w.title !== "string" || !w.title.trim()) return `Workflow “${w.slug}” needs a title.`;
    if (w.project !== undefined && (typeof w.project !== "string" || !w.project.trim())) return `Workflow “${w.slug}” has an invalid project.`;
    if (!Array.isArray(w.nodes)) return `Workflow “${w.slug}” has no nodes.`;
  }
  return data as Item[];
}

/** GET → published workflows (public). PUT [workflows] → replace all (admin only). */
export async function handleWorkflows(req: Request, env: ApiEnv): Promise<Response> {
  if (!env.DATABASE_URL) return json(503, { error: "DATABASE_URL is not set on the server." });
  const sql = neon(env.DATABASE_URL);
  try {
    await ensureSchema(sql);

    if (req.method === "GET") {
      const rows = (await sql`select data from workflows order by position, slug`) as { data: unknown }[];
      return json(200, rows.map((r) => r.data));
    }

    if (req.method === "PUT") {
      if (!(await isAdmin(req, env))) return json(401, { error: "Not signed in." });
      const text = await req.text();
      if (text.length > MAX_BODY) return json(413, { error: "Too large." });
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return json(400, { error: "Invalid JSON." });
      }
      const items = validate(parsed);
      if (typeof items === "string") return json(400, { error: items });
      const slugs = items.map((w) => w.slug);
      await sql.transaction([
        sql`delete from workflows where not (slug = any(${slugs}::text[]))`,
        ...items.map(
          (w, i) => sql`
            insert into workflows (slug, position, title, data)
            values (${w.slug}, ${i}, ${w.title}, ${JSON.stringify(w)}::jsonb)
            on conflict (slug) do update
              set position = excluded.position, title = excluded.title, data = excluded.data, updated_at = now()`,
        ),
      ]);
      return json(200, { ok: true });
    }

    return json(405, { error: "Method not allowed" });
  } catch (e) {
    return json(500, { error: `Database error: ${(e as Error).message}` });
  }
}

/* ------------------------------------------------------------------ */
/* Projects (separate from workflows; created in /admin)               */
/* ------------------------------------------------------------------ */

let projectsSchemaReady: Promise<unknown> | null = null;
function ensureProjectsSchema(sql: NeonQueryFunction<false, false>) {
  projectsSchemaReady ??= sql`
    create table if not exists projects (
      slug        text primary key,
      position    integer     not null default 0,
      title       text        not null,
      data        jsonb       not null,
      updated_at  timestamptz not null default now()
    )`.catch((e) => {
    projectsSchemaReady = null;
    throw e;
  });
  return projectsSchemaReady;
}

type ProjectItem = { slug: string; title: string; area?: unknown; tools?: unknown } & Record<string, unknown>;

function validateProjects(data: unknown): ProjectItem[] | string {
  if (!Array.isArray(data)) return "Expected a list of projects.";
  const seen = new Set<string>();
  for (const p of data as ProjectItem[]) {
    if (!p || typeof p !== "object") return "Each project must be an object.";
    if (typeof p.slug !== "string" || !SLUG.test(p.slug) || p.slug.length > 120) return `Invalid slug: ${String(p.slug)}`;
    if (seen.has(p.slug)) return `Duplicate slug: ${p.slug}`;
    seen.add(p.slug);
    if (typeof p.title !== "string" || !p.title.trim()) return `Project “${p.slug}” needs a title.`;
    if (p.area !== undefined && (typeof p.area !== "string" || !p.area.trim())) return `Project “${p.slug}” has an invalid area.`;
    if (p.tools !== undefined && !Array.isArray(p.tools)) return `Project “${p.slug}” has invalid tools.`;
  }
  return data as ProjectItem[];
}

/** GET → admin-created projects (public). PUT [projects] → replace all (admin only). */
export async function handleProjects(req: Request, env: ApiEnv): Promise<Response> {
  if (!env.DATABASE_URL) return json(503, { error: "DATABASE_URL is not set on the server." });
  const sql = neon(env.DATABASE_URL);
  try {
    await ensureProjectsSchema(sql);

    if (req.method === "GET") {
      const rows = (await sql`select data from projects order by position, slug`) as { data: unknown }[];
      return json(200, rows.map((r) => r.data));
    }

    if (req.method === "PUT") {
      if (!(await isAdmin(req, env))) return json(401, { error: "Not signed in." });
      const text = await req.text();
      if (text.length > MAX_BODY) return json(413, { error: "Too large." });
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return json(400, { error: "Invalid JSON." });
      }
      const items = validateProjects(parsed);
      if (typeof items === "string") return json(400, { error: items });
      const slugs = items.map((p) => p.slug);
      await sql.transaction([
        sql`delete from projects where not (slug = any(${slugs}::text[]))`,
        ...items.map(
          (p, i) => sql`
            insert into projects (slug, position, title, data)
            values (${p.slug}, ${i}, ${p.title}, ${JSON.stringify(p)}::jsonb)
            on conflict (slug) do update
              set position = excluded.position, title = excluded.title, data = excluded.data, updated_at = now()`,
        ),
      ]);
      return json(200, { ok: true });
    }

    return json(405, { error: "Method not allowed" });
  } catch (e) {
    return json(500, { error: `Database error: ${(e as Error).message}` });
  }
}
