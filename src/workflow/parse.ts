import { slugify } from "../../lib/data";
import { deCamel, describeType, shortType } from "./catalog";
import type { ShowEdge, ShowNode, ShowNote, ShowWorkflow } from "./types";

type N8nNode = {
  id?: string;
  name: string;
  type: string;
  position?: [number, number];
  parameters?: Record<string, unknown>;
  disabled?: boolean;
  notes?: string;
};

type N8nLink = { node: string; type?: string; index?: number };
type N8nConnections = Record<string, Record<string, (N8nLink[] | null)[]>>;

type Raw = { name?: string; nodes: N8nNode[]; connections: N8nConnections };

export type ParseResult =
  | { ok: true; workflow: ShowWorkflow; warnings: string[] }
  | { ok: false; error: string };

const STICKY = "n8n-nodes-base.stickyNote";

/* ------------------------------------------------------------------ */
/* Sanitizing                                                          */
/* ------------------------------------------------------------------ */

const SECRET_KEY =
  /pass(word)?|secret|token|api[-_]?key|apikey|authorization|bearer|private|credential|cookie|signature|^key$|access[-_]?key/i;
const LONG_TOKEN = /\b(?:sk|pk|rk|xox[abp]|ghp|AKIA)[-_A-Za-z0-9]{12,}|\b[A-Za-z0-9_-]{40,}\b/g;
const REDACTED = "••••••";

