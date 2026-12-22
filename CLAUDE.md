# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Single-page portfolio for AI automation work. Vite 8 + React 19 + TypeScript 6 + Tailwind v4, static frontend only (no backend).

- All site content lives in `lib/data.ts` (outside `src/`, included via `tsconfig.app.json`). Edit copy there, not in components. Use real numbers only for project `metrics`.
- Workflows are stored in **Neon Postgres** (`workflows` table, auto-created) via a small server API in `server/api.ts` (`/api/workflows`, `/api/login`). Admin-created projects are a separate collection (`projects` table, `/api/projects`, `public/projects.json`), merged with the hand-written `PROJECTS` in `lib/data.ts` by `mergeProjects`. Workflows link to a project by `projectSlug` (older data may use `project` title; resolve with `src/workflow/projectLink.ts`). The same handlers run in `npm run dev` (mounted in `vite.config.ts`) and on Vercel (`api/*.ts`). Env is server-only, never `VITE_`-prefixed: `DATABASE_URL`, `ADMIN_PASSWORD`, optional `SESSION_SECRET` (see `.env.example`). The browser never sees the connection string; writes need a signed admin token from `/api/login`. All client reads/writes go through `src/workflow/store.ts`. Without a database, `/admin` saves to `public/workflows.json` and `public/projects.json` through the dev-only `/__admin/*` middleware, and the public site falls back to those files whenever the API is missing or failing.
- `src/workflow/parse.ts` converts n8n exports to the site's own `ShowWorkflow` shape and strips credentials, webhook IDs, pinned data and secrets. Never store or render raw n8n JSON; keep `sanitize`/`publishable` in the save path.
- The workflow viewer is an explainer, not a simulator: `src/workflow/scenarios.ts` splits a workflow into its branch paths ("What if…" chips) and the viewer plays one path as a story (moving packet + caption bubbles). Don't add run/status semantics ("Run", "Success", "In progress").
- Sections are anchors on one page (`NAV_ITEMS` use `#id`); there is no router beyond the `/admin` path check in `src/App.tsx`.

## Commands

- `npm run dev` — dev server (Vite, http://localhost:5173)
- `npm run lint` — ESLint (flat config in `eslint.config.js`)
- `npm run build` — runs `tsc -b` type-check first, then `vite build`; this is the type-check command (there is no separate one)
- No test framework is set up.

## TypeScript gotchas (from `tsconfig.app.json`)

- `verbatimModuleSyntax`: type-only imports must use `import type { ... }`.
- `erasableSyntaxOnly`: no `enum`, `namespace`, or constructor parameter properties — use union types / `as const` objects instead.
- `noUnusedLocals` / `noUnusedParameters` are errors and will fail the build.
- `react-refresh/only-export-components`: files exporting components should export only components.

## Conventions

- Layout is GitHub-like (top bar, left sidebar, README box, repo-style cards) but strictly **monochrome**: zinc greys, accent = black in light / white in dark (`--accent`, `--primary`). No gradients (even the dot grid is an SVG data URI, not a CSS gradient), no orange or other hues; area dots are grey shades (`--dot-2..4`). System font stack, no web fonts.
- Icons are Phosphor (`@phosphor-icons/react`), duotone by default via `IconContext` in `src/main.tsx`. Don't add Lucide or other icon sets.
- Theme colours are CSS variables in `src/index.css` (`:root` = light, `[data-theme="dark"]` = dark) exposed as Tailwind tokens (`bg-canvas`, `bg-subtle`, `text-muted`, `border-border`, `text-accent`…). Use those, never raw hex, so both themes work. Shared component classes (`.btn`, `.btn-primary`, `.box`, `.box-header`, `.topic`, `.label`, `.counter`, `.input`) live there too. Don't add new CSS files.
- The theme is set before paint by the inline script in `index.html` and toggled via `src/theme.ts`.
- After UI changes, verify visually (run `/verify`), not just lint + build.
