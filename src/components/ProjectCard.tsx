import type { Project } from "../projects";
import PixelSprite, { playableSprites } from "./PixelSprite";

const ACCENTS = ["pink", "cyan", "yellow", "green"] as const;

export default function ProjectCard({ project, index }: { project: Project; index: number }) {
  const accent = ACCENTS[index % ACCENTS.length];
  const { title, blurb, tag, url } = project;

  if (!url) {
    return (
      <li className={`card card--soon accent-${accent}`}>
        <PixelSprite name="mystery" />
        <span className="card__tag">{tag || "SOON"}</span>
        <h3 className="card__title">???</h3>
        <p className="card__blurb">{blurb}</p>
        <span className="card__play card__play--disabled">&gt; COMING SOON</span>
      </li>
    );
  }

  const external = /^https?:\/\//.test(url);
  return (
    <li className={`card accent-${accent}`}>
      <PixelSprite name={playableSprites[index % playableSprites.length]} />
      <span className="card__tag">{tag}</span>
      <h3 className="card__title">{title}</h3>
      <p className="card__blurb">{blurb}</p>
      <a
        className="card__play"
        href={url}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        &gt; PLAY<span className="visually-hidden"> {title}</span>
      </a>
    </li>
  );
}
