// Post-build patch for the OpenNext Cloudflare bundle (run by `pnpm cf:build`).
//
// Next 16.5's NextNodeServer.getMiddlewareConfig() does a dynamic `require()` of
// .next/server/functions-config-manifest.json. workerd cannot resolve dynamic requires, so every
// dynamic route threw "Dynamic require ... is not supported" (@opennextjs/cloudflare 1.20.19 does not
// patch this call yet). That manifest's "/_middleware" entry only exists for Node middleware, and this
// app has no middleware/proxy file, so the lookup is always undefined. Fails the build if the pattern
// moves, so an upgrade cannot silently ship a broken bundle.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const file = ".open-next/server-functions/default/handler.mjs";
const needle = 'require((0,_path.join)(this.distDir,"server",_constants.FUNCTIONS_CONFIG_MANIFEST)).functions["/_middleware"]';
for (const candidate of ["src/middleware.ts", "src/proxy.ts", "middleware.ts", "proxy.ts"]) {
  if (existsSync(candidate)) throw new Error(`cf-patch: ${candidate} exists; the middleware-config patch is no longer safe.`);
}
const source = readFileSync(file, "utf8");
const count = source.split(needle).length - 1;
if (count !== 1) throw new Error(`cf-patch: expected 1 functions-config-manifest require, found ${count}. Re-check after upgrading Next/OpenNext.`);
writeFileSync(file, source.replace(needle, "undefined"));
console.log("cf-patch: inlined absent middleware config (functions-config-manifest).");
