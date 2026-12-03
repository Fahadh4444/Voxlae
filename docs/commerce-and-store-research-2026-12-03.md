# Payments, digital products, 1:1 sessions and Store completion

Researched **3 December 2026**. Owner: primary Codex session, with an independent payment-provider research specialist (run R1). Status: **research and proposed scope only**; no provider selected, accounts opened, paid services purchased, application changes made, or deployment authorized. “11 sessions” is interpreted as **1:1 sessions**, pending correction.

## Recommendation

Extend the present Store into a focused creator commerce product. Retain the working editor, themes, publication controls, creator accounts and Instagram DM engine. Add native digital downloads first, then paid 1:1 appointments. Build orders, fulfillment and booking management alongside the buyer flow; checkout alone does not complete the product.

Keep two money flows separate:

1. **Creator → Voxlae:** subscription billing and server-enforced access to tools, following the founder's existing packaging direction.
2. **Buyer → creator:** individual purchases, refunds, disputes and provider-managed seller settlement. These require an approved platform/seller integration. A standard merchant checkout is not evidence that collecting for many creators is permitted.

For an India-based business launching with Indian sellers, **Cashfree Embedded Payments with approved creator merchant accounts and direct settlement is the first candidate to investigate**, with Razorpay Technology Partners as an alternative. This best matches the existing subscription packaging direction. Use Cashfree Easy Split or Razorpay Route if the agreed funds flow needs splitting or platform commissions. This is a recommendation to validate eligibility, not a finding that Voxlae has approval. For sellers worldwide at launch, resolve the business entity and country-by-country payout coverage first; neither domestic split payments nor international card acceptance establishes worldwide seller payouts.

The founder has not yet confirmed the business country or first seller countries. These could reverse the provider recommendation. Retain global product positioning even if payment onboarding initially supports a narrower seller cohort.

## What exists today

Reviewed repository HEAD `3abfc8a`, current project memory and the following code:

| Area | Evidence and implication |
| --- | --- |
| Store item model | `src/domains/store/types.ts`: `link`, `product`, `heading`; product price is display text, not a chargeable amount. |
| Public renderer | `src/components/store/StoreFront.tsx`: all non-heading items open saved outbound destinations, currently in a new tab. Native purchases need separate actions and detail routes. |
| Editor | `src/views/StorePage.tsx`: Editor, Appearance, Analytics, Settings; draft recovery, validation, separate publish, mobile preview and save bar already exist. Extend these rather than replace them. |
| Responsive styling | `src/styles/pages/Store.css`, `StoreFront.css`: desktop sticky preview; preview dialog at narrower widths. Public gallery keeps two columns even below 480px, reducing product title/action sizes. This is a source-based design concern to validate with realistic commerce content, not a newly observed runtime failure. |
| Publication | `src/domains/store/service.ts`: private draft and public JSONB snapshot are separate. Transactional commerce must preserve this boundary. |
| Images | `src/domains/store/images.ts`: bounded inline images and a 1.5 MB Store document. Paid files do not belong in this JSONB document. |
| Database | `src/db/schema.ts`: Store/tracking tables exist; no native order, payment, payout or booking implementation found in the reviewed current Store path. The old `creator_plans` table stores generated planning content, not subscription entitlements. |
| Identity/email | Existing custom application identity and `src/lib/mailer.ts`. Do not assume Supabase Auth identity is interchangeable with the application's numeric user IDs. Email transport exists; actual commerce message delivery remains unverified. |

The existing click analytics cannot be called sales or revenue. Existing external recommendations must keep working when native offers are added.

## Payment decision

Official-source comparison, observed 3 December 2026:

| Candidate | Relevant evidence | Recommendation and limits |
| --- | --- | --- |
| **Cashfree Embedded Payments** | Facilitates direct payments between platform businesses and end users, with settlement to the business's designated account. Partner KYC and individual merchant verification/approval apply. [Official product](https://www.cashfree.com/embedded-payments/). | First approval inquiry for an Indian creator pilot with separate Voxlae subscription billing. Approval of this exact model, creator categories and countries remains unknown. |
| **Razorpay Technology Partners** | Official programme covers platform/marketplace integrations with partner KYC and OAuth. [Technology Partners](https://razorpay.com/docs/partners/technology-partners). | Alternative direct-merchant integration to investigate. Do not assume this removes Route eligibility requirements for every possible funds flow. |
| **Cashfree Easy Split** | Supports vendor settlement and refund allocation. Current vendor API requires KYC and an India-registered phone, with IFSC/bank or UPI destinations. [Product](https://www.cashfree.com/easy-split/split-payment-gateway/), [vendor API](https://www.cashfree.com/docs/api-reference/payments/latest/easy-split/create-vendor). | Candidate for domestic split settlement. No published Route-like turnover threshold was found, which does not prove exemption or low-turnover approval. Worldwide seller support is unestablished. |
| **Razorpay Route** | FAQ states domestic platform turnover exceeding ₹40 lakh or export turnover exceeding ₹5 lakh; transfers are INR-only. It still names FY25/FY26. [Route FAQ](https://razorpay.com/docs/payments/route/faqs). | Conditional alternative; reconfirm current fiscal-year rules and eligibility before implementation. International card acceptance does not turn foreign-currency orders into supported Route transfers. |
| **Stripe Connect + Billing** | New India accounts and connected accounts for Indian platforms are invite-only. Self-serve cross-border payouts have a defined regional scope rather than worldwide availability. [India restrictions](https://support.stripe.com/questions/stripe-accounts-are-invite-only-in-india?locale=en-GB), [cross-border scope](https://docs.stripe.com/connect/connect-cross-border-payouts). | Strong conditional option for an eligible entity and seller cohort. India's marketplace-specific charge-type restrictions also need review. [India marketplaces](https://support.stripe.com/questions/stripe-india-support-for-marketplaces). |
| **Paddle** | Its AUP excludes digital marketplaces enabling third-party sellers and human coaching/consulting unrelated to software. [AUP](https://www.paddle.com/help/start/intro-to-paddle/what-am-i-not-allowed-to-sell-on-paddle). | Consider only for Voxlae's own eligible SaaS subscription, subject to approval; exclude for this buyer-to-creator commerce flow. |
| **Lemon Squeezy** | Official docs state new signups are closed and shutdown is 31 March 2027. Marketplace/services restrictions also apply. [Current notice](https://docs.lemonsqueezy.com/), [prohibited products](https://docs.lemonsqueezy.com/help/getting-started/prohibited-products). | Exclude from a new integration. |

Provider acceptance must cover digital files **and** live services, seller onboarding, buyer countries, settlement currency, refund reversals and negative balances. Choose one approved commerce rail initially and keep the internal order model independent of its IDs.

Prefer provider-managed seller onboarding and direct settlement under an approved partner integration. Do not assume arbitrary creator API keys or seller IDs permit that arrangement. An additional transaction commission is not approved.

For **Voxlae's own subscription**, first compare the selected local provider's recurring-payment product against Paddle for an eligible international SaaS offering, or Stripe Billing where account access permits. This decision can differ from the creator-sales provider. Server-side subscription entitlements, renewal/cancellation events and grace rules are required whichever is selected. Local recurring methods are not proof of worldwide recurring coverage.

Cost comparisons must include collection, split/transfer fees, billing add-ons, taxes, FX, refunds, disputes, storage/egress and booking/email jobs. Reference components, not quotes: Razorpay advertises standard India gateway pricing of 2% + GST; Route has additional transfer charges. Cashfree's Easy Split page advertises 0.20%–0.25% of order value **plus collection charges**. Paddle lists 5% + US$0.50 per checkout for eligible offerings. The direct-partner products' negotiated costs and Voxlae's total cost remain unknown. [Razorpay pricing](https://razorpay.com/pricing/), [Route fees](https://razorpay.com/docs/payments/route/faqs), [Cashfree split pricing](https://www.cashfree.com/easy-split/split-payment-gateway/), [Paddle pricing](https://www.paddle.com/pricing).

Before choosing, obtain the actual allocation of refunds, chargebacks, reserves, settlement timing and negative balances in the provider agreement. Stripe documents different platform/connected-account debits by charge type; a provider handling KYC does not resolve all loss liability or who supplies the buyer's invoice. Keep seller tax obligations and Voxlae subscription tax treatment separate and confirm the applicable treatment for the actual entity/countries. [Stripe funds flow](https://docs.stripe.com/connect/charges).

## Store and buyer experience

Offer four clear creation actions: **Add link, Add recommendation, Sell digital product, Offer 1:1 session**. Keep section headings and existing customization. Rename existing outbound recommendations in the editor without breaking saved documents or links.

**Digital product:** cover, title, description, actual numeric price/currency, file types/size, what's included, creator identity, support/refund terms and a clear Buy action. Begin with downloadable PDFs, templates, images and ZIPs. Hosted courses, subscriptions to creator content and streamed video are separate later products.

Buyer journey: Store → product detail → guest checkout → payment processing/confirmation → download and receipt → secure email link to retrieve the purchase later. Do not require a Voxlae creator account from the buyer. Access to purchases still requires an order-bound secure token or verified buyer session.

**1:1 session:** outcome, duration, price/currency, meeting method, availability, buyer timezone and cancellation/rescheduling policy. Buyer journey: service detail → pick available time → temporary slot hold → checkout → verified payment → confirmed booking and calendar invite. Show “payment received, confirming booking” while calendar work is pending. If money arrives after the hold expires and the slot cannot be recovered, offer an explicit resolution/refund flow; never silently promise an unavailable appointment.

**Desktop/laptop:** bounded, readable storefront with a useful product grid and dedicated offer pages; editor and preview side by side when space permits; order/booking tables with filters and a detail panel. The current narrow link layout remains a creator choice, not the sole commerce layout.

**Mobile:** default commerce offers to one column on small phones; two columns only when title, price and action remain readable. Use full-page checkout/booking steps, visible timezone, easy Back navigation, properly labeled fields, clear progress and a primary action above safe areas. Keep Save draft and Publish discoverable. Avoid adding every commerce subsection to the main bottom navigation.

Proposed Store workspace grouping: retain **Editor / Appearance / Analytics / Settings**, and add **Sales** with Orders, Bookings and Customers beneath it. Put seller onboarding/payout status in Store Settings; put the creator's own Voxlae subscription in Account Billing when implemented. Overview and Settings remain discoverable.

Acceptance widths: 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels, plus keyboard-open states and zoom. Require readable long product names, empty/loading/error states, visible keyboard focus, no clipped totals and 44–48px primary touch controls. W3C's reflow criterion uses 320 CSS pixels; a matrix check is not accessibility certification. [W3C reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

## Digital delivery and automation

Use private object storage for paid assets, with server-authorized uploads and short-lived download URLs. Supabase Storage is the first fit to evaluate because Supabase is already in the stack; this does not establish current bucket configuration, cost or production readiness. Keep public preview images separate from private paid files. Validate sizes/types, quarantine unsafe uploads, bind assets to their creator and store immutable product/file versions for existing purchases. Supabase documents private downloads through signed URLs; already-issued URLs cannot individually be revoked, so keep expiry short and stop issuing fresh URLs after access is revoked. [Supabase download documentation](https://supabase.com/docs/guides/storage/serving/downloads).

Start with these automations:

| Trigger | Automatic result | Reliability requirement |
| --- | --- | --- |
| Verified captured payment | Record paid order, grant download access or confirm held booking, notify buyer and creator | Duplicate events produce one fulfillment. |
| Upcoming booking | Email reminder, join/manage link | Durable job, timezone-aware display, cancellation suppresses stale reminders. |
| Refund/cancellation | Update order/access or booking, reverse seller allocation as supported, notify parties | Distinguish requested, pending, succeeded and failed refunds. |
| File/calendar/email failure | Retry and expose actionable status | An email failure does not erase a successful payment. |
| Settlement/dispute event | Update balances and administrative queue | Separate paid, fulfilled and settled states. |

Use a durable jobs/outbox mechanism with idempotent handlers and reconciliation. Reuse the mail transport where appropriate, but keep commerce jobs separate from Instagram delivery. In-process timers are insufficient for bookings and financial fulfillment.

Existing DM automation can send links to the new offer pages using its current behavior. Purchase-triggered Instagram messages, promotional email, WhatsApp/SMS and abandoned-checkout campaigns require their own consent/platform/provider design and are later scope.

## Booking implementation choices

| Approach | Fit and trade-off |
| --- | --- |
| **Native limited 1:1 scheduling + Google Calendar/Meet** | Preferred baseline when owning the branded experience and limiting recurring vendor cost matter. Build weekly availability, date exceptions, buffers, minimum notice, timezone conversion, slot holds, overlap prevention, rescheduling and retries. Google provides free/busy queries and event/conference creation, but these APIs do not themselves provide a complete transactional booking engine. Calendar permission and OAuth review requirements must be checked before release. |
| **Managed coss.com Scheduling** | Candidate when reducing calendar engineering is worth vendor cost and dependency. Official docs support hosts, calendar connections and a hold → charge → confirm flow. Verify sandbox behavior, onboarding and terms before adopting. |
| **External booking link** | Fastest bridge using the existing Store link/recommendation functionality. Suitable for testing demand while provider approval is pending; booking and payment remain with the external service and are not native Voxlae sales. Calendly's documented payment integrations are Stripe and PayPal, so it does not establish a native Indian UPI checkout solution. |

Google references: [free/busy API](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query), [Calendar events and Meet conference creation](https://developers.google.com/workspace/calendar/api/guides/create-events). External option: [Calendly payment FAQ](https://calendly.com/help/payments-faq).

**Do not start from old Cal.com Platform/Atoms tutorials.** Current official documentation marks those components deprecated and closed to new Platform signups. Cal.com's FAQ points to coss.com Scheduling for the platform use case. [Archived Cal Provider documentation](https://coss.com/docs/atoms-deprecated/cal-provider), [Cal.com FAQ](https://cal.com/faq).

Managed option economics observed 3 December: coss Pro is $25/month as usage credit, with $0.10/booking and 25 included hosts. Additional host billing is listed at $0.99 per 30 host-days from January 2027. Live holds need a paid plan; the embedded host-management portal, own OAuth apps and removing its branding require Scale/Enterprise; Scale starts at $250/month. These are vendor list terms before taxes, not a Voxlae quote. A complete creator portal may therefore cost more than the headline Pro fee. [Booking holds](https://coss.com/docs/scheduling/bookings), [embedding limits](https://coss.com/docs/scheduling/embedding), [pricing](https://coss.com/pricing).

## Implementation boundaries and sequence

Keep the current JSONB documents for Store presentation. Add normalized records for sellable offers and versions, seller payment accounts, orders/items, payment attempts, provider events, refunds, fulfillment entitlements, bookings/holds, subscription entitlements and jobs. Use amounts in currency minor units and retain each order's purchased price/currency/terms snapshot. Public APIs expose published offers and public metadata only; private asset keys and draft edits never become buyable by guessing IDs.

Verify payment signatures, provider account, amount, currency and capture state server-side. A browser success redirect is not proof of payment. Apply each provider event once and safely handle duplicate/out-of-order events. Reconcile missed payments, refunds and settlements. Do not copy current cascading Store deletion into financial records without deciding retention and account-closure behavior.

1. **Eligibility and scope:** confirm business/seller countries, provider-approved funds flow, fees, supported offer categories, buyer currencies and refund responsibilities. In parallel, design the mobile/desktop commerce states using fixtures.
2. **Foundation and one digital purchase:** catalog, private assets, provider sandbox checkout, order state, receipt/retrieval, refunds, seller status and admin support. Add SaaS subscription billing and explicit paid entitlements as a distinct flow. Decide an interruption/grace policy that honors already-paid buyer obligations.
3. **Paid 1:1:** choose native scheduling or validate managed-provider sandbox; add availability/calendar/Meet, concurrent slot protection, payment holds, reminders, reschedule/cancel and failure recovery.
4. **Finish Store management:** Sales views, customers with purpose-limited data, verified sales metrics, gross/refunds/fees/net and pending/settled balances, mobile/desktop QA and controlled creator pilot.

Do not launch the complete commerce promise after adding only a payment button. Release each end-to-end offer type when purchase, fulfillment, refund and support paths work. No calendar dates or effort estimates are promised before eligibility and scheduling scope are known.

## Evidence, validation and open decisions

Official feature references show that calls, digital goods, payment and reminders belong in a coherent creator flow: [Topmate](https://topmate.io/) and [SuperProfile](https://superprofile.bio/). These are public product descriptions, not evidence of their revenue, reliability or Voxlae demand. Do not copy their pricing or free positioning into Voxlae.

Read-only browser review covered the live `/link-in-bio-store` **marketing page**, viewed at desktop 1512px and mobile 390px. The mobile document measured 390px with no horizontal overflow and one H1; both screenshots were visually inspected. Screenshots are temporary at `/tmp/voxlae-store-research-{desktop,mobile}.png`. The public sitemap returned no indexed `/s/` URLs; that does not establish that no published Stores exist. No signed-in editor, live customer checkout or physical device was tested in this research. Existing Store verification in project memory is historical evidence, not rerun testing.

Implementation checks to add: cross-owner product/file/order access; price/currency tampering; duplicate and reordered webhooks; delayed capture; payment without fulfillment; refund/transfer reversal; two buyers racing for one slot; buffers and DST; failed calendar/email calls; cancelled reminder suppression; immutable purchased versions; subscription cancellation and continuing buyer access. Then test actual sandbox UPI/card flows and verify eligible live seller settlement before broad release.

Outstanding founder decisions: business entity and first seller countries; whether global seller payouts are required at launch; subscription price/cycle/limits; any platform commission; first supported currency; allowed digital formats/limits; booking cancellation/no-show policy; native versus managed scheduling. None is approved by this note.

Research limitations: documentation review, source tracing and a public-page browser inspection; no provider underwriting decision, seller onboarding, commercial quote, legal/tax opinion, customer interviews or payment benchmark. No application tests were run because application code was unchanged. Existing unrelated working-tree changes were preserved.

### Evidence interpretation

| Claim/decision | Method, scope and date | Support and confidence |
| --- | --- | --- |
| Native commerce is not implemented in the present Store | Source tracing of the files listed above and project memory; 3 December 2026 | High confidence for reviewed Store flow; old tables/dependencies alone are not implemented features. |
| Direct merchant settlement suits subscription packaging | Official Cashfree Embedded Payments and Razorpay partner product review; 3 December 2026 | Documented product capability; Voxlae fit is an inference and underwriting remains unknown. |
| Route/Stripe need eligibility validation | Official Route FAQ and Stripe India/cross-border documentation; 3 December 2026 | High confidence in published restrictions; stale fiscal-year references and account-specific approval remain material limits. |
| Digital delivery/booking require more than checkout | Source review plus Supabase, Google and coss API documentation; 3 December 2026 | Strong architectural basis; no production integration or vendor benchmark performed. |
| Current responsive base can be extended | Store CSS review, historic QA and new public marketing screenshots; 3 December 2026 | Proposed UX direction; no new authenticated Store usability study or physical-device check. |
