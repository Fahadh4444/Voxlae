'use client';

import { useState, type FormEvent } from 'react';
import { reportLink } from '@/api/links';
import type { ReportReason } from '@/domains/links/types';
import '@/styles/pages/CreatorTools.css';
import '@/styles/pages/ChangeableLinks.css';

const REASONS: [ReportReason, string][] = [['scam', 'It’s a scam or asks for private details'], ['harmful', 'It has a virus or harmful download'], ['adult', 'It opens adult content'], ['other', 'Something else']];

export default function ReportLinkForm() {
  const [link, setLink] = useState('');
  const [reason, setReason] = useState<ReportReason>('scam');
  const [details, setDetails] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [problem, setProblem] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (state === 'sending') return;
    setState('sending'); setProblem('');
    try { await reportLink(link, reason, details); setState('sent'); }
    catch (error) { setProblem(error instanceof Error ? error.message : 'We couldn’t send your report. Please try again.'); setState('idle'); }
  };
  return <article className="ct-page cl-report-page">
    <h1>Report a link</h1>
    {state === 'sent' ? <div className="cl-panel" role="status"><h2>Thank you</h2><p>We’ll review this link and turn it off if it breaks our rules.</p></div> : <>
      <p>Did a voxlae.com/r/ link take you somewhere unsafe? Tell us and we’ll look at it. You don’t need an account.</p>
      <form className="cl-panel cl-edit" onSubmit={submit}>
        <label htmlFor="report-link">The link, or its 6-character code<input id="report-link" value={link} onChange={event => { setLink(event.target.value); setProblem(''); }} placeholder="voxlae.com/r/K7M4PX" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={300} required /></label>
        <label htmlFor="report-reason">What’s wrong with it?<select id="report-reason" value={reason} onChange={event => setReason(event.target.value as ReportReason)}>{REASONS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
        <label htmlFor="report-details"><span>Anything else? <em>optional</em></span><textarea id="report-details" value={details} onChange={event => setDetails(event.target.value)} maxLength={500} rows={3} /></label>
        {problem && <p className="cl-problem" role="alert">{problem}</p>}
        <div className="cl-actions"><button type="submit" className="cl-button cl-button--main" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send report'}</button></div>
      </form></>}
  </article>;
}
