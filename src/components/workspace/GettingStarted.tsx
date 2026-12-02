"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { CreatorStore } from '@/domains/store/types';
import { getActivationProgress, recordClientMilestone } from '@/api/activation';

export default function GettingStarted({store,loading,unavailable,instagramConnected,automationEnabled,showAutomations}:{store:CreatorStore|null;loading:boolean;unavailable:boolean;instagramConnected:boolean;automationEnabled:boolean;showAutomations:boolean}) {
  const [copied,setCopied] = useState(false);
  const [copying,setCopying] = useState(false);
  const [copyError,setCopyError] = useState(false);
  useEffect(()=>{let current=true;void getActivationProgress().then(events=>{if(current)setCopied(events.includes('store_link_copied'));}).catch(()=>{});return()=>{current=false;};},[]);
  const hasContent = Boolean(store?.draft.items.some(item=>item.visible&&item.type!=='heading'&&item.title.trim()&&item.url));
  const steps = [
    {title:'Claim your Store address',done:Boolean(store),href:'/influencer/store',action:'Create your Store'},
    {title:'Add your first link or recommendation',done:hasContent,href:'/influencer/store',action:'Add content'},
    {title:'Publish your Store',done:Boolean(store?.published),href:'/influencer/store',action:'Review and publish'},
    {title:'Copy your link to share with your audience',done:copied&&Boolean(store?.published),href:null,action:'Copy Store link'},
  ];
  const next = steps.findIndex(step=>!step.done);
  const completed = steps.filter(step=>step.done).length;
  const copy = async()=>{
    if(!store?.published||copying)return;
    setCopying(true);setCopyError(false);
    try {await navigator.clipboard.writeText(`${window.location.origin}/s/${store.slug}`);setCopied(true);void recordClientMilestone('store_link_copied');}
    catch {setCopyError(true);} finally {setCopying(false);}
  };
  return <section className="wh-start" aria-labelledby="getting-started-title">
    <div className="wh-section-heading"><div><span className="ws-eyebrow">YOUR NEXT STEP</span><h2 id="getting-started-title">{completed===4?'Your Store is ready to share.':'From your first link to your own Store.'}</h2></div><span>{loading?'Checking progress…':unavailable?'Progress unavailable':`${completed} of 4 complete`}</span></div>
    {unavailable?<p role="status">We couldn’t check your Store progress. Refresh the workspace to try again.</p>:<ol className="wh-start__steps" aria-busy={loading}>{steps.map((step,index)=><li key={step.title} className={step.done?'is-complete':index===next?'is-current':''}><span className="wh-start__number" aria-hidden="true">{step.done?'✓':index+1}</span><div><strong>{step.title}</strong><span>{loading?'Checking…':step.done?'Complete':index===next?'Ready when you are':'Coming next'}</span></div>{!loading&&(step.href?<Link href={step.href} aria-label={`${step.done?'Review':step.action}: ${step.title}`}>{step.done?'Review':step.action}<span aria-hidden="true"> ↗</span></Link>:<button type="button" onClick={()=>void copy()} disabled={!store?.published||copying}>{copying?'Copying…':copied?'Copy again':'Copy Store link'}</button>)}</li>)}</ol>}
    {copied&&store?.published&&<p role="status">You’ve copied your Store link. Add it to your bio or share it with your audience.</p>}
    {copyError&&<p role="alert">We couldn’t copy the link. Select and copy this address: <a href={`/s/${store?.slug}`}>{`${window.location.origin}/s/${store?.slug}`}</a></p>}
    {showAutomations&&<div className="wh-start__instagram"><div><strong>{automationEnabled?'Your first automation is enabled.':instagramConnected?'Instagram is connected. Choose your first automation.':'Ready to keep your conversations moving?'}</strong><p>{automationEnabled?'You can review its status in Instagram DM.':instagramConnected?'Choose a post, set a keyword and write the message your audience receives.':'Connect an Instagram Creator or Business account whenever you’re ready.'}</p></div><Link href="/influencer/automations">{automationEnabled?'Manage Instagram DM':instagramConnected?'Set up Instagram DM':'Connect Instagram'} ↗</Link></div>}
  </section>;
}
