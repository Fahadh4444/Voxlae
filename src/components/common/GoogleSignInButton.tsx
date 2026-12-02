"use client";

import { useEffect, useRef, useState } from 'react';

/* ── Google Identity Services type ── */
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              logo_alignment?: 'left' | 'center';
              width?: number;
            }
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

type GoogleIdentity = NonNullable<Window['google']>['accounts']['id'];
let pendingIdentity: Promise<GoogleIdentity> | null = null;

// Shared on-demand loader. Failed downloads can be retried without resetting the form.
function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (pendingIdentity) return pendingIdentity;
  pendingIdentity = new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    const fail = () => {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      script.remove();
      pendingIdentity = null;
      reject(new Error('Google sign-in could not load'));
    };
    const timeout = setTimeout(fail, 12000);
    script.onerror = fail;
    script.onload = () => {
      if (!window.google?.accounts?.id) { fail(); return; }
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      resolve(window.google.accounts.id);
    };
    document.head.appendChild(script);
  });
  return pendingIdentity;
}

export default function GoogleSignInButton({ onCredential, signin }: {
  onCredential: (response: { credential: string }) => void;
  signin: boolean;
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    let lastWidth = 0;
    loadGoogleIdentity().then(identity => {
      const target = targetRef.current;
      if (cancelled || !target) return;
      identity.initialize({ client_id: clientId, callback: onCredential, auto_select: false, cancel_on_tap_outside: true });
      const render = () => {
        if (cancelled) return;
        const width = Math.max(200, Math.min(360, Math.floor(target.clientWidth || 320)));
        if (lastWidth === width && target.childElementCount > 0) return;
        try {
          target.replaceChildren();
          identity.renderButton(target, { theme: 'outline', size: 'large', text: signin ? 'signin_with' : 'continue_with', shape: 'rectangular', logo_alignment: 'center', width });
          lastWidth = width;
          setStatus('ready');
        } catch {
          observer?.disconnect();
          setStatus('error');
        }
      };
      render();
      if ('ResizeObserver' in window) {
        observer = new ResizeObserver(render);
        observer.observe(target);
      }
    }).catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; observer?.disconnect(); };
  }, [attempt, clientId, onCredential, signin]);

  if (!clientId) return null;
  return <div className={`auth-modal__google auth-modal__google--${status}`}>
    <div ref={targetRef} className="auth-modal__google-btn" hidden={status === 'error'} aria-hidden={status !== 'ready'} />
    {status === 'loading' && <span className="auth-modal__google-loading" role="status">Loading Google sign-in…</span>}
    {status === 'error' && <div className="auth-modal__google-error"><p role="status">Google sign-in couldn’t load. Try again or continue with email.</p><button type="button" onClick={() => { setStatus('loading'); setAttempt(value => value + 1); }}>Retry Google sign-in</button></div>}
  </div>;
}
