"use client";
/* eslint-disable @next/next/no-img-element -- assets are pre-sized; static export has no optimiser */

import { animate, motion, useInView, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { asset, getProject, projects, totalPieces } from "@/lib/works";

const EASE = "cubic-bezier(.2,.8,.1,1)";
const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const Arrow = ({ w = 16 }: { w?: number }) => (
  <svg width={w} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M4 12 12 4M5.5 4H12v6.5" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);
export const Mark = ({ a = "#EE6C33", b = "#F2EFEA" }: { a?: string; b?: string }) => (
  <svg viewBox="0 0 34 26" aria-hidden="true">
    <path d="M1 25 9.5 1 18 25z" fill={a} />
    <path d="M15 25 23.5 4 32 25z" fill={b} />
  </svg>
);

/** Counts from 0 to `to` once it scrolls into view. */
export function Count({ to, delay = 0, suffix = "" }: { to: number; delay?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const el = ref.current;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = to + suffix;
      return;
    }
    const c = animate(0, to, { duration: 1.4, delay, ease: [0.2, 0.8, 0.1, 1], onUpdate: (v) => (el.textContent = Math.round(v) + suffix) });
    return () => c.stop();
  }, [inView, to, delay, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}

/* ───────── nav with sliding pill ───────── */
const NAV = [
  ["home", "Home"],
  ["work", "Work"],
  ["experience", "Experience"],
  ["contact", "Contact"],
] as const;

/**
 * The pill menu. In the hero it sits in place; `floating` renders a fixed copy that
 * slides down once the hero has scrolled away, so the menu is always one click away.
 */
function Nav({ floating = false }: { floating?: boolean }) {
  const navRef = useRef<HTMLElement>(null);
  const glide = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState("home");
  const [lit, setLit] = useState("home");
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!floating) return;
    const hero = document.getElementById("home");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setShown(!e.isIntersecting), { rootMargin: "-90px 0px 0px 0px" });
    io.observe(hero);
    return () => io.disconnect();
  }, [floating]);

  const place = (id: string) => {
    const a = navRef.current?.querySelector<HTMLAnchorElement>(`a[href="#${id}"]`);
    if (!a || !glide.current) return;
    glide.current.style.width = `${a.offsetWidth}px`;
    glide.current.style.transform = `translateX(${a.offsetLeft}px)`;
    setLit(id);
  };
  useEffect(() => {
    place(active);
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), {
      rootMargin: "-45% 0px -50% 0px",
    });
    NAV.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    const onResize = () => place(active);
    addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);
    return () => {
      io.disconnect();
      removeEventListener("resize", onResize);
    };
  }, [active]);

  return (
    <nav
      className={floating ? `nav nav--float${shown ? " is-shown" : ""}` : "nav"}
      aria-label={floating ? "Sections" : "Primary"}
      inert={floating && !shown}
      ref={navRef}
      onPointerLeave={() => place(active)}
      onBlur={() => place(active)}
    >
      <span className="glide" ref={glide} aria-hidden="true" />
      {NAV.map(([id, label]) => (
        <a
          key={id}
          href={`#${id}`}
          className={lit === id ? "is-lit" : undefined}
          aria-current={active === id ? "page" : undefined}
          onPointerEnter={() => place(id)}
          onFocus={() => place(id)}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}

export const FloatingNav = () => <Nav floating />;

/** Site credit, shown in the home footer and at the bottom of every case study. */
export const Credit = () => (
  <span className="credit">
    Designed and built by{" "}
    <a href="https://danial-dirar.github.io" target="_blank" rel="noopener">
      MD DANIAL DIRAR <span aria-hidden="true">↗</span>
    </a>
  </span>
);

/* ───────── hero ───────── */
const LETTERS = ["M", "I", "R", "A", "J"];

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);

  // Flashlight: the orange copy of the name shows only around the pointer.
  // With no pointer over the hero (or on touch screens) the light drifts on its own.
  useEffect(() => {
    const hero = root.current!, el = spot.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, manual = false, id = 0, alive = true;
    const io = new IntersectionObserver(([e]) => (alive = e.isIntersecting));
    io.observe(hero);
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      manual = true;
    };
    const leave = () => (manual = false);
    const loop = (t: number) => {
      id = requestAnimationFrame(loop);
      if (!alive) return;
      if (!manual) {
        const w = el.offsetWidth, h = el.offsetHeight;
        tx = w * (0.5 + 0.42 * Math.sin(t / 2900));
        ty = h * (0.5 + 0.35 * Math.sin(t / 1700));
      }
      x += (tx - x) * 0.09;
      y += (ty - y) * 0.09;
      el.style.setProperty("--sx", `${x.toFixed(1)}px`);
      el.style.setProperty("--sy", `${y.toFixed(1)}px`);
    };
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
    };
  }, []);
  const [time, setTime] = useState("--:--");
  const { scrollY } = useScroll();
  // 0.12× drift while the hero is on screen; clamped so it stops once scrolled past.
  const drift = useTransform(scrollY, [0, 1000], [0, 120]);
  const spin = useTransform(scrollY, [0, 1000], [0, 20]);
  const latest = getProject("kabbik-world-cup")!;
  const loop = latest.videos.find((v) => v.title.includes("badge")) ?? latest.videos[0];

  useEffect(() => {
    const tick = () =>
      setTime(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" }).format(new Date()));
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, []);

  useIsoLayout(() => {
    const el = root.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = () => {
      if (reduced) return setDrawn(true);
      const o = { easing: EASE, fill: "backwards" as const };
      el.querySelectorAll(".mark").forEach((m) =>
        m.querySelectorAll(".ch i").forEach((c, i) =>
          c.animate([{ transform: "translateY(105%)" }, { transform: "none" }], { ...o, duration: 1000, delay: 120 + i * 110 }),
        ),
      );
      el.querySelector(".photo")?.animate(
        [{ transform: "translateY(40px)", filter: "blur(14px)", opacity: 0 }, { transform: "none", filter: "blur(0)", opacity: 1 }],
        { ...o, duration: 1300, delay: 200 },
      );
      el.querySelector(".nav")?.animate([{ transform: "translateY(-24px)", opacity: 0 }, { transform: "none", opacity: 1 }], {
        ...o,
        duration: 800,
        delay: 350,
      });
      el.querySelectorAll("[data-in]").forEach((n, i) =>
        n.animate([{ transform: "translateY(14px)", opacity: 0 }, { transform: "none", opacity: 1 }], { ...o, duration: 800, delay: 650 + i * 55 }),
      );
      setTimeout(() => setDrawn(true), 300);
    };
    if (window.__introGo) run();
    else {
      window.addEventListener("miraj:intro", run, { once: true });
      return () => window.removeEventListener("miraj:intro", run);
    }
  }, []);

  return (
    <section className="hero" id="home" aria-labelledby="hero-title" ref={root}>
      <Nav />
      <div className="clock" data-in>
        Local time, Narayanganj
        <br />
        <b>{time}</b> <span>GMT+6</span>
      </div>
      <a className="btn hello" href="#contact" data-in>
        <span className="txt">Say hello</span>{" "}
        <span className="arr txt" aria-hidden="true">
          ↗
        </span>
        <span className="ico">
          <Arrow />
        </span>
        <span className="sr">Say hello</span>
      </a>

      <div className="stage">
        <motion.svg className={`rings${drawn ? " is-drawn" : ""}`} viewBox="0 0 1200 1200" aria-hidden="true" style={{ rotate: spin }}>
          <circle className="orbit draw" cx="600" cy="600" r="300" style={{ "--len": 1885 } as React.CSSProperties} />
          <circle className="orbit draw" cx="600" cy="600" r="420" style={{ "--len": 2639 } as React.CSSProperties} />
          <circle className="orbit orbit--o" cx="600" cy="600" r="540" />
          <g className="spin" style={{ "--t": "38s" } as React.CSSProperties}>
            <circle cx="900" cy="600" r="7" fill="#EE6C33" />
          </g>
          <g className="spin spin--rev" style={{ "--t": "64s" } as React.CSSProperties}>
            <circle cx="600" cy="180" r="5" fill="#151413" />
            <circle cx="1020" cy="600" r="3.5" fill="#151413" />
          </g>
          <g className="spin" style={{ "--t": "90s" } as React.CSSProperties}>
            <circle cx="60" cy="600" r="9" fill="none" stroke="#151413" strokeOpacity="0.5" strokeWidth="2" />
          </g>
        </motion.svg>

        <h1 className="mark" id="hero-title" aria-label="Minhaj Abedin Hasan Miraj, senior graphic designer">
          {LETTERS.map((l, i) => (
            <span className="ch" aria-hidden="true" key={i}>
              <i>{l}</i>
            </span>
          ))}
        </h1>
        <div className="mark mark--spot" aria-hidden="true" ref={spot}>
          {LETTERS.map((l, i) => (
            <span className="ch" key={i}>
              <i>{l}</i>
            </span>
          ))}
        </div>

        <div className="photo">
          <motion.div style={{ y: drift }}>
            <img
              src={asset("/img/miraj-cutout.webp")}
              srcSet={`${asset("/img/miraj-cutout-sm.webp")} 698w, ${asset("/img/miraj-cutout.webp")} 1396w`}
              sizes="(max-width:760px) 100vw, 805px"
              width={1396}
              height={1664}
              alt="Portrait of Miraj in a magenta shirt, looking to the side"
              fetchPriority="high"
            />
          </motion.div>
        </div>

        <div className="mark mark--outline" aria-hidden="true">
          {LETTERS.map((l, i) => (
            <span className="ch" key={i}>
              <i>{l}</i>
            </span>
          ))}
        </div>

        <div className="plate" data-in aria-hidden="true">
          <Mark />
          <b>SHELF TO SCREEN</b>
          <span className="burger">
            <i />
            <i />
          </span>
        </div>

        <div className="logos" data-in>
          <small>Made for</small>
          <span className="l1">Kabbik</span>
          <span className="l2">Bhoot.com</span>
          <span className="l3">Rupa</span>
          <span className="l4">Fusion</span>
        </div>
      </div>

      <div className="about" data-in>
        <div className="label">(About)</div>
        <p>
          Senior graphic designer from Narayanganj, Bangladesh. <span>Identities, campaigns, print and motion for brands people use every day.</span>
        </p>
        <a className="btn" href="#work">
          See the work <span className="arr" aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="stats" data-in>
        <div className="card-dark">
          <div className="num">
            <Count to={10} delay={0.9} />+
          </div>
          <small>Years in design</small>
          <div className="tools" role="img" aria-label="Tools: Photoshop, Illustrator, After Effects, Lightroom, Figma, Adobe XD">
            <span>Ps</span>
            <span>Ai</span>
            <span>Ae</span>
            <span>Lr</span>
            <span>Fg</span>
            <span>Xd</span>
          </div>
          <a className="bar" href="#contact">
            Get in touch <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="card-photo">
          <img src={asset("/img/miraj-portrait.webp")} alt="" />
          <header>
            <span>Portfolio</span>
            <span>2026</span>
          </header>
          <footer>
            <div className="num">
              <Count to={totalPieces} delay={1} />
            </div>
            <small>
              Pieces across
              <br />
              {projects.length} projects
            </small>
          </footer>
        </div>
      </div>

      <div className="open" data-in>
        <i>
          <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="m2.5 7.4 2.8 2.8 6.2-6.4" stroke="currentColor" strokeWidth="2" />
          </svg>
        </i>
        Open to work
      </div>
      <div className="avail" data-in>
        Available for<span>full-time and freelance</span>
      </div>

      <div className="now" data-in>
        <div className="now__head">
          <div>
            Latest<b>{latest.title}</b>
          </div>
          <span>[{latest.client}]</span>
        </div>
        <Link className="now__card" href={`/work/${latest.slug}/`} data-cursor="view">
          <video src={asset(loop.src)} poster={asset(loop.poster)} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" />
          <span className="now__go" aria-hidden="true">
            <Arrow w={14} />
          </span>
          <span className="now__meta">
            Campaign, social and motion
            <span className="track">
              <i />
            </span>
          </span>
          <span className="sr">Open the {latest.title} case study</span>
        </Link>
      </div>
    </section>
  );
}

export function Strip() {
  return (
    <div className="strip" aria-hidden="true">
      <div>
        Est <span className="g">2016</span>
      </div>
      <div className="mid">
        <span>Scroll down</span>
        <i>
          <svg viewBox="0 0 14 14" fill="none">
            <path d="M7 2v10M3 8l4 4 4-4" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </i>
      </div>
      <div className="end g">Shelf to screen</div>
    </div>
  );
}

/* ───────── statement: words fill grey → white while scrolling ───────── */
const STATEMENT =
  "I design the things people pick up and the things they scroll past: marks that hold up at any size, campaigns that stop the thumb, and print that survives the press. Ten years in, the job hasn’t changed. Make the brand easier to choose.";

export function Statement() {
  const ref = useRef<HTMLElement>(null);
  const words = STATEMENT.split(" ");
  const spans = useRef<(HTMLSpanElement | null)[]>([]);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 82%", "end 45%"] });
  const paint = (p: number) => {
    const n = words.length, edge = 3, filled = p * (n + edge);
    spans.current.forEach((w, i) => w?.style.setProperty("--f", Math.min(1, Math.max(0, (filled - i) / edge)).toFixed(3)));
  };
  useMotionValueEvent(scrollYProgress, "change", paint);
  useEffect(() => paint(scrollYProgress.get()));
  return (
    <section className="statement" aria-label="Approach" ref={ref}>
      <h2>
        {words.map((w, i) => (
          <span key={i}>
            <span className="w" ref={(el) => void (spans.current[i] = el)}>
              {w}
            </span>{" "}
          </span>
        ))}
      </h2>
      <p>
        Identity, campaigns, social, print and motion for brands in Bangladesh and beyond. <span>Open to full-time roles and freelance work.</span>
      </p>
    </section>
  );
}

/* ───────── trust panel ───────── */
const CLIENTS = ["Kabbik", "Bhoot.com", "Rupa", "Fusion Crafts", "Otithee", "Robi", "vivo", "Bashundhara"];

export function Trust() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  return (
    <section className="trust" aria-labelledby="trust-title">
      <div className="panel" ref={ref}>
        <div className="panel__copy">
          <h2 id="trust-title">
            Trusted by
            <br />
            brands people
            <br />
            use every
            <br />
            day
          </h2>
          <p>Audiobook apps, telcos, fashion, healthcare and interiors. In-house roles plus third-party work for some of Bangladesh’s biggest groups.</p>
          <span className="glass glass--a" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          </span>
          <span className="glass glass--b" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="7" cy="7" r="3" fill="currentColor" />
              <circle cx="17" cy="7" r="3" fill="currentColor" />
              <circle cx="7" cy="17" r="3" fill="currentColor" />
              <circle cx="17" cy="17" r="3" fill="#EE6C33" />
            </svg>
          </span>
        </div>
        <article className="tcard tcard--clients">
          <div className="clients">
            {CLIENTS.map((c, i) => (
              <motion.span
                key={c}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={inView ? { scale: 1, opacity: 1 } : undefined}
                transition={{ duration: 0.7, delay: i * 0.08, ease: [0.2, 0.8, 0.1, 1] }}
              >
                {c}
              </motion.span>
            ))}
          </div>
          <div className="num">
            <Count to={18} />
          </div>
          <small>Brands designed for</small>
        </article>
        <article className="tcard tcard--tools">
          <div className="num">
            <Count to={6} />
          </div>
          <small>Tools, every day</small>
          <div className="badge" aria-hidden="true">
            <svg className="txt" viewBox="0 0 150 150">
              <defs>
                <path id="circ" d="M75 75m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0" />
              </defs>
              <text textLength={370} lengthAdjust="spacing">
                <textPath href="#circ" textLength={370}>
                  Since 2016 • Identity • Print • Motion •
                </textPath>
              </text>
            </svg>
            <span className="core">
              <Mark a="#151413" />
            </span>
          </div>
          <p className="note">Photoshop, Illustrator, After Effects, Lightroom, Figma and XD. Plus video editing and print layout.</p>
        </article>
        <article className="tcard tcard--photo">
          <img src={asset("/img/miraj-portrait.webp")} alt="Miraj in a navy blazer" loading="lazy" />
          <span>Miraj, 2026</span>
        </article>
      </div>
    </section>
  );
}

