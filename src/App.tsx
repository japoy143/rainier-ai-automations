import { lazy, Suspense, useCallback, useMemo, useState } from "react";
import { mergeProjects } from "../lib/data";
import Header from "./site/Header";
import { navEntries } from "./site/nav";
import About from "./site/sections/About";
import Contact from "./site/sections/Contact";
import Experience from "./site/sections/Experience";
import Footer from "./site/sections/Footer";
import Overview from "./site/sections/Overview";
import Projects from "./site/sections/Projects";
import Services from "./site/sections/Services";
import Skills from "./site/sections/Skills";
import Workflows from "./site/sections/Workflows";
import Sidebar from "./site/Sidebar";
import { useActiveSection } from "./site/useActiveSection";
import { useManagedProjects, useWorkflows } from "./workflow/useWorkflows";

const AdminPage = lazy(() => import("./admin/AdminPage"));

function Portfolio() {
  const workflows = useWorkflows();
  const managed = useManagedProjects();
  const projects = useMemo(() => mergeProjects(managed), [managed]);
  const has = workflows.length > 0;
  const entries = useMemo(() => navEntries(has), [has]);
  const active = useActiveSection(entries.map((e) => e.id));
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);

  return (
    <>
      <Header entries={entries} projects={projects} onMenu={() => setMenu(true)} />
      <div className="flex">
        <Sidebar entries={entries} projects={projects} active={active} open={menu} onClose={closeMenu} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[1100px] space-y-14 px-4 py-8 md:px-8 lg:py-10">
            <Overview projectCount={projects.length} />
            <About />
            <Services />
            {has && <Workflows workflows={workflows} projects={projects} />}
            <Projects workflows={workflows} projects={projects} />
            <Skills />
            <Experience />
            <Contact />
          </div>
          <div className="mx-auto max-w-[1100px] px-4 md:px-8">
            <Footer />
          </div>
        </main>
      </div>
    </>
  );
}

export default function App() {
  const path = window.location.pathname.slice(import.meta.env.BASE_URL.length).replace(/\/$/, "");
  if (path === "admin") {
    return (
      <Suspense fallback={null}>
        <AdminPage />
      </Suspense>
    );
  }
  return <Portfolio />;
}
