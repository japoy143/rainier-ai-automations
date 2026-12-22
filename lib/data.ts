// TODO: these screenshots aren't in this repo yet. Copy them to
// src/assets/projects/, then restore the imports and the `image:` lines on the
// three projects below. (Vite turns an image import into its URL string.)
// import citecode from "../src/assets/projects/citecode.png";
// import wordy from "../src/assets/projects/wordy.png";
// import doc from "../src/assets/projects/doc.png";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type Link = { label: string; href: string };

export type SkillGroup =
  | "Automation Platforms"
  | "CRM"
  | "AI & Voice"
  | "Integrations & Documents"
  | "Languages & Scraping"
  | "Web & Mobile";

export type Skill = { name: string; desc: string; group: SkillGroup };

/** Colour-coded work area used for the card file's tabs and tags. */
export type Area = "Automation" | "CRM" | "AI & Voice" | "Build";

export const AREAS: Area[] = ["Automation", "CRM", "AI & Voice", "Build"];

/** Which area colour each skill group is filed under. */
export const GROUP_AREA: Record<SkillGroup, Area> = {
  "Automation Platforms": "Automation",
  "Integrations & Documents": "Automation",
  CRM: "CRM",
  "AI & Voice": "AI & Voice",
  "Languages & Scraping": "Build",
  "Web & Mobile": "Build",
};

export const SKILL_GROUPS: SkillGroup[] = [
  "Automation Platforms",
  "CRM",
  "AI & Voice",
  "Integrations & Documents",
  "Languages & Scraping",
  "Web & Mobile",
];

export function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export type AutomationSkill = { title: string; desc: string };

export type Project = {
  title: string;
  area: Area;
  /** Client or context; empty for personal projects. */
  client: string;
  /** What was built. */
  summary: string;
  /** What changed for the business. Add real numbers when available. */
  outcome: string;
  tools: string[];
  /** Imported screenshot URL (see the TODO at the top); omit when there is none. */
  image?: string;
  links?: Link[];
  /**
   * Measured results, shown as figures on the project. Use real numbers only;
   * omit when there are none. Example:
   * metrics: [
   *   { value: "12 hrs", label: "admin time saved per week" },
   *   { value: "3 min", label: "from signed form to sent contract" },
   * ],
   */
  metrics?: Metric[];
};

export type Metric = { value: string; label: string };

/** A project stored outside lib/data.ts (admin-created, in Neon or public/projects.json). */
export type SavedProject = Project & { slug: string };

/** A project as shown on the site: built-in ones from PROJECTS plus admin-created ones. */
export type SiteProject = SavedProject & { managed?: boolean };

export type Service = { title: string; desc: string };

export type Experience = {
  role: string;
  company: string;
  period: string;
  desc: string;
};

export type ContactLink = Link & { icon: "email" | "whatsapp" | "linkedin" };

/** `to` is the id of a section on the single page, e.g. "#about". */
export type NavItem = { label: string; to: string };

/* ------------------------------------------------------------------ */
/* Profile                                                             */
/* ------------------------------------------------------------------ */

export const PROFILE = {
  name: "Rainier Lesondato",
  title: "Automation Developer",
  headline:
    "Automation Developer building n8n and Make.com workflows, Zoho CRM integrations, and Vapi AI voice agents.",
  summary:
    "I connect CRMs, e-signature, and messaging through REST APIs and webhooks to automate lead-to-contract operations end to end. I also build web and mobile apps with Next.js, React, Supabase, and Flutter.",
};

/* ------------------------------------------------------------------ */
/* Skills                                                              */
/* ------------------------------------------------------------------ */

