import { ok } from '@/lib/api-response';
import { storeRoute } from '@/domains/store/route';
import { analytics } from '@/domains/store/service';
export async function GET(request:Request) {return storeRoute(request,async userId=>{
  const days=Number(new URL(request.url).searchParams.get('days')||30);
  return ok(await analytics(userId,[7,30,90].includes(days)?days:30));
});}
