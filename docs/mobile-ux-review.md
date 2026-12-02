# Mobile UX review — 10 November 2026

## Users and tasks

The primary users are creators working on phones. The reviewed tasks are: discover Voxlae and sign in, finish onboarding, connect Instagram, edit and publish a store, and manage account settings. Existing DM delivery and webhook behavior are out of scope for this UI work.

## Research used

- [Nielsen Norman Group: Visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/): size, contrast, colour, and grouping influence prominence. Equal-priority DM and Store cards now share their surface, typography, and CTA weight while keeping distinct icons/accents.

- [WCAG 2.2 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow): content should work at an equivalent 320 CSS pixel width without two-direction page scrolling. Dense tables may use their own scroll container.
- [WCAG Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum): 24 CSS pixels is the AA minimum, subject to exceptions; 44 CSS pixels is the enhanced target. Voxlae uses 44–48px for important mobile controls rather than designing to the minimum.
- [web.dev form testing across platforms](https://web.dev/learn/forms/cross-platform-testing): use comfortable touch targets, visible focus, appropriate keyboards, and spacing between controls.
- [web.dev sign-in forms](https://web.dev/articles/sign-in-form-best-practices): use labels, autocomplete, suitable input types, visible password controls, and layouts that remain usable with the keyboard open.
- [Chrome viewport/keyboard guidance](https://developer.chrome.com/blog/viewport-resize-behavior/): visual and layout viewports can resize differently. The viewport metadata opts into content resizing where supported, and dashboard navigation responds to viewport shrink while editing.

These sources guide implementation choices; this is a heuristic/code/layout review, not evidence of a completed real-user study or WCAG certification.

## Issues and implementation

Severity scale: 1 cosmetic, 2 moderate, 3 serious, 4 blocking.

| Issue observed | Severity | Change |
| --- | --- | --- |
| Account identity text squeezed by the verification badge at phone widths | 3 | Use an avatar/text grid and place the badge under the identity text |
| Store publishing controls could wrap and were far from the bottom of long forms | 2 | Add a mobile save/publish action bar with reserved content space; keep Preview in the header |
| A fixed bottom navigation can consume editing space when the virtual keyboard opens | 2 | Detect focused text editing plus viewport shrink; move store actions down and hide the bottom navigation during that state |
| Small theme filters and reorder controls | 2 | Use at least 44px target height for these mobile controls |
| DM card visually dominated Store on Overview | 2 | Equal card foundations and CTA prominence, differentiated by icons and accents |
| Admin navigation could rely on a cached browser flag after a failed session check | 2 | Wait for the server-confirmed `isAdmin` value; retain Settings for every account |
| Verification code digits lacked individual accessible names | 2 | Label each digit; keep the existing code-entry/paste behavior |
| Image/link URL entry needs appropriate mobile keyboards | 2 | Use URL input types/modes, disable autocapitalization/correction for URLs, retain labels and format hints |
| Small phones, safe areas, reduced motion and zoom | 2 | Responsive reflow, safe-area padding, unclipped text, 16px form inputs, motion preferences, and no zoom restriction |

## Verification scope

Layout inspections use the real React components with isolated sample data, plus public pages in the local app. The store API check uses temporary local database fixtures and cleans them afterward. No real creator store is published, no social account is connected, and no DM is sent during verification.

Observed checks so far: actual public landing, signup, signin, privacy and terms pages at 320px; isolated Account, Store, onboarding, email verification and admin layouts at 320px/390px and 1440px. The landing mobile menu has 44px link targets, closes with Escape and restores focus. A broader size matrix is listed below as a release check.

Release widths: 320, 360, 390, 430, 768 and desktop. Important additional states: account Profile/Security/Appearance, Store creation/editor/appearance/settings, mobile preview dialog, admin navigation, empty store, long content, and reduced motion. Actual iOS/Android keyboard behavior and assistive-technology checks still need physical-device validation before release. Broad regression testing remains deferred per the user's instruction.

The 24 default theme palettes were also checked numerically for text contrast. Light-theme secondary colours were strengthened to at least 5.5:1 against their base surfaces. Solid link buttons choose black or white foregrounds from the accent luminance. This is a palette check, not a full accessibility audit of user content or every mixed background.

Dashboard follow-up: DM and Store cards share seven content rows when side by side, keeping actions and footer metrics aligned as copy wraps. Both have 48px contrasting action buttons, distinct orange/teal accents, keyboard focus and reduced-motion treatment. Browser layout checks passed at 320, 390, 640, 768, 1280 and 1440px; both desktop button positions matched exactly. Public Store stack, grid and editorial layouts were also checked with sample content at 320, 390, 768 and 1440px without page overflow or clipped link cards.
