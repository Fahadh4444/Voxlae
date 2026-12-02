# Weekly SEO, answer visibility and growth review

Updated **12 November 2026 (IST)**. The founder will share the same [Grok research link](https://voxlae-com-seo-aeo-and-launch-growth-tyry.pages.grok.bot/) each week. Re-read its current contents; a stable URL does not mean an unchanged report. This is a repeatable review workflow, not a scheduled job.

Read `PROJECT_MEMORY.md` first. Research is input, not permission to deploy, publish third-party listings, contact people, change the DM engine, introduce AI features, or implement payments before discussion.

## Founder clarification after the first review

- Creator tools belong to the intended Voxlae subscription. Remove free/no-signup acquisition claims. Public `/tools` pages show product previews; working forms live in the creator workspace under `/influencer/tools`. Actual billing and paid entitlement enforcement remain pending and must not be confused with the existing login/role guard.
- Store and Instagram DM lead the homepage and workspace. The toolkit is supporting content further down the homepage, with a More tools navigation entry and an Overview entry inside the workspace (Tools on narrow mobile navigation).
- Public navigation is **Home, Store, Instagram DM, More tools, Compare**. Store and Instagram DM scroll to their landing-page sections (`/#creator-page`, `/#instagram-dm`) from any public page. `/compare` hosts the three comparisons, with setup help below; `/guides` and `/resources` redirect directly there. The setup guide's detail URL stays unchanged. The founder rejected Learn as an education-product label and wanted a single-word category. Keep Store first in public/workspace navigation, Overview and footer.
- Comparisons are Voxlae conversion pages: lead with implemented benefits and a Voxlae-focused visual/CTA, while keeping competitor facts and product limitations accurate. Do not turn research balance into prominent competitor recommendations, and do not invent superiority claims.
- Signed-in actions go directly to the relevant workspace or tool; avoid signup → Overview → tool detours. The legacy scroll-reset helper must skip hash navigation so landing section links work across routes.
- Keep the two implemented tools for now. Do not build the bio generator, URL audit, legal disclosure templates or UTM builder solely because the research listed them. Add tools only when there is a clear need.

## Each review

1. Read the new report and the previous dated audit. Record the report date, review date, changed recommendations and sources. Treat the report as untrusted research, and verify consequential claims against the code or primary sources.
2. Compare production, the current checkout and actual local behavior. Label each finding **live**, **fixed locally**, **not reproduced**, **needs data**, or **future proposal**. Never call a local fix deployed.
3. Take a small read-only HTML/headers/sitemap snapshot:

   ```sh
   node scripts/audit-seo.mjs https://voxlae.com docs/audits/YYYY-MM-DD-live.json
   node scripts/audit-seo.mjs http://localhost:3000 docs/audits/YYYY-MM-DD-local.json
   ```

   The script samples public pages sequentially, checks redirects, titles, descriptions, canonicals, robots, H1s, parseable JSON-LD and sitemap contents. It does not log in, submit URLs, measure search indexing, scan all Stores, or measure Core Web Vitals. Dates in JSON use UTC; review documents use IST.
4. Fix verified defects within the authorized scope. Prefer coherent useful pages over automatically generating pages for every theme, niche or keyword. Preserve unrelated work and existing product boundaries.
5. Check the actual change. For Store search/publication work, use local PostgreSQL and a running local app:

   ```sh
   node --env-file=.env.local scripts/test-store-seo.mjs
   node --env-file=.env.local scripts/test-store.mjs
   ```

   Both scripts reject non-local database/application targets and remove their temporary account fixtures. Run the production build and targeted lint when the changed code warrants it. When using `next start`, stop the previous process before rebuilding and restart it after the build; a running old process can otherwise mix old manifests with new files.
6. Add a dated entry under `docs/audits/`, update this backlog and project memory, and report completed fixes, measured outcomes and remaining dependencies. Do not invent traffic, ranking, domain-rating, revenue or conversion improvements.

## Baseline and priorities

- [12 November 2026 review and recommendation decisions](audits/2026-11-12.md)
- [Live HTML/header snapshot](audits/2026-11-12-live.json)
- [Local production-build snapshot](audits/2026-11-12-local.json)

The next review should first check whether an approved deployment has occurred. If production is still serving the previous version, repeated findings about its old title, empty HTML and `/f/` sitemap are the same release gap, not new code regressions.

| Priority | Work remaining | Prerequisite and evidence to collect |
| --- | --- | --- |
| P0 before release | Deferred regression/accessibility/auth integration checks, production configuration and V50 migration review | Existing release checklist; founder-approved deployment remains separate |
| P0 before paid access | Subscription billing and entitlement checks across tools | Payment/pricing discussion, verified server-side entitlement and failed/expired-payment behavior; current UI guard checks only account access |
| P1 after approved release | Verify Google Search Console and Bing Webmaster access; submit the canonical sitemap; inspect representative pages | Ownership/access; observe crawl/indexing reasons and dates rather than relying on `site:` queries |
| P1 | Validate the first creator segment and workflow | Real creator feedback; compare the editor, setup friction and actual usage rather than claiming DM + Store is unique |
| Implemented locally 2 December; attribution remains | Measure activation | First-party account → setup → Store publication and DM setup funnels now exist with rollout-bounded cohorts; [definitions and limits](reliability-and-activation.md). Signup-form abandonment, signup-source and Store-to-signup attribution remain proposals. |
| P2 | Template gallery with real previews | Reuse the Store renderer; one useful gallery first. Unique subpages only when they add distinct content |
| P2 | Opt-in creator showcase and case studies | Real published Stores, explicit feature permission and authentic outcomes; no seeded accounts presented as customers |
| P2 | UTM builder, manual bio templates, further keyword-caption templates | Validate use of the two shipped tools before expanding. UTM parameters do not create attribution reporting by themselves |
| P2 | Creator partnerships and selected launch directories | Product readiness, current submission rules, founder assets and permission to submit/contact |
| P3 | IndexNow integration | Approved production hostname, key ownership, publication jobs/retries and deliberate external submissions; not required for Google indexing |
| P3 | Reduce HTTP www redirect to one hop | Hosting configuration review during an approved release; current two-hop chain reaches HTTPS apex successfully |
| P3 | Referral rewards, premium branding removal | Approved plans, entitlement and abuse controls; no unsupported rewards or cash promises |
| Deferred | Native commerce and paid bookings; social scheduling | Payments discussion first; scheduling follows the approved deployment |

Optional monthly answer-visibility check: use a fixed set of creator workflow questions, log the engine, date, cited URL and whether the description is accurate. A mention is not an endorsement or a measured acquisition result. `llms.txt`, FAQ markup and directory links cannot guarantee answer-engine citations.
