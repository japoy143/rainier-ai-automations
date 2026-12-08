import { PROFILE } from "../../../lib/data";

export default function Footer() {
  return (
    <footer className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-border-muted py-8 text-xs text-muted sm:flex-row">
      <span className="flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-md bg-primary text-[9px] font-bold text-primary-fg">RL</span>© {new Date().getFullYear()} {PROFILE.name}
      </span>
      <nav className="flex gap-4" aria-label="Footer">
        <a href="#top" className="hover:text-accent hover:underline">
          Back to top
        </a>
        <a href="#projects" className="hover:text-accent hover:underline">
          Projects
        </a>
        <a href="#contact" className="hover:text-accent hover:underline">
          Contact
        </a>
      </nav>
    </footer>
  );
}
