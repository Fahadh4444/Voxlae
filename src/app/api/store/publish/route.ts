import { ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { storeRoute } from '@/domains/store/route';
import { publishStore } from '@/domains/store/service';
import { publishStoreSchema } from '@/domains/store/validation';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { cleanupStoreMediaQuietly } from '@/domains/store/media';
export async function POST(request:Request) {return storeRoute(request,async (userId,requirePlan)=>{
  const {data,error}=await parseBody(request,publishStoreSchema);if(error)return error;
  if(data.publish)await requirePlan(); // taking a Store offline never needs a plan
  const store=await publishStore(userId,data.version,data.publish);
  revalidatePath('/sitemap.xml');
  after(()=>cleanupStoreMediaQuietly(store?.id));
  return ok(store);
});}
