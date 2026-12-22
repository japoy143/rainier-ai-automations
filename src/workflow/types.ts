/**
 * The site's own, publish-safe shape for a workflow. It is produced from an
 * n8n export by `parseN8n` and stored in public/workflows.json. Credentials,
 * webhook IDs and pinned data never make it into this shape.
 */

export type NodeCategory =
  | "trigger"
  | "api"
  | "code"
  | "logic"
  | "data"
  | "app"
  | "notify"
  | "ai"
  | "wait";

export type ShowNode = {
  id: string;
  name: string;
  /** Raw n8n type, e.g. "n8n-nodes-base.zohoCrm". */
  type: string;
  /** Friendly app or node name, e.g. "Zoho CRM". */
  label: string;
  category: NodeCategory;
  x: number;
  y: number;
  /** Plain-language explanation shown to visitors (editable in /admin). */
  explain: string;
  disabled?: boolean;
  /** Sanitized parameters; only present when the workflow's showConfig is on. */
  params?: Record<string, unknown>;
};

export type ShowEdge = {
  from: string;
  to: string;
  /** "main" for data flow; anything else (ai_tool, ai_languageModel…) is an AI attachment. */
  kind: string;
  output: number;
  outputs: number;
  label?: string;
};

/** One stage of the plain-language “At a glance” process flow (written for non-technical readers). */
export type FlowStep = {
  /** Short plain-language title, e.g. "AI sorts the email". */
  title: string;
  /** One or two sentences explaining what happens, with no technical jargon. */
  detail: string;
};

export type ShowNote = {
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ShowWorkflow = {
  slug: string;
  title: string;
  summary: string;
  /** Slug of the project this workflow belongs to (see lib/data.ts). Many workflows can share one project. */
  projectSlug?: string;
  /** Legacy link to a project by title (older data). Prefer projectSlug. */
  project?: string;
  showConfig: boolean;
  /** Show the workflow's n8n sticky notes on the diagram (off by default). */
  showNotes?: boolean;
  /** Plain-language stages for the “At a glance” flow chart (editable in /admin). Auto-built from the nodes when missing. */
  flow?: FlowStep[];
  nodes: ShowNode[];
  edges: ShowEdge[];
  notes: ShowNote[];
  /** Node ids in the order the walkthrough visits them. */
  order: string[];
  importedAt: string;
};
