import type { ShowEdge, ShowWorkflow } from "./types";

/** One route data can take through the workflow, told as a story. */
export type Scenario = {
  id: string;
  /** Short name, e.g. "Already Processed". */
  title: string;
  /** The decisions taken on the way, e.g. "Is New? → false". */
  via: string;
  /** Node ids in story order (AI helpers follow the node they serve). */
  steps: string[];
  /** into[i] is the wire that brings the data to steps[i] (undefined for the start and helpers). */
  into: (ShowEdge | undefined)[];
};

const MAX_SCENARIOS = 12;
const MAX_STEPS = 60;

export function buildScenarios(w: ShowWorkflow): Scenario[] {
  const main = w.edges.filter((e) => e.kind === "main");
  const helpersOf = new Map<string, string[]>();
  const isHelper = new Set<string>();
  for (const e of w.edges) {
    if (e.kind === "main") continue;
    isHelper.add(e.from);
    helpersOf.set(e.to, [...(helpersOf.get(e.to) ?? []), e.from]);
  }
  const byId = new Map(w.nodes.map((n) => [n.id, n]));
  const rank = new Map(w.order.map((id, i) => [id, i]));
  const incoming = new Set(main.map((e) => e.to));
  const starts = w.nodes
    .filter((n) => !incoming.has(n.id) && !(isHelper.has(n.id) && !main.some((e) => e.from === n.id)))
    .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));

  const raw: { path: string[]; edges: ShowEdge[]; decisions: string[] }[] = [];
  const walk = (path: string[], edges: ShowEdge[], decisions: string[]) => {
    if (raw.length >= MAX_SCENARIOS) return;
    const here = path[path.length - 1];
    const next = path.length >= MAX_STEPS ? [] : main.filter((e) => e.from === here && !path.includes(e.to)).sort((a, b) => a.output - b.output);
    if (!next.length) {
      raw.push({ path, edges, decisions });
      return;
    }
    for (const e of next) {
      const decision = e.outputs > 1 && e.label ? [`${byId.get(here)?.name ?? "?"} → ${e.label}`] : [];
      walk([...path, e.to], [...edges, e], [...decisions, ...decision]);
    }
  };
  for (const s of starts) walk([s.id], [], []);

  const seen = new Map<string, number>();
  return raw.map((r, i) => {
    const steps: string[] = [];
    const into: (ShowEdge | undefined)[] = [];
    r.path.forEach((id, k) => {
      steps.push(id);
      into.push(k === 0 ? undefined : r.edges[k - 1]);
      for (const h of helpersOf.get(id) ?? []) {
        steps.push(h);
        into.push(undefined);
      }
    });
    const last = byId.get(r.path[r.path.length - 1])?.name ?? "End";
    const count = (seen.get(last) ?? 0) + 1;
    seen.set(last, count);
    return {
      id: `s${i}`,
      title: count > 1 ? `${last} (${count})` : last,
      via: r.decisions.join(" · "),
      steps,
      into,
    };
  });
}
