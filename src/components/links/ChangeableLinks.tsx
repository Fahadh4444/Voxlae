'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { createLink, deleteLink, getLinks, updateLink } from '@/api/links';
import { linkUrl, qrLinkUrl, qrToolUrl } from '@/domains/links/address';
import { MAX_LINKS_PER_ACCOUNT, type ChangeableLink } from '@/domains/links/types';
import { useUI } from '@/context/UIContext';
import CreatorIcon from '@/components/marketing/CreatorIcon';
import '@/styles/pages/ChangeableLinks.css';

const problemText = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Please try again.').replace(/^(destination|label): /, '');

export default function ChangeableLinks() {
  const { showToast } = useUI();
  const [links, setLinks] = useState<ChangeableLink[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [destination, setDestination] = useState('');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    let active = true;
    getLinks().then(rows => { if (active) { setLinks(rows); setFailed(false); } }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  const full = (links?.length ?? 0) >= MAX_LINKS_PER_ACCOUNT;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true); setProblem('');
    try {
      const link = await createLink(destination, label);
      setLinks(rows => [link, ...(rows ?? [])]); setDestination(''); setLabel('');
      showToast('Your link is ready.', 'success');
    } catch (error) { setProblem(problemText(error)); }
    finally { setSaving(false); }
  };

  return <div className="cl-stack">
    <form className="cl-panel cl-create" onSubmit={submit}>
      <div><h2>Make a link</h2><p>You can change where it goes whenever you like. The link itself stays the same.</p></div>
      <div className="cl-create__fields">
        <label htmlFor="cl-destination">Where should it go?<input id="cl-destination" value={destination} onChange={event => { setDestination(event.target.value); setProblem(''); }} placeholder="https://instagram.com/you" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={2000} required disabled={full} aria-describedby={problem ? 'cl-problem' : undefined} aria-invalid={Boolean(problem)} /></label>
        <label htmlFor="cl-label"><span>Name <em>optional, only you see it</em></span><input id="cl-label" value={label} onChange={event => setLabel(event.target.value)} placeholder="Jacket" maxLength={60} disabled={full} /></label>
        <button type="submit" className="ct-primary-button" disabled={saving || full || !links}>{saving ? 'Making it…' : 'Make link'}</button>
      </div>
      {problem && <p id="cl-problem" className="cl-problem" role="alert">{problem}</p>}
      {full && <p className="cl-hint">You’ve used all {MAX_LINKS_PER_ACCOUNT} links. Delete one you haven’t printed, or point an existing one somewhere new.</p>}
    </form>

    <section aria-labelledby="cl-yours">
      <div className="cl-heading"><h2 id="cl-yours">Your links</h2>{links && <span>{links.length} of {MAX_LINKS_PER_ACCOUNT}</span>}</div>
      {failed ? <div className="cl-panel cl-empty" role="alert"><p>We couldn’t load your links.</p><button type="button" className="cl-button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>Try again</button></div>
        : !links ? <div className="cl-panel cl-empty" role="status"><p>Loading your links…</p></div>
        : !links.length ? <div className="cl-panel cl-empty"><p>No links yet. Make your first one above.</p></div>
        : <ul className="cl-list">{links.map(link => <LinkCard key={link.code} link={link}
            onChange={next => setLinks(rows => rows!.map(row => row.code === next.code ? next : row))}
            onDelete={() => setLinks(rows => rows!.filter(row => row.code !== link.code))} />)}</ul>}
    </section>
  </div>;
}

