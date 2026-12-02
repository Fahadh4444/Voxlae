# Creator Store and workspace scope

Updated 12 November 2026. This records the agreed scope so later work does not bring back the retired multi-role product.

## Current direction

- Creator-only accounts; no role switching or onboarding role choice.
- Keep the working Instagram DM engine, builder, targets, delivery, and webhooks unchanged.
- The homepage is a workspace hub with a general business hero, a DM card, and a separate Launch/Manage Store card. Keep the useful visual hierarchy of the earlier dashboard without making the whole page an automation landing page. It must leave room for future tools.
- Sidebar navigation: Overview, Store, Instagram DM, More tools, and Settings. More tools groups the caption builder and engagement calculator. The profile also opens Account. Admin remains restricted to admins. The user explicitly asked to restore Overview and Settings; do not remove them when adding tools.
- Account uses data-driven Profile, Security, and Appearance tabs. Payments and Notifications can be added when those features are implemented; they are not inactive placeholders now.
- No AI product features.
- Changes stay local. Do not deploy until the user explicitly requests deployment.

## Store v1

Store workflow is inspired by the Editor / Appearance / Analytics / Settings structure documented in [SuperProfile's store guide](https://iris.superprofile.bio/help/cosmofeed/articles/how-to-set-up-your-online-store-link-in-bio), accessed 10 November 2026. The interface is designed for Voxlae, not copied.

A creator claims one available, lowercase name (3–30 letters, numbers, and hyphens). The public address is `/s/name`. A unique database constraint resolves concurrent claims. The address is reserved on creation and stays fixed in this version; the display name remains editable.

Creators can mix links, outbound product recommendations, and collection headings. They can reorder, hide, and remove items. Photos currently use image URLs. Product price/button labels are descriptive text: clicking opens the creator's external seller link. Voxlae does not charge buyers or deliver paid products in this phase.

Appearance includes 24 curated palettes, three layouts (link list, product gallery, editorial), six font stacks, four corner styles, three link styles, three background treatments, and an optional custom accent colour. The same renderer powers the editor preview and public store. Fonts use system/local fallbacks; there is no external font service request per store.

Private draft saves and public publication are separate. Saving never changes the published snapshot. Publishing copies the current saved draft into the public snapshot. Taking a store offline retains its content and analytics. Version checks reject stale saves from another tab. A valid unsaved draft can be recovered from the same browser tab's session storage when its server version still matches.

Analytics counts browser-session visits, distinct item clicks per session, visit-to-click rate, daily activity in UTC, top content, source hostnames, and device classes. It does not claim unique people or track completed sales. Editor previews do not send events. Browser privacy controls and traffic filters can reduce recorded activity. Public tracking is rate-limited; raw IPs are not stored by store analytics. The existing rate limiter receives a daily HMAC-derived key.

Search eligibility is separate from publication: creator opt-in, verified owner email, a display name, a bio of at least 20 characters and at least three visible destination links/recommendations are required for index/follow metadata and sitemap inclusion. Headings/hidden links do not count. Smaller published Stores can still be shared and use noindex/follow. `src/domains/store/seo.ts` provides the shared policy. This is a product quality threshold, not a search-engine rule or a guarantee of indexing.

Public pages include escaped ProfilePage/Person and visible ItemList JSON-LD. Recommendation links use sponsored/nofollow/ugc; ordinary creator links use ugc/nofollow. Sharing uses a generated 1200×630 card from the published name, theme, bio and up to three visible destination titles. The card never fetches arbitrary creator image URLs and is not cached, so unpublishing removes its endpoint immediately. The sitemap uses the publication timestamp, refreshes every five minutes and is invalidated on publish/unpublish. Saving a private draft does not update public content or the publication date. Public missing/unpublished Stores return 404; uppercase names redirect permanently to lowercase.

## Data and API

Flyway `V50__creator_stores.sql` adds `creator_stores`, `store_visits`, and `store_clicks`, all with RLS enabled and no anonymous PostgREST policies. The application's server connection owns access. Foreign keys cascade store data when the account is deleted.

Protected routes use the authenticated creator's user ID, never an owner ID from the request:

| Route | Purpose |
| --- | --- |
| `GET /api/store` | Read the current creator's store or null |
| `POST /api/store` | Claim a name and create a private store |
| `PUT /api/store` | Save `{version, document}`; reject stale versions with 409 |
| `GET /api/store/availability?name=...` | Check a valid name; availability does not reserve it |
| `POST /api/store/publish` | Publish/unpublish `{version, publish}` |
| `GET /api/store/analytics?days=7\|30\|90` | Owner-only aggregate reports |
| `POST /api/store/[slug]/visit` | Public browser-session event for a published store |
| `GET /s/[slug]` | Published store only, with server metadata |
| `GET /og/s/[slug]` | Published-only themed PNG share card; 404 when unavailable |
| `GET /s/[slug]/go/[itemId]` | Record a deduplicated click and redirect to its saved published URL |

Drafts and hidden items are never returned by a public store read. Item URLs only accept HTTP(S) without embedded credentials. Redirect destinations are looked up in the published document; visitors cannot supply a redirect URL. Public content is rendered as escaped React text. No user-supplied scripts, raw HTML, or CSS are executed.

JSON documents were chosen over a table per block because v1 has three bounded block types and atomic snapshot publication. Normalized visit/click tables make analytics independent of edits. If purchases, stock, or large catalogs are added, their transactional records should be normalized separately rather than placed in the store document.

For local migration use `pnpm db:migrate` after verifying `.env.local` points to local PostgreSQL. Applied locally: V50. Deployment and production migration have not been performed.

## Agreed next phases

1. Discuss payments before implementing them: checkout, seller eligibility, currencies, refunds, payout/account setup, and platform fees.
2. After an explicitly approved deployment, start platform connections and scheduling for Instagram, Facebook, LinkedIn, and X. Live scheduling needs OAuth permissions, platform-specific media validation, durable jobs, retries, timezone handling, and delivery/error status. Do not present a draft calendar as live publishing.
3. Extend Account with Payments and Notifications when their behavior exists.

Retain the earlier backlog:

- Tracked DM links and source-to-click attribution, distinct from the store's current item analytics.
- Lead magnets, free resource delivery, email capture, and contact exports.
- Paid plans, usage tracking, and billing.
- Native digital product checkout and automatic delivery.
- Paid 1:1 bookings, availability, calendar sync, and reminders.
- Affiliate merchant integrations, confirmed-order attribution, and commission/payout ledgers. External affiliate URLs alone do not provide verified conversion data.
- Further supported automation triggers/templates without AI.
- Optional useful Instagram insights; YouTube connections and analytics remain secondary and must never gate DM access.

The order beyond the first two phases can be revisited after the payments discussion and creator feedback. Broad end-to-end testing remains deferred at the user's request; checks for new persistence, access controls, and the build are scoped to these changes.

The [weekly growth review](weekly-growth-audit.md) tracks the research-driven marketing fixes and future acquisition experiments separately from commerce/scheduling. Store SEO/publication coverage lives in `scripts/test-store-seo.mjs`; the existing `scripts/test-store.mjs` still covers persistence, access and tracking. Both passed locally on 12 November 2026. No production deployment or migration was performed.

## Navigation and admin access

Admin membership remains the exact, case-insensitive `ADMIN_EMAILS` server allowlist from `src/domains/identity/access.ts`. It is an additional permission, not another account type. Every admin request uses `requireAdmin`; `isAdmin` only controls display. The sidebar includes Settings for admins and creators alike, and cached local browser flags no longer show Admin before the server confirms the session. No admin email configuration was changed in this work.

As the product gains more tools, revisit the mobile navigation capacity rather than removing Overview or Settings. Keep those destinations discoverable and group secondary tools when necessary.
