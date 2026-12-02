import { ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { storeRoute } from '@/domains/store/route';
import { publishStore } from '@/domains/store/service';
import { publishStoreSchema } from '@/domains/store/validation';
import { revalidatePath } from 'next/cache';
export async function POST(request:Request) {return storeRoute(request,async userId=>{
  const {data,error}=await parseBody(request,publishStoreSchema);if(error)return error;
  const store=await publishStore(userId,data.version,data.publish);
  revalidatePath('/sitemap.xml');
  return ok(store);
});}
