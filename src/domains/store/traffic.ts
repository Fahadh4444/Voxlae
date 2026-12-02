import { createHmac } from 'node:crypto';
import { reserve } from '@/lib/ratelimit';
export function visitCookie(storeId:string) {return `vs_${storeId.replaceAll('-','').slice(0,20)}`;}
export const validVisitId = (value:string|undefined):value is string => Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
export async function allowTraffic(request:Request,storeId:string) {
  if (/bot|crawler|spider|preview/i.test(request.headers.get('user-agent')||'')) return false;
  const ip=request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'local';
  const key=createHmac('sha256',process.env.JWT_SECRET||'local-store-traffic').update(`store-traffic:${new Date().toISOString().slice(0,10)}:${ip}`).digest('hex');
  return (await reserve('store_traffic',`${storeId}:${key}`,120,60000)).allowed;
}
