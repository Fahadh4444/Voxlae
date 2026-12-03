# 3 December 2026 — application hosting moved to Cloudflare Workers

Founder request (3 December): migrate to Cloudflare, redeploy automatically on `prod` commits, carry over all environment variables, change Hostinger DNS/nameservers, test with Ego Lite.

## What is live
- **`voxlae.com` and `www.voxlae.com` are served by the Cloudflare Worker `voxlae`** (Workers Paid account) through Worker custom domains. `www` and `http` 308 to `https://voxlae.com` in `worker.ts`, matching Vercel's old behavior.
- **DNS:** the `voxlae.com` zone is on Cloudflare (Free website plan). Hostinger nameservers were changed to `mona.ns.cloudflare.com` / `tim.ns.cloudflare.com`; the zone is active. Records carried over: Google MX (`SMTP.GOOGLE.com`, priority 1) and both `google-site-verification` TXT records. Domain registration stays at Hostinger. Hostinger had no DNSSEC.
- **Database:** Supabase PostgreSQL is unchanged. The Worker reaches it through Hyperdrive config `voxlae-db` (session pooler origin, **query caching disabled**). Node/local keep the existing `DATABASE_URL` client.
- **Instagram DM sends** use Cloudflare Queue `voxlae-dm-sends` (DLQ `voxlae-dm-sends-dlq`, `max_retries: 0`). Messages are delayed by the existing 4–25 s jitter and consumed by `worker.ts` with the unchanged `runScheduledSends`.
- **Secrets:** all 30 runtime values from Vercel production were stored as Worker secrets. `MAIL_PORT=465` (implicit TLS) is a plain var in `wrangler.jsonc`. `DATABASE_URL` is intentionally not a Worker secret (Hyperdrive holds it).
- **Auto-deploy:** Workers Builds is connected to `Fahadh4444/Voxlae`, branch `prod`. Build: `pnpm cf:build`; deploy: `npx wrangler deploy`. Build variables: the five `NEXT_PUBLIC_*` values and `NODE_VERSION=22`. Preview (non-`prod`) builds are disabled so branches never run with production secrets.

## Code (PR #3, branch `infra/cloudflare-workers`)
Next 16.5.0, `@opennextjs/cloudflare` 1.20.19, wrangler 4.170. The Cloudflare build uses webpack (Turbopack chunks failed under workerd). `scripts/cf-patch-bundle.mjs` removes Next 16.5's dynamic `functions-config-manifest` require and fails loudly if that changes. The sitemap is now rendered per request.

## Verified (3 December)
- Typecheck, targeted eslint, `pnpm test`.
- Live on `voxlae.com` behind Cloudflare:
  - Home, compare, tools, signin and signup return 200, as do the sitemap, robots and OG PNGs.
  - A missing Store returns 404 and an uppercase slug returns 308.
  - `/api/auth/me` returns 401 without a session.
  - The webhook handshake returns 200 with the correct token and 403 with a wrong one.
  - `www` and `http` redirect with 308.
- MX still resolves.
- Password-reset email was sent from the Worker over Gmail SMTP and received.
- A synthetic no-op queue message was consumed and reached Supabase through Hyperdrive.
- Ego Lite on the live domain:
  - Real Google sign-in worked.
  - Overview, Store editor, Instagram DM (connected account and automation stats), Admin activation and Account all loaded data without errors.

## Not verified / open
- A real Instagram comment → reply/DM through the queue (needs a live comment).
- Instagram OAuth connect, YouTube OAuth, and email-OTP signup end to end.
- Physical devices.
- The Workers Builds first build. It runs on the first `prod` push after PR #3 is merged; the dashboard showed a "disconnected from your Git account" notice before the first build.
- **PR #3 still needs merging into `prod`.** Until then, `prod` lacks the Worker config, and the live Worker runs the PR-branch build deployed with wrangler.
- Vercel is still connected (no traffic). Keep it for rollback until satisfied, then disconnect it. Rollback: in Cloudflare DNS, remove the Worker custom domains and add `A voxlae.com 76.76.21.21` and `A www 76.76.21.21` as DNS-only.
