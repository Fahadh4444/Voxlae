"use client";

/**
 * AuthModal — Sign-in/Sign-up modal with multi-auth support
 * 
 * Features:
 * - Multiple auth providers (Google, Email)
 * - Clean modal design inspired by Duolingo
 * - Handles both sign-in and sign-up flows
 * - Email signup/login forms
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@/lib/router';
import { useUser } from '../../context/UserContext';
import { useUI } from '../../context/UIContext';
import {
  authenticateWithGoogle,
  signupWithEmail,
  loginWithEmail,
  requestPasswordReset,
  resetPassword,
  getCurrentUser,
  lookupInvite,
  signupWithInvite,
} from '../../api/services';
import { AuthResponse, EmailSignupResponse, InviteInfo, Role, UserMeResponse } from '../../api/types';
import { ApiError } from '../../api/api';
import { FEATURES } from '../../config/features';
import WaitlistForm from './WaitlistForm';
import GoogleSignInButton from './GoogleSignInButton';
import Link from 'next/link';
import '../../styles/components/AuthModal.css';

type AuthView =
  | 'providers'
  | 'email-login'
  | 'email-signup'
  | 'forgot-request'
  | 'forgot-reset'
  | 'waitlist'
  | 'invite-loading'
  | 'invite-signup'
  | 'invite-error';

/** The server's 403 for an email that is not an admin and not approved off the waitlist. */
function isWaitlistOnly(err: unknown): boolean {
  return (
    err instanceof ApiError &&
    err.status === 403 &&
    (err.data as { error?: string } | null)?.error === 'waitlist_only'
  );
}

/* Password input with a show/hide toggle — used by every password field in this modal. */
const PasswordField: React.FC<{
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
}> = ({ id, label, placeholder, value, onChange, disabled }) => {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="auth-modal__field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-modal__field-wrap">
        <input
          id={id}
          type={revealed ? 'text' : 'password'}
          placeholder={placeholder}
          required
          minLength={id === 'login-password' ? undefined : 8}
          autoComplete={id === 'login-password' ? 'current-password' : 'new-password'}
          value={value}
          onChange={onChange}
          disabled={disabled}
        />
        <button
          type="button"
          className="auth-modal__field-toggle"
          onClick={() => setRevealed(v => !v)}
          aria-label={revealed ? 'Hide password' : 'Show password'}
        >
          {revealed ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.6 18.6 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.6 18.6 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24" />
              <path d="M1 1l22 22" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
};

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * `signin` is always a real sign-in — the server decides who gets in. `signup` opens the waitlist
   * while Voxlae is invite-only (FEATURES.waitlist), and the normal sign-up flow otherwise.
   */
  mode?: 'signin' | 'signup';
  /** `page` renders the same content as a card for the /signin and /signup pages: no backdrop or close. */
  variant?: 'modal' | 'page';
  /** From an invite email (`/signup?invite=…`): shows "Create your account" for the invited email. */
  inviteToken?: string;
}

