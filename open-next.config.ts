import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Prerendered pages are served from Workers static assets. The app has no ISR routes (the sitemap is
// dynamic), so a writable incremental cache is not needed.
const config = defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});

// Webpack, not Turbopack: under workerd, Turbopack's server chunk loader returned non-promises
// ("a3.then is not a function") for every dynamic page with client components (Next 16.5 /
// @opennextjs/cloudflare 1.20.19). `pnpm build` (Node/Vercel) is unchanged.
config.buildCommand = "pnpm exec next build --webpack";

export default config;
