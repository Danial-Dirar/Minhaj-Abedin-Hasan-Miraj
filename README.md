<a href="https://minhaj-miraj.vercel.app">
  <img src=".github/readme/banner.jpg" alt="Miraj portfolio: the hero on desktop and a case study on a phone" width="100%">
</a>

<p align="center">
  <a href="https://minhaj-miraj.vercel.app"><img src="https://img.shields.io/badge/live-minhaj--miraj.vercel.app-EE6C33?style=for-the-badge&logo=vercel&logoColor=white" alt="Live site"></a>
  <img src="https://img.shields.io/badge/Next.js-16-1C1B1A?style=for-the-badge&logo=nextdotjs&logoColor=F2EFEA" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-1C1B1A?style=for-the-badge&logo=react&logoColor=F2EFEA" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-1C1B1A?style=for-the-badge&logo=typescript&logoColor=F2EFEA" alt="TypeScript">
  <img src="https://img.shields.io/badge/Tailwind-v4-1C1B1A?style=for-the-badge&logo=tailwindcss&logoColor=F2EFEA" alt="Tailwind CSS v4">
  <img src="https://img.shields.io/badge/Framer_Motion-1C1B1A?style=for-the-badge&logo=framer&logoColor=F2EFEA" alt="Framer Motion">
</p>

<p align="center">
  The portfolio of <b>Minhaj Abedin Hasan Miraj</b>, a senior graphic designer from Narayanganj, Bangladesh.<br>
  159 pieces across 16 projects: identity, typography, campaigns, social, print and motion.
</p>

<p align="center"><a href="https://minhaj-miraj.vercel.app"><b>Open the site ↗</b></a></p>

<br>

## The flashlight

The name in the hero is set tone-on-tone, a shade darker than the paper. An orange copy of it sits on top, masked to a soft circle that follows the cursor, so the name lights up wherever you look. On phones the light drifts on its own.

<img src=".github/readme/flashlight.gif" alt="Moving the cursor across the hero lights up each letter of MIRAJ in orange" width="100%">

## A walk through the site

<table>
  <tr>
    <td width="50%"><img src=".github/readme/s-hero.jpg" alt="Hero"><br><sub><b>Hero.</b> Cutout portrait between the name and its outline, orbit rings, live Narayanganj clock, and his latest campaign playing in the corner card.</sub></td>
    <td width="50%"><img src=".github/readme/s-statement.jpg" alt="Statement"><br><sub><b>Statement.</b> Every word fills from grey to white as you scroll, with a three-word soft edge.</sub></td>
  </tr>
  <tr>
    <td><img src=".github/readme/s-wall.jpg" alt="Feed wall"><br><sub><b>Feed wall.</b> Two rows of real posts drift in opposite directions and pause under the cursor.</sub></td>
    <td><img src=".github/readme/s-work.jpg" alt="Work index"><br><sub><b>Work index.</b> Hovering a card wipes in a second piece (or plays its video), and the cursor becomes a "View" disc.</sub></td>
  </tr>
  <tr>
    <td><img src=".github/readme/s-motion.jpg" alt="Motion filter"><br><sub><b>Motion.</b> All 11 videos in one place, previewing on hover.</sub></td>
    <td><img src=".github/readme/s-trust.jpg" alt="Trust panel"><br><sub><b>Trust panel.</b> Counters and client chips animate in when the panel arrives.</sub></td>
  </tr>
  <tr>
    <td><img src=".github/readme/s-experience.jpg" alt="Experience"><br><sub><b>Experience.</b> A timeline whose orange line fills as you read; each role opens to show what it covered.</sub></td>
    <td><img src=".github/readme/s-contact.jpg" alt="Contact"><br><sub><b>Contact.</b> Lines rise out of their masks; the page ends on the same grey paper it started with.</sub></td>
  </tr>
  <tr>
    <td><img src=".github/readme/s-case.jpg" alt="Case study"><br><sub><b>Case study.</b> The cover morphs from the grid card into the page with a View Transition.</sub></td>
    <td><img src=".github/readme/s-lightbox.jpg" alt="Lightbox"><br><sub><b>Lightbox.</b> Arrow keys, swipe and Esc; the gallery behind is a masonry of the full set.</sub></td>
  </tr>
</table>

### Sorting the work

