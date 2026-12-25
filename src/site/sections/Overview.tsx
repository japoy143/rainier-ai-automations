import {
  BookOpenText,
  DownloadSimple,
  EnvelopeSimple,
  GithubLogo,
  LinkedinLogo,
  MapPin,
} from "@phosphor-icons/react";
import {
  CONTACT_LINKS,
  EXPERIENCE,
  PROFILE,
  SKILLS,
  TAGS,
} from "../../../lib/data";
import me from "../../me.jpg";
import { HANDLE } from "../nav";
import RunPreview from "../RunPreview";

const months = EXPERIENCE[0]?.period.match(/(\d+)\+?\s*months?/i)?.[1];
const email = CONTACT_LINKS.find((c) => c.icon === "email");
const linkedin = CONTACT_LINKS.find((c) => c.icon === "linkedin");
const github = CONTACT_LINKS.find((c) => c.icon === "github");
const handle = HANDLE;

export default function Overview({ projectCount }: { projectCount: number }) {
  const [lead, ...rest] = PROFILE.summary.split(/(?<=\.)\s+/);
  const firstName = PROFILE.name.split(" ")[0];

  return (
    <section
      id="top"
      className="grid gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr]"
    >
      {/* Profile column */}
      <div>
        <div className="flex items-center gap-4 md:block">
          <div className="relative w-20 shrink-0 rounded-full bg-border p-px md:w-full">
            <img
              src={me}
              alt={`Portrait of ${PROFILE.name}`}
              width={800}
              height={800}
              className="aspect-square w-full rounded-full object-cover"
            />
          </div>
          <div className="md:mt-4">
            <h1 className="text-2xl leading-tight font-semibold">
              {PROFILE.name}
            </h1>
            <p className="text-base text-muted">{PROFILE.title}</p>
            <p className="text-xs text-muted">{PROFILE.stack}</p>
          </div>
        </div>
        <p className="mt-4 text-base">{PROFILE.headline}</p>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted">
          <span className="mt-1 size-2 shrink-0 rounded-full bg-fg" />
          {PROFILE.availability}
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
          <MapPin size={13} className="shrink-0" />
          {PROFILE.location}
        </p>
        <div className="mt-4 grid gap-2">
          <a href="#contact" className="btn-primary w-full">
            Get in Touch
          </a>
          <a
            href={PROFILE.resumeHref}
            target="_blank"
            rel="noreferrer"
            className="btn w-full"
          >
            <DownloadSimple size={15} /> Download Résumé
          </a>
        </div>
        <div className="mt-3 flex items-center gap-2">
          {email && (
            <a
              href={email.href}
              className="btn h-8 flex-1 justify-center text-xs"
            >
              <EnvelopeSimple size={14} /> Email
            </a>
          )}
          {linkedin && (
            <a
              href={linkedin.href}
              target="_blank"
              rel="noreferrer"
              className="btn-icon"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <LinkedinLogo size={16} />
            </a>
          )}
          {github && (
            <a
              href={github.href}
              target="_blank"
              rel="noreferrer"
              className="btn-icon"
              aria-label="GitHub"
              title="GitHub"
            >
              <GithubLogo size={16} />
            </a>
          )}
        </div>
        <p className="mt-4 border-t border-border-muted pt-3 text-xs text-muted">
          <strong className="text-fg">{projectCount}</strong> projects ·{" "}
          <strong className="text-fg">{SKILLS.length}</strong> tools
          {months && (
            <>
              {" "}
              · <strong className="text-fg">{months}+</strong> months
              experience
            </>
          )}
        </p>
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
            <h2 className="border-b border-border-muted pb-2 text-[2em] leading-tight font-semibold">
              Hi, I&apos;m {firstName}
            </h2>
            <p className="text-base leading-relaxed">{lead}</p>
            {rest.length > 0 && (
              <p className="text-base leading-relaxed text-muted">
                {rest.join(" ")}
              </p>
            )}
            <h3 className="pt-2 text-lg font-semibold">
              What a typical build looks like
            </h3>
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
