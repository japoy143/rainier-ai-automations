import { BookOpenText, Briefcase, Clock, EnvelopeSimple, Folders, Wrench, LinkedinLogo } from "@phosphor-icons/react";
import { CONTACT_LINKS, EXPERIENCE, PROFILE, PROJECTS, SKILLS, TAGS } from "../../../lib/data";
import me from "../../me.jpg";
import { HANDLE } from "../nav";
import RunPreview from "../RunPreview";

const months = EXPERIENCE[0]?.period.match(/\((\d+) months?\)/i)?.[1];
const email = CONTACT_LINKS.find((c) => c.icon === "email");
const linkedin = CONTACT_LINKS.find((c) => c.icon === "linkedin");
const handle = HANDLE;

export default function Overview() {
  const firstName = PROFILE.name.split(" ")[0];
  const [lead, ...rest] = PROFILE.summary.split(/(?<=\.)\s+/);
  const current = EXPERIENCE[0];

  return (
    <section id="top" className="grid gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr]">
      {/* Profile column */}
      <div>
        <div className="flex items-center gap-4 md:block">
          <div className="relative w-20 shrink-0 rounded-full bg-border p-px md:w-full">
            <img src={me} alt={`Portrait of ${PROFILE.name}`} width={800} height={800} className="aspect-square w-full rounded-full object-cover" />
            <span className="absolute bottom-[8%] left-[78%] hidden items-center gap-1.5 rounded-full border border-border bg-canvas px-2.5 py-1 text-xs whitespace-nowrap shadow-sm md:flex" title="Status">
              <span className="size-2 rounded-full bg-fg" /> Open to projects
            </span>
          </div>
          <div className="md:mt-4">
            <h1 className="text-2xl leading-tight font-semibold">{PROFILE.name}</h1>
            <p className="text-xl font-light text-muted">{handle}</p>
          </div>
        </div>
        <p className="mt-4 text-base">{PROFILE.headline}</p>
        <a href="#contact" className="btn mt-4 w-full">
          Contact me
        </a>
        <ul className="mt-4 space-y-1.5 text-sm">
          {current && (
            <li className="flex items-start gap-2">
              <Briefcase size={16} className="mt-0.5 shrink-0 text-muted" />
              <span>
                {current.role} · <span className="text-muted">{current.company}</span>
              </span>
            </li>
          )}
          {email && (
            <li className="flex items-center gap-2">
              <EnvelopeSimple size={16} className="shrink-0 text-muted" />
              <a href={email.href} className="truncate hover:text-accent hover:underline">
                {email.label}
              </a>
            </li>
          )}
          {linkedin && (
            <li className="flex items-center gap-2">
              <LinkedinLogo size={16} className="shrink-0 text-muted" />
              <a href={linkedin.href} target="_blank" rel="noreferrer" className="truncate hover:text-accent hover:underline">
                in/{handle}
              </a>
            </li>
          )}
        </ul>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-border-muted pt-4 text-sm text-muted">
          <span className="flex items-center gap-1.5">
            <Folders size={16} /> <strong className="text-fg">{PROJECTS.length}</strong> projects
          </span>
          <span className="flex items-center gap-1.5">
            <Wrench size={16} /> <strong className="text-fg">{SKILLS.length}</strong> tools
          </span>
          {months && (
            <span className="flex items-center gap-1.5">
              <Clock size={16} /> <strong className="text-fg">{months}</strong> months in automation
            </span>
          )}
        </div>
      </div>

      {/* README */}
      <div className="min-w-0">
        <div className="box overflow-hidden">
          <div className="box-header rounded-none py-2.5 text-xs">
            <BookOpenText size={14} className="text-muted" />
            <span className="font-mono">
              <span className="text-muted">{handle} /</span> README.md
            </span>
          </div>
          <div className="space-y-4 p-6 md:p-8">
            <h2 className="border-b border-border-muted pb-2 text-[2em] leading-tight font-semibold">Hi, I'm {firstName}</h2>
            <p className="text-base leading-relaxed">{lead}</p>
            {rest.length > 0 && <p className="text-base leading-relaxed text-muted">{rest.join(" ")}</p>}
            <h3 className="pt-2 text-lg font-semibold">What a typical build looks like</h3>
            <RunPreview />
            <h3 className="pt-2 text-lg font-semibold">Focus areas</h3>
            <ul className="flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <li key={t}>
                  <span className="topic">{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
