import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { handleLogin, handleProjects, handleWorkflows, type ApiEnv } from './server/api.ts'

const WORKFLOWS_FILE = resolve(import.meta.dirname, 'public/workflows.json')
const PROJECTS_FILE = resolve(import.meta.dirname, 'public/projects.json')
const MAX_BODY = 5 * 1024 * 1024

/**
 * Dev-only API behind the /admin page: reads and writes public/workflows.json
 * and public/projects.json. It exists only on the local dev server, so the
 * deployed site has no write endpoint. Commit the JSON files to publish.
 */
function fileAdmin(): Plugin {
  return {
    name: 'file-admin',
    apply: 'serve',
    configureServer(server) {
      const routes: [string, string][] = [
        ['/__admin/workflows', WORKFLOWS_FILE],
        ['/__admin/projects', PROJECTS_FILE],
      ]
      for (const [route, file] of routes) {
        server.middlewares.use(route, (req, res) => {
          const send = (status: number, body: string) => {
            res.statusCode = status
            res.setHeader('Content-Type', 'application/json')
            res.end(body)
          }
          if (req.method === 'GET') {
            readFile(file, 'utf8')
              .then((text) => send(200, text))
              .catch(() => send(200, '[]'))
            return
          }
          if (req.method !== 'PUT') return send(405, '{"error":"Method not allowed"}')
          let body = ''
          req.setEncoding('utf8')
          req.on('data', (chunk: string) => {
            body += chunk
            if (body.length > MAX_BODY) req.destroy()
          })
          req.on('end', () => {
            let data: unknown
            try {
              data = JSON.parse(body)
            } catch {
              return send(400, '{"error":"Invalid JSON"}')
            }
            if (!Array.isArray(data)) return send(400, '{"error":"Expected an array"}')
            writeFile(file, JSON.stringify(data, null, 2) + '\n')
              .then(() => send(200, '{"ok":true}'))
              .catch((e: Error) => send(500, JSON.stringify({ error: e.message })))
          })
        })
      }
    },
  }
}

/** Runs a web-standard handler (server/api.ts) on Vite's Node dev server. */
function runHandler(handler: (req: Request, env: ApiEnv) => Promise<Response>, env: ApiEnv) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk as Buffer)
    const body = chunks.length && req.method !== 'GET' && req.method !== 'HEAD' ? Buffer.concat(chunks) : undefined
    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
    const response = await handler(new Request(`http://localhost${(req as IncomingMessage & { originalUrl?: string }).originalUrl ?? req.url}`, { method: req.method, headers, body }), env)
    res.statusCode = response.status
    response.headers.forEach((v, k) => res.setHeader(k, v))
    res.end(Buffer.from(await response.arrayBuffer()))
  }
}

/** The same /api routes Vercel serves from api/*.ts, available in `npm run dev`. */
function devApi(env: ApiEnv): Plugin {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/workflows', runHandler(handleWorkflows, env))
      server.middlewares.use('/api/projects', runHandler(handleProjects, env))
      server.middlewares.use('/api/login', runHandler(handleLogin, env))
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  // '' loads every variable from .env files, not just VITE_ ones; they stay server-side.
  plugins: [react(), tailwindcss(), fileAdmin(), devApi({ ...process.env, ...loadEnv(mode, process.cwd(), '') })],
  server: {
    // Saving from /admin rewrites these files; don't reload open pages for them.
    watch: { ignored: ['**/public/workflows.json', '**/public/projects.json'] },
  },
}))
