# Voxlae hosting decision: Vercel versus Cloudflare

Researched **3 December 2026**, against repository HEAD `3abfc8a`. Owner: primary Codex session. Scope: read-only production/account inspection, source review and primary-source research. **No migration, deployment, DNS change, plan upgrade or purchase was performed.** Recommendations below remain proposed, not founder-approved decisions.

**Updated after the founder's follow-up and successful Cloudflare account inspection on the same day.** The founder prefers consolidating hosting on Cloudflare and avoiding an additional Vercel subscription, with no urgent cutover. Workers Paid is already active. This replaces the initial stay-on-Vercel recommendation, which prioritized minimum implementation change and lacked access to Cloudflare subscription state. Technical compatibility findings below remain applicable.

## Recommendation

**Adopt Cloudflare as the intended web-hosting target and prepare a staged migration before the new commerce implementation. Keep Vercel serving production until functional parity is demonstrated.** Use the existing Workers Paid account, evaluate R2 for paid files, and design durable jobs for post-response delivery and future fulfillment/reminders. Keep Supabase PostgreSQL initially; moving the database is a separate, substantially larger decision.

The revised case is **shared existing subscription + founder preference for consolidation + time available for a careful migration**, not an assertion that today's traffic requires moving. There is no additional per-application Workers base fee to purchase for Voxlae in this account. It consumes shared allowances and can add usage charges. Runtime, database and DM compatibility still need proof before cutover; no migration implementation or production change is authorized merely by this recommendation.

Confidence: **high** in the verified subscription/consolidation opportunity; **medium** in the proposed migration path until the actual app runs through workerd/staging checks. No equivalent Cloudflare deployment or cross-provider performance benchmark was created. Cloudflare Pro alone would still be insufficient evidence; the relevant verified product is Workers Paid.

## What was verified

| Finding | Evidence and scope |
| --- | --- |
| Vercel currently hosts production | Ego Lite showed Voxlae Ready on `prod`, commit `3abfc8a`, domain `voxlae.com`. A public HEAD request returned HTTP 200, `server: Vercel`, `x-vercel-cache: HIT`. This is a homepage check, not a test of every feature. |
| Current workspace is Hobby | Visible in the authenticated Vercel dashboard. No upgrade was initiated. |
| Current authoritative DNS is Hostinger | Public `dig +short NS voxlae.com` returned `ns1.dns-parking.com` and `ns2.dns-parking.com`. The observed homepage response did not identify a Cloudflare proxy. |
| Voxlae traffic is currently modest | Project-scoped last-30-days Vercel Usage, 3 November–3 December: approximately **8.4K CDN requests, 1.4K function invocations, 113.72 MB Fast Data Transfer, 18.75 MB Fast Origin Transfer, 4 minutes Fluid Active CPU and 1.1 GB-hours Fluid Provisioned Memory**. These are rounded infrastructure metrics across the displayed project usage, not people, revenue or exclusively production traffic. |
| App is Next.js 16.3.5 | `package.json`; React 19, PostgreSQL/Drizzle, Postgres.js 3.4.9, Nodemailer and bcryptjs. No Workers/Wrangler/OpenNext configuration was found in the reviewed repository paths. |
| Function region is configured as Tokyo | Repository `vercel.json` specifies `hnd1`. This does not independently establish the Supabase database region or prove every deployed function's placement. |
| Workers Paid is already active | Follow-up Ego Lite inspection reached the signed-in account. Workers plans marked **Paid, $5/month + usage** as **Current plan**. Subscriptions listed Workers Paid and R2 Paid, renewing 7 December 2026. Invoice/payment methods were not inspected or changed. |
| Shared allowance has headroom | Workers dashboard, billing period **7 November–7 December 2026**: **66.57K/10M requests**, **3.82M/30M CPU ms**, **56.8K/20M observability events** and **101/6K build minutes**. Estimated Workers usage spend was **$0.00 excluding plan fees**; this is a current-period estimate, not the final invoice or a Voxlae workload forecast. |
| Voxlae is not yet configured in the inspected Cloudflare account | Domains displayed **1–3 of 3**, all Free, with no `voxlae.com`. Workers & Pages displayed **1–2 of 2**, with no Voxlae application. This inventory is scoped to the inspected account, not every possible Cloudflare account. Existing unrelated domains/apps were not modified. |

An earlier all-projects usage overview included other applications and was excluded from the Voxlae figures above. No usage-based Cloudflare savings were inferred from that overview.

## Pro and Workers are different purchases

