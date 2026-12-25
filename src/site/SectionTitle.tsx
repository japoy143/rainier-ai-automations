import type { Icon as PhIcon } from "@phosphor-icons/react";

export default function SectionTitle({ icon: Icon, title, count, desc }: { icon: PhIcon; title: string; count?: number; desc?: string }) {
  return (
    <div className="mb-4">
      <h2 className="h-section">
        <Icon size={22} className="text-accent" />
        {title}
        {count !== undefined && <span className="counter" aria-hidden="true">{count}</span>}
      </h2>
      {desc && <p className="-mt-1 text-muted">{desc}</p>}
    </div>
  );
}
