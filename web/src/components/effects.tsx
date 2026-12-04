"use client";

import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { useEffect, useRef } from "react";

/** framer-motion follows the visitor's reduced-motion setting everywhere. */
export function Motion({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

declare global {
  interface Window {
    __introGo?: boolean;
    __lenis?: Lenis;
  }
}

const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fire the hero intro: removes the pre-paint hiding class and notifies listeners. */
function go() {
  window.__introGo = true;
  document.documentElement.classList.remove("hero-pending");
  window.dispatchEvent(new Event("miraj:intro"));
}

export function SmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    window.__lenis = lenis;
    let id = 0;
    const raf = (t: number) => {
      lenis.raf(t);
      id = requestAnimationFrame(raf);
    };
    id = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(id);
      lenis.destroy();
      window.__lenis = undefined;
    };
  }, []);
  return null;
}

/** Counter + curtain, once per browser session. Then starts the hero intro. */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const hide = () => document.documentElement.classList.add("no-loader");
  const count = useRef<HTMLElement>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = !!sessionStorage.getItem("seen");
      sessionStorage.setItem("seen", "1");
    } catch {}
    const rec = new URLSearchParams(location.search).get("rec") === "1";
    if (seen || rec || reduced()) {
      hide();
      go();
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const D = 1100;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / D);
      const e = 1 - (1 - p) ** 2;
      if (count.current) count.current.textContent = String(Math.round(e * 100)).padStart(3, "0");
      if (bar.current) bar.current.style.transform = `scaleX(${e})`;
      if (p < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      root.current
        ?.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 100% 0)" }], {
          duration: 800,
          easing: "cubic-bezier(.7,0,.2,1)",
          fill: "forwards",
        })
        .finished.then(hide);
      setTimeout(go, 280);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="loader" ref={root} aria-hidden="true">
      <div className="loader__inner">
        <div className="loader__count">
          <b ref={count}>000</b>
          <span>%</span>
        </div>
        <div className="loader__bar">
          <i ref={bar} style={{ transform: "scaleX(0)" }} />
        </div>
        <div className="loader__name">Minhaj Abedin Hasan Miraj, graphic designer</div>
      </div>
    </div>
  );
}

/** Orange ring that trails the pointer; grows over links and shows "View" over work. */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(pointer:fine)").matches || reduced()) return;
    const el = ring.current!;
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, id = 0;
    const classify = (t: Element | null) => {
      const view = !!t?.closest("[data-cursor='view']");
      el.classList.toggle("is-view", view);
      el.classList.toggle("is-big", !view && !!t?.closest("a,button"));
    };
    const move = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      el.classList.add("is-on");
      classify(e.target as Element);
    };
    // Scrolling moves content under a still pointer, so re-check what it is over.
    const onScroll = () => classify(document.elementFromPoint(mx, my));
    addEventListener("scroll", onScroll, { passive: true });
    const leave = () => el.classList.remove("is-on");
    const loop = () => {
      rx += (mx - rx) * 0.25;
      ry += (my - ry) * 0.25;
      el.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      id = requestAnimationFrame(loop);
    };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    id = requestAnimationFrame(loop);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(id);
    };
  }, []);
  return (
    <div className="ring-cursor" ref={ring} aria-hidden="true">
      <span>View</span>
    </div>
  );
}