Cloudflare **Pro is a per-domain website plan**. Workers, R2 and other usage products are separate subscriptions/line items. The inspected account has Workers Paid and Free domain plans; no Pro website subscription was established by this inspection. Workers Paid is the relevant existing hosting subscription. [Cloudflare billing FAQ](https://developers.cloudflare.com/billing/understand/faq/).

Workers Paid currently starts at **US$5/account/month**, including 10 million requests and 30 million CPU milliseconds; listed overages are $0.30/additional million requests and $0.02/additional million CPU milliseconds. CPU is active computation, not time spent waiting for a database. Additional products/builds/operations may be billed separately. [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

Vercel Pro currently has a **US$20/month platform fee**, including one deploying seat and $20 usage credit, with additional seats and applicable usage/add-ons billed separately. It is not a promise of a $20 total invoice at every scale. [Vercel Pro pricing](https://vercel.com/docs/plans/pro-plan).

Vercel's current terms restrict Hobby to personal or non-commercial use. A commercial creator-business SaaS should plan an appropriate commercial plan; lack of paid checkout today should not be treated as an indefinite Hobby strategy. [Vercel terms](https://vercel.com/legal/terms).

For this verified account, the base-fee comparison is **up to $20/month for adding Vercel Pro versus no additional Workers base subscription for adding Voxlae to the existing paid account**, before usage, other products and tax. Avoiding a new Vercel Pro subscription would avoid **$240/year in platform fees**, assuming the current Vercel pricing and no equivalent new charge. This is prospective cost avoidance: Voxlae is currently on Hobby, so no existing $20 Voxlae bill is being eliminated. Shared Workers usage and all other applications/products can still affect the final account bill. No claim of permanently free hosting or fixed total savings is made.

## Comparison for this product

| Criterion | Stay on Vercel | Move application to Cloudflare Workers |
| --- | --- | --- |
| Current framework | Existing working Next build/deployment path; lowest change cost. | Next-compatible hosting is available; requires a selected adapter/runtime path and exact version validation. |
| Existing Instagram delivery | Retains the current post-response execution model. Its existing in-memory crash limitation remains. | Current delays/retries cannot be assumed safe under Workers' post-response lifetime; requires redesign or proven alternative before cutover. |
| PostgreSQL | Retains the session-pool configuration chosen after prior hanging-query incidents. | Database remains PostgreSQL/Supabase; pooling, connection lifetime and query-cache behavior need careful adjustment and load tests. D1 migration is unnecessary. |
| Authentication/email | Existing Node-oriented stack, still needing real integration verification recorded in memory. | bcryptjs, crypto, JWT, DNS and SMTP paths need workerd testing; bundling success alone is insufficient. |
| Global performance | Public/static content already uses Vercel's CDN. Dynamic requests depend on compute/database placement. | Edge execution may help some paths; database round trips can offset that gain. Measure representative dynamic requests. |
| Digital downloads | Can issue private storage download URLs without proxying file bytes through a function. | R2 integrates naturally, but its use does not require moving the Next app. |
| New payments/bookings | No hosting migration dependency established; needs secure webhooks, transactional state and durable jobs. | Equally possible with correct design; Workers/Queues/Workflows are useful building blocks rather than automatic fulfillment guarantees. |
| Operating cost | Would add a commercial platform fee, with the existing deployment/rollback workflow. | Existing Workers Paid base fee is shared; no additional base subscription for Voxlae. Usage and runtime maintenance still matter. |
| Founder preference and timing | Lowest immediate code change but retains another hosting platform to manage. | Matches the stated consolidation preference; no urgency allows a separate migration phase before commerce. |

Cloudflare documents backend-aware placement specifically because running close to the visitor is not always fastest for database-heavy requests. The actual Supabase region and p50/p95 authenticated latency were not measured here. Neither vendor can be declared faster for Voxlae from a cached homepage result. [Workers placement](https://developers.cloudflare.com/workers/configuration/placement/).

## Concrete migration work in the current code

### 1. Framework path and version

Cloudflare's current Next guide recommends **vinext**, a Vite-based reimplementation of the Next API surface, and explicitly labels it **beta**. That is a larger compatibility decision than changing a deployment target. OpenNext remains an alternative for running Next itself; do not combine a framework/runtime change with the first commerce release without separate validation. [Cloudflare Next guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/).

The npm registry manifest observed on 3 December reports **`@opennextjs/cloudflare` 1.20.19**, with Next peer range **`>=15.5.29 <16 || >=16.4.5`** and Wrangler **`^4.148.0`**. Voxlae's **16.3.5 is outside that current range**. A current OpenNext migration therefore needs a compatible Next upgrade and regression checks; “Next 16 supported” is too broad. No adapter was installed or executed. This is compatibility evidence, not an independent vulnerability assessment of the existing version. [Registry manifest](https://registry.npmjs.org/@opennextjs%2fcloudflare/latest), [OpenNext version guidance](https://opennext.js.org/cloudflare).

### 2. Instagram post-response work is the largest behavioral risk

`src/app/webhooks/instagram/route.ts` declares `maxDuration = 90` and invokes `runScheduledSends` through Next's `after()`. `send-schedule.ts` assigns 4–25 seconds of jitter; `reply-service.ts` permits additional rate-limit backoff and outbound calls. The installed Next `after` documentation explains that execution is subject to the host's lifetime mechanism.

Workers' `waitUntil()` extends work **up to 30 seconds after response/disconnection**. Increasing the CPU allowance is a different setting and does not extend this post-response window. A 25-second delay plus retries/network calls can exceed it, so a deployment that renders pages correctly could still drop DM work. [Workers duration limits](https://developers.cloudflare.com/workers/platform/limits/).

Before migration, either retain that webhook/worker on an appropriate Node service or explicitly implement a durable delivery design that preserves matching, budget reservation, deduplication, follow gates and no-duplicate-public-reply behavior. This exceeds a host-config-only change and needs founder scope approval. The current research does not authorize rewriting the working DM engine.

### 3. Database lifecycle and pooling

`src/db/index.ts` keeps a lazy module-level client with `prepare: false`, max five connections, session-pool guidance and timeouts. Its comments document previous transaction-pooling hangs; this is evidence to preserve, not incidental configuration to replace blindly.

Cloudflare supports Postgres.js/Drizzle through Hyperdrive, but its current Postgres.js guide specifically warns against **`prepare: false`** because it can hang/fail with Hyperdrive transaction pooling. It recommends request-scoped clients; Workers sockets also cannot simply be shared globally across requests. A port needs a deliberate pooling design and concurrency tests. [Hyperdrive Postgres.js guide](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/postgres-js/), [socket lifecycle](https://developers.cloudflare.com/workers/runtime-apis/tcp-sockets/).

Hyperdrive query caching is enabled by default. If adopted, use uncached paths for authorization, subscription entitlements, order state, booking availability and other reads requiring current transactional state. Do not apply generic caching to future commerce for speed. [Hyperdrive caching](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/).

### 4. Email, rendering, identity and operational parity

- `src/lib/mailer.ts` uses Nodemailer, SMTP and STARTTLS (default port 587). Workers now has client TCP/TLS support; the port-25 restriction does **not** establish that this 587 implementation is impossible. Test actual TLS upgrade/auth/send behavior; a transactional HTTP email provider is an alternative. [TCP documentation](https://developers.cloudflare.com/workers/runtime-apis/tcp-sockets/), [TLS support](https://developers.cloudflare.com/workers/runtime-apis/nodejs/tls/).
- Verify existing bcrypt hash compatibility and CPU cost, JWT refresh/session invalidation and crypto-based platform-token handling. Do not change password hashing merely to fit a free CPU tier.
- Verify `next/og` PNGs, public metadata, missing/unpublished 404s, redirects, sitemap revalidation and Store draft/public isolation. Preserve the link-preview private-network checks using DNS/net APIs.
- `next.config.ts` detects previews through `VERCEL_ENV`. Cloudflare preview indexing and environment isolation need explicit equivalent behavior. Never reuse production database/auth/mail/Meta secrets for ordinary preview tests.
- Recreate builds, logs, deploy previews, secret bindings and rollback procedures. Vercel configuration such as `regions`/`maxDuration` does not automatically configure Workers.

## Cloudflare services for the intended setup

**R2 is the preferred storage candidate to validate for digital selling**, and its subscription is already active. Keep paid assets private. The application can authorize a paid order and issue an expiring S3-compatible download URL; the buyer then downloads directly from storage. This works from either host during migration and avoids sending large files through application functions. File ownership, order access, expiry and refund behavior remain application responsibilities. Existing buckets belonging to other products must not be reused without a deliberate isolation design. [R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

R2 Standard lists **$0.015/GB-month**, operation charges and free Internet egress, with a free allowance. Free egress is not free storage/requests, and it does not remove unrelated provider costs. Compare it with Supabase Storage based on expected file sizes/downloads and integration effort when implementing delivery; the earlier commerce report's Supabase-first suggestion was preliminary. [R2 pricing](https://developers.cloudflare.com/r2/pricing/).

Cloudflare Queues provides retries/delays and dead-letter handling. Vercel also documents Queues (currently beta) and workflow products, so “Vercel cannot do background work” is incorrect. Select a durable jobs design for commerce on its own requirements and terms; avoid introducing multiple job systems without a reason. [Cloudflare Queues](https://developers.cloudflare.com/queues/), [Vercel Queues](https://vercel.com/docs/queues).

**Do not add a second proxy merely to use the Pro subscription.** Cloudflare DNS-only is separate from proxying; DNS-only does not apply Cloudflare's proxied WAF/cache to app traffic. Vercel advises against reverse proxies because of firewall/IP/cache implications, although supported proxy configurations exist. A proxied hybrid would need explicit cache bypasses for authenticated content, APIs, checkout, webhooks and unpublished content, plus TLS/domain-validation checks. It is not the default recommendation here. [Vercel reverse-proxy guidance](https://vercel.com/docs/security/reverse-proxy).

## Proposed next steps and a future migration gate

1. Prepare a Cloudflare compatibility branch and isolated test database. Prefer evaluating the Next-preserving OpenNext path first, with a supported Next version; do not assume a beta framework rewrite is required. Do not add paid services or change production DNS in this phase.
2. Resolve the database lifecycle/pooling and DM post-response work described above. Design the delivery change to preserve existing observable behavior. Keep auth, account data, Store publication and Instagram integration intact.
3. Run workerd/staging checks and prove operational parity. Prepare a Voxlae-specific Worker/configuration, build/deploy workflow and rollback plan; provision external resources only within separately authorized implementation scope.
4. Once staging passes, perform a separately authorized application/domain cutover while keeping Supabase PostgreSQL. Keep the known-good Vercel deployment available during validation and avoid dual-active processors. Cloudflare DNS/zone setup does not require transferring domain registration.
5. After the migration is verified, implement payments, digital delivery, sessions and Store polish on the chosen runtime. Establish backup/restore and durable financial fulfillment before sales. The existing Supabase Free/no-backup and GitHub billing-lock notes remain separate; changing the web host does not resolve them.

This sequence follows the founder's preference to consolidate before new features. It is an operational choice, not a technical requirement imposed by payment providers. If staging finds unacceptable scope or regressions, retain Vercel temporarily and reassess using the actual findings.

**“All Cloudflare” initially means app hosting, DNS when approved, assets and applicable jobs—not replacing every external service.** Payments still require a payment provider; the existing database remains Supabase. D1 uses SQLite semantics, while current authentication uses PostgreSQL advisory/row locks and the Store uses JSONB and PostgreSQL queries. Moving these to D1 would be a separate data-model/security migration, not a deployment setting. Hyperdrive connects Workers to existing Supabase/PostgreSQL. [D1 overview](https://developers.cloudflare.com/d1/), [Hyperdrive overview](https://developers.cloudflare.com/hyperdrive/).

If migration becomes the chosen direction, prepare an isolated compatibility branch and staging database, resolve the Next/adapter versions, test the DM lifetime strategy, database pooling, auth/email, caching and OG routes, and compare representative p50/p95 latency and resource usage. Install/build/deploy work would be a separate authorized implementation phase; none was run here.

Only then prepare production cutover: preserve `voxlae.com` paths and callback/webhook URLs, retain Supabase/PostgreSQL and accounts, stage required configuration, avoid dual-active message/job processors, validate TLS/DNS and publish/unpublish semantics, and retain a known-safe Vercel deployment for rollback. DNS-only migration, proxy enablement, compute migration and database migration are different changes and should not be bundled automatically.

The decision to cut over should require **functional parity, no duplicate/lost automation in the tested failure cases, acceptable latency, a supported dependency combination and worthwhile total operating benefit**. A successful build alone is not sufficient.

## Evidence limits and checks

All vendor documentation and registry metadata above were observed on 3 December 2026; prices are USD list terms before taxes, not account-specific quotes. Account inspection used Ego Lite. Source review included the installed Next deployment/`after()` guides, `package.json`, `vercel.json`, `next.config.ts`, the database client, mailer, identity/password helpers, Store publication/OG and Instagram scheduling paths. Public DNS/HTTP checks were read-only.

No Cloudflare staging deployment, cross-provider latency benchmark, full invoice export, real auth/email/Meta delivery, payment integration or physical-device test was performed. Follow-up authenticated inspection verified plans, subscriptions, domain/app inventory and current Workers allowance usage only. No optional packages were installed. Application tests were not rerun because application code was unchanged. Documentation links/whitespace were checked. Ego Lite reported an available update; it was not upgraded. Existing unrelated working-tree changes were preserved.
