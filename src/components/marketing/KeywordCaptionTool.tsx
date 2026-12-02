'use client';

import { useState } from 'react';
import CreatorIcon from './CreatorIcon';

const styles = [{id:'friendly',label:'Friendly',hint:'A little warmth'},{id:'direct',label:'Direct',hint:'Straight to it'},{id:'helpful',label:'Helpful',hint:'Here to help'}];

export default function KeywordCaptionTool() {
  const [keyword,setKeyword]=useState('PICKS');
  const [resource,setResource]=useState('my everyday favourites');
  const [tone,setTone]=useState('friendly');
  const [status,setStatus]=useState('');
  const word=keyword.trim().toUpperCase();
  const subject=resource.trim();
  const validKeyword=/^[A-Z0-9]{1,20}$/.test(word);
  const valid=validKeyword&&subject.length>0;
  const caption=valid ? tone==='direct' ? `Want ${subject}? Comment ${word} and I’ll send you the link by DM.` : tone==='helpful' ? `Looking for ${subject}? Comment ${word} below and I’ll DM you the link so you can find everything in one place.` : `You asked for ${subject} — here it is! Comment ${word} and I’ll DM you the link.` : '';
  const change=()=>setStatus('');
  async function copy(){try{await navigator.clipboard.writeText(caption);setStatus('Caption copied. You’re ready to make it your own.');}catch{setStatus('Couldn’t copy. Select and copy your caption above.');}}
  return <div className="ct-workbench ct-workbench--caption">
    <div className="ct-form-panel"><div className="ct-panel-heading"><span className="ct-step">01</span><div><h2>Make it sound like you.</h2><p>A keyword, a little context, your style.</p></div></div>
      <form onSubmit={event=>event.preventDefault()}>
        <div className="ct-field"><label htmlFor="caption-resource">What are you sharing?</label><input id="caption-resource" value={resource} onChange={event=>{setResource(event.target.value);change();}} maxLength={100} placeholder="e.g. my favourite camera setup" aria-invalid={!subject}/></div>
        <div className="ct-field"><label htmlFor="caption-keyword">Your comment keyword</label><div className="ct-input-affix"><span aria-hidden="true">#</span><input id="caption-keyword" value={keyword} onChange={event=>{setKeyword(event.target.value);change();}} maxLength={20} autoCapitalize="characters" spellCheck={false} aria-describedby="caption-keyword-hint" aria-invalid={!validKeyword}/></div><small id="caption-keyword-hint">1–20 letters or numbers. Use the same keyword in your automation.</small></div>
        <fieldset className="ct-style-picker"><legend>Pick your caption style</legend><div>{styles.map(style=><button key={style.id} type="button" aria-pressed={tone===style.id} onClick={()=>{setTone(style.id);change();}}><strong>{style.label}</strong><span>{style.hint}</span></button>)}</div></fieldset>
      </form>
      <p className="ct-private"><CreatorIcon name="check" /> Your inputs stay in this browser.</p>
    </div>
    <div className="ct-preview-panel"><div className="ct-preview-top"><span><CreatorIcon name="instagram" /> YOUR CAPTION</span><span className="ct-live-dot">Live preview</span></div>
      <div className="ct-post"><div className="ct-post__profile"><span>y</span><div><strong>your.creator</strong><span>Your next post</span></div><span aria-hidden="true">•••</span></div><div className="ct-post__caption">{valid?<p>{caption}</p>:<p className="ct-preview-error" role="status">Add a resource and a keyword with letters or numbers to see your caption.</p>}</div><div className="ct-post__icons" aria-hidden="true"><CreatorIcon name="heart" /><CreatorIcon name="message" /><CreatorIcon name="arrow" /></div></div>
      <div className="ct-mini-flow" aria-hidden="true"><span><CreatorIcon name="message" /> {validKeyword?word:'YOUR KEYWORD'}</span><span>↓</span><div>Here’s the link you asked for. <CreatorIcon name="link" /></div></div>
      <button className="ct-primary-button" type="button" onClick={()=>void copy()} disabled={!valid}><CreatorIcon name="copy" /> Copy caption</button><p className="ct-copy-status" role="status">{status}</p>
      <p className="ct-preview-note">Workflow illustration. Set up and test a supported DM automation before posting your caption.</p>
    </div>
  </div>;
}
