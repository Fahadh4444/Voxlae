'use client';
import { useId, useState } from 'react';
import { SESSION_DURATIONS, SESSION_MEETINGS, STORE_CURRENCIES, newOffer, type StoreCurrency, type StoreItem, type StoreOffer } from '@/domains/store/types';
import { StoreField, StoreSelect, StoreTextarea } from './StoreField';
import StoreImageField from './StoreImageField';

type FieldBinding = { fieldKey: string; error: string | undefined; onBlur: () => void };
type Props = { item: StoreItem; field: (key: string) => FieldBinding; update: (patch: Partial<StoreItem>) => boolean };

// Plain digits, or commas only as thousands (1,499) or Indian (1,50,000) grouping.
// A decimal comma such as "4,99" is rejected rather than silently read as 499.
const PRICE_PATTERN = /^(?:\d{1,7}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{0,2})?$/;
/** Minor units from what the creator typed. Blank → null; anything unparseable → NaN. */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/[\s₹$]/g, '');
  if (!clean) return null;
  if (!PRICE_PATTERN.test(clean)) return Number.NaN;
  return Math.round(Number(clean.replaceAll(',', '')) * 100);
}
export function priceText(amount: number | null): string {
  if (amount === null) return '';
  return amount % 100 === 0 ? String(amount / 100) : (amount / 100).toFixed(2);
}

/** Text input that keeps what the creator is typing while storing an exact minor-unit amount. */
function PriceField({ value, currency, onChange, onCurrency, binding }: { value: number | null; currency: StoreCurrency; onChange: (value: number | null) => void; onCurrency: (currency: StoreCurrency) => void; binding: FieldBinding }) {
  const id = useId();
  const [text, setText] = useState(() => priceText(value));
  const [synced, setSynced] = useState(value);
  const [invalid, setInvalid] = useState(false);
  // Follow outside changes (undo, conflict recovery) without fighting the creator's typing.
  if (value !== synced) {
    setSynced(value);
    const typed = parsePrice(text);
    if (!(typed === value || (Number.isNaN(typed) && value === null))) { setText(priceText(value)); setInvalid(false); }
  }
  const error = invalid ? 'Use a number like 499 or 1,499.50.' : binding.error;
  const describedBy = [`${id}-hint`, error ? `${id}-error` : ''].filter(Boolean).join(' ');
  return <div className="st-field st-price-field">
    <label htmlFor={id}>Price</label>
    <div className="st-price-input">
      <select aria-label="Currency" value={currency} onChange={event => onCurrency(event.target.value as StoreCurrency)}>{STORE_CURRENCIES.map(code => <option key={code} value={code}>{code === 'INR' ? '₹ INR' : '$ USD'}</option>)}</select>
      <input id={id} data-store-field={binding.fieldKey} inputMode="decimal" autoComplete="off" placeholder="499" value={text} aria-invalid={Boolean(error)} aria-describedby={describedBy}
        onBlur={binding.onBlur}
        onChange={event => { const next = event.target.value; setText(next); const parsed = parsePrice(next); const bad = Number.isNaN(parsed); setInvalid(bad); onChange(bad ? null : parsed); }} />
    </div>
    <p id={`${id}-hint`}>Enter 0 to offer it free.</p>
    {error && <p id={`${id}-error`} className="st-field-error">{error}</p>}
  </div>;
}

