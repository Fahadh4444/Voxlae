"use client";

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useUser } from '@/context/UserContext';
import { logout } from '@/api/services';
import { useUI } from '@/context/UIContext';
import VoxlaeLogo from '../common/VoxlaeLogo';
import '../../styles/components/Sidebar.css';

const navItems = [
  { href: '/influencer/dashboard', label: 'Overview', icon: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></> },
  { href: '/influencer/store', label: 'Store', icon: <><path d="m3 9 2-6h14l2 6M4 10v11h16V10M9 21v-7h6v7" /><path d="M3 9a3 3 0 0 0 4.5 2.6A3 3 0 0 0 12 11a3 3 0 0 0 4.5.6A3 3 0 0 0 21 9" /></> },
  { href: '/influencer/automations', label: 'Instagram DM', icon: <><path d="M21 14a3 3 0 0 1-3 3H9l-6 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z" /><path d="m13 6-3 5h4l-3 4" /></> },
  { href: '/influencer/tools', label: 'More tools', icon: <><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z"/><path d="m17 13 1.1 2.9L21 17l-2.9 1.1L17 21l-1.1-2.9L13 17l2.9-1.1Z"/></> },
  { href: '/account', label: 'Settings', icon: <><circle cx="12" cy="12" r="3" /><path d="m9 3-1 3-3 1-2 3 2 2-1 3 2 3 3-1 3 2 3-2 3 1 2-3-1-3 2-2-2-3-3-1-1-3Z" /></> },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout: logoutUser, isAdmin } = useUser();
  const { showToast } = useUI();
  const [signingOut, setSigningOut] = useState(false);
  const items = isAdmin ? [...navItems, { href: '/admin', label: 'Admin', icon: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /> }] : navItems;

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try { await logout(); }
    catch { /* Always clear the local session, as on the account page. */ }
    logoutUser();
    showToast('Logged out successfully', 'success');
    router.push('/');
  };

  return (
    <aside className="vx-sidebar">
      <div className="vx-sidebar__header"><Link href="/influencer/dashboard" aria-label="Voxlae overview"><VoxlaeLogo size={34} darkMode /></Link></div>
      <div className="vx-sidebar__workspace-label"><span aria-hidden="true" /> YOUR WORKSPACE</div>
      <nav className="vx-sidebar__nav" aria-label="Workspace navigation">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.href === '/influencer/automations' && pathname.startsWith('/influencer/platforms'));
          return <Link key={item.href} href={item.href} className={`vx-sidebar__link${active ? ' vx-sidebar__link--active' : ''}`} aria-label={item.label} aria-current={pathname === item.href ? 'page' : undefined}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{item.icon}</svg><span className="vx-sidebar__label">{item.label}</span>{item.href === '/influencer/automations' && <span className="vx-sidebar__short-label" aria-hidden="true">DMs</span>}{item.href === '/influencer/tools' && <span className="vx-sidebar__short-label" aria-hidden="true">Tools</span>}</Link>;
        })}
      </nav>
      <div className="vx-sidebar__note"><span className="vx-sidebar__note-icon" aria-hidden="true">✳</span><strong>Your space.<br />Your next chapter.</strong><p>Build a business around what you create.</p></div>
      <div className="vx-sidebar__footer">
        <Link href="/account" className="vx-sidebar__user"><span className="vx-sidebar__user-avatar">{Array.from(user?.name?.trim() || 'V')[0].toUpperCase()}</span><span className="vx-sidebar__user-info"><strong>{user?.name || 'Your account'}</strong><span>{user?.email}</span></span></Link>
        <button type="button" className="vx-sidebar__logout" onClick={handleLogout} disabled={signingOut}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" /></svg>{signingOut ? 'Signing out…' : 'Sign out'}</button>
      </div>
    </aside>
  );
}
