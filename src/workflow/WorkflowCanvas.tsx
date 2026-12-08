import { CornersOut, MagnifyingGlassMinus, MagnifyingGlassPlus } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Scenario } from "./scenarios";
import { CATEGORY_ICON } from "./style";
import type { ShowEdge, ShowWorkflow } from "./types";

const W = 196;
const H = 56;
const SX = 1.25; // spread n8n's tight grid a little so wires have room
const SY = 1.1;
const PAD = 48;
const BUBBLE_ROOM = 120; // space above the top row for captions
/** Below this many screen pixels per diagram unit, zoom in and follow the story. */
const MIN_SCALE = 0.62;

type Props = {
  workflow: ShowWorkflow;
  scenario: Scenario;
  /** Index into scenario.steps: -1 = not started, steps.length = finished. */
  active: number;
  onSelectNode: (id: string) => void;
  className?: string;
};

type Pos = { x: number; y: number };
type View = { k: number; x: number; y: number };

function edgePath(e: ShowEdge, a: Pos, b: Pos) {
  if (e.kind !== "main") {
    const x1 = a.x + W / 2;
    const y1 = a.y;
    const x2 = b.x + W / 2;
    const y2 = b.y + H;
    const dy = Math.max(40, Math.abs(y1 - y2) / 2);
    return `M${x1},${y1} C${x1},${y1 - dy} ${x2},${y2 + dy} ${x2},${y2}`;
  }
  const x1 = a.x + W;
  const y1 = a.y + (H * (e.output + 1)) / (e.outputs + 1);
  const x2 = b.x;
  const y2 = b.y + H / 2;
  if (x2 < x1 + 20) {
    const below = Math.max(a.y, b.y) + H + 70;
    return `M${x1},${y1} C${x1 + 90},${y1} ${x1 + 90},${below} ${(x1 + x2) / 2},${below} S${x2 - 90},${y2} ${x2},${y2}`;
  }
  const dx = Math.max(50, (x2 - x1) / 2);
  return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
}

function midpoint(d: string) {
  const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return { x: (nums[0] + nums[nums.length - 2]) / 2, y: (nums[1] + nums[nums.length - 1]) / 2 };
}

/** The data packet: travels once along a wire when it mounts. */
function Packet({ d }: { d: string }) {
  const ref = useRef<SVGAnimateMotionElement>(null);
  useEffect(() => {
    ref.current?.beginElement();
  }, []);
  return (
    <g>
      <circle r={11} className="fill-accent opacity-20" />
      <circle r={6} className="fill-accent" />
      <circle r={2.5} className="fill-canvas" />
      <animateMotion ref={ref} dur="0.9s" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" path={d} />
    </g>
  );
}

