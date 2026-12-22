// Vercel function: /api/projects (see server/api.ts).
import { handleProjects } from "../server/api.js";

export const GET = (req: Request) => handleProjects(req, process.env);
export const PUT = (req: Request) => handleProjects(req, process.env);
