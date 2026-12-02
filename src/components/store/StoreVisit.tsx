"use client";
import { useEffect } from 'react';
export default function StoreVisit({slug}:{slug:string}) {
  useEffect(()=>{
    let visitId:string;
    try {const key=`voxlae:store-visit:${slug}`;visitId=sessionStorage.getItem(key)||crypto.randomUUID();sessionStorage.setItem(key,visitId);}catch{visitId=crypto.randomUUID();}
    const ua=navigator.userAgent;
    const device=/iPad|Tablet/i.test(ua)?'tablet':/Mobile|Android|iPhone/i.test(ua)?'mobile':'desktop';
    void fetch(`/api/store/${encodeURIComponent(slug)}/visit`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitId,referrer:document.referrer,device}),keepalive:true}).catch(()=>{});
  },[slug]);
  return null;
}