/* ───────── experience ───────── */
const JOBS = [
  { yrs: "Mar 2025 – now", role: "Senior Graphic Designer", org: "Divergent Technologies Ltd.", pts: ["Lead designer for printing and packaging projects", "UI/UX design with the software development and support teams", "Social campaigns, motion ads and product videos", "Mentoring junior designers"] },
  { yrs: "May 2025 – Feb 2026", role: "Senior Graphic Designer", org: "Sunman Group", pts: ["Lead designer for printing and packaging projects", "Brand consistency across digital and print", "Social campaigns, motion ads and product videos with the marketing team"] },
  { yrs: "Jan 2024 – Apr 2025", role: "Senior Graphic Designer", org: "Promixco Group", pts: ["Packaging and print for medical and industrial products", "Social campaigns, motion ads and product videos", "Creative lead and mentor for junior designers"] },
  { yrs: "Feb 2020 – Jan 2024", role: "Senior Executive, Graphic Design", org: "Excellent Group", pts: ["Brand identity, packaging and marketing campaigns", "Digital promotional content and launch design"] },
  { yrs: "2016 – 2017", role: "Graphic Design Trainer", org: "BTEB project, Chittagong Road Technical Training Centre", pts: ["Taught design fundamentals and software to students at Sharnarpar Technical Training Center"] },
];

