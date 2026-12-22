import {
  CheckCircle,
  FileText,
  Phone,
  Signature,
  UserPlus,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";

/** The lead-to-contract story from the projects, as a looping animation. */
const STEPS = [
  { icon: UserPlus, label: "New lead" },
  { icon: Phone, label: "AI call (Vapi)" },
  { icon: CheckCircle, label: "CRM" },
  { icon: FileText, label: "Contract" },
  { icon: Signature, label: "Signed" },
];

export default function RunPreview() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const t = setInterval(
      () => setAt((a) => (a + 1) % (STEPS.length + 1)),
      1200,
    );
    return () => clearInterval(t);
  }, []);

  return (
    <div className="box overflow-hidden">
      <div className="flex items-center justify-between border-b border-border bg-subtle px-3 py-2 text-xs">
        <span className="font-mono text-muted">lead → contract</span>
        <span className="text-muted">
          {at < STEPS.length ? STEPS[at].label : "Lead to signed contract"}
        </span>
      </div>
      <ol className="flex flex-wrap items-center gap-y-2 bg-subtle p-3 dot-grid">
        {STEPS.map((s, i) => {
          const lit = i <= at;
          const Icon = s.icon;
          return (
            <li key={s.label} className="flex items-center">
              <span
                className={`flex h-8 items-center gap-1.5 rounded-md border bg-canvas px-2.5 text-xs font-medium transition duration-500 ${i === at ? "border-accent ring-2 ring-accent/20" : lit ? "border-accent/50" : "border-border text-muted"}`}
              >
                <Icon size={15} className={lit ? "text-accent" : ""} />
                {s.label}
              </span>
              {i < STEPS.length - 1 && (
                <span
                  className={`h-0.5 w-4 transition-colors duration-500 sm:w-6 ${i < at ? "bg-accent" : "bg-border"}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
