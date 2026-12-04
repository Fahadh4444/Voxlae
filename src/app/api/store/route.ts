import { after } from 'next/server';
import { ok,fail } from '@/lib/api-response';
import { cleanupStoreMediaQuietly } from '@/domains/store/media';
import { parseBody } from '@/lib/validate';
import { storeRoute } from '@/domains/store/route';
import { createStore,getOwnStore,saveStore } from '@/domains/store/service';
import { createStoreSchema,saveStoreSchema } from '@/domains/store/validation';
import { readStoreRequest,StoreRequestTooLarge } from '@/domains/store/request';
// Each load, save and publish also deletes photos the Store no longer uses (after the response is sent).
export async function GET(request:Request) { return storeRoute(request,async userId=>{const store=await getOwnStore(userId);after(()=>cleanupStoreMediaQuietly(store?.id));return ok(store);}); }
export async function POST(request:Request) { return storeRoute(request,async (userId,requirePlan)=>{
  await requirePlan();
  const {data,error}=await parseBody(request,createStoreSchema);if(error)return error;
  return ok(await createStore(userId,data.slug,data.displayName));
}); }
export async function PUT(request:Request) { return storeRoute(request,async (userId,requirePlan)=>{
  await requirePlan();
  let raw:unknown;
  try{raw=await readStoreRequest(request);}catch(error){return error instanceof StoreRequestTooLarge?fail('request_too_large','Your store is too large. Remove an image or use an image URL.',413):fail('validation_error','Request body must be JSON.',400);}
  const parsed=saveStoreSchema.safeParse(raw);
  if(!parsed.success){const issue=parsed.error.issues[0];return fail('validation_error',`${issue.path.join('.')}: ${issue.message}`,400);}
  const store=await saveStore(userId,parsed.data.version,parsed.data.document);
  after(()=>cleanupStoreMediaQuietly(store?.id));
  return ok(store);
}); }
