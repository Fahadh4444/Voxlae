import { after } from 'next/server';
import { ok,fail } from '@/lib/api-response';
import { storeRoute } from '@/domains/store/route';
import { MAX_MEDIA_BYTES,cleanupStoreMediaQuietly,saveStoreMedia,type MediaKind } from '@/domains/store/media';

const KINDS:MediaKind[]=['avatar','cover','item'];
class TooLarge extends Error {}
/** Reads at most MAX_MEDIA_BYTES, counting streamed bytes because Content-Length can be missing or wrong. */
async function readImage(request:Request) {
  const length=request.headers.get('content-length');
  if(length&&Number(length)>MAX_MEDIA_BYTES)throw new TooLarge();
  const reader=request.body?.getReader();if(!reader)return new Uint8Array();
  const chunks:Uint8Array[]=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_MEDIA_BYTES){await reader.cancel().catch(()=>{});throw new TooLarge();}chunks.push(value);}}
  finally{reader.releaseLock();}
  const data=new Uint8Array(size);let at=0;for(const chunk of chunks){data.set(chunk,at);at+=chunk.byteLength;}
  return data;
}

/** Upload a cropped Store photo (raw JPEG/WebP body). Returns the /media path to save in the Store. */
export async function POST(request:Request) { return storeRoute(request,async (userId,requirePlan)=>{
  await requirePlan();
  const kind=new URL(request.url).searchParams.get('kind') as MediaKind;
  if(!KINDS.includes(kind))return fail('validation_error','Unknown image type.',400);
  let data:Uint8Array;
  try{data=await readImage(request);}catch(error){if(error instanceof TooLarge)return fail('image_too_large','This photo is too large. Zoom in or choose a smaller photo.',413);throw error;}
  const saved=await saveStoreMedia(userId,kind,data);
  after(()=>cleanupStoreMediaQuietly(saved.storeId));
  return ok({url:saved.url});
}); }
