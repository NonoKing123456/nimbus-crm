import type { NextConfig } from "next"

// Served from https://<user>.github.io/<repo>/ on GitHub Pages, so the build
// needs the repo name as a base path. The deploy workflow sets PAGES_BASE_PATH;
// local `npm run dev` leaves it empty.
const basePath = process.env.PAGES_BASE_PATH || ""

const nextConfig: NextConfig = {
  // Fully static site: `next build` writes plain HTML/CSS/JS to ./out
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  // Cache Components / Partial Prefetching are not supported with static exports.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
