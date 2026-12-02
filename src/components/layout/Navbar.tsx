"use client";

import { useEffect, useState, useRef } from 'react';
import { Link } from '@/lib/router';
import { usePathname } from 'next/navigation';
import { useUser } from '../../context/UserContext';
import { getDashboardRoute } from '../../utils/roleRoutes';
import VoxlaeLogo from '../common/VoxlaeLogo';
import { FEATURES } from '../../config/features';
import '../../styles/components/Navbar.css';

const publicLinks = [
  {label:'Home',href:'/'},
  {label:'Store',href:'/#creator-page'},
  {label:'Instagram DM',href:'/#instagram-dm'},
  {label:'More tools',href:'/tools'},
  {label:'Compare',href:'/compare'},
];

export default function Navbar() {
  const { user, isAuthenticated, activeRole } = useUser();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle=useRef<HTMLButtonElement>(null);
  const navigation=useRef<HTMLElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const isDarkHeroPage = pathname === '/' || ['/instagram-comment-to-dm','/link-in-bio-store','/manychat-alternative','/linktree-alternative'].includes(pathname) || pathname.startsWith('/compare/') || pathname.startsWith('/guides/');
  const links = publicLinks.map(link => link.href === '/tools' && isAuthenticated ? {...link, href:'/influencer/tools'} : link);
  const workspaceHref = getDashboardRoute(activeRole,user?.freelancerSlug);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(()=>{
    if(!menuOpen)return;
    const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!navigation.current?.contains(event.target))setMenuOpen(false);};
    document.addEventListener('pointerdown',outside);
    return()=>document.removeEventListener('pointerdown',outside);
  },[menuOpen]);

  if (pathname.includes('/onboarding')) return null;
  return <nav ref={navigation} className={['vx-navbar',isDarkHeroPage&&'vx-navbar--dark',isScrolled&&'vx-navbar--scrolled'].filter(Boolean).join(' ')} aria-label="Main navigation" onKeyDown={event=>{if(event.key==='Escape'){setMenuOpen(false);menuToggle.current?.focus();}}}>
    <div className="vx-navbar__inner"><Link to="/" className="vx-navbar__brand"><VoxlaeLogo size={36} variant="full" darkMode={isDarkHeroPage}/></Link>
      <div className="vx-navbar__links">{links.map(link=><Link key={link.href} to={link.href} className={`vx-navbar__link${pathname===link.href||pathname.startsWith(`${link.href}/`)?' vx-navbar__link--active':''}`} aria-current={pathname===link.href?'page':undefined}>{link.label}</Link>)}</div>
      <div className="vx-navbar__actions">{isAuthenticated?<Link to={workspaceHref} className="vx-navbar__signup-link">Open workspace</Link>:<div className="vx-navbar__guest-actions"><Link to="/signin" className="vx-navbar__login-link">Log in</Link><Link to="/signup" className="vx-navbar__signup-link">{FEATURES.waitlist?'Join waitlist':'Get started'}</Link></div>}

        <button ref={menuToggle} className="vx-navbar__menu-toggle" type="button" aria-label={menuOpen?'Close navigation menu':'Open navigation menu'} aria-expanded={menuOpen} aria-controls="landing-nav-menu" onClick={()=>setMenuOpen(!menuOpen)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={menuOpen?'m6 6 12 12M6 18 18 6':'M4 7h16M4 12h16M4 17h16'}/></svg></button>
      </div>
    </div>
    {menuOpen&&<div className="vx-navbar__mobile-menu" id="landing-nav-menu">{links.map(link=><Link key={link.href} to={link.href} onClick={()=>setMenuOpen(false)}>{link.label}<span aria-hidden="true">↗</span></Link>)}{!isAuthenticated&&<Link to="/signin" onClick={()=>setMenuOpen(false)}>Log in<span aria-hidden="true">↗</span></Link>}</div>}
  </nav>;
}