export const SKILLS: Skill[] = [
  // Automation platforms
  {
    name: "n8n",
    group: "Automation Platforms",
    desc: "Building multi-step workflows that connect tools, REST APIs, and webhooks, with JavaScript Code nodes for custom logic.",
  },
  {
    name: "Make.com",
    group: "Automation Platforms",
    desc: "Building webhook-driven scenarios in Make.com (formerly Integromat), including PDF generation, filling, and merging.",
  },
  {
    name: "Zapier",
    group: "Automation Platforms",
    desc: "Connecting apps and automating repetitive tasks without custom code.",
  },

  // CRM
  {
    name: "Zoho CRM",
    group: "CRM",
    desc: "Customizing Zoho CRM workflows, writing Deluge functions, and automating business processes.",
  },
  {
    name: "GoHighLevel (GHL)",
    group: "CRM",
    desc: "Setting up CRM pipelines and funnel automations for lead management and follow-ups.",
  },
  {
    name: "Tape CRM",
    group: "CRM",
    desc: "Managing and optimizing Tape CRM automations to keep data flowing between systems.",
  },

  // AI & voice
  {
    name: "Vapi",
    group: "AI & Voice",
    desc: "Building AI voice agents that qualify leads and connect to CRMs and automated workflows.",
  },
  {
    name: "Twilio",
    group: "AI & Voice",
    desc: "Building SMS and voice workflows, including automated bridge calls, via the Twilio API.",
  },

  // Integrations & documents
  {
    name: "WhatsApp",
    group: "Integrations & Documents",
    desc: "Automating WhatsApp alerts and client messaging with OpenWA and n8n.",
  },
  {
    name: "DocuSign",
    group: "Integrations & Documents",
    desc: "Sending generated contracts for e-signature as part of document workflows.",
  },
  {
    name: "Zoho Sign",
    group: "Integrations & Documents",
    desc: "Automating e-signature steps inside Zoho CRM document workflows.",
  },
  {
    name: "Square",
    group: "Integrations & Documents",
    desc: "Integrating Square payment processing into applications.",
  },
  {
    name: "Excel",
    group: "Integrations & Documents",
    desc: "Cleaning lead data: stripping HTML and standardizing phone numbers and emails.",
  },

  // Languages & scraping
  {
    name: "JavaScript",
    group: "Languages & Scraping",
    desc: "Writing custom automation logic and validating and transforming JSON data before it reaches APIs.",
  },
  {
    name: "Python",
    group: "Languages & Scraping",
    desc: "Writing scripts for automation, data processing, and backend tasks.",
  },
  {
    name: "Playwright",
    group: "Languages & Scraping",
    desc: "Browser automation and web scraping with screenshot audit trails.",
  },

  // Web & mobile
  {
    name: "Next.js",
    group: "Web & Mobile",
    desc: "Building responsive websites with a content management system clients can edit.",
  },
  {
    name: "React",
    group: "Web & Mobile",
    desc: "Building reusable, component-based interfaces.",
  },
  {
    name: "TypeScript",
    group: "Web & Mobile",
    desc: "Writing type-safe web applications.",
  },
  {
    name: "Tailwind CSS",
    group: "Web & Mobile",
    desc: "Styling responsive, user-friendly interfaces.",
  },
  {
    name: "HTML & CSS",
    group: "Web & Mobile",
    desc: "Building semantic, accessible, responsive page structures.",
  },
  {
    name: "Supabase",
    group: "Web & Mobile",
    desc: "Databases, authentication, and offline sync for web and mobile apps.",
  },
  {
    name: "Flutter",
    group: "Web & Mobile",
    desc: "Building cross-platform mobile apps in Dart, with offline storage in Hive.",
  },
];

/** Derived from SKILLS so tool spellings can't drift. */
export const TOOLS: string[] = SKILLS.map((s) => s.name);

export const AUTOMATION_SKILLS: AutomationSkill[] = [
  {
    title: "Workflow Automation",
    desc: "Design and maintain end-to-end n8n and Make.com workflows for document generation, data population, and API integrations.",
  },
  {
    title: "API & Webhook Integrations",
    desc: "Connect CRMs, e-signature, telephony, and messaging tools through REST APIs and webhooks.",
  },
  {
    title: "Process Optimization",
    desc: "Audit business workflows to improve reliability, cut manual steps, and keep data in sync across connected systems.",
  },
  {
    title: "Data Cleaning & Validation",
    desc: "Validate, transform, and standardize data in JavaScript, and remove duplicates, invalid entries, and stray HTML.",
  },
  {
    title: "Web Scraping & Monitoring",
    desc: "Build Playwright scraping pipelines that collect, monitor, and report on data, with screenshots for auditing.",
  },
  {
    title: "Software Development",
    desc: "Build responsive web and mobile apps that integrate REST APIs, databases, authentication, and automation services.",
  },
];

export const ADMIN_SKILLS: string[] = [
  "CRM Management",
  "Data Entry",
  "Formatting & Sorting Data",
  "File Organization & Cloud Management",
  "Online Research & Report Generation",
  "Campaigns",
];

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

