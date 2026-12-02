'use client';

import { useState } from 'react';
import CreatorIcon from './CreatorIcon';

export default function EngagementCalculator() {
  const [followers,setFollowers]=useState('');
  const [likes,setLikes]=useState('');
  const [comments,setComments]=useState('');
  const values=[followers,likes,comments];
  const complete=values.every(value=>value.trim()!=='');
  const valid=complete&&values.every(value=>/^\d+$/.test(value)&&Number.isSafeInteger(Number(value)))&&Number(followers)>0;
  const rate=valid?(Number(likes)+Number(comments))/Number(followers)*100:null;
  return <div className="ct-workbench ct-workbench--calculator">
    <div className="ct-form-panel"><div className="ct-panel-heading"><span className="ct-step">01</span><div><h2>Let’s look at one post.</h2><p>Enter the counts from the same post.</p></div></div>
      <form onSubmit={event=>event.preventDefault()}>
        {([{id:'followers',label:'Follower count',hint:'Your audience size when you’re measuring.',value:followers,set:setFollowers,icon:'instagram'},{id:'likes',label:'Likes on one post',hint:'The likes this post received.',value:likes,set:setLikes,icon:'heart'},{id:'comments',label:'Comments on the same post',hint:'The comments on that same post.',value:comments,set:setComments,icon:'message'}]).map(field=><div className="ct-field" key={field.id}><label htmlFor={`engagement-${field.id}`}>{field.label}</label><div className="ct-input-affix"><CreatorIcon name={field.icon}/><input id={`engagement-${field.id}`} inputMode="numeric" pattern="[0-9]*" maxLength={15} value={field.value} onChange={event=>field.set(event.target.value)} aria-describedby={`engagement-${field.id}-hint`} placeholder={field.id==='followers'?'e.g. 1000':'e.g. '+(field.id==='likes'?'80':'20')}/></div><small id={`engagement-${field.id}-hint`}>{field.hint}</small></div>)}
      </form>
      <button type="button" className="ct-sample-button" onClick={()=>{setFollowers('1000');setLikes('80');setComments('20');}}>Try a sample post <CreatorIcon name="arrow" /></button>
    </div>
    <div className="ct-preview-panel"><div className="ct-preview-top"><span><CreatorIcon name="chart" /> YOUR ENGAGEMENT</span><span className="ct-live-dot">Live result</span></div><div className="ct-rate-display" role="status"><div className="ct-rate-orbit"><div><strong>{rate!==null?rate.toLocaleString('en-US',{maximumFractionDigits:2}):'—'}{rate!==null&&<span>%</span>}</strong><span>Follower-based rate</span></div></div><p>{rate!==null?'A snapshot of interactions on this post.':complete?'Use whole, non-negative counts and at least one follower.':'Your next insight starts with three numbers.'}</p></div>
      <div className="ct-formula"><span>THE MATH, MADE SIMPLE</span><div><span>{valid?(Number(likes)+Number(comments)).toLocaleString('en-US'):'likes + comments'}</span><span aria-hidden="true">÷</span><span>{valid?Number(followers).toLocaleString('en-US'):'followers'}</span><span aria-hidden="true">×</span><span>100</span></div></div><p className="ct-preview-note">This estimate excludes saves, shares and reach. It isn’t a unique-person count or a performance benchmark. No Instagram connection needed.</p>
    </div>
  </div>;
}
