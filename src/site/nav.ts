import { BookOpenText, Briefcase, ClockCounterClockwise, EnvelopeSimple, FlowArrow, Folders, House, type Icon, Wrench } from "@phosphor-icons/react";
import { CONTACT_LINKS, NAV_ITEMS, PROFILE, slugify, type Area } from "../../lib/data";

/** Username shown in the header and profile, taken from the LinkedIn URL. */
export const HANDLE =
  CONTACT_LINKS.find((c) => c.icon === "linkedin")?.href.match(/\/in\/([^/]+)/)?.[1] ?? PROFILE.name.toLowerCase().replace(/\s+/g, "");

export type NavEntry = { id: string; label: string; icon: Icon };

const ICONS: Record<string, Icon> = {
  about: BookOpenText,
  services: Briefcase,
  projects: Folders,
  skills: Wrench,
  experience: ClockCounterClockwise,
  contact: EnvelopeSimple,
};

/** Sidebar entries: an overview first, then NAV_ITEMS, with Workflows before Projects when there are any. */
export function navEntries(hasWorkflows: boolean): NavEntry[] {
  const items: NavEntry[] = [{ id: "top", label: "Overview", icon: House }];
  for (const n of NAV_ITEMS) {
    const id = n.to.replace(/^#/, "");
    if (id === "projects" && hasWorkflows) items.push({ id: "workflows", label: "Workflows", icon: FlowArrow });
    items.push({ id, label: n.label, icon: ICONS[id] ?? BookOpenText });
  }
  return items;
}

export const projectAnchor = (title: string) => `project-${slugify(title)}`;

/** Monochrome dot shades for the work areas (theme-aware CSS variables). */
export const AREA_DOT: Record<Area, string> = {
  Automation: "var(--fg)",
  CRM: "var(--dot-2)",
  "AI & Voice": "var(--dot-3)",
  Build: "var(--dot-4)",
};
