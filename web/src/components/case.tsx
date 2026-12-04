"use client";
/* eslint-disable @next/next/no-img-element -- assets are pre-sized; static export has no optimiser */

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset, type Img, type Video } from "@/lib/works";

const Chevron = ({ dir }: { dir: "l" | "r" }) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d={dir === "l" ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

/** Masonry gallery; each image opens a full-screen <dialog> lightbox with arrows, keys and swipe. */
export function Gallery({ images, title }: { images: Img[]; title: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const touch = useRef(0);

  const open = (n: number) => {
    setI(n);
    dlg.current?.showModal();
    window.__lenis?.stop();
  };
  const close = () => dlg.current?.close();
  const step = useCallback((d: number) => setI((n) => (n + d + images.length) % images.length), [images.length]);

  useEffect(() => {
    const el = dlg.current!;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const onClose = () => window.__lenis?.start();
    el.addEventListener("keydown", onKey);
    el.addEventListener("close", onClose);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("close", onClose);
    };
  }, [step]);

  const img = images[i];
  return (
    <>
      <div className="masonry">
        {images.map((m, n) => (
          <motion.button
            key={m.src}
            type="button"
            onClick={() => open(n)}
            aria-label={`Open image ${n + 1} of ${images.length}`}
            data-cursor="view"
            initial={{ opacity: 0, y: 50, clipPath: "inset(12% 0 0 0 round 12px)" }}
            whileInView={{ opacity: 1, y: 0, clipPath: "inset(0% 0 0 0 round 12px)" }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.9, delay: (n % 3) * 0.08, ease: [0.2, 0.8, 0.1, 1] }}
          >
            <img src={asset(m.sm)} width={m.w} height={m.h} alt={`${title}, piece ${n + 1}`} loading={n < 6 ? "eager" : "lazy"} decoding="async" />
          </motion.button>
        ))}
      </div>

      <dialog
        ref={dlg}
        className="lb"
        aria-label={`${title} gallery`}
        onClick={(e) => e.target === e.currentTarget && close()}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        }}
      >
        <header>
          <b>{title}</b>
          <span>
            {i + 1} / {images.length}
          </span>
          <button className="close" type="button" onClick={close} aria-label="Close gallery" autoFocus>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m3 3 10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.8" />
            </svg>
          </button>
        </header>
        <div className="stagebox" onClick={(e) => e.target === e.currentTarget && close()}>
          {img && <img key={img.src} src={asset(img.src)} width={img.w} height={img.h} alt={`${title}, piece ${i + 1}`} />}
          <button className="nav-btn prev" type="button" onClick={() => step(-1)} aria-label="Previous image">
            <Chevron dir="l" />
          </button>
          <button className="nav-btn next" type="button" onClick={() => step(1)} aria-label="Next image">
            <Chevron dir="r" />
          </button>
        </div>
      </dialog>
    </>
  );
}

/** Motion pieces with native controls; plays muted on hover as a preview. */
export function Videos({ videos }: { videos: Video[] }) {
  return (
    <div className="videos">
      {videos.map((v, n) => (
        <motion.figure
          key={v.src}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, delay: n * 0.08, ease: [0.2, 0.8, 0.1, 1] }}
        >
          <video
            src={asset(v.src)}
            poster={asset(v.poster)}
            width={v.w}
            height={v.h}
            controls
            playsInline
            preload="none"
            onPointerEnter={(e) => {
              const el = e.currentTarget;
              if (el.paused && el.currentTime === 0) {
                el.muted = true;
                el.play().catch(() => {});
              }
            }}
          />
          <figcaption>
            {v.title}
            <span>{v.duration.toFixed(0)}s</span>
          </figcaption>
        </motion.figure>
      ))}
    </div>
  );
}
