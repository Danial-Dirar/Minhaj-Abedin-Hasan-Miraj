/* eslint-disable @next/next/no-img-element -- assets are pre-sized; static export has no optimiser */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { Gallery, Videos } from "@/components/case";
import { Credit } from "@/components/home";
import { asset, categoryLabel, getProject, nextProject, pieceCount, projects } from "@/lib/works";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: p.title, description: p.summary } : {};
}

/** Break a title into at most two balanced lines for the rising headline. */
function lines(title: string) {
  const w = title.split(" ");
  if (w.length < 3) return [title];
  const mid = Math.ceil(w.length / 2);
  return [w.slice(0, mid).join(" "), w.slice(mid).join(" ")];
}

export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const next = nextProject(p.slug);
  const gallery = p.images.slice(1);

  return (
    <>
      <div className="cs-top">
        <Link className="cs-back" href="/#work">
          <i>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M13 8H3m4-4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </i>
          All work
        </Link>
        <Link className="btn" href="/#contact">
          Say hello <span className="arr" aria-hidden="true">↗</span>
        </Link>
      </div>

      <section className="cs-hero" aria-labelledby="cs-title">
        <h1 id="cs-title">
          {lines(p.title).map((l, i) => (
            <span className="ln" key={l}>
              <i style={{ animationDelay: `${0.1 + i * 0.12}s` }}>{l}</i>
            </span>
          ))}
        </h1>
        <div className="cs-row">
          <dl className="cs-meta">
            <div>
              <dt>Client</dt>
              <dd>{p.client}</dd>
            </div>
            <div>
              <dt>Work</dt>
              <dd>{p.kind}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{categoryLabel(p.category)}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>
                {p.year}, {pieceCount(p)} pieces
              </dd>
            </div>
          </dl>
          <p className="cs-summary">{p.summary}</p>
        </div>
        <figure className="cs-cover">
          <ViewTransition name={`cover-${p.slug}`}>
            <img src={asset(p.cover.src)} width={p.cover.w} height={p.cover.h} alt={`${p.title}, key visual`} fetchPriority="high" />
          </ViewTransition>
        </figure>
      </section>

      <section className="cs-body" aria-label="Project pieces">
        {p.videos.length > 0 && (
          <>
            <h2>
              Motion <small>{p.videos.length}</small>
            </h2>
            <Videos videos={p.videos} />
          </>
        )}
        {gallery.length > 0 && (
          <>
            <h2>
              The set <small>{gallery.length}</small>
            </h2>
            <Gallery images={gallery} title={p.title} />
          </>
        )}
      </section>

      <Link className="cs-next" href={`/work/${next.slug}/`} data-cursor="view">
        <div>
          <small>Next project</small>
          <h2>{next.title}</h2>
        </div>
        <div className="thumb">
          <img src={asset(next.cover.sm)} alt="" loading="lazy" />
        </div>
      </Link>
      <footer className="cs-foot">
        <span>© 2026 Minhaj Abedin Hasan Miraj</span>
        <Credit />
      </footer>
    </>
  );
}
