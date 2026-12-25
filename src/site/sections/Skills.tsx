import { Wrench } from "@phosphor-icons/react";
import { GROUP_AREA, SKILL_GROUPS, SKILLS } from "../../../lib/data";
import { AREA_DOT } from "../nav";
import SectionTitle from "../SectionTitle";

export default function Skills() {
  return (
    <section id="skills">
      <SectionTitle icon={Wrench} title="Skills" count={SKILLS.length} desc="The tools I use in production." />
      <div className="grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SKILL_GROUPS.map((g) => {
          const skills = SKILLS.filter((s) => s.group === g);
          return (
            <div key={g} className="box h-full">
              <h3 className="box-header justify-between py-2.5">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="size-2.5 rounded-full" style={{ background: AREA_DOT[GROUP_AREA[g]] }} />
                  {g}
                </span>
                <span className="counter" aria-hidden="true">{skills.length}</span>
              </h3>
              <ul className="flex flex-wrap gap-1.5 px-4 py-3">
                {skills.map((s) => (
                  <li key={s.name} className="topic" title={s.desc}>
                    {s.name}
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
