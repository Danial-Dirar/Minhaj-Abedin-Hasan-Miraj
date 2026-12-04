import data from "@/content/works.json";

export type Img = { src: string; sm: string; w: number; h: number };
export type Video = { src: string; poster: string; w: number; h: number; duration: number; title: string };
export type Category = { id: string; label: string };
export type Project = {
  slug: string;
  category: string;
  title: string;
  client: string;
  year: string;
  kind: string;
  summary: string;
  cover: Img;
  images: Img[];
  videos: Video[];
};

export const categories: Category[] = data.categories;
export const projects: Project[] = data.projects as Project[];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

export const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.label ?? id;

/** Every video across projects, tagged with the project it belongs to. */
export const allVideos = projects.flatMap((p) => p.videos.map((v) => ({ ...v, project: p })));

export const pieceCount = (p: Project) => p.images.length + p.videos.length;
export const totalPieces = projects.reduce((n, p) => n + pieceCount(p), 0);

/** Prefix a public asset path with the deploy base path (GitHub Pages project sites). */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;

export const nextProject = (slug: string) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
