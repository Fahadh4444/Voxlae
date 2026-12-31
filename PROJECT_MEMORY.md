# Voxlae project memory

Updated: **1 January 2027**. Read this before planning or changing the product.

This is the durable handoff for the creator-business pivot. It records founder decisions and the implementation reached in this conversation. Current user instructions take precedence. Verify code and environment state before claiming something is running, tested, migrated, committed, or deployed. Update this file after material product decisions or completed work; link to detailed documents instead of duplicating them.

## Changeable links (free tool) — released 1 January 2027

The founder asked for a short link whose destination can be changed after a QR code is printed, listed under
**Free tools**, and then to deploy it. Shipped from `feat/changeable-links` through a PR to `prod` (Workers Builds).
Production was migrated V55 → V56 before the merge; the change only adds two tables. Executor: Claude Code.

- **Founder decision:** this tool is free for every account, before, during and after a trial or plan. The caption
  builder and engagement calculator stay in the subscription, so the "do not market as free" rule still covers those two.
- Links look like `voxlae.com/r/K7M4PX`. `/s/` belongs to creator Stores. `/R/` also works, because QR codes written in
  capitals need fewer squares. Redirects are 302 and `no-store`, so a changed destination applies to the next scan.
- **Printed codes depend on `voxlae.com/r/*` staying alive.** Never reuse a code: deleting a link or its owner's account
  empties the row but keeps the code.
- Misuse limits: sign-in required, 10 links per account, 20 new links a day, public `/report-link`, and blocking in
  `/admin/links`. Only an open count is kept; nothing about the person scanning is stored.
- "Make QR code" opens SystemDecoder's `/tools/qr-code-generator`, so that tool must stay live.
- **Open founder decision:** production access is still invite-only, so only invited accounts can make links.
- Tests: `scripts/test-links.mjs` (also part of `scripts/run-integration.mjs`). A paper print scanned with real phones is
  still unverified, and the privacy policy does not mention these links yet.

## Public analytics and policy audit — 8 December 2026

The founder explicitly requested implementation and deployment of current RnD handoff **VX-H004**
(including carried T06/T04). Owner: Codex, run R1. Implementation shipped in **PR #10**, merge `e35570f`, through Cloudflare Workers Builds
(build `75fd97b9-4f57-4b63-9254-11c8fab11374`, Worker version
`442f1c30-d871-45d7-83c2-735d8fbb9f50`, 100% deployment on 8 December). Current privacy/terms views now
replace the conflicting historical public HTML assets; legacy `.html` paths permanently redirect.
Both public utility previews link current Creator pricing/trial details without prelaunch billing copy.

Microsoft Clarity project **Voxlae**, website `https://voxlae.com`, public ID `zpw5zt7efa`, was created
and verified in the founder's signed-in Clarity account after the founder requested using Ego Lite to
obtain it. Strict masking was saved; native cookie/regional enforcement remains on; ads/GA integrations
are disconnected. `NEXT_PUBLIC_CLARITY_PROJECT_ID` is a public build variable (empty disables it),
configured locally and in Cloudflare Workers Builds. No global consent grant or popup is introduced.

