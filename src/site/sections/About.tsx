import { Binoculars, BookOpenText, Broom, Code, Gauge, Globe, type Icon as PhIcon, WebhooksLogo } from "@phosphor-icons/react";
import { ADMIN_SKILLS, AUTOMATION_SKILLS } from "../../../lib/data";
import SectionTitle from "../SectionTitle";

const ICONS: PhIcon[] = [Gauge, WebhooksLogo, Globe, Broom, Binoculars, Code];

export default function About() {
  return (
    <section id="about">
      <SectionTitle icon={BookOpenText} title="About" desc="What I do day to day." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {AUTOMATION_SKILLS.map((s, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <li key={s.title} className="box p-4">
              <span className="grid size-9 place-items-center rounded-lg bg-accent-subtle text-accent">
                <Icon size={20} />
              </span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-muted">{s.desc}</p>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold text-muted">Also handy with</span>
        {ADMIN_SKILLS.map((s) => (
          <span key={s} className="label">
            {s}
          </span>
        ))}
      </div>
    </section>
  );
}
