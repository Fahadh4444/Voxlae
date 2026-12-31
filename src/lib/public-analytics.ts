/** Explicit public coverage: new routes fail closed. No customer Stores or product workflows. */
const MARKETING_PATHS = new Set([
  '/', '/about', '/contact', '/privacy', '/terms', '/refund-policy', '/shipping-policy', '/pricing',
  '/compare', '/compare/voxlae-vs-linkdm', '/manychat-alternative', '/linktree-alternative',
  '/instagram-comment-to-dm', '/link-in-bio-store', '/guides/instagram-comment-to-dm',
  '/tools', '/tools/comment-keyword-generator', '/tools/engagement-rate-calculator',
  '/tools/changeable-links',
]);
const PUBLIC_FRAGMENTS = new Set([
  '', '#creator-page', '#instagram-dm', '#tools', '#how-it-works', '#for-creators',
  '#creator-toolkit', '#faq', '#comparison', '#details',
  '#detail-1', '#detail-2', '#detail-3', '#detail-4', '#detail-5',
]);
export const ANALYTICS_OPTOUT_KEY = 'vx-analytics-opt-out';
export const validClarityId = (id: string) => /^[a-z0-9]{6,20}$/.test(id);

export function publicAnalyticsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.origin === 'https://voxlae.com' && !url.username && !url.password &&
      MARKETING_PATHS.has(url.pathname) && !url.search && PUBLIC_FRAGMENTS.has(url.hash);
  } catch { return false; }
}

export function safeAnalyticsReferrer(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    // Never disclose query/hash referrers, or an account/Store/token path on our origin.
    return url.protocol === 'https:' && !url.search && !url.hash && !url.username && !url.password &&
      (url.origin === 'https://voxlae.com' ? publicAnalyticsUrl(value) : url.pathname === '/' && !url.port);
  } catch { return false; }
}

type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][]; v?: string };
type AnalyticsWindow = Window & { clarity?: Clarity; doNotTrack?: string };
let installed = false;

/** The SDK is document-scoped. Root layouts isolate private DOM; guards handle same-root URLs. */
export function startPublicAnalytics(id: string, production: boolean): () => void {
  const noop = () => {};
  if (!production || !validClarityId(id) || installed) return noop;
  const win = window as AnalyticsWindow;
  const optedOut = () => {
    try {
      return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true || navigator.doNotTrack === '1' ||
        navigator.doNotTrack === 'yes' || win.doNotTrack === '1' ||
        localStorage.getItem(ANALYTICS_OPTOUT_KEY) === 'true' ||
        !!localStorage.getItem('accessToken');
    } catch { return true; }
  };
  if (optedOut() || !publicAnalyticsUrl(location.href) || !safeAnalyticsReferrer(document.referrer)) return noop;
  installed = true;
  let stopped = false;
  const script = document.createElement('script');
  const stop = () => {
    if (stopped) return;
    stopped = true;
    win.clarity?.('stop');
    // Also discard a pending loader queue; never restart it in this document.
    const blocked: Clarity = () => {};
    // Both the public tag and a delayed core bundle check .v before installing themselves.
    blocked.v = 'voxlae-disabled';
    win.clarity = blocked;
    script.remove();
  };
  const optedOutNow = () => {
    if (optedOut()) stop();
  };
  const onLink = (event: Event) => {
    const target = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (target instanceof HTMLAnchorElement && !publicAnalyticsUrl(target.href)) stop();
  };
  // Window capture runs before Clarity's document click handler (hrefs need their own protection).
  win.addEventListener('click', onLink, true);
  win.addEventListener('contextmenu', onLink, true);
  win.addEventListener('storage', optedOutNow);
  win.addEventListener('vx-analytics-opt-out', stop);
  win.addEventListener('focus', optedOutNow);
  win.addEventListener('pagehide', stop);
  const onHistory = () => {
    if (!publicAnalyticsUrl(location.href)) stop();
  };
  win.addEventListener('popstate', onHistory);
  win.addEventListener('hashchange', onHistory);
  // Run before the SDK's own history wrapper sees a changed URL. Force a fresh document on
  // path/query changes: this cancels late loaders and the SDK's internal delayed SPA restarts.
  for (const method of ['pushState', 'replaceState'] as const) {
    const original = history[method].bind(history);
    history[method] = (data: unknown, unused: string, value?: string | URL | null) => {
      const next = value == null ? new URL(location.href) : new URL(value, location.href);
      if (next.href !== location.href && (next.pathname !== location.pathname || next.search !== location.search)) {
        stop();
        if (method === 'replaceState') location.replace(next.href);
        else location.assign(next.href);
        return;
      }
      if (!publicAnalyticsUrl(next.href)) stop();
      original(data, unused, value);
    };
  }
  // Normal async Clarity loader. No consent grant, identity API, event tags, or ad integration.
  const clarity: Clarity = (...args) => { (clarity.q ??= []).push(args); };
  win.clarity = clarity;
  script.id = 'voxlae-public-clarity';
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = `https://www.clarity.ms/tag/${id}`;
  script.onerror = stop;
  document.head.appendChild(script);
  return stop;
}
