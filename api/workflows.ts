// Vercel function: /api/workflows (see server/api.ts).
import { handleWorkflows } from "../server/api.js";

export const GET = (req: Request) => handleWorkflows(req, process.env);
export const PUT = (req: Request) => handleWorkflows(req, process.env);
