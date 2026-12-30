import { useRef } from "react";
import { person, projects, type Project } from "../content";
import { asset } from "../lib/asset";
import { useProjectDeck } from "../lib/project-deck";
import "@fontsource-variable/inter";
import "@fontsource-variable/league-spartan";
import "./projects.css";

// Roles and build status confirmed by the project owner.
const projectDetails: Record<string, { role: string; status: string; title?: string }> = {
  venture: { role: "CTO & Product Engineer", status: "Public studio" },
  pandu: { role: "Frontend engineer", status: "Hackathon prototype", title: "Last-mile delivery dispatch" },
  nusakas: { role: "Co-founder & full-stack developer", status: "Hackathon build", title: "A cash book over WhatsApp" },
  riskala: { role: "End-to-end developer", status: "Hackathon concept demo", title: "Workplace conflict scenarios" },
  "rt-billing": { role: "End-to-end developer", status: "Hackathon build", title: "Neighbourhood billing" },
  photobooth: { role: "End-to-end developer", status: "Public app" },
};

const projectOrder = ["venture", "nusakas", "photobooth", "rt-billing", "pandu", "riskala"];
const panelIds = [...projectOrder, "next"];
const byId = (id: string) => projects.find((p) => p.id === id)!;

export function Projects() {
  const deck = useRef<HTMLDivElement>(null);
  useProjectDeck(deck);
  return (
    <section id="projects" aria-labelledby="projects-title" className="section projects-index">
      <div ref={deck} className="projects-deck">
        <div className="projects-stage">
          <div className="project-layer"><Heading /></div>
          {panelIds.map((id) => [
            <div key={`${id}-lead`} data-lead={id} className={`project-lead project-skin--${id}`} aria-hidden="true">
              {id === "pandu" && <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M100 20H78V48H52V30H34V62H18" /></svg>}
            </div>,
            <div key={id} data-panel={id} className={`project-layer project-panel project-skin project-skin--${id}`}><PanelBody id={id} /></div>,
          ])}
        </div>
      </div>
    </section>
  );
}

function Heading() {
  return (
    <header className="projects-heading">
      <p className="projects-eyebrow"><span aria-hidden="true">↳</span> 04 / Selected work</p>
      <h2 id="projects-title">Projects<span className="serif"> in practice.</span></h2>
      <div className="projects-intro">
        <p>From hackathon ideas to studio products.<br />Six builds, each shown in its own design system.</p>
        <a href="https://github.com/daniam-id" target="_blank" rel="noopener noreferrer">All repos on GitHub <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
    </header>
  );
}

/** One project, or the closing invitation. The parent sets the skin class. */
function PanelBody({ id }: { id: string }) {
  if (id === "next") return <NextBody />;
  const p = byId(id);
  const d = projectDetails[id];
  return (
    <article className="project-body" aria-labelledby={`project-${id}`}>
      <div className="project-copy">
        <p className="project-index">{String(projectOrder.indexOf(id) + 1).padStart(2, "0")} / {p.year}</p>
        <h3 id={`project-${id}`} tabIndex={-1}>{p.name}</h3>
        <p className="project-purpose">{d.title ?? p.what}</p>
        <p className="project-text">{p.body}</p>
        <dl className="project-facts">
          <div><dt>My role</dt><dd>{d.role}</dd></div>
          <div><dt>Status</dt><dd>{d.status}{p.note ? `. ${p.note}` : ""}</dd></div>
          <div><dt>Built with</dt><dd>{p.stack.join(", ")}</dd></div>
        </dl>
        <div className="project-links">
          {p.links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label} <span aria-hidden="true">↗</span><span className="sr-only"> for {p.name} (opens in a new tab)</span>
            </a>
          ))}
        </div>
      </div>
      <Visual project={p} />
    </article>
  );
}

function NextBody() {
  return (
    <div className="project-body project-body--next">
      <p className="project-index">Next</p>
      <h3 id="project-next" tabIndex={-1}>The next project <span className="serif">is yours.</span></h3>
      <p className="project-purpose">Tell me what you want built, or the manual task you want gone.</p>
      <div className="project-links">
        <a href={`mailto:${person.email}?subject=Project%20for%20Adam`}>Start a project <span aria-hidden="true">→</span></a>
      </div>
    </div>
  );
}

function Shot({ project }: { project: Project }) {
  const shot = project.shot!;
  const small = asset(shot.src.replace("-1200", "-640"));
  return (
    <img className="project-shot" src={small} srcSet={`${small} 640w, ${asset(shot.src)} 1200w`}
      sizes="(min-width: 1024px) 55vw, calc(100vw - 48px)" alt={shot.alt} width={1200} height={408} loading="lazy" decoding="async" />
  );
}

function Visual({ project }: { project: Project }) {
  switch (project.id) {
    case "venture":
      return <div className="project-visual"><i className="b1" /><i className="b2" /><i className="b3" /><i className="b4" /><Shot project={project} /></div>;
    case "nusakas":
      return (
        <div className="project-visual">
          <Shot project={project} />
          <div className="project-chat" lang="id">
            <p className="out">Pemasukan 150000</p>
            <p className="in">Transaksi Rp150.000 sudah dicatat.</p>
          </div>
        </div>
      );
    case "photobooth":
      return <div className="project-visual"><div className="project-frame"><Shot project={project} /></div><span className="project-strip" aria-hidden="true"><i /><i /><i /></span></div>;
    case "rt-billing":
      return <div className="project-visual"><Shot project={project} /></div>;
    case "pandu":
      return (
        <div className="project-visual" aria-hidden="true">
          <svg viewBox="0 0 600 460" fill="none">
            <g className="streets"><path d="M0 90H600M0 210H600M0 340H600M110 0V460M270 0V460M430 0V460M540 0V460" /></g>
            <path className="route" d="M540 60V90H430V210H270V340H110V400" />
            <path className="route route--alt" d="M430 210V340H270" />
            {[[540, 60], [430, 90], [270, 210], [270, 340]].map(([x, y]) => <circle key={`${x}-${y}`} className="stop" cx={x} cy={y} r="11" />)}
            <circle className="halo" cx="110" cy="400" r="30" /><circle className="end" cx="110" cy="400" r="14" />
          </svg>
        </div>
      );
    default:
      // Texture only: the levels are decorative and stand for no real assessment.
      return (
        <div className="project-visual" aria-hidden="true">
          <div className="project-heat">{Array.from({ length: 48 }, (_, i) => <i key={i} data-level={(i * 7 + Math.floor(i / 8) * 5) % 11 > 8 ? 3 : (i * 5) % 7 > 4 ? 2 : 1} />)}</div>
        </div>
      );
  }
}
