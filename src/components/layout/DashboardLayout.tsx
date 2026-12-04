"use client";

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import VoxlaeLogo from '../common/VoxlaeLogo';
import RoleSetupGate from '../setup/RoleSetupGate';
import { useUser } from '@/context/UserContext';
import { RoleStatus } from '@/api/types';
import { BillingProvider, useBilling } from '@/context/BillingContext';
import { PLAN_AREAS, PlanGate, PlanNotice } from '../billing/PlanGate';
import '../../styles/components/DashboardLayout.css';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, activeRoleStatus } = useUser();
  const pathname = usePathname();
  const [keyboardOpen,setKeyboardOpen]=useState(false);
  useEffect(()=>{
    const viewport=window.visualViewport;
    let baseline=viewport?.height||window.innerHeight;
    let frame=0;
    const update=()=>{
      const element=document.activeElement;
      const editable=element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && !['checkbox','radio','button','submit','file','range','color'].includes(element.type));
      const height=viewport?.height||window.innerHeight;
      const shrink=Math.max(baseline-height,window.innerHeight-height);
      if(!editable){if(shrink>150)return;baseline=Math.max(height,window.innerHeight);setKeyboardOpen(false);return;}
      setKeyboardOpen(window.matchMedia('(max-width:768px)').matches && shrink>150);
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    viewport?.addEventListener('resize',schedule);window.addEventListener('resize',schedule);document.addEventListener('focusin',schedule);document.addEventListener('focusout',schedule);
    return()=>{cancelAnimationFrame(frame);viewport?.removeEventListener('resize',schedule);window.removeEventListener('resize',schedule);document.removeEventListener('focusin',schedule);document.removeEventListener('focusout',schedule);};
  },[]);
  const title = pathname.startsWith('/account') ? 'Your account'
    : pathname.startsWith('/admin') ? 'Administration'
    : pathname.startsWith('/influencer/automations') ? 'Instagram DM'
    : pathname.startsWith('/influencer/tools') ? 'More tools'
    : pathname.startsWith('/influencer/store') ? 'Your store'
    : pathname.startsWith('/influencer/platforms') ? 'Instagram connection' : 'Overview';

  if (isAuthenticated && activeRoleStatus === RoleStatus.INCOMPLETE) return <RoleSetupGate />;

  return <BillingProvider enabled={isAuthenticated}>{(
    <div className={`vx-dashboard-layout${keyboardOpen?' vx-dashboard-layout--keyboard-open':''}`}>
      <a href="#workspace-content" className="vx-dashboard-layout__skip">Skip to content</a>
      <Sidebar />
      <div className="vx-dashboard-layout__workspace">
        <header className="vx-dashboard-layout__topbar">
          <Link href="/influencer/dashboard" className="vx-dashboard-layout__mobile-brand" aria-label="Voxlae overview"><VoxlaeLogo size={28} /></Link>
          <div className="vx-dashboard-layout__breadcrumb"><span>Workspace</span><span aria-hidden="true">/</span><strong>{title}</strong></div>
          <Link href="/account" className="vx-dashboard-layout__profile" aria-label="Your account"><span>{Array.from(user?.name?.trim() || 'V')[0].toUpperCase()}</span><span>My account</span></Link>
        </header>
        <PlanNotice />
        <main id="workspace-content" tabIndex={-1} className="vx-dashboard-layout__main"><PlanArea pathname={pathname}>{children}</PlanArea></main>
      </div>
    </div>
  )}</BillingProvider>;
}

/** Store, DM and tools need a plan once the trial has ended. A billing status that failed to load never locks. */
function PlanArea({ pathname, children }: { pathname: string; children: ReactNode }) {
  const { status } = useBilling();
  const locked = status && !status.hasAccess && PLAN_AREAS.some(area => pathname.startsWith(area));
  return locked ? <PlanGate /> : <>{children}</>;
}
