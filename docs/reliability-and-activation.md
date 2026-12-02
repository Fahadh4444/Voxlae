# Reliability and creator activation — 2 December 2026

This is the local implementation following the project assessment. It does not approve a deployment, pricing, payment provider or new commerce feature.

## Authentication

- V51 adds RLS-protected `signup_challenges`. The random challenge ID binds the pending password/name to that exact emailed code. Resends stay scoped to that challenge; another signup cannot replace its credentials. Verification consumes the challenge and adopts/creates the user transactionally. Old unbound verification screens must restart signup.
- New email signups create a user only after verification. Preexisting unverified accounts can be adopted after mailbox proof; their untrusted credentials/profile are replaced. Verified accounts are not overwritten.
- Google requires a verified mailbox. Adopting an existing unverified account clears its untrusted password; invite adoption uses the password chosen by the verified invite recipient.
- Password changes and resets write the hash and revoke refresh sessions under a user-row lock. Refresh rotation and email login share that lock; login revalidates the password and creates its refresh token inside it. This prevents an in-flight old-password login or rotation from creating a renewable session after revocation.
- Password changes clear the browser refresh cookie and sign the current user out. Signed-out route guards agree on `/signin`, preventing a competing Home redirect. Existing access JWTs still expire normally (15 minutes by default); immediate invalidation of every access JWT is not implemented.

Apply V51 before the application release. Pending old verification flows restart signup. If rolling application code back, disable new signup rather than restore the vulnerable credential behavior. Keep the additive table until pending challenges expire; no production rollback was performed.

## Store editing

- Recovery validates a bounded draft structure while preserving unfinished text/URLs. Server saves and publication still require the strict document schema.
- Every edit writes a recovery copy in this browser tab. On a version mismatch the editor retains local content and presents explicit options to keep local edits against the latest version, load the latest server draft, or export JSON. Keeping local edits does not save or publish them automatically.
- A stale API write also creates/retains the recovery copy. Repeated conflicts remain protected by server version checks. If browser storage fails, the editor explains that recovery is unavailable and offers export.
- Inline errors are associated with fields. Save/publish opens the relevant tab/item and focuses the first invalid field. Removal has a one-item undo, preserving order and respecting the 100-item limit.
- Recovery/export is for this browser tab. It is not cloud autosave, cross-device history or an import feature. Closing a tab can remove its session-storage recovery copy.

## Images

Creators can select JPEG, PNG or WebP photos up to 15 MiB and crop/zoom/position them on their device. Canvas re-encoding saves the selected crop without source metadata, preferring WebP with JPEG fallback. Avatar output targets 512×512, cover 1200×500 and item 800×800, with downscaling/compression when needed.

The existing JSONB Store document stores the bounded inline JPEG/WebP asset. This needs no cloud account or new package. It duplicates assets between saved and published snapshots and increases public HTML size; it is a bounded v1 tradeoff, not an object-storage/CDN system. Existing HTTP(S) image URLs remain supported. The server does not fetch arbitrary image URLs.

| Limit | Value |
| --- | --- |
| Encoded image data URL | 240 KiB including prefix |
| Decoded image dimensions | At most 2048 pixels per side |
| Serialized Store document | 1,500,000 UTF-8 bytes |
| Streamed Store PUT request | 1,516,384 bytes, including envelope |

Inline SVG, arbitrary data URL MIME types, malformed base64, mismatched raster signatures and oversized dimensions are rejected. A budget-exceeding change preserves existing content/crop and displays a recovery instruction. Publication revalidates the saved document before copying its public snapshot.

## Setup guidance and activation

Overview shows actual Store progress: address claimed, destination content added, published, link copied. Instagram setup is offered alongside it. Copying a link is intent to share, not evidence of a posted link or audience visit.

V52 adds `creator_activation_config` and `creator_activation_events`, with RLS and an event allowlist. Milestones store only account ID, milestone name and first timestamp. Account deletion cascades to these rows. There are no third-party trackers, advertising identifiers, message content, destination URLs or IP addresses in these events.

Server-confirmed actions record `account_verified`, `setup_completed`, `store_created`, `store_published`, `instagram_connected` and `automation_enabled`. The browser can submit only `store_link_copied`; the server verifies the caller owns a published Store. This client signal can be forged by the account owner and is not a verified business outcome. Measurement failures are logged without identifiers and must not fail the product action.

`/admin/activation` and its API require admin authorization. Reports use 7/30/90 UTC calendar-day account cohorts, clipped to the V52 rollout timestamp. Historical milestones are not backfilled. Each funnel requires the displayed steps in timestamp order:

- Store: account created → verified → setup → Store created → Store published → link copied.
- Instagram DM: account created → verified → setup → Instagram connected → automation enabled.

Each account counts once per step. Step conversion is that count divided by the preceding step count; a zero denominator displays a dash. Tool paths are independent. Milestones are cumulative through report time, even if the creator later unpublishes or disables a tool. New cohorts have less time to complete. Deleted accounts and missing tracking events reduce counts.

New email account creation follows verification, so this report does **not** measure signup-form abandonment or unverified challenge attempts. Signup-source attribution is not implemented. Store visitor/click analytics remain separate from product activation; neither represents sales or revenue.

## Checks and rollout

`pnpm check` covers TypeScript, lint and deterministic Store editor/route-guard tests. `pnpm test:integration` requires local database/app targets and covers security/auth, Store publication/SEO and activation with temporary fixtures. `.github/workflows/checks.yml` creates disposable PostgreSQL, applies Flyway migrations, builds the app, starts a local production server and runs those checks. The hosted Actions workflow has not been executed in this session.

Both V51 and V52 were applied to the verified local database. All 52 migrations were also applied from empty in a disposable local database, which was removed afterward. No production migrations, external platform connection, message delivery or deployment were performed.

Pricing, payment provider and paid entitlements still need the founder's decisions. Real Google/mail/Meta integration and physical iOS/Android keyboard behavior remain separate release checks. See PROJECT_MEMORY for final verification results.
