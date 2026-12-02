"use client";
import { useEffect,useState,useCallback } from 'react';
import Link from 'next/link';
import { useUser } from '@/context/UserContext';
import { getAutomationConnection,listAutomations } from '@/api/services';
import { getStore } from '@/api/store';
import type { AutomationConnectionDTO,AutomationDTO } from '@/api/types';
import type { CreatorStore } from '@/domains/store/types';
import { FEATURES } from '@/config/features';
import WorkspaceIcon from '@/components/workspace/WorkspaceIcon';
import CreatorToolsCards from '@/components/marketing/CreatorToolsCards';
import GettingStarted from '@/components/workspace/GettingStarted';
import '../../styles/pages/Workspace.css';
import '../../styles/pages/WorkspaceHome.css';

export default function Home() {
  const {user}=useUser();
  const [connection,setConnection]=useState<AutomationConnectionDTO|null>(null);
  const [automations,setAutomations]=useState<AutomationDTO[]>([]);
  const [store,setStore]=useState<CreatorStore|null>(null);
  const [loading,setLoading]=useState(true);
  const [errors,setErrors]=useState({dm:false,store:false});
  const load=useCallback(async()=>{
    const [account,flows,shop]=await Promise.allSettled([getAutomationConnection(),FEATURES.automations?listAutomations():Promise.resolve([] as AutomationDTO[]),getStore()]);
    setConnection(account.status==='fulfilled'?account.value:null);setAutomations(flows.status==='fulfilled'?flows.value:[]);setStore(shop.status==='fulfilled'?shop.value:null);setErrors({dm:account.status==='rejected'||flows.status==='rejected',store:shop.status==='rejected'});setLoading(false);
  },[]);
  useEffect(()=>{let current=true;void Promise.allSettled([getAutomationConnection(),FEATURES.automations?listAutomations():Promise.resolve([] as AutomationDTO[]),getStore()]).then(([account,flows,shop])=>{if(!current)return;setConnection(account.status==='fulfilled'?account.value:null);setAutomations(flows.status==='fulfilled'?flows.value:[]);setStore(shop.status==='fulfilled'?shop.value:null);setErrors({dm:account.status==='rejected'||flows.status==='rejected',store:shop.status==='rejected'});setLoading(false);});return()=>{current=false;};},[]);
  const firstName=user?.name?.trim().split(/\s+/)[0]||'there';
  const active=automations.filter(a=>a.enabled).length;
  const sent=automations.reduce((sum,a)=>sum+(a.dmSentCount||0),0);
  return <div className="ws-page wh-page"><header className="ws-heading"><div><span className="ws-eyebrow">YOUR WORKSPACE</span><h1>Hey {firstName}, what’s next?</h1><p>A little less busywork. A little more room for your business.</p></div><button className={`ws-icon-button${loading?' ws-icon-button--loading':''}`} type="button" disabled={loading} aria-label="Refresh workspace" onClick={()=>{setLoading(true);void load();}}><WorkspaceIcon name="refresh"/></button></header>
    <section className="wh-hero" aria-labelledby="workspace-hero-title"><div className="wh-hero__copy"><span className="wh-hero__eyebrow">BUILT AROUND YOU</span><h2 id="workspace-hero-title">Your influence.<br/><span>Your own business.</span></h2><p>Give your recommendations a home. Keep your conversations moving. Build what comes next, right here.</p><div className="wh-hero__actions"><Link href="/influencer/store" className="ws-button ws-button--primary">{store?'Manage your store':'Launch your store'}<WorkspaceIcon name="arrow"/></Link><Link href="/influencer/automations">Open Instagram DM <span aria-hidden="true">↗</span></Link></div></div><div className="wh-hero__workspace"><span>YOUR WORKSPACE, AT A GLANCE</span><div><span className="wh-hero__app">↗</span><div><strong>Your store</strong><p>{loading?'Checking your store…':errors.store?'Open your store workspace':store?store.published?`Published · /s/${store.slug}`:'Your draft is taking shape':'Your next idea has a home'}</p></div><span aria-hidden="true">↗</span></div><div><span className="wh-hero__app"><WorkspaceIcon name="instagram"/></span><div><strong>Instagram DM</strong><p>{loading?'Checking connection…':errors.dm?'Open the tool to check status':connection?.active?'Your Instagram is connected':'Connect when you’re ready'}</p></div><span aria-hidden="true">↗</span></div><p className="wh-hero__note">Your content. Your community. Your next chapter.</p></div></section>
    <GettingStarted store={store} loading={loading} unavailable={errors.store} instagramConnected={Boolean(connection?.active)} automationEnabled={active>0} showAutomations={FEATURES.automations&&!errors.dm}/>
    <div className="wh-section-heading"><h2>Make your next move.</h2><span>Your tools</span></div>
    <div className="wh-tools">
      <section className="wh-tool wh-tool--store"><div className="wh-tool__head"><span className="wh-store-icon"><WorkspaceIcon name="store"/></span><span className="wh-label">{loading?'Checking…':errors.store?'Status unavailable':store?store.published?'Published':'Draft in progress':'Your space is waiting'}</span></div><span className="wh-kicker">YOUR OWN STOREFRONT</span><h2>A home for what you share.</h2><p>Bring your links, product finds, and recommendations together. Make it look and feel like you.</p><div className="wh-store-example" aria-hidden="true"><span className="wh-store-example__avatar">{Array.from(firstName)[0].toUpperCase()}</span><span><strong>{store?.draft.displayName||'Your name. Your space.'}</strong><span>Links · Product picks · Collections</span></span><i/><i/></div><Link href="/influencer/store" className="ws-button ws-button--subtle">{errors.store?'Open store workspace':store?'Manage your store':'Launch your store'}<WorkspaceIcon name="arrow"/></Link><div className="wh-tool__metrics"><span>{store?`/s/${store.slug}`:'Choose an available name'}</span><span>24 themes · Your style</span></div></section>
      <section className="wh-tool wh-tool--dm"><div className="wh-tool__head"><span className="wh-tool__icon"><WorkspaceIcon name="instagram"/></span><span className="wh-label">{loading?'Checking…':errors.dm?'Status unavailable':connection?.active?'Instagram connected':'Connect to get started'}</span></div><span className="wh-kicker">INSTAGRAM DM AUTOMATION</span><h2>Keep the conversation going.</h2><p>Send your links and recommendations when someone comments. Your words, automatically.</p><div className="wh-dm-example" aria-label="Example workflow"><span><WorkspaceIcon name="message"/> “Link please!”</span><WorkspaceIcon name="arrow"/><span><WorkspaceIcon name="instagram"/> Here you go.</span></div><Link href="/influencer/automations" className="ws-button ws-button--subtle">Open Instagram DM<WorkspaceIcon name="arrow"/></Link><div className="wh-tool__metrics"><span><strong>{loading||errors.dm||!FEATURES.automations?'—':active}</strong> enabled automations</span><span><strong>{loading||errors.dm||!FEATURES.automations?'—':sent.toLocaleString()}</strong> DMs sent</span></div></section>

    </div>
    {(errors.dm||errors.store)&&<div className="ws-notice" role="alert"><p>Some workspace details couldn’t load. You can still open your tools.</p><button type="button" onClick={()=>{setLoading(true);void load();}} disabled={loading}>Refresh</button></div>}
    <section className="wh-creator-toolkit"><div className="wh-section-heading"><div><span className="ws-eyebrow">A LITTLE EXTRA FOR YOUR DAY</span><h2>More tools for your workspace.</h2></div><Link href="/influencer/tools">More tools ↗</Link></div><CreatorToolsCards workspace /></section>
    <div className="wh-next"><span aria-hidden="true">✳</span><div><h2>Your ideas deserve room to grow.</h2><p>Start with the tools you need today. Build your store, share it with your community, and make it your own.</p></div><Link href="/influencer/store">Explore your store <span aria-hidden="true">↗</span></Link></div>
    <footer className="ws-footer">Built for your next chapter.<span><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span></footer>
  </div>;
}