Sixteen projects in six categories. The pill glides between filters and the grid re-flows with shared layout animation.

<img src=".github/readme/filters.gif" alt="Switching between work categories" width="100%">

### On a phone

One column, no sideways scroll, and the flashlight moves by itself. A floating menu and a back button follow you everywhere.

<img src=".github/readme/mobile.jpg" alt="Three phone screens: hero, work index and a case study" width="100%">

## Design system

<img src=".github/readme/palette.jpg" alt="Palette: paper, tone, ink, graphite, mist and a signal orange; type: Archivo wide and Inter Tight" width="100%">

Orange is the accent, not the background: it appears on dots, the experience progress line and inside the flashlight, and almost nowhere else.

## Everything that moves

| Moment | What happens | Built with |
| --- | --- | --- |
| First load | Counter preloader, curtain wipe, letters rise from masks, the photo un-blurs | Web Animations API |
| Hero | Flashlight follows the cursor; orbit rings draw and spin; the photo drifts at 0.12× scroll | `requestAnimationFrame`, CSS masks |
| Statement | Words fill grey to white in reading order | `useScroll` from framer-motion |
| Feed wall | Two marquee rows in opposite directions, paused on hover | CSS keyframes |
| Work index | Filter pill glides, cards rise in, second image wipes in or a video plays | framer-motion layout animations |
| Card → case study | The cover morphs into the case-study hero | React `<ViewTransition>` |
| Trust and experience | Count-ups, chips pop in, progress line fills, accordion opens | framer-motion, CSS grid rows |
| Everywhere | Smooth scroll, cursor ring, floating menu, a back button that remembers where you were | Lenis |

Visitors with **reduced motion** turned on get the finished state of everything, with no movement.

## From an event photo to the hero

<img src=".github/readme/pipeline.jpg" alt="Four steps: event photo, Qwen edit, cutout, hero" width="100%">

1. The best photo of him was taken at a talk, behind two microphones.
2. A local **Qwen-Image 2.1** edit (ComfyUI on an RTX 3090) removed the mics, cables and screens and kept his face as it was ([`work/workflows/qwen_edit.py`](work/workflows/qwen_edit.py)).
3. **rembg** cut him out to a transparent WebP ([`work/workflows/cutout.py`](work/workflows/cutout.py)).
4. The layout puts the name behind him and its outline in front, so the name still reads where his head covers it.

## Stack

| Layer | Tools |
| --- | --- |
| Site | Next.js 16 (App Router, static export), React 19.3, TypeScript, Tailwind CSS v4 |
| Motion | framer-motion, Lenis, Web Animations API, View Transitions |
| Type | Archivo (width axis at 125) and Inter Tight, through `next/font` |
| Assets | Python and Pillow for WebP, FFmpeg for H.264 video and posters |
| Hero photo | Qwen-Image 2.1 edit in ComfyUI, rembg |
| Hosting | Vercel, with a GitHub Pages workflow included |
| Checks | ESLint, Playwright walkthroughs of every flow on desktop and phone |

## Inside the repo

```
.
├── web/                     the Next.js site
│   ├── src/app/             routes: / and /work/[slug]
│   ├── src/components/      home, work, case and effects
│   ├── src/content/         works.json (generated, do not edit)
│   └── public/work/         148 images and 11 videos (generated)
├── work/
│   ├── curation/            projects.json: what goes on the site, and the copy
│   └── workflows/           build_assets.py, qwen_edit.py, cutout.py
└── .github/
    ├── workflows/pages.yml  GitHub Pages deploy
    └── readme/              the images on this page
```

Raw client files (`social.zip`, `_src/`) and personal documents stay out of the repo.

## Run it

```bash
cd web
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # static site in web/out
```

**Add or change work:** edit [`work/curation/projects.json`](work/curation/projects.json), then run `work/workflows/build_assets.py` from the repo root. It resizes every image to WebP, re-encodes videos with posters, and rewrites `works.json`. Details in [`web/README.md`](web/README.md).

**Deploy:** `npx vercel deploy --prod` from `web/`. For GitHub Pages, set Settings → Pages → Source to "GitHub Actions" and push to `main`.

## Credits

Designed and built by **[MD DANIAL DIRAR](https://danial-dirar.github.io)**.

All work shown is © Minhaj Abedin Hasan Miraj and the respective clients.
