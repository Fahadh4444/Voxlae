import { NextResponse } from 'next/server';
import { parseBody } from '@/lib/validate';
import { fail } from '@/lib/api-response';
import { getPublicStore,recordVisit } from '@/domains/store/service';
import { visitSchema } from '@/domains/store/validation';
import { allowTraffic,visitCookie } from '@/domains/store/traffic';
export async function POST(request:Request,{params}:{params:Promise<{slug:string}>}) {
  const origin=request.headers.get('origin');
  if(origin && origin!==new URL(request.url).origin)return fail('invalid_origin','This request must come from the store.',403);
  const {data,error}=await parseBody(request,visitSchema);if(error)return error;
  try {
    const store=await getPublicStore((await params).slug);if(!store)return fail('not_found','Store not found.',404);
    if(!await allowTraffic(request,store.id))return new NextResponse(null,{status:204});
    await recordVisit(store.id,data.visitId,data.referrer||'',data.device);
    const response=new NextResponse(null,{status:204});
    response.cookies.set(visitCookie(store.id),data.visitId,{httpOnly:true,sameSite:'lax',secure:new URL(request.url).protocol==='https:',path:`/s/${store.slug}`});
    response.headers.set('Cache-Control','no-store');return response;
  }catch{ return fail('tracking_unavailable','Store analytics are temporarily unavailable.',503); }
}