/** Tunnel/dev hosts and webhook paths point at private endpoints anyone could call. */
const PRIVATE_URL = /https?:\/\/[^\s"'<>)]*(?:ngrok|loca\.lt|localtunnel|trycloudflare|localhost|127\.0\.0\.1|\.n8n\.cloud|\/webhook)[^\s"'<>)]*/gi;

function scrubString(s: string) {
  let out = s.replace(PRIVATE_URL, "‹private URL›").replace(LONG_TOKEN, REDACTED);
  // Drop query strings from remaining literal URLs: they often carry keys.
  out = out.replace(/(https?:\/\/[^\s"'?]+)\?[^\s"']*/g, "$1?…");
  return out.length > 4000 ? `${out.slice(0, 4000)}\n…` : out;
}

export function sanitize(value: unknown, key = ""): unknown {
  if (key && SECRET_KEY.test(key)) return REDACTED;
  if (typeof value === "string") return scrubString(value);
  if (Array.isArray(value)) return value.map((v) => sanitize(v));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitize(v, k);
    return out;
  }
  return value;
}

/* ------------------------------------------------------------------ */
/* Plain-language explanations                                         */
/* ------------------------------------------------------------------ */

function str(v: unknown): string | undefined {
  if (typeof v === "string" && v.trim()) return v.trim();
  if (v && typeof v === "object" && "value" in v) return str((v as { value: unknown }).value);
  return undefined;
}

const isExpr = (s: string) => s.startsWith("=") || s.includes("{{");

function article(word: string) {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

const OP_VERB: Record<string, string> = {
  create: "creates",
  add: "adds",
  update: "updates",
  upsert: "creates or updates",
  get: "fetches",
  getAll: "fetches all",
  getMany: "fetches all",
  search: "searches for",
  delete: "deletes",
  remove: "removes",
  send: "sends",
  post: "posts",
  append: "appends",
  appendOrUpdate: "appends or updates",
  upload: "uploads",
  download: "downloads",
  copy: "copies",
  move: "moves",
  reply: "replies to",
};

function appSentence(label: string, p: Record<string, unknown>) {
  const op = str(p.operation);
  const resource = str(p.resource);
  if (!op && !resource) return `Connects to ${label}.`;
  const noun = resource ? deCamel(resource).toLowerCase() : "";
  const plural = op === "getAll" || op === "getMany";
  const verb = op ? (OP_VERB[op] ?? deCamel(op).toLowerCase()) : "works with";
  const object = noun ? (plural ? `${noun}s` : `${article(noun)} ${noun}`) : "data";
  const sentence = `${verb} ${object} using ${label}.`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function schedule(p: Record<string, unknown>) {
  const rule = p.rule as { interval?: Record<string, unknown>[] } | undefined;
  const first = rule?.interval?.[0];
  if (first) {
    const field = str(first.field) ?? "days";
    const n = Number(first[`${field}Interval`] ?? 1);
    const unit = field.replace(/s$/, "");
    if (field === "cronExpression") return "Runs automatically on a cron schedule.";
    return `Runs automatically every ${n === 1 ? unit : `${n} ${unit}s`}.`;
  }
  return "Runs automatically on a schedule.";
}

function host(url: string | undefined) {
  if (!url || isExpr(url) || new RegExp(PRIVATE_URL.source, "i").test(url)) return undefined;
  try {
    return new URL(url).host;
  } catch {
    return undefined;
  }
}

/** "={{ $json.body?.orderId }}" -> "body.orderId" */
function exprName(v: unknown) {
  const s = str(v);
  if (!s) return undefined;
  const inner = s.replace(/^=/, "").replace(/^\{\{\s*|\s*\}\}$/g, "").trim();
  return inner.replace(/^\$json\.?/, "").replace(/\?\./g, ".") || "the value";
}

const OPERATOR: Record<string, string> = {
  exists: "exists",
  notExists: "is missing",
  empty: "is empty",
  notEmpty: "is not empty",
  true: "is true",
  false: "is false",
  equals: "equals",
  notEquals: "does not equal",
  contains: "contains",
  notContains: "does not contain",
  startsWith: "starts with",
  endsWith: "ends with",
  gt: "is greater than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  regex: "matches a pattern",
};

function conditionText(p: Record<string, unknown>) {
  const group = p.conditions as { conditions?: Record<string, unknown>[]; combinator?: string } | undefined;
  const list = group?.conditions ?? [];
  if (!list.length) return undefined;
  const parts = list.slice(0, 2).map((c) => {
    const left = exprName(c.leftValue) ?? "a value";
    const op = (c.operator as { operation?: string; singleValue?: boolean } | undefined) ?? {};
    const verb = OPERATOR[op.operation ?? ""] ?? deCamel(op.operation ?? "matches").toLowerCase();
    const right = op.singleValue ? "" : exprName(c.rightValue);
    return `${left} ${verb}${right ? ` ${right}` : ""}`;
  });
  return parts.join(group?.combinator === "or" ? " or " : " and ") + (list.length > 2 ? " (and more)" : "");
}

function fieldNames(p: Record<string, unknown>) {
  const a = (p.assignments as { assignments?: { name?: string }[] } | undefined)?.assignments;
  if (a?.length) return a.map((x) => x.name).filter(Boolean) as string[];
  const values = p.values as Record<string, { name?: string }[]> | undefined;
  if (values) return Object.values(values).flat().map((x) => x.name).filter(Boolean) as string[];
  return [];
}

export function explainNode(type: string, p: Record<string, unknown>, outputs: number): string {
  const short = shortType(type);
  const { label, category } = describeType(type);
  switch (short) {
    case "manualTrigger":
      return "Started by hand, for testing or running on demand.";
    case "scheduleTrigger":
    case "cron":
    case "interval":
      return schedule(p);
    case "webhook":
      return `Starts when another system sends a ${str(p.httpMethod) ?? "POST"} request to this workflow's private webhook URL.${
        str(p.responseMode) === "responseNode" ? " The caller waits for a reply from a later step." : ""
      }`;
    case "formTrigger":
      return `Starts when someone submits the ${str(p.formTitle) ? `“${str(p.formTitle)}” ` : ""}form.`;
    case "chatTrigger":
      return "Starts when a chat message arrives.";
    case "executeWorkflowTrigger":
      return "Starts when another workflow hands it data.";
    case "errorTrigger":
      return "Starts when another workflow fails, so errors are caught and reported.";
    case "httpRequest": {
      const h = host(str(p.url));
      const method = str(p.method) ?? str(p.requestMethod) ?? "GET";
      return h ? `Calls the ${h} API (${method}).` : `Calls an external API (${method}).`;
    }
    case "respondToWebhook": {
      const code = (p.options as { responseCode?: number } | undefined)?.responseCode ?? 200;
      const status = str(p.responseBody)?.match(/"status"\s*:\s*"([^"]+)"/)?.[1];
      return `Replies to the caller with HTTP ${code}${status ? ` and status “${status.replace(/_/g, " ")}”` : ""}.`;
    }
    case "code":
    case "function":
    case "functionItem":
      return `Runs custom ${str(p.language) === "python" ? "Python" : "JavaScript"}${str(p.mode) === "runOnceForEachItem" ? " on each item" : ""} to validate, transform, or reshape the data.`;
    case "set": {
      const names = fieldNames(p);
      return names.length
        ? `Sets the fields ${names.slice(0, 4).map((n) => `“${n}”`).join(", ")}${names.length > 4 ? "…" : ""}.`
        : "Sets and reshapes fields on each item.";
    }
    case "if": {
      const cond = conditionText(p);
      return cond ? `Checks whether ${cond}. Items that pass go down the true branch, the rest down false.` : "Checks a condition, then sends each item down the true or false branch.";
    }
    case "switch":
      return `Routes each item to one of ${Math.max(outputs, 2)} branches based on rules.`;
    case "filter": {
      const cond = conditionText(p);
      return cond ? `Keeps only items where ${cond}.` : "Keeps only the items that match the conditions.";
    }
    case "merge":
      return "Combines the data coming in from both branches.";
    case "splitInBatches":
      return "Works through the items in batches, looping until every item is done.";
    case "splitOut":
      return "Splits a list into separate items so each one is handled on its own.";
    case "aggregate":
      return "Gathers many items back into one.";
    case "removeDuplicates": {
      const op = str(p.operation);
      if (op === "clearDeduplicationHistory") return "Clears the saved dedupe history so the same IDs can be processed again.";
      const key = exprName(p.dedupeValue);
      if (op === "removeItemsSeenInPreviousExecutions")
        return `Drops any item whose ${key ?? "key"} was already seen in an earlier run, so each one is processed only once.`;
      return "Removes duplicate items.";
    }
    case "executeWorkflow":
      return "Hands the data to another workflow.";
    case "noOp":
      return "A pass-through step that keeps the flow readable.";
    case "stopAndError":
      return "Stops the workflow with an error when something is wrong.";
    case "wait": {
      const amount = p.amount ?? p.value;
      const unit = str(p.unit);
      return amount && unit ? `Pauses for ${String(amount)} ${unit} before continuing.` : "Pauses until the right moment, then continues.";
    }
    case "agent":
      return "An AI agent reads the input and decides what to do, using its connected model, memory, and tools.";
    case "chainLlm":
      return "Sends the data to a language model with a prompt and passes on its answer.";
    case "memoryBufferWindow":
      return "Gives the AI agent memory of the recent conversation.";
    case "outputParserStructured":
      return "Makes the AI return its answer in a fixed, structured format.";
    case "textClassifier":
      return "Uses AI to sort each item into a category.";
    case "informationExtractor":
      return "Uses AI to pull structured details out of free text.";
  }
  if (category === "trigger") {
    const event = str(p.event) ?? (Array.isArray(p.events) ? String(p.events[0]) : undefined);
    const app = label.replace(/ trigger$/, "");
    return event
      ? `Starts when ${article(deCamel(event))} ${deCamel(event).toLowerCase()} event happens in ${app}.`
      : `Starts when something changes in ${app}.`;
  }
  if (category === "ai") {
    if (short.startsWith("lmChat") || short.startsWith("lm")) {
      const model = str(p.model);
      return `The language model${model ? ` (${model})` : ""} that powers the AI step.`;
    }
    if (short.toLowerCase().includes("tool")) return `A tool the AI agent can call: ${label}.`;
  }
  return appSentence(label, p);
}

/* ------------------------------------------------------------------ */
/* Branch labels                                                       */
/* ------------------------------------------------------------------ */

function branchLabel(type: string, p: Record<string, unknown>, output: number, outputs: number) {
  if (outputs < 2) return undefined;
  const short = shortType(type);
  if (short === "if") return output === 0 ? "true" : "false";
  if (short === "filter") return output === 0 ? "kept" : "discarded";
  if (short === "splitInBatches") return output === 0 ? "done" : "loop";
  if (short === "switch") {
    const rules = (p.rules as { values?: { outputKey?: string }[] } | undefined)?.values;
    return rules?.[output]?.outputKey || `route ${output + 1}`;
  }
  return `output ${output + 1}`;
}

/* ------------------------------------------------------------------ */
/* Walkthrough order                                                   */
/* ------------------------------------------------------------------ */

function walkOrder(nodes: ShowNode[], edges: ShowEdge[]) {
  const main = edges.filter((e) => e.kind === "main");
  const incoming = new Set(main.map((e) => e.to));
  const attachedTo = new Map<string, string>(); // AI sub-node -> the node it serves
  for (const e of edges) if (e.kind !== "main") attachedTo.set(e.from, e.to);

  const byX = (a: ShowNode, b: ShowNode) => a.x - b.x || a.y - b.y;
  const flowNodes = nodes.filter((n) => !attachedTo.has(n.id) || main.some((e) => e.from === n.id || e.to === n.id));
  const starts = flowNodes.filter((n) => n.category === "trigger" || !incoming.has(n.id)).sort(byX);

  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    order.push(id);
    // AI attachments are explained right after the node they serve.
    for (const n of nodes.filter((m) => attachedTo.get(m.id) === id).sort(byX)) visit(n.id);
  };

  // Walk each trigger's flow completely before the next trigger.
  for (const start of starts) {
    const queue = [start.id];
    while (queue.length) {
      const id = queue.shift()!;
      if (seen.has(id)) continue;
      visit(id);
      main
        .filter((e) => e.from === id)
        .sort((a, b) => a.output - b.output)
        .forEach((e) => queue.push(e.to));
    }
  }
  for (const n of [...nodes].sort(byX)) visit(n.id);
  return order;
}

/* ------------------------------------------------------------------ */
/* Entry point                                                         */
/* ------------------------------------------------------------------ */

function asRaw(data: unknown): Raw | string {
  let d = data;
  if (Array.isArray(d)) {
    if (!d.length) return "The file contains an empty list.";
    d = d[0];
  }
  if (d && typeof d === "object" && "data" in d && !("nodes" in d)) d = (d as { data: unknown }).data;
  if (!d || typeof d !== "object") return "That isn't an n8n workflow.";
  const r = d as Partial<Raw>;
  if (!Array.isArray(r.nodes)) return "No “nodes” list found. Export the workflow from n8n (⋯ → Download) or copy its nodes.";
  if (r.connections && typeof r.connections !== "object") return "“connections” is not an object.";
  return { name: r.name, nodes: r.nodes, connections: r.connections ?? {} };
}

function parseRaw(raw: Raw): ParseResult {
  const warnings: string[] = [];
  const real = raw.nodes.filter((n) => n && typeof n.type === "string" && typeof n.name === "string");
  const flow = real.filter((n) => n.type !== STICKY);
  if (!flow.length) return { ok: false, error: "The workflow has no nodes." };

  const idByName = new Map<string, string>();
  flow.forEach((n, i) => idByName.set(n.name, n.id || `node-${i}`));

  const outputsOf = (name: string) => raw.connections[name]?.main?.length ?? 1;

  const edges: ShowEdge[] = [];
  let credentials = false;
  for (const [src, byKind] of Object.entries(raw.connections)) {
    const from = idByName.get(src);
    if (!from) continue;
    const srcNode = flow.find((n) => n.name === src)!;
    for (const [kind, outs] of Object.entries(byKind ?? {})) {
      (outs ?? []).forEach((links, output) => {
        for (const link of links ?? []) {
          const to = idByName.get(link.node);
          if (!to) continue;
          edges.push({
            from,
            to,
            kind,
            output,
            outputs: outs.length,
            label: kind === "main" ? branchLabel(srcNode.type, srcNode.parameters ?? {}, output, outs.length) : undefined,
          });
        }
      });
    }
  }

  const nodes: ShowNode[] = flow.map((n) => {
    if ("credentials" in n) credentials = true;
    const { label, category } = describeType(n.type);
    const params = n.parameters ?? {};
    return {
      id: idByName.get(n.name)!,
      name: n.name,
      type: n.type,
      label,
      category,
      x: n.position?.[0] ?? 0,
      y: n.position?.[1] ?? 0,
      explain: n.notes?.trim() || explainNode(n.type, params, outputsOf(n.name)),
      disabled: n.disabled || undefined,
      params: sanitize(params) as Record<string, unknown>,
    };
  });

  const notes: ShowNote[] = real
    .filter((n) => n.type === STICKY)
    .map((n, i) => {
      const p = n.parameters ?? {};
      return {
        id: n.id || `note-${i}`,
        text: scrubString(String(p.content ?? ""))
          .replace(/^#+\s*/gm, "")
          .replace(/^```.*$/gm, "")
          .replace(/\*\*|__|`/g, "")
          .replace(/(^|\s)[*_]([^*_\n]+)[*_](?=\s|$|[.,:;])/g, "$1$2")
          .replace(/\n{3,}/g, "\n\n")
          .trim(),
        x: n.position?.[0] ?? 0,
        y: n.position?.[1] ?? 0,
        w: Number(p.width ?? 240),
        h: Number(p.height ?? 160),
      };
    })
    .filter((n) => n.text);

  if (credentials) warnings.push("Credential references were removed.");
  const title = raw.name?.trim() || "Untitled workflow";

  return {
    ok: true,
    warnings,
    workflow: {
      slug: slugify(title) || "workflow",
      title,
      summary: "",
      showConfig: false,
      nodes,
      edges,
      notes,
      order: walkOrder(nodes, edges),
      importedAt: new Date().toISOString(),
    },
  };
}

function parseOne(data: unknown): ParseResult {
  const raw = asRaw(data);
  if (typeof raw === "string") return { ok: false, error: raw };
  return parseRaw(raw);
}

export function parseN8n(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: `Not valid JSON: ${(e as Error).message}` };
  }
  const res = parseOne(data);
  if (res.ok && Array.isArray(data) && data.length > 1) {
    return { ...res, warnings: [`The file holds ${data.length} workflows; imported the first one.`, ...res.warnings] };
  }
  return res;
}

export type BatchResult = { file: string; result: ParseResult };

/**
 * Parses many files at once. Each file yields one result per workflow it holds,
 * so an array export becomes several workflows and one bad file doesn't stop the rest.
 */
export function parseN8nBatch(files: { name: string; text: string }[]): BatchResult[] {
  const out: BatchResult[] = [];
  for (const f of files) {
    let data: unknown;
    try {
      data = JSON.parse(f.text);
    } catch (e) {
      out.push({ file: f.name, result: { ok: false, error: `Not valid JSON: ${(e as Error).message}` } });
      continue;
    }
    const entries = Array.isArray(data) ? data : [data];
    if (!entries.length) {
      out.push({ file: f.name, result: { ok: false, error: "The file contains an empty list." } });
      continue;
    }
    entries.forEach((entry, i) => {
      const label = entries.length > 1 ? `${f.name} #${i + 1}` : f.name;
      out.push({ file: label, result: parseOne(entry) });
    });
  }
  return out;
}

/** Converts a GitHub /blob/ page URL to its raw file URL; other URLs are returned unchanged. */
export function toRawUrl(input: string): string {
  const trimmed = input.trim();
  try {
    const u = new URL(trimmed);
    const parts = u.pathname.split("/").filter(Boolean);
    if ((u.hostname === "github.com" || u.hostname === "www.github.com") && parts.length >= 5 && parts[2] === "blob") {
      return `https://raw.githubusercontent.com/${parts[0]}/${parts[1]}/${parts[3]}/${parts.slice(4).join("/")}`;
    }
    return u.toString();
  } catch {
    return trimmed;
  }
}

/** Returns a slug that isn't in `taken`, adding -2, -3… only when needed. */
export function uniqueSlug(base: string, taken: Set<string>): string {
  const root = slugify(base) || "workflow";
  if (!taken.has(root)) return root;
  let n = 2;
  while (taken.has(`${root}-${n}`)) n++;
  return `${root}-${n}`;
}

/** The copy that is saved and published: drops parameters unless showConfig is on. */
export function publishable(w: ShowWorkflow): ShowWorkflow {
  if (w.showConfig) return w;
  return {
    ...w,
    nodes: w.nodes.map((n) => {
      const copy = { ...n };
      delete copy.params;
      return copy;
    }),
  };
}
