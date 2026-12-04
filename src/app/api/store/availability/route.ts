import { ok,fail } from '@/lib/api-response';
import { storeRoute } from '@/domains/store/route';
import { availability } from '@/domains/store/service';
import { slugSchema } from '@/domains/store/validation';
export async function GET(request:Request) {return storeRoute(request,async userId=>{
  const parsed=slugSchema.safeParse(new URL(request.url).searchParams.get('name'));
  if(!parsed.success)return fail('invalid_name','Use 3–30 letters, numbers, or hyphens. Start and end with a letter or number.');
  return ok(await availability(parsed.data,userId));
});}