export function Experience() {
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number[]>([0]);
  const [past, setPast] = useState(0);
  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start 60%", "end 60%"] });
  useMotionValueEvent(scrollYProgress, "change", () => {
    const items = wrap.current?.querySelectorAll(".job");
    if (!items) return;
    let n = 0;
    items.forEach((j) => j.getBoundingClientRect().top < innerHeight * 0.6 && n++);
    setPast(n);
  });
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));

  return (
    <section className="exp" id="experience" aria-labelledby="exp-title">
      <div className="exp__intro">
        <h2 id="exp-title">
          Ten years,
          <br />
          four studios,
          <br />
          one habit:
          <br />
          ship it.
        </h2>
        <p>Started as a trainer in 2016, then senior roles leading packaging, print and campaign work. Open a role to see what it covered.</p>
        <div className="edu">
          <div>
            BSc, Computer Science and Engineering<span>Sonargaon University, 2019 to 2023</span>
          </div>
          <div>
            Diploma, Electrical Technology<span>Narayanganj Polytechnic Institute, 2013 to 2017</span>
          </div>
        </div>
      </div>
      <div className="jobs-wrap" ref={wrap}>
        <motion.span className="prog" aria-hidden="true" style={{ scaleY: scrollYProgress }} />
        <ol className="jobs">
          {JOBS.map((j, i) => {
            const isOpen = open.includes(i);
            return (
              <li key={j.org} className={`job${isOpen ? " is-open" : ""}${i < past ? " is-past" : ""}`}>
                <button aria-expanded={isOpen} aria-controls={`job-${i}`} onClick={() => toggle(i)}>
                  <span className="yrs">{j.yrs}</span>
                  <span className="role">
                    {j.role}
                    <span>{j.org}</span>
                  </span>
                  <span className="pm" aria-hidden="true" />
                </button>
                <div className="body" id={`job-${i}`}>
                  <div>
                    <ul>
                      {j.pts.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ───────── contact ───────── */
const LINES = ["Got a brand to build,", "a launch to land, or", "a role to hire for?"];

export function Contact() {
  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="label">(Contact)</div>
      {/* The trigger sits on the heading: each line starts outside its clipping box, so it can't observe itself. */}
      <motion.h2 id="contact-title" initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }}>
        {LINES.map((l, i) => (
          <span className="ln" key={l}>
            <motion.i
              variants={{ hidden: { y: "105%" }, show: { y: 0 } }}
              transition={{ duration: 1.1, delay: i * 0.12, ease: [0.2, 0.8, 0.1, 1] }}
            >
              {l}
            </motion.i>
          </span>
        ))}
      </motion.h2>
      <a className="mail" href="mailto:mdmasum91411@gmail.com">
        mdmasum91411@gmail.com{" "}
        <i aria-hidden="true">
          <Arrow w={18} />
        </i>
      </a>
      <div className="links">
        <a href="https://www.behance.net/mdmasum918" target="_blank" rel="noopener noreferrer">
          Behance <span aria-hidden="true">↗</span>
        </a>
        <a href="https://www.linkedin.com/in/minhaj-abdul-miraj-56081827a" target="_blank" rel="noopener noreferrer">
          LinkedIn <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[0, 1].map((k) => (
            <span key={k}>
              {["Identity", "Campaigns", "Print", "Motion"].map((w) => (
                <span key={w} style={{ padding: 0 }}>
                  {w}
                  <Mark a="#151413" b="#EE6C33" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <footer className="foot">
        <span>© 2026 Minhaj Abedin Hasan Miraj</span>
        <Credit />
        <a href="#home">Back to top</a>
      </footer>
    </section>
  );
}
