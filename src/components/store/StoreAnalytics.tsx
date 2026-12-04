"use client";
import { useEffect,useState } from 'react';
import { getStoreAnalytics } from '@/api/store';
import type { StoreAnalytics as Analytics } from '@/domains/store/types';
export default function StoreAnalytics() {
  const [days,setDays]=useState(30);const [data,setData]=useState<Analytics|null>(null);const [error,setError]=useState(false);const [attempt,setAttempt]=useState(0);
  useEffect(()=>{let current=true;getStoreAnalytics(days).then(result=>{if(current){setData(result);setError(false);}}).catch(()=>{if(current)setError(true);});return()=>{current=false;};},[days,attempt]);
  const loading=!error&&(!data||data.days!==days);
  const max=Math.max(1,...(data?.daily.map(d=>d.visits)||[0]));
  return <section className="st-analytics"><div className="st-panel-heading"><div><h2>See what resonates.</h2><p>Real visits and link activity from your published store.</p></div><div className="st-periods" aria-label="Analytics period">{[7,30,90].map(period=><button type="button" key={period} aria-pressed={days===period} onClick={()=>{setDays(period);setData(null);setError(false);}}>{period} days</button>)}</div></div>
    {error?<div className="st-message" role="alert">We couldn’t load store analytics.<button type="button" onClick={()=>{setError(false);setAttempt(v=>v+1);}}>Try again</button></div>:loading?<p className="st-loading" role="status">Loading your store activity…</p>:data&&<>
      <div className="st-metrics">{[{label:'Visits',value:data.visits},{label:'Link clicks',value:data.clicks},{label:'Visit-to-click rate',value:`${data.visits?Math.round(data.clickedVisits/data.visits*100):0}%`}].map(metric=><div key={metric.label}><span>{metric.label}</span><strong>{typeof metric.value==='number'?metric.value.toLocaleString():metric.value}</strong></div>)}</div>
      <div className="st-panel"><h3>Daily visits <span className="st-muted">· UTC</span></h3>{data.visits===0?<div className="st-empty"><strong>Your story starts with the first visit.</strong><p>Publish your store and share its link. Activity will appear here.</p></div>:<><div className="st-chart" role="img" aria-label={`${data.visits} store visits over the last ${days} days`}>{data.daily.map(day=><div key={day.date} title={`${day.date}: ${day.visits} visits`} style={{height:`${Math.max(day.visits?3:0,day.visits/max*100)}%`}}/>)}</div><div className="st-chart-labels"><span>{data.daily[0]?.date}</span><span>{data.daily.at(-1)?.date}</span></div></>}
      <details className="st-data-table"><summary>View daily data</summary><div><table><thead><tr><th>Date (UTC)</th><th>Visits</th><th>Clicks</th></tr></thead><tbody>{data.daily.map(day=><tr key={day.date}><td>{day.date}</td><td>{day.visits}</td><td>{day.clicks}</td></tr>)}</tbody></table></div></details></div>
      <div className="st-report-grid">{[{title:'Top content',rows:data.links.map(v=>({label:v.title,value:v.clicks}))},{title:'Traffic sources',rows:data.referrers.map(v=>({label:v.source,value:v.visits}))},{title:'Devices',rows:data.devices.map(v=>({label:v.device,value:v.visits}))}].map(report=><div className="st-panel" key={report.title}><h3>{report.title}</h3>{report.rows.length?<ul className="st-report-list">{report.rows.map(row=><li key={row.label}><span>{row.label}</span><b>{row.value.toLocaleString()}</b></li>)}</ul>:<p className="st-muted">No activity yet.</p>}</div>)}</div>
      <p className="st-analytics-note">A visit is one browser session. Repeat clicks on the same item within a session count once. For products and sessions, a click counts when someone taps Buy or Book on the offer page; it isn’t a confirmed sale. Tracking can be blocked by browser privacy settings. The editor preview isn’t tracked.</p>
    </>}
  </section>;
}
