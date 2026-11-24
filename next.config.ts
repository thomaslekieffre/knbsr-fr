import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Admin local : les fichiers `page.dev.tsx`, `layout.dev.tsx` et `route.dev.ts` (dossiers src/app/admin et
// src/app/api/admin) ne sont des routes QUE pour `next dev`. Dans `next build` / `next start` ils sont ignorés :
// aucune page /admin ni route /api/admin n'est construite, listée ni servie.
const nextConfig = (phase: string): NextConfig => ({
  distDir: process.env.NEXT_DIST_DIR || ".next",
  pageExtensions: phase === PHASE_DEVELOPMENT_SERVER ? ["tsx", "ts", "jsx", "js", "dev.tsx", "dev.ts"] : ["tsx", "ts", "jsx", "js"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
});

export default nextConfig;
