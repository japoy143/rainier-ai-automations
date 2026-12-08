import { ArrowCounterClockwise, FlowArrow, Pause, Play, SkipBack, SkipForward, Signpost } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_LABEL } from "./catalog";
import { buildScenarios } from "./scenarios";
import { CATEGORY_ICON } from "./style";
import type { ShowWorkflow } from "./types";
import WorkflowCanvas from "./WorkflowCanvas";

const STEP_MS = 2600;

export default function WorkflowViewer({ workflow, compact = false }: { workflow: ShowWorkflow; compact?: boolean }) {
  const scenarios = useMemo(() => buildScenarios(workflow), [workflow]);
  const [pick, setPick] = useState(0);
  const scenario = scenarios[Math.min(pick, scenarios.length - 1)];
  const steps = scenario?.steps ?? [];
  const total = steps.length;
  const [active, setActive] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const byId = new Map(workflow.nodes.map((n) => [n.id, n]));

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(
      () => {
        if (active >= total - 1) {
          setActive(total);
          setPlaying(false);
        } else setActive((a) => a + 1);
      },
      active < 0 ? 150 : STEP_MS,
    );
    return () => clearTimeout(t);
  }, [playing, active, total]);

  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-step="${Math.min(active, total - 1)}"]`);
    if (el && list && active >= 0) list.scrollTo({ top: el.offsetTop - list.offsetTop - 8, behavior: "smooth" });
  }, [active, total]);

  if (!scenario) return null;

  const go = (i: number) => {
    setPlaying(false);
    setActive(Math.max(-1, Math.min(total - 1, i)));
  };
  const toggle = () => {
    if (playing) return setPlaying(false);
    if (active >= total - 1) setActive(-1);
    setPlaying(true);
  };
  const choose = (i: number, play = true) => {
    setPick(i);
    setActive(-1);
    setPlaying(play);
  };
  const selectNode = (id: string) => {
    const here = steps.indexOf(id);
    if (here >= 0) return go(here);
    const other = scenarios.findIndex((s) => s.steps.includes(id));
    if (other >= 0) {
      setPick(other);
      setPlaying(false);
      setActive(scenarios[other].steps.indexOf(id));
    }
  };

  const finished = active >= total;
  const nextScenario = (pick + 1) % scenarios.length;

  return (
    <div className="box overflow-hidden">
      <div className="box-header flex-wrap justify-between gap-y-2 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FlowArrow size={18} className="shrink-0 text-accent" />
          <span className="truncate font-semibold">{workflow.title}</span>
          <span className="label">{workflow.nodes.length} steps</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className="btn-icon" onClick={() => go(active - 1)} disabled={active <= 0} aria-label="Previous step">
            <SkipBack size={14} />
          </button>
          <button type="button" className="btn-icon" onClick={() => go(active + 1)} disabled={active >= total - 1} aria-label="Next step">
            <SkipForward size={14} />
          </button>
          <button type="button" className="btn-icon" onClick={() => go(-1)} disabled={active < 0} aria-label="Start over">
            <ArrowCounterClockwise size={14} />
          </button>
          <button type="button" onClick={toggle} className="btn-primary min-w-[118px]">
            {playing ? <Pause size={14} weight="fill" /> : <Play size={14} weight="fill" />}
            {playing ? "Pause" : finished ? "Replay" : active >= 0 ? "Continue" : "Play story"}
          </button>
        </div>
      </div>

      {scenarios.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto border-b border-border px-4 py-2" role="tablist" aria-label="Scenarios">
          <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-muted">
            <Signpost size={14} /> What if…
          </span>
          {scenarios.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === pick}
              onClick={() => choose(i)}
              title={s.via || undefined}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${i === pick ? "border-accent bg-accent-subtle font-semibold text-accent" : "border-border text-fg hover:bg-neutral"}`}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_320px]">
        <WorkflowCanvas workflow={workflow} scenario={scenario} active={active} onSelectNode={selectNode} className={compact ? "h-[360px] sm:h-[440px]" : "h-[380px] sm:h-[500px]"} />

        <aside className="flex max-h-[500px] flex-col border-t border-border lg:border-t-0 lg:border-l">
          <div className="border-b border-border px-4 py-3">
            <p className="text-xs font-semibold text-muted">How it works</p>
            {workflow.summary && <p className="mt-1.5 text-[13px] leading-relaxed">{workflow.summary}</p>}
            {scenarios.length > 1 && (
              <p className="mt-2 text-xs text-muted">
                Path: <span className="font-semibold text-accent">{scenario.title}</span>
                {scenario.via && <> · {scenario.via}</>}
              </p>
            )}
          </div>
          <ol ref={listRef} className="relative flex-1 overflow-y-auto py-2">
            {steps.map((id, i) => {
              const n = byId.get(id);
              if (!n) return null;
              const Icon = CATEGORY_ICON[n.category];
              const open = i === active;
              const passed = i < active;
              return (
                <li key={id} data-step={i} className="relative">
                  {i < total - 1 && <span className={`absolute top-8 bottom-0 left-[27px] w-px ${passed ? "bg-accent" : "bg-border"}`} />}
                  <button type="button" onClick={() => go(i)} className={`relative flex w-full items-start gap-3 px-4 py-2 text-left transition-colors hover:bg-neutral ${open ? "bg-neutral" : ""}`}>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold transition-colors ${open || passed ? "border-accent bg-accent text-primary-fg" : "border-border bg-canvas text-muted"}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-[13px] ${open ? "font-semibold" : ""}`}>{n.name}</span>
                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted">
                          <Icon size={12} /> {CATEGORY_LABEL[n.category]}
                        </span>
                      </span>
                      <span className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                        <span className="overflow-hidden">
                          <span className="mt-1 block text-[13px] leading-relaxed text-muted">{n.explain}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                  {open && workflow.showConfig && n.params && Object.keys(n.params).length > 0 && (
                    <details className="mx-4 mb-2 ml-13 rounded-md border border-border bg-subtle">
                      <summary className="cursor-pointer px-3 py-1.5 font-mono text-[11px] text-muted">Configuration</summary>
                      <pre className="max-h-56 overflow-auto px-3 pb-3 font-mono text-[11px] leading-relaxed text-muted">{JSON.stringify(n.params, null, 2)}</pre>
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
          {finished && (
            <div className="border-t border-border bg-accent-subtle px-4 py-3 text-[13px]">
              <p className="font-semibold">That's the “{scenario.title}” path.</p>
              {scenarios.length > 1 && (
                <button type="button" onClick={() => choose(nextScenario)} className="mt-1 text-accent hover:underline">
                  Next: what if “{scenarios[nextScenario].title}”? →
                </button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
