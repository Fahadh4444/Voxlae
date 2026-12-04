'use client';
import { useEffect, useState } from 'react';
import { changeStoreAddress, checkStoreName } from '@/api/store';
import type { CreatorStore } from '@/domains/store/types';

type Props = { store: CreatorStore; disabled: boolean; onCopy: () => void; onChanged: (store: CreatorStore, previous: string) => void };
type Availability = { slug: string; available: boolean; reason: string };
const NAME = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Shows the Store address and lets the creator change it once every 14 days. */
export default function StoreAddressSettings({ store, disabled, onCopy, onChanged }: Props) {
  const [editing, setEditing] = useState(false);
  const [slug, setSlug] = useState('');
  const [available, setAvailable] = useState<Availability | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const valid = NAME.test(slug) && slug !== store.slug;
  useEffect(() => {
    if (!editing || !valid) return;
    let active = true;
    const timer = setTimeout(() => {
      checkStoreName(slug).then(result => { if (active) setAvailable(result); })
        .catch(() => { if (active) setAvailable({ slug, available: false, reason: 'Couldn’t check this name. Try again.' }); });
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [slug, valid, editing]);
  const status = slug === store.slug ? 'This is your current address.'
    : !NAME.test(slug) ? '3–30 lowercase letters, numbers or hyphens.'
    : available?.slug === slug ? available.reason : 'Checking availability…';
  const ready = valid && available?.slug === slug && available.available;
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready || saving) return;
    setSaving(true); setProblem(null);
    try {
      const previous = store.slug;
      const updated = await changeStoreAddress(slug);
      setEditing(false); setSlug(''); setAvailable(null);
      onChanged(updated, previous);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Couldn’t change your address. Try again.');
    } finally { setSaving(false); }
  };
  const close = () => { setEditing(false); setSlug(''); setAvailable(null); setProblem(null); };

  return <div className="st-panel st-address-settings">
    <h2>Your Store address</h2>
    <p className="st-muted">This is the link you share in your bio and posts.</p>
    <div className="st-copy-address"><code>voxlae.com/s/{store.slug}</code><button type="button" onClick={onCopy}>Copy link</button></div>
    {!editing && (store.nextAddressChangeAt
      ? <p className="st-muted st-address-note">You changed your address recently. You can change it again on <strong>{longDate(store.nextAddressChangeAt)}</strong>.</p>
      : <button type="button" className="ws-button ws-button--subtle st-address-edit" disabled={disabled} onClick={() => setEditing(true)}>Change address</button>)}
    {editing && <form className="st-address-form" onSubmit={submit}>
      <div className="st-field">
        <label htmlFor="store-new-address">New address</label>
        <div className="st-address-input"><span>voxlae.com/s/</span><input id="store-new-address" value={slug} autoFocus onChange={event => { setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); setProblem(null); }} minLength={3} maxLength={30} required disabled={saving} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby="store-new-address-status store-new-address-rules" /></div>
        <p id="store-new-address-status" role="status" className={ready ? 'st-success-text' : ''}>{status}</p>
      </div>
      <ul id="store-new-address-rules" className="st-address-rules">
        <li>You can change your address <strong>once every 14 days</strong>.</li>
        <li>Your old link <strong>voxlae.com/s/{store.slug}</strong> keeps working for 30 days. It sends visitors to your new address, and nobody else can take it during that time.</li>
        <li>Update the link in your bio and anywhere else you’ve shared it.</li>
      </ul>
      {problem && <p className="st-field-error" role="alert">{problem}</p>}
      <div className="st-address-actions">
        <button type="submit" className="ws-button ws-button--primary" disabled={!ready || saving}>{saving ? 'Changing…' : 'Change address'}</button>
        <button type="button" className="ws-button ws-button--subtle" onClick={close} disabled={saving}>Cancel</button>
      </div>
    </form>}
  </div>;
}
