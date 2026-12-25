import { AddressBook, Briefcase, ChatsCircle, DeviceMobile, FlowArrow, Globe, type Icon as PhIcon, Layout, Plugs, Robot, Signature } from "@phosphor-icons/react";
import { SERVICES } from "../../../lib/data";
import SectionTitle from "../SectionTitle";

const ICONS: PhIcon[] = [AddressBook, FlowArrow, Plugs, ChatsCircle, Signature, Robot, Globe, Layout, DeviceMobile];

export default function Services() {
  return (
    <section id="services">
      <SectionTitle icon={Briefcase} title="Services" count={SERVICES.length} desc="Automation, CRM, and document workflows from first lead to signed contract, plus the sites and apps around them." />
      <div className="box">
        <div className="box-header justify-between text-xs">
          <span className="font-semibold">{SERVICES.length} services</span>
          <a href="#contact" className="text-accent hover:underline">
            Ask about one →
          </a>
        </div>
        <ul className="divide-y divide-border-muted">
          {SERVICES.map((s, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <li key={s.title} className="flex gap-3 px-4 py-3 transition-colors hover:bg-subtle">
                <Icon size={16} className="mt-0.5 shrink-0 text-accent" />
                <div className="min-w-0">
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-0.5 text-muted">{s.desc}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
