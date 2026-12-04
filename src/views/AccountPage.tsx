"use client";

/**
 * AccountPage — Combined Profile + Settings
 * 
 * Sections:
 * - Personal Info (editable name)
 * - Email (read-only)
 * - Danger Zone (sign out, delete account)
 */

import BillingPanel from '@/components/billing/BillingPanel';
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate, Link } from '@/lib/router';
import { useUser } from '../context/UserContext';
import { useUI } from '../context/UIContext';
import { useTheme, ThemePreference } from '../context/ThemeContext';
import { deleteAccount, updateMyProfile, getUserProfile, setPassword, logout as logoutSession } from '../api/services';
import '../styles/pages/Account.css';
import '../styles/pages/Workspace.css';

/* Appearance options — icons are inline SVG so they inherit currentColor and
   need no asset/network dependency. */
const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    value: 'light',
    label: 'Light',
    hint: 'Bright interface',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ),
  },
  {
    value: 'dark',
    label: 'Dark',
    hint: 'Easy on the eyes',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    ),
  },
  {
    value: 'system',
    label: 'System',
    hint: 'Match your device',
    icon: (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    ),
  },
];

const AccountPage: React.FC = () => {
  const { user, logout, refreshUserProfile } = useUser();
  const [accountTab,setAccountTab]=useState<'profile'|'billing'|'security'|'appearance'>('profile');
  const accountTabs=[{id:'profile',label:'Profile'},{id:'billing',label:'Billing'},{id:'security',label:'Security'},{id:'appearance',label:'Appearance'}] as const;
  // /account?tab=billing opens the Billing tab (links from the trial notice and plan gate).
  useEffect(()=>{if(new URLSearchParams(window.location.search).get('tab')==='billing')setAccountTab('billing');},[]);
  const { showToast, showModal } = useUI();
  const { preference, setPreference } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || localStorage.getItem('userName') || '');
  const [email] = useState(user?.email || localStorage.getItem('email') || '');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // ── Delete-account modal state ──────────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // ── Password section state ──────────────────────────────────────────────
  // hasPassword is null until we know (avoids flashing the wrong form).
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' });
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordLoadError, setPasswordLoadError] = useState(false);
  const deleteDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    getUserProfile()
      .then((profile) => setHasPassword(!!profile.hasPassword))
      .catch(() => setPasswordLoadError(true));
  }, []);

  useEffect(() => {
    if (showDeleteModal && !deleteDialog.current?.open) deleteDialog.current?.showModal();
    else if (!showDeleteModal) deleteDialog.current?.close();
  }, [showDeleteModal]);

  const handleSavePassword = useCallback(async () => {
    if (hasPassword && !passwordForm.current) {
      showToast('Enter your current password', 'error');
      return;
    }
    if (passwordForm.next.length < 8) {
      showToast('New password must be at least 8 characters', 'error');
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setIsSavingPassword(true);
    try {
      await setPassword({
        currentPassword: hasPassword ? passwordForm.current : undefined,
        newPassword: passwordForm.next,
      });
      setHasPassword(true);
      setShowPasswordForm(false);
      setPasswordForm({ current: '', next: '', confirm: '' });
      logout();
      showToast('Password saved. Please sign in again with your new password.', 'success');
      navigate('/signin', { replace: true });
    } catch (err) {
      console.error('[AccountPage] set password failed:', err);
      showToast(err instanceof Error ? err.message : 'Could not save password. Please try again.', 'error');
    } finally {
      setIsSavingPassword(false);
    }
  }, [hasPassword, passwordForm, showToast, logout, navigate]);

  const handleSave = useCallback(async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      showToast('Name must be at least 2 characters', 'error');
      return;
    }
    setIsSaving(true);
    try {
      // Persist to the backend, then re-pull /auth/me so the new name shows on the
      // navbar and the freelancer's public profile — not just here.
      await updateMyProfile(trimmed);
      await refreshUserProfile();
      localStorage.setItem('userName', trimmed);
      showToast('Profile updated successfully!', 'success');
      setIsEditing(false);
    } catch (err) {
      console.error('[AccountPage] name update failed:', err);
      showToast('Could not update your name. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [name, showToast, refreshUserProfile]);

  const handleLogout = useCallback(() => {
    showModal({
      title: 'Sign Out',
      content: 'Are you sure you want to sign out? You can always sign back in later.',
      confirmLabel: 'Sign Out',
      cancelLabel: 'Cancel',
      variant: 'danger',
      onConfirm: async () => {
        try { await logoutSession(); } catch { /* Clear the local session if the network is unavailable. */ }
        logout();navigate('/signin');
      },
    });
  }, [showModal, logout, navigate]);

  const handleDeleteAccount = useCallback(() => {
    setDeleteConfirmText('');
    setShowDeleteModal(true);
  }, []);

  const handleCancelDelete = useCallback(() => {
    setShowDeleteModal(false);
    setDeleteConfirmText('');
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (deleteConfirmText !== 'DELETE') return;
    setIsDeleting(true);
    try {
      await deleteAccount();
      logout();
      showToast('Your account has been permanently deleted.', 'success');
      navigate('/');
    } catch (err) {
      console.error('Account deletion failed:', err);
      showToast('Failed to delete account. Please try again.', 'error');
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  }, [deleteConfirmText, logout, navigate, showToast]);

  return (
    <div className="ws-page ac-page">
      <header className="ac-heading"><span>PERSONAL WORKSPACE</span><h1>Your account</h1><p>A few details that make Voxlae yours.</p></header>
      <div className="ac-layout">
        <nav className="ac-navigation" role="tablist" aria-label="Account settings" onKeyDown={event=>{const index=accountTabs.findIndex(tab=>tab.id===accountTab);const next=event.key==='ArrowRight'?(index+1)%accountTabs.length:event.key==='ArrowLeft'?(index+accountTabs.length-1)%accountTabs.length:event.key==='Home'?0:event.key==='End'?accountTabs.length-1:null;if(next!==null){event.preventDefault();setAccountTab(accountTabs[next].id);event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();}}}>{accountTabs.map(tab=><button type="button" key={tab.id} id={`account-tab-${tab.id}`} role="tab" aria-selected={accountTab===tab.id} aria-controls="account-tabpanel" tabIndex={accountTab===tab.id?0:-1} onClick={()=>setAccountTab(tab.id)}>{tab.label}</button>)}</nav>
        <div className="ac-sections" id="account-tabpanel" role="tabpanel" aria-labelledby={`account-tab-${accountTab}`} tabIndex={0}>
          {accountTab==='profile'&&<section id="account-profile" className="ac-panel"><div className="ac-panel-heading"><div><h2>The person behind the page.</h2><p>Your name appears in your workspace. Your store profile can be edited separately.</p></div></div>
            <div className="ac-identity"><span className="ac-avatar" aria-hidden="true">{Array.from(user?.name || 'V')[0].toUpperCase()}</span><div><strong>{user?.name || 'Your profile'}</strong><span>{email}</span></div>{user?.emailVerified && <span className="ac-verified">Email verified</span>}</div>
            {!isEditing ? <div className="ac-row"><div><strong>Display name</strong><p>{user?.name || name}</p></div><button type="button" className="ac-button" onClick={()=>setIsEditing(true)}>Edit name</button></div> : <form className="ac-edit-form" onSubmit={event=>{event.preventDefault();void handleSave();}}><label className="ac-field">Display name<input value={name} onChange={event=>setName(event.target.value)} required minLength={2} maxLength={255} autoComplete="name" disabled={isSaving}/></label><div className="ac-actions"><button type="submit" className="ws-button ws-button--primary" disabled={isSaving}>{isSaving?'Saving…':'Save name'}</button><button type="button" className="ac-button" disabled={isSaving} onClick={()=>{setName(user?.name||'');setIsEditing(false);}}>Cancel</button></div></form>}
            <div className="ac-row"><div><strong>Email address</strong><p>{email}</p><small>Your sign-in email cannot be changed here.</small></div></div>
            <div className="ac-store-note"><span>Looking to change your public profile?</span><Link to="/influencer/store">Open your store →</Link></div>
          </section>}
          {accountTab==='billing'&&<BillingPanel/>}
          {accountTab==='security'&&<section id="account-security" className="ac-panel"><div className="ac-panel-heading"><div><h2>Keep your account secure.</h2><p>Manage the password you use to sign in.</p></div></div>
            {passwordLoadError?<div className="ac-inline-error" role="alert">We couldn’t load your sign-in options.<button type="button" onClick={()=>{setPasswordLoadError(false);getUserProfile().then(profile=>setHasPassword(!!profile.hasPassword)).catch(()=>setPasswordLoadError(true));}}>Try again</button></div>:hasPassword===null?<p className="ac-muted" role="status">Loading sign-in options…</p>:!showPasswordForm?<div className="ac-row ac-row--first"><div><strong>{hasPassword?'Password':'Add a password'}</strong><p>{hasPassword?'Update the password used with your sign-in email.':'Use your email and password as another way to sign in.'}</p></div><button type="button" className="ac-button" onClick={()=>setShowPasswordForm(true)}>{hasPassword?'Change password':'Set password'}</button></div>:<form className="ac-edit-form" onSubmit={event=>{event.preventDefault();void handleSavePassword();}}>{hasPassword&&<label className="ac-field">Current password<input type="password" value={passwordForm.current} autoComplete="current-password" required disabled={isSavingPassword} onChange={event=>setPasswordForm(previous=>({...previous,current:event.target.value}))}/></label>}<label className="ac-field">New password<input type="password" value={passwordForm.next} autoComplete="new-password" minLength={8} required disabled={isSavingPassword} onChange={event=>setPasswordForm(previous=>({...previous,next:event.target.value}))}/><small>Use at least 8 characters. Saving signs you out so you can sign in with your new password.</small></label><label className="ac-field">Confirm new password<input type="password" value={passwordForm.confirm} autoComplete="new-password" minLength={8} required disabled={isSavingPassword} onChange={event=>setPasswordForm(previous=>({...previous,confirm:event.target.value}))}/></label><div className="ac-actions"><button type="submit" className="ws-button ws-button--primary" disabled={isSavingPassword}>{isSavingPassword?'Saving…':'Save password'}</button><button type="button" className="ac-button" disabled={isSavingPassword} onClick={()=>{setShowPasswordForm(false);setPasswordForm({current:'',next:'',confirm:''});}}>Cancel</button></div></form>}
          </section>}
          {accountTab==='appearance'&&<section id="account-appearance" className="ac-panel"><div className="ac-panel-heading"><div><h2>A workspace that feels right.</h2><p>Choose your app appearance. Your public store has its own themes.</p></div></div><fieldset className="ac-theme-options"><legend className="ws-sr-only">Workspace appearance</legend>{THEME_OPTIONS.map(option=><label key={option.value} className="ac-theme-option"><input type="radio" name="workspace-theme" value={option.value} checked={preference===option.value} onChange={()=>setPreference(option.value)}/><span className="ac-theme-icon">{option.icon}</span><strong>{option.label}</strong><span>{option.hint}</span><i aria-hidden="true">{preference===option.value?'✓':''}</i></label>)}</fieldset></section>}
          {accountTab==='security'&&<section id="account-access" className="ac-panel ac-access"><div className="ac-panel-heading"><div><h2>Your account, your choice.</h2><p>Manage access to this workspace.</p></div></div><div className="ac-row ac-row--first"><div><strong>Sign out</strong><p>Sign out of Voxlae on this device.</p></div><button type="button" className="ac-button" onClick={handleLogout}>Sign out</button></div><div className="ac-row"><div><strong>Delete your account</strong><p>Permanently remove your account, store, and associated data.</p></div><button type="button" className="ac-button ac-button--danger" onClick={handleDeleteAccount}>Delete account</button></div></section>}
          <footer className="ac-footer"><span>Voxlae · Your space to build.</span><span><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></span></footer>
        </div>
      </div>
      <dialog ref={deleteDialog} className="ac-delete-dialog" aria-labelledby="account-delete-title" onCancel={event=>{event.preventDefault();if(!isDeleting)handleCancelDelete();}}><h2 id="account-delete-title">Delete your account?</h2><p>This permanently removes your profile, store, connections, automations, and associated data. This action cannot be undone.</p><label className="ac-field">Type DELETE to confirm<input value={deleteConfirmText} onChange={event=>setDeleteConfirmText(event.target.value)} placeholder="DELETE" disabled={isDeleting} autoComplete="off"/></label><div className="ac-actions"><button type="button" className="ac-button" onClick={handleCancelDelete} disabled={isDeleting} autoFocus>Cancel</button><button type="button" className="ac-button ac-button--danger" onClick={handleConfirmDelete} disabled={deleteConfirmText!=='DELETE'||isDeleting}>{isDeleting?'Deleting…':'Delete account'}</button></div></dialog>
    </div>
  );
};
export default AccountPage;