const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  mode = 'signin',
  variant = 'modal',
  inviteToken,
}) => {
  const isPage = variant === 'page';
  const Title = isPage ? 'h1' : 'h2';
  // While invite-only there is no sign-up: the providers view always means "sign in".
  const signinMode = FEATURES.waitlist || mode === 'signin';
  const initialView: AuthView = inviteToken
    ? 'invite-loading'
    : FEATURES.waitlist && mode === 'signup'
      ? 'waitlist'
      : isPage ? (mode === 'signin' ? 'email-login' : 'email-signup') : 'providers';
  /** Set when a sign-in was refused because the email is not approved yet. */
  const [waitlistNotice, setWaitlistNotice] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login, setOnboardingCompleted } = useUser();
  const { showToast, setAuthTransition } = useUI();

  // Auth state
  const [currentView, setCurrentView] = useState<AuthView>(initialView);
  const [isLoading, setIsLoading] = useState(false);
  
  // Email form state
  const [emailForm, setEmailForm] = useState({ email: '', password: '', name: '' });

  // Invite-link flow (/signup?invite=…)
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [inviteProblem, setInviteProblem] = useState<{ code: string; message: string } | null>(null);
  const [inviteForm, setInviteForm] = useState({ name: '', password: '' });
  /** Read inside the Google callback, which is memoised and must not go stale on it. */
  const inviteRef = useRef<InviteInfo | null>(null);
  useEffect(() => {
    inviteRef.current = currentView === 'invite-signup' ? invite : null;
  }, [currentView, invite]);

  // Forgot-password flow state (email is reused from emailForm.email)
  const [resetForm, setResetForm] = useState({ otp: '', newPassword: '', confirm: '' });

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCurrentView(initialView);
      setWaitlistNotice(null);
      setEmailForm({ email: '', password: '', name: '' });
      setResetForm({ otp: '', newPassword: '', confirm: '' });
      setIsLoading(false);
    }
  }, [isOpen, initialView]);

  // Resolve the invite link: who it is for, or why it no longer works.
  useEffect(() => {
    if (!isOpen || !inviteToken) return;
    let cancelled = false;
    lookupInvite(inviteToken)
      .then((info) => {
        if (cancelled) return;
        setInvite(info);
        setCurrentView('invite-signup');
      })
      .catch((err) => {
        if (cancelled) return;
        const code = err instanceof ApiError ? (err.data as { error?: string } | null)?.error ?? '' : '';
        setInviteProblem({
          code,
          message: err instanceof Error ? err.message : "This invite link isn't valid.",
        });
        setCurrentView('invite-error');
      });
    return () => { cancelled = true; };
  }, [isOpen, inviteToken]);

  /** Not approved yet: show the waitlist with an explanation instead of a bare error toast. */
  const sendToWaitlist = useCallback((email?: string) => {
    setWaitlistNotice(
      email
        ? `${email} isn't approved yet — Voxlae is invite-only right now. Join the waitlist and we'll let you in soon.`
        : "That account isn't approved yet — Voxlae is invite-only right now. Join the waitlist and we'll let you in soon.",
    );
    setCurrentView('waitlist');
  }, []);

  // Every successful auth path receives the same creator workspace from the server.
  const handleAuthSuccess = useCallback(async (data: AuthResponse) => {
    setAuthTransition(true);
    localStorage.setItem('accessToken', data.accessToken);
    let profile: Partial<UserMeResponse> = {};
    try {
      profile = await getCurrentUser();
    } catch {
      // The auth response already contains the role/setup state, so a failed profile probe
      // can still land safely in the workspace and retry on the next page load.
      showToast('Signed in. Your profile will finish loading in your workspace.', 'info');
    }
    const completed = profile.onboardingCompleted ?? !data.requiresOnboarding;
    login(profile.name || data.name, data.email, profile.accessToken || data.accessToken, {
      isNewUser: false,
      emailVerified: profile.emailVerified ?? data.emailVerified ?? false,
      roles: profile.roles ?? data.roles ?? [],
      activeRole: Role.INFLUENCER,
      isAdmin: profile.isAdmin ?? false,
    });
    setOnboardingCompleted(completed);
    if (!isPage) onClose();
    navigate('/influencer/dashboard', { replace: true });
  }, [login, setOnboardingCompleted, navigate, onClose, showToast, setAuthTransition, isPage]);

  // Google credential handler
  const handleGoogleCredential = useCallback(async (response: { credential: string }) => {
    try {
      setIsLoading(true);
      const data = await authenticateWithGoogle(response.credential);
      handleAuthSuccess(data);
    } catch (err) {
      console.error('[AuthModal] Google Sign-In error:', err);
      const invited = inviteRef.current;
      if (invited && isWaitlistOnly(err)) {
        // On an invite, a refusal means they picked a different Google account than the invited one.
        showToast(`Use the Google account for ${invited.email} — that's the address you were invited with.`, 'error');
      } else if (isWaitlistOnly(err)) sendToWaitlist();
      else showToast(err instanceof Error ? err.message : 'Sign-in failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [handleAuthSuccess, showToast, sendToWaitlist]);

  // Email signup handler - navigates to OTP verification after signup
  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.email || !emailForm.password || !emailForm.name) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    try {
      setIsLoading(true);
      const data: EmailSignupResponse = await signupWithEmail({
        email: emailForm.email,
        password: emailForm.password,
        name: emailForm.name,
      });
      
      // Email signup requires OTP verification
      if (data.requiresEmailVerification) {
        sessionStorage.setItem('pendingVerificationEmail', data.email);
        sessionStorage.setItem('pendingVerificationChallenge', data.challengeId);
        onClose();
        navigate('/email-verification', { state: { email: data.email, challengeId: data.challengeId } });
        showToast('Verification code sent to your email', 'success');
      }
    } catch (err) {
      console.error('[AuthModal] Email signup error:', err);
      if (isWaitlistOnly(err)) sendToWaitlist(emailForm.email);
      else showToast(err instanceof Error ? err.message : 'Signup failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Invite signup — creates the account for the invited email and signs straight in (no code needed:
  // opening the emailed link already proved they own the inbox).
  const handleInviteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteToken || !inviteForm.password) {
      showToast('Please choose a password', 'error');
      return;
    }
    try {
      setIsLoading(true);
      const data = await signupWithInvite({
        token: inviteToken,
        name: inviteForm.name,
        password: inviteForm.password,
      });
      handleAuthSuccess(data);
    } catch (err) {
      console.error('[AuthModal] Invite signup error:', err);
      showToast(err instanceof Error ? err.message : 'Could not create your account. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Email login handler
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.email || !emailForm.password) {
      showToast('Please fill in all fields', 'error');
      return;
    }

    try {
      setIsLoading(true);
      const data = await loginWithEmail({
        email: emailForm.email,
        password: emailForm.password,
      });
      handleAuthSuccess(data);
    } catch (err) {
      console.error('[AuthModal] Email login error:', err);
      if (isWaitlistOnly(err)) sendToWaitlist(emailForm.email);
      else if (err instanceof ApiError && (err.data as { error?: string } | null)?.error === 'EMAIL_NOT_VERIFIED') {
        showToast('Signup is incomplete. Please sign up again to verify your email and set your password.', 'error');
        navigate('/signup');
      } else showToast(err instanceof Error ? err.message : 'Login failed. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot password — request a reset code
  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.email) {
      showToast('Please enter your email', 'error');
      return;
    }
    try {
      setIsLoading(true);
      await requestPasswordReset({ email: emailForm.email });
      // Generic response — always advance to the code step (no account enumeration)
      showToast('If an account exists, a reset code has been sent.', 'success');
      setCurrentView('forgot-reset');
    } catch (err) {
      console.error('[AuthModal] Forgot password error:', err);
      showToast(err instanceof Error ? err.message : 'Something went wrong. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot password — submit code + new password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetForm.otp || !resetForm.newPassword) {
      showToast('Please fill in all fields', 'error');
      return;
    }
    if (resetForm.newPassword.length < 8) {
      showToast('Password must be at least 8 characters', 'error');
      return;
    }
    if (resetForm.newPassword !== resetForm.confirm) {
      showToast('Passwords do not match', 'error');
      return;
    }
    try {
      setIsLoading(true);
      await resetPassword({
        email: emailForm.email,
        otp: resetForm.otp.trim(),
        newPassword: resetForm.newPassword,
      });
      showToast('Password updated. Please sign in with your new password.', 'success');
      // Back to login with the email pre-filled; clear sensitive fields
      setEmailForm(prev => ({ ...prev, password: '' }));
      setResetForm({ otp: '', newPassword: '', confirm: '' });
      setCurrentView('email-login');
    } catch (err) {
      console.error('[AuthModal] Reset password error:', err);
      showToast(err instanceof Error ? err.message : 'Invalid or expired code. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    // A page has nothing to close and must keep scrolling.
    if (isOpen && !isPage) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose, isPage]);

  if (!isOpen) return null;

  const googleOption = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
    <><div className="auth-modal__provider"><GoogleSignInButton onCredential={handleGoogleCredential} signin={signinMode} /></div><div className="auth-modal__divider"><span>or continue with email</span></div></>
  ) : null;

  // Render different views
  const renderView = () => {
    switch (currentView) {
      case 'invite-loading':
        return (
          <div className="auth-modal__form">
            <Title className="auth-modal__title">Checking your invite…</Title>
            <p className="auth-modal__subtitle">One moment.</p>
          </div>
        );

      case 'invite-error':
        return (
          <div className="auth-modal__form">
            <Title className="auth-modal__title">
              {inviteProblem?.code === 'invite_used' ? 'Invite already used' : "This invite link doesn't work"}
            </Title>
            <p className="auth-modal__subtitle">{inviteProblem?.message}</p>
            <button
              type="button"
              className="auth-modal__submit-btn"
              onClick={() => setCurrentView('providers')}
            >
              Log in
            </button>
            {FEATURES.waitlist && (
              <p className="auth-modal__alternate">
                Not invited yet?{' '}
                <button type="button" className="auth-modal__link" onClick={() => setCurrentView('waitlist')}>
                  Join the waitlist
                </button>
              </p>
            )}
          </div>
        );

      case 'invite-signup':
        return (
          <form className="auth-modal__form" onSubmit={handleInviteSignup}>
            <Title className="auth-modal__title">You&apos;re in! Create your account</Title>
            <p className="auth-modal__subtitle">
              Signing up as <b>{invite?.email}</b>
            </p>

            <div className="auth-modal__providers">
              <div className="auth-modal__provider">
                <GoogleSignInButton onCredential={handleGoogleCredential} signin={signinMode} />
              </div>
            </div>
            <p className="auth-modal__hint">Use the Google account for {invite?.email}.</p>

            <div className="auth-modal__divider"><span>or with a password</span></div>

            <div className="auth-modal__field">
              <label htmlFor="invite-email">Email</label>
              <input id="invite-email" type="email" value={invite?.email ?? ''} disabled readOnly />
            </div>

            <div className="auth-modal__field">
              <label htmlFor="invite-name">Name</label>
              <input
                id="invite-name"
                type="text"
                placeholder="Your name"
                value={inviteForm.name}
                onChange={(e) => setInviteForm((prev) => ({ ...prev, name: e.target.value }))}
                disabled={isLoading}
              />
            </div>

            <PasswordField
              id="invite-password"
              label="Password"
              placeholder="Create a password (8+ characters)"
              value={inviteForm.password}
              onChange={(e) => setInviteForm((prev) => ({ ...prev, password: e.target.value }))}
              disabled={isLoading}
            />

            <button type="submit" className="auth-modal__submit-btn" disabled={isLoading}>
              {isLoading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        );

      case 'waitlist':
        return (
          <WaitlistForm
            page={isPage}
            notice={waitlistNotice}
            onSignIn={() => { setWaitlistNotice(null); if (isPage) navigate('/signin'); else setCurrentView('providers'); }}
          />
        );

      case 'email-signup':
        return (
          <form className="auth-modal__form" onSubmit={handleEmailSignup}>
            <Title className="auth-modal__title">Create your account</Title>
            <p className="auth-modal__subtitle">Your next chapter starts here. Create a space for it.</p>
            {isPage && googleOption}
            
            <div className="auth-modal__field">
              <label htmlFor="signup-name">Name</label>
              <input
                id="signup-name"
                type="text"
                placeholder="Your name"
                required
                autoComplete="name"
                value={emailForm.name}
                onChange={(e) => setEmailForm(prev => ({ ...prev, name: e.target.value }))}
                disabled={isLoading}
              />
            </div>
            
            <div className="auth-modal__field">
              <label htmlFor="signup-email">Email</label>
              <input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                value={emailForm.email}
                onChange={(e) => setEmailForm(prev => ({ ...prev, email: e.target.value }))}
                disabled={isLoading}
              />
            </div>
            
            <PasswordField
              id="signup-password"
              label="Password"
              placeholder="Create a password"
              value={emailForm.password}
              onChange={(e) => setEmailForm(prev => ({ ...prev, password: e.target.value }))}
              disabled={isLoading}
            />

            <button type="submit" className="auth-modal__submit-btn" disabled={isLoading}>
              {isLoading ? 'Creating account...' : 'Create account'}
            </button>
            
            {isPage ? <p className="auth-modal__alternate">Already have an account? <Link href="/signin">Log in</Link></p> : <button type="button" className="auth-modal__back-btn" onClick={() => setCurrentView('providers')} disabled={isLoading}>← Back to options</button>}
          </form>
        );

      case 'email-login':
        return (
          <form className="auth-modal__form" onSubmit={handleEmailLogin}>
            <Title className="auth-modal__title">Welcome back</Title>
            <p className="auth-modal__subtitle">Your content, connections and tools are waiting.</p>
            {isPage && googleOption}
            
            <div className="auth-modal__field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                value={emailForm.email}
                onChange={(e) => setEmailForm(prev => ({ ...prev, email: e.target.value }))}
                disabled={isLoading}
              />
            </div>
            
            <PasswordField
              id="login-password"
              label="Password"
              placeholder="Your password"
              value={emailForm.password}
              onChange={(e) => setEmailForm(prev => ({ ...prev, password: e.target.value }))}
              disabled={isLoading}
            />

            <button type="submit" className="auth-modal__submit-btn" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>

            <button
              type="button"
              className="auth-modal__link auth-modal__forgot-link"
              onClick={() => setCurrentView('forgot-request')}
              disabled={isLoading}
            >
              Forgot password?
            </button>

            {isPage ? <p className="auth-modal__alternate">{currentView === 'email-login' ? <>New to Voxlae? <Link href="/signup">Create an account</Link></> : <>Already have an account? <Link href="/signin">Log in</Link></>}</p> : <button type="button" className="auth-modal__back-btn" onClick={() => setCurrentView('providers')} disabled={isLoading}>← Back to options</button>}
          </form>
        );

      case 'forgot-request':
        return (
          <form className="auth-modal__form" onSubmit={handleForgotRequest}>
            <Title className="auth-modal__title">Reset your password</Title>
            <p className="auth-modal__subtitle">
              Enter your email and we&apos;ll send you a reset code.
            </p>

            <div className="auth-modal__field">
              <label htmlFor="forgot-email">Email</label>
              <input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                value={emailForm.email}
                onChange={(e) => setEmailForm(prev => ({ ...prev, email: e.target.value }))}
                disabled={isLoading}
                autoFocus
              />
            </div>

            <button type="submit" className="auth-modal__submit-btn" disabled={isLoading}>
              {isLoading ? 'Sending code...' : 'Send reset code'}
            </button>

            <button
              type="button"
              className="auth-modal__back-btn"
              onClick={() => setCurrentView('email-login')}
              disabled={isLoading}
            >
              ← Back to sign in
            </button>
          </form>
        );

      case 'forgot-reset':
        return (
          <form className="auth-modal__form" onSubmit={handleResetPassword}>
            <Title className="auth-modal__title">Enter your code</Title>
            <p className="auth-modal__subtitle">
              We sent a 6-digit code to {emailForm.email || 'your email'}. It expires in 5 minutes.
            </p>

            <div className="auth-modal__field">
              <label htmlFor="reset-otp">Reset code</label>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={resetForm.otp}
                onChange={(e) => setResetForm(prev => ({ ...prev, otp: e.target.value.replace(/\D/g, '') }))}
                disabled={isLoading}
                autoFocus
              />
            </div>

            <PasswordField
              id="reset-password"
              label="New password"
              placeholder="At least 8 characters"
              value={resetForm.newPassword}
              onChange={(e) => setResetForm(prev => ({ ...prev, newPassword: e.target.value }))}
              disabled={isLoading}
            />

            <PasswordField
              id="reset-confirm"
              label="Confirm new password"
              placeholder="Re-enter your new password"
              value={resetForm.confirm}
              onChange={(e) => setResetForm(prev => ({ ...prev, confirm: e.target.value }))}
              disabled={isLoading}
            />

            <button type="submit" className="auth-modal__submit-btn" disabled={isLoading}>
              {isLoading ? 'Updating...' : 'Update password'}
            </button>

            <button
              type="button"
              className="auth-modal__link"
              onClick={() => handleForgotRequest({ preventDefault: () => {} } as React.FormEvent)}
              disabled={isLoading}
            >
              Resend code
            </button>

            <button
              type="button"
              className="auth-modal__back-btn"
              onClick={() => setCurrentView('email-login')}
              disabled={isLoading}
            >
              ← Back to sign in
            </button>
          </form>
        );

      default:
        return (
          <>
            <Title className="auth-modal__title">
              {signinMode ? 'Welcome back' : 'Get started'}
            </Title>
            <p className="auth-modal__subtitle">
              {signinMode 
                ? 'Sign in to continue to VOXLAE' 
                : 'Create your account to get started'}
            </p>

            <div className="auth-modal__providers">
              {/* Google Sign In */}
              <div className="auth-modal__provider">
                <GoogleSignInButton onCredential={handleGoogleCredential} signin={signinMode} />
              </div>

              {/* Email Auth */}
              <button
                className="auth-modal__provider-btn auth-modal__provider-btn--email"
                onClick={() => setCurrentView(signinMode ? 'email-login' : 'email-signup')}
                disabled={isLoading}
              >
                <span className="auth-modal__provider-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="M22 6l-10 7L2 6" />
                  </svg>
                </span>
                <span>Continue with Email</span>
              </button>
            </div>

            <div className="auth-modal__divider">
              <span>or</span>
            </div>

            <p className="auth-modal__alternate">
              {FEATURES.waitlist ? (
                <>
                  New to Voxlae?{' '}
                  <button className="auth-modal__link" onClick={() => setCurrentView('waitlist')}>
                    Join the waitlist
                  </button>
                </>
              ) : mode === 'signin' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button 
                    className="auth-modal__link"
                    onClick={() => setCurrentView('email-signup')}
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button 
                    className="auth-modal__link" 
                    onClick={() => setCurrentView('email-login')}
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </>
        );
    }
  };

  if (isPage) {
    return (
      <div className="auth-modal auth-modal--page">
        <div className="auth-modal__content">{renderView()}</div>
      </div>
    );
  }

  return (
    <div className="auth-modal-backdrop" onClick={handleBackdropClick}>
      <div className="auth-modal" role="dialog" aria-modal="true">
        <button 
          className="auth-modal__close" 
          onClick={onClose}
          aria-label="Close"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="auth-modal__content">
          {renderView()}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
