# Miraj portfolio

Next.js 16 (App Router), React 19, Tailwind v4, framer-motion and Lenis. Builds to a static site (`out/`) for GitHub Pages or any static host.

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm build    # static export in out/
```

For a GitHub Pages project site, build with `PAGES_BASE_PATH=/<repo-name> pnpm build`.

## Where things live

- `src/app/page.tsx`: home (hero, statement, feed wall, work index, trust panel, experience, contact)
- `src/app/work/[slug]/page.tsx`: one case-study page per project
- `src/components/`: `home.tsx` (home sections), `work.tsx` (wall, filters, cards), `case.tsx` (gallery, lightbox, videos), `effects.tsx` (preloader, cursor, smooth scroll)
- `src/content/works.json`: generated project data. Do not edit by hand.

## Adding or changing work

1. Put source files under `../_src/social/` (extracted from `social.zip`; kept out of git).
2. Edit `../work/curation/projects.json`: title, client, summary, and the `pick` list of images (keys from `sheet-index.json`) and `videos`. The first image is the cover.
3. From the repo root, run `~/AI/ComfyUI/venv/bin/python work/workflows/build_assets.py`. It writes resized WebP images, H.264 videos with posters, and `works.json`.
4. If you reordered a project's `pick` list, delete `public/work/<slug>/` first, because the files are numbered.
