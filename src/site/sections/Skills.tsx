import { Wrench } from "@phosphor-icons/react";
import { GROUP_AREA, SKILL_GROUPS, SKILLS } from "../../../lib/data";
import { AREA_DOT } from "../nav";
import SectionTitle from "../SectionTitle";

export default function Skills() {
  return (
    <section id="skills">
      <SectionTitle icon={Wrench} title="Skills" count={SKILLS.length} desc="The tools I use in production." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SKILL_GROUPS.map((g) => {
          const skills = SKILLS.filter((s) => s.group === g);
          return (
            <div key={g} className="box">
              <h3 className="box-header justify-between py-2.5">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="size-2.5 rounded-full" style={{ background: AREA_DOT[GROUP_AREA[g]] }} />
                  {g}
                </span>
                <span className="counter">{skills.length}</span>
              </h3>
              <ul className="divide-y divide-border-muted">
                {skills.map((s) => (
                  <li key={s.name} className="px-4 py-2.5">
                    <p className="font-semibold">{s.name}</p>
                    <p className="mt-0.5 text-[13px] text-muted">{s.desc}</p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}
