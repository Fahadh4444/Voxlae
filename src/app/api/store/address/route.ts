import { z } from 'zod';
import { ok } from '@/lib/api-response';
import { parseBody } from '@/lib/validate';
import { storeRoute } from '@/domains/store/route';
import { changeAddress } from '@/domains/store/service';
import { slugSchema } from '@/domains/store/validation';
const changeAddressSchema=z.object({slug:slugSchema});
/** Change the Store's public address. Limited to once every 14 days; the old address redirects for 30 days. */
export async function POST(request:Request) { return storeRoute(request,async (userId,requirePlan)=>{
  await requirePlan();
  const {data,error}=await parseBody(request,changeAddressSchema);if(error)return error;
  return ok(await changeAddress(userId,data.slug));
}); }
