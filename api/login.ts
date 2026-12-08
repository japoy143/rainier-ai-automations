// Vercel function: /api/login (see server/api.ts).
import { handleLogin } from "../server/api.js";

export const GET = (req: Request) => handleLogin(req, process.env);
export const POST = (req: Request) => handleLogin(req, process.env);
