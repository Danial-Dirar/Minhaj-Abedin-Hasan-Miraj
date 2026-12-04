import type { NextConfig } from "next";

// Static export so the site can be served from GitHub Pages.
// For a project page (danial-dirar.github.io/<repo>) set PAGES_BASE_PATH="/<repo>".
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath: basePath || undefined,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  // No image-optimisation server on static hosting; assets are pre-sized by work/workflows/build_assets.py.
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  // The dev badge sits where the floating back button lives.
  devIndicators: false,
  turbopack: {
    // A stray lockfile lives in the home directory; pin the workspace root.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
