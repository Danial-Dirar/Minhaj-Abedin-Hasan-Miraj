"use client";

import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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

const scrollToY = (y: number, immediate = false) => {
  if (window.__lenis) window.__lenis.scrollTo(y, { immediate, duration: 1.2 });
  else window.scrollTo({ top: y, behavior: immediate ? "instant" : "smooth" });
};

/**
 * Floating back button, bottom left.
 * Home: after a jump through the menu (or any in-page link) it returns to where you were;
 *       with nothing to undo it becomes "Top" once you have scrolled down.
 * Case study: goes back to the exact spot in the work grid you came from.
 */
export function BackButton() {
  const path = usePathname();
  const router = useRouter();
  const isHome = path === "/";
  const stack = useRef<number[]>([]);
  const [mode, setMode] = useState<"none" | "back" | "top">("none");
  const [lifted, setLifted] = useState(false);

  // At the very bottom, rise above the footer line so it never covers the copyright.
  useEffect(() => {
    const check = () => setLifted(innerHeight + scrollY > document.documentElement.scrollHeight - 80);
    addEventListener("scroll", check, { passive: true });
    const id = requestAnimationFrame(check);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("scroll", check);
    };
  }, [path]);

  useEffect(() => {
    if (!isHome) return;
    stack.current = [];
    const update = () => setMode(stack.current.length ? "back" : scrollY > 900 ? "top" : "none");
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest("a");
      const href = a?.getAttribute("href") ?? "";
      if (href.startsWith("/work/")) {
        // Leaving for a case study: remember where we were.
        try {
          sessionStorage.setItem("home-y", String(Math.round(scrollY)));
        } catch {}
        return;
      }
      if (!href.startsWith("#") || a?.closest(".backbtn")) return;
      const el = document.getElementById(href.slice(1));
      if (!el) return;
      const target = el.getBoundingClientRect().top + scrollY;
      if (Math.abs(target - scrollY) > 400) {
        stack.current.push(scrollY);
        update();
      }
    };
    document.addEventListener("click", onClick, true);
    addEventListener("scroll", update, { passive: true });
    const id = requestAnimationFrame(() => {
      // Returning from a case study via the back button: restore the grid position.
      try {
        const y = sessionStorage.getItem("home-restore");
        if (y) {
          sessionStorage.removeItem("home-restore");
          // Lenis still holds the previous page's height after client navigation: re-measure,
          // jump, and try once more after images and the grid have laid out.
          const target = Number(y);
          const jump = () => {
            window.__lenis?.resize();
            scrollToY(target, true);
          };
          jump();
          setTimeout(() => Math.abs(scrollY - target) > 40 && jump(), 350);
        }
      } catch {}
      update();
    });
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("click", onClick, true);
      removeEventListener("scroll", update);
    };
  }, [isHome]);

  const current = isHome ? mode : "back";
  const go = () => {
    if (!isHome) {
      let y: string | null = null;
      try {
        y = sessionStorage.getItem("home-y");
        if (y) sessionStorage.setItem("home-restore", y);
      } catch {}
      if (y) router.push("/");
      else router.push("/#work");
      return;
    }
    const y = stack.current.pop();
    scrollToY(y ?? 0);
    setMode(stack.current.length ? "back" : "none");
  };

  const up = current === "top";
  const label = up ? "Top" : "Back";
  return (
    <button
      type="button"
      className={`backbtn${current !== "none" ? " is-shown" : ""}${lifted ? " is-lifted" : ""}`}
      onClick={go}
      aria-label={up ? "Back to top" : isHome ? "Back to where you were" : "Back to the work"}
      inert={current === "none"}
    >
      <span className="backbtn__ico" aria-hidden="true">
        {[0, 1].map((k) => (
          <svg key={k} viewBox="0 0 16 16" fill="none" style={up ? { rotate: "90deg" } : undefined}>
            <path d="M13 8H3m4-4L3 8l4 4" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        ))}
      </span>
      <span className="backbtn__lbl" aria-hidden="true">
        {label}
      </span>
    </button>
  );
}