function LinkCard({ link, onChange, onDelete }: { link: ChangeableLink; onChange: (link: ChangeableLink) => void; onDelete: () => void }) {
  const { showToast } = useUI();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [destination, setDestination] = useState(link.destination);
  const [label, setLabel] = useState(link.label);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const name = link.label || link.code;
  const blocked = link.status === 'blocked';

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setProblem('');
    try { await action(); } catch (error) { setProblem(problemText(error)); } finally { setBusy(false); }
  };
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); showToast(done, 'success'); }
    catch { showToast('Couldn’t copy. Select the link and copy it yourself.', 'error'); }
  };
  const save = (event: FormEvent) => { event.preventDefault(); void run(async () => { onChange(await updateLink(link.code, { destination, label })); setMode('view'); showToast('Saved. The link now opens the new address.', 'success'); }); };
  const togglePause = () => run(async () => { const next = await updateLink(link.code, { paused: link.status === 'active' }); onChange(next); showToast(next.status === 'paused' ? 'Link paused.' : 'Link is on again.', 'success'); });
  const remove = () => run(async () => { await deleteLink(link.code); showToast('Link deleted.', 'success'); onDelete(); });

  return <li className={`cl-panel cl-link cl-link--${link.status}`}>
    <div className="cl-link__top">
      <div className="cl-link__name">{link.label && <strong>{link.label}</strong>}<code>{linkUrl(link.code).replace(/^https?:\/\//, '')}</code></div>
      <span className={`cl-status cl-status--${link.status}`}>{link.status === 'active' ? 'On' : link.status === 'paused' ? 'Paused' : 'Turned off'}</span>
    </div>
    {mode === 'edit' ? <form className="cl-edit" onSubmit={save}>
      <label htmlFor={`cl-to-${link.code}`}>Where should it go?<input id={`cl-to-${link.code}`} value={destination} autoFocus onChange={event => { setDestination(event.target.value); setProblem(''); }} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={2000} required /></label>
      <label htmlFor={`cl-name-${link.code}`}>Name<input id={`cl-name-${link.code}`} value={label} onChange={event => setLabel(event.target.value)} maxLength={60} /></label>
      <div className="cl-actions"><button type="submit" className="cl-button cl-button--main" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="cl-button" disabled={busy} onClick={() => { setMode('view'); setDestination(link.destination); setLabel(link.label); setProblem(''); }}>Cancel</button></div>
    </form> : <>
      <p className="cl-link__to"><span>Opens</span> <a href={link.destination} target="_blank" rel="noopener noreferrer nofollow">{link.destination}</a></p>
      <p className="cl-link__scans"><strong>{link.scans.toLocaleString('en-US')}</strong> {link.scans === 1 ? 'open' : 'opens'}</p>
      {blocked && <p className="cl-problem">This link was turned off after a review. <Link href="/contact">Contact support</Link> if you think that’s a mistake.</p>}
      {mode === 'delete' ? <div className="cl-confirm" role="group" aria-label={`Delete ${name}`}>
        <p>Delete this link? Anything printed with it will stop working for good.</p>
        <div className="cl-actions"><button type="button" className="cl-button cl-button--danger" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete link'}</button><button type="button" className="cl-button" autoFocus disabled={busy} onClick={() => setMode('view')}>Keep it</button></div>
      </div> : <div className="cl-actions">
        {!blocked && <>
          <button type="button" className="cl-button cl-button--main" onClick={() => setMode('edit')} aria-label={`Change where ${name} goes`}>Change where it goes</button>
          <button type="button" className="cl-button" onClick={() => copy(linkUrl(link.code), 'Link copied.')} aria-label={`Copy ${name}`}><CreatorIcon name="copy" />Copy link</button>
          <a className="cl-button" href={qrToolUrl(link.code)} target="_blank" rel="noopener" aria-label={`Make a QR code for ${name}`}>Make QR code ↗</a>
          <button type="button" className="cl-button" onClick={() => copy(qrLinkUrl(link.code), 'Copied in capitals, ready for a QR code.')} aria-label={`Copy ${name} for a QR code`}>Copy for QR</button>
          <button type="button" className="cl-button" disabled={busy} onClick={togglePause} aria-label={`${link.status === 'active' ? 'Pause' : 'Turn on'} ${name}`}>{link.status === 'active' ? 'Pause' : 'Turn on'}</button>
        </>}
        <button type="button" className="cl-button" onClick={() => setMode('delete')} aria-label={`Delete ${name}`}>Delete</button>
      </div>}
    </>}
    {problem && <p className="cl-problem" role="alert">{problem}</p>}
  </li>;
}