Selected public marketing pages only can load Clarity. Separate Next root layouts isolate all auth,
creator Stores/offers and workspace pages; path/query navigation from tracked documents forces a full
load, with terminal shutdown protecting delayed SDK downloads. Queries/unknown fragments, sensitive
referrers, signed-in browsers, GPC/DNT and explicit opt-outs are excluded. All rendered content is masked.
Clarity's native regional restrictions are preserved; this does not establish every region's legal
requirements. Store session analytics, creator activation and Instagram DM remain separate and unchanged.
Live checks passed for canonical policies/legacy redirects, current preview copy/pricing navigation,
390px/desktop layout, one public SDK load and collection response (204), masked synthetic payload,
GPC/DNT/opt-out, sensitive query/hash and full document navigation into untracked sign-in/private
routes. The tested browser received native analytics/ad storage **denied** and set neither _clck nor
_clsk on reload. **Permitted-region persistent return recognition and later distinct-session dashboard
reporting remain unverified and RnD-owned**; no artificial consent or geography was sent to force them.
This is released instrumentation, not evidence of improved retention. Full local integration/checks
passed; focused Workers auth/Store/SEO/offer/address/activation checks passed. The existing media test
expects Node filesystem storage and cannot assert Workers R2 by that path. GitHub CI could not start
because of the existing account billing lock; local checks supplied actual execution evidence.
See [implementation conventions](docs/CONVENTIONS.md#routing). Actual checks/revision/release evidence
belong directly in the existing RnD `handoffs/packets/VX-H004.md`; no extra audit report was created here.

## Release — 5 December 2026

At the founder's request, Store offers, Store photos (R2), address changes, the editor redesign, Voxlae Creator billing (Razorpay, test mode) and the Razorpay review pages went live. The founder's name is the operator on Contact/About/Terms/Privacy/Refunds; a reviewer needs KYC to match. Shipped as PR #6, merge `4780287`, via Workers Builds; production DB migrated V52 → V55 first. Live checks, the remaining steps (live Razorpay mode, KYC) and limits: [5 December release](docs/releases/2026-12-05.md).

## Hosting status — 3 December 2026 (Cloudflare)

On the founder's 3 December request, **`voxlae.com` now runs on Cloudflare Workers** (Worker `voxlae`, OpenNext, Next 16.5.0). The `voxlae.com` zone is on Cloudflare after Hostinger's nameservers were switched to Cloudflare; registration stays at Hostinger. Supabase is unchanged and reached through Hyperdrive `voxlae-db` with caching off. Instagram DM sends go through Queue `voxlae-dm-sends`. Workers Builds deploys `prod`. Verified live checks, open items (merge PR #3, first Workers Build, real DM/OAuth tests, Vercel disconnect) and rollback: [Cloudflare release record](docs/releases/2026-12-03-cloudflare.md). Incident (3 December, 18:22–18:27 UTC): the Workers database client's `fetch_types: false` made postgres.js return `array_agg` arrays as strings. The Instagram dispatcher crashed (`public_texts?.some is not a function`), and one Muse comment was left `MATCHED` with no reply or DM. PR #4 removed the option and was deployed by Workers Builds (`bc6c66fb`). A real comment through the queue still needs confirming. On 4 December, at the founder's request, the Vercel project was **deleted**, so there's no Vercel rollback; the local `.env.production` was confirmed to hold the same secrets. Resolvers that still cache the old Hostinger nameservers (A TTL 4 h, NS TTL 24 h) briefly reached Vercel's 404; the founder accepted that because there are no users yet. This supersedes the Vercel/Hostinger-DNS statements below and the "no migration approved" note in the hosting comparison.

**Email on Workers (5 December 2026):**
- Transactional email goes through Google Workspace Gmail SMTP (`smtp.gmail.com:465`, `MAIL_USERNAME` with an app password, sent as `no-reply@`). Cloudflare Email Sending is not used.
- On Workers, emails failed with "proxy request failed, cannot connect to the specified address", because nodemailer connected by IP with a TLS server name, which `tls.connect` there refuses. By host name it works.
- `src/lib/mailer.ts` now opens the socket by name through `getSocket`; this was verified from Cloudflare's runtime. Failure logs no longer include the email body (codes, invite links).
- Founder decision: stay on Gmail (limit 2,000/day). Move to Cloudflare Email Sending when volume grows.

## Current production status — 2 December 2026

The creator pivot and reliability work are **deployed** at `https://voxlae.com` through [PR #1](https://github.com/Fahadh4444/Voxlae/pull/1), merge `6507cef`. Vercel automatically deployed GitHub `prod`; DNS is currently Hostinger. Cloudflare is not in the observed serving path. Production Supabase was migrated from V48 to V52 with account preservation and RLS checks.

Live HTTP checks and Ego Lite public/mobile checks passed. Supabase's dashboard reports Healthy; Health and Security Advisors both show zero errors and zero warnings. Security info notices about RLS without policies match the intentional server-only database design. **Operational follow-ups:** GitHub-hosted CI jobs cannot start because of an account billing lock; the Supabase Free plan does not include project backups. No billing/plan settings were changed. Local checks and the full integration suite passed from an isolated checkout; actual Google/email/Meta delivery and physical-device behavior remain unverified.

Release evidence and limitations: [2 December release record](docs/releases/2026-12-02.md). Historical local-only statements below describe the implementation before this authorized release.

## Product direction

**Voxlae helps influencers and content creators turn their influence into their own business.** It is a creator business workspace, broader than a link-in-bio tool. The near-term product combines the existing Instagram DM automation tool with a customizable public Store. Native commerce and social scheduling are future work.

- Global audience, including India; do not position the product as exclusive to one country.
- One customer account type: creators/influencers. No customer role selection, account-type toggle, or switching between creator, brand, and freelancer workspaces.
- Keep `INFLUENCER` internally for compatibility. Legacy routes/tables are not authorization to restore the retired multi-role product or delete old data.
- **No AI product features.** Legacy code or AI SDK dependencies do not change that decision.
- Keep the **original fox logo**. A logo redesign was tried and explicitly reverted; revisit only when asked.
- Core message: **“Turn your influence into your own business.”** Do not reduce positioning to “one link in bio.”
- Founder packaging direction: a Voxlae subscription should unlock the tools. **Do not market the caption builder or engagement calculator as free or as requiring no signup** (changeable links are free, see above). Pricing, billing integration and paid-entitlement enforcement remain unimplemented; current workspace authentication is not proof of a subscription.
- SuperProfile is a reference for the Store workspace/customization, Wishlink for recommendation-oriented stores, and Topmate for future bookings/services. Build Voxlae's own coherent experience, not a visual clone.
- TrustMRR and competitor research are research inputs, not verified revenue evidence. No competitor earnings, market size, pricing, or growth assumptions have been established here as facts.

## Decisions and boundaries to preserve

1. **Production release requested on 2 December 2026:** the founder authorized raising and merging a PR to the production repository/branch, then verifying hosting and Supabase with Ego Lite. Before that request, this pivot and its migrations were local only. The verified deployment target is `Fahadh4444/Voxlae` → `prod` → Vercel (`voxlae.com`); Cloudflare was the founder’s guess, while observed public DNS uses Hostinger nameservers. Treat release preparation, successful migrations, merged PR and live verification as separate states. See [release record](docs/releases/2026-12-02.md). Future releases still need their own authorization.
2. **Preserve working Instagram DM functionality.** Do not change its engine, builder behavior, targets, delivery, OAuth, or webhooks as part of UI work. The connection card was restyled while retaining its existing connect navigation. A future behavior change needs its own explicit scope.
3. **Discuss payments first.** The founder agreed that digital product selling and meeting bookings will follow the payments discussion and integration. No provider, payout design, fee, supported-country list, or currency coverage is approved yet.
4. **Platform connections/scheduling are a later phase, after an approved deployment.** Target platforms: Instagram, Facebook, LinkedIn, and X. Existing Instagram connection functionality for DM must remain usable.
5. **Mobile is a priority** for both the creator dashboard/editor and the audience-facing public store. Desktop and tablet must also work well.
6. **Keep Overview and Settings discoverable.** Their removal was explicitly rejected. Admins also need Settings.
7. The founder deferred broad regression/end-to-end testing while iterating. Use focused checks for the actual change; do not rerun all suites after every cosmetic edit. This does not mean full release validation is complete.
8. Preserve unrelated/uncommitted work. The pivot currently spans many changed and new files; inspect Git state before working. Do not assume it has been committed or pushed.
9. Local development should use **local PostgreSQL** and **port 3000**. Check actual configuration without printing credentials; never follow old instructions to test against production data blindly. Keep environment files and secrets out of Git and handoff documents.

## Implemented in the new workspace

### Authentication and onboarding

- Dedicated `/signup` and `/signin` pages with the landing-page visual identity, email/password and Google authentication, email verification, and password recovery.
- The official Google button now loads on demand with a visible loading state and a retryable error instead of leaving a blank gap. Retry retains entered form values.
- Google Authorized JavaScript origins must match scheme, hostname, and port. `localhost` and `127.0.0.1` are different origins. A visible button does not prove a complete OAuth login works for every origin/account.
- Normal signup/signin links need no `?role=CREATOR` parameter. `/select-role` redirects to the creator workspace.
- Simple creator setup collects a prefilled name and content category, including an Other/custom option. A phone number and social connection are not required by this setup form.
- Social accounts connect inside the workspace when needed.
- **2 December security fixes (released):** signup credentials are bound to a per-tab verification challenge (V51), so an earlier unverified registration cannot supply the password for the verified owner. Verified Google/invite adoption handles untrusted preregistrations. Password changes/resets revoke refresh sessions under the same user lock used by login/rotation; password changes sign the current user out. Existing access JWTs retain their normal lifetime. Old pending verification screens must restart signup. See [reliability details](docs/reliability-and-activation.md).
- V49 implements the single creator workspace and compatibility for existing role/session data. See [creator workspace details](docs/creator-workspace.md).

### Overview, navigation, and Account

- Navigation: **Overview, Store, Instagram DM, More tools, Settings**. Admin appears only for authorized users. The two additional helpers also have an entry on Overview; keep Store and DM as the primary product areas. The founder explicitly requested Store before Instagram DM; public navigation, workspace navigation, Overview cards/summary and footer follow that order. On narrow mobile navigation, More tools is shortened to Tools.
- Overview now includes actual Store setup progress (claim address, add content, publish, copy link), with Instagram setup alongside it. Admins have a separate `/admin/activation` funnel report; copied links are sharing intent, not proof of visits.
- Overview is a general workspace hub, not a page entirely promoting automation. DM and Store have equal visual priority, distinct orange/teal accents, matching CTA weight, and aligned content rows/buttons when adjacent. Leave room for future tools.
- Desktop sidebar spacing below the fox/wordmark was tightened. Settings uses a centered, bounded page container with aligned heading, tabs, and panels rather than a narrow panel pinned to the left of a wider frame.
- Account currently has **Profile, Security, Appearance** tabs: display-name editing, sign-in email, password management, app theme, sign-out, and account deletion.
- Future Payments and Notifications tabs should be added when their behavior exists, not as inactive placeholders.
- Admin is an additional permission determined by the exact, case-insensitive server `ADMIN_EMAILS` allowlist. Server authorization, not a browser flag, protects admin operations. Admin settings were not changed in this work; do not store allowed email addresses in this file.

### Store v1

- Four areas: **Editor, Appearance, Analytics, Settings**.
- One Store per creator. Claim an available lowercase name, 3–30 letters/numbers/hyphens; public route `/s/name`. Display name is editable. **Address changes (4 December 2026, founder decision; released 5 December):** a creator can change the slug from Store Settings **once every 14 days**. The old address 307-redirects (pages, offer pages, tracked links) to the new one and stays reserved for that Store for **30 days**, then is released for anyone. The owner may take an old address back. V53 adds `creator_stores.slug_changed_at` and `store_slug_redirects`; it was applied to production on 5 December, before the release.
- Add links, outbound product recommendations, and section/collection headings; edit, reorder, hide, or remove items. Profile/social links and avatar/cover/item images are supported through image URLs and local file selection with crop/zoom/position and compression. **Photo storage (4 December 2026, founder decision; released 5 December):** uploaded photos go to **Cloudflare R2** (binding `STORE_MEDIA`, bucket `voxlae-store-media`) as WebP/JPEG up to 1 MiB. They are served from `/media/<id>.webp` with a one-year immutable cache, and the Store document keeps only that path. Photos that neither the draft nor the published Store uses are deleted (file and `store_media` row) after save, publish, upload and editor load; unsaved uploads get a 60-minute grace period. Account deletion removes them too. Outside Workers, files go to the git-ignored `.local-media/`. Older inline data-URL photos still render and are not migrated. HTTP(S) image URLs remain available. **R2 bucket `voxlae-store-media` was created on 5 December 2026** at the founder's request (Automatic location, Asia Pacific; Standard class; public access off, served through the Worker). V53–V55 were applied to production on 5 December before the release.
- **Product cards currently open external destinations.** Their price/action labels are descriptive. No native checkout, paid file delivery, orders, paid meeting booking, affiliate sales confirmation, or creator payouts are implemented by Store v1.
- **Phase 1 offers (4 December 2026; released 5 December):** the add menu offers Add link / Add recommendation / Sell digital product / Offer 1:1 session. Digital products and sessions have numeric prices (minor units, INR/USD), detail pages at `/s/name/o/id`, share cards, Product/Service JSON-LD, mobile sticky buy bar and editor preview of the offer page. Buyers still pay on the creator's own checkout/booking link through the tracked redirect; Voxlae processes no payments yet. Details: [Store scope](docs/creator-store-and-roadmap.md).
- **Editor redesign (4 December 2026; released 5 December):** compact header with the Store address and copy/view actions, a collapsible profile card, and a content list where each item is one row (type icon, summary, show/hide switch) that expands to edit. Add menu opens on demand. Image fields use Upload / Use an image URL buttons. Offer fields are grouped into Details, Price and checkout/booking and an optional Offer page section. Phone preview sits beside the editor; a Desktop view dialog shows the Store at a real 1280px width, scaled down to fit. Checked in Ego Lite at 1440/1024/390 in light and dark themes. Follow-ups the same day: profile photo/cover edited as a Store-style header (cover banner with overlapping avatar and camera badge). Item removal now asks “Remove this item?” inline instead of showing an undo banner (founder asked to remove the banner). **Desktop layout** appearance option (`appearance.desktop`, optional, default `centered`): Centered, Profile sidebar (sticky profile card) or Wide (profile banner, content in columns); applies only when the Store is at least 960px wide.
- Appearance: **24 themes, three layouts, six font stacks, four corner styles, three link styles, three background treatments**, optional custom accent, and branding control. Shared renderer for preview and public Store.
- SEO title/description, public metadata, and creator-controlled search visibility. Search eligibility additionally requires a verified email, a display name, a bio of at least 20 characters and three visible destination links/recommendations. The same policy powers page robots and sitemap entries; headings/hidden items do not count. This is a Voxlae quality policy, not a search-engine requirement or indexing guarantee. Smaller published Stores remain shareable.
- Public Stores include escaped ProfilePage/Person and visible ItemList JSON-LD, publication-based sitemap dates, and a 1200×630 themed share card from published text at `/og/s/[slug]`. Cards never fetch arbitrary creator image URLs server-side and use no-store so unpublished content is not served from an image cache. Store missing/unpublished routes return real 404s; uppercase slugs use 308 redirects.
- Private draft saving is separate from publication. Publishing copies a saved draft to a public snapshot; saving alone does not change the public page. Unpublishing retains content and analytics. Version checks reject stale writes. Incomplete unsaved text/URLs recover within the same browser tab. Stale recovery retains local content and offers explicit keep-local/load-latest/export choices. Inline validation opens/focuses the failing field; removal asks for inline confirmation. Server saves/publication remain strict; this is not cloud autosave or cross-device version history.
- Analytics: browser-session visits, distinct item clicks per session, visit-to-click rate, UTC daily activity, top content, source hostnames, and device categories over 7/30/90 days. **These are not verified sales/revenue or unique-person counts.** Editor previews do not track visits. Browser privacy controls/filters can reduce counts.
- Public reads expose published content only. Owner operations derive ownership from authentication. Item destinations allow HTTP(S), and redirects look up a saved published item rather than accepting an arbitrary visitor-supplied destination.
- V50 adds `creator_stores`, `store_visits`, and `store_clicks`, with RLS and cascading account deletion. V50 was applied locally during implementation and to production in the 2 December release.
- Full API, data design, and publication rules: [Store scope and architecture](docs/creator-store-and-roadmap.md).

### Mobile and accessibility work

- Responsive dashboard/navigation, public store layouts, Account, onboarding, authentication, and verification screens; safe-area spacing and comfortable touch controls.
- Mobile Store Save/Publish bar above bottom navigation; live preview in a dialog. Keyboard viewport handling is implemented, with real-device validation still needed.
- Readable form inputs, visible focus, accessible verification-digit labels, reduced motion, and stronger default palette contrast.
- Mobile public menu closes with Escape and restores toggle focus.
- Design quality must suit each task; do not copy one card's styling everywhere or increase every font simply because the founder flagged small text. Public resources must match the landing-page standard. Navy and orange lead the new resource/tool UI, with warm neutral and soft blue supporting surfaces; avoid making a broad green palette a second brand. Existing Store teal accents remain secondary.
- Research, observed checks, and remaining device/accessibility checks: [mobile UX review](docs/mobile-ux-review.md).

## Billing and Razorpay review pages — 5 December 2026 (released)

- **Billing.** Voxlae Creator billing is implemented with Razorpay Subscriptions:
  - trial and plan lock
  - Account → Billing tab (plan, cancel, payment history)
  - trial notice and "Choose a plan" gate for Store, DM and tools
  - checkout confirmation, signed and once-only webhooks at `/webhooks/razorpay`
  - cancel at period end; account deletion cancels a live mandate and keeps payment records
- **Off until configured.** Billing stays off until the five `RAZORPAY_*` settings exist, so nothing locks before then. V55 adds the billing tables and is applied locally only.
- **Public pages.** New `/pricing`, `/about`, `/contact`, `/refund-policy` and `/shipping-policy`. `/terms` and `/privacy` are updated for the Store, plans and providers. Privacy now says the database is in Japan and photos are in Cloudflare Asia-Pacific. A Company footer column and sitemap entries were added. The legal header moved from purple to the navy brand.
- **Checks passed:**
  - integration suite including `test-store-billing.mjs` (fake Razorpay), unit tests, typecheck and production build
  - `pnpm cf:build`
  - Ego Lite checks of pricing (1440/390), About, refund, contact, the trial notice, the Billing tab and the plan gate (1440/390)
- **Razorpay account (5 December 2026):** a new, separate Voxlae account was created with the founder entering the OTPs and PAN. In test mode it has keys, both plans and the webhook (`voxlae.com/webhooks/razorpay`, `subscription.*`). The founder's two other Razorpay accounts were not changed. A real **test-mode checkout passed** locally: Visa test card, ₹5 refundable authorisation, first charge deferred to the trial end, confirm stored `authenticated`, cancel worked on Razorpay.
- **Not verified:** UPI AutoPay, a renewal charge, webhook delivery (production answers 404 until deploy) and live mode. Live mode needs Razorpay's website review and KYC/bank after deploy; plans and webhook must then be recreated in live mode.
- **Live payments (5 December 2026, 02:47 IST, founder: "go live"):** the Voxlae Razorpay account (`acc_U85V0eFa9W9aaU`) is activated, and `voxlae.com` is approved. Set up in live mode:
  - live API keys, without an IP allowlist (Workers have no fixed egress IPs), after the founder's OTP
  - live plans ₹199/month and ₹1,990/year
  - live webhook `voxlae.com/webhooks/razorpay`, all 10 `subscription.*` events, alerts to support@

  The five Worker secrets now hold the live values. The local copy is in the git-ignored `.env.production`; `.env.local` keeps the test keys. `creator_billing_config.started_at` was reset to 4 Dec 21:17 UTC, so every account's 14-day trial runs from go-live. Test billing rows were removed. The live endpoint accepts only the live webhook secret. Razorpay's own test-mode deliveries reached the deployed endpoint before the switch. **Not yet seen:** a real live payment, a renewal and UPI AutoPay.
- **Released 5 December 2026** (PR #6, merge `4780287`, Workers Builds). Production DB migrated to V55 first. Released with test-mode settings and switched to live the same night (see above). Release record: [5 December release](docs/releases/2026-12-05.md). Details: [billing](docs/billing.md).

## Reliability and activation follow-up — 2 December 2026

Implemented locally following the improvement review and released under the founder’s 2 December authorization:

- Challenge-bound signup and password/session race fixes described above; V51 validated locally and applied to the verified production Supabase target.
- Store recovery/conflict handling, inline validation/focus, undo and compressed image selection/cropping; server request/document/image bounds and saved-document publication validation.
- Actual Overview setup checklist and corrected onboarding next-step copy. Phone-sized caption preview cards now reserve space for the keyword badge so wrapped text remains readable. Signed-out protected/role/admin guards redirect to sign-in, preventing a password-change sign-out race from landing on Home. Auth-page and authenticated non-admin restrictions remain.
- First-party activation milestones and server-authorized admin funnels (V52 applied locally and in production). Only first timestamp, account ID and an allowed event name are stored; deletion cascades. Server milestones follow successful operations; browser submission is limited to a published Store link-copy intent. Measurement failures do not fail the product action. DM route instrumentation observes successful configuration; delivery, builder, OAuth exchange and webhook engines were not rewritten.
- Reports use new account cohorts from the rollout timestamp and require ordered steps independently for Store and DM. New email accounts are created **after verification**; signup-form abandonment, signup-source attribution and historical backfills are not implemented. Counts are not revenue, deliveries or audience conversions.
- `pnpm check`, `pnpm test`, `pnpm test:integration`, documented local setup, and `.github/workflows/checks.yml` for disposable-database migration/build/API verification. No new dependencies. Hosted Actions jobs could not start because of the GitHub account billing lock; equivalent local checks passed from an isolated checkout.

Design, limits, metric definitions, rollout and rollback notes: [reliability and activation details](docs/reliability-and-activation.md). Pricing, payment provider, entitlements and native commerce remain pending discussion; this request did not approve choosing them.

## Future plan and dependencies

### Hosting comparison — 3 December 2026

The founder requested a Vercel-versus-Cloudflare assessment before new commerce implementation, then clarified **a preference to consolidate on Cloudflare and avoid another Vercel subscription**, with no urgent cutover. Follow-up authenticated account evidence changed the initial stay-on-Vercel recommendation. The [updated hosting analysis](docs/hosting-comparison-2026-12-03.md) now recommends **Cloudflare as the intended application-hosting target, starting with a staged compatibility migration before new commerce work**, while keeping Vercel live until parity is proven and retaining Supabase PostgreSQL initially. This is a recommendation and recorded preference, **not approval to deploy, change DNS, buy services or migrate the database**.

Read-only Ego Lite verified production `prod`/`3abfc8a` on a **Hobby** workspace. Voxlae-scoped last-30-days usage showed about 8.4K CDN requests, 1.4K function invocations and 4 minutes active CPU; this is infrastructure usage, not unique people or confirmed revenue. Public DNS remains Hostinger. Follow-up Cloudflare inspection verified **Workers Paid ($5/month + usage) already active**, plus an active R2 Paid subscription. Its 7 November–7 December period showed 66.57K/10M requests and 3.82M/30M CPU ms with $0 estimated Workers usage charges excluding plan fees. Adding Voxlae shares this existing subscription/allowance; there is no new per-app Workers base fee, but usage can add cost. The inspected domain inventory had three Free zones and no Voxlae domain; its two Workers applications did not include Voxlae. No Pro website plan was established by this inspection. Migration findings remain: current OpenNext peer requirements exclude Next 16.3.5; the DM's 90-second `after()` budget does not map to Workers' 30-second post-response window; Hyperdrive needs a deliberate change from the current `prepare:false`/session-pool/client lifecycle. D1 is not a drop-in replacement for this PostgreSQL app. No code, hosting plans, DNS, production configuration or deployment changed. Migration-first sequencing is the founder's consolidation preference, not a payment-provider requirement.

### Payments, selling and Store completion research — 3 December 2026

The founder requested research on payments, paid 1:1 sessions (interpretation of “11 sessions”), digital selling, automation and completing the present Store for mobile/laptop. [Dated research and proposed sequence](docs/commerce-and-store-research-2026-12-03.md) compares official provider documentation with current Store code. This is **research only**: no provider, fees, seller countries, subscription price or implementation is approved; no application code or deployment changed.

Recommendation pending founder/provider validation: separate Voxlae SaaS billing from creator sales; evaluate approved direct-to-creator merchant settlement first for the subscription packaging direction. For an India seller pilot, investigate Cashfree Embedded Payments and Razorpay Technology Partners; split-settlement products are conditional alternatives. Razorpay Route publishes turnover/INR restrictions and stale fiscal-year references; Stripe India onboarding is invite-only. International buyer acceptance does not establish global creator payouts. Business entity and launch seller countries remain unconfirmed. The report also covers private file delivery, booking options, durable automation, normalized commerce records and mobile/desktop acceptance criteria. Existing Store/DM behavior remains unchanged.

### Weekly research and growth review

The founder will share the same [Grok research URL](https://voxlae-com-seo-aeo-and-launch-growth-tyry.pages.grok.bot/) each week. Re-read the current report, compare it with the dated baseline, verify claims against code/primary sources, implement useful authorized fixes and update the ledger. This is not an automatic scheduled task. Workflow and prioritized remaining ideas: [weekly growth review](docs/weekly-growth-audit.md); first review: [12 November 2026](docs/audits/2026-11-12.md).

Implemented locally from the first audit:

- Homepage/FAQ/footer and default sharing copy now describe Instagram DM + the implemented Store; native commerce remains explicitly planned. Original fox and founder headline retained.
- Product pages `/instagram-comment-to-dm`, `/link-in-bio-store`; sourced comparisons `/manychat-alternative`, `/linktree-alternative`, `/compare/voxlae-vs-linkdm`; practical guide `/guides/instagram-comment-to-dm`. Server HTML, per-route canonicals and share cards, sitemap and internal links are implemented. No competitor price superiority, free DM tier, reviews or outcome figures claimed.
- Two browser-only, rule-based tools: caption templates and an engagement calculator. Following the founder's UI/packaging review, `/tools` and its two child pages are **public previews** with subscription positioning. Working forms are inside `/influencer/tools/comment-keyword-generator` and `/influencer/tools/engagement-rate-calculator`, under the existing creator workspace guard. No AI, scraping or provider calls. **Paid-entitlement checks and billing are still pending**; do not claim the guard verifies payment.
- Public navigation is **Home, Store, Instagram DM, More tools, Compare**. Avoid the ambiguous labels Resources or Creator tools for only the two helpers. `/tools` is the caption-builder/engagement-calculator overview. `/compare` contains the three comparisons, with the setup guide as supporting help. `/guides` and `/resources` permanently redirect directly to `/compare`; the guide detail URL stays unchanged. Navbar Store and Instagram DM point to `/#creator-page` and `/#instagram-dm`, including from other pages. The detailed SEO product pages remain optional deep links rather than required navigation detours. Comparison pages promote Voxlae through its implemented creator workflow, Store, customization and publication controls. Competitor facts/sources and material limitations stay accurate; do not invent price/speed/feature advantages. No competitor recommendation sections or equally prominent competitor hero branding. Those pages now use illustrated product previews, comparison tables or a guide contents/step layout, with shared brand typography, navy/orange CTAs and FAQs. Tool forms use an editing/results workbench; the same components are reused inside the workspace.
- The homepage preserves Store, DM, the creator journey and global audience sections before a smaller supporting captions/post-metrics section. The extra toolkit hero CTA was removed; no repeated TOOLKIT badge, free claims or toolkit-first product hierarchy. `/tools` and `/compare` are included in the sitemap. Home and the logo open the actual landing page even when signed in; the public homepage no longer uses PublicOnlyRoute. Signed-in visitors get a separate Open workspace action and the homepage CTA opens their workspace. Signin/signup guards are unchanged.
- Legacy `/f/` profiles removed from the sitemap and marked noindex without deleting data. Auth/app routes have noindex headers; Vercel preview configuration excludes the entire preview. Robots allows crawlers to read noindex and keeps API/click redirect routes disallowed. Removed the root canonical inherited by unrelated pages.
- Global Providers Suspense was narrowed to query-reading client pages so public Store 404/308 responses settle before a loading shell streams. No DM engine changes.
- `scripts/audit-seo.mjs` records read-only live/local HTML/header snapshots for weekly comparison. `scripts/test-store-seo.mjs` covers publication/search eligibility and share cards using temporary local fixtures.

Research corrections: Linktree already supports Instagram auto-replies, so DM + Store alone is not unique. The report's HTTP 500 did not reproduce; apex/www HTTP reached the HTTPS apex. Live production still served the old multi-role title/empty initial body on review. Those fixes were local-only at the November review and were deployed in the authorized 2 December release. No search-engine submission, directory listing, social posting or outreach occurred. GSC/Bing ownership, real indexing, acquisition metrics and physical-device checks remain unverified.

Retained ideas include a real template gallery, opt-in creator showcase/case studies, signup-source attribution, UTM/bio tools, selected launch directories and partnerships. They need validation or launch dependencies; the research's entire 30/60/90 plan is not approved implementation scope. The founder clarified **add research tools only if needed**: keep the current caption/calculator pair; the bio generator, remote link audit, affiliate disclosure templates and UTM builder remain proposals. IndexNow, referrals and premium entitlements are not implemented.

### Next major discussion: payments

Decide the payment provider and seller model before implementing commerce. Open questions: creator eligibility/onboarding, supported countries/currencies/payment methods, payout flow, platform fees, refunds/disputes, failed payments, tax responsibilities, and billing. UPI, international payments, and automated payouts are **not currently promised capabilities**.

After discussion and integration:

- **Digital products:** upload/storage, product details/pricing, checkout, server-verified payment, secure automatic delivery/access, order history, customer support/refunds. A product card alone is not a complete sales flow.
- **Paid 1:1 meetings:** service/duration/pricing, availability, time zones, calendar sync/conflict prevention, payment, confirmed booking/meeting details, reminders, rescheduling/cancellation.

### Later platform connections and scheduling

The first founder-approved deployment completed on 2 December. Platform connections/scheduling remain a separate future scope. Instagram, Facebook, LinkedIn, and X need platform-specific OAuth/permissions, media validation, durable jobs, time zones, retries, and publish/error status. Do not label a draft calendar as live publishing. Historical decisions about the existing DM engine's queue/cron architecture do not automatically govern a new scheduling system; do not rewrite DM to build it.

### Retained backlog, not committed launch scope

- DM tracked links and source-to-click attribution.
- Lead magnets, free resource delivery, email capture/contact lists and exports.
- Paid plans, usage tracking, and billing.
- Affiliate merchant integrations, confirmed orders, commission and payout ledgers. Existing affiliate URLs alone cannot verify commissions.
- Further supported automation triggers/templates without AI.
- Useful optional Instagram insights; YouTube connection/analytics are secondary and must not gate DM access.
- Account Payments/Notifications as those workflows become real.

The ordering beyond the explicit dependencies is open to founder discussion and creator feedback. Do not invent dates or treat the entire backlog as approved for immediate implementation.

### Business and marketing still to decide

The founder now wants a subscription that opens the tools; this is the current packaging direction. **4 December 2026 founder decisions:** Voxlae will earn from both a subscription and commissions on creator sales, applied to different services. **Razorpay is the chosen payment provider.** Launch pricing should be **below market** to attract creators (exact prices not set). Prices, commission rates, how commission is collected, billing cycle, limits, provider and implementation have not been approved. Taking commission out of the buyer's payment (split settlement) makes Voxlae an e-commerce operator collecting consideration under GST Section 52, which requires GST registration regardless of turnover. Razorpay Route also publishes turnover eligibility thresholds. The recommended direction is direct-to-creator settlement, with commission charged to the creator separately or earned through a provider partner programme; this needs CA and provider confirmation. **5 December 2026 founder decisions:** one **Voxlae Creator** plan with Store, Instagram DM and tools at **₹199/month or ₹1,990/year** (two months free), with a **14-day free trial** (no card). The founder asked Claude to set prices below the Indian market. Third-party comparisons in December 2026 put SuperProfile Creator at ₹499/month plus 5% per sale, Topmate at ~10% plus fees, and Indian DM-only tools at ₹99–₹699/month. The planned commission on future in-Store checkout is **3%**, not live. **Razorpay handles Voxlae subscriptions only in this release.** Buyers keep paying creators on the creators' own checkout links; creator-sales checkout waits for CA and provider advice. **After the trial without payment** the public Store stays live, while Store editing, new or re-enabled DM automations and tools are locked behind "Choose a plan". Existing DM automations keep running, because pausing them would change the DM engine. A **new Razorpay account** for Voxlae is to be created under the founder's Razorpay login (Ego Lite profile "Md"). Public contact uses support@ (help, refunds, data), contact@ (business) and info@ (legal); all are aliases of the founder's Workspace mailbox. Everything ships in one deploy after the pre-release check. Affiliate partnerships are still ideas. Validate the first creator segment, differentiation, willingness to pay, and acquisition channels. Research should cite current evidence and separate facts from hypotheses.

## Implementation map for future agents

| Area | Starting points |
| --- | --- |
| Framework/version | `package.json`; installed Next guides under `node_modules/next/dist/docs/` |
| Creator identity/access | `src/domains/identity/`, `src/lib/auth.ts`, `src/context/UserContext.tsx`, `src/utils/roleRoutes.ts` |
| Signin/signup | `src/components/auth/AuthPage.tsx`, `src/components/common/AuthModal.tsx`, `src/components/common/GoogleSignInButton.tsx` |
| Onboarding | `src/components/setup/InfluencerSetupDialog.tsx`, `ContentCategorySelect.tsx`, `RoleSetupGate.tsx` |
| Dashboard | `src/views/Home/Home.tsx`, `src/styles/pages/WorkspaceHome.css` |
| Layout/navigation | `src/components/layout/DashboardLayout.tsx`, `Sidebar.tsx`, their CSS, `src/styles/Mobile.css` |
| Account | `src/views/AccountPage.tsx`, `src/styles/pages/Account.css` |
| Existing DM engine/UI | `src/domains/automation/`, `src/components/automations/`, `src/views/AutomationsPage.tsx`; preserve behavior |
| DM connection-card presentation | `src/components/automations/ConnectGate.tsx`, `src/styles/components/InstagramConnectCard.css` |
| Store editor/client | `src/views/StorePage.tsx`, `src/api/store.ts`, `src/components/store/` |
| Store server/public | `src/domains/store/`, `src/app/api/store/`, `src/app/s/[slug]/` |
| Database | `db/migration/V49__single_creator_workspace.sql`, `V50__creator_stores.sql`, `src/db/schema.ts` |
| Marketing copy/SEO | `src/app/page.tsx`, `src/views/Home.tsx`, `src/content/landing.ts`, `src/app/sitemap.ts` |
| Marketing resources/tools | `src/content/marketing.ts`, `src/components/marketing/`, `src/app/tools/`, `src/styles/pages/Marketing.css` |
| Changeable links | `src/domains/links/`, `src/app/(product)/r/[code]/`, `src/app/api/links/`, `src/components/links/`, `db/migration/V56__short_links.sql` |
| Store search/sharing | `src/domains/store/seo.ts`, `src/app/s/[slug]/page.tsx`, `src/app/og/s/[slug]/route.tsx` |
| Billing | `docs/billing.md`, `src/domains/billing/`, `src/app/api/billing/`, `src/app/webhooks/razorpay/`, `src/components/billing/`, `db/migration/V55__creator_billing.sql` |
| Reliability/auth/activation | `docs/reliability-and-activation.md`, `src/domains/activation/`, `src/app/admin/activation/`, `db/migration/V51__signup_challenges.sql`, `V52__creator_activation.sql` |
| Weekly audit | `docs/weekly-growth-audit.md`, `docs/audits/`, `scripts/audit-seo.mjs`, `scripts/test-store-seo.mjs` |

Stack: Next.js 16.3.5, React 19, TypeScript, PostgreSQL, Drizzle, Flyway, pnpm. Read installed framework documentation rather than relying on older Next conventions. Flyway owns migrations; `scripts/db.sh` reads `.env.local`. Verify the target before executing it. `NEXT_PUBLIC_*` configuration is compiled into browser builds; changing it requires rebuilding. Access-mode and automation feature flags still apply; verify current configuration without exposing values.

## Verification and remaining work

2 December verification: final `pnpm check` and production build passed. Full lint has zero errors and 163 remaining migration-debt warnings. Editor/route-guard regressions, auth security and creator-auth integration, Store persistence/SEO and activation checks passed against local targets. Security review caught and closed an extra in-flight old-password login race; deterministic regressions cover that and refresh-rotation/password changes. V51/V52 were applied locally; all 52 migrations also succeeded from empty in a disposable local database that was removed afterward.

Browser checks used a temporary local account and separate production server: incomplete draft navigation recovery, invalid Save from Appearance returning focus to the Editor field, remove/undo, 409 export/keep-local and stale load-latest recovery, mobile crop/zoom/position/compression, publication/public image decoding, link-copy progress, admin funnel rendering and 390px overflow checks. The mobile caption illustration was checked at 320px after correcting its text/badge overlap. Password-change UI now lands on `/signin` with the token cleared; unauthenticated Store navigation also lands there. Seeded local verification (no outbound mail) completed the challenge-aware OTP screen and onboarding, recording verification/setup milestones. Real email/Google/Meta, physical-device keyboards and hosted CI execution remain unverified. Temporary local fixtures and test servers were cleaned up. These initial checks preceded the authorized production release; see the current production status and release record above.

Historical checks from the implementation: builds and TypeScript passed; targeted lint had no errors (some existing effect warnings remain); local Store integration checks passed for ownership, name races, URL validation, stale saves, publication isolation, tracking deduplication, reports, unpublishing, and RLS. Browser checks covered representative mobile/desktop layouts and Google SDK blocked-download/retry recovery. These are recorded results, not tests rerun on every future checkout.

Before release, complete the broader regression testing the founder deferred, physical iOS/Android keyboard checks, assistive-technology checks, real auth/email/platform integration checks as appropriate, and production configuration/migration review. Never claim a visible Google button proves a full account login or that a UI fixture proves live publishing/payment behavior.

12 November audit verification: production build/TypeScript and targeted lint passed; new local Store SEO/publication tests and the existing Store persistence/security checks passed. Browser checks covered caption updates, calculator normal/zero/invalid inputs, desktop comparison layout and 390px mobile sizing with contained table scrolling. All eight new marketing/tool OG endpoints returned PNGs. Vercel preview noindex configuration was checked locally; no preview deployment was created. Evidence and remaining work are in the dated audit. These results do not replace deferred release, real-auth or physical-device testing.

12 November UI follow-up: resource/tool redesign built and typechecked locally. Targeted lint had no errors and one existing Overview effect warning. Ten public resource/tool routes were checked at 320/390/768px with one H1 and no horizontal page overflow; all eleven sampled public pages returned 200 with canonicals and parseable emitted JSON-LD. Public tool pages contain no working input forms. Workspace caption editing/style changes and calculator 10%, zero and invalid cases worked; navigation Escape restores toggle focus. The explicit Home navigation was tested while signed in and stays on the landing page. `/resources` and `/guides` return 308 directly to `/compare`. Light/dark presentation was inspected. Cross-page Store/DM section links were browser-tested; the legacy ScrollToTop now skips hash navigation so it cannot override the target scroll. Home without a hash still returns to the top. Public tool and guide actions now send signed-in creators directly to the relevant workspace tool. These are UI checks, not verification of subscription access or production deployment.

Do not advertise native checkout, paid meetings, payouts, scheduler publishing, or verified affiliate earnings as available today. Actual search indexing and live marketing output must be rechecked after a separately approved deployment.

## Reading order and historical documents

1. This file: current product direction, decisions, status, and backlog.
2. [Creator workspace](docs/creator-workspace.md): identity/onboarding/migration detail.
3. [Store and roadmap](docs/creator-store-and-roadmap.md): Store contracts and architecture.
4. [Mobile UX review](docs/mobile-ux-review.md): research and verification scope.
5. `HANDOVER.md` and older deployment documents: historical operational context, **not current product scope or authorization to deploy**. Recheck their environment and production-state claims before acting.

When handing off: record what actually changed, what was verified, what remains open, and any founder decision. Keep pending ideas distinct from approved implementation; never include secrets or personal account details.
