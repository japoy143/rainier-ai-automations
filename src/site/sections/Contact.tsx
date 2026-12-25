import { ArrowSquareOut, EnvelopeSimple, FilePdf, type Icon as PhIcon, GithubLogo, LinkedinLogo, WhatsappLogo } from "@phosphor-icons/react";
import { CONTACT_LINKS, type ContactLink } from "../../../lib/data";
import SectionTitle from "../SectionTitle";

const ICON: Record<ContactLink["icon"], PhIcon> = { email: EnvelopeSimple, whatsapp: WhatsappLogo, linkedin: LinkedinLogo, github: GithubLogo, resume: FilePdf };
const KIND: Record<ContactLink["icon"], string> = { email: "Email", whatsapp: "WhatsApp", linkedin: "LinkedIn", github: "GitHub", resume: "Résumé" };

export default function Contact() {
  const email = CONTACT_LINKS.find((c) => c.icon === "email");
  return (
    <section id="contact">
      <SectionTitle icon={EnvelopeSimple} title="Contact" />
      <div className="box overflow-hidden">
        <div className="border-b border-border bg-subtle p-6 md:p-8">
          <h3 className="text-2xl font-semibold">Got a process eating your team's week?</h3>
          <p className="mt-2 max-w-2xl text-base text-muted">Tell me how it works today. I'll map it out and show you which steps can run on their own.</p>
          <p className="mt-2 max-w-2xl text-base text-muted">Hiring for an AI automation or integrations role? I'm open to full-time remote roles and select freelance projects. Email is fastest.</p>
          {email && (
            <a href={email.href} className="btn-primary mt-5 h-10 px-4 text-base">
              <EnvelopeSimple size={16} /> Send an email
            </a>
          )}
        </div>
        <ul className="divide-y divide-border-muted">
          {CONTACT_LINKS.map((c) => {
            const Icon = ICON[c.icon];
            const external = !c.href.startsWith("mailto:");
            return (
              <li key={c.href}>
                <a href={c.href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle">
                  <Icon size={18} className="shrink-0 text-accent" />
                  <span className="w-20 shrink-0 text-muted">{KIND[c.icon]}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-accent group-hover:underline">{c.label.replace(/^WhatsApp:\s*/, "")}</span>
                  {external && <ArrowSquareOut size={14} className="text-muted" />}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
