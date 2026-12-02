"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getActivationReport } from '@/api/activation';
import type { ActivationReport } from '@/domains/activation/types';
import '../styles/pages/Workspace.css';
import '../styles/pages/Activation.css';

const STORE_STEPS = [['accounts','Accounts created'],['account_verified','Email verified'],['setup_completed','Workspace setup complete'],['store_created','Store created'],['store_published','Store published'],['store_link_copied','Store link copied']] as const;
const DM_STEPS = [['accounts','Accounts created'],['account_verified','Email verified'],['setup_completed','Workspace setup complete'],['instagram_connected','Instagram connected'],['automation_enabled','First automation enabled']] as const;
export default function AdminActivationPage() {
  const [days,setDays]=useState(30);
  const [attempt,setAttempt]=useState(0);
  const [data,setData]=useState<ActivationReport|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{let active=true;void getActivationReport(days).then(report=>{if(active){setData(report);setError(false);}}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[days,attempt]);
  return <div className="ws-page acv-page"><header className="ws-heading"><div><Link href="/admin">← Admin</Link><h1>Creator activation</h1><p>See where new creators get started and where they stop.</p></div><label>Signup window<select value={days} onChange={event=>{setDays(Number(event.target.value));setData(null);setError(false);}}>{[7,30,90].map(value=><option key={value} value={value}>{value} days</option>)}</select></label></header>
    {error?<div className="ws-notice" role="alert"><p>We couldn’t load activation data. Check that the activation migration is installed.</p><button type="button" onClick={()=>{setError(false);setData(null);setAttempt(value=>value+1);}}>Try again</button></div>:!data?<p role="status">Loading activation data…</p>:<>
      <p className="acv-note">Accounts created from {new Date(data.cohortSince).toLocaleDateString('en-GB',{timeZone:'UTC'})} through {new Date(data.measuredAt).toLocaleDateString('en-GB',{timeZone:'UTC'})} (UTC). Tracking began {new Date(data.trackingSince).toLocaleDateString('en-GB',{timeZone:'UTC'})}; earlier accounts are excluded.</p>
      <div className="acv-funnels">{[{title:'Store publishing',steps:STORE_STEPS},{title:'Instagram DM setup',steps:DM_STEPS}].map(funnel=><section key={funnel.title} className="acv-funnel"><h2>{funnel.title}</h2><div className="acv-table"><table><thead><tr><th>Step</th><th>Creators</th><th>From previous step</th></tr></thead><tbody>{funnel.steps.map(([key,label],index)=>{const count=data.counts[key];const previous=index?data.counts[funnel.steps[index-1][0]]:0;return <tr key={key}><th scope="row">{label}</th><td>{count.toLocaleString()}</td><td>{index===0||previous===0?'—':`${Math.round(count/previous*100)}%`}</td></tr>;})}</tbody></table></div></section>)}</div>
      <p className="acv-note">Each creator counts once per step, in the displayed order. Both paths are independent; creators can use either tool first. A copied link indicates sharing intent, and an enabled automation indicates setup. Neither proves a visit, message delivery, sale or revenue.</p><p className="acv-note">These are cumulative milestones for the selected account cohort, observed through the report time. Email accounts are created after verification; abandoned signup forms and verification attempts are not measured here. Recent accounts have had less time to finish. Deleted accounts are excluded. Optional tracking failures can reduce counts. No third-party trackers, message content, destination URLs or IP addresses are collected by these milestones.</p>
    </>}
  </div>;
}