export default function WorkflowCanvas({ workflow, scenario, active, onSelectNode, className = "" }: Props) {
  const { nodes, edges } = workflow;
  const notes = useMemo(() => (workflow.showNotes ? workflow.notes : []), [workflow.showNotes, workflow.notes]);
  const { steps, into } = scenario;
  const svgRef = useRef<SVGSVGElement>(null);
  /** A view the visitor chose by dragging or zooming; cleared when the story moves. */
  const [manual, setManual] = useState<View | null>(null);
  const key = `${scenario.id}:${active}`;
  const [lastKey, setLastKey] = useState(key);
  if (lastKey !== key) {
    setLastKey(key);
    setManual(null);
  }
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pos = useMemo(() => {
    const m = new Map<string, Pos>();
    for (const n of nodes) m.set(n.id, { x: n.x * SX, y: n.y * SY });
    return m;
  }, [nodes]);

  const box = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const p of pos.values()) {
      xs.push(p.x, p.x + W);
      ys.push(p.y, p.y + H);
    }
    for (const n of notes) {
      xs.push(n.x * SX, n.x * SX + n.w);
      ys.push(n.y * SY, n.y * SY + n.h);
    }
    const minX = Math.min(...xs) - PAD;
    const minY = Math.min(...ys) - PAD - BUBBLE_ROOM;
    return { x: minX, y: minY, w: Math.max(...xs) + PAD - minX, h: Math.max(...ys) + PAD + 40 - minY };
  }, [pos, notes]);

  const playing = active >= 0 && active < steps.length;
  const activeId = playing ? steps[active] : undefined;

  // Camera: if the whole diagram is too small to read, zoom in and follow the story.
  const auto = useMemo<View>(() => {
    const identity = { k: 1, x: 0, y: 0 };
    if (!size.w || !size.h) return identity;
    const fit = Math.min(size.w / box.w, size.h / box.h);
    if (fit >= MIN_SCALE || active >= steps.length) return identity;
    const k = MIN_SCALE / fit;
    const p = pos.get(playing ? steps[active] : steps[0]);
    if (!p) return identity;
    const visibleW = size.w / (fit * k);
    const target = playing ? { x: p.x + W / 2, y: p.y - 20 } : { x: p.x - 40 + visibleW / 2, y: p.y + H / 2 };
    return { k, x: box.x + box.w / 2 - k * target.x, y: box.y + box.h / 2 - k * target.y };
  }, [active, playing, size, box, pos, steps]);
  const view = manual ?? auto;

  const stepOf = new Map(steps.map((id, i) => [id, i]));
  const pathEdges = new Map<ShowEdge, number>();
  into.forEach((e, i) => {
    if (e) pathEdges.set(e, i);
  });
  const helperEdge = (e: ShowEdge) => e.kind !== "main" && stepOf.has(e.from) && stepOf.has(e.to);

  const zoom = (f: number) => {
    const k = Math.min(3, Math.max(0.4, view.k * f));
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    setManual({ k, x: cx - ((cx - view.x) * k) / view.k, y: cy - ((cy - view.y) * k) / view.k });
  };
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest("[data-node]")) return;
    drag.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const scale = svgRef.current?.getScreenCTM()?.a ?? 1;
    const d = drag.current;
    setManual({ k: view.k, x: d.x + (e.clientX - d.px) / scale, y: d.y + (e.clientY - d.py) / scale });
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };

  const activeNode = activeId ? nodes.find((n) => n.id === activeId) : undefined;
  const activePos = activeId ? pos.get(activeId) : undefined;

  return (
    <div className={`relative overflow-hidden bg-subtle dot-grid ${className}`}>
      <div className="absolute inset-x-0 top-0 z-10 h-0.5 bg-border-muted">
        <div className="h-full bg-accent transition-all duration-700" style={{ width: `${(Math.max(0, Math.min(active + 1, steps.length)) / steps.length) * 100}%` }} />
      </div>
      <svg
        ref={svgRef}
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        role="img"
        aria-label={`Diagram of the ${workflow.title} workflow`}
      >
        <g
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
            transformOrigin: "0 0",
            transition: dragging ? "none" : "transform .8s cubic-bezier(.2,.7,.2,1)",
          }}
        >
          {notes.map((n) => (
            <foreignObject key={n.id} x={n.x * SX} y={n.y * SY} width={n.w} height={n.h}>
              <div className="h-full w-full overflow-hidden rounded-md border border-dashed border-border bg-canvas/60 p-3 text-[11px] leading-relaxed whitespace-pre-line text-muted">{n.text}</div>
            </foreignObject>
          ))}

          {edges.map((e, i) => {
            const a = pos.get(e.from);
            const b = pos.get(e.to);
            if (!a || !b) return null;
            const d = edgePath(e, a, b);
            const at = pathEdges.get(e);
            const onPath = at !== undefined || helperEdge(e);
            const travelled = at !== undefined ? at <= active : helperEdge(e) && (stepOf.get(e.from) ?? 99) <= active;
            const arriving = at !== undefined && at === active;
            const attach = e.kind !== "main";
            const mid = e.label ? midpoint(d) : null;
            return (
              <g key={i} style={{ opacity: onPath ? 1 : 0.25, transition: "opacity .4s" }}>
                <path d={d} fill="none" strokeWidth={2} strokeDasharray={attach ? "5 5" : undefined} className={travelled ? "stroke-accent" : "stroke-border"} style={{ transition: "stroke .4s" }} />
                {onPath && !travelled && !attach && <path d={d} fill="none" strokeWidth={2} className="wire-flow stroke-accent opacity-40" />}
                {arriving && <Packet key={`${scenario.id}-${active}`} d={d} />}
                {mid && (
                  <foreignObject x={mid.x - 34} y={mid.y - 11} width={68} height={22}>
                    <div className="flex h-full items-center justify-center">
                      <span className={`rounded-full border px-2 font-mono text-[10px] leading-[18px] ${onPath ? "border-accent/50 bg-accent-subtle text-accent" : "border-border bg-canvas text-muted"}`}>{e.label}</span>
                    </div>
                  </foreignObject>
                )}
              </g>
            );
          })}

          {nodes.map((n) => {
            const p = pos.get(n.id)!;
            const i = stepOf.get(n.id);
            const onPath = i !== undefined;
            const isActive = n.id === activeId;
            const visited = onPath && i <= active;
            const Icon = CATEGORY_ICON[n.category];
            return (
              <foreignObject key={n.id} x={p.x - 10} y={p.y - 10} width={W + 20} height={H + 20}>
                <button
                  type="button"
                  data-node
                  onClick={() => onSelectNode(n.id)}
                  title={n.explain}
                  className={`relative m-2.5 flex h-[56px] w-[196px] items-center gap-2.5 rounded-lg border bg-canvas px-3 text-left transition duration-500 hover:border-muted ${isActive ? "border-accent ring-4 ring-accent/20" : visited ? "border-accent/50" : "border-border"}`}
                  style={{ opacity: onPath ? (n.disabled ? 0.5 : 1) : 0.3, boxShadow: "var(--shadow)" }}
                >
                  <span className={`grid size-8 shrink-0 place-items-center rounded-md transition-colors ${visited ? "bg-accent text-primary-fg" : "bg-accent-subtle text-accent"}`}>
                    <Icon size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-fg">{n.name}</span>
                    <span className="block truncate text-[11px] text-muted">{n.label}</span>
                  </span>
                  {onPath && (
                    <span className={`absolute -top-2 -right-2 grid size-5 place-items-center rounded-full border font-mono text-[10px] font-semibold ${visited ? "border-accent bg-accent text-primary-fg" : "border-border bg-canvas text-muted"}`}>{i + 1}</span>
                  )}
                </button>
              </foreignObject>
            );
          })}

          {activeNode && activePos && (
            <foreignObject key={activeNode.id} x={activePos.x - 42} y={activePos.y - 128} width={W + 84} height={118}>
              <div className="bubble-in flex h-full flex-col items-center justify-end">
                <div className="rounded-lg bg-fg px-3 py-2 text-[12px] leading-snug text-canvas shadow-lg">
                  <span className="line-clamp-4">{activeNode.explain}</span>
                </div>
                <span className="-mt-px h-0 w-0 border-x-[7px] border-t-[7px] border-x-transparent border-t-fg" />
              </div>
            </foreignObject>
          )}
        </g>
      </svg>

      <div className="absolute right-3 bottom-3 flex overflow-hidden rounded-md border border-border bg-canvas" style={{ boxShadow: "var(--shadow)" }}>
        <button type="button" onClick={() => zoom(1.25)} className="p-1.5 text-muted hover:bg-neutral hover:text-fg" aria-label="Zoom in">
          <MagnifyingGlassPlus size={16} />
        </button>
        <button type="button" onClick={() => zoom(0.8)} className="border-x border-border p-1.5 text-muted hover:bg-neutral hover:text-fg" aria-label="Zoom out">
          <MagnifyingGlassMinus size={16} />
        </button>
        <button type="button" onClick={() => setManual({ k: 1, x: 0, y: 0 })} className="p-1.5 text-muted hover:bg-neutral hover:text-fg" aria-label="Show the whole workflow">
          <CornersOut size={16} />
        </button>
      </div>
    </div>
  );
}
