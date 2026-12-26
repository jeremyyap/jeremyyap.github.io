import { projects, socials } from "./projects";
import ProjectCard from "./components/ProjectCard";
import ThemeToggle from "./components/ThemeToggle";

export default function App() {
  return (
    <>
      <div className="crt" aria-hidden="true" />
      <header className="topbar">
        <a className="logo" href="/">
          JEREMYY<span>.DEV</span>
        </a>
        <ThemeToggle />
      </header>

      <main>
        <section className="hero">
          <h1 className="hero__title">
            HI, I'M <span className="nowrap">JEREMY.</span>
          </h1>
          <p className="prompt">
            &gt; welcome to my playground of small, fun things
            <span className="cursor" aria-hidden="true" />
          </p>
        </section>

        <section className="games" aria-labelledby="games-heading">
          <h2 id="games-heading" className="section-title">
            SELECT A GAME
          </h2>
          <ul className="grid">
            {projects.map((p, i) => (
              <ProjectCard key={p.url || `soon-${i}`} project={p} index={i} />
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer">
        <ul className="socials">
          {socials.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <ul className="socials">
          <li>
            <a href="/privacy/">Privacy</a>
          </li>
          <li>
            <a href="/terms/">Terms</a>
          </li>
        </ul>
        <p>© {new Date().getFullYear()} jeremyy.dev</p>
      </footer>
    </>
  );
}