const SLEEPY_OAK = "Sleepy Oak System LLC (Real Estate)";

export const PROJECTS: Project[] = [
  {
    title: "Lead-to-Contract Automation",
    area: "Automation",
    client: SLEEPY_OAK,
    summary:
      "Built an n8n workflow that pulls client and property data from Tape CRM, fills contract templates, and generates documents for e-signature.",
    outcome:
      "Cut manual admin work across lead processing and contract generation, speeding up the contract workflow.",
    tools: ["n8n", "Tape CRM", "Make.com", "DocuSign"],
  },
  {
    title: "AI Voice Lead Qualification",
    area: "AI & Voice",
    client: SLEEPY_OAK,
    summary:
      "Deployed a Vapi AI voice agent that calls new CRM leads to qualify them, gather signup details, and identify their needs before handoff.",
    outcome:
      "Replaced manual first-touch outreach with consistent automated qualification, logging structured lead data in the CRM.",
    tools: ["Vapi", "Tape CRM", "n8n"],
  },
  {
    title: "Bridge Call Automation",
    area: "AI & Voice",
    client: SLEEPY_OAK,
    summary:
      "Built an n8n and Twilio workflow that bridges the assigned admin and client into a call shortly before each scheduled meeting.",
    outcome:
      "Removed manual meeting coordination, improving response times and the meeting experience.",
    tools: ["Twilio", "n8n", "Tape CRM"],
  },
  {
    title: "WhatsApp Notification Integration",
    area: "Automation",
    client: SLEEPY_OAK,
    summary:
      "Integrated WhatsApp (via OpenWA and n8n) into internal workflows to alert admins to key events and send clients timely updates.",
    outcome:
      "Replaced manual follow-ups with automated alerts, so admins and clients get important updates on time.",
    tools: ["WhatsApp", "OpenWA", "n8n"],
  },
  {
    title: "Contract Records Monitoring",
    area: "Automation",
    client: SLEEPY_OAK,
    summary:
      "Built a Playwright and n8n workflow that periodically scrapes contract records, detects new or updated entries, and screenshots them as an audit trail.",
    outcome:
      "Replaced manual record checks with automated monitoring and a reliable change history for verification.",
    tools: ["Playwright", "n8n"],
  },
  {
    title: "Tape-to-Zoho CRM Migration",
    area: "CRM",
    client: SLEEPY_OAK,
    summary:
      "Led the migration from Tape CRM to Zoho CRM, rebuilding lead management, contract generation, and e-signature automations while preserving existing business logic.",
    outcome:
      "Moved core CRM operations to Zoho CRM, improving workflow reliability and cutting manual effort in document generation and signing.",
    tools: ["Zoho CRM", "Deluge", "Zoho Sign", "Tape CRM", "n8n", "JavaScript"],
  },
  {
    title: "Eye Hospital Website & CMS",
    area: "Build",
    client: "DMSAT Eye Foundation",
    summary:
      "Built a responsive Next.js website for an eye hospital, with a content management system that lets staff update text and images without a developer.",
    outcome:
      "Gave the client full control of site updates, removing the need for developer support.",
    tools: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase"],
    // image: doc,
    links: [
      { label: "View site", href: "https://www.dmsateyefoundation.com/" },
    ],
  },
  {
    title: "Student QR Attendance System",
    area: "Build",
    client: "Freelance client",
    summary:
      "Built a Flutter app that lets event organizers verify student attendance by scanning QR codes, caching data offline and syncing to Supabase when back online.",
    outcome:
      "Replaced manual attendance records with fast QR check-ins and reliable data collection, even offline.",
    tools: ["Flutter", "Dart", "Hive", "Supabase"],
    // image: citecode,
    links: [
      { label: "View on GitHub", href: "https://github.com/japoy143/qr-app" },
    ],
  },
  {
    title: "Wordywoodpicker",
    area: "Build",
    client: "Capstone Project",
    summary:
      "Built an educational word game where players guess computer terms from randomized letters across three difficulty categories.",
    outcome:
      "Gave students an engaging way to learn and reinforce computer terminology.",
    tools: ["Flutter", "Dart", "Hive"],
    // image: wordy,
    links: [
      {
        label: "View on GitHub",
        href: "https://github.com/japoy143/Wordywoodpicker_app",
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Services                                                            */
/* ------------------------------------------------------------------ */

export const SERVICES: Service[] = [
  {
    title: "CRM Setup & Automation",
    desc: "Zoho CRM, GoHighLevel, or Tape CRM configuration: pipeline stages, contact fields, team permissions, and automation rules built around how your team sells.",
  },
  {
    title: "Workflow Automation",
    desc: "End-to-end n8n and Make.com workflows for lead routing, follow-up sequences, task creation, and notifications.",
  },
  {
    title: "API & Webhook Integrations",
    desc: "Integrations between your CRM, communication tools, and document systems, so data flows without manual entry.",
  },
  {
    title: "Communication Automation",
    desc: "Automated WhatsApp, SMS (Twilio), and AI voice (Vapi) follow-ups, triggered by pipeline events.",
  },
  {
    title: "Document Automation",
    desc: "Contract and document generation from CRM data, with e-signature through Zoho Sign or DocuSign.",
  },
  {
    title: "AI Voice Agents",
    desc: "Vapi voice agents that qualify leads, answer common questions, and log results in your CRM, 24/7.",
  },
  {
    title: "Website Development",
    desc: "Responsive React and Next.js websites built for speed, SEO, and lead generation.",
  },
  {
    title: "Landing Pages & Funnels",
    desc: "Landing pages and sales funnels that capture leads and trigger automated follow-ups.",
  },
  {
    title: "Mobile Development",
    desc: "Cross-platform Flutter apps with API integrations, offline sync, and CRM connectivity, built around your business workflows.",
  },
];

/* ------------------------------------------------------------------ */
/* Experience                                                          */
/* ------------------------------------------------------------------ */

export const EXPERIENCE: Experience[] = [
  {
    role: "Automation Developer",
    company: SLEEPY_OAK,
    period: "2025 – 2026 (18 Months)",
    desc: "Design and maintain n8n and Make.com automations for a real estate team: lead-to-contract document generation, Vapi voice qualification, Twilio bridge calls, and WhatsApp alerts. Led the Tape-to-Zoho CRM migration and write JavaScript to validate data before it hits webhooks.",
  },
  {
    role: "Freelance Developer",
    company: "Freelance",
    period: "2023 – 2024",
    desc: "Built custom websites and mobile apps for local clients, including a Next.js hospital site with a CMS and an offline-first Flutter attendance app.",
  },
  {
    role: "Administrative Assistant Intern",
    company: "Internship",
    period: "2023",
    desc: "Managed data entry and formatting, created graphics, organized documents, and helped clients with forms and admin tasks.",
  },
];

/* ------------------------------------------------------------------ */
/* Contact, navigation, tags                                           */
/* ------------------------------------------------------------------ */

export const CONTACT_LINKS: ContactLink[] = [
  {
    icon: "email",
    label: "rainierlesondatoii@gmail.com",
    href: "mailto:rainierlesondatoii@gmail.com",
  },
  {
    icon: "whatsapp",
    label: "WhatsApp: +63 981 791 4480",
    href: "https://wa.me/639817914480",
  },
  {
    icon: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/rainierlesondato/",
  },
];

export const NAV_ITEMS: NavItem[] = [
  { label: "About", to: "#about" },
  { label: "Services", to: "#services" },
  { label: "Projects", to: "#projects" },
  { label: "Skills", to: "#skills" },
  { label: "Experience", to: "#experience" },
  { label: "Contact", to: "#contact" },
];

export const TAGS: string[] = [
  "Workflow Automation",
  "API & Webhook Integrations",
  "CRM Automation",
  "AI Voice Agents",
  "Document Automation",
  "Data Cleaning",
];

export function getProject(slug: string) {
  return PROJECTS.find((p) => slugify(p.title) === slug);
}

/** The hand-written PROJECTS with their slug, ready to merge with admin-created projects. */
export function staticProjects(): SavedProject[] {
  return PROJECTS.map((p) => ({ ...p, slug: slugify(p.title) }));
}

/** Built-in projects plus admin-created ones (a stored duplicate of a built-in slug is ignored). */
export function mergeProjects(stored: SavedProject[]): SiteProject[] {
  const base = staticProjects();
  const taken = new Set(base.map((p) => p.slug));
  return [...base, ...stored.filter((p) => !taken.has(p.slug)).map((p) => ({ ...p, managed: true }))];
}
