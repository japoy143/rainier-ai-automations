import { Briefcase, ClockCounterClockwise, GraduationCap, Laptop } from "@phosphor-icons/react";
import { EXPERIENCE } from "../../../lib/data";
import SectionTitle from "../SectionTitle";

const ICONS = [Briefcase, Laptop, GraduationCap];

export default function Experience() {
  return (
    <section id="experience">
      <SectionTitle icon={ClockCounterClockwise} title="Experience" />
      <ol className="relative ml-4 border-l-2 border-border-muted">
        {EXPERIENCE.map((e, i) => {
          const Icon = ICONS[i] ?? Briefcase;
          return (
            <li key={e.role} className="relative pb-8 pl-8 last:pb-0">
              <span className={`absolute top-0 -left-[17px] grid size-8 place-items-center rounded-full border-2 border-canvas ${i === 0 ? "bg-primary text-primary-fg" : "bg-subtle text-muted"}`}>
                <Icon size={14} />
              </span>
              <div className="box p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-base font-semibold">
                    {e.role} <span className="font-normal text-muted">· {e.company}</span>
                  </h3>
                  {e.period && <span className="label">{e.period}</span>}
                </div>
                {e.desc && <p className="mt-2 leading-relaxed text-muted">{e.desc}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
