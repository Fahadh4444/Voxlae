"use client";
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { getReviewLinks, moderateLink } from '@/api/links';
import type { AdminLink } from '@/domains/links/types';
import '../styles/pages/Workspace.css';
import '../styles/pages/ChangeableLinks.css';

/** Reported and blocked links, or any link by its code. */
export default function AdminLinksPage() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [links, setLinks] = useState<AdminLink[] | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');
  useEffect(() => {
    let active = true;
    getReviewLinks(search).then(rows => { if (active) { setLinks(rows); setProblem(''); } }).catch(error => { if (active) { setLinks([]); setProblem(error instanceof Error ? error.message : 'We couldn’t load links.'); } });
    return () => { active = false; };
  }, [search, attempt]);
  const find = (event: FormEvent) => { event.preventDefault(); setLinks(null); setSearch(query.trim()); setAttempt(value => value + 1); };
  const act = async (code: string, action: 'block' | 'unblock' | 'dismiss') => {
    if (busy) return;
    setBusy(code); setProblem('');
    try { await moderateLink(code, action); setAttempt(value => value + 1); }
    catch (error) { setProblem(error instanceof Error ? error.message : 'That didn’t work. Try again.'); }
    finally { setBusy(''); }
  };
  return <div className="ws-page"><header className="ws-heading"><div><Link href="/admin">← Admin</Link><h1>Changeable links</h1><p>Reported and blocked links. Search to find any other link.</p></div></header>
    <form className="cl-search" onSubmit={find}><label htmlFor="cl-admin-search">Link or code</label><input id="cl-admin-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="voxlae.com/r/K7M4PX" autoCapitalize="none" spellCheck={false} /><button type="submit" className="cl-button cl-button--main">Find</button>{search && <button type="button" className="cl-button" onClick={() => { setQuery(''); setSearch(''); setLinks(null); }}>Show reported</button>}</form>
    {problem && <p className="cl-problem" role="alert">{problem}</p>}
    {!links ? <p role="status">Loading links…</p> : !links.length ? !problem && <p>{search ? 'No link with that code.' : 'No reports to review.'}</p> : <ul className="cl-list">{links.map(link => <li key={link.code} className={`cl-panel cl-link cl-link--${link.status}`}>
      <div className="cl-link__top"><div className="cl-link__name"><code>{link.code}</code><span>{link.ownerEmail ?? 'No owner'}</span></div><span className={`cl-status cl-status--${link.status}`}>{link.status}</span></div>
      {/* Plain text on purpose: a reported address should not be one click away. */}
      <p className="cl-link__to"><span>Opens</span> <b>{link.destination}</b></p>
      <p className="cl-link__scans"><strong>{link.scans.toLocaleString('en-US')}</strong> opens · {link.openReports} open {link.openReports === 1 ? 'report' : 'reports'}</p>
      {link.reports.length > 0 && <ul className="cl-reports">{link.reports.map((report, index) => <li key={index}><b>{report.reason}</b>{report.details && `: ${report.details}`}</li>)}</ul>}
      <div className="cl-actions">
        {link.status === 'blocked' ? <button type="button" className="cl-button" disabled={busy === link.code} onClick={() => act(link.code, 'unblock')}>Unblock (returns paused)</button> : <button type="button" className="cl-button cl-button--danger" disabled={busy === link.code} onClick={() => act(link.code, 'block')}>Block link</button>}
        {link.openReports > 0 && link.status !== 'blocked' && <button type="button" className="cl-button" disabled={busy === link.code} onClick={() => act(link.code, 'dismiss')}>Dismiss reports</button>}
      </div></li>)}</ul>}
  </div>;
}
