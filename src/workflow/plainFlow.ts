import { buildScenarios } from "./scenarios";
import type { FlowStep, ShowNode, ShowWorkflow } from "./types";

/** Node labels that only move or tidy data; left out of the automatic plain-language flow. */
const PLUMBING = new Set([
  "Edit fields",
  "Remove duplicates",
  "Limit",
  "Aggregate",
  "Split out",
  "Sort",
  "Wait",
  "No-op",
  "Loop",
  "Merge",
]);

/** Turns any workflow into a short plain-language flow when no hand-written one is saved. */
function autoFlow(w: ShowWorkflow): FlowStep[] {
  const byId = new Map(w.nodes.map((n) => [n.id, n]));
  const main = w.edges.filter((e) => e.kind === "main");
  const attachedOnly = new Set(
    w.nodes.filter((n) => !main.some((e) => e.from === n.id || e.to === n.id)).map((n) => n.id),
  );
  const scenarios = buildScenarios(w);
  const path = scenarios
    .map((s) => s.steps.filter((id) => !attachedOnly.has(id)).map((id) => byId.get(id)).filter((n): n is ShowNode => !!n))
    .sort((a, b) => b.length - a.length)[0];
  if (!path?.length) return [];

  const triggers = path.filter((n) => n.category === "trigger");
  const realTrigger = triggers.find((n) => n.label !== "Manual start") ?? triggers[0];

  const start: FlowStep[] = realTrigger
    ? [
        {
          title: realTrigger.name,
          detail: triggers.length > 1 ? `${realTrigger.explain} Other triggers: ${triggers.filter((n) => n !== realTrigger).map((n) => n.name).join(", ")}.` : realTrigger.explain,
        },
      ]
    : [];

  const steps = path.filter((n) => n.category !== "trigger" && !PLUMBING.has(n.label));
  // Keep at most 3 middle steps, keeping the first and last.
  const picked = steps.length <= 3 ? steps : [steps[0], steps[Math.floor((steps.length - 1) / 2)], steps[steps.length - 1]];
  const middle = [...new Set(picked)].map<FlowStep>((n) => ({ title: n.name, detail: n.explain }));

  return [...start, ...middle];
}

/** The plain-language “At a glance” stages: the saved flow if there is one, otherwise one built from the nodes. */
export function buildPlainFlow(w: ShowWorkflow): FlowStep[] {
  const saved = (w.flow ?? [])
    .map((s) => ({ title: s.title?.trim() ?? "", detail: s.detail?.trim() ?? "" }))
    .filter((s) => s.title || s.detail);
  return saved.length ? saved : autoFlow(w);
}
