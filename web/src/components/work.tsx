"use client";
/* eslint-disable @next/next/no-img-element -- assets are pre-sized; static export has no optimiser */

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import Link from "next/link";
import { ViewTransition, useMemo, useRef, useState } from "react";
import { allVideos, asset, categories, categoryLabel, pieceCount, projects, totalPieces, type Project, type Video } from "@/lib/works";
import { Arrow } from "./home";

/* ───────── feed wall: two marquee rows of real posts ───────── */
function wallRow(slugs: string[], take: number) {
  return slugs.flatMap((s) => {
    const p = projects.find((x) => x.slug === s)!;
    return p.images.slice(0, take).map((img) => ({ img, p }));
  });
}

export function Wall() {
  const rows = useMemo(
    () => [
      { items: wallRow(["kabbik-social", "festive", "otithee"], 9), dur: "90s", rev: false },
      { items: wallRow(["bhoot-com", "kabbik-world-cup", "fusion-social", "rupa-fl7"], 7), dur: "80s", rev: true },
    ],
    [],
  );
  return (
    <section className="wall" aria-label="A wall of recent social and campaign posts">
      {rows.map((r, ri) => (
        <div key={ri} className={`wall__row${r.rev ? " wall__row--rev" : ""}`} style={{ "--dur": r.dur } as React.CSSProperties}>
          {[0, 1].map((dup) =>
            r.items.map(({ img, p }, i) => (
              <Link
                key={`${dup}-${i}`}
                href={`/work/${p.slug}/`}
                data-t={p.title}
                data-cursor="view"
                tabIndex={dup ? -1 : undefined}
                aria-hidden={dup ? true : undefined}
                style={{ aspectRatio: `${img.w} / ${img.h}` }}
              >
                <img src={asset(img.sm)} alt={dup ? "" : `${p.title}, ${p.client}`} loading="lazy" decoding="async" width={img.w} height={img.h} />
              </Link>
            )),
          )}
        </div>
      ))}
    </section>
  );
}

/* ───────── cards ───────── */
const PATTERN = [
  { cls: "card card--w", ar: "16 / 10" },
  { cls: "card", ar: "4 / 5" },
  { cls: "card", ar: "4 / 5" },
  { cls: "card card--w", ar: "16 / 10" },
  { cls: "card card--h", ar: "6 / 5" },
  { cls: "card card--h", ar: "6 / 5" },
];

// Cards rise in when they scroll into view (and again when a filter swaps them in).
const enter = {
  initial: { opacity: 0, y: 40, scale: 0.97 },
  whileInView: { opacity: 1, y: 0, scale: 1 },
  viewport: { once: true, amount: 0.15 },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.25 } },
};

function ProjectCard({ p, i }: { p: Project; i: number }) {
  const slot = PATTERN[i % PATTERN.length];
  const vid = useRef<HTMLVideoElement>(null);
  const hoverVideo = p.videos[0];
  const alt = p.images[1];
  return (
    <motion.article
      layout
      className={slot.cls}
      {...enter}
      transition={{ duration: 0.7, delay: (i % 6) * 0.06, ease: [0.2, 0.8, 0.1, 1] }}
    >
      <Link
        href={`/work/${p.slug}/`}
        data-cursor="view"
        onPointerEnter={() => vid.current?.play().catch(() => {})}
        onPointerLeave={() => vid.current?.pause()}
      >
        <div className="card__media" style={{ "--ar": slot.ar } as React.CSSProperties}>
          <ViewTransition name={`cover-${p.slug}`}>
            <img src={asset(p.cover.sm)} alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" />
          </ViewTransition>
          {hoverVideo ? (
            <video ref={vid} className="alt" src={asset(hoverVideo.src)} poster={asset(hoverVideo.poster)} muted loop playsInline preload="none" aria-hidden="true" />
          ) : alt ? (
            <img className="alt" src={asset(alt.sm)} alt="" loading="lazy" decoding="async" />
          ) : null}
          <span className="chip">{categoryLabel(p.category)}</span>
          <span className="go" aria-hidden="true">
            <Arrow w={15} />
          </span>
        </div>
        <div className="card__meta">
          <div>
            <h3>{p.title}</h3>
            <p>
              {p.client}, {p.kind.toLowerCase()}
            </p>
          </div>
          <span>{pieceCount(p)} pieces</span>
        </div>
      </Link>
    </motion.article>
  );
}

function VideoTile({ v, i }: { v: Video & { project: Project }; i: number }) {
  const vid = useRef<HTMLVideoElement>(null);
  const wide = v.w / v.h > 1.3;
  return (
    <motion.article
      layout
      className={`card vtile${wide ? " card--w" : ""}`}
      {...enter}
      transition={{ duration: 0.7, delay: (i % 6) * 0.06, ease: [0.2, 0.8, 0.1, 1] }}
    >
      <Link
        href={`/work/${v.project.slug}/`}
        data-cursor="view"
        onPointerEnter={() => vid.current?.play().catch(() => {})}
        onPointerLeave={() => vid.current?.pause()}
      >
        <div className="card__media" style={{ "--ar": wide ? "16 / 9" : `${v.w} / ${v.h}` } as React.CSSProperties}>
          <video ref={vid} src={asset(v.src)} poster={asset(v.poster)} muted loop playsInline preload="none" aria-hidden="true" />
          <span className="chip">{v.duration.toFixed(0)}s</span>
        </div>
        <div className="card__meta">
          <div>
            <h3>{v.title}</h3>
            <p>{v.project.client}</p>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

/* ───────── index with category filter ───────── */
export function WorkIndex() {
  const [cat, setCat] = useState("all");
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: projects.length, motion: allVideos.length };
    for (const k of categories) if (k.id !== "motion") c[k.id] = projects.filter((p) => p.category === k.id).length;
    return c;
  }, []);
  const tabs = [{ id: "all", label: "All" }, ...categories];
  const list = cat === "all" ? projects : projects.filter((p) => p.category === cat);

  const pick = (id: string) => {
    setCat(id);
    const top = document.getElementById("work");
    if (!top || top.getBoundingClientRect().top > -200) return;
    if (window.__lenis) window.__lenis.scrollTo(top, { offset: -10 });
    else top.scrollIntoView();
  };

  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <div className="sec-head">
        <div>
          <h2 id="work-title">
            Selected work<sup>{totalPieces}</sup>
          </h2>
          <p>Sixteen projects sorted the way he works: identity, type, campaigns, social, print and motion. Open any one for the full set.</p>
        </div>
        <a className="btn btn--light" href="https://www.behance.net/mdmasum918" target="_blank" rel="noopener noreferrer">
          More on Behance <span className="arr" aria-hidden="true">↗</span>
        </a>
      </div>

      <LayoutGroup>
        <div className="filters" role="group" aria-label="Filter work by category">
          {tabs.map((t) => (
            <button key={t.id} aria-pressed={cat === t.id} onClick={() => pick(t.id)}>
              {cat === t.id && <motion.span layoutId="pill" className="pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              {t.label} <small>{counts[t.id]}</small>
            </button>
          ))}
        </div>

        <motion.div className="grid" layout>
          <AnimatePresence mode="popLayout">
            {cat === "motion"
              ? allVideos.map((v, i) => <VideoTile key={v.src} v={v} i={i} />)
              : list.map((p, i) => <ProjectCard key={p.slug} p={p} i={i} />)}
          </AnimatePresence>
        </motion.div>
      </LayoutGroup>
    </section>
  );
}
