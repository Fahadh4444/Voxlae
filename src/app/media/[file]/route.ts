import { readStoreMedia } from '@/domains/store/media';

/** Serves Store photos. Each file name is a new ID, so its contents never change and can be cached for a year. */
export async function GET(_request:Request,{params}:{params:Promise<{file:string}>}) {
  const {file}=await params;
  const media=await readStoreMedia(file);
  if(!media)return new Response('Not found',{status:404,headers:{'Cache-Control':'no-store'}});
  return new Response(media.body as BodyInit,{headers:{
    'Content-Type':media.contentType,
    'Content-Length':String(media.size),
    'Cache-Control':'public, max-age=31536000, immutable',
    'X-Content-Type-Options':'nosniff',
    'Content-Security-Policy':"default-src 'none'; sandbox",
  }});
}