export default function StoreItemFields({ item, field, update }: Props) {
  const key = (name: string) => `item-${item.id}-${name}`;
  if (item.type === 'heading') return <StoreField {...field(key('title'))} label="Section heading" value={item.title} maxLength={120} placeholder="e.g. My favourite tools" onChange={event => update({ title: event.target.value })} />;

  if (item.type === 'link' || item.type === 'product') {
    const recommendation = item.type === 'product';
    return <>
      <StoreField {...field(key('title'))} label="Title" value={item.title} maxLength={120} placeholder={recommendation ? 'e.g. The camera I use every day' : 'e.g. My latest YouTube video'} onChange={event => update({ title: event.target.value })} />
      <StoreField {...field(key('url'))} label={recommendation ? 'Product link' : 'Destination URL'} type="url" placeholder="https://…" value={item.url} onChange={event => update({ url: event.target.value })} hint={recommendation ? 'Your affiliate or shop link. Visitors buy on that website.' : undefined} />
      <StoreTextarea {...field(key('description'))} label="Description (optional)" rows={2} maxLength={400} value={item.description} onChange={event => update({ description: event.target.value })} />
      <StoreImageField {...field(key('imageUrl'))} label="Item image" kind="item" value={item.imageUrl} onChange={value => update({ imageUrl: value })} />
      {recommendation && <StoreField {...field(key('priceLabel'))} label="Price or button text (optional)" hint="For example ₹999, Shop this find or View product." value={item.priceLabel} maxLength={40} onChange={event => update({ priceLabel: event.target.value })} />}
    </>;
  }

  const session = item.type === 'session';
  const offer = item.offer || newOffer(item.type);
  const setOffer = (patch: Partial<StoreOffer>) => update({ offer: { ...offer, ...patch } });
  return <>
    <fieldset className="st-group">
      <legend>Details</legend>
      <StoreField {...field(key('title'))} label={session ? 'Session name' : 'Product name'} value={item.title} maxLength={120} placeholder={session ? 'e.g. 30-minute content strategy call' : 'e.g. Reels editing preset pack'} onChange={event => update({ title: event.target.value })} />
      <StoreTextarea {...field(key('description'))} label="Short description" hint="Shown on your Store card and at the top of the page." rows={2} maxLength={400} value={item.description} placeholder={session ? 'Who it’s for and what they’ll walk away with.' : 'What it is and who it helps.'} onChange={event => update({ description: event.target.value })} />
      <StoreImageField {...field(key('imageUrl'))} label="Cover image" kind="item" value={item.imageUrl} onChange={value => update({ imageUrl: value })} />
    </fieldset>
    <fieldset className="st-group">
      <legend>{session ? 'Price and booking' : 'Price and checkout'}</legend>
      <div className="st-field-grid st-offer-grid">
        <PriceField value={offer.price} currency={offer.currency} binding={field(key('offer.price'))} onChange={price => setOffer({ price })} onCurrency={currency => setOffer({ currency })} />
        {session
          ? <StoreSelect {...field(key('offer.durationMinutes'))} label="Session length" value={offer.durationMinutes ?? ''} onChange={event => setOffer({ durationMinutes: event.target.value ? Number(event.target.value) : null })} options={[...(offer.durationMinutes === null ? [{ value: '', label: 'Choose a length' }] : []), ...SESSION_DURATIONS.map(minutes => ({ value: String(minutes), label: `${minutes} minutes` }))]} />
          : <StoreField {...field(key('offer.format'))} label="Format (optional)" maxLength={40} placeholder="e.g. PDF guide · 42 pages" value={offer.format} onChange={event => setOffer({ format: event.target.value })} />}
      </div>
      {session && <StoreSelect {...field(key('offer.meeting'))} label="Where you’ll meet" value={offer.meeting} onChange={event => setOffer({ meeting: event.target.value as StoreOffer['meeting'] })} options={SESSION_MEETINGS.map(meeting => ({ value: meeting, label: meeting === 'Other' ? 'Other (explain in the details)' : meeting }))} />}
      <StoreField {...field(key('url'))} label={session ? 'Booking link' : 'Checkout link'} type="url" placeholder="https://…" value={item.url} onChange={event => update({ url: event.target.value })}
        hint={session ? 'Where people pick a time and pay, such as your Calendly or Razorpay Payment Page. Voxlae doesn’t take bookings or payments itself yet.' : 'Where buyers pay and get the file, such as your Razorpay Payment Page. Voxlae doesn’t process payments itself yet.'} />
    </fieldset>
    <details className="st-group st-group--optional">
      <summary>Offer page <span>Optional · description, checklist, policy</span></summary>
      <StoreTextarea {...field(key('offer.details'))} label={session ? 'About this session' : 'About this product'} rows={5} maxLength={3000} value={offer.details} onChange={event => setOffer({ details: event.target.value })} />
      <StoreTextarea {...field(key('offer.includes'))} label={session ? 'What you’ll cover' : 'What’s included'} hint="One per line. Shown as a checklist." rows={4} maxLength={1000} value={offer.includes} placeholder={session ? 'Review of your last 10 posts\nA 30-day content plan' : '12 Lightroom presets\nInstallation guide (PDF)'} onChange={event => setOffer({ includes: event.target.value })} />
      <StoreTextarea {...field(key('offer.policy'))} label={session ? 'Rescheduling and cancellation' : 'Refund policy'} rows={3} maxLength={600} value={offer.policy} placeholder={session ? 'e.g. Reschedule up to 24 hours before. No refunds for missed sessions.' : 'e.g. Digital products can’t be refunded after download.'} onChange={event => setOffer({ policy: event.target.value })} />
      <StoreField {...field(key('offer.buttonLabel'))} label="Button text" maxLength={30} placeholder={session ? 'Book a session' : 'Buy now'} value={offer.buttonLabel} onChange={event => setOffer({ buttonLabel: event.target.value })} />
    </details>
  </>;
}
