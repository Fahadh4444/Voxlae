import { NextRequest,NextResponse } from 'next/server';
import { getPublicStore,movedStoreAddress,recordClick } from '@/domains/store/service';
import { allowTraffic,validVisitId,visitCookie } from '@/domains/store/traffic';
export async function GET(request:NextRequest,{params}:{params:Promise<{slug:string;itemId:string}>}) {
  const {slug,itemId}=await params;
  const store=await getPublicStore(slug);
  if(!store){const moved=await movedStoreAddress(slug);if(moved)return NextResponse.redirect(new URL(`/s/${moved}/go/${encodeURIComponent(itemId)}`,request.url),307);}
  const item=store?.document.items.find(item=>item.id===itemId && item.visible && item.type!=='heading');
  if(!store||!item)return new NextResponse('This link is no longer available.',{status:404});
  let destination:URL;
  try{destination=new URL(item.url);if(!['http:','https:'].includes(destination.protocol))throw new Error();}catch{return new NextResponse('Invalid link.',{status:400});}
  const visitId=request.cookies.get(visitCookie(store.id))?.value;
  if(validVisitId(visitId)) {
    try{if(await allowTraffic(request,store.id))await recordClick(store.id,visitId,item.id,item.title);}catch{ /* Analytics must never break a visitor's link. */ }
  }
  const response=NextResponse.redirect(destination,302);response.headers.set('Cache-Control','no-store');response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');return response;
}
