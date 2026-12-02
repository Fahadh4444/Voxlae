"use client";

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { completeInfluencerSetup } from '@/api/services';
import { useUser } from '@/context/UserContext';
import VoxlaeLogo from '../common/VoxlaeLogo';
import ContentCategorySelect, { OTHER_CATEGORY } from './ContentCategorySelect';
import '../../styles/pages/CreatorOnboarding.css';

/** One short introduction before entering the shared creator workspace. */
export default function InfluencerSetupDialog({ onDone }: { onDone: () => void }) {
  const { user, logout, refreshUserProfile } = useUser();
  const router = useRouter();
  const [name, setName] = useState(user?.name || '');
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0] || '').join('').toUpperCase() || 'V';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const niche = (category === OTHER_CATEGORY ? customCategory : category).trim();
    if (!name.trim() || !niche) {
      setError('Add your name and content category to continue.');
      document.getElementById(!name.trim() ? 'setup-name' : category === OTHER_CATEGORY ? 'setup-custom-category' : 'setup-category')?.focus();
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await completeInfluencerSetup({ name: name.trim(), nicheDomain: niche });
      if (!(await refreshUserProfile())) {
        setError('Your details are saved. Please try again to open your workspace.');
        return;
      }
      onDone();
    } catch {
      setError('We couldn’t save your details. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="creator-onboarding">
      <header className="creator-onboarding__header">
        <VoxlaeLogo size={32} darkMode />
        <button type="button" onClick={() => { logout(); router.replace('/signin'); }} disabled={submitting}>Log out</button>
      </header>
      <main className="creator-onboarding__main">
        <div className="creator-onboarding__card">
          <div className="creator-onboarding__welcome">
            <div className="creator-onboarding__heading">
              <div className="creator-onboarding__avatar" aria-hidden="true">{initials}<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3Z" /></svg></span></div>
              <div><span className="creator-onboarding__eyebrow">YOUR NEXT CHAPTER</span><h1>Make it yours.</h1></div>
            </div>
            <p className="creator-onboarding__intro">A little about you. A space for everything you create.</p>
          </div>
          <div className="creator-onboarding__body">
          <form onSubmit={handleSubmit} aria-busy={submitting}>
            <div className="creator-onboarding__field">
              <label htmlFor="setup-name">Your name</label>
              <div className="creator-onboarding__control">
              <svg className="creator-onboarding__field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg>
              <input id="setup-name" name="name" autoComplete="name" value={name} maxLength={120} required disabled={submitting} placeholder="What should we call you?" onChange={(event) => { setName(event.target.value); setError(null); }} />
              </div>
            </div>
            <div className="creator-onboarding__field">
              <label htmlFor="setup-category">What do you create?</label>
              <ContentCategorySelect value={category} disabled={submitting} invalid={Boolean(error && !category)} onChange={(value) => { setCategory(value); setError(null); }} />
              <p id="setup-category-hint">Choose the closest fit, or add your own.</p>
            </div>
            {category === OTHER_CATEGORY && <div className="creator-onboarding__field">
              <label htmlFor="setup-custom-category">Your content category</label>
              <input id="setup-custom-category" name="customCategory" value={customCategory} maxLength={120} required disabled={submitting} placeholder="e.g. Sustainable living" onChange={(event) => { setCustomCategory(event.target.value); setError(null); }} />
            </div>}
            {error && <p id="setup-error" className="creator-onboarding__error" role="alert">{error}</p>}
            <button className="creator-onboarding__submit" type="submit" disabled={submitting}>{submitting ? 'Opening your workspace…' : 'Continue to workspace'}<span aria-hidden="true">→</span></button>
          </form>
          <div className="creator-onboarding__next">
            <div className="creator-onboarding__platforms" aria-hidden="true"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></svg></span></div>
            <div><strong>Next, make your workspace yours.</strong><p>Create your Store or connect Instagram when you’re ready.</p></div>
          </div>
          </div>
        </div>
      </main>
      <footer className="creator-onboarding__footer">Your content. Your community. Your next chapter.</footer>
    </div>
  );
}
